import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { resetDbClientForTests, runMigrations, queryAll, queryOne, executeSql } from "@/lib/db";
import { seedDatabase } from "../../database/seeds/seed-data";
import { createSimulationSession, commitSimulationTurn, loadSessionSnapshot } from "@/modules/simulation/service";
import { forkAttemptAtDecision } from "@/modules/replay/service";

const tmpDb = path.join(os.tmpdir(), `shiftrelay-test-${Date.now()}.db`);

beforeAll(async () => {
  process.env.DATABASE_URL = `file:${tmpDb}`;
  await resetDbClientForTests();
  await runMigrations();
  await seedDatabase();
  // Second seed call must be completely idempotent
  const second = await seedDatabase();
  expect(second.seeded).toBe(false);
});

afterAll(async () => {
  await resetDbClientForTests();
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    const f = `${tmpDb}${suffix}`;
    if (fs.existsSync(f)) {
      try { fs.unlinkSync(f); } catch { /* ignore windows handle lag */ }
    }
  }
});

describe("Database Isolation, Replay Immutability & Idempotency", () => {
  it("keeps Palm House and Saigon Harbor strictly isolated by org_id", async () => {
    const palmPolicies = await queryAll<{ code: string }>("SELECT code FROM policies WHERE org_id = 'org_palm_house'");
    const saigonPolicies = await queryAll<{ code: string }>("SELECT code FROM policies WHERE org_id = 'org_saigon_harbor'");

    expect(palmPolicies.some((p) => p.code === "§4.2")).toBe(true);
    expect(palmPolicies.some((p) => p.code === "§2.1")).toBe(false);
    expect(saigonPolicies.some((p) => p.code === "§2.1")).toBe(true);
    expect(saigonPolicies.some((p) => p.code === "§4.2")).toBe(false);

    // Cross-tenant attempt load must return null
    const palmSim = await createSimulationSession({
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      scenarioSlug: "missing-booking",
    });
    const crossRead = await loadSessionSnapshot(palmSim.sessionId, "org_saigon_harbor");
    expect(crossRead).toBeNull();
  });

  it("executes full 50 -> 100 -> 85 replay acceptance journey while preserving parent takes & pinned policy", async () => {
    const s0 = await createSimulationSession({
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      scenarioSlug: "missing-booking",
    });
    const originalPolicyId = s0.policyVersionId;

    // Take 1: immediate refund -> corrective supervisor -> 22:19 update => 50/100 + review flag
    let snap = s0;
    for (const key of ["refund", "help", "update"]) {
      snap = (
        await commitSimulationTurn({
          sessionId: snap.sessionId,
          attemptId: snap.activeAttempt.id,
          orgId: "org_palm_house",
          userId: "usr_palm_trainee",
          actionKey: key,
          clientActionId: `t1_${key}`,
        })
      ).snapshot;
    }
    const take1 = snap.allAttempts[0]!;
    expect(take1.totalScore).toBe(50);
    expect(take1.reviewRequired).toBe(true);

    // Publish newer policy version §4.2 v2 to prove zero retroactive drift
    await executeSql(
      `INSERT INTO policy_versions (id, policy_id, org_id, version_number, status, source_type, raw_text, content_hash, locale_review_status, created_at)
       VALUES ('pv_test_v2', 'pol_palm_missing-booking', 'org_palm_house', 99, 'published', 'manual', 'Updated §4.2 test', 'hash99', 'reviewed', ?)`,
      [new Date().toISOString()]
    );

    // Take 2: Replay opening (fork decision 0) -> PH-214 -> lookup -> room -> issue -> full close => 100/100
    await forkAttemptAtDecision({
      parentAttemptId: take1.id,
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      decisionIndex: 0,
    });
    snap = (await loadSessionSnapshot(s0.sessionId, "org_palm_house"))!;
    expect(snap.activeAttempt.takeNumber).toBe(2);
    expect(snap.activeAttempt.policyVersionId).toBe(originalPolicyId); // Pinned!

    for (const key of ["ref", "lookup", "room", "issue", "close"]) {
      snap = (
        await commitSimulationTurn({
          sessionId: snap.sessionId,
          attemptId: snap.activeAttempt.id,
          orgId: "org_palm_house",
          userId: "usr_palm_trainee",
          actionKey: key,
          clientActionId: `t2_${key}`,
        })
      ).snapshot;
    }
    const take2 = snap.allAttempts[1]!;
    expect(take2.totalScore).toBe(100);
    expect(take2.reviewRequired).toBe(false);

    // Take 3: Fork strictly before decision index 4 (5th choice = close/short) -> choose "short" => 85/100
    const forked = await forkAttemptAtDecision({
      parentAttemptId: take2.id,
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      decisionIndex: 4,
    });
    expect(forked.takeNumber).toBe(3);
    expect(forked.state.roomIssued).toBe("608");
    expect(forked.state.closingDirectionsGiven).toBe(false); // Zero future leak!

    snap = (
      await commitSimulationTurn({
        sessionId: snap.sessionId,
        attemptId: forked.id,
        orgId: "org_palm_house",
        userId: "usr_palm_trainee",
        actionKey: "short",
        clientActionId: "t3_short",
      })
    ).snapshot;

    expect(snap.allAttempts.map((a) => a.totalScore)).toEqual([50, 100, 85]);
    expect(snap.allAttempts[0]?.policyVersionId).toBe(originalPolicyId);
  });

  it("prevents duplicate events & usage rows on retried clientActionId and rejects stale revisions", async () => {
    const s = await createSimulationSession({
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      scenarioSlug: "missing-booking",
    });

    const first = await commitSimulationTurn({
      sessionId: s.sessionId,
      attemptId: s.activeAttempt.id,
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      actionKey: "ref",
      clientActionId: "idem_unique_001",
      expectedRevision: 1,
    });
    expect(first.duplicate).toBe(false);

    const retry = await commitSimulationTurn({
      sessionId: s.sessionId,
      attemptId: s.activeAttempt.id,
      orgId: "org_palm_house",
      userId: "usr_palm_trainee",
      actionKey: "ref",
      clientActionId: "idem_unique_001",
    });
    expect(retry.duplicate).toBe(true);

    const usageCount = await queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM usage_records WHERE session_id = ?",
      [s.sessionId]
    );
    expect(usageCount?.c).toBe(1);

    await expect(
      commitSimulationTurn({
        sessionId: s.sessionId,
        attemptId: s.activeAttempt.id,
        orgId: "org_palm_house",
        userId: "usr_palm_trainee",
        actionKey: "lookup",
        clientActionId: "stale_act_002",
        expectedRevision: 1, // stale!
      })
    ).rejects.toThrow(/Stale attempt revision/i);
  });
});
