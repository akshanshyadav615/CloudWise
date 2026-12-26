"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import type { EstimateOutput } from "@/lib/calculator";
import { AlertTriangle, CheckCircle2, TrendingDown, Layers } from "lucide-react";

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ResultsView({ result }: { result: EstimateOutput }) {
  const { recommendation, costComparison, cheapestOption, elasticity, mixedPlan, breakEven } =
    result;

  const costChartData = costComparison.map((c) => ({
    name: c.model.replace("On-Demand ", "OD ").replace("Reserved ", "Res "),
    Compute: c.compute,
    Storage: c.storage,
    Transfer: c.transfer,
  }));

  return (
    <div className="space-y-6">
      {/* Recommendation Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Recommended Service Model
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {recommendation.serviceModel}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {recommendation.serviceReason}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Deployment Model
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {recommendation.deploymentModel}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {recommendation.deploymentReason}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Cheapest Option (30 Days)
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {cheapestOption.model}
          </div>
          <p className="mt-1 text-sm font-semibold text-emerald-800">
            {formatINR(cheapestOption.total)} / month
          </p>
        </div>
      </div>

      {/* Monthly Cost Comparison Table + Stacked Bar Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Monthly Cost Breakdown (30-day / 720-hour month)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Option</th>
                <th className="py-2 px-3 text-right">Compute</th>
                <th className="py-2 px-3 text-right">Storage</th>
                <th className="py-2 px-3 text-right">Transfer</th>
                <th className="py-2 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costComparison.map((row) => (
                <tr
                  key={row.key}
                  className={row.key === cheapestOption.key ? "bg-emerald-50/50 font-medium" : ""}
                >
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5">
                      <span>{row.model}</span>
                      {row.key === cheapestOption.key && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="text-xs font-normal text-slate-500">{row.notes}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right">{formatINR(row.compute)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(row.storage)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(row.transfer)}</td>
                  <td className="py-2.5 pl-3 text-right font-semibold">{formatINR(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(val: number) => formatINR(val)} />
              <Legend />
              <Bar dataKey="Compute" stackId="a" fill="#2563eb" />
              <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="Transfer" stackId="a" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Elasticity Simulator */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Elasticity Simulator (24 Hours · {elasticity.vmUsed.label})
            </h2>
            <p className="text-xs text-slate-500">
              Target utilisation: 70% · Minimum: 1 instance · Scale-up delay: 1 hour
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800">
              Peak-Fixed Waste: {elasticity.overProvisioningWastePct}%
            </span>
            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-800">
              <TrendingDown className="h-3.5 w-3.5" />
              Saved: {formatINR(elasticity.monthlyMoneySaved)}/mo
            </span>
          </div>
        </div>

        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={elasticity.points}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="stepAfter"
                dataKey="peakFixedInstances"
                name="Fixed Peak Provisioning"
                stroke="#ef4444"
                strokeDasharray="5 5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="stepAfter"
                dataKey="neededInstances"
                name="Instances Needed"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 2 }}
              />
              <Line
                type="stepAfter"
                dataKey="activeInstances"
                name="Active (1h Delay)"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            <span>
              SLA Breach Hours (caused by 1-hour scale-up delay):{" "}
              {elasticity.slaBreachHours.length === 0
                ? "None"
                : elasticity.slaBreachHours
                    .map((h) => `${String(h).padStart(2, "0")}:00`)
                    .join(", ")}
            </span>
          </div>
        </div>
      </div>

      {/* Bonus Features: Mixed Plan + Break-Even Chart */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Bonus: Optimal Mixed Plan (Reserved + On-Demand)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Automatically picks the cheapest combination of always-on reserved instances plus elastic on-demand peaks.
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Base Reserved Instances</span>
              <span className="font-semibold">{mixedPlan.baseReservedInstances}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Reserved Compute / mo</span>
              <span>{formatINR(mixedPlan.monthlyReservedCompute)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">On-Demand Peak Compute / mo</span>
              <span>{formatINR(mixedPlan.monthlyOnDemandCompute)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold">
              <span>Total Compute / mo</span>
              <span className="text-blue-700">{formatINR(mixedPlan.monthlyTotalCompute)}</span>
            </div>
            <div className="flex justify-between text-xs text-emerald-700">
              <span>Saves vs All On-Demand</span>
              <span>{formatINR(mixedPlan.savingsVsAllOnDemand)}/mo</span>
            </div>
            <div className="flex justify-between text-xs text-emerald-700">
              <span>Saves vs All Reserved</span>
              <span>{formatINR(mixedPlan.savingsVsAllReserved)}/mo</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Bonus: Break-Even Analysis (36 Months)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            On-Premise vs {breakEven.comparedAgainst}:{" "}
            <strong className="text-slate-900">
              {breakEven.breakEvenMonth
                ? `On-Premise breaks even at Month ${breakEven.breakEvenMonth}`
                : "Cloud stays cheaper through Month 36"}
            </strong>
          </p>
          <div className="mt-3 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={breakEven.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val: number) => formatINR(val)} labelFormatter={(l) => `Month ${l}`} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="onPremCumulative"
                  name="On-Premise"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cheapestCloudCumulative"
                  name={breakEven.comparedAgainst}
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
