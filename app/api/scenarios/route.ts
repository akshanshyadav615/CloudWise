import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureScenariosTable, getPool } from "@/lib/db";
import { estimateWorkload, WorkloadInput } from "@/lib/calculator";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureScenariosTable();
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, name, input_json, result_json, created_at
       FROM scenarios
       ORDER BY created_at DESC
       LIMIT 50;`
    );
    return NextResponse.json({ scenarios: rows });
  } catch (err) {
    console.error("GET /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Database unavailable. Check DATABASE_URL." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<WorkloadInput>;

    if (!Array.isArray(body.trafficCurve) || body.trafficCurve.length !== 24) {
      return NextResponse.json(
        { error: "trafficCurve must contain exactly 24 hourly values." },
        { status: 400 }
      );
    }

    const result = estimateWorkload({
      name: body.name || "Saved Scenario",
      users: Number(body.users ?? 0),
      trafficCurve: body.trafficCurve.map(Number),
      storageGb: Number(body.storageGb ?? 0),
      dataOutGb: Number(body.dataOutGb ?? 0),
      osControlNeeded: Boolean(body.osControlNeeded),
      dataOnCampus: Boolean(body.dataOnCampus),
      vmSize: body.vmSize,
    });

    const id = crypto.randomBytes(5).toString("hex");
    await ensureScenariosTable();
    const pool = getPool();
    await pool.query(
      `INSERT INTO scenarios (id, name, input_json, result_json)
       VALUES ($1, $2, $3::jsonb, $4::jsonb);`,
      [id, result.input.name, JSON.stringify(result.input), JSON.stringify(result)]
    );

    return NextResponse.json({ id, shareUrl: `/scenario/${id}`, result }, { status: 201 });
  } catch (err) {
    console.error("POST /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
