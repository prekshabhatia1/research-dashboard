"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import api from "@/lib/api";

export default function WatchlistPage() {
  const router = useRouter();
  const [items,   setItems]   = useState<any[]>([]);
  const [ticker,  setTicker]  = useState("");
  const [cname,   setCname]   = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/api/watchlist/")
      .then((r) => setItems(r.data))
      .catch(() => toast.error("Failed to load watchlist"))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker.trim() || !cname.trim()) return;
    try {
      const res = await api.post("/api/watchlist/", { ticker: ticker.toUpperCase(), company_name: cname });
      setItems((prev) => [res.data, ...prev]);
      setTicker(""); setCname("");
      toast.success("Added to watchlist");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to add");
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await api.delete("/api/watchlist/" + id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success("Removed");
    } catch {
      toast.error("Failed to remove");
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Watchlist</h1>

      {/* Add form */}
      <form onSubmit={handleAdd} className="bg-white border border-gray-200 rounded-xl p-4 mb-6 flex gap-3">
        <input
          type="text" placeholder="Ticker (e.g. NVDA)" value={ticker}
          onChange={(e) => setTicker(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <input
          type="text" placeholder="Company name" value={cname}
          onChange={(e) => setCname(e.target.value)}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button type="submit" className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700">
          Add
        </button>
      </form>

      {/* List */}
      {loading ? (
        <div className="text-gray-400 text-sm text-center py-12">Loading...</div>
      ) : items.length === 0 ? (
        <div className="text-center text-gray-400 py-12 text-sm">No companies in your watchlist yet</div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex items-center justify-between">
              <div
                className="flex items-center gap-4 cursor-pointer flex-1"
                onClick={() => router.push("/research?q=" + item.ticker)}
              >
                <span className="font-mono font-semibold text-gray-900 text-sm w-16">{item.ticker}</span>
                <span className="text-sm text-gray-600">{item.company_name}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.push("/research?q=Analyze " + item.ticker)}
                  className="text-xs text-brand-600 hover:underline"
                >
                  Research
                </button>
                <button onClick={() => handleRemove(item.id)} className="text-xs text-gray-300 hover:text-red-500">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
