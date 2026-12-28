import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId) return jsonError(401, "UNAUTHORIZED", "Authentication required.");

  const isManager = hasRole(auth, ["owner", "trainer"]);
  const rows = await queryAll<Record<string, unknown>>(
    isManager
      ? `SELECT a.*, u.display_alias AS trainee_alias, u.email AS trainee_email,
                sc.slug AS scenario_slug, sc.scene_image, sc.guest_name,
                sv.title_en, sv.title_vi, sv.duration_min
         FROM assignments a
         JOIN users u ON u.id = a.assigned_to_user_id
         JOIN scenarios sc ON sc.id = a.scenario_id
         JOIN scenario_versions sv ON sv.id = a.scenario_version_id
         WHERE a.org_id = ?
         ORDER BY a.created_at DESC`
      : `SELECT a.*, sc.slug AS scenario_slug, sc.scene_image, sc.guest_name,
                sv.title_en, sv.title_vi, sv.duration_min
         FROM assignments a
         JOIN scenarios sc ON sc.id = a.scenario_id
         JOIN scenario_versions sv ON sv.id = a.scenario_version_id
         WHERE a.org_id = ? AND a.assigned_to_user_id = ?
         ORDER BY a.created_at DESC`,
    isManager ? [auth.activeOrgId] : [auth.activeOrgId, auth.userId]
  );

  return NextResponse.json({ ok: true, assignments: rows });
}

const AssignSchema = z.object({
  scenarioId: z.string().min(1),
  assignedToUserId: z.string().min(1),
  dueDays: z.number().int().min(1).max(90).default(7),
  isTransferCase: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Trainer or owner permission required.", reqId);
  }

  const parsed = AssignSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid assignment fields.", reqId);

  const sv = await queryOne<{ id: string; scenario_id: string; policy_version_id: string | null }>(
    `SELECT sv.id, sv.scenario_id, sv.policy_version_id
     FROM scenario_versions sv
     JOIN scenarios s ON s.id = sv.scenario_id
     WHERE (s.id = ? OR s.slug = ?) AND s.org_id = ? AND sv.status = 'published'
     ORDER BY sv.version_number DESC LIMIT 1`,
    [parsed.data.scenarioId, parsed.data.scenarioId, auth.activeOrgId]
  );
  if (!sv) return jsonError(404, "NOT_FOUND", "Published scenario not found in your organization.", reqId);

  const targetMember = await queryOne<{ user_id: string }>(
    "SELECT user_id FROM memberships WHERE org_id = ? AND user_id = ? AND status = 'active'",
    [auth.activeOrgId, parsed.data.assignedToUserId]
  );
  if (!targetMember) return jsonError(404, "NOT_FOUND", "Trainee is not an active member of your organization.", reqId);

  const ts = nowIso();
  const id = newId("asn");
  const dueAt = new Date(Date.now() + parsed.data.dueDays * 86400_000).toISOString();

  await executeSql(
    `INSERT INTO assignments (id, org_id, scenario_id, scenario_version_id, policy_version_id, assigned_to_user_id, assigned_by_user_id, due_at, status, is_transfer_case, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'assigned', ?, ?, ?)`,
    [id, auth.activeOrgId, sv.scenario_id, sv.id, sv.policy_version_id, targetMember.user_id, auth.userId, dueAt, parsed.data.isTransferCase ? 1 : 0, ts, ts]
  );
  await executeSql(
    `INSERT INTO notifications (id, org_id, user_id, type, title_en, title_vi, body_en, body_vi, link_href, created_at)
     VALUES (?, ?, ?, 'assignment', 'New training assigned', 'Bài luyện tập mới được giao', 'Your supervisor assigned a hospitality simulation.', 'Quản lý đã giao một tình huống mô phỏng mới.', '/dashboard', ?)`,
    [newId("ntf"), auth.activeOrgId, targetMember.user_id, ts]
  );

  await writeAuditLog({ orgId: auth.activeOrgId, actorUserId: auth.userId, actorRole: auth.activeRole ?? "trainer", action: "assignment.create", targetType: "assignment", targetId: id, requestId: reqId });
  return NextResponse.json({ ok: true, id, dueAt }, { status: 201 });
}
