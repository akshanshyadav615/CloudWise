import { NextResponse } from "next/server";
import { SYSTEM_PARAMETERS } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const rollNo = process.env.ROLL_NO || "2300320100XXX";
  const commit = process.env.VERCEL_GIT_COMMIT_SHA
    ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)
    : process.env.GIT_COMMIT_SHA || "local-dev";

  return NextResponse.json({
    roll_no: rollNo,
    problem: SYSTEM_PARAMETERS.problemNumber,
    commit,
  });
}
