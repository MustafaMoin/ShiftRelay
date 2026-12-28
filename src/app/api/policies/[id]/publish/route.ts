import { NextRequest, NextResponse } from "next/server";
import { executeSql, queryOne } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

/**
 * Publishes an immutable policy version after explicit human approval.
 * NEVER retroactively mutates active or completed simulation sessions—
 * historical attempts retain their pinned policy_version_id!
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Only trainers and owners may approve and publish policies.", reqId);
  }

  const { id } = await context.params;
  const pv = await queryOne<{ id: string; policy_id: string; org_id: string; status: string; version_number: number }>(
    "SELECT id, policy_id, org_id, status, version_number FROM policy_versions WHERE id = ? AND org_id = ?",
    [id, auth.activeOrgId]
  );
  if (!pv) return jsonError(404, "NOT_FOUND", "Policy version not found in your organization.", reqId);
  if (pv.status === "published") {
    return jsonError(409, "ALREADY_PUBLISHED", "Published policy versions are immutable. Upload a new draft to update.", reqId);
  }

  const ts = nowIso();
  // Archive previous published versions (records remain intact for historical attempts!)
  await executeSql(
    "UPDATE policy_versions SET status = 'archived' WHERE policy_id = ? AND status = 'published'",
    [pv.policy_id]
  );
  await executeSql(
    "UPDATE policy_versions SET status = 'published', approved_by = ?, approved_at = ? WHERE id = ?",
    [auth.userId, ts, pv.id]
  );
  await executeSql("UPDATE policies SET updated_at = ? WHERE id = ?", [ts, pv.policy_id]);

  await writeAuditLog({
    orgId: auth.activeOrgId,
    actorUserId: auth.userId,
    actorRole: auth.activeRole ?? "trainer",
    action: "policy.publish",
    targetType: "policy_version",
    targetId: pv.id,
    requestId: reqId,
    metadata: { versionNumber: pv.version_number },
  });

  return NextResponse.json({
    ok: true,
    policyVersionId: pv.id,
    versionNumber: pv.version_number,
    status: "published",
    note: "Historical and active sessions remain pinned to their original policy version.",
  });
}
