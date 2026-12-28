import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom, safeJsonParse } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { validateScenarioGraph } from "@/modules/simulation/engine";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";
import type { ScenarioGraph } from "@/modules/simulation/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await getCurrentSession();
  const orgId = auth?.activeOrgId ?? "org_palm_house";

  const scenario = await queryOne<Record<string, unknown>>(
    "SELECT * FROM scenarios WHERE (id = ? OR slug = ?) AND org_id = ?",
    [id, id, orgId]
  );
  if (!scenario) return jsonError(404, "NOT_FOUND", "Scenario not found in organization.");

  const version = await queryOne<Record<string, unknown>>(
    "SELECT * FROM scenario_versions WHERE scenario_id = ? ORDER BY version_number DESC LIMIT 1",
    [String(scenario.id)]
  );
  return NextResponse.json({ ok: true, scenario, version });
}

const ActionSchema = z.object({
  action: z.enum(["publish", "archive", "duplicate", "validate"]),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Trainer or owner permission required.", reqId);
  }
  const { id } = await context.params;
  const parsed = ActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid scenario action.", reqId);

  const scenario = await queryOne<Record<string, unknown>>(
    "SELECT * FROM scenarios WHERE id = ? AND org_id = ?",
    [id, auth.activeOrgId]
  );
  if (!scenario) return jsonError(404, "NOT_FOUND", "Scenario not found.", reqId);

  const sv = await queryOne<Record<string, unknown>>(
    "SELECT * FROM scenario_versions WHERE scenario_id = ? ORDER BY version_number DESC LIMIT 1",
    [id]
  );
  if (!sv) return jsonError(404, "NOT_FOUND", "Scenario version not found.", reqId);

  const graph = safeJsonParse<ScenarioGraph>(String(sv.graph_json), { startNodeId: "start", nodes: {} });
  const issues = validateScenarioGraph(graph);
  const ts = nowIso();

  if (parsed.data.action === "validate") {
    return NextResponse.json({ ok: true, issues, valid: !issues.some((i) => i.severity === "error") });
  }

  if (parsed.data.action === "publish") {
    if (issues.some((i) => i.severity === "error")) {
      return jsonError(400, "GRAPH_INVALID", "Resolve validation errors before publishing.", reqId, issues);
    }
    await executeSql(
      "UPDATE scenario_versions SET status = 'published', published_by = ?, published_at = ? WHERE id = ?",
      [auth.userId, ts, String(sv.id)]
    );
    await executeSql("UPDATE scenarios SET status = 'active', updated_at = ? WHERE id = ?", [ts, id]);
    await writeAuditLog({ orgId: auth.activeOrgId, actorUserId: auth.userId, actorRole: auth.activeRole ?? "trainer", action: "scenario.publish", targetType: "scenario", targetId: id, requestId: reqId });
    return NextResponse.json({ ok: true, status: "published", issues });
  }

  if (parsed.data.action === "archive") {
    await executeSql("UPDATE scenarios SET status = 'archived', updated_at = ? WHERE id = ?", [ts, id]);
    return NextResponse.json({ ok: true, status: "archived" });
  }

  // duplicate
  const newScId = newId("scn");
  const newSvId = newId("sv");
  const newSlug = `${String(scenario.slug)}-copy-${newScId.slice(-4)}`;
  const str = (v: unknown) => (v === null || v === undefined ? null : String(v));
  const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

  await executeSql(
    `INSERT INTO scenarios (id, org_id, slug, industry, difficulty, guest_name, location_label, scene_image, simulated_time, is_flagship, is_system_template, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 'draft', ?, ?, ?)`,
    [
      newScId,
      auth.activeOrgId,
      newSlug,
      str(scenario.industry),
      str(scenario.difficulty),
      str(scenario.guest_name),
      str(scenario.location_label),
      str(scenario.scene_image),
      str(scenario.simulated_time),
      auth.userId,
      ts,
      ts,
    ]
  );
  await executeSql(
    `INSERT INTO scenario_versions (id, scenario_id, org_id, version_number, status, title_en, title_vi, description_en, description_vi, stakes_en, stakes_vi, duration_min, policy_version_id, graph_json, guest_persona_json, rubric_json, booking_fixtures_json, hidden_facts_json, learning_objectives_json, created_at)
     VALUES (?, ?, ?, 1, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newSvId,
      newScId,
      auth.activeOrgId,
      `${String(sv.title_en)} (Copy)`,
      `${String(sv.title_vi)} (Bản sao)`,
      str(sv.description_en),
      str(sv.description_vi),
      str(sv.stakes_en),
      str(sv.stakes_vi),
      num(sv.duration_min),
      str(sv.policy_version_id),
      str(sv.graph_json),
      str(sv.guest_persona_json),
      str(sv.rubric_json),
      str(sv.booking_fixtures_json),
      str(sv.hidden_facts_json),
      str(sv.learning_objectives_json),
      ts,
    ]
  );
  return NextResponse.json({ ok: true, scenarioId: newScId, slug: newSlug }, { status: 201 });
}
