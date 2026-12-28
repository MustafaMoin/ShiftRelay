import { NextResponse } from "next/server";
import { getPublicCapabilities } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    ...getPublicCapabilities(),
  });
}
