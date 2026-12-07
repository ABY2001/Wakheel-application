import { API_BASE_URL } from "./api";

export type NewsCategory =
  | "courts"
  | "politics"
  | "gk"
  | "regulatory"
  | "tribunals"
  | "exams_careers"
  | "gazette";

export type NewsCategoryFilter = "all" | NewsCategory;

export interface NewsSource {
  name: string;
  url: string;
}

export interface NewsFeedItem {
  _id: string;
  title: string;
  summary: string;
  category: NewsCategory;
  impactTag:
    | "Judgment"
    | "Hearing"
    | "Legislation"
    | "Policy"
    | "Election"
    | "Constitutional"
    | "Global Affairs"
    | "Economy"
    | "Science & Tech"
    | "General Knowledge"
    | "Tax & GST"
    | "SEBI / RBI / MCA"
    | "NCLT / IBC"
    | "Arbitration"
    | "Exam Alert"
    | "Gazette / Notification";
  courtOrInstitution: string;
  statutesMentioned: string[];
  sources: NewsSource[];
  publishedAt: string;
  dedupeKey: string;
  agentTrace?: {
    gatekeeperConfidence?: number;
    gatekeeperReason?: string;
    synthesizedBy?: string;
  };
}

export interface NewsAgentMeta {
  lastRunAt: string | null;
  isRunning: boolean;
  addedCount: number;
  rejectedCount: number;
  totalProcessed: number;
  mode: string;
  agentLog: string[];
}

export const newsApi = {
  async fetchFeed(params?: {
    category?: NewsCategoryFilter;
    search?: string;
    limit?: number;
  }): Promise<{ success: boolean; items: NewsFeedItem[]; meta: NewsAgentMeta }> {
    const query = new URLSearchParams();
    if (params?.category) query.set("category", params.category);
    if (params?.search) query.set("search", params.search);
    if (params?.limit) query.set("limit", String(params.limit));

    const res = await fetch(`${API_BASE_URL}/news?${query.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Failed to load news feed (HTTP ${res.status})`);
    }
    return res.json();
  },

  async triggerAgentRefresh(
    category: NewsCategoryFilter = "all"
  ): Promise<{ success: boolean; items: NewsFeedItem[]; meta: NewsAgentMeta }> {
    const res = await fetch(`${API_BASE_URL}/news/refresh?category=${category}`, {
      method: "POST",
    });
    if (!res.ok) {
      throw new Error(`Agent refresh failed (HTTP ${res.status})`);
    }
    return res.json();
  },
};
