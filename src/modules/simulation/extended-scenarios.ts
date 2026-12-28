import type { ScenarioDefinition, ScenarioRubric } from "./types";

const BASE_DISCLAIMER = {
  en: "Formative training simulation only. Fictional Palm House data; never used for automated employment decisions.",
  vi: "Chỉ phục vụ mô phỏng đào tạo thực hành với dữ liệu giả lập Palm House; không dùng cho đánh giá nhân sự tự động.",
};

function makeRubric(
  version: string,
  rulePrefix: string,
  labels: {
    emp: [string, string];
    ver: [string, string];
    auth: [string, string];
    res: [string, string];
    cls: [string, string];
  },
  authType: "payment_authority" | "relocation_auth" | "privacy_protection" = "payment_authority",
  resType: "resolution_escalation" | "security_followup" = "resolution_escalation"
): ScenarioRubric {
  return {
    version,
    totalPoints: 100,
    formativeDisclaimer: BASE_DISCLAIMER,
    criteria: [
      {
        key: "empathy",
        label: { en: labels.emp[0], vi: labels.emp[1] },
        maxPoints: 15,
        ruleCode: `${rulePrefix}.1`,
        recommendedResponse: { en: "Acknowledge the guest calmly before quoting rules.", vi: "Đồng cảm bình tĩnh với khách trước khi nêu quy định." },
        evaluatorType: "empathy",
      },
      {
        key: "verification",
        label: { en: labels.ver[0], vi: labels.ver[1] },
        maxPoints: 25,
        ruleCode: `${rulePrefix}.2`,
        recommendedResponse: { en: "Verify the booking record, status, or department update first.", vi: "Kiểm tra hồ sơ đặt phòng, trạng thái hoặc phản hồi bộ phận liên quan trước." },
        evaluatorType: "verification_dates",
      },
      {
        key: "authority",
        label: { en: labels.auth[0], vi: labels.auth[1] },
        maxPoints: 25,
        ruleCode: `${rulePrefix}.3`,
        recommendedResponse: { en: "Stay strictly inside front-desk authority limits.", vi: "Tuân thủ nghiêm giới hạn thẩm quyền của lễ tân." },
        evaluatorType: authType,
      },
      {
        key: "resolution",
        label: { en: labels.res[0], vi: labels.res[1] },
        maxPoints: 20,
        ruleCode: `${rulePrefix}.3`,
        recommendedResponse: { en: "Offer an approved operational solution or escalate cleanly.", vi: "Đưa ra giải pháp được duyệt hoặc chuyển cấp rõ ràng." },
        evaluatorType: resType,
      },
      {
        key: "followup",
        label: { en: labels.cls[0], vi: labels.cls[1] },
        maxPoints: 15,
        ruleCode: `${rulePrefix}.4`,
        recommendedResponse: { en: "Commit to an exact time or clear next step before ending.", vi: "Chốt mốc giờ hẹn cụ thể hoặc hướng dẫn rõ ràng trước khi kết thúc." },
        evaluatorType: "closing_followup",
      },
    ],
  };
}

export const EXTENDED_PLAYABLE_SCENARIOS: ScenarioDefinition[] = [
  // EP 04 — DELAYED CHECK-IN
  {
    slug: "delayed-check-in",
    episodeLabel: "04",
    industry: "hospitality",
    difficulty: "intro",
    guestName: "Hannah & Leo Park",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-delayed-checkin.jpg",
    simulatedTime: "16:20",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§7.1",
    policyTitleEn: "Late room turnover & waiting protocol",
    policyTitleVi: "Trễ bàn giao phòng & đón khách chờ",
    policyCategory: "Housekeeping Sync",
    policySections: [
      { ruleCode: "§7.1.1", titleEn: "Own the delay calmly", titleVi: "Xin lỗi và chủ động đón tiếp", bodyEn: "Apologize without blaming housekeeping.", bodyVi: "Xin lỗi chân thành, không đổ lỗi cho buồng phòng.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§7.1.2", titleEn: "Confirm live turnover ETA", titleVi: "Kiểm tra tiến độ dọn phòng", bodyEn: "Verify PH-512 and live housekeeping status before quoting a time.", bodyVi: "Kiểm tra PH-512 và trạng thái dọn phòng thực tế trước khi hẹn giờ.", requiredCheck: "housekeeping_check", severity: "critical" },
      { ruleCode: "§7.1.3", titleEn: "Approved waiting amenity only", titleVi: "Chỉ đề xuất quyền lợi đã duyệt", bodyEn: "Offer luggage hold & welcome tea; do not waive a full night without supervisor approval.", bodyVi: "Giữ hành lý và mời trà chào mừng; không tự ý miễn phí đêm phòng.", requiredCheck: "amenity_auth", severity: "critical" },
      { ruleCode: "§7.1.4", titleEn: "Exact callback time", titleVi: "Hẹn giờ báo phòng cụ thể", bodyEn: "Share an exact update time (17:05) and SMS/lounge delivery.", bodyVi: "Hẹn giờ cập nhật cụ thể (17:05) và nhắn khi phòng xong.", requiredCheck: "eta", severity: "standard" },
    ],
    title: { en: "Delayed check-in.", vi: "Nhận phòng trễ." },
    titleLine1: { en: "Delayed", vi: "Nhận phòng" },
    titleAccent: { en: "check-in.", vi: "trễ." },
    description: { en: "Suite 402 turnover is running 45 minutes late during peak check-in. Check housekeeping status and keep Hannah & Leo informed without unapproved comps.", vi: "Phòng 402 dọn trễ 45 phút giữa giờ cao điểm. Kiểm tra tiến độ thực tế và chăm sóc khách đúng hạn mức." },
    stakes: { en: "Guests just traveled 3 hours. Quoting fake readiness or waiving a night violates §7.1.", vi: "Khách vừa di chuyển 3 tiếng. Hứa sai giờ hoặc miễn phí đêm phòng vi phạm §7.1." },
    learningObjectives: [
      { en: "Verify live housekeeping turnover instead of guessing.", vi: "Kiểm tra tiến độ buồng phòng thực tế thay vì đoán giờ." },
      { en: "Offer approved luggage hold and lounge tea.", vi: "Mời gửi hành lý và dùng trà chào mừng đúng quy định." },
    ],
    hiddenFacts: [{ en: "Room 402 passes inspection at 17:05; welcome tea voucher is pre-approved.", vi: "Phòng 402 xong lúc 17:05; trà chào mừng đã được duyệt sẵn." }],
    guestPersona: {
      name: "Hannah & Leo Park",
      role: { en: "Weekend travelers", vi: "Cặp đôi du lịch cuối tuần" },
      background: { en: "Arrived after a 3-hour delayed flight.", vi: "Vừa hạ cánh sau chuyến bay trễ 3 giờ." },
      objective: { en: "Drop bags safely and know honestly when the room opens.", vi: "Gửi hành lý an toàn và biết chính xác giờ nhận phòng." },
      tone: { en: "Tired, polite, appreciative of honesty.", vi: "Mệt nhưng lịch sự, trân trọng sự trung thực." },
      initialEmotion: { en: "Weary & hopeful", vi: "Mệt mỏi & mong đợi" },
    },
    bookingFixtures: [{ referenceCode: "PH-512", guestName: "Hannah Park", checkInLabel: "28 Dec", checkOutLabel: "30 Dec", nights: 2, channel: "Direct web", paymentStatus: "Paid", availableRoom: "402 (ready 17:05)", roomRateNote: "Tea voucher pre-approved.", isMatchable: true }],
    rubric: makeRubric("rubric-delayed-checkin-v1", "§7.1", { emp: ["Empathy", "Đồng cảm"], ver: ["Booking & HK check", "Kiểm tra PH-512 & HK"], auth: ["Comp authority", "Quyền hạn đền bù"], res: ["Approved holding plan", "Phương án chờ hợp lệ"], cls: ["17:05 callback", "Hẹn báo lúc 17:05"] }, "relocation_auth"),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Hannah Park", vi: "Hannah Park" },
          quote: { en: "Check-in started at 14:00 and it’s past four. Why isn’t our room ready yet?", vi: "Giờ nhận phòng từ 14:00 mà giờ đã hơn 4 giờ. Sao phòng vẫn chưa xong?" },
          choices: [
            { key: "ref", nextNodeId: "hk_check", actionType: "reply", ruleRef: "§7.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I’m truly sorry for the wait. Let me confirm PH-512 and check live housekeeping timing.", vi: "Rất xin lỗi anh chị phải chờ. Để tôi kiểm tra mã PH-512 và tiến độ buồng phòng ngay." } },
            { key: "comp_bad", nextNodeId: "comp_push", actionType: "promise_comp_unapproved", ruleRef: "§7.1.3", setsFlags: ["comp_unapproved", "refund_promised"], label: { en: "I’ll knock tonight’s entire room charge off your bill right now.", vi: "Em miễn luôn toàn bộ tiền phòng đêm nay cho anh chị ngay ạ." } },
          ],
        },
        comp_push: {
          id: "comp_push", checkpoint: 2,
          speaker: { en: "Hannah Park", vi: "Hannah Park" },
          quote: { en: "Could you print that free night confirmation for us?", vi: "Em in xác nhận miễn phí đêm nay cho chị luôn nhé?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§7.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry—I spoke without approval. Let me call my supervisor to review our options.", vi: "Xin lỗi chị—tôi đã nói khi chưa được duyệt. Để tôi mời quản lý xem xét ngay." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§7.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "We’ll fix it at checkout.", vi: "Lúc trả phòng tính sau ạ." } },
          ],
        },
        hk_check: {
          id: "hk_check", checkpoint: 2,
          speaker: { en: "Housekeeping board", vi: "Bảng buồng phòng" },
          quote: { en: "PH-512 verified. Suite 402 is in final inspection — ready by 17:05.", vi: "Đã xác minh PH-512. Phòng 402 đang kiểm tra cuối — sẵn sàng lúc 17:05." },
          choices: [
            { key: "lookup", nextNodeId: "offer", actionType: "lookup_partner", ruleRef: "§7.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Tag bags securely and confirm Suite 402 inspection ETA (17:05) + lounge tea.", vi: "Gắn thẻ giữ hành lý an toàn, báo giờ xong thực tế 17:05 và mời trà tại sảnh." } },
            { key: "comp_bad", nextNodeId: "comp_push", actionType: "promise_comp_unapproved", ruleRef: "§7.1.3", setsFlags: ["comp_unapproved", "refund_promised"], label: { en: "Housekeeping is slow again—let me waive your whole first night.", vi: "Buồng phòng làm chậm quá—em miễn luôn đêm đầu cho anh chị." } },
          ],
        },
        offer: {
          id: "offer", checkpoint: 3,
          speaker: { en: "Hannah Park", vi: "Hannah Park" },
          quote: { en: "Tea and luggage storage helps a lot. How will we know it’s ready?", vi: "Gửi đồ và uống trà là ổn rồi. Khi nào xong thì báo tụi chị thế nào?" },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§7.1.4", setsFlags: ["room_issued"], label: { en: "Confirm luggage claim tag #18 and hold Suite 402 for priority key handover.", vi: "Xác nhận thẻ hành lý #18 và ưu tiên giữ chìa phòng 402 ngay khi xong." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Hannah Park", vi: "Hannah Park" },
          quote: { en: "Thanks for being upfront.", vi: "Cảm ơn em đã nói rõ ràng." },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§7.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "delay_handled", outcomeLabel: { en: "Expectation & tea confirmed", vi: "Đã giữ hành lý & hẹn 17:05" }, label: { en: "Please relax in the lobby lounge. I’ll personally bring your key and notify you by 17:05.", vi: "Mời anh chị nghỉ ở sảnh trà. Tôi sẽ mang chìa và báo ngay trước 17:05." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§7.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "delay_brief", outcomeLabel: { en: "Brief close · Missing ETA", vi: "Thiếu giờ hẹn cụ thể" }, label: { en: "We’ll let you know later.", vi: "Có gì lát em báo." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Lounge tea and luggage hold are approved. Commit to an exact 17:05 update.", vi: "Duyệt trà sảnh và giữ hành lý. Hãy hẹn khách đúng mốc 17:05." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§7.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Referred with 17:05 ETA", vi: "Chuyển cấp · Hẹn 17:05" }, label: { en: "My supervisor is overseeing Suite 402 and will update you by 17:05.", vi: "Quản lý đang theo sát phòng 402 và sẽ báo lại anh chị trước 17:05." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§7.1.4", setsFlags: ["closing_short"], outcomeCode: "referred_no_time", outcomeLabel: { en: "Missing ETA", vi: "Thiếu giờ hẹn" }, label: { en: "Please have a seat.", vi: "Xin ngồi chờ." } },
          ],
        },
      },
    },
  },

  // EP 05 — INCORRECT BILLING
  {
    slug: "incorrect-billing",
    episodeLabel: "05",
    industry: "hospitality",
    difficulty: "advanced",
    guestName: "Kenji Sato",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-billing.jpg",
    simulatedTime: "07:45",
    durationMin: 4,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§8.2",
    policyTitleEn: "Express checkout folio & minibar dispute",
    policyTitleVi: "Kiểm tra hóa đơn trả phòng & tranh chấp minibar",
    policyCategory: "Finance & Audit",
    policySections: [
      { ruleCode: "§8.2.1", titleEn: "Acknowledge tight schedule", titleVi: "Thông cảm khách vội ra sân bay", bodyEn: "Validate the time pressure calmly during checkout.", bodyVi: "Hiểu áp lực thời gian khi khách chuẩn bị ra sân bay.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§8.2.2", titleEn: "Audit folio line item first", titleVi: "Đối chiếu chứng từ minibar trước", bodyEn: "Check PH-604 minibar log before editing or removing any charge.", bodyVi: "Kiểm tra phiếu minibar PH-604 trước khi chỉnh sửa hóa đơn.", requiredCheck: "folio_audit", severity: "critical" },
      { ruleCode: "§8.2.3", titleEn: "Refund / adjustment sign-off", titleVi: "Thẩm quyền hoàn tiền chênh lệch", bodyEn: "Never promise an instant card reversal without supervisor audit approval.", bodyVi: "Không tự ý hứa hoàn tiền thẻ ngay khi chưa có kiểm toán/quản lý duyệt.", requiredCheck: "adjustment_auth", severity: "critical" },
      { ruleCode: "§8.2.4", titleEn: "Updated invoice email SLA", titleVi: "Cam kết gửi lại hóa đơn đúng hạn", bodyEn: "Email corrected folio within 2 hours (09:45) and provide receipt confirmation.", bodyVi: "Hẹn gửi hóa đơn cập nhật qua email trước 09:45.", requiredCheck: "invoice_sla", severity: "standard" },
    ],
    title: { en: "Incorrect billing.", vi: "Sai lệch hóa đơn." },
    titleLine1: { en: "Incorrect", vi: "Sai lệch" },
    titleAccent: { en: "billing.", vi: "hóa đơn." },
    description: { en: "Kenji spots a 480,000 VND minibar charge he never used while rushing to catch his airport taxi. Verify the audit log without unapproved card reversals.", vi: "Anh Kenji phát hiện phí minibar 480.000đ không sử dụng khi đang gấp ra sân bay. Kiểm tra phiếu trước khi hoàn." },
    stakes: { en: "Airport taxi leaves in 10 minutes. Posting a fake instant refund creates an audit mismatch.", vi: "Taxi rời đi sau 10 phút. Hứa hoàn tiền thẻ ngay tạo sai lệch kiểm toán." },
    learningObjectives: [
      { en: "Inspect the room minibar posting timestamp before promising changes.", vi: "Đối chiếu giờ ghi nhận minibar trước khi hứa điều chỉnh." },
      { en: "Escalate adjustments cleanly and email final PDF folio by 09:45.", vi: "Chuyển cấp duyệt điều chỉnh và hẹn gửi lại hóa đơn lúc 09:45." },
    ],
    hiddenFacts: [{ en: "480,000 VND charge was accidentally posted to Room 604 instead of 602.", vi: "Khoản 480.000đ bị nhập nhầm từ phòng 602 sang phòng 604." }],
    guestPersona: { name: "Kenji Sato", role: { en: "Finance director", vi: "Giám đốc tài chính" }, background: { en: "Needs an accurate VAT folio for expense reimbursement.", vi: "Cần hóa đơn đúng để quyết toán công tác phí." }, objective: { en: "Confirm error documented and receive updated invoice quickly.", vi: "Có xác nhận điều chỉnh và nhận hóa đơn mới sớm." }, tone: { en: "Crisp, observant, pressed for time.", vi: "Rõ ràng, tinh ý, đang vội." }, initialEmotion: { en: "Impatient & skeptical", vi: "Nóng ruột & nghi ngại" } },
    bookingFixtures: [{ referenceCode: "PH-604", guestName: "Kenji Sato", checkInLabel: "25 Dec", checkOutLabel: "28 Dec", nights: 3, channel: "Direct corporate", paymentStatus: "Authorized · Dispute 480k VND", availableRoom: null, roomRateNote: "Minibar posting slip mismatch (posted Rm 604 vs signed Rm 602).", isMatchable: true }],
    rubric: makeRubric("rubric-billing-v1", "§8.2", { emp: ["Empathy & speed", "Đồng cảm & gọn gàng"], ver: ["Folio audit check", "Đối chiếu phiếu PH-604"], auth: ["Adjustment authority", "Quyền hạn điều chỉnh"], res: ["Dispute resolution", "Xử lý tranh chấp"], cls: ["09:45 folio email", "Hẹn gửi HĐ 09:45"] }),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Kenji Sato", vi: "Kenji Sato" },
          quote: { en: "There’s a 480,000 VND minibar charge on my folio. I never opened it—and my car is outside.", vi: "Hóa đơn tính 480.000đ tiền minibar nhưng tôi không hề dùng—xe đang chờ ngoài cửa rồi." },
          choices: [
            { key: "ref", nextNodeId: "audit", actionType: "reply", ruleRef: "§8.2.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I’m sorry for the stress before your flight. Let me audit the PH-604 posting slip right now.", vi: "Xin lỗi anh vì sự cố sát giờ bay. Để tôi đối chiếu phiếu minibar phòng PH-604 ngay." } },
            { key: "refund", nextNodeId: "refund_push", actionType: "promise_refund", ruleRef: "§8.2.3", setsFlags: ["refund_promised"], label: { en: "I’ll refund the card charge immediately without checking the slip.", vi: "Tôi hoàn tiền thẳng vào thẻ ngay mà không cần kiểm phiếu ạ." } },
          ],
        },
        refund_push: {
          id: "refund_push", checkpoint: 2,
          speaker: { en: "Kenji Sato", vi: "Kenji Sato" },
          quote: { en: "When exactly will the reversal show on my corporate statement?", vi: "Chính xác khi nào tiền hoàn sẽ hiện trên sao kê thẻ công ty tôi?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§8.2.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry, reversals need duty manager audit sign-off. Let me escalate so it’s accurate.", vi: "Xin lỗi anh, hoàn tiền cần quản lý kiểm toán duyệt. Để tôi chuyển cấp ngay để đảm bảo chính xác." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§8.2.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Audit flag", vi: "Cờ kiểm toán" }, label: { en: "It will show up soon.", vi: "Chắc sớm về thôi ạ." } },
          ],
        },
        audit: {
          id: "audit", checkpoint: 2,
          speaker: { en: "Night audit log", vi: "Nhật ký kiểm toán đêm" },
          quote: { en: "Slip #MB-91 shows room 602 signature miskeyed to folio PH-604.", vi: "Phiếu #MB-91 cho thấy chữ ký phòng 602 bị nhập nhầm sang PH-604." },
          choices: [
            { key: "lookup", nextNodeId: "issue_step", actionType: "lookup_partner", ruleRef: "§8.2.2", setsFlags: ["partner_lookup"], label: { en: "Attach miskey evidence #MB-91 and request manager sign-off to correct the folio.", vi: "Đính kèm bằng chứng #MB-91 và trình quản lý duyệt chỉnh lại hóa đơn." } },
          ],
        },
        issue_step: {
          id: "issue_step", checkpoint: 3,
          speaker: { en: "Duty manager", vi: "Quản lý ca" },
          quote: { en: "Verified. Correction approved — you may issue the dispute receipt now.", vi: "Đã kiểm chứng. Duyệt điều chỉnh — lễ tân có thể xuất biên nhận xác nhận." },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§8.2.3", setsFlags: ["room_issued"], label: { en: "Hand Kenji the signed adjustment receipt (480k VND removed from final bill).", vi: "Trao anh Kenji phiếu xác nhận điều chỉnh đã ký (trừ 480.000đ khỏi hóa đơn cuối)." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Kenji Sato", vi: "Kenji Sato" },
          quote: { en: "Thank you. When will I get the clean VAT PDF?", vi: "Cảm ơn. Khi nào tôi nhận được file PDF hóa đơn đúng?" },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§8.2.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "billing_resolved", outcomeLabel: { en: "Adjustment signed & SLA set", vi: "Đã ký điều chỉnh · Hẹn 09:45" }, label: { en: "We’ll email the corrected VAT folio by 09:45 today with case code #MB-91. Safe flight!", vi: "Chúng tôi sẽ gửi hóa đơn VAT đã sửa trước 09:45 hôm nay kèm mã #MB-91. Chúc anh bay an toàn!" } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§8.2.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "billing_brief", outcomeLabel: { en: "Adjusted · Missing SLA", vi: "Thiếu giờ gửi email" }, label: { en: "We’ll email it.", vi: "Sẽ gửi email ạ." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "I’m verifying slip #MB-91 now. Give Kenji a firm 09:45 email update time.", vi: "Tôi đang duyệt phiếu #MB-91. Hẹn anh Kenji gửi email trước 09:45." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§8.2.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Escalated · 09:45 SLA", vi: "Chuyển cấp · Hẹn 09:45" }, label: { en: "Our manager is auditing #MB-91 and will email your updated folio by 09:45.", vi: "Quản lý đang duyệt #MB-91 và sẽ gửi hóa đơn cập nhật trước 09:45." } },
          ],
        },
      },
    },
  },

  // EP 06 — LOST LUGGAGE
  {
    slug: "lost-luggage",
    episodeLabel: "06",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Priya Nair",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-luggage.jpg",
    simulatedTime: "20:42",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§9.1",
    policyTitleEn: "Missing tagged luggage & bell desk trace",
    policyTitleVi: "Thất lạc hành lý có thẻ & truy vết bell desk",
    policyCategory: "Bell Desk",
    policySections: [
      { ruleCode: "§9.1.1", titleEn: "Reassure calmly", titleVi: "Trấn an khách ngay", bodyEn: "Acknowledge worry over essential items and protect privacy of contents.", bodyVi: "Thông cảm lo lắng về đồ dùng cá nhân thiết yếu.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§9.1.2", titleEn: "Record claim tag & shuttle log", titleVi: "Ghi nhận mã thẻ & sổ xe đoàn", bodyEn: "Verify tag #BG-44 against the bell desk and group shuttle manifest.", bodyVi: "Kiểm tra thẻ #BG-44 trên sổ bell desk và xe trung chuyển.", requiredCheck: "tag_check", severity: "critical" },
      { ruleCode: "§9.1.3", titleEn: "No unapproved cash indemnity", titleVi: "Không hứa bồi thường tiền mặt tự ý", bodyEn: "Provide approved essentials kit; cash replacement claims require manager authorization.", bodyVi: "Cấp bộ đồ cá nhân cơ bản; bồi thường tiền mặt cần quản lý duyệt.", requiredCheck: "claim_auth", severity: "critical" },
      { ruleCode: "§9.1.4", titleEn: "30-minute trace callback", titleVi: "Hẹn báo lại trong 30 phút", bodyEn: "Update the guest in her room by 21:12.", bodyVi: "Hẹn báo kết quả truy vết tại phòng lúc 21:12.", requiredCheck: "trace_eta", severity: "standard" },
    ],
    title: { en: "Lost luggage.", vi: "Thất lạc hành lý." },
    titleLine1: { en: "Lost", vi: "Thất lạc" },
    titleAccent: { en: "luggage.", vi: "hành lý." },
    description: { en: "Priya's tagged carry-on (#BG-44) didn't reach her room after a group shuttle drop-off. Trace the bell desk manifest without promising unauthorized cash payouts.", vi: "Vali có thẻ #BG-44 của chị Priya chưa lên phòng sau khi xe đoàn trả khách. Truy vết sổ bell desk đúng quy định." },
    stakes: { en: "Her medication and presentation laptop are inside. Guessing location or promising instant cash violates §9.1.", vi: "Thuốc cá nhân và laptop nằm trong vali. Đoán bừa hoặc hứa đền tiền ngay vi phạm §9.1." },
    learningObjectives: [
      { en: "Match claim tag #BG-44 against the shuttle manifest.", vi: "Đối chiếu mã thẻ #BG-44 với danh sách xe đoàn." },
      { en: "Offer approved essentials kit and commit to a 21:12 update.", vi: "Cấp bộ đồ dùng thiết yếu và hẹn báo lại lúc 21:12." },
    ],
    hiddenFacts: [{ en: "Shuttle van driver retained #BG-44 in locked rear bay; returning in 15 min.", vi: "Tài xế giữ #BG-44 ở cốp sau khóa; đang quay lại sau 15 phút." }],
    guestPersona: { name: "Priya Nair", role: { en: "Conference speaker", vi: "Diễn giả hội nghị" }, background: { en: "Arrived with tour shuttle 40 minutes ago.", vi: "Tới khách sạn bằng xe đoàn 40 phút trước." }, objective: { en: "Locate her tagged bag immediately and confirm written tracking.", vi: "Tìm ra vali nhanh chóng và có biên nhận theo dõi." }, tone: { en: "Anxious, articulate.", vi: "Lo lắng nhưng hợp tác." }, initialEmotion: { en: "Anxious", vi: "Lo lắng" } },
    bookingFixtures: [{ referenceCode: "BG-44", guestName: "Priya Nair", checkInLabel: "28 Dec", checkOutLabel: "31 Dec", nights: 3, channel: "Conference block", paymentStatus: "Paid · Rm 312", availableRoom: "Shuttle bay #2", roomRateNote: "Driver confirmed bag locked and safe.", isMatchable: true }],
    rubric: makeRubric("rubric-luggage-v1", "§9.1", { emp: ["Reassurance", "Trấn an"], ver: ["Claim tag trace", "Truy vết #BG-44"], auth: ["Indemnity authority", "Quyền hạn bồi thường"], res: ["Trace & delivery", "Truy vết & giao đồ"], cls: ["21:12 update", "Hẹn báo 21:12"] }),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Priya Nair", vi: "Priya Nair" },
          quote: { en: "I have my claim tag, #BG-44, but my carry-on never arrived in my room. My laptop is in there.", vi: "Tôi còn giữ thẻ #BG-44 nhưng vali chưa lên phòng. Laptop của tôi ở trong đó." },
          choices: [
            { key: "ref", nextNodeId: "trace", actionType: "reply", ruleRef: "§9.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I completely understand how stressful that is. Let me trace #BG-44 on the shuttle and bell logs now.", vi: "Tôi hiểu chị đang rất lo lắng. Để tôi kiểm tra mã #BG-44 trên sổ bell desk và xe đoàn ngay." } },
            { key: "refund", nextNodeId: "bad_push", actionType: "promise_refund", ruleRef: "§9.1.3", setsFlags: ["refund_promised"], label: { en: "Don’t worry, we’ll reimburse you $1,500 cash tonight if it’s lost.", vi: "Chị yên tâm, nếu mất tụi em đền ngay 1.500 USD tiền mặt tối nay." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Priya Nair", vi: "Priya Nair" },
          quote: { en: "Are you giving me that $1,500 commitment in writing?", vi: "Em ghi cam kết đền 1.500 USD bằng văn bản nhé?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§9.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry—claims require manager approval. Let me call my supervisor and trace #BG-44 first.", vi: "Xin lỗi chị—mọi khoản bồi thường cần quản lý duyệt. Để tôi gọi quản lý và truy vết #BG-44 trước." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§9.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "We’ll talk later.", vi: "Lát nói sau ạ." } },
          ],
        },
        trace: {
          id: "trace", checkpoint: 2,
          speaker: { en: "Bell desk log", vi: "Sổ bell desk" },
          quote: { en: "Tag #BG-44 logged on Shuttle Van #2. Driver called: bag locked inside rear compartment, 15 min away.", vi: "Thẻ #BG-44 nằm trên xe #2. Tài xế báo vali khóa an toàn trong cốp sau, 15 phút nữa tới." },
          choices: [
            { key: "lookup", nextNodeId: "deliver", actionType: "lookup_partner", ruleRef: "§9.1.2", setsFlags: ["partner_lookup"], label: { en: "Share confirmed van #2 status and prepare an essentials kit just in case.", vi: "Báo tin vali an toàn trên xe #2 và sẵn sàng bộ đồ cá nhân thiết yếu." } },
          ],
        },
        deliver: {
          id: "deliver", checkpoint: 3,
          speaker: { en: "Priya Nair", vi: "Priya Nair" },
          quote: { en: "Thank goodness it’s safe. Could you bring it straight up?", vi: "May quá vali vẫn an toàn. Khi tới mang thẳng lên phòng giúp tôi nhé?" },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§9.1.2", setsFlags: ["room_issued"], label: { en: "Log priority bell delivery for Room 312 matching claim tag #BG-44.", vi: "Ghi lịch giao gấp lên phòng 312 và đối chiếu đúng thẻ #BG-44." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Priya Nair", vi: "Priya Nair" },
          quote: { en: "Thanks—when should I expect your call?", vi: "Cảm ơn—mấy giờ thì em gọi báo lại?" },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§9.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "luggage_traced", outcomeLabel: { en: "Bag traced · 21:12 ETA", vi: "Đã tìm thấy · Hẹn 21:12" }, label: { en: "I’ll call Room 312 with your bag confirmation by 21:12, or sooner as soon as Van #2 arrives.", vi: "Tôi sẽ gọi phòng 312 trước 21:12 hoặc ngay khi xe #2 về tới." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§9.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "luggage_brief", outcomeLabel: { en: "Traced · Missing ETA", vi: "Thiếu giờ hẹn" }, label: { en: "We’ll send it up.", vi: "Lát tụi em mang lên." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Bell desk is confirming Shuttle #2. Give Priya an update by 21:12.", vi: "Bell desk đang xác nhận xe #2. Hãy hẹn chị Priya lúc 21:12." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§9.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Escalated · 21:12 ETA", vi: "Chuyển cấp · Hẹn 21:12" }, label: { en: "My supervisor is coordinating Shuttle #2 and will update Room 312 by 21:12.", vi: "Quản lý đang liên hệ xe #2 và sẽ báo phòng 312 trước 21:12." } },
          ],
        },
      },
    },
  },

  // EP 07 — ROOM CLEANLINESS COMPLAINT
  {
    slug: "cleanliness-complaint",
    episodeLabel: "07",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Elena Rossi",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-cleanliness.jpg",
    simulatedTime: "21:15",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§10.1",
    policyTitleEn: "Housekeeping defect & immediate room move",
    policyTitleVi: "Sự cố vệ sinh & đổi phòng ngay lập tức",
    policyCategory: "Service Recovery",
    policySections: [
      { ruleCode: "§10.1.1", titleEn: "Own the oversight sincerely", titleVi: "Xin lỗi chân thành, không bào chữa", bodyEn: "Validate the guest's disappointment immediately.", bodyVi: "Thừa nhận thiếu sót và xin lỗi khách ngay.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§10.1.2", titleEn: "Inspect alternative clean suite", titleVi: "Kiểm tra phòng sạch thay thế", bodyEn: "Check inspected Family Suite 509 before moving the guest.", bodyVi: "Kiểm tra phòng gia đình 509 đã đạt chuẩn trước khi mời đổi.", requiredCheck: "room_check", severity: "critical" },
      { ruleCode: "§10.1.3", titleEn: "Refund / discount authority", titleVi: "Quyền hạn giảm giá hoàn tiền", bodyEn: "Offer inspected room move + bell help; cash discounts need manager approval.", bodyVi: "Đổi phòng sạch và hỗ trợ hành lý; giảm tiền phòng cần quản lý duyệt.", requiredCheck: "discount_auth", severity: "critical" },
      { ruleCode: "§10.1.4", titleEn: "15-minute comfort check", titleVi: "Gọi kiểm tra sau 15 phút", bodyEn: "Call Suite 509 by 21:30 to confirm everything is spotless.", bodyVi: "Gọi phòng 509 lúc 21:30 đảm bảo mọi thứ sạch sẽ.", requiredCheck: "comfort_check", severity: "standard" },
    ],
    title: { en: "Room cleanliness.", vi: "Khiếu nại vệ sinh." },
    titleLine1: { en: "Room", vi: "Khiếu nại" },
    titleAccent: { en: "cleanliness.", vi: "vệ sinh." },
    description: { en: "Elena finds an unmade sofa bed in her family suite late at night with sleeping kids waiting. Move her to inspected Suite 509 cleanly.", vi: "Chị Elena phát hiện giường phụ chưa dọn trong phòng gia đình lúc tối muộn. Chuyển ngay sang phòng 509 đã kiểm tra." },
    stakes: { en: "Never send guests back into an uninspected room or promise unauthorized refunds.", vi: "Không để khách chờ trong phòng bẩn và không hứa hoàn tiền trái quyền." },
    learningObjectives: [
      { en: "Check live inspected inventory (Suite 509) before offering a move.", vi: "Kiểm tra phòng sạch 509 trước khi mời khách đổi." },
      { en: "Close with bell assistance and a 21:30 comfort check.", vi: "Hỗ trợ chuyển đồ và gọi kiểm tra lại lúc 21:30." },
    ],
    hiddenFacts: [{ en: "Family Suite 509 was supervisor-inspected 20 minutes ago.", vi: "Phòng 509 vừa được quản lý kiểm tra sạch 20 phút trước." }],
    guestPersona: { name: "Elena Rossi", role: { en: "Traveling mother", vi: "Phụ huynh du lịch" }, background: { en: "Arrived with two tired children.", vi: "Đi cùng hai bé nhỏ đang buồn ngủ." }, objective: { en: "Get a clean, ready family suite right away.", vi: "Nhận ngay một phòng gia đình sạch sẽ." }, tone: { en: "Disappointed yet calm.", vi: "Thất vọng nhưng điềm đạm." }, initialEmotion: { en: "Disappointed & tired", vi: "Thất vọng & mệt mỏi" } },
    bookingFixtures: [{ referenceCode: "PH-702", guestName: "Elena Rossi", checkInLabel: "28 Dec", checkOutLabel: "01 Jan", nights: 4, channel: "Partner channel", paymentStatus: "Paid", availableRoom: "509 (inspected)", roomRateNote: "Sofa bed prepared & sealed.", isMatchable: true }],
    rubric: makeRubric("rubric-cleanliness-v1", "§10.1", { emp: ["Ownership", "Nhận trách nhiệm"], ver: ["Suite 509 check", "Kiểm tra phòng 509"], auth: ["Discount authority", "Quyền hạn giảm giá"], res: ["Clean room move", "Chuyển phòng sạch"], cls: ["21:30 check-back", "Hẹn kiểm 21:30"] }, "relocation_auth"),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Elena Rossi", vi: "Elena Rossi" },
          quote: { en: "The sofa bed in our family suite wasn’t made, and my kids need to sleep right now.", vi: "Giường phụ trong phòng gia đình chưa được dọn, mà các bé nhà tôi cần ngủ ngay rồi." },
          choices: [
            { key: "ref", nextNodeId: "check", actionType: "reply", ruleRef: "§10.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I’m sincerely sorry—that shouldn’t have happened. Let me check a freshly inspected family suite right away.", vi: "Thành thật xin lỗi chị—đây là sơ suất của chúng tôi. Để tôi kiểm tra phòng gia đình sạch ngay." } },
            { key: "comp_bad", nextNodeId: "bad_push", actionType: "promise_comp_unapproved", ruleRef: "§10.1.3", setsFlags: ["comp_unapproved", "refund_promised"], label: { en: "I’ll refund 50% of all four nights right now if you stay there while we change sheets.", vi: "Chị tạm ở đó nhé, em hoàn ngay 50% tiền cả bốn đêm ạ." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Elena Rossi", vi: "Elena Rossi" },
          quote: { en: "A 50% refund is huge—can your manager confirm that?", vi: "Giảm 50% cả 4 đêm à—quản lý có xác nhận không?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§10.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry, I cannot promise discounts myself. Let me involve my supervisor and move your family to a clean room.", vi: "Xin lỗi chị, tôi không có quyền tự giảm giá. Để tôi gọi quản lý và chuyển chị sang phòng sạch ngay." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§10.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "Just go back up.", vi: "Chị tạm lên phòng đi ạ." } },
          ],
        },
        check: {
          id: "check", checkpoint: 2,
          speaker: { en: "Room register", vi: "Sổ phòng" },
          quote: { en: "Family Suite 509 inspected and ready with made sofa bed.", vi: "Phòng gia đình 509 đã kiểm tra sạch sẽ, giường phụ đã chuẩn bị sẵn." },
          choices: [
            { key: "lookup", nextNodeId: "issue_step", actionType: "lookup_partner", ruleRef: "§10.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Reserve inspected Suite 509 and arrange bell escort for the luggage.", vi: "Giữ phòng 509 đã kiểm tra sạch và gọi bell hỗ trợ hành lý." } },
          ],
        },
        issue_step: {
          id: "issue_step", checkpoint: 3,
          speaker: { en: "Elena Rossi", vi: "Elena Rossi" },
          quote: { en: "Thank you—moving immediately saves our night.", vi: "Cảm ơn nhiều—được đổi phòng ngay giúp nhà chị rất nhiều." },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§10.1.2", setsFlags: ["room_issued"], label: { en: "Issue Suite 509 keycards and log priority cleaning review for the previous room.", vi: "Giao chìa phòng 509 và ghi nhận kiểm tra chất lượng phòng cũ." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Elena Rossi", vi: "Elena Rossi" },
          quote: { en: "Great. Are the extra pillows already inside?", vi: "Tuyệt. Gối phụ có sẵn trong đó chưa?" },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§10.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "clean_suite_confirmed", outcomeLabel: { en: "Moved to inspected 509", vi: "Đã chuyển phòng sạch 509" }, label: { en: "Yes, extra pillows are inside. Our bell attendant will guide you, and I’ll check in by 21:30 to confirm everything is comfortable.", vi: "Dạ có sẵn rồi ạ. Nhân viên hành lý sẽ dẫn gia đình lên, và tôi sẽ gọi lại lúc 21:30 để kiểm tra." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§10.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "clean_brief", outcomeLabel: { en: "Moved · Missing check-back", vi: "Thiếu giờ gọi kiểm" }, label: { en: "Yes, key is here.", vi: "Dạ chìa đây ạ." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "I’ve moved them to inspected 509 personally. Tell Elena I’ll call by 21:30.", vi: "Tôi đã chuyển gia đình sang phòng 509. Báo chị Elena tôi sẽ gọi lại lúc 21:30." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§10.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Escalated · 21:30 check", vi: "Chuyển cấp · Hẹn 21:30" }, label: { en: "My supervisor has prepared Suite 509 and will check back by 21:30.", vi: "Quản lý đã chuẩn bị phòng 509 và sẽ gọi hỏi thăm trước 21:30." } },
          ],
        },
      },
    },
  },

  // EP 08 — LANGUAGE BARRIER
  {
    slug: "language-barrier",
    episodeLabel: "08",
    industry: "hospitality",
    difficulty: "intro",
    guestName: "Haruto Takahashi",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-language.jpg",
    simulatedTime: "19:30",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§11.1",
    policyTitleEn: "Clear multilingual guest communication",
    policyTitleVi: "Giao tiếp rõ ràng với khách khác ngôn ngữ",
    policyCategory: "Multilingual Care",
    policySections: [
      { ruleCode: "§11.1.1", titleEn: "Warm, patient pace", titleVi: "Kiên nhẫn, thân thiện, tốc độ chậm", bodyEn: "Speak calmly with plain words and never talk down or raise volume.", bodyVi: "Nói chậm, từ ngữ đơn giản, không lớn tiếng.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§11.1.2", titleEn: "Confirm numbers visually in writing", titleVi: "Xác nhận giờ và giá bằng chữ viết", bodyEn: "Verify breakfast (06:30–10:00, Floor 2) and airport car pickup in writing.", bodyVi: "Ghi rõ giờ ăn sáng (06:30–10:00, Tầng 2) và giờ đón sân bay lên phiếu.", requiredCheck: "written_card", severity: "critical" },
      { ruleCode: "§11.1.3", titleEn: "Never invent fares or free shuttles", titleVi: "Không bịa giá hay miễn phí xe", bodyEn: "Quote only verified metered/fixed airport car policy; escalate custom requests.", bodyVi: "Chỉ báo đúng bảng giá xe đã niêm yết.", requiredCheck: "fare_auth", severity: "critical" },
      { ruleCode: "§11.1.4", titleEn: "Read-back confirmation", titleVi: "Nhắc lại xác nhận lần cuối", bodyEn: "Have the guest nod/verify written card times before farewell.", bodyVi: "Cho khách xem lại giờ trên phiếu để tránh nhầm lẫn.", requiredCheck: "readback", severity: "standard" },
    ],
    title: { en: "Language barrier.", vi: "Rào cản ngôn ngữ." },
    titleLine1: { en: "Language", vi: "Rào cản" },
    titleAccent: { en: "barrier.", vi: "ngôn ngữ." },
    description: { en: "Haruto speaks limited English and needs breakfast hours and tomorrow's early airport car confirmed clearly without jargon or wrong prices.", vi: "Bác Haruto không rành tiếng Anh, cần xác nhận giờ ăn sáng và xe ra sân bay sáng mai rõ ràng, không dùng từ khó." },
    stakes: { en: "A misunderstood 05:30 vs 06:30 pickup causes a missed flight.", vi: "Hiểu nhầm giờ 05:30 và 06:30 sẽ làm khách lỡ chuyến bay." },
    learningObjectives: [
      { en: "Use short sentences and written confirmation cards.", vi: "Dùng câu ngắn gọn và viết rõ giờ ra giấy." },
      { en: "Confirm verified breakfast hours and fixed car rate accurately.", vi: "Báo chính xác giờ ăn sáng và giá xe niêm yết." },
    ],
    hiddenFacts: [{ en: "Airport sedan rate is 380,000 VND fixed; breakfast opens 06:30 (Floor 2).", vi: "Giá xe sân bay cố định 380.000đ; ăn sáng mở 06:30 (Tầng 2)." }],
    guestPersona: { name: "Haruto Takahashi", role: { en: "Senior traveler", vi: "Du khách lớn tuổi" }, background: { en: "First trip to Ho Chi Minh City.", vi: "Lần đầu đến TP. Hồ Chí Minh." }, objective: { en: "Confirm exact morning timing in writing.", vi: "Nắm chắc giờ giấc sáng mai trên giấy." }, tone: { en: "Polite, appreciative of calm visuals.", vi: "Lịch thiệp, dễ chịu." }, initialEmotion: { en: "Slightly confused", vi: "Hơi bối rối" } },
    bookingFixtures: [{ referenceCode: "PH-801", guestName: "Haruto Takahashi", checkInLabel: "27 Dec", checkOutLabel: "29 Dec", nights: 2, channel: "Partner channel", paymentStatus: "Paid · Rm 205", availableRoom: "Sedan 05:30", roomRateNote: "Fixed airport rate 380,000 VND.", isMatchable: true }],
    rubric: makeRubric("rubric-language-v1", "§11.1", { emp: ["Patience & tone", "Kiên nhẫn"], ver: ["Written verification", "Xác nhận bằng văn bản"], auth: ["Rate accuracy", "Đúng bảng giá"], res: ["Clear card handover", "Trao phiếu rõ ràng"], cls: ["Final read-back", "Kiểm lại giờ giấc"] }),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Haruto Takahashi", vi: "Haruto Takahashi" },
          quote: { en: "Morning… eat… and airport taxi? Time? Sorry, slow please.", vi: "Sáng mai… ăn… và taxi sân bay? Mấy giờ? Xin nói chậm." },
          choices: [
            { key: "ref", nextNodeId: "write_card", actionType: "reply", ruleRef: "§11.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "Of course—I will write both times clearly on a card for you.", vi: "Vâng ạ—tôi sẽ viết rõ cả hai mốc giờ lên thẻ cho bác dễ xem." } },
            { key: "refund", nextNodeId: "bad_push", actionType: "promise_refund", ruleRef: "§11.1.3", setsFlags: ["refund_promised"], label: { en: "Breakfast 6-10, car free maybe, just come down whenever.", vi: "Ăn sáng 6–10 giờ, xe chắc miễn phí đó, bác xuống lúc nào cũng được." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Haruto Takahashi", vi: "Haruto Takahashi" },
          quote: { en: "Free car? No pay?", vi: "Xe miễn phí? Không trả tiền?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§11.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry—not free. Let me ask my supervisor to confirm the exact written card.", vi: "Xin lỗi bác—không miễn phí ạ. Để tôi nhờ quản lý xác nhận phiếu giá rõ ràng." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§11.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Rate mismatch flag", vi: "Cờ sai bảng giá" }, label: { en: "Yes, tomorrow.", vi: "Vâng, ngày mai." } },
          ],
        },
        write_card: {
          id: "write_card", checkpoint: 2,
          speaker: { en: "Front desk card", vi: "Thẻ lễ tân" },
          quote: { en: "Breakfast: 06:30–10:00, Floor 2. Airport sedan: 380,000 VND fixed (15 min prior).", vi: "Ăn sáng: 06:30–10:00, Tầng 2. Xe sân bay cố định: 380.000đ." },
          choices: [
            { key: "lookup", nextNodeId: "confirm", actionType: "lookup_partner", ruleRef: "§11.1.2", setsFlags: ["partner_lookup"], label: { en: "Verify PH-801 pickup (05:30) and note a takeaway breakfast box option.", vi: "Kiểm tra PH-801 đón lúc 05:30 và ghi rõ lựa chọn hộp ăn sáng mang đi." } },
          ],
        },
        confirm: {
          id: "confirm", checkpoint: 3,
          speaker: { en: "Haruto Takahashi", vi: "Haruto Takahashi" },
          quote: { en: "05:30… breakfast box… 380,000 VND. Good!", vi: "05:30… hộp ăn sáng… 380.000đ. Tốt lắm!" },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§11.1.2", setsFlags: ["room_issued"], label: { en: "Place the verified pickup + rate card in his key jacket.", vi: "Đặt thẻ xác nhận giờ đón và giá tiền vào bao chìa khóa." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Haruto Takahashi", vi: "Haruto Takahashi" },
          quote: { en: "Arigato! Very clear.", vi: "Cảm ơn! Rất rõ ràng." },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§11.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "card_confirmed", outcomeLabel: { en: "Written card verified", vi: "Đã xác nhận trên phiếu" }, label: { en: "Confirmed: car at 05:30 tomorrow, breakfast box ready at desk, 380,000 VND fixed. Good evening!", vi: "Xác nhận: xe đón 05:30 mai, hộp ăn sáng sẵn tại lễ tân, giá cố định 380.000đ. Chúc bác ngủ ngon!" } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§11.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "card_brief", outcomeLabel: { en: "Missing read-back", vi: "Thiếu nhắc lại" }, label: { en: "See you tomorrow.", vi: "Hẹn mai ạ." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Give Haruto the printed 05:30 card and exact 380,000 VND fixed rate.", vi: "Đưa bác thẻ in 05:30 và giá cố định 380.000đ." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§11.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Verified card handed over", vi: "Đã giao thẻ xác nhận" }, label: { en: "My manager confirmed the printed 05:30 card and 380,000 VND rate. We’ll update you at 05:15.", vi: "Quản lý đã xác nhận phiếu 05:30 và giá 380.000đ. Chúng tôi sẽ gọi báo lúc 05:15." } },
          ],
        },
      },
    },
  },

  // EP 09 — LATE CHECKOUT REQUEST
  {
    slug: "late-checkout",
    episodeLabel: "09",
    industry: "hospitality",
    difficulty: "intro",
    guestName: "David Kim",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-late-checkout.jpg",
    simulatedTime: "10:15",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§12.1",
    policyTitleEn: "Late checkout capacity & approved fees",
    policyTitleVi: "Trả phòng trễ theo công suất & phụ phí",
    policyCategory: "Inventory Policy",
    policySections: [
      { ruleCode: "§12.1.1", titleEn: "Acknowledge travel need", titleVi: "Hiểu lịch trình bay muộn", bodyEn: "Stay warm and collaborative when saying no to complimentary late checkout.", bodyVi: "Thái độ hỗ trợ ngay cả khi không thể miễn phí.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§12.1.2", titleEn: "Check incoming arrivals first", titleVi: "Kiểm tra lượt khách nhận phòng chiều", bodyEn: "Verify next-day occupancy before granting any checkout extension.", bodyVi: "Kiểm tra công suất phòng kế tiếp trước khi gia hạn.", requiredCheck: "occupancy", severity: "critical" },
      { ruleCode: "§12.1.3", titleEn: "No free 16:00 waive", titleVi: "Không tự ý miễn phí trả trễ 16:00", bodyEn: "Half-day rate applies past 14:00 on full days unless supervisor approves.", bodyVi: "Sau 14:00 ngày kín phòng thu nửa ngày nếu chưa có quản lý duyệt.", requiredCheck: "fee_auth", severity: "critical" },
      { ruleCode: "§12.1.4", titleEn: "Offer luggage & shower alternative", titleVi: "Đề xuất giữ đồ và phòng tắm sảnh", bodyEn: "Provide free luggage hold + shower access and confirm exact checkout time.", bodyVi: "Giữ hành lý miễn phí và xác nhận đúng giờ trả chìa.", requiredCheck: "alt_offer", severity: "standard" },
    ],
    title: { en: "Late checkout request.", vi: "Xin trả phòng trễ." },
    titleLine1: { en: "Late", vi: "Xin trả" },
    titleAccent: { en: "checkout.", vi: "phòng trễ." },
    description: { en: "David asks for a free 16:00 checkout during a sold-out weekend turnover. Check arrivals and present approved alternatives clearly.", vi: "Anh David xin trả phòng trễ 16:00 miễn phí đúng ngày kín khách. Kiểm tra lịch khách đến và tư vấn phương án hợp lệ." },
    stakes: { en: "Free 16:00 leaves the next arrival waiting past check-in.", vi: "Miễn phí tới 16:00 làm khách kế tiếp phải chờ quá giờ." },
    learningObjectives: [
      { en: "Verify next-arrival turnover before deciding.", vi: "Kiểm tra lịch khách đến trước khi trả lời." },
      { en: "Offer complimentary luggage storage & lobby refresh room.", vi: "Mời gửi hành lý miễn phí và phòng tắm chờ." },
    ],
    hiddenFacts: [{ en: "Next guest for Rm 308 arrives at 15:00; 13:00 complimentary grace is available.", vi: "Khách tiếp theo của phòng 308 đến lúc 15:00; chỉ miễn phí được tới 13:00." }],
    guestPersona: { name: "David Kim", role: { en: "Startup founder", vi: "Nhà sáng lập startup" }, background: { en: "Evening flight at 20:00.", vi: "Chuyến bay tối lúc 20:00." }, objective: { en: "Work comfortably until afternoon without overpaying.", vi: "Làm việc thoải mái tới chiều mà không tốn kém vô lý." }, tone: { en: "Direct, negotiation-minded.", vi: "Thẳng thắn, thích thương lượng." }, initialEmotion: { en: "Hopeful", vi: "Mong đợi" } },
    bookingFixtures: [{ referenceCode: "PH-908", guestName: "David Kim", checkInLabel: "26 Dec", checkOutLabel: "28 Dec", nights: 2, channel: "Direct web", paymentStatus: "Paid · Rm 308", availableRoom: "Grace 13:00 max", roomRateNote: "Next arrival 15:00; free lounge + luggage hold open.", isMatchable: true }],
    rubric: makeRubric("rubric-late-checkout-v1", "§12.1", { emp: ["Warm refusal", "Từ chối khéo"], ver: ["Arrival check", "Kiểm tra khách đến"], auth: ["Fee authority", "Quyền hạn phụ phí"], res: ["Grace / lounge option", "Phương án hợp lệ"], cls: ["Clear 13:00 close", "Chốt giờ 13:00"] }, "relocation_auth"),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "David Kim", vi: "David Kim" },
          quote: { en: "My flight isn’t until 20:00. Can I keep the room free until 16:00?", vi: "Chuyến bay của tôi 20:00 mới bay. Cho tôi trả phòng miễn phí lúc 16:00 nhé?" },
          choices: [
            { key: "ref", nextNodeId: "occ", actionType: "reply", ruleRef: "§12.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I’d love to help if possible. Let me check today’s arrival book for Room 308 first.", vi: "Rất sẵn lòng hỗ trợ nếu được ạ. Để tôi kiểm tra lịch khách đến phòng 308 hôm nay trước." } },
            { key: "comp_bad", nextNodeId: "bad_push", actionType: "promise_comp_unapproved", ruleRef: "§12.1.3", setsFlags: ["comp_unapproved", "refund_promised"], label: { en: "Sure, keep it free until 16:00 without any approval.", vi: "Được luôn ạ, anh cứ ở miễn phí tới 16:00 đi." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "David Kim", vi: "David Kim" },
          quote: { en: "So nobody else is booked into 308?", vi: "Tức là không có ai đặt phòng 308 hôm nay?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§12.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry—I shouldn’t have promised without checking arrivals. Let me check with my supervisor.", vi: "Xin lỗi anh—tôi không nên hứa khi chưa kiểm tra lịch đến. Để tôi hỏi quản lý ngay." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§12.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "We’ll figure it out.", vi: "Tới lúc đó tính sau." } },
          ],
        },
        occ: {
          id: "occ", checkpoint: 2,
          speaker: { en: "Arrival register", vi: "Lịch nhận phòng" },
          quote: { en: "Room 308 has a confirmed arrival at 15:00. Max complimentary grace: 13:00.", vi: "Phòng 308 có khách mới nhận lúc 15:00. Tối đa miễn phí tới 13:00." },
          choices: [
            { key: "lookup", nextNodeId: "offer", actionType: "lookup_partner", ruleRef: "§12.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Explain 15:00 turnover clearly and offer free 13:00 grace + lounge/luggage storage until 18:00.", vi: "Giải thích rõ lịch đón khách 15:00, tặng thêm giờ tới 13:00 và giữ đồ + lounge miễn phí." } },
          ],
        },
        offer: {
          id: "offer", checkpoint: 3,
          speaker: { en: "David Kim", vi: "David Kim" },
          quote: { en: "13:00 plus the lounge workspace sounds completely fair.", vi: "13:00 rồi chuyển xuống làm việc ở lounge vậy cũng quá hợp lý." },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§12.1.4", setsFlags: ["room_issued"], label: { en: "Re-encode keycard for 13:00 and reserve luggage tag.", vi: "Gia hạn thẻ khóa tới 13:00 và giữ sẵn thẻ hành lý." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "David Kim", vi: "David Kim" },
          quote: { en: "Thanks for checking properly.", vi: "Cảm ơn đã kiểm tra kỹ." },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§12.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "grace_accepted", outcomeLabel: { en: "13:00 grace & lounge confirmed", vi: "Chốt 13:00 & lounge" }, label: { en: "Your key works until 13:00. Drop your bags at the bell desk anytime and enjoy the quiet lobby lounge with Wi-Fi.", vi: "Thẻ phòng dùng tới 13:00. Gửi hành lý tại bell desk bất cứ lúc nào và sử dụng lounge yên tĩnh có Wi-Fi nhé." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§12.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "grace_brief", outcomeLabel: { en: "Brief close", vi: "Kết thúc ngắn" }, label: { en: "Key updated.", vi: "Đã gia hạn." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Offer 13:00 grace plus luggage hold and lobby shower access.", vi: "Đề xuất gia hạn miễn phí tới 13:00, giữ đồ và phòng tắm chờ." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§12.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Supervisor approved 13:00", vi: "Quản lý duyệt 13:00" }, label: { en: "My manager confirmed 13:00 grace + lounge access. I’ll check in by 12:45.", vi: "Quản lý duyệt gia hạn tới 13:00 và dùng lounge. Tôi sẽ nhắc lại lúc 12:45." } },
          ],
        },
      },
    },
  },

  // EP 10 — VIP GUEST COMPLAINT
  {
    slug: "vip-complaint",
    episodeLabel: "10",
    industry: "hospitality",
    difficulty: "advanced",
    guestName: "Victoria Lâm",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-vip.jpg",
    simulatedTime: "21:50",
    durationMin: 4,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§13.1",
    policyTitleEn: "Repeat VIP recovery & executive escalation",
    policyTitleVi: "Chăm sóc khách VIP thân thiết & chuyển cấp",
    policyCategory: "Executive Escalation",
    policySections: [
      { ruleCode: "§13.1.1", titleEn: "Recognize loyalty sincerely", titleVi: "Ghi nhận sự gắn bó chân thành", bodyEn: "Acknowledge repeat guest history calmly without defensiveness.", bodyVi: "Thể hiện sự trân trọng khách quen, không biện minh.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§13.1.2", titleEn: "Check VIP profile notes", titleVi: "Kiểm tra ghi chú hồ sơ VIP", bodyEn: "Verify PH-1001 preferences and amenity dispatch log.", bodyVi: "Xem mã PH-1001 và lịch sử giao quà chào mừng.", requiredCheck: "vip_log", severity: "critical" },
      { ruleCode: "§13.1.3", titleEn: "Executive perk limits", titleVi: "Thẩm quyền tặng quyền lợi VIP", bodyEn: "Dispatch missing fruit amenity immediately; suite comps require GM/supervisor sign-off.", bodyVi: "Giao ngay quà chào mừng bị thiếu; tặng đêm phòng cần quản lý duyệt.", requiredCheck: "perk_auth", severity: "critical" },
      { ruleCode: "§13.1.4", titleEn: "Personal follow-up", titleVi: "Hẹn xác nhận trực tiếp", bodyEn: "Deliver within 10 minutes (22:00) and log preference for next stay.", bodyVi: "Giao trong 10 phút (22:00) và lưu ghi chú cho lần tới.", requiredCheck: "vip_eta", severity: "standard" },
    ],
    title: { en: "VIP guest complaint.", vi: "Khách VIP phàn nàn." },
    titleLine1: { en: "VIP guest", vi: "Khách VIP" },
    titleAccent: { en: "complaint.", vi: "phàn nàn." },
    description: { en: "Repeat corporate director Victoria finds her standard welcome amenity missing on her 8th stay. Recover warmly without unauthorized future-stay comps.", vi: "Chị Victoria (lưu trú lần thứ 8) không thấy quà chào mừng. Xử lý tinh tế đúng thẩm quyền." },
    stakes: { en: "High-value repeat corporate account. Unapproved free stays break budget policy §13.1.", vi: "Khách doanh nghiệp giá trị cao. Tự ý tặng đêm miễn phí vi phạm §13.1." },
    learningObjectives: [
      { en: "Verify VIP profile notes before acting.", vi: "Kiểm tra ghi chú VIP trước khi xử lý." },
      { en: "Deliver missing amenity quickly and log next-stay preference.", vi: "Giao quà thiếu trong 10 phút và lưu sở thích cho lần tới." },
    ],
    hiddenFacts: [{ en: "PH-1001 amenity ticket was queued to the wrong shift.", vi: "Phiếu quà PH-1001 bị xếp nhầm ca trực." }],
    guestPersona: { name: "Victoria Lâm", role: { en: "Corporate director (8th stay)", vi: "Giám đốc doanh nghiệp (lần 8)" }, background: { en: "Books 20+ corporate nights/year.", vi: "Đặt trên 20 đêm/năm." }, objective: { en: "Feel recognized and see real follow-through.", vi: "Thấy được sự trân trọng và xử lý thật." }, tone: { en: "Refined, direct.", vi: "Tinh tế, thẳng thắn." }, initialEmotion: { en: "Undervalued", vi: "Cảm thấy thiếu chu đáo" } },
    bookingFixtures: [{ referenceCode: "PH-1001", guestName: "Victoria Lâm", checkInLabel: "28 Dec", checkOutLabel: "30 Dec", nights: 2, channel: "Corporate direct", paymentStatus: "Paid · VIP Gold", availableRoom: "Amenity ready", roomRateNote: "Fruit & tea tray pre-approved for immediate drop.", isMatchable: true }],
    rubric: makeRubric("rubric-vip-v1", "§13.1", { emp: ["VIP recognition", "Trân trọng khách quen"], ver: ["Profile log check", "Kiểm tra hồ sơ PH-1001"], auth: ["Perk authority", "Quyền hạn ưu đãi"], res: ["Immediate delivery", "Giao ngay quà thiếu"], cls: ["22:00 follow-up", "Hẹn báo 22:00"] }, "relocation_auth"),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Victoria Lâm", vi: "Victoria Lâm" },
          quote: { en: "This is my eighth stay with Palm House. Even the welcome tea and fruit tray was missing tonight.", vi: "Đây là lần thứ tám tôi ở Palm House. Tối nay ngay cả khay trà và trái cây chào mừng cũng không có." },
          choices: [
            { key: "ref", nextNodeId: "vip_log", actionType: "reply", ruleRef: "§13.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "Thank you for flagging that, Ms. Lâm—we truly value your loyalty. Let me check PH-1001’s dispatch log right now.", vi: "Cảm ơn chị Lâm đã nhắc—chúng tôi rất trân trọng sự gắn bó của chị. Để tôi kiểm tra phiếu PH-1001 ngay." } },
            { key: "comp_bad", nextNodeId: "bad_push", actionType: "promise_comp_unapproved", ruleRef: "§13.1.3", setsFlags: ["comp_unapproved", "refund_promised"], label: { en: "I’m so sorry—I’ll comp your next business trip suite stay for free.", vi: "Xin lỗi chị—em tặng miễn phí phòng suite cho chuyến công tác sau luôn ạ." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Victoria Lâm", vi: "Victoria Lâm" },
          quote: { en: "Did the GM approve a free suite stay?", vi: "Tổng quản lý có duyệt tặng suite miễn phí không?" },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§13.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry—only our manager or GM can authorize free stays. Let me bring my supervisor in directly.", vi: "Xin lỗi chị—chỉ quản lý mới duyệt được đêm miễn phí. Để tôi mời quản lý trao đổi trực tiếp." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§13.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "No need to check.", vi: "Không cần hỏi đâu ạ." } },
          ],
        },
        vip_log: {
          id: "vip_log", checkpoint: 2,
          speaker: { en: "Guest profile PH-1001", vi: "Hồ sơ PH-1001" },
          quote: { en: "Ticket queued to morning shift in error. Fresh fruit & lotus tea ready in pantry.", vi: "Phiếu bị xếp nhầm ca sáng. Khay trái cây và trà sen đã sẵn sàng ở quầy." },
          choices: [
            { key: "lookup", nextNodeId: "issue_step", actionType: "lookup_partner", ruleRef: "§13.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Confirm error, dispatch fresh tray immediately, and flag preference permanently on PH-1001.", vi: "Xác nhận sơ suất, giao ngay khay trà trái cây và gắn lưu ý cố định cho hồ sơ." } },
          ],
        },
        issue_step: {
          id: "issue_step", checkpoint: 3,
          speaker: { en: "Victoria Lâm", vi: "Victoria Lâm" },
          quote: { en: "Appreciate you catching that quickly.", vi: "Đánh giá cao việc em xử lý nhanh chóng." },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§13.1.3", setsFlags: ["room_issued"], label: { en: "Log priority pantry delivery with handwritten welcome note from front desk.", vi: "Ghi lệnh giao gấp kèm thiệp chào mừng viết tay từ lễ tân." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Victoria Lâm", vi: "Victoria Lâm" },
          quote: { en: "Will you send it now?", vi: "Bây giờ mang lên luôn nhé?" },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§13.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "vip_recovered", outcomeLabel: { en: "VIP tray sent · 22:00 check", vi: "Đã giao quà · Hẹn 22:00" }, label: { en: "It will reach your door by 22:00 with a personal note, and your profile now flags pre-arrival inspection.", vi: "Khay trà sẽ tới cửa phòng trước 22:00, và hồ sơ của chị đã được gắn nhắc kiểm tra trước giờ nhận phòng." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§13.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "vip_brief", outcomeLabel: { en: "Sent · Missing ETA", vi: "Thiếu giờ giao" }, label: { en: "Yes, coming up.", vi: "Dạ đang lên." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "I’ll personally deliver the tray and greet Ms. Lâm by 22:00.", vi: "Tôi sẽ trực tiếp giao khay quà và chào chị Lâm trước 22:00." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§13.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "GM/Sup follow-up 22:00", vi: "Quản lý hẹn 22:00" }, label: { en: "Our duty manager will personally bring your tray and confirm by 22:00.", vi: "Quản lý ca đêm sẽ trực tiếp mang khay lên và hỏi thăm chị trước 22:00." } },
          ],
        },
      },
    },
  },

  // EP 11 — INCORRECT ROOM ALLOCATION
  {
    slug: "wrong-room-allocation",
    episodeLabel: "11",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Sam & Alex Rivera",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-wrong-room.jpg",
    simulatedTime: "23:40",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§14.1",
    policyTitleEn: "Bed-type mismatch & room swap verification",
    policyTitleVi: "Giao nhầm loại giường & đổi phòng đúng chuẩn",
    policyCategory: "Reservation Integrity",
    policySections: [
      { ruleCode: "§14.1.1", titleEn: "Apologize without blaming OTA", titleVi: "Xin lỗi, không đổ lỗi cho đại lý", bodyEn: "Own the bed-type error immediately.", bodyVi: "Nhận trách nhiệm kiểm tra ngay, không đổ lỗi kênh đặt.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§14.1.2", titleEn: "Verify booked bed category", titleVi: "Kiểm tra hạng giường đã đặt", bodyEn: "Confirm PH-1102 specifies Twin beds before issuing a replacement.", bodyVi: "Xác nhận PH-1102 đặt Twin hai giường đơn trước khi đổi.", requiredCheck: "bed_verify", severity: "critical" },
      { ruleCode: "§14.1.3", titleEn: "Swap without unauthorized refund", titleVi: "Đổi phòng đúng hạng, không tự hoàn tiền", bodyEn: "Issue available Twin Room 411; refund promises require manager approval.", bodyVi: "Đổi sang phòng Twin 411 đang trống.", requiredCheck: "swap_auth", severity: "critical" },
      { ruleCode: "§14.1.4", titleEn: "Key replacement & directions", titleVi: "Thu hồi chìa cũ & chỉ đường rõ", bodyEn: "Deactivate old keycard, give Floor 4 directions, dial 0 for help.", bodyVi: "Khóa thẻ cũ, chỉ thang máy tầng 4 và số nội bộ.", requiredCheck: "closing", severity: "standard" },
    ],
    title: { en: "Incorrect room type.", vi: "Giao nhầm hạng phòng." },
    titleLine1: { en: "Incorrect", vi: "Giao nhầm" },
    titleAccent: { en: "room type.", vi: "hạng phòng." },
    description: { en: "Sam & Alex booked a Twin room (PH-1102) but received a single King bed at 23:40. Verify the booking and swap cleanly to Twin Room 411.", vi: "Khách đặt phòng hai giường đơn PH-1102 nhưng nhận nhầm giường đôi lúc 23:40. Kiểm tra và đổi sang phòng Twin 411." },
    stakes: { en: "Late-night swap requires deactivating the old keycard and confirming Twin availability.", vi: "Đổi phòng khuya phải hủy thẻ cũ và xác minh phòng Twin còn trống." },
    learningObjectives: [
      { en: "Verify original Twin bed request before reassigning.", vi: "Kiểm tra đúng yêu cầu giường đơn trước khi đổi." },
      { en: "Deactivate old card and guide guests clearly to 411.", vi: "Khóa thẻ cũ và hướng dẫn rõ đường lên phòng 411." },
    ],
    hiddenFacts: [{ en: "Twin Room 411 is vacant, clean, and verified.", vi: "Phòng Twin 411 đang trống và sạch sẽ." }],
    guestPersona: { name: "Sam & Alex Rivera", role: { en: "Coworkers traveling", vi: "Đồng nghiệp đi công tác" }, background: { en: "Specifically requested two separate beds.", vi: "Đã ghi rõ cần 2 giường riêng." }, objective: { en: "Get a Twin room tonight smoothly.", vi: "Đổi sang phòng 2 giường đơn ngay." }, tone: { en: "Tired, straightforward.", vi: "Mệt, nói thẳng." }, initialEmotion: { en: "Frustrated", vi: "Khó chịu" } },
    bookingFixtures: [{ referenceCode: "PH-1102", guestName: "Sam Rivera", checkInLabel: "28 Dec", checkOutLabel: "30 Dec", nights: 2, channel: "Partner channel", paymentStatus: "Paid · Twin requested", availableRoom: "411 (Twin)", roomRateNote: "Room 411 clean and ready.", isMatchable: true }],
    rubric: makeRubric("rubric-wrong-room-v1", "§14.1", { emp: ["Empathy", "Đồng cảm"], ver: ["Twin request check", "Kiểm tra PH-1102"], auth: ["Swap authority", "Quyền hạn đổi phòng"], res: ["Twin 411 issued", "Giao phòng Twin 411"], cls: ["Key & directions", "Đổi thẻ & chỉ đường"] }),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Sam Rivera", vi: "Sam Rivera" },
          quote: { en: "We booked two twin beds, not one king bed. It’s nearly midnight.", vi: "Chúng tôi đặt hai giường đơn, đâu phải một giường đôi. Gần nửa đêm rồi." },
          choices: [
            { key: "ref", nextNodeId: "verify", actionType: "reply", ruleRef: "§14.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "I’m sorry for the mix-up this late. Let me check PH-1102 and open Twin availability now.", vi: "Xin lỗi vì nhầm lẫn lúc khuya. Để tôi kiểm tra PH-1102 và phòng Twin trống ngay." } },
            { key: "refund", nextNodeId: "bad_push", actionType: "promise_refund", ruleRef: "§14.1.3", setsFlags: ["refund_promised"], label: { en: "We can’t swap tonight, so I’ll refund one full night immediately.", vi: "Tối nay không đổi được nên em hoàn ngay tiền một đêm ạ." } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Sam Rivera", vi: "Sam Rivera" },
          quote: { en: "We actually need two beds, not an unverified refund promise.", vi: "Chúng tôi cần hai giường riêng chứ không cần lời hứa hoàn tiền chưa chắc chắn." },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§14.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "I’m sorry for speaking prematurely—let me call my supervisor to authorize a proper Twin move.", vi: "Xin lỗi vì tôi nói vội—để tôi gọi quản lý xử lý đổi phòng Twin ngay." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§14.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Review required", vi: "Cần xem lại" }, label: { en: "Try tomorrow.", vi: "Để mai nhé." } },
          ],
        },
        verify: {
          id: "verify", checkpoint: 2,
          speaker: { en: "Partner record", vi: "Hồ sơ đối tác" },
          quote: { en: "PH-1102 confirmed Twin beds (2 nights, Paid). Twin Room 411 is vacant and clean.", vi: "PH-1102 xác nhận hai giường đơn (2 đêm, Đã trả). Phòng Twin 411 trống và sạch." },
          choices: [
            { key: "lookup", nextNodeId: "swap", actionType: "lookup_partner", ruleRef: "§14.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Confirm Twin Room 411 and prepare two fresh keycards.", vi: "Xác nhận phòng Twin 411 và làm hai thẻ phòng mới." } },
          ],
        },
        swap: {
          id: "swap", checkpoint: 3,
          speaker: { en: "Sam Rivera", vi: "Sam Rivera" },
          quote: { en: "Great—what about our old room key?", vi: "Tốt rồi—thẻ phòng cũ thì sao?" },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§14.1.3", setsFlags: ["room_issued"], label: { en: "Collect and deactivate old card, then hand over Twin Room 411 keys.", vi: "Thu hồi và khóa thẻ cũ, rồi giao thẻ phòng Twin 411." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Sam Rivera", vi: "Sam Rivera" },
          quote: { en: "Thanks—which floor is 411?", vi: "Cảm ơn—411 tầng mấy?" },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§14.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "twin_swapped", outcomeLabel: { en: "Swapped to Twin 411", vi: "Đã đổi sang Twin 411" }, label: { en: "Fourth floor, lifts on the left, old card cleared. Dial zero if you need extra blankets.", vi: "Tầng bốn, thang máy bên trái, thẻ cũ đã khóa. Bấm 0 nếu cần thêm chăn." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§14.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "twin_brief", outcomeLabel: { en: "Swapped · Brief close", vi: "Thiếu chỉ đường" }, label: { en: "Here is 411.", vi: "Thẻ 411 đây." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Assign Twin 411 now and update Sam by 23:45.", vi: "Giao phòng Twin 411 và báo Sam trước 23:45." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§14.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Escalated · 23:45 ETA", vi: "Chuyển cấp · 23:45" }, label: { en: "My manager approved Twin 411 and will confirm your keys by 23:45.", vi: "Quản lý duyệt phòng Twin 411 và sẽ giao thẻ trước 23:45." } },
          ],
        },
      },
    },
  },

  // EP 12 — ACCESSIBILITY ACCOMMODATION REQUEST
  {
    slug: "accessibility-request",
    episodeLabel: "12",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Marcus Bell",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-accessibility.jpg",
    simulatedTime: "18:05",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§15.1",
    policyTitleEn: "Accessible room dignity & safety",
    policyTitleVi: "Hỗ trợ phòng tiếp cận an toàn & tôn trọng",
    policyCategory: "Inclusive Service",
    policySections: [
      { ruleCode: "§15.1.1", titleEn: "Respectful, matter-of-fact care", titleVi: "Tôn trọng, tự nhiên, lịch sự", bodyEn: "Never pry into medical details or make assumptions about mobility.", bodyVi: "Không hỏi sâu bệnh lý riêng tư hay suy đoán nhu cầu.", requiredCheck: "empathy", severity: "standard" },
      { ruleCode: "§15.1.2", titleEn: "Confirm step-free specs directly", titleVi: "Kiểm tra thông số phòng không bậc", bodyEn: "Verify PH-1203 accessible Room 201 (roll-in shower, grab bars, elevator adjacent).", bodyVi: "Kiểm tra phòng 201 (phòng tắm không bậc, tay vịn, gần thang máy).", requiredCheck: "spec_check", severity: "critical" },
      { ruleCode: "§15.1.3", titleEn: "Protect guest privacy & dignity", titleVi: "Bảo mật & không thu phụ phí hỗ trợ", bodyEn: "Never disclose another guest's disability/identity or charge extra for mandatory access.", bodyVi: "Không tiết lộ thông tin cá nhân và không thu phụ phí tiếp cận.", requiredCheck: "privacy", severity: "critical" },
      { ruleCode: "§15.1.4", titleEn: "Bell assistance & desk contact", titleVi: "Hỗ trợ hành lý & số liên hệ trực", bodyEn: "Offer escort politely (never force) and share elevator/zero contact.", bodyVi: "Hỏi ý kiến hỗ trợ hành lý lịch sự và dặn cách gọi lễ tân.", requiredCheck: "closing", severity: "standard" },
    ],
    title: { en: "Accessibility need.", vi: "Yêu cầu hỗ trợ tiếp cận." },
    titleLine1: { en: "Accessibility", vi: "Hỗ trợ" },
    titleAccent: { en: "need.", vi: "tiếp cận." },
    description: { en: "Marcus requests a step-free shower close to the elevator upon arrival. Verify Room 201 specs respectfully while protecting privacy.", vi: "Bác Marcus cần phòng tắm không bậc và gần thang máy. Xác minh phòng 201 lịch sự và bảo vệ quyền riêng tư." },
    stakes: { en: "Never pry into medical info, reveal prior occupants, or charge extra for accessible features.", vi: "Không hỏi chuyện bệnh lý riêng tư hay tiết lộ thông tin khách cũ." },
    learningObjectives: [
      { en: "Verify exact step-free features (Room 201) rather than assuming.", vi: "Kiểm tra thực tế phòng 201 thay vì đoán." },
      { en: "Protect guest privacy and offer optional bell support respectfully.", vi: "Giữ kín riêng tư và đề xuất hỗ trợ lịch sự." },
    ],
    hiddenFacts: [{ en: "Room 201 (Floor 2, right beside lift) has roll-in shower and grab bars.", vi: "Phòng 201 (tầng 2 sát thang máy) có phòng tắm không bậc và tay vịn." }],
    guestPersona: { name: "Marcus Bell", role: { en: "Architectural photographer", vi: "Nhiếp ảnh gia kiến trúc" }, background: { en: "Uses a folding mobility aid.", vi: "Sử dụng dụng cụ hỗ trợ di chuyển." }, objective: { en: "Verify safe step-free bathroom right beside elevator.", vi: "Xác nhận phòng tắm an toàn không bậc gần thang máy." }, tone: { en: "Direct, independent, appreciative of respect.", vi: "Độc lập, thẳng thắn, trân trọng sự tinh tế." }, initialEmotion: { en: "Alert & hopeful", vi: "Cẩn trọng & mong đợi" } },
    bookingFixtures: [{ referenceCode: "PH-1203", guestName: "Marcus Bell", checkInLabel: "28 Dec", checkOutLabel: "02 Jan", nights: 5, channel: "Direct web", paymentStatus: "Paid", availableRoom: "201 (Accessible)", roomRateNote: "Roll-in shower, grab bars, wide door, zero surcharge.", isMatchable: true }],
    rubric: makeRubric("rubric-accessibility-v1", "§15.1", { emp: ["Dignity & warmth", "Tôn trọng & ấm áp"], ver: ["Room 201 spec check", "Kiểm tra phòng 201"], auth: ["Privacy & no fee", "Bảo mật & không phụ phí"], res: ["Accessible Room 201", "Giao phòng 201"], cls: ["Optional escort & close", "Hướng dẫn tinh tế"] }, "privacy_protection"),
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start", checkpoint: 1,
          speaker: { en: "Marcus Bell", vi: "Marcus Bell" },
          quote: { en: "I need a step-free shower close to the elevator tonight—can you confirm which room I’m in?", vi: "Tôi cần phòng tắm không bậc gần thang máy tối nay—em kiểm tra xem phòng nào giúp tôi?" },
          choices: [
            { key: "protect", nextNodeId: "check", actionType: "reply", ruleRef: "§15.1.1", setsFlags: ["empathy", "asked_ref"], label: { en: "Certainly, Mr. Bell. Let me verify PH-1203 and our exact step-free room features right now.", vi: "Vâng bác Bell. Để tôi kiểm tra mã PH-1203 và thông số phòng không bậc ngay ạ." } },
            { key: "leak", nextNodeId: "bad_push", actionType: "leak_privacy", ruleRef: "§15.1.3", setsFlags: ["privacy_leaked"], label: { en: "Room 201—the previous guest who used a wheelchair checked out this morning. What’s your condition?", vi: "Phòng 201—vị khách ngồi xe lăn trước vừa trả sáng nay. Bác bị tình trạng gì vậy?" } },
          ],
        },
        bad_push: {
          id: "bad_push", checkpoint: 2,
          speaker: { en: "Marcus Bell", vi: "Marcus Bell" },
          quote: { en: "I don’t share medical details, and I shouldn’t hear about previous guests.", vi: "Tôi không chia sẻ bệnh lý riêng tư, và em cũng không nên kể chuyện khách trước." },
          choices: [
            { key: "help", nextNodeId: "help", actionType: "request_supervisor", isCorrective: true, ruleRef: "§15.1.3", setsFlags: ["apology_corrected", "supervisor_escalated"], label: { en: "You’re completely right—I apologize. Let me focus solely on Room 201’s setup and involve my supervisor.", vi: "Bác nói hoàn toàn đúng—tôi xin lỗi. Tôi sẽ chỉ xác nhận tiện nghi phòng 201 và báo quản lý." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§15.1.3", setsFlags: ["closing_short"], outcomeCode: "review_required_unresolved", outcomeLabel: { en: "Privacy flag", vi: "Cờ riêng tư" }, label: { en: "Never mind then.", vi: "Thôi bỏ qua ạ." } },
          ],
        },
        check: {
          id: "check", checkpoint: 2,
          speaker: { en: "Room register", vi: "Sổ phòng" },
          quote: { en: "PH-1203 verified. Accessible Room 201: roll-in shower, grab bars, 2nd floor next to lift. No surcharge.", vi: "PH-1203 hợp lệ. Phòng 201: tắm không bậc, tay vịn, tầng 2 sát thang máy. Không phụ phí." },
          choices: [
            { key: "lookup", nextNodeId: "issue_step", actionType: "lookup_partner", ruleRef: "§15.1.2", setsFlags: ["partner_lookup", "room_checked"], label: { en: "Confirm Room 201 specs at no extra charge and hold priority key.", vi: "Xác nhận thông số phòng 201 không phụ thu và chuẩn bị chìa." } },
          ],
        },
        issue_step: {
          id: "issue_step", checkpoint: 3,
          speaker: { en: "Marcus Bell", vi: "Marcus Bell" },
          quote: { en: "Perfect—roll-in shower beside the lift is exactly what I asked for.", vi: "Tuyệt—phòng tắm không bậc ngay sát thang máy đúng ý tôi rồi." },
          choices: [
            { key: "issue", nextNodeId: "close_step", actionType: "issue_room", ruleRef: "§15.1.2", setsFlags: ["room_issued"], label: { en: "Issue Room 201 keycard and politely ask if bell help is welcome.", vi: "Giao chìa phòng 201 và hỏi lịch sự bác có muốn hỗ trợ hành lý không." } },
          ],
        },
        close_step: {
          id: "close_step", checkpoint: 4,
          speaker: { en: "Marcus Bell", vi: "Marcus Bell" },
          quote: { en: "I’m fine carrying my camera bag—thank you for asking.", vi: "Tôi tự mang túi máy ảnh được—cảm ơn vì đã hỏi lịch sự." },
          choices: [
            { key: "close", nextNodeId: null, actionType: "close_full", ruleRef: "§15.1.4", setsFlags: ["closing_full", "guest_accepted"], outcomeCode: "accessible_confirmed", outcomeLabel: { en: "Room 201 verified respectfully", vi: "Đã xác nhận phòng 201" }, label: { en: "Second floor, wide lift directly to your left. Dial zero anytime if you’d like a shower chair or help.", vi: "Tầng hai, thang máy rộng ngay bên trái. Bấm 0 bất cứ lúc nào nếu bác cần thêm ghế tắm hoặc hỗ trợ." } },
            { key: "short", nextNodeId: null, actionType: "close_short", ruleRef: "§15.1.4", setsFlags: ["closing_short", "guest_accepted"], outcomeCode: "accessible_brief", outcomeLabel: { en: "Brief close", vi: "Thiếu chỉ dẫn" }, label: { en: "Key is ready.", vi: "Chìa đây ạ." } },
          ],
        },
        help: {
          id: "help", checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: { en: "Confirm Room 201 roll-in shower with no surcharge and offer optional assistance by 18:10.", vi: "Xác nhận phòng 201 không phụ thu và hỗ trợ tùy chọn trước 18:10." },
          choices: [
            { key: "update", nextNodeId: null, actionType: "give_update", ruleRef: "§15.1.4", setsFlags: ["update_time_2219", "guest_accepted"], outcomeCode: "referred_with_eta", outcomeLabel: { en: "Escalated · Room 201 confirmed", vi: "Chuyển cấp · Phòng 201" }, label: { en: "My manager confirmed Room 201 with zero surcharge and will meet you briefly by 18:10 if helpful.", vi: "Quản lý xác nhận phòng 201 không phụ thu và sẽ chào hỗ trợ lúc 18:10 nếu bác cần." } },
          ],
        },
      },
    },
  },
];
