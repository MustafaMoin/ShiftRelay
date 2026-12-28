import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const ReviewSchema = z.object({
  action: z.enum(["approve", "override", "note"]),
  body: z.string().min(3).max(800),
  newScore: z.number().int().min(0).max(100).optional(),
  reason: z.string().min(5).max(400).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Trainer or owner permission required.", reqId);
  }

  const { attemptId } = await context.params;
  const parsed = ReviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid review submission.", reqId);

  const evl = await queryOne<{ id: string; total_score: number; org_id: string }>(
    "SELECT id, total_score, org_id FROM evaluations WHERE attempt_id = ? AND org_id = ?",
    [attemptId, auth.activeOrgId]
  );
  if (!evl) return jsonError(404, "NOT_FOUND", "Evaluation not found in your organization.", reqId);

  const ts = nowIso();
  const prevScore = evl.total_score;

  if (parsed.data.action === "override") {
    if (parsed.data.newScore === undefined || !parsed.data.reason) {
      return jsonError(400, "REASON_REQUIRED", "Score overrides require both newScore and an explicit audit reason.", reqId);
    }
    await executeSql(
      "UPDATE evaluations SET total_score = ?, status = 'overridden', approved_by = ?, approved_at = ?, override_reason = ?, updated_at = ? WHERE id = ?",
      [parsed.data.newScore, auth.userId, ts, parsed.data.reason, ts, evl.id]
    );
    await executeSql("UPDATE attempts SET total_score = ? WHERE id = ?", [parsed.data.newScore, attemptId]);
  } else if (parsed.data.action === "approve") {
    await executeSql(
      "UPDATE evaluations SET status = 'approved', approved_by = ?, approved_at = ?, updated_at = ? WHERE id = ?",
      [auth.userId, ts, ts, evl.id]
    );
  }

  await executeSql(
    `INSERT INTO coaching_notes (id, org_id, attempt_id, evaluation_id, author_user_id, note_type, body, previous_score, new_score, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newId("note"),
      auth.activeOrgId,
      attemptId,
      evl.id,
      auth.userId,
      parsed.data.action === "note" ? "feedback" : parsed.data.action === "approve" ? "approval" : "override",
      parsed.data.body.trim(),
      parsed.data.action === "override" ? prevScore : null,
      parsed.data.action === "override" ? (parsed.data.newScore ?? prevScore) : null,
      parsed.data.reason ?? null,
      ts,
    ]
  );

  await writeAuditLog({
    orgId: auth.activeOrgId,
    actorUserId: auth.userId,
    actorRole: auth.activeRole ?? "trainer",
    action: `evaluation.${parsed.data.action}`,
    targetType: "evaluation",
    targetId: evl.id,
    requestId: reqId,
    metadata: { previousScore: prevScore, newScore: parsed.data.newScore ?? prevScore, reason: parsed.data.reason },
  });

  return NextResponse.json({
    ok: true,
    evaluationId: evl.id,
    status: parsed.data.action === "override" ? "overridden" : parsed.data.action === "approve" ? "approved" : "note_added",
  });
}
