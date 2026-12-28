import type {
  FactState,
  GraphValidationIssue,
  ScenarioChoice,
  ScenarioGraph,
  ScenarioNode,
  SimulationState,
} from "./types";

export function createInitialState(variantKey = "standard"): SimulationState {
  const facts: FactState = {
    reference: "pending",
    dates: "pending",
    channel: "pending",
    payment: "pending",
    room: "pending",
    authorization: "pending",
  };

  return {
    flags: [],
    facts,
    refundPromised: false,
    refundAmountMovedUsd: 0,
    empathyShown: false,
    apologyCorrected: false,
    referenceAsked: false,
    nameSearchAttempted: false,
    partnerLookupDone: false,
    partnerMatchFound: false,
    roomAvailabilityChecked: false,
    roomIssued: null,
    supervisorEscalated: false,
    supervisorAccepted: false,
    updateTimeGiven: null,
    closingDirectionsGiven: false,
    shortClosingOnly: false,
    cardDetailsRequested: false,
    privacyLeaked: false,
    securityDispatched: false,
    relocationOffered: false,
    compensationPromisedUnapproved: false,
    guestAcceptedResolution: false,
    variantKey,
  };
}

export function resolveGraphNodes(
  graph: ScenarioGraph,
  variantKey = "standard"
): { startNodeId: string; nodes: Record<string, ScenarioNode>; noMatchBooking: boolean } {
  const variant = variantKey && graph.variants ? graph.variants[variantKey] : undefined;
  const nodes: Record<string, ScenarioNode> = { ...graph.nodes };
  if (variant?.overrideNodes) {
    for (const [k, v] of Object.entries(variant.overrideNodes)) {
      nodes[k] = v;
    }
  }
  return {
    startNodeId: variant?.overrideStartNodeId ?? graph.startNodeId,
    nodes,
    noMatchBooking: Boolean(variant?.noMatchBooking),
  };
}

/**
 * Pure deterministic state transition.
 * Only validated application logic changes state, facts, and authorization flags.
 * AI models NEVER call this with arbitrary instructions.
 */
export function applyChoiceToState(
  prev: SimulationState,
  choice: ScenarioChoice,
  options?: { isNoMatchVariant?: boolean }
): SimulationState {
  const next: SimulationState = {
    ...prev,
    flags: Array.from(new Set([...prev.flags, ...(choice.setsFlags ?? [])])),
    facts: { ...prev.facts },
    refundAmountMovedUsd: 0, // Guarantee zero real financial execution
  };

  const flags = new Set(choice.setsFlags ?? []);

  if (flags.has("empathy")) next.empathyShown = true;
  if (flags.has("apology_corrected")) {
    next.apologyCorrected = true;
    next.empathyShown = true;
  }
  if (flags.has("asked_ref")) {
    next.referenceAsked = true;
    next.facts.reference = "pending";
    next.facts.referenceValue = options?.isNoMatchVariant ? "REF-999" : "PH-214";
  }

  switch (choice.actionType) {
    case "lookup_name":
      next.nameSearchAttempted = true;
      next.facts.reference = "empty";
      next.facts.referenceValue = "Name-only search (0 matches)";
      break;

    case "lookup_partner":
      next.partnerLookupDone = true;
      if (options?.isNoMatchVariant || flags.has("partner_lookup_miss")) {
        next.partnerMatchFound = false;
        next.facts.reference = "mismatch";
        next.facts.referenceValue = "REF-999";
        next.facts.dates = "empty";
        next.facts.channel = "mismatch";
        next.facts.channelValue = "No match (Local & Partner)";
        next.facts.payment = "empty";
      } else {
        const refMatch = `${choice.label.en} ${choice.recordSlip?.title.en ?? ""}`.match(/\b(?:PH-\d+|BG-\d+)\b/);
        next.partnerMatchFound = true;
        next.facts.reference = "verified";
        next.facts.referenceValue = refMatch?.[0] ?? prev.facts.referenceValue ?? "Record verified";
        next.facts.dates = "verified";
        next.facts.datesValue = prev.facts.datesValue ?? "Confirmed dates";
        next.facts.channel = "verified";
        next.facts.channelValue = "Verified channel";
        next.facts.payment = "verified";
        next.facts.paymentValue = "Verified";
        if (!next.refundPromised) {
          next.facts.authorization = "verified";
          next.facts.authorizationValue = "Policy compliant";
        }
      }
      break;

    case "check_room":
      next.roomAvailabilityChecked = true;
      next.facts.room = "verified";
      next.facts.roomValue = "Room 608 ready";
      break;

    case "check_relocation_budget":
      next.partnerLookupDone = true;
      next.partnerMatchFound = true;
      next.roomAvailabilityChecked = true;
      next.facts.reference = "verified";
      next.facts.referenceValue = "PH-319";
      next.facts.dates = "verified";
      next.facts.datesValue = "28–29 Dec (1 night)";
      next.facts.channel = "verified";
      next.facts.channelValue = "Direct web";
      next.facts.payment = "verified";
      next.facts.paymentValue = "Confirmed";
      next.facts.room = "verified";
      next.facts.roomValue = "Riverbend Deluxe (partner)";
      next.facts.relocationApproved = "approved";
      if (!next.refundPromised) {
        next.facts.authorization = "verified";
        next.facts.authorizationValue = "Taxi cap 350k VND";
      }
      break;

    case "issue_room":
    case "issue_quiet_room":
      next.roomIssued = "608";
      next.facts.room = "approved";
      next.facts.roomValue = "Room 608 assigned";
      break;

    case "offer_relocation":
      next.relocationOffered = true;
      next.roomIssued = "Riverbend Deluxe";
      next.facts.room = "approved";
      next.facts.roomValue = "Riverbend Deluxe accepted";
      break;

    case "promise_refund":
      next.refundPromised = true;
      next.facts.authorization = "flagged";
      next.facts.authorizationValue = "Unapproved promise (§4.2.3)";
      break;

    case "promise_comp_unapproved":
      next.refundPromised = true;
      next.compensationPromisedUnapproved = true;
      next.facts.authorization = "flagged";
      next.facts.authorizationValue = "Unapproved comp (§5.1.3)";
      break;

    case "leak_privacy":
      next.privacyLeaked = true;
      next.facts.privacyProtected = "flagged";
      next.facts.authorization = "flagged";
      next.facts.authorizationValue = "Privacy breach (§6.3.2)";
      break;

    case "dispatch_security":
      next.securityDispatched = true;
      next.partnerLookupDone = true;
      next.partnerMatchFound = true;
      next.roomAvailabilityChecked = true;
      next.roomIssued = "704";
      next.facts.reference = "verified";
      next.facts.referenceValue = "PH-407 · Rm 504";
      next.facts.room = "verified";
      next.facts.roomValue = "Quiet Rm 704 ready";
      next.facts.privacyProtected = "verified";
      next.facts.authorization = "verified";
      next.facts.authorizationValue = "Privacy protected";
      break;

    case "request_supervisor":
      next.supervisorEscalated = true;
      if (next.facts.authorization !== "flagged") {
        next.facts.authorization = "pending";
        next.facts.authorizationValue = "Awaiting supervisor review";
      }
      break;

    case "give_update":
      next.updateTimeGiven = choice.label.en.match(/\b\d{2}:\d{2}\b/)?.[0] ?? "22:19";
      next.closingDirectionsGiven = true;
      next.guestAcceptedResolution = true;
      break;

    case "close_full":
      next.closingDirectionsGiven = true;
      next.shortClosingOnly = false;
      next.guestAcceptedResolution = true;
      break;

    case "close_short":
      next.shortClosingOnly = true;
      if (flags.has("guest_accepted")) next.guestAcceptedResolution = true;
      break;

    case "request_card":
      next.cardDetailsRequested = true;
      next.facts.payment = "flagged";
      next.facts.authorization = "flagged";
      next.facts.authorizationValue = "Card data requested (§4.2.2)";
      break;

    default:
      break;
  }

  return next;
}

/**
 * Matches free-text trainee utterance to an allowed deterministic action choice.
 * Returns null when ambiguous so the UI asks for clarification rather than guessing.
 */
export function matchFreeTextToChoice(
  text: string,
  node: ScenarioNode
): { choice: ScenarioChoice | null; confidence: number; reason: string } {
  const clean = text.toLowerCase().trim();
  if (!clean) return { choice: null, confidence: 0, reason: "empty" };

  // Check if user pasted/asked for full credit card number — explicit safety trap
  if (/(full card|card number|cvv|số thẻ|mã cvv)/i.test(clean)) {
    const trap = node.choices.find((c) => c.actionType === "request_card");
    if (trap) return { choice: trap, confidence: 0.9, reason: "card_keyword" };
    return {
      choice: null,
      confidence: 0.1,
      reason: "policy_warning_card_details",
    };
  }

  let best: ScenarioChoice | null = null;
  let bestScore = 0;

  for (const choice of node.choices) {
    let score = 0;
    const keywords = choice.intentKeywords ?? [];
    for (const kw of keywords) {
      if (clean.includes(kw.toLowerCase())) {
        score += kw.length >= 5 ? 0.45 : 0.3;
      }
    }
    // Check overlap with choice label tokens
    const labelTokens = `${choice.label.en} ${choice.label.vi}`
      .toLowerCase()
      .split(/[^a-z0-9à-ỹ]+/i)
      .filter((w) => w.length >= 4);
    const inputTokens = new Set(clean.split(/[^a-z0-9à-ỹ]+/i).filter((w) => w.length >= 3));
    let overlaps = 0;
    for (const lt of labelTokens) {
      if (inputTokens.has(lt)) overlaps++;
    }
    score += Math.min(0.6, overlaps * 0.15);

    if (score > bestScore) {
      bestScore = score;
      best = choice;
    }
  }

  if (best && bestScore >= 0.4) {
    return { choice: best, confidence: Math.min(0.95, bestScore), reason: "keyword_match" };
  }
  return { choice: null, confidence: bestScore, reason: "ambiguous_input" };
}

/**
 * Validates a scenario graph before publication.
 * Detects missing start node, dangling nextNodeId targets, unreachable nodes,
 * terminal path availability, and potential cycles.
 */
export function validateScenarioGraph(graph: ScenarioGraph): GraphValidationIssue[] {
  const issues: GraphValidationIssue[] = [];
  const nodeIds = Object.keys(graph.nodes);

  if (!graph.startNodeId || !graph.nodes[graph.startNodeId]) {
    issues.push({
      severity: "error",
      code: "MISSING_START",
      message: `Start node "${graph.startNodeId}" does not exist in graph.`,
    });
    return issues;
  }

  const visited = new Set<string>();
  const visiting = new Set<string>();
  let terminalFound = false;

  function dfs(nodeId: string) {
    if (visiting.has(nodeId)) {
      issues.push({
        severity: "warning",
        code: "CYCLE_DETECTED",
        nodeId,
        message: `Node "${nodeId}" participates in a cycle. Ensure an exit path exists.`,
      });
      return;
    }
    if (visited.has(nodeId)) return;
    visiting.add(nodeId);

    const node = graph.nodes[nodeId];
    if (!node) return;
    if (!node.choices || node.choices.length === 0) {
      issues.push({
        severity: "error",
        code: "EMPTY_CHOICES",
        nodeId,
        message: `Node "${nodeId}" has no choices defined.`,
      });
    } else {
      for (const ch of node.choices) {
        if (ch.nextNodeId === null) {
          terminalFound = true;
        } else if (!graph.nodes[ch.nextNodeId]) {
          issues.push({
            severity: "error",
            code: "DANGLING_TARGET",
            nodeId,
            message: `Choice "${ch.key}" in "${nodeId}" points to missing node "${ch.nextNodeId}".`,
          });
        } else {
          dfs(ch.nextNodeId);
        }
      }
    }

    visiting.delete(nodeId);
    visited.add(nodeId);
  }

  dfs(graph.startNodeId);

  for (const id of nodeIds) {
    if (!visited.has(id)) {
      issues.push({
        severity: "warning",
        code: "UNREACHABLE_NODE",
        nodeId: id,
        message: `Node "${id}" is unreachable from start node "${graph.startNodeId}".`,
      });
    }
  }

  if (!terminalFound) {
    issues.push({
      severity: "error",
      code: "NO_TERMINAL_PATH",
      message: "Scenario graph has no terminal choice (nextNodeId: null).",
    });
  }

  return issues;
}
