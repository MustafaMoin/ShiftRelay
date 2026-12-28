import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentSession, revokeSession, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function POST(req: NextRequest) {
  if (!verifyRequestOrigin(req)) {
    return NextResponse.json({ ok: false, error: { code: "CSRF_BLOCKED" } }, { status: 403 });
  }
  const session = await getCurrentSession();
  if (session) {
    await revokeSession(session.sessionId);
    await writeAuditLog({
      orgId: session.activeOrgId,
      actorUserId: session.userId,
      actorRole: session.activeRole ?? "user",
      action: "auth.logout",
      targetType: "session",
      targetId: session.sessionId,
    });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
