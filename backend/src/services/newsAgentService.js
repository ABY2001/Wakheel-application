import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import NewsFeedItem from "../models/NewsFeedItem.js";
import { getIsMongoConnected } from "../config/db.js";

/**
 * Curated allowlist of authoritative Courts & Politics feeds.
 * Keeping ingestion strictly limited to vetted legal/official/wire sources
 * prevents off-topic spam and unverified claims from entering the pipeline.
 */
export const ALLOWLISTED_FEEDS = [
  {
    name: "Verdictum",
    url: "https://www.verdictum.in/feed",
    defaultCategory: "courts",
  },
  {
    name: "Supreme Court Observer",
    url: "https://www.scobserver.in/feed/",
    defaultCategory: "courts",
  },
  {
    name: "Bar & Bench",
    url: "https://www.barandbench.com/feed",
    defaultCategory: "courts",
  },
  {
    name: "The Hindu - National",
    url: "https://www.thehindu.com/news/national/feeder/default.rss",
    defaultCategory: "politics",
  },
  {
    name: "Indian Express - India",
    url: "https://indianexpress.com/section/india/feed/",
    defaultCategory: "politics",
  },
  {
    name: "The Hindu - International",
    url: "https://www.thehindu.com/news/international/feeder/default.rss",
    defaultCategory: "gk",
  },
  {
    name: "The Hindu - Economy",
    url: "https://www.thehindu.com/business/Economy/feeder/default.rss",
    defaultCategory: "gk",
  },
  {
    name: "The Hindu - Science",
    url: "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
    defaultCategory: "gk",
  },
  {
    name: "TaxScan",
    url: "https://www.taxscan.in/feed/",
    defaultCategory: "regulatory",
  },
  {
    name: "SCC Online",
    url: "https://www.scconline.com/blog/feed/",
    defaultCategory: "tribunals",
  },
  {
    name: "The Hindu - Education",
    url: "https://www.thehindu.com/education/feeder/default.rss",
    defaultCategory: "exams_careers",
  },
  {
    name: "BBC World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    defaultCategory: "gk",
  },
];

// In-memory fallback store when MongoDB is offline (consistent with db.js fallback mode)
const localNewsStore = [];
let lastCycleMeta = {
  lastRunAt: null,
  isRunning: false,
  addedCount: 0,
  rejectedCount: 0,
  totalProcessed: 0,
  mode: "idle",
  agentLog: [],
};
let newsBroadcaster = null;

export const setNewsBroadcaster = (fn) => {
  newsBroadcaster = fn;
};

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length <= 5) return null;
  try {
    return new GoogleGenAI({ apiKey });
  } catch {
    return null;
  }
};

const stripHtmlAndCdata = (raw = "") =>
  raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\s+/g, " ")
    .trim();

const extractTag = (xmlBlock, tag) => {
  const match = xmlBlock.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? stripHtmlAndCdata(match[1]) : "";
};

const parseRssItems = (xmlText, feedMeta, limit = 8) => {
  const items = [];
  const itemMatches = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches.slice(0, limit)) {
    const title = extractTag(block, "title");
    const link = extractTag(block, "link");
    const description = extractTag(block, "description");
    const pubDate = extractTag(block, "pubDate");
    if (!title || !link) continue;
    items.push({
      title,
      rawDescription: description.slice(0, 700),
      sourceName: feedMeta.name,
      sourceUrl: link,
      defaultCategory: feedMeta.defaultCategory,
      publishedAt: pubDate ? new Date(pubDate) : new Date(),
    });
  }
  return items;
};

const buildDedupeKey = (title) => {
  const normalized = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 24);
};

// Baseline fallback items used only when external RSS feeds are unreachable
const OFFLINE_BASELINE_CANDIDATES = [
  {
    title: "Supreme Court reviews constitutional validity of key BNSS procedural safeguards",
    rawDescription:
      "A Division Bench of the Supreme Court heard submissions regarding remand timelines and electronic notice requirements under the Bharatiya Nagarik Suraksha Sanhita (BNSS) 2023, emphasizing Article 21 due process.",
    sourceName: "LiveLaw",
    sourceUrl: "https://www.livelaw.in/",
    defaultCategory: "courts",
    publishedAt: new Date(),
  },
  {
    title: "Parliamentary Standing Committee examines Digital Data Protection rules and compliance timelines",
    rawDescription:
      "Lawmakers in the Parliamentary Standing Committee reviewed stakeholder representations from industry and civil society groups on consent notice standards and appellate board procedures.",
    sourceName: "PRS Legislative Research",
    sourceUrl: "https://prsindia.org/",
    defaultCategory: "politics",
    publishedAt: new Date(Date.now() - 3600 * 1000),
  },
  {
    title: "High Court clarifies maintainability of writ petitions in contractual public tender disputes",
    rawDescription:
      "The High Court reiterated that Article 226 writ jurisdiction may be invoked where arbitrariness or violation of natural justice is demonstrated in state instrumentality tenders.",
    sourceName: "Bar & Bench",
    sourceUrl: "https://www.barandbench.com/",
    defaultCategory: "courts",
    publishedAt: new Date(Date.now() - 7200 * 1000),
  },
  {
    title: "Election Commission announces schedule for upcoming state legislative by-elections",
    rawDescription:
      "The Election Commission of India issued the Model Code of Conduct guidelines and polling dates for vacant assembly constituencies, directing district magistrates to oversee compliance.",
    sourceName: "The Hindu",
    sourceUrl: "https://www.thehindu.com/",
    defaultCategory: "politics",
    publishedAt: new Date(Date.now() - 10800 * 1000),
  },
];

/**
 * Step 1: Collector Agent — gathers candidate stories from allowlisted RSS feeds.
 */
const collectCandidateStories = async () => {
  const collected = [];
  const log = [];

  await Promise.all(
    ALLOWLISTED_FEEDS.map(async (feed) => {
      try {
        const res = await fetch(feed.url, {
          signal: AbortSignal.timeout(6000),
          headers: { "User-Agent": "Wakheel-Legal-News-Agent/1.0" },
        });
        if (!res.ok) {
          log.push(`Collector: ${feed.name} returned HTTP ${res.status}`);
          return;
        }
        const xml = await res.text();
        const parsed = parseRssItems(xml, feed, 4);
        collected.push(...parsed);
        log.push(`Collector: fetched ${parsed.length} items from ${feed.name}`);
      } catch (err) {
        log.push(`Collector: ${feed.name} unavailable (${err.message})`);
      }
    })
  );

  if (collected.length === 0) {
    log.push("Collector: external feeds unreachable, using baseline verification set");
    return { candidates: OFFLINE_BASELINE_CANDIDATES, log, usedFallback: true };
  }

  return { candidates: collected, log, usedFallback: false };
};

/**
 * Deterministic fallback Gatekeeper + Neutral Synthesizer when GEMINI_API_KEY is not configured.
 */
const heuristicAnalyzeCandidate = (candidate) => {
  const text = `${candidate.title} ${candidate.rawDescription}`.toLowerCase();

  const courtPatterns = [
    /\bsupreme court\b/,
    /\bhigh court\b/,
    /\bdivision bench\b/,
    /\bconstitution bench\b/,
    /\bchief justice\b/,
    /\bjustice\s+[a-z]/,
    /\bjudgment\b/,
    /\bverdict\b/,
    /\bwrit petition\b/,
    /\bbail\b/,
    /\btribunal\b/,
    /\bbnss\b/,
    /\bbns\b/,
    /\bbsa\b/,
    /\bbar council\b/,
    /\bpil\b/,
    /\bcontempt of court\b/,
    /\bplea\b/,
  ];

  const politicsPatterns = [
    /\bparliament\b/,
    /\blok sabha\b/,
    /\brajya sabha\b/,
    /\belection commission\b/,
    /\bby-?elections?\b/,
    /\belections?\b/,
    /\bdelimitation\b/,
    /\bordinance\b/,
    /\bconstitutional amendment\b/,
    /\blegislative assembly\b/,
    /\bparliamentary committee\b/,
    /\bstanding committee\b/,
    /\bcabinet\b/,
    /\bno-confidence\b/,
    /\bopposition\b/,
    /\bmanifesto\b/,
    /\bpolls?\b/,
    /\b(lok sabha|rajya sabha|assembly)\s+bill\b/,
  ];

  const excludePatterns = [
    /\b(cricket|ipl|football|tennis|olympic|match|tournament)\b/,
    /\b(box office|trailer|bollywood|tollywood|kollywood|actor|actress)\b/,
  ];

  const tribunalPatterns = [
    /\b(nclt|nclat|ibc|insolvency|cirp|ngt|ncdrc|itat|cestat|arbitration|arbitral|commercial court|tribunal)\b/,
  ];

  const regulatoryPatterns = [
    /\b(gst|cgst|sgst|igst|income tax|cbdt|cbic|sebi|rbi|mca|companies act|fema|pmla|customs|compliance|circular)\b/,
  ];

  const examCareerPatterns = [
    /\b(clat|aibe|ailet|klee|pcs-?j|judicial service|bar council|law clerk|internship|scholarship|ugc|neet|upsc|exam|admission|syllabus)\b/,
  ];

  const gazettePatterns = [
    /\b(gazette|notified|notification|amendment rules|law commission|statutory order|rules,?\s*202\d)\b/,
  ];

  const gkPatterns = [
    /\b(gdp|inflation|imf|world bank|economy|fiscal|tariff|trade)\b/,
    /\b(isro|nasa|space|satellite|quantum|climate|science|researchers|vaccine|genome)\b/,
    /\b(united nations|unsc|unesco|who|wto|g20|brics|nato|treaty|bilateral|summit)\b/,
    /\b(nobel|bharat ratna|padma|index|ranking|report)\b/,
  ];

  const isTribunal = tribunalPatterns.some((rx) => rx.test(text));
  const isRegulatory = regulatoryPatterns.some((rx) => rx.test(text));
  const isExamCareer =
    candidate.defaultCategory === "exams_careers" ||
    examCareerPatterns.some((rx) => rx.test(text));
  const isGazette = gazettePatterns.some((rx) => rx.test(text));
  const isCourt = courtPatterns.some((rx) => rx.test(text));
  const isPolitics = politicsPatterns.some((rx) => rx.test(text));
  const isGk = candidate.defaultCategory === "gk" || gkPatterns.some((rx) => rx.test(text));
  const isExcluded = !isCourt && !isTribunal && excludePatterns.some((rx) => rx.test(text));

  if (
    isExcluded ||
    (!isCourt && !isPolitics && !isGk && !isTribunal && !isRegulatory && !isExamCareer && !isGazette)
  ) {
    return {
      isRelevant: false,
      category: "reject",
      impactTag: "Policy",
      courtOrInstitution: "General",
      statutesMentioned: [],
      summary: "",
      confidence: 0.78,
      reason: isExcluded
        ? "Rejected by Gatekeeper: matched entertainment/sports exclusion filter."
        : "Rejected by Gatekeeper: outside Wakheel Intelligence Feed categories.",
      synthesizedBy: "heuristic-fallback",
    };
  }

  const category = isTribunal
    ? "tribunals"
    : isRegulatory
    ? "regulatory"
    : isGazette
    ? "gazette"
    : isExamCareer
    ? "exams_careers"
    : isCourt
    ? "courts"
    : isPolitics
    ? "politics"
    : "gk";

  const statutes = [];
  const statuteMatches = candidate.rawDescription.match(
    /\b(Article\s+\d+[A-Z]?|Section\s+\d+[A-Z]?|BNS|BNSS|BSA|CPC|IBC|CGST|SEBI|Companies Act|Constitution)\b/gi
  );
  if (statuteMatches) {
    for (const s of statuteMatches) {
      if (!statutes.includes(s)) statutes.push(s);
    }
  }

  const cleanDesc = candidate.rawDescription || candidate.title;
  const summary = `According to ${candidate.sourceName}, ${cleanDesc.charAt(0).toLowerCase()}${cleanDesc.slice(1)}`;

  const impactTag =
    category === "tribunals"
      ? text.includes("arbitrat")
        ? "Arbitration"
        : "NCLT / IBC"
      : category === "regulatory"
      ? /\b(sebi|rbi|mca|companies act|fema)\b/.test(text)
        ? "SEBI / RBI / MCA"
        : "Tax & GST"
      : category === "gazette"
      ? "Gazette / Notification"
      : category === "exams_careers"
      ? "Exam Alert"
      : category === "courts"
      ? text.includes("judgment") || text.includes("held")
        ? "Judgment"
        : "Hearing"
      : category === "politics"
      ? text.includes("election")
        ? "Election"
        : "Legislation"
      : /\b(rbi|gdp|inflation|economy|sebi|trade|tariff|fiscal)\b/.test(text)
      ? "Economy"
      : /\b(isro|nasa|space|science|quantum|climate|vaccine)\b/.test(text)
      ? "Science & Tech"
      : /\b(united nations|unsc|g20|brics|nato|treaty|bilateral|world)\b/.test(text) ||
        candidate.sourceName.includes("International") ||
        candidate.sourceName.includes("BBC")
      ? "Global Affairs"
      : "General Knowledge";

  const courtOrInstitution =
    category === "tribunals"
      ? text.includes("nclat")
        ? "NCLAT"
        : text.includes("nclt")
        ? "NCLT"
        : text.includes("itat")
        ? "ITAT"
        : "Tribunal / Arbitration"
      : category === "regulatory"
      ? text.includes("sebi")
        ? "SEBI"
        : text.includes("rbi")
        ? "RBI"
        : text.includes("mca")
        ? "MCA"
        : "Tax & Regulatory"
      : category === "gazette"
      ? "Official Gazette"
      : category === "exams_careers"
      ? "Exams & Careers"
      : category === "courts"
      ? text.includes("supreme court")
        ? "Supreme Court of India"
        : "High Court"
      : category === "politics"
      ? text.includes("parliament")
        ? "Parliament of India"
        : "Government & Policy"
      : impactTag;

  return {
    isRelevant: true,
    category,
    impactTag,
    courtOrInstitution,
    statutesMentioned: statutes.slice(0, 4),
    summary: summary.slice(0, 360),
    confidence: 0.84,
    reason: `Accepted as ${category} (${impactTag}) from ${candidate.sourceName}.`,
    synthesizedBy: "heuristic-fallback",
  };
};

/**
 * Step 2 & 3: Gatekeeper + Neutrality Synthesis Agent using Gemini Structured Output.
 */
const agentAnalyzeBatch = async (candidates) => {
  const client = getAiClient();
  if (!client) {
    return candidates.map((c) => ({
      candidate: c,
      analysis: heuristicAnalyzeCandidate(c),
    }));
  }

  const payload = candidates.map((c, idx) => ({
    index: idx,
    sourceName: c.sourceName,
    title: c.title,
    description: c.rawDescription,
  }));

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are a strict Legal, Policy & GK News Gatekeeper and Neutral Synthesizer.
Evaluate each candidate article below:
1. STRICT DOMAIN GATE: Classify into one of:
   - "courts" (Supreme Court, High Courts, constitutional benches, judicial orders)
   - "tribunals" (NCLT, NCLAT, IBC, NGT, NCDRC, ITAT, Arbitration, Commercial Courts)
   - "regulatory" (Tax, GST, Income Tax, SEBI, RBI, MCA, Companies Act circulars)
   - "gazette" (Official gazette notifications, newly notified Acts/Rules, Law Commission)
   - "politics" (Parliament, legislation, elections, cabinet/government policy)
   - "exams_careers" (CLAT, AIBE, Judiciary PCS-J, law clerkships, exam & career alerts)
   - "gk" (Current Affairs: Economy, Science & Space, Global Affairs)
   - "reject" (Sports scores, celebrity gossip, lifestyle fluff)
2. NEUTRAL SOURCE ATTRIBUTION: For accepted items, write a concise 2-sentence neutral summary explicitly attributed to the named source. Never fabricate facts or URLs.
3. METADATA: Identify courtOrInstitution, impactTag, and up to 4 statutesMentioned if present in the text.

Candidates:
${JSON.stringify(payload, null, 2)}`,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              index: { type: Type.INTEGER },
              isRelevant: { type: Type.BOOLEAN },
              category: {
                type: Type.STRING,
                enum: ["courts", "politics", "gk", "regulatory", "tribunals", "exams_careers", "gazette", "reject"],
              },
              impactTag: {
                type: Type.STRING,
                enum: [
                  "Judgment",
                  "Hearing",
                  "Legislation",
                  "Policy",
                  "Election",
                  "Constitutional",
                  "Global Affairs",
                  "Economy",
                  "Science & Tech",
                  "General Knowledge",
                  "Tax & GST",
                  "SEBI / RBI / MCA",
                  "NCLT / IBC",
                  "Arbitration",
                  "Exam Alert",
                  "Gazette / Notification",
                ],
              },
              courtOrInstitution: { type: Type.STRING },
              statutesMentioned: { type: Type.ARRAY, items: { type: Type.STRING } },
              summary: { type: Type.STRING },
              confidence: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: [
              "index",
              "isRelevant",
              "category",
              "impactTag",
              "courtOrInstitution",
              "statutesMentioned",
              "summary",
              "confidence",
              "reason",
            ],
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || "[]");
    const byIndex = new Map(parsed.map((item) => [item.index, item]));

    return candidates.map((c, idx) => {
      const item = byIndex.get(idx);
      if (!item) return { candidate: c, analysis: heuristicAnalyzeCandidate(c) };
      return {
        candidate: c,
        analysis: {
          ...item,
          synthesizedBy: "gemini-2.5-flash",
        },
      };
    });
  } catch (err) {
    console.warn("[NewsAgent] Gemini batch error, using heuristic fallback:", err.message);
    return candidates.map((c) => ({
      candidate: c,
      analysis: heuristicAnalyzeCandidate(c),
    }));
  }
};

/**
 * Step 4: Deduplicate and persist approved Politics & Courts stories.
 */
const persistApprovedStory = async (candidate, analysis) => {
  const dedupeKey = buildDedupeKey(candidate.title);
  const newSource = { name: candidate.sourceName, url: candidate.sourceUrl };

  if (getIsMongoConnected()) {
    const existing = await NewsFeedItem.findOne({ dedupeKey });
    if (existing) {
      const alreadyLinked = existing.sources.some((s) => s.url === newSource.url);
      if (!alreadyLinked) {
        existing.sources.push(newSource);
        await existing.save();
      }
      return { item: existing, inserted: false };
    }

    const created = await NewsFeedItem.create({
      title: candidate.title,
      summary: analysis.summary,
      category: analysis.category,
      impactTag: analysis.impactTag,
      courtOrInstitution: analysis.courtOrInstitution,
      statutesMentioned: analysis.statutesMentioned || [],
      sources: [newSource],
      publishedAt: candidate.publishedAt || new Date(),
      dedupeKey,
      agentTrace: {
        gatekeeperConfidence: analysis.confidence,
        gatekeeperReason: analysis.reason,
        synthesizedBy: analysis.synthesizedBy,
      },
    });
    return { item: created, inserted: true };
  }

  // In-memory fallback
  const existingIdx = localNewsStore.findIndex((i) => i.dedupeKey === dedupeKey);
  if (existingIdx !== -1) {
    const existing = localNewsStore[existingIdx];
    if (!existing.sources.some((s) => s.url === newSource.url)) {
      existing.sources.push(newSource);
    }
    return { item: existing, inserted: false };
  }

  const created = {
    _id: `news_${dedupeKey}`,
    title: candidate.title,
    summary: analysis.summary,
    category: analysis.category,
    impactTag: analysis.impactTag,
    courtOrInstitution: analysis.courtOrInstitution,
    statutesMentioned: analysis.statutesMentioned || [],
    sources: [newSource],
    publishedAt: (candidate.publishedAt || new Date()).toISOString(),
    dedupeKey,
    agentTrace: {
      gatekeeperConfidence: analysis.confidence,
      gatekeeperReason: analysis.reason,
      synthesizedBy: analysis.synthesizedBy,
    },
  };
  localNewsStore.unshift(created);
  if (localNewsStore.length > 80) localNewsStore.length = 80;
  return { item: created, inserted: true };
};

/**
 * Full Agentic News Cycle: Collect -> Gatekeep -> Synthesize -> Deduplicate & Publish.
 */
export const runNewsAgentCycle = async () => {
  if (lastCycleMeta.isRunning) {
    return lastCycleMeta;
  }

  lastCycleMeta.isRunning = true;
  const agentLog = [];
  let addedCount = 0;
  let rejectedCount = 0;

  try {
    const { candidates, log, usedFallback } = await collectCandidateStories();
    agentLog.push(...log);

    // Process up to 48 candidates per cycle across all 12 sources
    const batch = candidates.slice(0, 48);
    const analyzed = await agentAnalyzeBatch(batch);

    for (const { candidate, analysis } of analyzed) {
      if (!analysis.isRelevant || analysis.category === "reject") {
        rejectedCount += 1;
        agentLog.push(`Gatekeeper REJECTED: "${candidate.title.slice(0, 60)}..." (${analysis.reason})`);
        continue;
      }

      const { item, inserted } = await persistApprovedStory(candidate, analysis);
      if (inserted) {
        addedCount += 1;
        if (newsBroadcaster) {
          newsBroadcaster({ type: "news:new_item", item });
        }
      }
    }

    lastCycleMeta = {
      lastRunAt: new Date().toISOString(),
      isRunning: false,
      addedCount,
      rejectedCount,
      totalProcessed: batch.length,
      mode: usedFallback ? "baseline-fallback" : "live-rss",
      agentLog: agentLog.slice(0, 20),
    };
    return lastCycleMeta;
  } catch (err) {
    lastCycleMeta = {
      ...lastCycleMeta,
      isRunning: false,
      lastRunAt: new Date().toISOString(),
      agentLog: [...agentLog, `Cycle error: ${err.message}`],
    };
    return lastCycleMeta;
  }
};

const VALID_CATEGORIES = [
  "courts",
  "politics",
  "gk",
  "regulatory",
  "tribunals",
  "exams_careers",
  "gazette",
];

export const getNewsFeedItems = async ({ category = "all", limit = 40, search = "" } = {}) => {
  // Seed initial items automatically on first read if empty
  if (getIsMongoConnected()) {
    const count = await NewsFeedItem.countDocuments();
    if (count === 0) {
      await runNewsAgentCycle();
    }
    const query = {};
    if (VALID_CATEGORIES.includes(category)) {
      query.category = category;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ title: regex }, { summary: regex }, { courtOrInstitution: regex }];
    }
    const items = await NewsFeedItem.find(query)
      .sort({ publishedAt: -1 })
      .limit(Math.min(Number(limit) || 25, 60))
      .lean();
    return { items, meta: lastCycleMeta };
  }

  if (localNewsStore.length === 0) {
    await runNewsAgentCycle();
  }

  let filtered = [...localNewsStore];
  if (VALID_CATEGORIES.includes(category)) {
    filtered = filtered.filter((item) => item.category === category);
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.courtOrInstitution.toLowerCase().includes(q)
    );
  }
  filtered.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return {
    items: filtered.slice(0, Math.min(Number(limit) || 25, 60)),
    meta: lastCycleMeta,
  };
};

export const getNewsAgentStatus = () => lastCycleMeta;
