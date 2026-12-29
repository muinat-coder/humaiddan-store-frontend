"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNaira } from "@/lib/format";

export default function AdminTrendChart({ chartData = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={chartData}
        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="revWholesaleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0D1A3D" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#0D1A3D" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="revRetailGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D9A73A" stopOpacity={0.34} />
            <stop offset="100%" stopColor="#D9A73A" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid
          vertical={false}
          strokeDasharray="4 4"
          stroke="#E8EEF5"
        />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "#64748B", fontWeight: 500 }}
          dy={8}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          width={46}
          tick={{ fontSize: 11, fill: "#64748B" }}
          tickFormatter={(v) =>
            v >= 1000000
              ? `₦${(v / 1000000).toFixed(1)}m`
              : v >= 1000
                ? `₦${Math.round(v / 1000)}k`
                : `₦${v}`
          }
        />
        <Tooltip
          cursor={{ stroke: "#CBD5E1", strokeWidth: 1, strokeDasharray: "4 4" }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const total = payload.reduce(
              (sum, entry) => sum + (Number(entry.value) || 0),
              0
            );
            return (
              <div className="min-w-[190px] rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)]">
                <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  {label}
                </p>
                <div className="mt-2 space-y-1.5">
                  {payload.map((entry) => (
                    <div
                      key={entry.dataKey}
                      className="flex items-center justify-between gap-4 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-gray-600">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-semibold text-[#0D1A3D] tabular-nums">
                        {formatNaira(entry.value || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2 text-xs font-bold text-[#0D1A3D]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatNaira(total)}</span>
                </div>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="wholesale"
          name="Distributors"
          stroke="#0D1A3D"
          strokeWidth={2.5}
          fill="url(#revWholesaleGrad)"
          activeDot={{ r: 5, fill: "#0D1A3D", stroke: "#FFFFFF", strokeWidth: 2 }}
        />
        <Area
          type="monotone"
          dataKey="retail"
          name="Standard Buyers"
          stroke="#D9A73A"
          strokeWidth={2.5}
          fill="url(#revRetailGrad)"
          activeDot={{ r: 5, fill: "#D9A73A", stroke: "#FFFFFF", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
