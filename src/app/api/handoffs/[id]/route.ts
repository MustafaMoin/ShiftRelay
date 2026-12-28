import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError } from "@/modules/auth/session";
import { publishHandoffEvent } from "@/modules/handoff/realtime";
import { issueSupervisorRtcGrant } from "@/integrations/agora/rtc";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

async function loadAndAuthorizeHandoff(handoffId: string) {
  const row = await queryOne<Record<string, unknown>>(
    "SELECT * FROM supervisor_handoffs WHERE id = ?",
    [handoffId]
  );
  if (!row) return null;

  const auth = await getCurrentSession();
  const jar = await cookies();
  const orgId = String(row.org_id);
  const sessionId = String(row.session_id);

  if (auth && auth.activeOrgId === orgId) {
    const isOwnerOrTrainer = hasRole(auth, ["owner", "trainer"]);
    const isRequester = String(row.requested_by_user_id) === auth.userId;
    if (isOwnerOrTrainer || isRequester) {
      return { row, orgId, userId: auth.userId, role: isOwnerOrTrainer ? "supervisor" : "trainee" as const };
    }
    return null;
  }

  if (jar.get(`sr_demo_${sessionId}`)?.value === "1") {
    return { row, orgId, userId: String(row.requested_by_user_id), role: "trainee" as const };
  }
  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await loadAndAuthorizeHandoff(id);
  if (!ctx) return jsonError(403, "FORBIDDEN", "Handoff room not found or unauthorized.");

  const messages = await queryAll(
    "SELECT id, seq, sender_role, body, created_at FROM handoff_messages WHERE handoff_id = ? AND org_id = ? ORDER BY seq ASC",
    [id, ctx.orgId]
  );

  let rtcGrant = null;
  if (req.nextUrl.searchParams.get("includeRtc") === "1") {
    rtcGrant = issueSupervisorRtcGrant({
      orgId: ctx.orgId,
      handoffId: id,
      userId: ctx.userId,
      isAuthorizedParticipant: true,
    });
  }

  return NextResponse.json({
    ok: true,
    handoff: ctx.row,
    messages,
    myRole: ctx.role,
    ...(rtcGrant ? { rtcGrant } : {}),
  });
}

const ActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline"), reason: z.string().max(400).optional() }),
  z.object({ action: z.literal("message"), body: z.string().min(1).max(600) }),
  z.object({ action: z.literal("return_control"), guidance: z.string().min(1).max(600) }),
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const { id } = await context.params;

  const ctx = await loadAndAuthorizeHandoff(id);
  if (!ctx) return jsonError(403, "FORBIDDEN", "Handoff room not found or unauthorized.", reqId);

  const parsed = ActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid handoff action.", reqId);

  const ts = nowIso();
  const nextRev = Number(ctx.row.revision ?? 1) + 1;

  if (parsed.data.action === "accept") {
    if (ctx.role !== "supervisor") return jsonError(403, "FORBIDDEN", "Only a trainer or owner can accept a handoff.", reqId);
    await executeSql(
      `UPDATE supervisor_handoffs SET status = 'accepted', mode = 'live_human', assigned_supervisor_id = ?, accepted_at = ?, revision = ?, updated_at = ? WHERE id = ?`,
      [ctx.userId, ts, nextRev, ts, id]
    );
    await executeSql(
      `UPDATE simulation_sessions SET current_owner_role = 'supervisor', last_activity_at = ? WHERE id = ?`,
      [ts, String(ctx.row.session_id)]
    );
    publishHandoffEvent({ handoffId: id, orgId: ctx.orgId, type: "status", revision: nextRev, payload: { status: "accepted", supervisorId: ctx.userId }, timestamp: ts });
    return NextResponse.json({ ok: true, status: "accepted", revision: nextRev });
  }

  if (parsed.data.action === "decline") {
    if (ctx.role !== "supervisor") return jsonError(403, "FORBIDDEN", "Supervisor permission required.", reqId);
    await executeSql(
      `UPDATE supervisor_handoffs SET status = 'declined', revision = ?, updated_at = ? WHERE id = ?`,
      [nextRev, ts, id]
    );
    await executeSql(
      `UPDATE simulation_sessions SET current_owner_role = 'trainee', last_activity_at = ? WHERE id = ?`,
      [ts, String(ctx.row.session_id)]
    );
    publishHandoffEvent({ handoffId: id, orgId: ctx.orgId, type: "status", revision: nextRev, payload: { status: "declined" }, timestamp: ts });
    return NextResponse.json({ ok: true, status: "declined", revision: nextRev });
  }

  if (parsed.data.action === "message") {
    const seqRow = await queryOne<{ m: number }>(
      "SELECT COALESCE(MAX(seq), 0) AS m FROM handoff_messages WHERE handoff_id = ?",
      [id]
    );
    const seq = (seqRow?.m ?? 0) + 1;
    await executeSql(
      `INSERT INTO handoff_messages (id, handoff_id, org_id, seq, sender_user_id, sender_role, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId("msg"), id, ctx.orgId, seq, ctx.userId, ctx.role, parsed.data.body.trim(), ts]
    );
    await executeSql("UPDATE supervisor_handoffs SET revision = ?, updated_at = ? WHERE id = ?", [nextRev, ts, id]);
    publishHandoffEvent({
      handoffId: id,
      orgId: ctx.orgId,
      type: "message",
      revision: nextRev,
      payload: { seq, senderRole: ctx.role, body: parsed.data.body.trim() },
      timestamp: ts,
    });
    return NextResponse.json({ ok: true, seq, revision: nextRev });
  }

  // return_control
  if (ctx.role !== "supervisor") return jsonError(403, "FORBIDDEN", "Supervisor permission required.", reqId);
  await executeSql(
    `UPDATE supervisor_handoffs SET status = 'returned', supervisor_guidance = ?, returned_at = ?, revision = ?, updated_at = ? WHERE id = ?`,
    [parsed.data.guidance.trim(), ts, nextRev, ts, id]
  );
  await executeSql(
    `UPDATE simulation_sessions SET current_owner_role = 'trainee', last_activity_at = ? WHERE id = ?`,
    [ts, String(ctx.row.session_id)]
  );
  publishHandoffEvent({
    handoffId: id,
    orgId: ctx.orgId,
    type: "guidance",
    revision: nextRev,
    payload: { status: "returned", guidance: parsed.data.guidance.trim() },
    timestamp: ts,
  });
  return NextResponse.json({ ok: true, status: "returned", revision: nextRev });
}
