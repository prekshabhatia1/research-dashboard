"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/api";

interface WatchlistItem {
  id: string;
  ticker: string;
  company_name: string;
  added_at: string;
}

export default function WatchlistManager() {
  const [items,   setItems]   = useState<WatchlistItem[]>([]);
  const [ticker,  setTicker]  = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchItems = () =>
    api.get("/api/watchlist/").then((r) => setItems(r.data));

  useEffect(() => { fetchItems(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticker || !company) return;
    setLoading(true);
    try {
      await api.post("/api/watchlist/", {
        ticker,
        company_name: company,
      });
      toast.success(`${ticker.toUpperCase()} added to watchlist`);
      setTicker("");
      setCompany("");
      fetchItems();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to add");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id: string, ticker: string) => {
    try {
      await api.delete(`/api/watchlist/${id}`);
      toast.success(`${ticker} removed`);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {
      toast.error("Failed to remove");
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">Manage Watchlist</h3>

      {/* Add form */}
      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <input
          placeholder="Ticker (e.g. NVDA)"
          value={ticker}
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          className="w-28 border border-gray-300 rounded-lg px-2 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <input
          placeholder="Company name"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="flex-1 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-600 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-brand-700 disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {/* List */}
      {items.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-3">Watchlist is empty</p>
      ) : (
        <div className="space-y-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
            >
              <div>
                <span className="text-sm font-mono font-semibold text-gray-800 mr-2">
                  {item.ticker}
                </span>
                <span className="text-xs text-gray-400">{item.company_name}</span>
              </div>
              <button
                onClick={() => handleRemove(item.id, item.ticker)}
                className="text-xs text-red-400 hover:text-red-600 px-2 py-0.5 rounded hover:bg-red-50"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
