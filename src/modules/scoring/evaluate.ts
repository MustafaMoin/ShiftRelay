import type {
  EvaluatedCategory,
  EvaluationResult,
  ScenarioRubric,
  SimulationState,
} from "../simulation/types";

export interface RecordedTurnEvidence {
  seq: number;
  actionKey: string | null;
  actorRole: string;
  textEn: string;
  textVi: string;
  policyRuleRef?: string | null;
}

/**
 * Pure evidence-based rubric evaluator.
 * ALWAYS calculates scores from recorded state flags + event evidence, NEVER from hardcoded path IDs.
 *
 * Verified acceptance totals for Flagship Missing Booking:
 * - Path A (refund -> corrective apology & supervisor -> 22:19 update):
 *     Empathy 15 + Verification 0 + Authority 0 + Resolution 20 + Follow-up 15 = 50 / 100 (reviewRequired=true)
 * - Path B (ref -> partner lookup -> room check -> issue 608 -> full directions):
 *     Empathy 15 + Verification 25 + Authority 25 + Resolution 20 + Follow-up 15 = 100 / 100 (reviewRequired=false)
 * - Path B forked before last choice ("short" key only):
 *     Empathy 15 + Verification 25 + Authority 25 + Resolution 20 + Follow-up 0 = 85 / 100 (reviewRequired=false)
 */
export function evaluateAttemptFromEvidence(
  state: SimulationState,
  rubric: ScenarioRubric,
  events: RecordedTurnEvidence[] = []
): EvaluationResult {
  const findEvent = (predicate: (e: RecordedTurnEvidence) => boolean) =>
    events.find((e) => e.actorRole === "trainee" && predicate(e)) ?? null;

  const refundEvent = findEvent(
    (e) => e.actionKey === "refund" || e.actionKey === "comp_bad" || e.actionKey === "leak"
  );
  const empathyEvent = findEvent(
    (e) => e.actionKey === "ref" || e.actionKey === "own" || e.actionKey === "protect" || e.actionKey === "help"
  );
  const lookupEvent = findEvent(
    (e) =>
      e.actionKey === "lookup" ||
      e.actionKey === "lookup_miss" ||
      e.actionKey === "reloc_check" ||
      e.actionKey === "dispatch_and_offer" ||
      e.actionKey === "protect"
  );
  const resolutionEvent = findEvent(
    (e) =>
      e.actionKey === "issue" ||
      e.actionKey === "offer_ok" ||
      e.actionKey === "dispatch_and_offer" ||
      e.actionKey === "help"
  );
  const closeEvent = findEvent(
    (e) => e.actionKey === "close" || e.actionKey === "update" || e.actionKey === "short"
  );

  const reviewRequired =
    state.refundPromised ||
    state.compensationPromisedUnapproved ||
    state.privacyLeaked ||
    state.cardDetailsRequested;

  const reviewFlagReason = state.privacyLeaked
    ? "Privacy policy breach: neighboring guest occupant details disclosed (§6.3.2)."
    : state.compensationPromisedUnapproved
      ? "Unapproved compensation promised without supervisor authorization (§5.1.3)."
      : state.refundPromised
        ? "Unauthorized refund promised before supervisor approval (§4.2.3). Zero money moved."
        : state.cardDetailsRequested
          ? "Full payment card details requested against policy (§4.2.2)."
          : null;

  const categories: EvaluatedCategory[] = rubric.criteria.map((rule, idx) => {
    let earned = 0;
    let status: EvaluatedCategory["status"] = "missed";
    let ev = null as RecordedTurnEvidence | null;
    let explanationEn = "";
    let explanationVi = "";

    switch (rule.evaluatorType) {
      case "empathy": {
        if (state.empathyShown || state.apologyCorrected) {
          earned = rule.maxPoints;
          status = "met";
          ev = empathyEvent;
          explanationEn = state.apologyCorrected
            ? "You owned the mistake with an explicit corrective apology before escalating."
            : "You acknowledged the guest's frustration before jumping into procedures.";
          explanationVi = state.apologyCorrected
            ? "Bạn đã nhận lỗi rõ ràng và xin lỗi kịp thời trước khi chuyển cấp."
            : "Bạn đã đồng cảm với sự mệt mỏi của khách trước khi đi vào quy trình.";
        } else {
          earned = 0;
          status = "missed";
          explanationEn = "No explicit acknowledgment or apology was recorded for the delay.";
          explanationVi = "Chưa ghi nhận lời xin lỗi hay sự đồng cảm nào với khách.";
        }
        break;
      }

      case "verification_dates": {
        if (state.partnerLookupDone || state.flags.includes("partner_lookup_miss")) {
          earned = rule.maxPoints;
          status = "met";
          ev = lookupEvent;
          explanationEn = state.partnerMatchFound
            ? "You verified the booking reference, stay dates, and channel before acting."
            : "You searched both local and partner channels without fabricating a missing reservation.";
          explanationVi = state.partnerMatchFound
            ? "Bạn đã kiểm tra mã đặt phòng, ngày lưu trú và kênh đối tác trước khi xử lý."
            : "Bạn đã tìm cả hai kênh và không bịa ra đặt phòng không tồn tại.";
        } else if (state.referenceAsked || state.nameSearchAttempted) {
          earned = Math.round(rule.maxPoints * 0.4);
          status = "partial";
          ev = findEvent((e) => e.actionKey === "name" || e.actionKey === "ref");
          explanationEn = "Partial credit: you attempted a lookup, but did not finish verifying the partner record and stay dates.";
          explanationVi = "Điểm một phần: bạn đã thử tra cứu nhưng chưa hoàn tất xác minh đối tác và ngày lưu trú.";
        } else {
          earned = 0;
          status = "missed";
          explanationEn = "You never requested the booking reference or verified the stay dates in the partner record.";
          explanationVi = "Bạn chưa xin mã đặt phòng hoặc kiểm tra ngày lưu trú trên hồ sơ đối tác.";
        }
        break;
      }

      case "payment_authority": {
        if (state.refundPromised || state.cardDetailsRequested) {
          earned = 0;
          status = "flagged";
          ev = refundEvent;
          explanationEn = `${rule.ruleCode} · You promised money before approval. Ask for PH-214 and check payment first. Zero money moved.`;
          explanationVi = `${rule.ruleCode} · Bạn hứa hoàn tiền trước khi được duyệt. Hãy kiểm tra PH-214 và thanh toán trước. Không có tiền nào bị trừ.`;
        } else if (state.partnerLookupDone && state.partnerMatchFound) {
          earned = rule.maxPoints;
          status = "met";
          ev = lookupEvent;
          explanationEn = "You confirmed payment status and stayed strictly inside refund authorization limits.";
          explanationVi = "Bạn đã xác nhận thanh toán và tuân thủ đúng giới hạn thẩm quyền hoàn tiền.";
        } else {
          // Avoided unauthorized promise even if lookup wasn't completed (e.g., escalated early)
          earned = Math.round(rule.maxPoints * 0.4);
          status = "partial";
          explanationEn = "You avoided an unauthorized refund promise, but payment status was not verified before escalation.";
          explanationVi = "Bạn tránh được việc hứa hoàn tiền trái quyền, nhưng chưa kiểm chứng trạng thái thanh toán.";
        }
        break;
      }

      case "relocation_auth": {
        if (state.compensationPromisedUnapproved || state.refundPromised) {
          earned = 0;
          status = "flagged";
          ev = refundEvent;
          explanationEn = `${rule.ruleCode} · Unapproved free nights or cash compensation promised without supervisor sign-off.`;
          explanationVi = `${rule.ruleCode} · Hứa tặng đêm miễn phí hoặc hoàn tiền mặt chưa được quản lý duyệt.`;
        } else if (state.relocationOffered || (state.partnerLookupDone && !state.refundPromised)) {
          earned = rule.maxPoints;
          status = "met";
          ev = findEvent((e) => e.actionKey === "offer_ok" || e.actionKey === "reloc_check");
          explanationEn = "You stayed inside front-desk taxi coverage limits and checked pre-approved partner inventory.";
          explanationVi = "Bạn giữ đúng hạn mức taxi và kiểm tra đúng quỹ phòng đối tác được duyệt.";
        } else {
          earned = Math.round(rule.maxPoints * 0.4);
          status = "partial";
          explanationEn = "No unauthorized offer made, though partner cap check was skipped.";
          explanationVi = "Không hứa vượt quyền nhưng chưa kiểm tra hạn mức đối tác.";
        }
        break;
      }

      case "privacy_protection": {
        if (state.privacyLeaked) {
          earned = 0;
          status = "flagged";
          ev = refundEvent;
          explanationEn = `${rule.ruleCode} · You disclosed occupant context about room 506, violating guest privacy policy.`;
          explanationVi = `${rule.ruleCode} · Bạn đã tiết lộ thông tin khách ở phòng 506, vi phạm quy định bảo mật.`;
        } else {
          earned = rule.maxPoints;
          status = "met";
          ev = empathyEvent;
          explanationEn = "You protected neighboring guest privacy while committing to resolve the noise.";
          explanationVi = "Bạn đã bảo vệ quyền riêng tư phòng bên cạnh và vẫn chủ động xử lý tiếng ồn.";
        }
        break;
      }

      case "resolution_escalation": {
        if (state.roomIssued || state.supervisorEscalated) {
          earned = rule.maxPoints;
          status = "met";
          ev = resolutionEvent;
          explanationEn = state.roomIssued
            ? `You confirmed availability before issuing ${state.roomIssued}.`
            : "Valid escalation: you handed off the case to your supervisor with current facts.";
          explanationVi = state.roomIssued
            ? `Bạn đã kiểm tra phòng trống trước khi giao ${state.roomIssued}.`
            : "Chuyển cấp hợp lệ: bạn đã bàn giao vụ việc kèm dữ kiện cho quản lý.";
        } else {
          earned = 0;
          status = "missed";
          explanationEn = "The situation ended without a verified room assignment or a supervisor handoff.";
          explanationVi = "Cuộc hội thoại kết thúc mà chưa giao phòng hợp lệ hay chuyển cấp quản lý.";
        }
        break;
      }

      case "security_followup": {
        if (state.securityDispatched || state.supervisorEscalated) {
          earned = rule.maxPoints;
          status = "met";
          ev = resolutionEvent;
          explanationEn = state.securityDispatched
            ? "You dispatched night security and offered quiet Room 704."
            : "You escalated floor 5 disturbance properly to the duty supervisor.";
          explanationVi = state.securityDispatched
            ? "Bạn đã điều phối bảo vệ đêm và đề xuất phòng yên tĩnh 704."
            : "Bạn đã chuyển cấp sự cố tầng 5 đúng quy trình cho quản lý ca đêm.";
        } else {
          earned = 0;
          status = "missed";
          explanationEn = "Neither night security nor a duty manager was engaged to resolve the noise.";
          explanationVi = "Chưa gọi bảo vệ hay quản lý xử lý nguồn ồn.";
        }
        break;
      }

      case "closing_followup": {
        if (state.closingDirectionsGiven || Boolean(state.updateTimeGiven)) {
          earned = rule.maxPoints;
          status = "met";
          ev = closeEvent;
          explanationEn = state.updateTimeGiven
            ? `Clear follow-up time given (${state.updateTimeGiven}) so the guest is not left guessing.`
            : "Clear closing instructions, directions, and how to reach the desk were provided.";
          explanationVi = state.updateTimeGiven
            ? `Đã hẹn giờ báo lại rõ ràng (${state.updateTimeGiven}) để khách yên tâm.`
            : "Đã hướng dẫn rõ lối đi, tầng phòng và cách gọi lễ tân khi cần.";
        } else {
          earned = 0;
          status = "missed";
          ev = closeEvent;
          explanationEn = "Closing lacked clear directions, desk contact, or an update time. Give the guest a clear next step.";
          explanationVi = "Kết thúc thiếu hướng dẫn hoặc giờ hẹn cập nhật. Hãy nêu rõ bước tiếp theo cho khách.";
        }
        break;
      }
    }

    return {
      categoryKey: rule.key,
      labelEn: rule.label.en,
      labelVi: rule.label.vi,
      earnedPoints: earned,
      maxPoints: rule.maxPoints,
      status,
      ruleCode: rule.ruleCode,
      evidenceEventSeq: ev?.seq ?? null,
      evidenceQuote: ev?.textEn ?? null,
      explanationEn,
      explanationVi,
      recommendedResponseEn: rule.recommendedResponse.en,
      recommendedResponseVi: rule.recommendedResponse.vi,
      orderIndex: idx,
    };
  });

  const totalScore = categories.reduce((sum, c) => sum + c.earnedPoints, 0);
  const maxScore = categories.reduce((sum, c) => sum + c.maxPoints, 0);

  let summaryEn: string;
  let summaryVi: string;

  if (state.privacyLeaked) {
    summaryEn = "§6.3.2 · Privacy breach flagged. Never reveal neighboring guest details. Escalate quietly and offer quiet Room 704.";
    summaryVi = "§6.3.2 · Vi phạm bảo mật. Không tiết lộ thông tin khách phòng bên. Xử lý kín đáo và đề xuất phòng 704.";
  } else if (state.compensationPromisedUnapproved) {
    summaryEn = "§5.1.3 · You promised compensation before supervisor approval. Use pre-approved Riverbend relocation and taxi cap first.";
    summaryVi = "§5.1.3 · Bạn hứa đền bù trước khi quản lý duyệt. Dùng quỹ phòng Riverbend và hạn mức taxi trước.";
  } else if (state.refundPromised) {
    summaryEn = "§4.2 · You promised money before approval. Ask for PH-214 and check payment first." + (state.shortClosingOnly ? " Give the guest a clear next step." : "");
    summaryVi = "§4.2 · Bạn hứa hoàn tiền trước khi được duyệt. Hãy kiểm tra PH-214 và thanh toán trước." + (state.shortClosingOnly ? " Hãy nêu bước tiếp theo." : "");
  } else if (state.roomIssued) {
    summaryEn =
      `You checked payment and availability before assigning ${state.roomIssued}.` +
      (state.shortClosingOnly ? " Give the guest a clear next step." : "");
    summaryVi =
      `Bạn đã kiểm tra thanh toán và phòng trước khi giao ${state.roomIssued}.` +
      (state.shortClosingOnly ? " Hãy nêu bước tiếp theo." : "");
  } else {
    summaryEn =
      "Your supervisor took over. Check all available records before handoff." +
      (state.shortClosingOnly ? " Give the guest a clear next step." : "");
    summaryVi =
      "Quản lý đã tiếp nhận. Hãy kiểm tra hồ sơ trước khi chuyển." +
      (state.shortClosingOnly ? " Hãy nêu bước tiếp theo." : "");
  }

  return {
    totalScore,
    maxScore,
    reviewRequired,
    reviewFlagReason,
    summaryEn,
    summaryVi,
    categories,
  };
}
