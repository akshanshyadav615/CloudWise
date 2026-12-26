import { NextRequest, NextResponse } from "next/server";
import { ensureScenariosTable, getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await ensureScenariosTable();
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, name, input_json, result_json, created_at
       FROM scenarios
       WHERE id = $1
       LIMIT 1;`,
      [id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }

    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error("GET /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Database error while loading scenario." },
      { status: 500 }
    );
  }
}
