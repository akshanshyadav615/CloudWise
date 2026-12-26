"use client";

import { useEffect, useState } from "react";
import type { EstimateOutput } from "@/lib/calculator";

interface ScenarioRecord {
  id: string;
  name: string;
  result_json: EstimateOutput;
  created_at: string;
}

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ComparePage() {
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          const list = data.scenarios as ScenarioRecord[];
          setScenarios(list);
          if (list.length >= 1) setLeftId(list[0].id);
          if (list.length >= 2) setRightId(list[1].id);
        }
      })
      .catch(() => setError("Failed to load saved scenarios."))
      .finally(() => setLoading(false));
  }, []);

  const left = scenarios.find((s) => s.id === leftId);
  const right = scenarios.find((s) => s.id === rightId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Side-by-Side Scenario Comparison</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pick any two scenarios saved in Postgres to compare service models, costs, and scaling waste.
        </p>
      </div>

      {loading && <div className="text-sm text-slate-500">Loading saved scenarios...</div>}
      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {!loading && !error && scenarios.length < 2 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          Save at least <strong>two scenarios</strong> from the calculator page first so you can compare them side by side.
        </div>
      )}

      {scenarios.length >= 2 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Scenario A</label>
              <select
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Scenario B</label>
              <select
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {left && right && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <th className="p-3">Metric</th>
                    <th className="p-3">{left.name}</th>
                    <th className="p-3">{right.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-medium">Recommended Service</td>
                    <td className="p-3">{left.result_json.recommendation.serviceModel}</td>
                    <td className="p-3">{right.result_json.recommendation.serviceModel}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Deployment Model</td>
                    <td className="p-3">{left.result_json.recommendation.deploymentModel}</td>
                    <td className="p-3">{right.result_json.recommendation.deploymentModel}</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Cheapest Option</td>
                    <td className="p-3">
                      {left.result_json.cheapestOption.model} (
                      {formatINR(left.result_json.cheapestOption.total)})
                    </td>
                    <td className="p-3">
                      {right.result_json.cheapestOption.model} (
                      {formatINR(right.result_json.cheapestOption.total)})
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Peak RPS</td>
                    <td className="p-3">{left.result_json.elasticity.peakRps} req/s</td>
                    <td className="p-3">{right.result_json.elasticity.peakRps} req/s</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Over-provisioning Waste</td>
                    <td className="p-3">
                      {left.result_json.elasticity.overProvisioningWastePct}%
                    </td>
                    <td className="p-3">
                      {right.result_json.elasticity.overProvisioningWastePct}%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Scaling Savings / mo</td>
                    <td className="p-3">
                      {formatINR(left.result_json.elasticity.monthlyMoneySaved)}
                    </td>
                    <td className="p-3">
                      {formatINR(right.result_json.elasticity.monthlyMoneySaved)}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">SLA Breach Hours</td>
                    <td className="p-3">
                      {left.result_json.elasticity.slaBreachHours.length} hr(s)
                    </td>
                    <td className="p-3">
                      {right.result_json.elasticity.slaBreachHours.length} hr(s)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium">Optimal Mixed Plan Compute</td>
                    <td className="p-3">
                      {formatINR(left.result_json.mixedPlan.monthlyTotalCompute)}
                    </td>
                    <td className="p-3">
                      {formatINR(right.result_json.mixedPlan.monthlyTotalCompute)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
