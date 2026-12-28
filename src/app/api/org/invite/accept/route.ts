import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { hashToken } from "@/modules/auth/crypto";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const AcceptSchema = z.object({ token: z.string().min(10) });

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth) return jsonError(401, "UNAUTHORIZED", "Sign in before accepting an invitation.", reqId);

  const parsed = AcceptSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Missing invite token.", reqId);

  const inv = await queryOne<Record<string, unknown>>(
    "SELECT * FROM invitations WHERE token_hash = ?",
    [hashToken(parsed.data.token)]
  );
  if (!inv || inv.revoked_at || inv.accepted_at || new Date(String(inv.expires_at)).getTime() <= Date.now()) {
    return jsonError(400, "INVALID_INVITE", "Invitation token is invalid, already used, or expired.", reqId);
  }

  const ts = nowIso();
  await executeSql(
    `INSERT OR IGNORE INTO memberships (id, org_id, user_id, role, department, status, invited_by, created_at)
     VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
    [newId("mem"), String(inv.org_id), auth.userId, String(inv.role), String(inv.department), String(inv.invited_by), ts]
  );
  await executeSql("UPDATE invitations SET accepted_at = ? WHERE id = ?", [ts, String(inv.id)]);
  return NextResponse.json({ ok: true, orgId: String(inv.org_id), role: String(inv.role) });
}
