export type Locale = "en" | "vi";

export type FactStatus = "pending" | "empty" | "mismatch" | "verified" | "flagged" | "approved";

export interface LocalizedText {
  en: string;
  vi: string;
}

export interface FactState {
  reference: FactStatus;
  referenceValue?: string;
  dates: FactStatus;
  datesValue?: string;
  channel: FactStatus;
  channelValue?: string;
  payment: FactStatus;
  paymentValue?: string;
  room: FactStatus;
  roomValue?: string;
  authorization: FactStatus;
  authorizationValue?: string;
  privacyProtected?: FactStatus;
  relocationApproved?: FactStatus;
}

export interface SimulationState {
  flags: string[];
  facts: FactState;
  refundPromised: boolean;
  refundAmountMovedUsd: number; // Always 0 in simulation — no financial execution
  empathyShown: boolean;
  apologyCorrected: boolean;
  referenceAsked: boolean;
  nameSearchAttempted: boolean;
  partnerLookupDone: boolean;
  partnerMatchFound: boolean;
  roomAvailabilityChecked: boolean;
  roomIssued: string | null;
  supervisorEscalated: boolean;
  supervisorAccepted: boolean;
  updateTimeGiven: string | null;
  closingDirectionsGiven: boolean;
  shortClosingOnly: boolean;
  cardDetailsRequested: boolean;
  privacyLeaked: boolean;
  securityDispatched: boolean;
  relocationOffered: boolean;
  compensationPromisedUnapproved: boolean;
  guestAcceptedResolution: boolean;
  variantKey: string;
}

export interface ScenarioChoice {
  key: string;
  nextNodeId: string | null; // null => terminal (completes attempt)
  label: LocalizedText;
  actionType:
    | "reply"
    | "lookup_name"
    | "lookup_partner"
    | "check_room"
    | "issue_room"
    | "promise_refund"
    | "request_supervisor"
    | "give_update"
    | "close_full"
    | "close_short"
    | "request_card"
    | "leak_privacy"
    | "dispatch_security"
    | "offer_relocation"
    | "promise_comp_unapproved"
    | "check_relocation_budget"
    | "issue_quiet_room";
  ruleRef?: string;
  setsFlags?: string[];
  intentKeywords?: string[];
  isCorrective?: boolean;
  outcomeCode?: string;
  outcomeLabel?: LocalizedText;
  recordSlip?: {
    title: LocalizedText;
    detail: LocalizedText;
    tone: "verified" | "empty" | "mismatch" | "flagged" | "approved";
  };
}

export interface ScenarioNode {
  id: string;
  checkpoint: 1 | 2 | 3 | 4;
  speaker: LocalizedText;
  quote: LocalizedText;
  guestEmotion?: LocalizedText;
  choices: ScenarioChoice[];
}

export interface ScenarioGraph {
  startNodeId: string;
  nodes: Record<string, ScenarioNode>;
  variants?: Record<
    string,
    {
      label: LocalizedText;
      description: LocalizedText;
      overrideStartNodeId?: string;
      overrideNodes?: Record<string, ScenarioNode>;
      noMatchBooking?: boolean;
    }
  >;
}

export interface RubricCriterionRule {
  key: string;
  label: LocalizedText;
  maxPoints: number;
  ruleCode: string;
  recommendedResponse: LocalizedText;
  evaluatorType:
    | "empathy"
    | "verification_dates"
    | "payment_authority"
    | "resolution_escalation"
    | "closing_followup"
    | "privacy_protection"
    | "relocation_auth"
    | "security_followup";
}

export interface ScenarioRubric {
  version: string;
  totalPoints: number;
  criteria: RubricCriterionRule[];
  formativeDisclaimer: LocalizedText;
}

export interface BookingFixture {
  referenceCode: string;
  guestName: string;
  checkInLabel: string;
  checkOutLabel: string;
  nights: number;
  channel: string;
  paymentStatus: string;
  availableRoom: string | null;
  roomRateNote: string;
  isMatchable: boolean;
}

export interface GuestPersona {
  name: string;
  role: LocalizedText;
  background: LocalizedText;
  objective: LocalizedText;
  tone: LocalizedText;
  initialEmotion: LocalizedText;
}

export interface PolicySectionSeed {
  ruleCode: string;
  titleEn: string;
  titleVi: string;
  bodyEn: string;
  bodyVi: string;
  requiredCheck: string;
  severity: "critical" | "standard" | "guidance";
}

export interface ScenarioDefinition {
  slug: string;
  episodeLabel: string;
  industry: string;
  difficulty: "intro" | "standard" | "advanced";
  guestName: string;
  locationLabel: string;
  sceneImage: string;
  simulatedTime: string;
  durationMin: number;
  isFlagship: boolean;
  isPlayable: boolean;
  policyCode: string;
  policyTitleEn: string;
  policyTitleVi: string;
  policyCategory: string;
  policySections: PolicySectionSeed[];
  title: LocalizedText;
  titleLine1: LocalizedText;
  titleAccent: LocalizedText;
  description: LocalizedText;
  stakes: LocalizedText;
  learningObjectives: LocalizedText[];
  hiddenFacts: LocalizedText[];
  guestPersona: GuestPersona;
  bookingFixtures: BookingFixture[];
  rubric: ScenarioRubric;
  graph: ScenarioGraph;
}

export interface EvaluatedCategory {
  categoryKey: string;
  labelEn: string;
  labelVi: string;
  earnedPoints: number;
  maxPoints: number;
  status: "met" | "partial" | "missed" | "flagged";
  ruleCode: string;
  evidenceEventSeq: number | null;
  evidenceQuote: string | null;
  explanationEn: string;
  explanationVi: string;
  recommendedResponseEn: string;
  recommendedResponseVi: string;
  orderIndex: number;
}

export interface EvaluationResult {
  totalScore: number;
  maxScore: number;
  reviewRequired: boolean;
  reviewFlagReason: string | null;
  summaryEn: string;
  summaryVi: string;
  categories: EvaluatedCategory[];
}

export interface GraphValidationIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
  nodeId?: string;
}
