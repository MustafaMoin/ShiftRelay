import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { clearSessionCookie, getCurrentSession, jsonError, revokeAllUserSessions, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ ok: true, authenticated: false, user: null });
  }
  return NextResponse.json({ ok: true, authenticated: true, user: session });
}

const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  displayAlias: z.string().min(2).max(60).optional(),
  locale: z.enum(["en", "vi"]).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const session = await getCurrentSession();
  if (!session) return jsonError(401, "UNAUTHORIZED", "Authentication required.", reqId);

  const parsed = UpdateProfileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid profile fields.", reqId);

  await executeSql(
    `UPDATE users SET
      full_name = COALESCE(?, full_name),
      display_alias = COALESCE(?, display_alias),
      locale = COALESCE(?, locale),
      onboarding_completed = COALESCE(?, onboarding_completed),
      updated_at = ?
     WHERE id = ?`,
    [
      parsed.data.fullName?.trim() ?? null,
      parsed.data.displayAlias?.trim() ?? null,
      parsed.data.locale ?? null,
      parsed.data.onboardingCompleted !== undefined ? (parsed.data.onboardingCompleted ? 1 : 0) : null,
      nowIso(),
      session.userId,
    ]
  );

  const updated = await getCurrentSession();
  return NextResponse.json({ ok: true, user: updated });
}

export async function DELETE(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const session = await getCurrentSession();
  if (!session) return jsonError(401, "UNAUTHORIZED", "Authentication required.", reqId);

  const ts = nowIso();
  await executeSql(
    `INSERT INTO deletion_requests (id, org_id, user_id, scope, status, note, requested_at, completed_at)
     VALUES (?, ?, ?, 'account', 'completed', 'User-initiated account deactivation & personal data anonymization.', ?, ?)`,
    [newId("del"), session.activeOrgId, session.userId, ts, ts]
  );
  await executeSql(
    `UPDATE users SET status = 'deleted', email = ?, full_name = 'Deleted User', display_alias = 'Deleted', updated_at = ? WHERE id = ?`,
    [`deleted-${session.userId}@redacted.local`, ts, session.userId]
  );
  await revokeAllUserSessions(session.userId);
  await writeAuditLog({
    orgId: session.activeOrgId,
    actorUserId: session.userId,
    action: "account.delete",
    targetType: "user",
    targetId: session.userId,
    requestId: reqId,
  });

  const res = NextResponse.json({ ok: true, status: "account_deleted" });
  clearSessionCookie(res);
  return res;
}
