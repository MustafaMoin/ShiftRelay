import { NextResponse } from "next/server";
import { ensureDbReady } from "@/lib/db";
import { env, getPublicCapabilities } from "@/lib/env";

export async function GET() {
  try {
    const db = await ensureDbReady();
    await db.execute("SELECT 1 AS ok");
    return NextResponse.json({
      ok: true,
      status: "healthy",
      buildId: env.buildId,
      database: "connected",
      databaseMode: env.databaseMode,
      capabilities: getPublicCapabilities(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, status: "degraded", database: "error", buildId: env.buildId },
      { status: 503 }
    );
  }
}
