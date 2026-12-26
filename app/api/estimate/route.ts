import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload, WorkloadInput } from "@/lib/calculator";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<WorkloadInput>;

    if (!Array.isArray(body.trafficCurve) || body.trafficCurve.length !== 24) {
      return NextResponse.json(
        { error: "trafficCurve must be an array of 24 hourly req/s numbers." },
        { status: 400 }
      );
    }

    const result = estimateWorkload({
      name: body.name,
      users: Number(body.users ?? 0),
      trafficCurve: body.trafficCurve.map(Number),
      storageGb: Number(body.storageGb ?? 0),
      dataOutGb: Number(body.dataOutGb ?? 0),
      osControlNeeded: Boolean(body.osControlNeeded),
      dataOnCampus: Boolean(body.dataOnCampus),
      vmSize: body.vmSize,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/estimate error:", err);
    return NextResponse.json(
      { error: "Invalid JSON payload or calculation error." },
      { status: 400 }
    );
  }
}
