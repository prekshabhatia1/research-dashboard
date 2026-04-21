// ── Auth ──────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "analyst";
  org_id: string;
}

// ── Research ──────────────────────────────────────────
export interface ResearchQuery {
  id: string;
  query: string;
  created_at: string;
  status: "pending" | "complete" | "error";
}

export interface ResearchReport {
  id: string;
  title: string;
  query: string;
  result: ReportResult;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ReportResult {
  summary: string;
  companies: CompanyOverview[];
  news_items: NewsItem[];
  risk_assessment?: string;
  sources: Source[];
}

export interface CompanyOverview {
  ticker: string;
  name: string;
  price: number;
  change_pct: number;
  market_cap: number;
  pe_ratio: number;
  revenue: number;
  eps: number;
}

export interface NewsItem {
  title: string;
  source: string;
  url: string;
  published_at: string;
  sentiment: "positive" | "negative" | "neutral";
  summary: string;
}

export interface Source {
  label: string;   // e.g. "Yahoo Finance", "NewsAPI", "SEC Filing"
  url?: string;
}

// ── Watchlist ─────────────────────────────────────────
export interface WatchlistItem {
  id: string;
  ticker: string;
  company_name: string;
  added_at: string;
}
