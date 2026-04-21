import { CompanyOverview } from "@/types";

function fmt(num: number): string {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(1)}T`;
  if (num >= 1e9)  return `$${(num / 1e9).toFixed(1)}B`;
  if (num >= 1e6)  return `$${(num / 1e6).toFixed(1)}M`;
  return `$${num.toFixed(2)}`;
}

export default function CompanyCard({ company }: { company: CompanyOverview }) {
  const isPositive = company.change_pct >= 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="inline-block bg-gray-100 text-gray-700 text-xs font-mono font-semibold px-2 py-0.5 rounded mb-1">
            {company.ticker}
          </span>
          <h4 className="text-sm font-semibold text-gray-900">{company.name}</h4>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold text-gray-900">${company.price.toFixed(2)}</p>
          <p className={`text-xs font-medium ${isPositive ? "text-green-600" : "text-red-600"}`}>
            {isPositive ? "▲" : "▼"} {Math.abs(company.change_pct).toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Market Cap", value: fmt(company.market_cap) },
          { label: "P/E Ratio",  value: company.pe_ratio > 0 ? company.pe_ratio.toFixed(1) : "N/A" },
          { label: "Revenue",    value: fmt(company.revenue) },
          { label: "EPS",        value: `$${company.eps.toFixed(2)}` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
            <p className="text-xs text-gray-400 mb-0.5">{label}</p>
            <p className="text-sm font-semibold text-gray-800">{value}</p>
          </div>
        ))}
      </div>

      {/* Source badge */}
      <p className="text-xs text-gray-300 mt-3">Source: Yahoo Finance</p>
    </div>
  );
}
