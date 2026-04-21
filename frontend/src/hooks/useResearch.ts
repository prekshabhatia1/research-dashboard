import { useState } from "react";
import api from "@/lib/api";
import { ReportResult } from "@/types";

export function useResearch() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runQuery = async (query: string, tags: string[] = []) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.post("/api/research/query", { query, tags, save: true });
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Research failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return { runQuery, loading, result, error };
}
