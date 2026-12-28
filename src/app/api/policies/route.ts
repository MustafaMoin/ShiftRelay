import { NextRequest, NextResponse } from "next/server";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom, sha256 } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { extractPolicyDocument } from "@/modules/policy/extractor";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

export async function GET() {
  const auth = await getCurrentSession();
  const orgId = auth?.activeOrgId ?? "org_palm_house";

  const policies = await queryAll<Record<string, unknown>>(
    `SELECT p.*,
            (SELECT pv.id FROM policy_versions pv WHERE pv.policy_id = p.id ORDER BY pv.version_number DESC LIMIT 1) AS latest_version_id,
            (SELECT pv.version_number FROM policy_versions pv WHERE pv.policy_id = p.id ORDER BY pv.version_number DESC LIMIT 1) AS latest_version_number,
            (SELECT pv.status FROM policy_versions pv WHERE pv.policy_id = p.id ORDER BY pv.version_number DESC LIMIT 1) AS latest_status
     FROM policies p
     WHERE p.org_id = ?
     ORDER BY p.code ASC`,
    [orgId]
  );

  const versions = await queryAll<Record<string, unknown>>(
    `SELECT id, policy_id, version_number, status, source_type, source_filename, locale_review_status, approved_at, created_at
     FROM policy_versions
     WHERE org_id = ?
     ORDER BY policy_id, version_number DESC`,
    [orgId]
  );

  const sections = await queryAll<Record<string, unknown>>(
    `SELECT id, policy_version_id, rule_code, title_en, title_vi, body_en, body_vi, severity, source_span_start, source_span_end, order_index
     FROM policy_sections
     WHERE org_id = ?
     ORDER BY order_index ASC`,
    [orgId]
  );

  return NextResponse.json({
    ok: true,
    orgId,
    policies: policies.map((p) => ({
      ...p,
      versions: versions.filter((v) => v.policy_id === p.id).map((v) => ({
        ...v,
        sections: sections.filter((s) => s.policy_version_id === v.id),
      })),
    })),
  });
}

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Only trainers and organization owners can upload policies.", reqId);
  }

  let code = "";
  let titleEn = "";
  let titleVi = "";
  let category = "Front Desk";
  let pastedText = "";
  let filename: string | undefined;
  let mimeType: string | undefined;
  let fileBuffer: Buffer | undefined;

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    code = String(form.get("code") ?? "§9.1").trim();
    titleEn = String(form.get("titleEn") ?? "Uploaded Policy").trim();
    titleVi = String(form.get("titleVi") ?? titleEn).trim();
    category = String(form.get("category") ?? "Front Desk").trim();
    pastedText = String(form.get("text") ?? "");
    const file = form.get("file");
    if (file && file instanceof File && file.size > 0) {
      filename = file.name;
      mimeType = file.type;
      fileBuffer = Buffer.from(await file.arrayBuffer());
    }
  } else {
    const json = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!json) return jsonError(400, "INVALID_JSON", "Invalid policy payload.", reqId);
    code = String(json.code ?? "§9.1").trim();
    titleEn = String(json.titleEn ?? "").trim();
    titleVi = String(json.titleVi ?? titleEn).trim();
    category = String(json.category ?? "Front Desk").trim();
    pastedText = String(json.text ?? "");
  }

  if (!code || !titleEn) {
    return jsonError(400, "VALIDATION_ERROR", "Policy code and English title are required.", reqId);
  }

  let extracted;
  try {
    extracted = await extractPolicyDocument({
      filename,
      mimeType,
      buffer: fileBuffer,
      pastedText: fileBuffer ? undefined : pastedText,
    });
  } catch (err) {
    return jsonError(400, "EXTRACTION_FAILED", err instanceof Error ? err.message : "Could not extract policy document.", reqId);
  }

  const ts = nowIso();
  const policy = await queryOne<{ id: string }>(
    "SELECT id FROM policies WHERE org_id = ? AND code = ?",
    [auth.activeOrgId, code]
  );

  let policyId = policy?.id;
  if (!policyId) {
    policyId = newId("pol");
    await executeSql(
      `INSERT INTO policies (id, org_id, code, title_en, title_vi, category, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [policyId, auth.activeOrgId, code, titleEn, titleVi || titleEn, category, auth.userId, ts, ts]
    );
  }

  const verRow = await queryOne<{ m: number }>(
    "SELECT COALESCE(MAX(version_number), 0) AS m FROM policy_versions WHERE policy_id = ?",
    [policyId]
  );
  const nextVersion = (verRow?.m ?? 0) + 1;
  const pvId = newId("pv");

  await executeSql(
    `INSERT INTO policy_versions (id, policy_id, org_id, version_number, status, source_type, source_filename, raw_text, content_hash, locale_review_status, created_by, created_at)
     VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, 'draft_vi', ?, ?)`,
    [pvId, policyId, auth.activeOrgId, nextVersion, extracted.sourceType, filename ?? null, extracted.text, sha256(extracted.text), auth.userId, ts]
  );

  for (let i = 0; i < extracted.candidateRules.length; i++) {
    const r = extracted.candidateRules[i]!;
    await executeSql(
      `INSERT INTO policy_sections (id, policy_version_id, org_id, rule_code, title_en, title_vi, body_en, body_vi, source_span_start, source_span_end, severity, order_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId("ps"), pvId, auth.activeOrgId, r.ruleCode, r.titleEn, r.titleVi, r.bodyEn, r.bodyVi, r.spanStart, r.spanEnd, r.severity, i]
    );
  }

  await writeAuditLog({
    orgId: auth.activeOrgId,
    actorUserId: auth.userId,
    actorRole: auth.activeRole ?? "trainer",
    action: "policy.draft_upload",
    targetType: "policy_version",
    targetId: pvId,
    requestId: reqId,
    metadata: { sourceType: extracted.sourceType, ruleCount: extracted.candidateRules.length, promptInjectionSignals: extracted.promptInjectionSignals.length },
  });

  return NextResponse.json(
    {
      ok: true,
      policyId,
      policyVersionId: pvId,
      versionNumber: nextVersion,
      status: "draft",
      warnings: extracted.warnings,
      promptInjectionSignals: extracted.promptInjectionSignals,
      candidateRulesCount: extracted.candidateRules.length,
    },
    { status: 201 }
  );
}
