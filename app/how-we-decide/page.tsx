import { RATE_CARD, SYSTEM_PARAMETERS } from "@/lib/config";

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">How CloudWise Decides</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every recommendation rule and cost formula is deterministic and defined in <code>lib/config.ts</code> and <code>lib/calculator.ts</code>.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">1. Service Model Rules</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <strong>IaaS:</strong> Chosen when <em>OS-level / root control</em> is required.
          </li>
          <li>
            <strong>SaaS:</strong> Chosen when OS control is not needed, peak traffic is ≤ 80 req/s, and user count × ₹{RATE_CARD.saas.pricePerUserPerMonth}/mo ≤ ₹18,000.
          </li>
          <li>
            <strong>PaaS:</strong> Default for scalable web workloads without OS-level control requirements.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">2. Deployment Model Rules</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <strong>Hybrid:</strong> Chosen when data must stay on campus AND traffic is bursty (peak ÷ average req/s ≥ 2.2).
          </li>
          <li>
            <strong>Private:</strong> Chosen when data must stay on campus with steady traffic.
          </li>
          <li>
            <strong>Community:</strong> Chosen for shared college/campus workloads with ≥ 500 users and no private campus constraint.
          </li>
          <li>
            <strong>Public:</strong> Default when data has no on-campus restriction.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">3. Elasticity Formula & Parameters</h2>
        <p className="mt-2 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-800">
          instances_needed = max({SYSTEM_PARAMETERS.minInstances}, ceil(req_per_sec / (instance_capacity * {SYSTEM_PARAMETERS.targetUtilisation})))
        </p>
        <p className="mt-2 text-sm text-slate-700">
          Scale-up delay is <strong>{SYSTEM_PARAMETERS.scaleUpDelayHours} hour</strong>: any hour where{" "}
          <code>needed[h] &gt; needed[h-1]</code> is flagged as an SLA breach hour because the new instance only serves traffic starting the following hour.
        </p>
      </section>
    </div>
  );
}
