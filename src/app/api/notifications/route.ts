import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId) return jsonError(401, "UNAUTHORIZED", "Authentication required.");
  const notifications = await queryAll(
    "SELECT * FROM notifications WHERE org_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 30",
    [auth.activeOrgId, auth.userId]
  );
  return NextResponse.json({ ok: true, notifications });
}

export async function PATCH(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId) return jsonError(401, "UNAUTHORIZED", "Authentication required.", reqId);
  const parsed = z.object({ id: z.string().optional() }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid request.", reqId);

  if (parsed.data.id) {
    await executeSql(
      "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND org_id = ?",
      [nowIso(), parsed.data.id, auth.userId, auth.activeOrgId]
    );
  } else {
    await executeSql(
      "UPDATE notifications SET read_at = ? WHERE user_id = ? AND org_id = ? AND read_at IS NULL",
      [nowIso(), auth.userId, auth.activeOrgId]
    );
  }
  return NextResponse.json({ ok: true });
}
