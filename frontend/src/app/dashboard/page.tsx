"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/hooks/useAuth";

export default function DashboardPage() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [watchlist,     setWatchlist]     = useState<any[]>([]);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    if (!user) { router.push("/auth/login"); return; }
    Promise.all([api.get("/api/reports/"), api.get("/api/watchlist/")])
      .then(([r, w]) => { setRecentReports(r.data.slice(0, 5)); setWatchlist(w.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleLogout = () => { logout(); router.push("/auth/login"); };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="font-semibold text-gray-900">Research Dashboard</span>
          {[["Dashboard","/dashboard"],["New Research","/research"],["Reports","/reports"],["Watchlist","/watchlist"]].map(([l,h]) => (
            <button key={h} onClick={() => router.push(h)} className="text-sm text-gray-600 hover:text-gray-900">{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-400">{user?.name} · {user?.org_name}</span>
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">{user?.role}</span>
          <button onClick={handleLogout} className="text-xs text-gray-400 hover:text-gray-600">Logout</button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Welcome back, {user?.name?.split(" ")[0]}</h1>
        <p className="text-gray-500 text-sm mb-8">{user?.org_name}</p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            ["New Research","Ask the AI agent a research question","/research","bg-brand-600"],
            ["Saved Reports","Browse and search past research","/reports","bg-gray-800"],
            ["Watchlist","Companies you are tracking","/watchlist","bg-teal-600"],
          ].map(([label,desc,href,color]) => (
            <button key={href} onClick={() => router.push(href)}
              className={color + " text-white rounded-xl p-5 text-left hover:opacity-90 transition-opacity"}>
              <p className="font-semibold text-sm mb-1">{label}</p>
              <p className="text-xs opacity-80">{desc}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Recent Research</h2>
            {loading ? <div className="text-gray-400 text-sm">Loading...</div>
            : recentReports.length === 0
              ? <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-400 text-sm">
                  No research yet.{" "}
                  <button onClick={() => router.push("/research")} className="text-brand-600 hover:underline">Run your first query</button>
                </div>
              : <div className="space-y-2">
                  {recentReports.map((r) => (
                    <div key={r.id} onClick={() => router.push("/reports/" + r.id)}
                      className="bg-white border border-gray-200 rounded-xl p-4 cursor-pointer hover:border-brand-300 transition-colors">
                      <p className="text-sm font-medium text-gray-900 mb-1">{r.title}</p>
                      <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                  <button onClick={() => router.push("/reports")} className="text-xs text-brand-600 hover:underline pt-1 block">View all →</button>
                </div>
            }
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Watchlist</h2>
            {watchlist.length === 0
              ? <div className="bg-white border border-gray-200 rounded-xl p-4 text-center text-gray-400 text-sm">No companies yet</div>
              : <div className="space-y-2">
                  {watchlist.map((item) => (
                    <div key={item.id} onClick={() => router.push("/research?q=" + item.ticker)}
                      className="bg-white border border-gray-200 rounded-xl px-4 py-3 cursor-pointer hover:border-brand-300 transition-colors">
                      <p className="text-sm font-mono font-semibold text-gray-900">{item.ticker}</p>
                      <p className="text-xs text-gray-500">{item.company_name}</p>
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
