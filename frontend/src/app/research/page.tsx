"use client";
import { useState } from "react";
import { useResearch } from "@/hooks/useResearch";
import CompanyCard from "@/components/research/CompanyCard";
import NewsCard from "@/components/research/NewsCard";
import StockChart from "@/components/charts/StockChart";

const EXAMPLE_QUERIES = [
  "Analyze NVIDIA's recent performance and compare with AMD",
  "Give me Tesla stock performance this quarter and key risks",
  "What does NVIDIA's 10-K say about gross margin and data center revenue?",
];

export default function ResearchPage() {
  const [query, setQuery] = useState("");
  const { runQuery, loading, result, error } = useResearch();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) runQuery(query);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">Research Query</h1>
      <p className="text-gray-500 text-sm mb-6">
        Ask anything about stocks, earnings, news, or filings. The AI agent fetches only the data it needs.
      </p>

      {/* Query input */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex gap-3">
          <textarea
            className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500"
            rows={3}
            placeholder="e.g. Analyze NVIDIA's Q3 earnings and compare with AMD..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="bg-brand-600 text-white px-6 rounded-xl text-sm font-medium hover:bg-brand-700 disabled:opacity-50 self-start mt-0"
          >
            {loading ? "Researching..." : "Run"}
          </button>
        </div>
      </form>

      {/* Example queries */}
      {!result && !loading && (
        <div className="mb-8">
          <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Try an example</p>
          <div className="flex flex-col gap-2">
            {EXAMPLE_QUERIES.map((q) => (
              <button
                key={q}
                onClick={() => { setQuery(q); runQuery(q); }}
                className="text-left text-sm text-brand-600 hover:underline"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-3 text-gray-500 text-sm py-12 justify-center">
          <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          AI agent is fetching and analyzing data...
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{(result as any).title}</h2>
            <p className="text-gray-600 text-sm leading-relaxed">{result.summary}</p>
          </div>

          {/* Company cards */}
          {result.companies?.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">Companies</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.companies.map((c) => (
                  <CompanyCard key={c.ticker} company={c} />
                ))}
              </div>
            </div>
          )}

          {/* Key insights */}
          {(result as any).key_insights?.length > 0 && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-blue-800 mb-3">Key Insights</h3>
              <ul className="space-y-2">
                {(result as any).key_insights.map((insight: string, i: number) => (
                  <li key={i} className="text-sm text-blue-700 flex gap-2">
                    <span className="text-blue-400 mt-0.5">•</span> {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Risk assessment */}
          {result.risk_assessment && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-amber-800 mb-2">Risk Assessment</h3>
              <p className="text-sm text-amber-700">{result.risk_assessment}</p>
            </div>
          )}

          {/* News */}
          {result.news_items?.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">Recent News</h3>
              <div className="space-y-3">
                {result.news_items.map((item, i) => (
                  <NewsCard key={i} item={item} />
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          {result.sources?.length > 0 && (
            <div className="border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-400">
                Sources: {result.sources.map((s) => s.label).join(" · ")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
