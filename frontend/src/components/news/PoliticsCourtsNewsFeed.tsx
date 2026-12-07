"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Scale,
  Landmark,
  Globe2,
  Briefcase,
  Gavel,
  GraduationCap,
  FileCheck2,
  RefreshCw,
  Search,
  ExternalLink,
  Bot,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  BookOpen,
} from "lucide-react";
import {
  newsApi,
  NewsAgentMeta,
  NewsCategory,
  NewsCategoryFilter,
  NewsFeedItem,
} from "@/lib/newsApi";

export default function PoliticsCourtsNewsFeed() {
  const [items, setItems] = useState<NewsFeedItem[]>([]);
  const [meta, setMeta] = useState<NewsAgentMeta | null>(null);
  const [category, setCategory] = useState<NewsCategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await newsApi.fetchFeed({
        category,
        search: search.trim() || undefined,
        limit: 50,
      });
      setItems(data.items || []);
      setMeta(data.meta || null);
    } catch (err: any) {
      setError(err?.message || "Unable to load Intelligence Feed.");
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFeed();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadFeed]);

  const handleAgentRefresh = async () => {
    setRefreshing(true);
    setError(null);
    setRefreshNotice(null);
    try {
      const data = await newsApi.triggerAgentRefresh(category);
      setItems(data.items || []);
      setMeta(data.meta || null);
      if (data.meta) {
        setRefreshNotice(
          `Agent sync complete: checked ${data.meta.totalProcessed} RSS items • ${data.meta.addedCount} new added • ${data.meta.rejectedCount} rejected as off-topic.`
        );
        setTimeout(() => setRefreshNotice(null), 6000);
      }
    } catch (err: any) {
      setError(err?.message || "Agent refresh failed.");
    } finally {
      setRefreshing(false);
    }
  };

  const courtsTribunalsCount = items.filter(
    (i) => i.category === "courts" || i.category === "tribunals"
  ).length;
  const regGazetteCount = items.filter(
    (i) => i.category === "regulatory" || i.category === "gazette"
  ).length;
  const politicsGkExamsCount = items.filter(
    (i) => i.category === "politics" || i.category === "gk" || i.category === "exams_careers"
  ).length;

  const leadStory = items.length > 0 ? items[0] : null;
  const remainingStories = items.length > 1 ? items.slice(1) : [];

  const getCategoryStyles = (cat: NewsCategory) => {
    switch (cat) {
      case "courts":
        return {
          border: "border-l-amber-500",
          pill: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30",
          Icon: Scale,
          label: "courts",
        };
      case "tribunals":
        return {
          border: "border-l-orange-500",
          pill: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30",
          Icon: Gavel,
          label: "tribunals",
        };
      case "regulatory":
        return {
          border: "border-l-purple-500",
          pill: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30",
          Icon: Briefcase,
          label: "tax & regulatory",
        };
      case "gazette":
        return {
          border: "border-l-rose-500",
          pill: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30",
          Icon: FileCheck2,
          label: "gazette",
        };
      case "politics":
        return {
          border: "border-l-emerald-500",
          pill: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
          Icon: Landmark,
          label: "politics",
        };
      case "exams_careers":
        return {
          border: "border-l-indigo-500",
          pill: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30",
          Icon: GraduationCap,
          label: "exams & careers",
        };
      default:
        return {
          border: "border-l-sky-500",
          pill: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30",
          Icon: Globe2,
          label: "general knowledge",
        };
    }
  };

  return (
    <div className="space-y-5">
      {/* Editorial Masthead Banner (Wakheel Obsidian & Amber) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-white border border-zinc-800 p-6 sm:p-7 shadow-lg">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500 text-black text-[10px] font-mono font-black uppercase tracking-wider">
                <Bot className="w-3.5 h-3.5" />
                Agentic AI Desk
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                12 Verified Feeds • 7 Domains
              </span>
              {meta?.lastRunAt && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800/90 border border-zinc-700 text-[10px] font-mono text-zinc-300">
                  <Clock className="w-3 h-3 text-amber-400" />
                  {meta.mode === "live-rss" ? "Live RSS" : "Baseline"} •{" "}
                  {new Date(meta.lastRunAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Wakheel Legal, Regulatory &amp; GK Intelligence Feed
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Courts, NCLT/Tribunals, GST/SEBI/RBI/MCA, Official Gazettes, Politics, Legal Exams &amp; Careers, and Global General Knowledge — filtered and attributed by autonomous agents.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <div className="grid grid-cols-4 gap-2">
              <div className="px-3 py-2.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-center min-w-[66px]">
                <div className="text-lg font-black text-white leading-none">{items.length}</div>
                <div className="text-[10px] font-mono text-zinc-400 mt-1 uppercase">Briefs</div>
              </div>
              <div className="px-3 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-center min-w-[66px]">
                <div className="text-lg font-black text-amber-400 leading-none">{courtsTribunalsCount}</div>
                <div className="text-[10px] font-mono text-amber-300/80 mt-1 uppercase">Bench</div>
              </div>
              <div className="px-3 py-2.5 rounded-2xl bg-purple-500/10 border border-purple-500/25 text-center min-w-[66px]">
                <div className="text-lg font-black text-purple-400 leading-none">{regGazetteCount}</div>
                <div className="text-[10px] font-mono text-purple-300/80 mt-1 uppercase">Tax/Reg</div>
              </div>
              <div className="px-3 py-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-center min-w-[66px]">
                <div className="text-lg font-black text-sky-400 leading-none">{politicsGkExamsCount}</div>
                <div className="text-[10px] font-mono text-sky-300/80 mt-1 uppercase">Pol/GK</div>
              </div>
            </div>

            <button
              onClick={handleAgentRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs transition-all cursor-pointer disabled:opacity-60 shadow-md whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Syncing..." : "Run Agent Refresh"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs, Search & Agent Trace Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-2xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "All Updates", icon: Sparkles },
                { id: "courts", label: "Courts", icon: Scale },
                { id: "tribunals", label: "Tribunals", icon: Gavel },
                { id: "regulatory", label: "Tax & Regulatory", icon: Briefcase },
                { id: "gazette", label: "Gazette", icon: FileCheck2 },
                { id: "politics", label: "Politics", icon: Landmark },
                { id: "exams_careers", label: "Exams & Careers", icon: GraduationCap },
                { id: "gk", label: "General Knowledge", icon: Globe2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCategory(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-zinc-950 dark:bg-amber-500 text-white dark:text-black shadow-xs"
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full xl:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter court, GST, NCLT, exam..."
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
          </div>
        </div>

        {meta && meta.agentLog && meta.agentLog.length > 0 && (
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              onClick={() => setShowTrace((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
            >
              {showTrace ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>
                Agent Execution Trace (Processed: {meta.totalProcessed} • Published: {meta.addedCount} • Gatekeeper Rejected: {meta.rejectedCount})
              </span>
            </button>

            {showTrace && (
              <div className="mt-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 space-y-1 max-h-44 overflow-y-auto">
                {meta.agentLog.map((line, i) => (
                  <div key={i}>• {line}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Refresh Status Banner */}
      {refreshNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>{refreshNotice}</span>
          <span className="text-[10px] font-mono opacity-80">Feed up to date</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          <div className="h-44 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-40 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-center space-y-2">
          <Scale className="w-8 h-8 text-amber-500 mx-auto" />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
            No Matching Stories in This Category Yet
          </h3>
          <p className="text-xs text-zinc-500">
            Try switching to &ldquo;All Updates&rdquo;, clearing your search, or clicking &ldquo;Run Agent Refresh&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Lead Spotlight Card */}
          {leadStory && (() => {
            const st = getCategoryStyles(leadStory.category);
            const LeadIcon = st.Icon;
            return (
              <article
                className={`p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm border-l-4 ${st.border}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-black text-[10px] font-mono font-black uppercase tracking-wider">
                      Lead Brief
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase ${st.pill}`}
                    >
                      <LeadIcon className="w-3 h-3" />
                      {st.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-700 dark:text-zinc-300">
                      {leadStory.impactTag}
                    </span>
                    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      • {leadStory.courtOrInstitution}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {new Date(leadStory.publishedAt).toLocaleDateString()}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-white leading-snug mb-2">
                  {leadStory.title}
                </h2>

                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed mb-4">
                  {leadStory.summary}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    {leadStory.sources.map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-black border border-amber-500/30 text-[11px] font-bold transition-colors"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Read at {src.name}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                    {leadStory.statutesMentioned?.map((statute, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-300"
                      >
                        {statute}
                      </span>
                    ))}
                  </div>

                  {leadStory.agentTrace?.synthesizedBy && (
                    <span className="text-[10px] font-mono text-zinc-400">
                      {leadStory.agentTrace.synthesizedBy} •{" "}
                      {Math.round((leadStory.agentTrace.gatekeeperConfidence || 0.8) * 100)}% confidence
                    </span>
                  )}
                </div>
              </article>
            );
          })()}

          {/* 2-Column Briefing Cards */}
          {remainingStories.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {remainingStories.map((item) => {
                const st = getCategoryStyles(item.category);
                const CardIcon = st.Icon;
                return (
                  <article
                    key={item._id}
                    className={`p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-2xs hover:shadow-md hover:border-amber-500/40 transition-all flex flex-col justify-between gap-4 border-l-4 ${st.border}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase ${st.pill}`}
                          >
                            <CardIcon className="w-3 h-3" />
                            {st.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] font-bold text-zinc-700 dark:text-zinc-300">
                            {item.impactTag}
                          </span>
                          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                            {item.courtOrInstitution}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400">
                          {new Date(item.publishedAt).toLocaleDateString()}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-zinc-900 dark:text-white leading-snug">
                        {item.title}
                      </h3>

                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {item.summary}
                      </p>

                      {item.statutesMentioned && item.statutesMentioned.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {item.statutesMentioned.map((statute, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-300"
                            >
                              {statute}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.sources.map((src, idx) => (
                          <a
                            key={idx}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-500 hover:text-black text-[11px] font-bold text-zinc-700 dark:text-zinc-200 transition-colors"
                          >
                            <span>{src.name}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>

                      {item.agentTrace?.synthesizedBy && (
                        <span className="text-[10px] font-mono text-zinc-400">
                          {item.agentTrace.synthesizedBy} •{" "}
                          {Math.round((item.agentTrace.gatekeeperConfidence || 0.8) * 100)}%
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
