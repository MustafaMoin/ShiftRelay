import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom, safeJsonParse } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError } from "@/modules/auth/session";
import { publishHandoffEvent } from "@/modules/handoff/realtime";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const CreateHandoffSchema = z.object({
  sessionId: z.string().min(1),
  attemptId: z.string().min(1),
  note: z.string().max(600).default(""),
  nextUpdateTime: z.string().max(20).optional(),
  mode: z.enum(["live_human", "scripted_solo"]).default("scripted_solo"),
});

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId) {
    return jsonError(401, "UNAUTHORIZED", "Authentication required.");
  }

  const isManager = hasRole(auth, ["owner", "trainer"]);
  const rows = await queryAll<Record<string, unknown>>(
    isManager
      ? `SELECT h.*, u.display_alias AS trainee_alias, sc.guest_name, sv.title_en, sv.title_vi
         FROM supervisor_handoffs h
         JOIN users u ON u.id = h.requested_by_user_id
         JOIN simulation_sessions ss ON ss.id = h.session_id
         JOIN scenarios sc ON sc.id = ss.scenario_id
         JOIN scenario_versions sv ON sv.id = ss.scenario_version_id
         WHERE h.org_id = ?
         ORDER BY h.updated_at DESC
         LIMIT 50`
      : `SELECT h.*, u.display_alias AS trainee_alias, sc.guest_name, sv.title_en, sv.title_vi
         FROM supervisor_handoffs h
         JOIN users u ON u.id = h.requested_by_user_id
         JOIN simulation_sessions ss ON ss.id = h.session_id
         JOIN scenarios sc ON sc.id = ss.scenario_id
         JOIN scenario_versions sv ON sv.id = ss.scenario_version_id
         WHERE h.org_id = ? AND h.requested_by_user_id = ?
         ORDER BY h.updated_at DESC
         LIMIT 30`,
    isManager ? [auth.activeOrgId] : [auth.activeOrgId, auth.userId]
  );

  return NextResponse.json({ ok: true, handoffs: rows });
}

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);

  const parsed = CreateHandoffSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid handoff request.", reqId);

  const auth = await getCurrentSession();
  const jar = await cookies();

  const sim = await queryOne<Record<string, unknown>>(
    "SELECT * FROM simulation_sessions WHERE id = ?",
    [parsed.data.sessionId]
  );
  if (!sim) return jsonError(404, "NOT_FOUND", "Session not found.", reqId);

  const orgId = String(sim.org_id);
  const authorized =
    auth?.activeOrgId === orgId ||
    (Number(sim.is_demo_session) === 1 && jar.get(`sr_demo_${parsed.data.sessionId}`)?.value === "1");
  if (!authorized) return jsonError(403, "FORBIDDEN", "Access denied.", reqId);

  const attempt = await queryOne<Record<string, unknown>>(
    "SELECT * FROM attempts WHERE id = ? AND session_id = ? AND org_id = ?",
    [parsed.data.attemptId, parsed.data.sessionId, orgId]
  );
  if (!attempt) return jsonError(404, "NOT_FOUND", "Attempt not found.", reqId);

  const state = safeJsonParse<Record<string, unknown>>(String(attempt.current_state_json), {});
  const knownFacts: string[] = [];
  const missingChecks: string[] = [];

  if (state.empathyShown) knownFacts.push("Empathy acknowledged");
  else missingChecks.push("Acknowledge delay / apologize");
  if (state.partnerLookupDone) knownFacts.push(state.partnerMatchFound ? "Partner booking verified" : "Partner lookup returned no match");
  else missingChecks.push("Check booking reference in partner channel");
  if (state.roomAvailabilityChecked) knownFacts.push("Room availability checked");
  else missingChecks.push("Confirm room availability");
  if (state.refundPromised) knownFacts.push("FLAG: Unauthorized refund promised (0 USD moved)");

  const handoffId = newId("hnd");
  const ts = nowIso();
  const requesterId = auth?.userId ?? String(sim.user_id);

  await executeSql(
    `INSERT INTO supervisor_handoffs (
      id, org_id, session_id, attempt_id, requested_by_user_id, status, mode,
      known_facts_json, missing_checks_json, applicable_rule_code, trainee_request_note,
      next_update_time, revision, requested_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, '§4.2', ?, ?, 1, ?, ?)`,
    [
      handoffId,
      orgId,
      parsed.data.sessionId,
      parsed.data.attemptId,
      requesterId,
      parsed.data.mode,
      JSON.stringify(knownFacts),
      JSON.stringify(missingChecks),
      parsed.data.note.trim() || "Requesting supervisor review and refund authority guidance.",
      parsed.data.nextUpdateTime ?? "22:19",
      ts,
      ts,
    ]
  );

  await executeSql(
    `INSERT INTO handoff_messages (id, handoff_id, org_id, seq, sender_user_id, sender_role, body, created_at)
     VALUES (?, ?, ?, 1, ?, 'trainee', ?, ?)`,
    [
      newId("msg"),
      handoffId,
      orgId,
      requesterId,
      parsed.data.note.trim() || "Escalating case with current checks for supervisor review.",
      ts,
    ]
  );

  if (parsed.data.mode === "scripted_solo") {
    await executeSql(
      `INSERT INTO handoff_messages (id, handoff_id, org_id, seq, sender_role, body, created_at)
       VALUES (?, ?, ?, 2, 'supervisor', '[Linh • Scripted Supervisor] I have your checks. Do not confirm a refund yet—give the guest a concrete update time (22:19) and stay calm.', ?)`,
      [newId("msg"), handoffId, orgId, ts]
    );
  }

  await executeSql(
    `UPDATE simulation_sessions SET active_handoff_id = ?, current_owner_role = 'supervisor', last_activity_at = ? WHERE id = ?`,
    [handoffId, ts, parsed.data.sessionId]
  );

  publishHandoffEvent({
    handoffId,
    orgId,
    type: "status",
    revision: 1,
    payload: { status: "pending", mode: parsed.data.mode },
    timestamp: ts,
  });

  return NextResponse.json(
    {
      ok: true,
      handoffId,
      knownFacts,
      missingChecks,
      status: "pending",
      mode: parsed.data.mode,
    },
    { status: 201 }
  );
}
