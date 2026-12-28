import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { validateScenarioGraph } from "@/modules/simulation/engine";
import { EXTENDED_LIBRARY_CATALOG } from "@/modules/simulation/scenarios-data";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function GET() {
  const auth = await getCurrentSession();
  const orgId = auth?.activeOrgId ?? "org_palm_house";

  const rows = await queryAll<Record<string, unknown>>(
    `SELECT s.*, sv.id AS version_id, sv.version_number, sv.status AS version_status,
            sv.title_en, sv.title_vi, sv.description_en, sv.description_vi,
            sv.stakes_en, sv.stakes_vi, sv.duration_min, sv.policy_version_id,
            p.code AS policy_code, pv.version_number AS policy_version_number
     FROM scenarios s
     LEFT JOIN scenario_versions sv ON sv.scenario_id = s.id AND sv.version_number = (
       SELECT MAX(version_number) FROM scenario_versions WHERE scenario_id = s.id
     )
     LEFT JOIN policy_versions pv ON pv.id = sv.policy_version_id
     LEFT JOIN policies p ON p.id = pv.policy_id
     WHERE s.org_id = ? AND s.status != 'archived'
     ORDER BY s.is_flagship DESC, s.created_at ASC`,
    [orgId]
  );

  return NextResponse.json({
    ok: true,
    orgId,
    scenarios: rows,
    extendedCatalog: EXTENDED_LIBRARY_CATALOG,
  });
}

const CreateScenarioSchema = z.object({
  titleEn: z.string().min(3).max(120),
  titleVi: z.string().min(3).max(120).optional(),
  descriptionEn: z.string().min(10).max(500),
  descriptionVi: z.string().max(500).optional(),
  guestName: z.string().min(2).max(80).default("Guest"),
  difficulty: z.enum(["intro", "standard", "advanced"]).default("standard"),
  industry: z.string().min(2).max(60).default("hospitality"),
  policyVersionId: z.string().optional().nullable(),
  openingQuoteEn: z.string().min(5).max(400),
  openingQuoteVi: z.string().max(400).optional(),
  choice1Label: z.string().min(3).max(200),
  choice2Label: z.string().min(3).max(200),
  publishNow: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Trainer or owner permission required.", reqId);
  }

  const parsed = CreateScenarioSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid scenario definition.", reqId, parsed.error.flatten());

  const graph = {
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        checkpoint: 1 as const,
        speaker: { en: parsed.data.guestName, vi: parsed.data.guestName },
        quote: { en: parsed.data.openingQuoteEn, vi: parsed.data.openingQuoteVi || parsed.data.openingQuoteEn },
        choices: [
          {
            key: "verify",
            nextNodeId: "resolve",
            actionType: "reply" as const,
            ruleRef: "§4.2",
            setsFlags: ["empathy", "asked_ref", "partner_lookup"],
            label: { en: parsed.data.choice1Label, vi: parsed.data.choice1Label },
          },
          {
            key: "escalate",
            nextNodeId: "resolve",
            actionType: "request_supervisor" as const,
            ruleRef: "§4.2.4",
            setsFlags: ["supervisor_escalated"],
            label: { en: parsed.data.choice2Label, vi: parsed.data.choice2Label },
          },
        ],
      },
      resolve: {
        id: "resolve",
        checkpoint: 4 as const,
        speaker: { en: parsed.data.guestName, vi: parsed.data.guestName },
        quote: {
          en: "Thank you for walking me through that. What happens next?",
          vi: "Cảm ơn đã giải thích. Bước tiếp theo là gì?",
        },
        choices: [
          {
            key: "close",
            nextNodeId: null,
            actionType: "close_full" as const,
            setsFlags: ["closing_full", "guest_accepted"],
            outcomeCode: "resolved",
            outcomeLabel: { en: "Resolved cleanly", vi: "Đã xử lý rõ ràng" },
            label: {
              en: "I’ve confirmed the details and will follow up within 5 minutes if you need anything else.",
              vi: "Tôi đã xác nhận thông tin và sẽ báo lại trong vòng 5 phút nếu cần hỗ trợ thêm.",
            },
          },
        ],
      },
    },
  };

  const issues = validateScenarioGraph(graph);
  const errors = issues.filter((i) => i.severity === "error");
  if (errors.length > 0 && parsed.data.publishNow) {
    return jsonError(400, "GRAPH_INVALID", "Fix graph validation errors before publishing.", reqId, errors);
  }

  const ts = nowIso();
  const scenarioId = newId("scn");
  const versionId = newId("sv");
  const slug = `${parsed.data.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32)}-${scenarioId.slice(-5)}`;

  const rubric = {
    version: "custom-v1",
    totalPoints: 100,
    formativeDisclaimer: { en: "Formative training only.", vi: "Chỉ dùng đào tạo thực hành." },
    criteria: [
      { key: "empathy", label: { en: "Empathy", vi: "Đồng cảm" }, maxPoints: 15, ruleCode: "§4.2.1", recommendedResponse: { en: "Acknowledge the guest calmly.", vi: "Đồng cảm bình tĩnh với khách." }, evaluatorType: "empathy" },
      { key: "verification", label: { en: "Verification", vi: "Xác minh" }, maxPoints: 25, ruleCode: "§4.2.2", recommendedResponse: { en: "Verify booking details.", vi: "Xác minh thông tin đặt phòng." }, evaluatorType: "verification_dates" },
      { key: "authority", label: { en: "Policy compliance", vi: "Tuân thủ quy định" }, maxPoints: 25, ruleCode: "§4.2.3", recommendedResponse: { en: "Stay within authorization.", vi: "Giữ đúng thẩm quyền." }, evaluatorType: "payment_authority" },
      { key: "resolution", label: { en: "Resolution", vi: "Giải quyết" }, maxPoints: 20, ruleCode: "§4.2.4", recommendedResponse: { en: "Resolve or escalate cleanly.", vi: "Giải quyết hoặc chuyển cấp đúng cách." }, evaluatorType: "resolution_escalation" },
      { key: "followup", label: { en: "Follow-up", vi: "Theo dõi" }, maxPoints: 15, ruleCode: "§4.2.4", recommendedResponse: { en: "Provide a clear next step.", vi: "Nêu rõ bước tiếp theo." }, evaluatorType: "closing_followup" },
    ],
  };

  // Validate policy belongs to caller's org if provided
  let policyVersionId: string | null = null;
  if (parsed.data.policyVersionId) {
    const pv = await queryOne<{ id: string }>(
      "SELECT id FROM policy_versions WHERE id = ? AND org_id = ?",
      [parsed.data.policyVersionId, auth.activeOrgId]
    );
    if (!pv) return jsonError(400, "INVALID_POLICY", "Policy version does not belong to your organization.", reqId);
    policyVersionId = pv.id;
  }

  await executeSql(
    `INSERT INTO scenarios (id, org_id, slug, industry, difficulty, guest_name, location_label, scene_image, simulated_time, is_flagship, is_system_template, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, '/images/lobby.png', '21:40', 0, 0, ?, ?, ?, ?)`,
    [
      scenarioId,
      auth.activeOrgId,
      slug,
      parsed.data.industry,
      parsed.data.difficulty,
      parsed.data.guestName,
      auth.activeOrgName ?? "Property",
      parsed.data.publishNow ? "active" : "draft",
      auth.userId,
      ts,
      ts,
    ]
  );

  await executeSql(
    `INSERT INTO scenario_versions (id, scenario_id, org_id, version_number, status, title_en, title_vi, description_en, description_vi, stakes_en, stakes_vi, duration_min, policy_version_id, graph_json, guest_persona_json, rubric_json, booking_fixtures_json, hidden_facts_json, learning_objectives_json, published_by, published_at, created_at)
     VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 3, ?, ?, '{}', ?, '[]', '[]', '[]', ?, ?, ?)`,
    [
      versionId,
      scenarioId,
      auth.activeOrgId,
      parsed.data.publishNow ? "published" : "draft",
      parsed.data.titleEn,
      parsed.data.titleVi || parsed.data.titleEn,
      parsed.data.descriptionEn,
      parsed.data.descriptionVi || parsed.data.descriptionEn,
      parsed.data.descriptionEn,
      parsed.data.descriptionVi || parsed.data.descriptionEn,
      policyVersionId,
      JSON.stringify(graph),
      JSON.stringify(rubric),
      parsed.data.publishNow ? auth.userId : null,
      parsed.data.publishNow ? ts : null,
      ts,
    ]
  );

  await writeAuditLog({
    orgId: auth.activeOrgId,
    actorUserId: auth.userId,
    actorRole: auth.activeRole ?? "trainer",
    action: "scenario.create",
    targetType: "scenario",
    targetId: scenarioId,
    requestId: reqId,
  });

  return NextResponse.json({ ok: true, scenarioId, versionId, slug, issues }, { status: 201 });
}
