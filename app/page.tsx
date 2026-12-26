"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { RATE_CARD, TRAFFIC_TEMPLATES } from "@/lib/config";
import { estimateWorkload, VmSizeId } from "@/lib/calculator";
import ResultsView from "@/components/ResultsView";
import { Save, ExternalLink } from "lucide-react";

export default function HomePage() {
  const defaultTemplate = TRAFFIC_TEMPLATES[0];

  const [name, setName] = useState(defaultTemplate.name);
  const [users, setUsers] = useState(defaultTemplate.users);
  const [storageGb, setStorageGb] = useState(defaultTemplate.storageGb);
  const [dataOutGb, setDataOutGb] = useState(defaultTemplate.dataOutGb);
  const [osControlNeeded, setOsControlNeeded] = useState(defaultTemplate.osControlNeeded);
  const [dataOnCampus, setDataOnCampus] = useState(defaultTemplate.dataOnCampus);
  const [vmSize, setVmSize] = useState<VmSizeId>("medium");
  const [trafficText, setTrafficText] = useState(defaultTemplate.trafficCurve.join(", "));

  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const trafficCurve = useMemo(() => {
    const nums = trafficText
      .split(",")
      .map((s) => Math.max(0, Number(s.trim()) || 0));
    while (nums.length < 24) nums.push(0);
    return nums.slice(0, 24);
  }, [trafficText]);

  const result = useMemo(
    () =>
      estimateWorkload({
        name,
        users,
        trafficCurve,
        storageGb,
        dataOutGb,
        osControlNeeded,
        dataOnCampus,
        vmSize,
      }),
    [name, users, trafficCurve, storageGb, dataOutGb, osControlNeeded, dataOnCampus, vmSize]
  );

  function applyTemplate(templateId: string) {
    const t = TRAFFIC_TEMPLATES.find((item) => item.id === templateId);
    if (!t) return;
    setName(t.name);
    setUsers(t.users);
    setStorageGb(t.storageGb);
    setDataOutGb(t.dataOutGb);
    setOsControlNeeded(t.osControlNeeded);
    setDataOnCampus(t.dataOnCampus);
    setTrafficText(t.trafficCurve.join(", "));
    setSavedUrl(null);
    setSaveError(null);
  }

  async function handleSaveScenario() {
    setSaving(true);
    setSavedUrl(null);
    setSaveError(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          users,
          trafficCurve,
          storageGb,
          dataOutGb,
          osControlNeeded,
          dataOnCampus,
          vmSize,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || "Could not save scenario.");
      } else {
        setSavedUrl(data.shareUrl);
      }
    } catch {
      setSaveError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Cloud Service-Model & Cost Advisor
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Model your workload against the ABES Cloud rate card, simulate 24-hour elastic scaling, and save shareable scenarios.
        </p>
      </div>

      {/* Quick Templates */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase text-slate-500">Templates:</span>
        {TRAFFIC_TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => applyTemplate(t.id)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700"
          >
            {t.name}
          </button>
        ))}
      </div>

      {/* Workload Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Scenario Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Active Users</label>
            <input
              type="number"
              min={0}
              value={users}
              onChange={(e) => setUsers(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">IaaS VM Size</label>
            <select
              value={vmSize}
              onChange={(e) => setVmSize(e.target.value as VmSizeId)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {Object.values(RATE_CARD.iaasVms).map((vm) => (
                <option key={vm.id} value={vm.id}>
                  {vm.label} — ₹{vm.pricePerHour}/hr
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Storage (GB)</label>
            <input
              type="number"
              min={0}
              value={storageGb}
              onChange={(e) => setStorageGb(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Data Out (GB/month)</label>
            <input
              type="number"
              min={0}
              value={dataOutGb}
              onChange={(e) => setDataOutGb(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input
              id="osControl"
              type="checkbox"
              checked={osControlNeeded}
              onChange={(e) => setOsControlNeeded(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <label htmlFor="osControl" className="text-sm text-slate-700">
              OS-level control needed
            </label>
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input
              id="onCampus"
              type="checkbox"
              checked={dataOnCampus}
              onChange={(e) => setDataOnCampus(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            <label htmlFor="onCampus" className="text-sm text-slate-700">
              Data must stay on campus
            </label>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-slate-700">
            24-Hour Traffic Curve (24 comma-separated req/s values, 00:00 → 23:00)
          </label>
          <input
            type="text"
            value={trafficText}
            onChange={(e) => setTrafficText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveScenario}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Shareable Scenario"}
          </button>

          {savedUrl && (
            <Link
              href={savedUrl}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:underline"
            >
              Saved! Open {savedUrl}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {saveError && <span className="text-xs text-red-600">{saveError}</span>}
        </div>
      </div>

      <ResultsView result={result} />
    </div>
  );
}
