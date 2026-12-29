"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNaira } from "@/lib/format";

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload || {};
  return (
    <div className="min-w-[190px] overflow-hidden rounded-xl border border-[#DCE3EE] bg-white shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)]">
      <div className="bg-[#0D1A3D] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EAD08B]">
        {label}
      </div>
      <div className="space-y-1.5 px-3.5 py-2.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#475569]">
            <span className="size-2 rounded-full bg-[#0D1A3D]" />
            <span>Distributors</span>
          </span>
          <span className="font-semibold text-[#0D1A3D]">
            {formatNaira(point.wholesale || 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#475569]">
            <span className="size-2 rounded-full bg-[#D9A73A]" />
            <span>Standard Buyers</span>
          </span>
          <span className="font-semibold text-[#0D1A3D]">
            {formatNaira(point.retail || 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-1.5 font-bold text-[#0D1A3D]">
          <span>Total</span>
          <span className="font-display">{formatNaira(point.revenue || 0)}</span>
        </div>
        {point.orders !== undefined && (
          <div className="flex items-center justify-between gap-4 text-[11px] text-[#64748B]">
            <span>Orders</span>
            <span className="font-semibold">{point.orders}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload || {};
  return (
    <div className="rounded-xl border border-[#DCE3EE] bg-white px-3.5 py-2.5 text-xs shadow-[0_14px_34px_-12px_rgba(13,26,61,0.22)] tabular-nums">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color || "#0D1A3D" }}
        />
        <span className="font-semibold text-[#0D1A3D]">{item.name}</span>
      </div>
      <p className="mt-1 font-display text-sm font-semibold text-[#0D1A3D]">
        {formatNaira(item.revenue || 0)}{" "}
        <span className="font-sans text-xs font-medium text-[#64748B]">
          ({item.share || 0}%)
        </span>
      </p>
    </div>
  );
}

export function ReportsTrendChart({ trendData = [], chartType = "area" }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      {chartType === "area" ? (
        <AreaChart
          data={trendData}
          margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
        >
          <defs>
            <linearGradient id="reportWholesaleFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0D1A3D" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#0D1A3D" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="reportRetailFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D9A73A" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#D9A73A" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="4 4"
            vertical={false}
            stroke="#E5EBF3"
          />
          <XAxis
            dataKey="month"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            minTickGap={16}
            tick={{ fill: "#64748B" }}
          />
          <YAxis
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={54}
            tick={{ fill: "#64748B" }}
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
            content={<RevenueTooltip />}
          />
          <Area
            type="monotone"
            dataKey="wholesale"
            name="Distributors"
            stroke="#0D1A3D"
            strokeWidth={2.5}
            fill="url(#reportWholesaleFill)"
            activeDot={{ r: 5, fill: "#0D1A3D", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="retail"
            name="Standard Buyers"
            stroke="#D9A73A"
            strokeWidth={2.5}
            fill="url(#reportRetailFill)"
            activeDot={{ r: 5, fill: "#D9A73A", stroke: "#FFFFFF", strokeWidth: 2 }}
          />
        </AreaChart>
      ) : (
        <BarChart
          data={trendData}
          margin={{ top: 12, right: 16, left: 0, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="4 4"
            vertical={false}
            stroke="#E5EBF3"
          />
          <XAxis
            dataKey="month"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            minTickGap={16}
            tick={{ fill: "#64748B" }}
          />
          <YAxis
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={54}
            tick={{ fill: "#64748B" }}
            tickFormatter={(v) =>
              v >= 1000000
                ? `₦${(v / 1000000).toFixed(1)}m`
                : v >= 1000
                  ? `₦${Math.round(v / 1000)}k`
                  : `₦${v}`
            }
          />
          <Tooltip
            content={<RevenueTooltip />}
            cursor={{ fill: "#F4F7FC" }}
          />
          <Bar
            dataKey="wholesale"
            name="Distributors"
            stackId="rev"
            fill="#0D1A3D"
            radius={[0, 0, 2, 2]}
            maxBarSize={42}
          />
          <Bar
            dataKey="retail"
            name="Standard Buyers"
            stackId="rev"
            fill="#D9A73A"
            radius={[6, 6, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}

export function ReportsCategoryDonut({ mixData = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={mixData}
          dataKey="revenue"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={70}
          outerRadius={104}
          paddingAngle={2.5}
          stroke="#FFFFFF"
          strokeWidth={2}
        >
          {mixData.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<CategoryTooltip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}
