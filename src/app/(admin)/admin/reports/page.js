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
import { toast } from "sonner";
import { salesTrend, categoryMix } from "@/mocks/dashboard";
import { formatNaira } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reports & Analytics"
        description="Illustrative sales, category share, and wholesale growth trends."
        actions={
          <Button size="sm" variant="outline" shape="rounded" onClick={() => toast.success("CSV export simulated")}>
            Export CSV
          </Button>
        }
      />

      <section className="rounded-xl border border-gray-300 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Wholesale Revenue Trajectory</h2>
        <div className="mt-5 h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={salesTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={colorTokens.gray[300]} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={11} tickFormatter={(v) => `₦${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(val) => formatNaira(val)} />
              <Area type="monotone" dataKey="wholesale" stroke={colorTokens.primary[500]} fill={colorTokens.primary[500]} fillOpacity={0.12} strokeWidth={2} />
              <Area type="monotone" dataKey="retail" stroke={colorTokens.accent[700]} fill={colorTokens.accent[500]} fillOpacity={0.22} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-gray-300 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Revenue by Department</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm tabular-nums">
            <thead className="border-b border-gray-300 text-xs uppercase text-gray-600">
              <tr><th className="py-2">Department</th><th className="py-2">Share</th><th className="py-2 text-right">Revenue</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {categoryMix.map((c) => (
                <tr key={c.name}>
                  <td className="py-3 font-semibold text-primary-500">{c.name}</td>
                  <td className="py-3 text-gray-600">{c.share}%</td>
                  <td className="py-3 text-right font-bold">{formatNaira(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
