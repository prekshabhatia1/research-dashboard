"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import api from "@/lib/api";
import CompanyCard from "@/components/research/CompanyCard";
import NewsCard from "@/components/research/NewsCard";

export default function ReportDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState("");
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    api.get("/api/reports/" + id)
      .then((res) => {
        setReport(res.data);
        setTitle(res.data.title);
      })
      .catch(() => toast.error("Report not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const saveTitle = async () => {
    try {
      await api.patch("/api/reports/" + id, { title });
      setReport((r: any) => ({ ...r, title }));
      setEditingTitle(false);
      toast.success("Title updated");
    } catch {
      toast.error("Failed to update");
    }
  };

  const addTag = async () => {
    if (!tagInput.trim()) return;
    const newTags = [...(report.tags || []), tagInput.trim()];
    try {
      await api.patch("/api/reports/" + id, { tags: newTags });
      setReport((r: any) => ({ ...r, tags: newTags }));
      setTagInput("");
    } catch {
      toast.error("Failed to add tag");
    }
  };

  const removeTag = async (tag: string) => {
    const newTags = report.tags.filter((t: string) => t !== tag);
    try {
      await api.patch("/api/reports/" + id, { tags: newTags });
      setReport((r: any) => ({ ...r, tags: newTags }));
    } catch {
      toast.error("Failed to remove tag");
    }
  };

  if (loading) return <div className="p-8 text-gray-400 text-sm">Loading...</div>;
  if (!report) return <div className="p-8 text-gray-400 text-sm">Report not found</div>;

  const result = report.result || {};

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <button onClick={() => router.push("/reports")} className="text-sm text-gray-400 hover:text-gray-600 mb-6 block">
        ← Back to Reports
      </button>

      {/* Editable title */}
      <div className="mb-2 flex items-center gap-3">
        {editingTitle ? (
          <>
            <input
              className="text-2xl font-semibold border-b border-brand-500 outline-none flex-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveTitle()}
              autoFocus
            />
            <button onClick={saveTitle} className="text-sm text-brand-600 hover:underline">Save</button>
            <button onClick={() => setEditingTitle(false)} className="text-sm text-gray-400 hover:underline">Cancel</button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold text-gray-900">{report.title}</h1>
            <button onClick={() => setEditingTitle(true)} className="text-xs text-gray-400 hover:text-gray-600">Edit</button>
          </>
        )}
      </div>

      <p className="text-sm text-gray-500 mb-4">{new Date(report.created_at).toLocaleString()}</p>

      {/* Tags */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {report.tags?.map((tag: string) => (
          <span key={tag} className="flex items-center gap-1 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {tag}
            <button onClick={() => removeTag(tag)} className="text-gray-400 hover:text-red-500 ml-1">×</button>
          </span>
        ))}
        <div className="flex items-center gap-1">
          <input
            type="text"
            placeholder="Add tag..."
            className="text-xs border border-gray-300 rounded-full px-2 py-0.5 focus:outline-none w-24"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag()}
          />
          <button onClick={addTag} className="text-xs text-brand-600 hover:underline">Add</button>
        </div>
      </div>

      {/* Original query */}
      <div className="bg-gray-50 rounded-xl px-4 py-3 mb-6">
        <p className="text-xs text-gray-400 mb-1">Original query</p>
        <p className="text-sm text-gray-700">{report.query}</p>
      </div>

      {/* Result sections */}
      <div className="space-y-6">
        {result.summary && (
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-2">Summary</h2>
            <p className="text-sm text-gray-600 leading-relaxed">{result.summary}</p>
          </div>
        )}

        {result.companies?.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">Companies</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.companies.map((c: any) => <CompanyCard key={c.ticker} company={c} />)}
            </div>
          </div>
        )}

        {result.key_insights?.length > 0 && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-blue-800 mb-3">Key Insights</h3>
            <ul className="space-y-2">
              {result.key_insights.map((insight: string, i: number) => (
                <li key={i} className="text-sm text-blue-700 flex gap-2">
                  <span className="text-blue-400 mt-0.5">•</span> {insight}
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.risk_assessment && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-amber-800 mb-2">Risk Assessment</h3>
            <p className="text-sm text-amber-700">{result.risk_assessment}</p>
          </div>
        )}

        {result.news_items?.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">News</h3>
            <div className="space-y-3">
              {result.news_items.map((item: any, i: number) => <NewsCard key={i} item={item} />)}
            </div>
          </div>
        )}

        {result.sources?.length > 0 && (
          <p className="text-xs text-gray-400 border-t pt-4">
            Sources: {result.sources.map((s: any) => s.label).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}
