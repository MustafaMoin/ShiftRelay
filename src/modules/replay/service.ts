import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, safeJsonParse } from "@/lib/utils";
import type { ScenarioGraph, ScenarioRubric, SimulationState } from "@/modules/simulation/types";
import { resolveGraphNodes } from "@/modules/simulation/engine";

export interface AttemptDetail {
  id: string;
  sessionId: string;
  orgId: string;
  userId: string;
  takeNumber: number;
  parentAttemptId: string | null;
  forkEventId: string | null;
  forkDecisionIndex: number | null;
  scenarioVersionId: string;
  policyVersionId: string | null;
  currentNodeId: string;
  checkpointNumber: number;
  revision: number;
  status: "active" | "completed" | "abandoned";
  outcomeCode: string | null;
  outcomeLabelEn: string | null;
  outcomeLabelVi: string | null;
  totalScore: number | null;
  maxScore: number;
  reviewRequired: boolean;
  reviewFlagReason: string | null;
  state: SimulationState;
  events: Array<{
    id: string;
    seq: number;
    actorRole: string;
    eventType: string;
    nodeId: string;
    checkpointNumber: number;
    actionKey: string | null;
    locale: string;
    textEn: string;
    textVi: string;
    speakerLabel: string;
    policyRuleRef: string | null;
    aiProvider: string;
    scoreDelta: number;
    createdAt: string;
  }>;
  evaluation: {
    id: string;
    totalScore: number;
    maxScore: number;
    reviewRequired: boolean;
    status: string;
    summaryEn: string;
    summaryVi: string;
    overrideReason: string | null;
    categories: Array<{
      categoryKey: string;
      labelEn: string;
      labelVi: string;
      earnedPoints: number;
      maxPoints: number;
      status: string;
      ruleCode: string | null;
      evidenceEventSeq: number | null;
      evidenceQuote: string | null;
      explanationEn: string;
      explanationVi: string;
      recommendedResponseEn: string;
      recommendedResponseVi: string;
    }>;
  } | null;
}

export async function loadAttemptDetail(
  attemptId: string,
  orgId: string
): Promise<AttemptDetail | null> {
  const row = await queryOne<Record<string, unknown>>(
    `SELECT * FROM attempts WHERE id = ? AND org_id = ?`,
    [attemptId, orgId]
  );
  if (!row) return null;

  const events = await queryAll<Record<string, unknown>>(
    `SELECT * FROM attempt_events WHERE attempt_id = ? AND org_id = ? ORDER BY seq ASC`,
    [attemptId, orgId]
  );

  const evalRow = await queryOne<Record<string, unknown>>(
    `SELECT * FROM evaluations WHERE attempt_id = ? AND org_id = ?`,
    [attemptId, orgId]
  );

  let evaluation: AttemptDetail["evaluation"] = null;
  if (evalRow) {
    const cats = await queryAll<Record<string, unknown>>(
      `SELECT * FROM evaluation_categories WHERE evaluation_id = ? AND org_id = ? ORDER BY order_index ASC`,
      [String(evalRow.id), orgId]
    );
    evaluation = {
      id: String(evalRow.id),
      totalScore: Number(evalRow.total_score),
      maxScore: Number(evalRow.max_score),
      reviewRequired: Boolean(evalRow.review_required),
      status: String(evalRow.status),
      summaryEn: String(evalRow.summary_en),
      summaryVi: String(evalRow.summary_vi),
      overrideReason: evalRow.override_reason ? String(evalRow.override_reason) : null,
      categories: cats.map((c) => ({
        categoryKey: String(c.category_key),
        labelEn: String(c.label_en),
        labelVi: String(c.label_vi),
        earnedPoints: Number(c.earned_points),
        maxPoints: Number(c.max_points),
        status: String(c.status),
        ruleCode: c.rule_code ? String(c.rule_code) : null,
        evidenceEventSeq: c.evidence_event_seq !== null ? Number(c.evidence_event_seq) : null,
        evidenceQuote: c.evidence_quote ? String(c.evidence_quote) : null,
        explanationEn: String(c.explanation_en),
        explanationVi: String(c.explanation_vi),
        recommendedResponseEn: String(c.recommended_response_en),
        recommendedResponseVi: String(c.recommended_response_vi),
      })),
    };
  }

  return {
    id: String(row.id),
    sessionId: String(row.session_id),
    orgId: String(row.org_id),
    userId: String(row.user_id),
    takeNumber: Number(row.take_number),
    parentAttemptId: row.parent_attempt_id ? String(row.parent_attempt_id) : null,
    forkEventId: row.fork_event_id ? String(row.fork_event_id) : null,
    forkDecisionIndex: row.fork_decision_index !== null ? Number(row.fork_decision_index) : null,
    scenarioVersionId: String(row.scenario_version_id),
    policyVersionId: row.policy_version_id ? String(row.policy_version_id) : null,
    currentNodeId: String(row.current_node_id),
    checkpointNumber: Number(row.checkpoint_number),
    revision: Number(row.revision),
    status: row.status as AttemptDetail["status"],
    outcomeCode: row.outcome_code ? String(row.outcome_code) : null,
    outcomeLabelEn: row.outcome_label_en ? String(row.outcome_label_en) : null,
    outcomeLabelVi: row.outcome_label_vi ? String(row.outcome_label_vi) : null,
    totalScore: row.total_score !== null ? Number(row.total_score) : null,
    maxScore: Number(row.max_score),
    reviewRequired: Boolean(row.review_required),
    reviewFlagReason: row.review_flag_reason ? String(row.review_flag_reason) : null,
    state: safeJsonParse<SimulationState>(String(row.current_state_json), {} as SimulationState),
    events: events.map((e) => ({
      id: String(e.id),
      seq: Number(e.seq),
      actorRole: String(e.actor_role),
      eventType: String(e.event_type),
      nodeId: String(e.node_id),
      checkpointNumber: Number(e.checkpoint_number),
      actionKey: e.action_key ? String(e.action_key) : null,
      locale: String(e.locale),
      textEn: String(e.text_en),
      textVi: String(e.text_vi),
      speakerLabel: String(e.speaker_label),
      policyRuleRef: e.policy_rule_ref ? String(e.policy_rule_ref) : null,
      aiProvider: String(e.ai_provider),
      scoreDelta: Number(e.score_delta),
      createdAt: String(e.created_at),
    })),
    evaluation,
  };
}

/**
 * Forks an attempt strictly BEFORE the trainee decision at `decisionIndex` (0-based).
 * Restores the EXACT state snapshot prior to that decision, preserves original attempt,
 * pins the original scenarioVersionId + policyVersionId, and never leaks future events.
 */
export async function forkAttemptAtDecision(params: {
  parentAttemptId: string;
  orgId: string;
  userId: string;
  decisionIndex: number; // 0 => replay opening, 1 => replay before 2nd trainee decision, etc.
}): Promise<AttemptDetail> {
  const parent = await queryOne<Record<string, unknown>>(
    `SELECT * FROM attempts WHERE id = ? AND org_id = ?`,
    [params.parentAttemptId, params.orgId]
  );
  if (!parent) throw new Error("Parent attempt not found in organization.");

  const session = await queryOne<Record<string, unknown>>(
    `SELECT * FROM simulation_sessions WHERE id = ? AND org_id = ?`,
    [String(parent.session_id), params.orgId]
  );
  if (!session) throw new Error("Session not found.");

  const sv = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenario_versions WHERE id = ?`,
    [String(parent.scenario_version_id)]
  );
  if (!sv) throw new Error("Pinned scenario version not found.");

  const graph = safeJsonParse<ScenarioGraph>(String(sv.graph_json), { startNodeId: "start", nodes: {} });
  const { startNodeId, nodes } = resolveGraphNodes(graph, String(session.variant_key));
  const rubric = safeJsonParse<ScenarioRubric>(String(parent.rubric_json), {
    version: "v1",
    totalPoints: 100,
    criteria: [],
    formativeDisclaimer: { en: "", vi: "" },
  });

  const parentEvents = await queryAll<Record<string, unknown>>(
    `SELECT * FROM attempt_events WHERE attempt_id = ? ORDER BY seq ASC`,
    [params.parentAttemptId]
  );

  // Locate trainee turn events in chronological order
  const traineeTurns = parentEvents.filter(
    (e) => e.actor_role === "trainee" && e.event_type === "turn"
  );

  let restoreState = safeJsonParse<SimulationState>(
    String(parent.initial_state_json),
    {} as SimulationState
  );
  let restoreNodeId = startNodeId;
  let eventsToCopy: Array<Record<string, unknown>> = [];
  let forkEventId: string | null = null;

  if (params.decisionIndex <= 0 || traineeTurns.length === 0) {
    // Rewind to opening before any trainee action
    const opening = parentEvents.find((e) => e.event_type === "opening");
    eventsToCopy = opening ? [opening] : [];
  } else {
    const targetTurnIdx = Math.min(params.decisionIndex, traineeTurns.length - 1);
    const targetTurn = traineeTurns[targetTurnIdx]!;
    forkEventId = String(targetTurn.id);
    const targetSeq = Number(targetTurn.seq);

    // Copy strictly events strictly BEFORE targetSeq (zero future leakage!)
    eventsToCopy = parentEvents.filter((e) => Number(e.seq) < targetSeq);
    const prevSnapshotEvent = eventsToCopy.at(-1);
    if (prevSnapshotEvent) {
      restoreState = safeJsonParse<SimulationState>(
        String(prevSnapshotEvent.state_snapshot_json),
        restoreState
      );
    }
    restoreNodeId = String(targetTurn.node_id);
  }

  const maxTakeRow = await queryOne<{ max_take: number | null }>(
    `SELECT MAX(take_number) AS max_take FROM attempts WHERE session_id = ?`,
    [String(parent.session_id)]
  );
  const nextTakeNumber = (maxTakeRow?.max_take ?? 0) + 1;

  const newAttemptId = newId("att");
  const nodeDef = nodes[restoreNodeId] ?? nodes[startNodeId];
  const checkpointNum = nodeDef?.checkpoint ?? 1;
  const ts = nowIso();

  await executeSql(
    `INSERT INTO attempts (
      id, session_id, org_id, user_id, take_number, parent_attempt_id, fork_event_id, fork_decision_index,
      scenario_version_id, policy_version_id, rubric_json, initial_state_json, current_state_json,
      current_node_id, checkpoint_number, revision, status, max_score, started_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', ?, ?)`,
    [
      newAttemptId,
      String(parent.session_id),
      params.orgId,
      params.userId,
      nextTakeNumber,
      params.parentAttemptId,
      forkEventId,
      params.decisionIndex,
      String(parent.scenario_version_id),
      parent.policy_version_id ? String(parent.policy_version_id) : null,
      JSON.stringify(rubric),
      String(parent.initial_state_json),
      JSON.stringify(restoreState),
      restoreNodeId,
      checkpointNum,
      rubric.totalPoints || 100,
      ts,
    ]
  );

  // Copy strictly prior immutable events with new attempt_id (no double-counting)
  let seq = 1;
  for (const ev of eventsToCopy) {
    await executeSql(
      `INSERT INTO attempt_events (
        id, attempt_id, session_id, org_id, seq, actor_role, actor_user_id, event_type,
        node_id, checkpoint_number, action_key, locale, text_en, text_vi, speaker_label,
        evidence_json, policy_rule_ref, ai_provider, ai_confidence, state_snapshot_json, score_delta, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("evt"),
        newAttemptId,
        String(parent.session_id),
        params.orgId,
        seq++,
        String(ev.actor_role),
        ev.actor_user_id ? String(ev.actor_user_id) : null,
        String(ev.event_type),
        String(ev.node_id),
        Number(ev.checkpoint_number),
        ev.action_key ? String(ev.action_key) : null,
        String(ev.locale),
        String(ev.text_en),
        String(ev.text_vi),
        String(ev.speaker_label),
        String(ev.evidence_json ?? "{}"),
        ev.policy_rule_ref ? String(ev.policy_rule_ref) : null,
        String(ev.ai_provider ?? "scripted"),
        ev.ai_confidence !== null ? Number(ev.ai_confidence) : null,
        String(ev.state_snapshot_json),
        0,
        ts,
      ]
    );
  }

  // Record explicit fork marker event if forked mid-attempt
  if (params.decisionIndex > 0) {
    await executeSql(
      `INSERT INTO attempt_events (
        id, attempt_id, session_id, org_id, seq, actor_role, actor_user_id, event_type,
        node_id, checkpoint_number, action_key, locale, text_en, text_vi, speaker_label,
        evidence_json, policy_rule_ref, ai_provider, state_snapshot_json, score_delta, created_at
      ) VALUES (?, ?, ?, ?, ?, 'system', ?, 'fork_marker', ?, ?, NULL, ?, ?, ?, 'System', ?, NULL, 'scripted', ?, 0, ?)`,
      [
        newId("evt"),
        newAttemptId,
        String(parent.session_id),
        params.orgId,
        seq,
        params.userId,
        restoreNodeId,
        checkpointNum,
        String(session.locale),
        `Rewound from Take ${parent.take_number} before decision #${params.decisionIndex + 1}.`,
        `Tua lại từ Lượt ${parent.take_number} trước quyết định #${params.decisionIndex + 1}.`,
        JSON.stringify({ parentAttemptId: params.parentAttemptId, decisionIndex: params.decisionIndex }),
        JSON.stringify(restoreState),
        ts,
      ]
    );
  }

  await executeSql(
    `UPDATE simulation_sessions SET active_attempt_id = ?, status = 'active', last_activity_at = ? WHERE id = ?`,
    [newAttemptId, ts, String(parent.session_id)]
  );

  const loaded = await loadAttemptDetail(newAttemptId, params.orgId);
  if (!loaded) throw new Error("Failed to load forked attempt.");
  return loaded;
}
