import { NextResponse } from "next/server";
import { queryAll } from "@/lib/db";
import { getCurrentSession, jsonError } from "@/modules/auth/session";

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.isPlatformAdmin) {
    return jsonError(403, "FORBIDDEN", "Platform admin privilege required.");
  }
  const emails = await queryAll(
    "SELECT id, recipient, subject, body_preview, action_url, created_at FROM email_outbox ORDER BY created_at DESC LIMIT 30"
  );
  return NextResponse.json({ ok: true, emails });
}
