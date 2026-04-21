"use client";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface Props {
  data: { date: string; close: number }[];
  ticker: string;
}

export default function StockChart({ data, ticker }: Props) {
  if (!data || data.length === 0) return null;

  // Show only every Nth label so the X axis doesn't crowd
  const step = Math.max(1, Math.floor(data.length / 6));

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h4 className="text-sm font-semibold text-gray-700 mb-4">{ticker} — Price History</h4>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            tickFormatter={(v, i) => (i % step === 0 ? v.slice(5) : "")} // Show MM-DD
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#9ca3af" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}`}
            domain={["auto", "auto"]}
            width={55}
          />
          <Tooltip
            formatter={(value: number) => [`$${value.toFixed(2)}`, "Close"]}
            labelFormatter={(label) => `Date: ${label}`}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
          />
          <Line
            type="monotone"
            dataKey="close"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="text-xs text-gray-300 mt-2">Source: Yahoo Finance</p>
    </div>
  );
}
