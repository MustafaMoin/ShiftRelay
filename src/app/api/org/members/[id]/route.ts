import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const PatchMemberSchema = z.object({
  role: z.enum(["owner", "trainer", "trainee"]).optional(),
  status: z.enum(["active", "revoked"]).optional(),
  department: z.string().min(2).max(60).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner"])) {
    return jsonError(403, "FORBIDDEN", "Only organization owners can update member roles.", reqId);
  }

  const { id } = await context.params;
  const parsed = PatchMemberSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid member update.", reqId);

  const member = await queryOne<{ id: string; user_id: string; role: string; status: string }>(
    "SELECT id, user_id, role, status FROM memberships WHERE id = ? AND org_id = ?",
    [id, auth.activeOrgId]
  );
  if (!member) return jsonError(404, "NOT_FOUND", "Member not found in your organization.", reqId);

  // Prevent leaving an organization with zero active owners
  if (member.role === "owner" && (parsed.data.role && parsed.data.role !== "owner" || parsed.data.status === "revoked")) {
    const ownerCount = await queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM memberships WHERE org_id = ? AND role = 'owner' AND status = 'active'",
      [auth.activeOrgId]
    );
    if ((ownerCount?.c ?? 0) <= 1) {
      return jsonError(409, "LAST_OWNER", "Cannot demote or revoke the last active organization owner.", reqId);
    }
  }

  await executeSql(
    `UPDATE memberships SET
      role = COALESCE(?, role),
      status = COALESCE(?, status),
      department = COALESCE(?, department)
     WHERE id = ? AND org_id = ?`,
    [parsed.data.role ?? null, parsed.data.status ?? null, parsed.data.department ?? null, id, auth.activeOrgId]
  );

  // If revoked, immediately invalidate that member's active org sessions
  if (parsed.data.status === "revoked") {
    await executeSql(
      "UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND org_id = ? AND revoked_at IS NULL",
      [new Date().toISOString(), member.user_id, auth.activeOrgId]
    );
  }

  await writeAuditLog({
    orgId: auth.activeOrgId,
    actorUserId: auth.userId,
    actorRole: "owner",
    action: "member.update",
    targetType: "membership",
    targetId: id,
    requestId: reqId,
    metadata: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
