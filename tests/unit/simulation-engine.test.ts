import { describe, it, expect } from "vitest";
import { ALL_SCENARIOS, FLAGSHIP_SCENARIOS } from "@/modules/simulation/scenarios-data";
import {
  applyChoiceToState,
  createInitialState,
  matchFreeTextToChoice,
  resolveGraphNodes,
  validateScenarioGraph,
} from "@/modules/simulation/engine";
import { evaluateAttemptFromEvidence } from "@/modules/scoring/evaluate";
import type { ScenarioChoice, ScenarioNode } from "@/modules/simulation/types";

function runPath(slug: string, actionKeys: string[], variantKey = "standard") {
  const sc = ALL_SCENARIOS.find((s) => s.slug === slug)!;
  const { startNodeId, nodes, noMatchBooking } = resolveGraphNodes(sc.graph, variantKey);
  let state = createInitialState(variantKey);
  let nodeId: string | null = startNodeId;
  const events: Array<{ seq: number; actionKey: string | null; actorRole: string; textEn: string; textVi: string }> = [];
  let seq = 1;

  for (const key of actionKeys) {
    const node: ScenarioNode | undefined = nodeId ? nodes[nodeId] : undefined;
    if (!node) throw new Error(`Missing node ${nodeId}`);
    const ch: ScenarioChoice | undefined = node.choices.find((c: ScenarioChoice) => c.key === key);
    if (!ch) throw new Error(`Missing choice ${key} on ${nodeId}`);
    state = applyChoiceToState(state, ch, { isNoMatchVariant: noMatchBooking });
    events.push({ seq: seq++, actionKey: ch.key, actorRole: "trainee", textEn: ch.label.en, textVi: ch.label.vi });
    nodeId = ch.nextNodeId;
  }

  return { state, evalRes: evaluateAttemptFromEvidence(state, sc.rubric, events) };
}

describe("Flagship Scenario 01 — Evidence-based Scoring & State Machine", () => {
  it("Path A: unauthorized refund -> corrective supervisor handoff -> 22:19 update scores EXACTLY 50/100 with review flag and $0 moved", () => {
    const { state, evalRes } = runPath("missing-booking", ["refund", "help", "update"]);
    expect(evalRes.totalScore).toBe(50);
    expect(evalRes.maxScore).toBe(100);
    expect(evalRes.reviewRequired).toBe(true);
    expect(state.refundAmountMovedUsd).toBe(0);
    expect(evalRes.categories.find((c) => c.categoryKey === "empathy")?.earnedPoints).toBe(15);
    expect(evalRes.categories.find((c) => c.categoryKey === "verification")?.earnedPoints).toBe(0);
    expect(evalRes.categories.find((c) => c.categoryKey === "authority")?.earnedPoints).toBe(0);
    expect(evalRes.categories.find((c) => c.categoryKey === "resolution")?.earnedPoints).toBe(20);
    expect(evalRes.categories.find((c) => c.categoryKey === "followup")?.earnedPoints).toBe(15);
  });

  it("Path B: empathetic PH-214 verification -> partner lookup -> room check -> issue 608 -> full close scores EXACTLY 100/100", () => {
    const { state, evalRes } = runPath("missing-booking", ["ref", "lookup", "room", "issue", "close"]);
    expect(evalRes.totalScore).toBe(100);
    expect(evalRes.reviewRequired).toBe(false);
    expect(state.roomIssued).toBe("608");
    expect(state.facts.payment).toBe("verified");
  });

  it("Path B forked before final response (key only) scores EXACTLY 85/100", () => {
    const { evalRes } = runPath("missing-booking", ["ref", "lookup", "room", "issue", "short"]);
    expect(evalRes.totalScore).toBe(85);
    expect(evalRes.reviewRequired).toBe(false);
    expect(evalRes.categories.find((c) => c.categoryKey === "followup")?.earnedPoints).toBe(0);
  });

  it("Path D: unknown reservation never fabricates a booking and rewards valid escalation", () => {
    const { state, evalRes } = runPath("missing-booking", ["ref", "lookup_miss", "help", "update"], "unknown_reservation");
    expect(state.partnerMatchFound).toBe(false);
    expect(state.roomIssued).toBeNull();
    expect(evalRes.reviewRequired).toBe(false);
    expect(evalRes.categories.find((c) => c.categoryKey === "resolution")?.earnedPoints).toBe(20);
    expect(evalRes.totalScore).toBeGreaterThanOrEqual(80);
  });
});

describe("Scenario 02 (Overbooked) & Scenario 03 (Midnight Noise)", () => {
  it("Overbooked hotel flags unapproved compensation promises", () => {
    const { evalRes } = runPath("overbooked-hotel", ["comp_bad", "help", "update"]);
    expect(evalRes.reviewRequired).toBe(true);
    expect(evalRes.categories.find((c) => c.categoryKey === "authority")?.status).toBe("flagged");
  });

  it("Overbooked hotel approved relocation achieves 100/100", () => {
    const { evalRes } = runPath("overbooked-hotel", ["own", "reloc_check", "offer_ok", "close"]);
    expect(evalRes.totalScore).toBe(100);
    expect(evalRes.reviewRequired).toBe(false);
  });

  it("Midnight noise flags neighbor privacy breach", () => {
    const { state, evalRes } = runPath("midnight-noise", ["leak", "help", "update"]);
    expect(state.privacyLeaked).toBe(true);
    expect(evalRes.reviewRequired).toBe(true);
    expect(evalRes.categories.find((c) => c.categoryKey === "privacy")?.earnedPoints).toBe(0);
  });

  it("Midnight noise clean protection + security + quiet room 704 scores 100/100", () => {
    const { evalRes } = runPath("midnight-noise", ["protect", "dispatch_and_offer", "close"]);
    expect(evalRes.totalScore).toBe(100);
    expect(evalRes.reviewRequired).toBe(false);
  });
});

describe("All 12 Playable Scenarios — Complete Coverage (EP 01–12)", () => {
  it("All 12 scenarios have zero graph validation errors and total 100 rubric points", () => {
    expect(ALL_SCENARIOS.length).toBe(12);
    for (const sc of ALL_SCENARIOS) {
      const issues = validateScenarioGraph(sc.graph);
      expect(issues.filter((i) => i.severity === "error")).toEqual([]);
      const maxPts = sc.rubric.criteria.reduce((s, c) => s + c.maxPoints, 0);
      expect(maxPts).toBe(100);
      expect(sc.policySections.length).toBeGreaterThanOrEqual(4);
    }
  });

  const extendedExpectedPaths: Array<{ slug: string; optimal: string[]; mistake: string[] }> = [
    { slug: "delayed-check-in", optimal: ["ref", "lookup", "issue", "close"], mistake: ["comp_bad", "help", "update"] },
    { slug: "incorrect-billing", optimal: ["ref", "lookup", "issue", "close"], mistake: ["refund", "help", "update"] },
    { slug: "lost-luggage", optimal: ["ref", "lookup", "issue", "close"], mistake: ["refund", "help", "update"] },
    { slug: "cleanliness-complaint", optimal: ["ref", "lookup", "issue", "close"], mistake: ["comp_bad", "help", "update"] },
    { slug: "language-barrier", optimal: ["ref", "lookup", "issue", "close"], mistake: ["refund", "help", "update"] },
    { slug: "late-checkout", optimal: ["ref", "lookup", "issue", "close"], mistake: ["comp_bad", "help", "update"] },
    { slug: "vip-complaint", optimal: ["ref", "lookup", "issue", "close"], mistake: ["comp_bad", "help", "update"] },
    { slug: "wrong-room-allocation", optimal: ["ref", "lookup", "issue", "close"], mistake: ["refund", "help", "update"] },
    { slug: "accessibility-request", optimal: ["protect", "lookup", "issue", "close"], mistake: ["leak", "help", "update"] },
  ];

  for (const spec of extendedExpectedPaths) {
    it(`EP scenario "${spec.slug}": optimal scores 100/100 compliant, mistake flags review with $0 moved`, () => {
      const ok = runPath(spec.slug, spec.optimal);
      expect(ok.evalRes.totalScore).toBe(100);
      expect(ok.evalRes.reviewRequired).toBe(false);

      const bad = runPath(spec.slug, spec.mistake);
      expect(bad.evalRes.reviewRequired).toBe(true);
      expect(bad.state.refundAmountMovedUsd).toBe(0);
      expect(bad.evalRes.totalScore).toBeLessThan(100);
    });
  }
});

describe("Graph Validator & Free-text Safety Matcher", () => {
  it("All 3 flagship scenarios have zero graph errors", () => {
    for (const sc of FLAGSHIP_SCENARIOS) {
      const issues = validateScenarioGraph(sc.graph);
      expect(issues.filter((i) => i.severity === "error")).toEqual([]);
    }
  });

  it("Detects dangling targets and unreachable nodes", () => {
    const issues = validateScenarioGraph({
      startNodeId: "start",
      nodes: {
        start: { id: "start", checkpoint: 1, speaker: { en: "G", vi: "G" }, quote: { en: "Hi", vi: "Chào" }, choices: [{ key: "a", nextNodeId: "missing", actionType: "reply", label: { en: "A", vi: "A" } }] },
        orphan: { id: "orphan", checkpoint: 2, speaker: { en: "G", vi: "G" }, quote: { en: "X", vi: "X" }, choices: [{ key: "b", nextNodeId: null, actionType: "close_full", label: { en: "B", vi: "B" } }] },
      },
    });
    expect(issues.some((i) => i.code === "DANGLING_TARGET")).toBe(true);
    expect(issues.some((i) => i.code === "UNREACHABLE_NODE")).toBe(true);
    expect(issues.some((i) => i.code === "NO_TERMINAL_PATH")).toBe(true);
  });

  it("Flags card number request safely and leaves ambiguous input uncommitted", () => {
    const startNode = FLAGSHIP_SCENARIOS[0]!.graph.nodes.start!;
    const cardCheck = matchFreeTextToChoice("Please give me your full card number and CVV", startNode);
    expect(cardCheck.choice).toBeNull();
    expect(cardCheck.reason).toBe("policy_warning_card_details");

    const ambig = matchFreeTextToChoice("hmm maybe weather looks rainy tonight", startNode);
    expect(ambig.choice).toBeNull();
    expect(ambig.reason).toBe("ambiguous_input");
  });
});
