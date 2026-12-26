import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureScenariosTable, getPool } from "@/lib/db";
import type { EstimateOutput } from "@/lib/calculator";
import ResultsView from "@/components/ResultsView";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  await ensureScenariosTable();
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT id, name, result_json, created_at FROM scenarios WHERE id = $1 LIMIT 1;`,
    [id]
  );

  if (rows.length === 0) {
    notFound();
  }

  const row = rows[0];
  const result = row.result_json as EstimateOutput;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Calculator
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{row.name}</h1>
          <p className="text-xs text-slate-500">
            Scenario ID: <code>{row.id}</code> · Saved{" "}
            {new Date(row.created_at).toLocaleString()}
          </p>
        </div>
        <Link
          href="/compare"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
        >
          Compare with another scenario
        </Link>
      </div>

      <ResultsView result={result} />
    </div>
  );
}
