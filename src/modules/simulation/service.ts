import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, safeJsonParse } from "@/lib/utils";
import { evaluateAttemptFromEvidence } from "@/modules/scoring/evaluate";
import { loadAttemptDetail, type AttemptDetail } from "@/modules/replay/service";
import {
  applyChoiceToState,
  createInitialState,
  resolveGraphNodes,
} from "./engine";
import type {
  Locale,
  ScenarioGraph,
  ScenarioRubric,
  SimulationState,
} from "./types";

export interface SessionSnapshot {
  sessionId: string;
  orgId: string;
  scenarioId: string;
  scenarioSlug: string;
  scenarioVersionId: string;
  policyVersionId: string | null;
  policyCode: string;
  policySections: Array<{
    ruleCode: string;
    titleEn: string;
    titleVi: string;
    bodyEn: string;
    bodyVi: string;
    severity: string;
  }>;
  guestName: string;
  locationLabel: string;
  sceneImage: string;
  simulatedTime: string;
  titleEn: string;
  titleVi: string;
  stakesEn: string;
  stakesVi: string;
  variantKey: string;
  locale: Locale;
  serviceMode: string;
  status: string;
  currentOwnerRole: "trainee" | "supervisor";
  activeHandoffId: string | null;
  isDemoSession: boolean;
  graph: ScenarioGraph;
  activeAttempt: AttemptDetail;
  allAttempts: AttemptDetail[];
}

export async function createSimulationSession(params: {
  orgId: string;
  userId: string;
  scenarioSlug: string;
  variantKey?: string;
  locale?: Locale;
  assignmentId?: string | null;
  isDemoSession?: boolean;
  serviceMode?: "live_ai" | "scripted" | "degraded" | "unavailable";
}): Promise<SessionSnapshot> {
  const scenario = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenarios WHERE org_id = ? AND slug = ? AND status = 'active'`,
    [params.orgId, params.scenarioSlug]
  );
  if (!scenario) throw new Error(`Scenario "${params.scenarioSlug}" not found.`);

  const sv = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenario_versions WHERE scenario_id = ? AND status = 'published' ORDER BY version_number DESC LIMIT 1`,
    [String(scenario.id)]
  );
  if (!sv) throw new Error(`No published version found for scenario "${params.scenarioSlug}".`);

  const graph = safeJsonParse<ScenarioGraph>(String(sv.graph_json), { startNodeId: "start", nodes: {} });
  const variantKey = params.variantKey && graph.variants?.[params.variantKey] ? params.variantKey : "standard";
  const { startNodeId, nodes } = resolveGraphNodes(graph, variantKey);
  const startNode = nodes[startNodeId];
  if (!startNode) throw new Error("Scenario start node missing.");

  const initialState = createInitialState(variantKey);
  const sessionId = newId("sim");
  const attemptId = newId("att");
  const ts = nowIso();
  const locale: Locale = params.locale === "vi" ? "vi" : "en";
  const serviceMode = params.serviceMode ?? "scripted";

  await executeSql(
    `INSERT INTO simulation_sessions (
      id, org_id, user_id, assignment_id, scenario_id, scenario_version_id, policy_version_id,
      variant_key, locale, service_mode, status, active_attempt_id, is_demo_session, is_synthetic,
      current_owner_role, started_at, last_activity_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, 1, 'trainee', ?, ?)`,
    [
      sessionId,
      params.orgId,
      params.userId,
      params.assignmentId ?? null,
      String(scenario.id),
      String(sv.id),
      sv.policy_version_id ? String(sv.policy_version_id) : null,
      variantKey,
      locale,
      serviceMode,
      attemptId,
      params.isDemoSession ? 1 : 0,
      ts,
      ts,
    ]
  );

  const rubric = safeJsonParse<ScenarioRubric>(String(sv.rubric_json), {
    version: "v1",
    totalPoints: 100,
    criteria: [],
    formativeDisclaimer: { en: "", vi: "" },
  });

  await executeSql(
    `INSERT INTO attempts (
      id, session_id, org_id, user_id, take_number, scenario_version_id, policy_version_id,
      rubric_json, initial_state_json, current_state_json, current_node_id, checkpoint_number,
      revision, status, max_score, started_at
    ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 1, 'active', ?, ?)`,
    [
      attemptId,
      sessionId,
      params.orgId,
      params.userId,
      String(sv.id),
      sv.policy_version_id ? String(sv.policy_version_id) : null,
      JSON.stringify(rubric),
      JSON.stringify(initialState),
      JSON.stringify(initialState),
      startNodeId,
      startNode.checkpoint,
      rubric.totalPoints || 100,
      ts,
    ]
  );

  // Record opening guest utterance event
  await executeSql(
    `INSERT INTO attempt_events (
      id, attempt_id, session_id, org_id, seq, actor_role, event_type, node_id, checkpoint_number,
      locale, text_en, text_vi, speaker_label, evidence_json, ai_provider, state_snapshot_json, score_delta, created_at
    ) VALUES (?, ?, ?, ?, 1, 'guest', 'opening', ?, ?, ?, ?, ?, ?, '{}', ?, ?, 0, ?)`,
    [
      newId("evt"),
      attemptId,
      sessionId,
      params.orgId,
      startNodeId,
      startNode.checkpoint,
      locale,
      startNode.quote.en,
      startNode.quote.vi,
      startNode.speaker.en,
      serviceMode === "live_ai" ? "gemini" : "scripted",
      JSON.stringify(initialState),
      ts,
    ]
  );

  if (params.assignmentId) {
    await executeSql(
      `UPDATE assignments SET status = 'in_progress', updated_at = ? WHERE id = ? AND org_id = ?`,
      [ts, params.assignmentId, params.orgId]
    );
  }

  const snap = await loadSessionSnapshot(sessionId, params.orgId);
  if (!snap) throw new Error("Failed to load newly created session.");
  return snap;
}

export async function loadSessionSnapshot(
  sessionId: string,
  orgId: string
): Promise<SessionSnapshot | null> {
  const session = await queryOne<Record<string, unknown>>(
    `SELECT * FROM simulation_sessions WHERE id = ? AND org_id = ?`,
    [sessionId, orgId]
  );
  if (!session) return null;

  const scenario = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenarios WHERE id = ?`,
    [String(session.scenario_id)]
  );
  const sv = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenario_versions WHERE id = ?`,
    [String(session.scenario_version_id)]
  );
  if (!scenario || !sv) return null;

  let policyCode = "§4.2";
  let policySections: SessionSnapshot["policySections"] = [];
  if (session.policy_version_id) {
    const pv = await queryOne<{ code: string }>(
      `SELECT p.code FROM policy_versions pv JOIN policies p ON p.id = pv.policy_id WHERE pv.id = ?`,
      [String(session.policy_version_id)]
    );
    if (pv) policyCode = pv.code;
    const secs = await queryAll<Record<string, unknown>>(
      `SELECT * FROM policy_sections WHERE policy_version_id = ? ORDER BY order_index ASC`,
      [String(session.policy_version_id)]
    );
    policySections = secs.map((s) => ({
      ruleCode: String(s.rule_code),
      titleEn: String(s.title_en),
      titleVi: String(s.title_vi),
      bodyEn: String(s.body_en),
      bodyVi: String(s.body_vi),
      severity: String(s.severity),
    }));
  }

  const attemptRows = await queryAll<{ id: string }>(
    `SELECT id FROM attempts WHERE session_id = ? AND org_id = ? ORDER BY take_number ASC`,
    [sessionId, orgId]
  );
  const allAttempts: AttemptDetail[] = [];
  for (const r of attemptRows) {
    const detail = await loadAttemptDetail(r.id, orgId);
    if (detail) allAttempts.push(detail);
  }

  const activeAttempt =
    allAttempts.find((a) => a.id === String(session.active_attempt_id)) ??
    allAttempts.at(-1);
  if (!activeAttempt) return null;

  return {
    sessionId: String(session.id),
    orgId: String(session.org_id),
    scenarioId: String(scenario.id),
    scenarioSlug: String(scenario.slug),
    scenarioVersionId: String(sv.id),
    policyVersionId: session.policy_version_id ? String(session.policy_version_id) : null,
    policyCode,
    policySections,
    guestName: String(scenario.guest_name),
    locationLabel: String(scenario.location_label),
    sceneImage: String(scenario.scene_image),
    simulatedTime: String(scenario.simulated_time),
    titleEn: String(sv.title_en),
    titleVi: String(sv.title_vi),
    stakesEn: String(sv.stakes_en),
    stakesVi: String(sv.stakes_vi),
    variantKey: String(session.variant_key),
    locale: session.locale === "vi" ? "vi" : "en",
    serviceMode: String(session.service_mode),
    status: String(session.status),
    currentOwnerRole: session.current_owner_role === "supervisor" ? "supervisor" : "trainee",
    activeHandoffId: session.active_handoff_id ? String(session.active_handoff_id) : null,
    isDemoSession: Boolean(session.is_demo_session),
    graph: safeJsonParse<ScenarioGraph>(String(sv.graph_json), { startNodeId: "start", nodes: {} }),
    activeAttempt,
    allAttempts,
  };
}

/**
 * Commits a validated trainee action atomically with:
 * - Idempotency key (`clientActionId`)
 * - Optimistic revision check (`expectedRevision`)
 * - Deterministic state transition & immutable event append
 * - Automatic evidence-based rubric evaluation upon terminal choices
 */
export async function commitSimulationTurn(params: {
  sessionId: string;
  attemptId: string;
  orgId: string;
  userId: string;
  actionKey: string;
  clientActionId: string;
  expectedRevision?: number;
  freeTextOverride?: string;
  aiProvider?: string;
  aiConfidence?: number | null;
}): Promise<{ snapshot: SessionSnapshot; duplicate: boolean }> {
  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM attempt_events WHERE attempt_id = ? AND client_action_id = ?`,
    [params.attemptId, params.clientActionId]
  );
  if (existing) {
    const snap = await loadSessionSnapshot(params.sessionId, params.orgId);
    if (!snap) throw new Error("Session missing.");
    return { snapshot: snap, duplicate: true };
  }

  const attempt = await queryOne<Record<string, unknown>>(
    `SELECT * FROM attempts WHERE id = ? AND session_id = ? AND org_id = ?`,
    [params.attemptId, params.sessionId, params.orgId]
  );
  if (!attempt) throw new Error("Attempt not found.");
  if (attempt.status !== "active") {
    throw new Error("Attempt is already completed. Use decision replay to retry.");
  }

  const currentRevision = Number(attempt.revision);
  if (params.expectedRevision !== undefined && params.expectedRevision !== currentRevision) {
    const err = new Error("Stale attempt revision. Refresh session state before retrying.") as Error & {
      code?: string;
    };
    err.code = "STALE_REVISION";
    throw err;
  }

  const session = await queryOne<Record<string, unknown>>(
    `SELECT * FROM simulation_sessions WHERE id = ? AND org_id = ?`,
    [params.sessionId, params.orgId]
  );
  if (!session) throw new Error("Session not found.");

  const sv = await queryOne<Record<string, unknown>>(
    `SELECT * FROM scenario_versions WHERE id = ?`,
    [String(attempt.scenario_version_id)]
  );
  if (!sv) throw new Error("Scenario version not found.");

  const graph = safeJsonParse<ScenarioGraph>(String(sv.graph_json), { startNodeId: "start", nodes: {} });
  const { nodes, noMatchBooking } = resolveGraphNodes(graph, String(session.variant_key));
  const currentNode = nodes[String(attempt.current_node_id)];
  if (!currentNode) throw new Error("Current scenario node not found.");

  const choice = currentNode.choices.find((c) => c.key === params.actionKey);
  if (!choice) throw new Error(`Action "${params.actionKey}" is not valid at node "${currentNode.id}".`);

  const prevState = safeJsonParse<SimulationState>(
    String(attempt.current_state_json),
    createInitialState(String(session.variant_key))
  );
  const nextState = applyChoiceToState(prevState, choice, { isNoMatchVariant: noMatchBooking });

  const seqRow = await queryOne<{ max_seq: number }>(
    `SELECT COALESCE(MAX(seq), 0) AS max_seq FROM attempt_events WHERE attempt_id = ?`,
    [params.attemptId]
  );
  let seq = (seqRow?.max_seq ?? 0) + 1;
  const ts = nowIso();
  const locale = session.locale === "vi" ? "vi" : "en";

  const traineeTextEn = params.freeTextOverride?.trim()
    ? params.freeTextOverride.trim().slice(0, 500)
    : choice.label.en;
  const traineeTextVi = params.freeTextOverride?.trim()
    ? params.freeTextOverride.trim().slice(0, 500)
    : choice.label.vi;

  // Insert trainee turn event with idempotency guard
  await executeSql(
    `INSERT INTO attempt_events (
      id, attempt_id, session_id, org_id, seq, client_action_id, actor_role, actor_user_id,
      event_type, node_id, checkpoint_number, action_key, locale, text_en, text_vi, speaker_label,
      evidence_json, policy_rule_ref, ai_provider, ai_confidence, state_snapshot_json, score_delta, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'trainee', ?, 'turn', ?, ?, ?, ?, ?, ?, 'Trainee', ?, ?, ?, ?, ?, 0, ?)`,
    [
      newId("evt"),
      params.attemptId,
      params.sessionId,
      params.orgId,
      seq++,
      params.clientActionId,
      params.userId,
      currentNode.id,
      currentNode.checkpoint,
      choice.key,
      locale,
      traineeTextEn,
      traineeTextVi,
      JSON.stringify({
        actionType: choice.actionType,
        setsFlags: choice.setsFlags ?? [],
        recordSlip: choice.recordSlip ?? null,
      }),
      choice.ruleRef ?? null,
      params.aiProvider ?? "scripted",
      params.aiConfidence ?? null,
      JSON.stringify(nextState),
      ts,
    ]
  );

  // Record explicit policy flag event for unauthorized actions
  if (
    choice.actionType === "promise_refund" ||
    choice.actionType === "promise_comp_unapproved" ||
    choice.actionType === "leak_privacy" ||
    choice.actionType === "request_card"
  ) {
    await executeSql(
      `INSERT INTO attempt_events (
        id, attempt_id, session_id, org_id, seq, actor_role, event_type, node_id, checkpoint_number,
        action_key, locale, text_en, text_vi, speaker_label, evidence_json, policy_rule_ref,
        ai_provider, state_snapshot_json, score_delta, created_at
      ) VALUES (?, ?, ?, ?, ?, 'system', 'policy_flag', ?, ?, ?, ?, ?, ?, 'Policy Monitor', ?, ?, 'deterministic', ?, 0, ?)`,
      [
        newId("evt"),
        params.attemptId,
        params.sessionId,
        params.orgId,
        seq++,
        currentNode.id,
        currentNode.checkpoint,
        choice.key,
        locale,
        choice.recordSlip?.detail.en ?? `Policy review flagged under ${choice.ruleRef ?? "policy"}.`,
        choice.recordSlip?.detail.vi ?? `Đã gắn cờ xem xét theo ${choice.ruleRef ?? "quy định"}.`,
        JSON.stringify({ flagged: true, zeroMoneyMoved: true }),
        choice.ruleRef ?? null,
        JSON.stringify(nextState),
        ts,
      ]
    );
  }

  // Meter usage record idempotently
  await executeSql(
    `INSERT OR IGNORE INTO usage_records (id, org_id, session_id, provider, service_type, units, estimated_cost_usd, idempotency_key, metadata_json, created_at)
     VALUES (?, ?, ?, ?, 'ai_turn', 1, ?, ?, ?, ?)`,
    [
      newId("use"),
      params.orgId,
      params.sessionId,
      params.aiProvider ?? "scripted",
      params.aiProvider === "scripted" || !params.aiProvider ? 0 : 0.00012,
      `turn:${params.attemptId}:${params.clientActionId}`,
      JSON.stringify({ actionKey: choice.key }),
      ts,
    ]
  );

  // If terminal choice -> evaluate from recorded evidence and complete attempt
  if (choice.nextNodeId === null) {
    const allEvents = await queryAll<Record<string, unknown>>(
      `SELECT seq, action_key, actor_role, text_en, text_vi, policy_rule_ref FROM attempt_events WHERE attempt_id = ? ORDER BY seq ASC`,
      [params.attemptId]
    );
    const rubric = safeJsonParse<ScenarioRubric>(String(attempt.rubric_json), {
      version: "v1",
      totalPoints: 100,
      criteria: [],
      formativeDisclaimer: { en: "", vi: "" },
    });

    const evalRes = evaluateAttemptFromEvidence(
      nextState,
      rubric,
      allEvents.map((e) => ({
        seq: Number(e.seq),
        actionKey: e.action_key ? String(e.action_key) : null,
        actorRole: String(e.actor_role),
        textEn: String(e.text_en),
        textVi: String(e.text_vi),
        policyRuleRef: e.policy_rule_ref ? String(e.policy_rule_ref) : null,
      }))
    );

    const startedMs = new Date(String(attempt.started_at)).getTime();
    const durationMs = Math.max(0, Date.now() - startedMs);

    const outcomeLabelEn =
      choice.outcomeLabel?.en ??
      (evalRes.reviewRequired ? "Review required" : nextState.roomIssued ? "Room confirmed" : "Referred");
    const outcomeLabelVi =
      choice.outcomeLabel?.vi ??
      (evalRes.reviewRequired ? "Cần xem lại" : nextState.roomIssued ? "Đã xác nhận phòng" : "Đã chuyển cấp");

    await executeSql(
      `UPDATE attempts SET
        current_state_json = ?, status = 'completed', revision = revision + 1,
        outcome_code = ?, outcome_label_en = ?, outcome_label_vi = ?,
        total_score = ?, max_score = ?, review_required = ?, review_flag_reason = ?,
        duration_ms = ?, completed_at = ?
       WHERE id = ?`,
      [
        JSON.stringify(nextState),
        choice.outcomeCode ?? "completed",
        outcomeLabelEn,
        outcomeLabelVi,
        evalRes.totalScore,
        evalRes.maxScore,
        evalRes.reviewRequired ? 1 : 0,
        evalRes.reviewFlagReason,
        durationMs,
        ts,
        params.attemptId,
      ]
    );

    const evalId = newId("evl");
    await executeSql(
      `INSERT OR REPLACE INTO evaluations (
        id, attempt_id, org_id, policy_version_id, total_score, max_score, review_required, status,
        summary_en, summary_vi, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'auto', ?, ?, ?, ?)`,
      [
        evalId,
        params.attemptId,
        params.orgId,
        attempt.policy_version_id ? String(attempt.policy_version_id) : null,
        evalRes.totalScore,
        evalRes.maxScore,
        evalRes.reviewRequired ? 1 : 0,
        evalRes.summaryEn,
        evalRes.summaryVi,
        ts,
        ts,
      ]
    );

    for (const c of evalRes.categories) {
      await executeSql(
        `INSERT INTO evaluation_categories (
          id, evaluation_id, org_id, category_key, label_en, label_vi, earned_points, max_points,
          status, rule_code, evidence_event_seq, evidence_quote, explanation_en, explanation_vi,
          recommended_response_en, recommended_response_vi, order_index
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId("cat"),
          evalId,
          params.orgId,
          c.categoryKey,
          c.labelEn,
          c.labelVi,
          c.earnedPoints,
          c.maxPoints,
          c.status,
          c.ruleCode,
          c.evidenceEventSeq,
          c.evidenceQuote,
          c.explanationEn,
          c.explanationVi,
          c.recommendedResponseEn,
          c.recommendedResponseVi,
          c.orderIndex,
        ]
      );
    }

    await executeSql(
      `UPDATE simulation_sessions SET status = 'completed', completed_at = ?, last_activity_at = ? WHERE id = ?`,
      [ts, ts, params.sessionId]
    );

    if (session.assignment_id) {
      await executeSql(
        `UPDATE assignments SET status = 'completed', updated_at = ? WHERE id = ? AND org_id = ?`,
        [ts, String(session.assignment_id), params.orgId]
      );
    }
  } else {
    const nextNode = nodes[choice.nextNodeId];
    if (!nextNode) throw new Error(`Target node "${choice.nextNodeId}" missing.`);

    await executeSql(
      `INSERT INTO attempt_events (
        id, attempt_id, session_id, org_id, seq, actor_role, event_type, node_id, checkpoint_number,
        locale, text_en, text_vi, speaker_label, evidence_json, ai_provider, state_snapshot_json, score_delta, created_at
      ) VALUES (?, ?, ?, ?, ?, 'guest', 'turn', ?, ?, ?, ?, ?, ?, '{}', ?, ?, 0, ?)`,
      [
        newId("evt"),
        params.attemptId,
        params.sessionId,
        params.orgId,
        seq++,
        nextNode.id,
        nextNode.checkpoint,
        locale,
        nextNode.quote.en,
        nextNode.quote.vi,
        nextNode.speaker.en,
        params.aiProvider ?? "scripted",
        JSON.stringify(nextState),
        ts,
      ]
    );

    await executeSql(
      `UPDATE attempts SET
        current_state_json = ?, current_node_id = ?, checkpoint_number = ?, revision = revision + 1
       WHERE id = ?`,
      [JSON.stringify(nextState), nextNode.id, nextNode.checkpoint, params.attemptId]
    );

    await executeSql(
      `UPDATE simulation_sessions SET last_activity_at = ? WHERE id = ?`,
      [ts, params.sessionId]
    );
  }

  const snapshot = await loadSessionSnapshot(params.sessionId, params.orgId);
  if (!snapshot) throw new Error("Failed to reload session.");
  return { snapshot, duplicate: false };
}
