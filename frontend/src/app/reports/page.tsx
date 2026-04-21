"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import api from "@/lib/api";

interface Report {
  id: string;
  title: string;
  query: string;
  tags: string[];
  created_at: string;
}

export default function ReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search)    params.search = search;
      if (activeTag) params.tag    = activeTag;
      const res = await api.get("/api/reports/", { params });
      setReports(res.data);
    } catch {
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReports(); fetchTags(); }, []);
  useEffect(() => { fetchReports(); }, [search, activeTag]);

  const fetchTags = async () => {
    try {
      const res = await api.get("/api/reports/meta/tags");
      setTags(res.data);
    } catch {}
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this report?")) return;
    try {
      await api.delete("/api/reports/" + id);
      toast.success("Report deleted");
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Saved Reports</h1>
        <button
          onClick={() => router.push("/research")}
          className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700"
        >
          + New Research
        </button>
      </div>

      <input
        type="text"
        placeholder="Search reports..."
        className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-brand-500"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {["", ...tags].map((tag) => (
            <button
              key={tag || "all"}
              onClick={() => setActiveTag(tag)}
              className={"text-xs px-3 py-1 rounded-full border " + (
                activeTag === tag
                  ? "bg-brand-600 text-white border-brand-600"
                  : "border-gray-300 text-gray-600 hover:border-brand-400"
              )}
            >
              {tag || "All"}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-center text-gray-400 py-16 text-sm">Loading...</div>
      ) : reports.length === 0 ? (
        <div className="text-center text-gray-400 py-16">
          <p className="text-lg mb-2">No reports yet</p>
          <p className="text-sm">Run a research query to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div key={report.id} className="bg-white border border-gray-200 rounded-xl p-4 hover:border-brand-300 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 cursor-pointer" onClick={() => router.push("/reports/" + report.id)}>
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">{report.title}</h3>
                  <p className="text-xs text-gray-500 line-clamp-1">{report.query}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-gray-400">{new Date(report.created_at).toLocaleDateString()}</span>
                    {report.tags.map((tag) => (
                      <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{tag}</span>
                    ))}
                  </div>
                </div>
                <button onClick={() => handleDelete(report.id)} className="text-gray-300 hover:text-red-500 text-sm flex-shrink-0">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
