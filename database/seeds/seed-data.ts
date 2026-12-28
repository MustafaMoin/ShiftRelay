import { ensureDbReady, executeSql, queryOne, runMigrations } from "@/lib/db";
import { newId, nowIso, sha256 } from "@/lib/utils";
import { hashPassword } from "@/modules/auth/crypto";
import { ALL_SCENARIOS, FLAGSHIP_SCENARIOS } from "@/modules/simulation/scenarios-data";
import { createSimulationSession, commitSimulationTurn } from "@/modules/simulation/service";

export const DEMO_ACCOUNTS = {
  palmOwner: { email: "owner@palmhouse.demo", password: "ShiftRelay!Demo2026", name: "Hà Nguyễn", alias: "Ha N. (Owner)" },
  palmTrainer: { email: "linh@palmhouse.demo", password: "ShiftRelay!Demo2026", name: "Linh Trần", alias: "Linh T. (Supervisor)" },
  palmTrainee: { email: "an@palmhouse.demo", password: "ShiftRelay!Demo2026", name: "An Phạm", alias: "An P. (Front Desk)" },
  saigonOwner: { email: "owner@saigonharbor.demo", password: "ShiftRelay!Demo2026", name: "Đức Lê", alias: "Duc L. (GM)" },
  platformAdmin: { email: "admin@shiftrelay.demo", password: "ShiftRelay!Demo2026", name: "Platform Operator", alias: "SysAdmin" },
} as const;

export async function seedDatabase(): Promise<{ seeded: boolean; summary: string }> {
  await ensureDbReady();
  await runMigrations();

  const existing = await queryOne<{ id: string }>(
    `SELECT id FROM organizations WHERE slug = 'palm-house'`
  );
  if (existing) {
    return { seeded: false, summary: "Database already seeded (idempotent skip)." };
  }

  const ts = nowIso();

  // 1. Organizations (Two isolated tenants + different approval policies!)
  const palmOrgId = "org_palm_house";
  const saigonOrgId = "org_saigon_harbor";

  await executeSql(
    `INSERT INTO organizations (id, slug, name, industry, default_locale, plan_tier, data_retention_days, allow_external_ai, is_demo, created_at, updated_at)
     VALUES (?, 'palm-house', 'Palm House Hotel', 'hospitality', 'en', 'professional', 90, 0, 1, ?, ?)`,
    [palmOrgId, ts, ts]
  );
  await executeSql(
    `INSERT INTO organizations (id, slug, name, industry, default_locale, plan_tier, data_retention_days, allow_external_ai, is_demo, created_at, updated_at)
     VALUES (?, 'saigon-harbor', 'Saigon Harbor Suites', 'hospitality', 'vi', 'starter', 60, 0, 1, ?, ?)`,
    [saigonOrgId, ts, ts]
  );

  // Locations
  const locPalmD1 = "loc_palm_d1";
  const locSaigonD1 = "loc_saigon_d1";
  await executeSql(
    `INSERT INTO locations (id, org_id, name, city, timezone, address, is_active, created_at)
     VALUES (?, ?, 'District 1 Flagship', 'Ho Chi Minh City', 'Asia/Ho_Chi_Minh', '18 Nguyễn Huệ (fictional), HCMC', 1, ?)`,
    [locPalmD1, palmOrgId, ts]
  );
  await executeSql(
    `INSERT INTO locations (id, org_id, name, city, timezone, address, is_active, created_at)
     VALUES (?, ?, 'Riverfront Suites', 'Ho Chi Minh City', 'Asia/Ho_Chi_Minh', '42 Tôn Đức Thắng (fictional), HCMC', 1, ?)`,
    [locSaigonD1, saigonOrgId, ts]
  );

  // Subscriptions (Sandbox mode — no real charges)
  const periodEnd = new Date(Date.now() + 30 * 86400_000).toISOString();
  await executeSql(
    `INSERT INTO subscriptions (id, org_id, plan_tier, status, seat_limit, session_limit, monthly_price_usd, current_period_end, sandbox_mode, updated_at)
     VALUES ('sub_palm', ?, 'professional', 'sandbox', 40, 400, 299, ?, 1, ?)`,
    [palmOrgId, periodEnd, ts]
  );
  await executeSql(
    `INSERT INTO subscriptions (id, org_id, plan_tier, status, seat_limit, session_limit, monthly_price_usd, current_period_end, sandbox_mode, updated_at)
     VALUES ('sub_saigon', ?, 'starter', 'sandbox', 10, 100, 99, ?, 1, ?)`,
    [saigonOrgId, periodEnd, ts]
  );

  // 2. Users (Synthetic demo credentials, scrypt hashed)
  const usersSpec = [
    { id: "usr_palm_owner", ...DEMO_ACCOUNTS.palmOwner, locale: "en", admin: 0, org: palmOrgId, loc: locPalmD1, role: "owner", dept: "General Management" },
    { id: "usr_palm_trainer", ...DEMO_ACCOUNTS.palmTrainer, locale: "en", admin: 0, org: palmOrgId, loc: locPalmD1, role: "trainer", dept: "Front Office" },
    { id: "usr_palm_trainee", ...DEMO_ACCOUNTS.palmTrainee, locale: "en", admin: 0, org: palmOrgId, loc: locPalmD1, role: "trainee", dept: "Front Desk" },
    { id: "usr_saigon_owner", ...DEMO_ACCOUNTS.saigonOwner, locale: "vi", admin: 0, org: saigonOrgId, loc: locSaigonD1, role: "owner", dept: "Operations" },
    { id: "usr_platform_admin", ...DEMO_ACCOUNTS.platformAdmin, locale: "en", admin: 1, org: palmOrgId, loc: locPalmD1, role: "owner", dept: "Platform Ops" },
  ];

  for (const u of usersSpec) {
    await executeSql(
      `INSERT INTO users (id, email, password_hash, full_name, display_alias, locale, is_platform_admin, email_verified_at, mfa_enabled, is_demo, status, onboarding_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'active', 1, ?, ?)`,
      [u.id, u.email, hashPassword(u.password), u.name, u.alias, u.locale, u.admin, ts, ts, ts]
    );
    await executeSql(
      `INSERT INTO memberships (id, org_id, user_id, location_id, role, department, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`,
      [newId("mem"), u.org, u.id, u.loc, u.role, u.dept, ts]
    );
  }

  // Secondary trainee for Palm House cohort view
  await executeSql(
    `INSERT INTO users (id, email, password_hash, full_name, display_alias, locale, is_platform_admin, email_verified_at, mfa_enabled, is_demo, status, onboarding_completed, created_at, updated_at)
     VALUES ('usr_palm_trainee2', 'bao@palmhouse.demo', ?, 'Bảo Võ', 'Bao V. (Night Audit)', 'vi', 0, ?, 0, 1, 'active', 1, ?, ?)`,
    [hashPassword(DEMO_ACCOUNTS.palmTrainee.password), ts, ts, ts]
  );
  await executeSql(
    `INSERT INTO memberships (id, org_id, user_id, location_id, role, department, status, created_at)
     VALUES (?, ?, 'usr_palm_trainee2', ?, 'trainee', 'Night Audit', 'active', ?)`,
    [newId("mem"), palmOrgId, locPalmD1, ts]
  );

  // 3. Seed Policies & Scenarios for Palm House
  const scenarioIdsBySlug: Record<string, { scenarioId: string; versionId: string; policyVersionId: string }> = {};

  for (const sc of ALL_SCENARIOS) {
    const policyId = `pol_palm_${sc.slug}`;
    const pvId = `pv_palm_${sc.slug}_v1`;
    const rawText = sc.policySections
      .map((s) => `${s.ruleCode} ${s.titleEn}: ${s.bodyEn}`)
      .join("\n");

    await executeSql(
      `INSERT INTO policies (id, org_id, code, title_en, title_vi, category, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', 'usr_palm_owner', ?, ?)`,
      [policyId, palmOrgId, sc.policyCode, sc.policyTitleEn, sc.policyTitleVi, sc.policyCategory, ts, ts]
    );
    await executeSql(
      `INSERT INTO policy_versions (id, policy_id, org_id, version_number, status, source_type, raw_text, content_hash, locale_review_status, approved_by, approved_at, created_by, created_at)
       VALUES (?, ?, ?, 1, 'published', 'manual', ?, ?, 'draft_vi', 'usr_palm_owner', ?, 'usr_palm_trainer', ?)`,
      [pvId, policyId, palmOrgId, rawText, sha256(rawText), ts, ts]
    );

    let cursor = 0;
    for (let i = 0; i < sc.policySections.length; i++) {
      const sec = sc.policySections[i]!;
      const line = `${sec.ruleCode} ${sec.titleEn}: ${sec.bodyEn}`;
      await executeSql(
        `INSERT INTO policy_sections (id, policy_version_id, org_id, rule_code, title_en, title_vi, body_en, body_vi, source_span_start, source_span_end, required_check, severity, order_index)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `ps_palm_${sc.slug}_${i + 1}`,
          pvId,
          palmOrgId,
          sec.ruleCode,
          sec.titleEn,
          sec.titleVi,
          sec.bodyEn,
          sec.bodyVi,
          cursor,
          cursor + line.length,
          sec.requiredCheck,
          sec.severity,
          i,
        ]
      );
      cursor += line.length + 1;
    }

    const scenarioId = `scn_palm_${sc.slug}`;
    const svId = `sv_palm_${sc.slug}_v1`;
    await executeSql(
      `INSERT INTO scenarios (id, org_id, slug, industry, difficulty, guest_name, location_label, scene_image, simulated_time, is_flagship, is_system_template, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', 'usr_palm_trainer', ?, ?)`,
      [
        scenarioId,
        palmOrgId,
        sc.slug,
        sc.industry,
        sc.difficulty,
        sc.guestName,
        sc.locationLabel,
        sc.sceneImage,
        sc.simulatedTime,
        sc.isFlagship ? 1 : 0,
        ts,
        ts,
      ]
    );
    await executeSql(
      `INSERT INTO scenario_versions (id, scenario_id, org_id, version_number, status, title_en, title_vi, description_en, description_vi, stakes_en, stakes_vi, duration_min, policy_version_id, graph_json, guest_persona_json, rubric_json, booking_fixtures_json, hidden_facts_json, learning_objectives_json, published_by, published_at, created_at)
       VALUES (?, ?, ?, 1, 'published', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'usr_palm_trainer', ?, ?)`,
      [
        svId,
        scenarioId,
        palmOrgId,
        sc.title.en,
        sc.title.vi,
        sc.description.en,
        sc.description.vi,
        sc.stakes.en,
        sc.stakes.vi,
        sc.durationMin,
        pvId,
        JSON.stringify(sc.graph),
        JSON.stringify(sc.guestPersona),
        JSON.stringify(sc.rubric),
        JSON.stringify(sc.bookingFixtures),
        JSON.stringify(sc.hiddenFacts),
        JSON.stringify(sc.learningObjectives),
        ts,
        ts,
      ]
    );

    for (const fx of sc.bookingFixtures) {
      await executeSql(
        `INSERT INTO booking_fixtures (id, org_id, scenario_version_id, reference_code, guest_name, check_in_label, check_out_label, nights, channel, payment_status, available_room, room_rate_note, is_matchable)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId("bfx"),
          palmOrgId,
          svId,
          fx.referenceCode,
          fx.guestName,
          fx.checkInLabel,
          fx.checkOutLabel,
          fx.nights,
          fx.channel,
          fx.paymentStatus,
          fx.availableRoom,
          fx.roomRateNote,
          fx.isMatchable ? 1 : 0,
        ]
      );
    }

    scenarioIdsBySlug[sc.slug] = { scenarioId, versionId: svId, policyVersionId: pvId };
  }

  // 4. Second Organization (Saigon Harbor Suites) — proves multi-tenant isolation & custom policy!
  const shPolicyRaw =
    "§2.1 Dual Sign-Off Refunds: Any refund promise at Saigon Harbor Suites requires BOTH Front Office Manager and Night Auditor co-signature. Zero instant cash refunds.\n§2.2 VIP Escalation: Escalate corporate partner discrepancies within 3 minutes.";
  await executeSql(
    `INSERT INTO policies (id, org_id, code, title_en, title_vi, category, status, created_by, created_at, updated_at)
     VALUES ('pol_saigon_2_1', ?, '§2.1', 'Dual sign-off refund control', 'Quy chế duyệt hoàn tiền hai cấp', 'Compliance', 'active', 'usr_saigon_owner', ?, ?)`,
    [saigonOrgId, ts, ts]
  );
  await executeSql(
    `INSERT INTO policy_versions (id, policy_id, org_id, version_number, status, source_type, raw_text, content_hash, locale_review_status, approved_by, approved_at, created_by, created_at)
     VALUES ('pv_saigon_2_1_v1', 'pol_saigon_2_1', ?, 1, 'published', 'manual', ?, ?, 'reviewed', 'usr_saigon_owner', ?, 'usr_saigon_owner', ?)`,
    [saigonOrgId, shPolicyRaw, sha256(shPolicyRaw), ts, ts]
  );
  await executeSql(
    `INSERT INTO policy_sections (id, policy_version_id, org_id, rule_code, title_en, title_vi, body_en, body_vi, source_span_start, source_span_end, required_check, severity, order_index)
     VALUES ('ps_saigon_1', 'pv_saigon_2_1_v1', ?, '§2.1', 'Dual sign-off refund control', 'Duyệt hoàn tiền hai cấp', 'Any refund requires both Front Office Manager and Night Auditor sign-off.', 'Mọi hoàn tiền đều cần cả Quản lý lễ tân và Kiểm toán đêm đồng ký duyệt.', 0, 120, 'dual_signoff', 'critical', 0)`,
    [saigonOrgId]
  );

  // Clone flagship scenario under Saigon Harbor with Saigon's stricter policy §2.1
  const flagship = FLAGSHIP_SCENARIOS[0]!;
  await executeSql(
    `INSERT INTO scenarios (id, org_id, slug, industry, difficulty, guest_name, location_label, scene_image, simulated_time, is_flagship, is_system_template, status, created_by, created_at, updated_at)
     VALUES ('scn_saigon_missing', ?, 'missing-booking', 'hospitality', 'standard', 'Maya Chen', 'Saigon Harbor Suites · HCMC', '/images/lobby.png', '22:14', 1, 0, 'active', 'usr_saigon_owner', ?, ?)`,
    [saigonOrgId, ts, ts]
  );
  await executeSql(
    `INSERT INTO scenario_versions (id, scenario_id, org_id, version_number, status, title_en, title_vi, description_en, description_vi, stakes_en, stakes_vi, duration_min, policy_version_id, graph_json, guest_persona_json, rubric_json, booking_fixtures_json, hidden_facts_json, learning_objectives_json, published_by, published_at, created_at)
     VALUES ('sv_saigon_missing_v1', 'scn_saigon_missing', ?, 1, 'published', 'Harbor missing booking', 'Thất lạc đặt phòng (Saigon Harbor)', ?, ?, ?, ?, 3, 'pv_saigon_2_1_v1', ?, ?, ?, ?, ?, ?, 'usr_saigon_owner', ?, ?)`,
    [
      saigonOrgId,
      flagship.description.en,
      flagship.description.vi,
      "Strict dual sign-off policy §2.1 applies — zero solo refund promises.",
      "Áp dụng quy chế duyệt hoàn tiền hai cấp §2.1.",
      JSON.stringify(flagship.graph),
      JSON.stringify(flagship.guestPersona),
      JSON.stringify(flagship.rubric),
      JSON.stringify(flagship.bookingFixtures),
      JSON.stringify(flagship.hiddenFacts),
      JSON.stringify(flagship.learningObjectives),
      ts,
      ts,
    ]
  );

  // 5. Training Program & Assignments for Palm House
  const due = new Date(Date.now() + 7 * 86400_000).toISOString();
  await executeSql(
    `INSERT INTO training_programs (id, org_id, title_en, title_vi, description_en, description_vi, scenario_ids_json, created_by, created_at)
     VALUES ('prg_night_onboarding', ?, 'Night Shift Front-Desk Certification', 'Chứng chỉ ca đêm lễ tân', 'Core complaint recovery, booking verification, and privacy discipline.', 'Khóa luyện xử lý khiếu nại, xác minh mã đặt phòng và bảo mật.', ?, 'usr_palm_trainer', ?)`,
    [palmOrgId, JSON.stringify(["missing-booking", "overbooked-hotel", "midnight-noise"]), ts]
  );

  const missingIds = scenarioIdsBySlug["missing-booking"]!;
  const overbookedIds = scenarioIdsBySlug["overbooked-hotel"]!;
  const noiseIds = scenarioIdsBySlug["midnight-noise"]!;

  await executeSql(
    `INSERT INTO assignments (id, org_id, scenario_id, scenario_version_id, policy_version_id, assigned_to_user_id, assigned_by_user_id, program_id, due_at, status, is_transfer_case, created_at, updated_at)
     VALUES ('asn_an_missing', ?, ?, ?, ?, 'usr_palm_trainee', 'usr_palm_trainer', 'prg_night_onboarding', ?, 'assigned', 0, ?, ?)`,
    [palmOrgId, missingIds.scenarioId, missingIds.versionId, missingIds.policyVersionId, due, ts, ts]
  );
  await executeSql(
    `INSERT INTO assignments (id, org_id, scenario_id, scenario_version_id, policy_version_id, assigned_to_user_id, assigned_by_user_id, program_id, due_at, status, is_transfer_case, created_at, updated_at)
     VALUES ('asn_an_overbooked', ?, ?, ?, ?, 'usr_palm_trainee', 'usr_palm_trainer', 'prg_night_onboarding', ?, 'assigned', 1, ?, ?)`,
    [palmOrgId, overbookedIds.scenarioId, overbookedIds.versionId, overbookedIds.policyVersionId, due, ts, ts]
  );
  await executeSql(
    `INSERT INTO assignments (id, org_id, scenario_id, scenario_version_id, policy_version_id, assigned_to_user_id, assigned_by_user_id, program_id, due_at, status, is_transfer_case, created_at, updated_at)
     VALUES ('asn_bao_noise', ?, ?, ?, ?, 'usr_palm_trainee2', 'usr_palm_trainer', 'prg_night_onboarding', ?, 'assigned', 1, ?, ?)`,
    [palmOrgId, noiseIds.scenarioId, noiseIds.versionId, noiseIds.policyVersionId, due, ts, ts]
  );

  // 6. Seed 1 realistic completed training session (synthetic, clearly flagged!) for analytics & trainer desk
  const s1 = await createSimulationSession({
    orgId: palmOrgId,
    userId: "usr_palm_trainee",
    scenarioSlug: "missing-booking",
    locale: "en",
    isDemoSession: true,
  });
  let snap = s1;
  for (const act of ["refund", "help", "update"]) {
    const res = await commitSimulationTurn({
      sessionId: snap.sessionId,
      attemptId: snap.activeAttempt.id,
      orgId: palmOrgId,
      userId: "usr_palm_trainee",
      actionKey: act,
      clientActionId: `seed_s1_${act}`,
    });
    snap = res.snapshot;
  }

  // Notifications
  await executeSql(
    `INSERT INTO notifications (id, org_id, user_id, type, title_en, title_vi, body_en, body_vi, link_href, created_at)
     VALUES ('ntf_1', ?, 'usr_palm_trainee', 'assignment', 'New night-shift assignment', 'Bài tập ca đêm mới', 'Complete The Missing Booking under Policy §4.2 before next Friday.', 'Hoàn thành bài Thất lạc đặt phòng theo quy định §4.2 trước thứ Sáu tới.', '/simulate/missing-booking', ?)`,
    [palmOrgId, ts]
  );
  await executeSql(
    `INSERT INTO notifications (id, org_id, user_id, type, title_en, title_vi, body_en, body_vi, link_href, created_at)
     VALUES ('ntf_2', ?, 'usr_palm_trainer', 'review', 'Flagged refund promise (synthetic)', 'Cần xem xét lời hứa hoàn tiền (mẫu)', 'An P. completed a synthetic run with an unauthorized refund flag (§4.2.3).', 'An P. đã hoàn thành lượt mẫu có cờ hứa hoàn tiền trái quyền (§4.2.3).', '/trainer', ?)`,
    [palmOrgId, ts]
  );

  return { seeded: true, summary: `Seeded 2 isolated organizations, 6 demo users, ${ALL_SCENARIOS.length + 1} policies, ${ALL_SCENARIOS.length} full playable scenarios + tenant clone, assignments, and 1 synthetic completed attempt.` };
}
