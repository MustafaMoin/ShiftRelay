import { NextRequest, NextResponse } from "next/server";
import { executeSql, queryOne } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner"])) {
    return jsonError(403, "FORBIDDEN", "Only organization owners can revoke invitations.", reqId);
  }
  const { id } = await context.params;
  const inv = await queryOne<{ id: string }>(
    "SELECT id FROM invitations WHERE id = ? AND org_id = ?",
    [id, auth.activeOrgId]
  );
  if (!inv) return jsonError(404, "NOT_FOUND", "Invitation not found.", reqId);

  await executeSql("UPDATE invitations SET revoked_at = ? WHERE id = ?", [nowIso(), id]);
  await writeAuditLog({ orgId: auth.activeOrgId, actorUserId: auth.userId, actorRole: "owner", action: "invitation.revoke", targetType: "invitation", targetId: id, requestId: reqId });
  return NextResponse.json({ ok: true });
}
