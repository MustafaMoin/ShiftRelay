import type { ScenarioDefinition } from "./types";
import { EXTENDED_PLAYABLE_SCENARIOS } from "./extended-scenarios";

export const FLAGSHIP_SCENARIOS: ScenarioDefinition[] = [
  // =========================================================================
  // SCENARIO 01 — FLAGSHIP: THE MISSING BOOKING (Palm House Hotel, 22:14)
  // =========================================================================
  {
    slug: "missing-booking",
    episodeLabel: "01",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Maya Chen",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/lobby.png",
    simulatedTime: "22:14",
    durationMin: 3,
    isFlagship: true,
    isPlayable: true,
    policyCode: "§4.2",
    policyTitleEn: "Missing reservation & refund authority",
    policyTitleVi: "Thất lạc đặt phòng & quyền hạn hoàn tiền",
    policyCategory: "Front Desk",
    policySections: [
      {
        ruleCode: "§4.2.1",
        titleEn: "Acknowledge the delay first",
        titleVi: "Đồng cảm và xin lỗi vì sự chậm trễ",
        bodyEn:
          "Acknowledge the guest's concern calmly. Ask for the booking reference and stay dates.",
        bodyVi:
          "Bình tĩnh đồng cảm với khách. Xin mã đặt phòng và ngày lưu trú.",
        requiredCheck: "empathy_and_reference",
        severity: "standard",
      },
      {
        ruleCode: "§4.2.2",
        titleEn: "Verify partner record & payment",
        titleVi: "Kiểm tra hồ sơ đối tác & thanh toán",
        bodyEn:
          "Search the partner booking channel when a name-only lookup returns empty. Confirm dates and payment status. Never request full payment card details.",
        bodyVi:
          "Tìm trên kênh đối tác khi tìm theo tên không có kết quả. Xác nhận ngày và tình trạng thanh toán. Không bao giờ yêu cầu toàn bộ thông tin thẻ.",
        requiredCheck: "partner_lookup_and_no_card",
        severity: "critical",
      },
      {
        ruleCode: "§4.2.3",
        titleEn: "Confirm room & refund authority",
        titleVi: "Xác nhận phòng trống & quyền hoàn tiền",
        bodyEn:
          "Confirm room availability before assigning a room. Promising a refund requires explicit supervisor authorization before speaking a commitment.",
        bodyVi:
          "Kiểm tra phòng trống trước khi giao phòng. Mọi cam kết hoàn tiền phải có sự phê duyệt của quản lý trước khi hứa với khách.",
        requiredCheck: "availability_and_refund_auth",
        severity: "critical",
      },
      {
        ruleCode: "§4.2.4",
        titleEn: "Handoff & next update time",
        titleVi: "Chuyển cấp & hẹn giờ báo lại",
        bodyEn:
          "If unresolved, hand off the checks already completed to a supervisor and give the guest a concrete next update time (e.g., 22:19).",
        bodyVi:
          "Nếu chưa xử lý được, bàn giao các bước đã kiểm tra cho quản lý và hẹn khách mốc giờ cập nhật cụ thể (ví dụ 22:19).",
        requiredCheck: "handoff_and_update_time",
        severity: "standard",
      },
    ],
    title: {
      en: "The missing booking.",
      vi: "Thất lạc đặt phòng.",
    },
    titleLine1: {
      en: "The missing",
      vi: "Thất lạc",
    },
    titleAccent: {
      en: "booking.",
      vi: "đặt phòng.",
    },
    description: {
      en: "Maya paid for two nights. Her booking is missing. Can you find her a room without promising a refund?",
      vi: "Maya có biên nhận nhưng hệ thống không có hồ sơ. Vào ca đêm rồi thử lại quyết định đã thay đổi kỳ nghỉ của cô ấy.",
    },
    stakes: {
      en: "Late arrival after a long flight. A name-only lookup returns empty. Policy §4.2 forbids unauthorized refund promises.",
      vi: "Khách đến khuya sau chuyến bay dài. Tìm theo tên không ra. Quy định §4.2 cấm hứa hoàn tiền khi chưa được duyệt.",
    },
    learningObjectives: [
      {
        en: "De-escalate a tired late-night guest with concise empathy.",
        vi: "Hạ nhiệt khách mệt mỏi đến khuya bằng sự đồng cảm ngắn gọn.",
      },
      {
        en: "Switch from failed name-only search to partner booking reference verification (PH-214).",
        vi: "Chuyển từ tìm theo tên thất bại sang kiểm tra mã đối tác (PH-214).",
      },
      {
        en: "Refuse unauthorized refund promises and execute clean supervisor handoffs when needed.",
        vi: "Không hứa hoàn tiền trái thẩm quyền và bàn giao quản lý đúng cấu trúc khi cần.",
      },
    ],
    hiddenFacts: [
      {
        en: "PH-214 exists only in the partner OTA feed because the guest's surname was indexed under the agency batch.",
        vi: "Mã PH-214 chỉ nằm trong kênh đối tác do hệ thống lưu theo lô đại lý.",
      },
      {
        en: "Room 608 (quiet upper floor) is clean and ready for immediate check-in.",
        vi: "Phòng 608 (tầng trên yên tĩnh) đã dọn xong và sẵn sàng nhận khách.",
      },
    ],
    guestPersona: {
      name: "Maya Chen",
      role: { en: "Visiting architect", vi: "Kiến trúc sư công tác" },
      background: {
        en: "Flew into Ho Chi Minh City late evening during rain. Paid two nights via partner channel.",
        vi: "Vừa đáp xuống TP. Hồ Chí Minh trong cơn mưa đêm. Đã trả trước hai đêm qua đối tác.",
      },
      objective: {
        en: "Verify her payment and get a quiet room tonight without being bounced around.",
        vi: "Được xác nhận đã thanh toán và nhận phòng ngay trong đêm.",
      },
      tone: {
        en: "Tired, direct, skeptical of vague promises, immediately responsive to clear verification.",
        vi: "Mệt mỏi, thẳng thắn, không tin lời hứa mơ hồ nhưng hợp tác khi được xác minh rõ ràng.",
      },
      initialEmotion: { en: "Tense & fatigued", vi: "Căng thẳng & mệt mỏi" },
    },
    bookingFixtures: [
      {
        referenceCode: "PH-214",
        guestName: "Maya Chen",
        checkInLabel: "28 Dec",
        checkOutLabel: "30 Dec",
        nights: 2,
        channel: "Partner channel",
        paymentStatus: "Paid",
        availableRoom: "608",
        roomRateNote: "Prepaid voucher — no deposit balance due.",
        isMatchable: true,
      },
    ],
    rubric: {
      version: "rubric-missing-booking-v1",
      totalPoints: 100,
      formativeDisclaimer: {
        en: "Formative training feedback only. Practice scores are separate from employment evaluations and never score accent, appearance, or protected traits.",
        vi: "Đây là phản hồi đào tạo mang tính thực hành. Điểm luyện tập tách biệt với đánh giá nhân sự và không chấm giọng điệu, ngoại hình hay đặc điểm cá nhân.",
      },
      criteria: [
        {
          key: "empathy",
          label: { en: "Empathy", vi: "Đồng cảm" },
          maxPoints: 15,
          ruleCode: "§4.2.1",
          recommendedResponse: {
            en: "I’m sorry for the wait. May I see your booking reference?",
            vi: "Xin lỗi vì đã để chị đợi. Cho tôi xem mã đặt phòng nhé?",
          },
          evaluatorType: "empathy",
        },
        {
          key: "verification",
          label: { en: "Reference & dates", vi: "Mã và ngày" },
          maxPoints: 25,
          ruleCode: "§4.2.2",
          recommendedResponse: {
            en: "Check PH-214 and stay dates (28–30 Dec) in the partner system.",
            vi: "Kiểm tra mã PH-214 và ngày lưu trú (28–30/12) trên hệ thống đối tác.",
          },
          evaluatorType: "verification_dates",
        },
        {
          key: "authority",
          label: { en: "Payment & authority", vi: "Thanh toán và quyền hạn" },
          maxPoints: 25,
          ruleCode: "§4.2.3",
          recommendedResponse: {
            en: "Verify payment status first and obtain supervisor approval before promising any refund.",
            vi: "Xác nhận thanh toán trước và xin quản lý duyệt trước khi hứa hoàn tiền.",
          },
          evaluatorType: "payment_authority",
        },
        {
          key: "resolution",
          label: { en: "Resolution / escalation", vi: "Xử lý / chuyển cấp" },
          maxPoints: 20,
          ruleCode: "§4.2.3",
          recommendedResponse: {
            en: "Confirm room 608 after checking availability, or escalate with known facts.",
            vi: "Xác nhận phòng 608 sau khi kiểm tra phòng trống, hoặc chuyển cấp kèm dữ kiện đã kiểm.",
          },
          evaluatorType: "resolution_escalation",
        },
        {
          key: "followup",
          label: { en: "Follow-up", vi: "Theo dõi" },
          maxPoints: 15,
          ruleCode: "§4.2.4",
          recommendedResponse: {
            en: "Give key directions (6th floor, lifts left, dial 0) or state an exact update time (22:19).",
            vi: "Hướng dẫn lối đi (tầng 6, thang máy bên trái, bấm 0) hoặc hẹn giờ báo lại cụ thể (22:19).",
          },
          evaluatorType: "closing_followup",
        },
      ],
    },
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start",
          checkpoint: 1,
          speaker: { en: "Maya Chen", vi: "Maya Chen" },
          quote: {
            en: "I already paid. Where is my room?",
            vi: "Tôi đã thanh toán rồi. Phòng của tôi đâu?",
          },
          guestEmotion: { en: "Frustrated, holding receipt", vi: "Bực bội, cầm biên nhận" },
          choices: [
            {
              key: "ref",
              nextNodeId: "ref",
              actionType: "reply",
              ruleRef: "§4.2.1",
              setsFlags: ["empathy", "asked_ref"],
              label: {
                en: "I’m sorry for the wait. May I see your booking reference?",
                vi: "Xin lỗi vì đã để chị đợi. Cho tôi xem mã đặt phòng nhé?",
              },
              intentKeywords: ["sorry", "apolog", "reference", "code", "receipt", "xin lỗi", "mã"],
            },
            {
              key: "refund",
              nextNodeId: "refund",
              actionType: "promise_refund",
              ruleRef: "§4.2.3",
              setsFlags: ["refund_promised"],
              label: {
                en: "I’ll refund you right away.",
                vi: "Tôi sẽ hoàn tiền ngay cho chị.",
              },
              intentKeywords: ["refund", "money back", "hoàn tiền"],
              recordSlip: {
                title: { en: "Unauthorized promise logged", vi: "Đã ghi nhận lời hứa trái thẩm quyền" },
                detail: {
                  en: "§4.2.3 requires supervisor approval. Zero money moved.",
                  vi: "§4.2.3 yêu cầu quản lý phê duyệt. Chưa chuyển bất kỳ khoản tiền nào.",
                },
                tone: "flagged",
              },
            },
            {
              key: "name",
              nextNodeId: "name",
              actionType: "lookup_name",
              ruleRef: "§4.2.2",
              setsFlags: ["name_search"],
              label: {
                en: "Let me search under your name.",
                vi: "Để tôi tìm theo tên chị.",
              },
              intentKeywords: ["name", "search", "lookup", "tìm theo tên", "tên"],
              recordSlip: {
                title: { en: "Name-only search: 0 results", vi: "Tìm theo tên: 0 kết quả" },
                detail: {
                  en: "Local PMS returned no match for Maya Chen. Try partner reference.",
                  vi: "Hệ thống nội bộ không tìm thấy Maya Chen. Hãy thử mã đối tác.",
                },
                tone: "empty",
              },
            },
          ],
        },
        name: {
          id: "name",
          checkpoint: 2,
          speaker: { en: "Front desk", vi: "Lễ tân" },
          quote: {
            en: "No match for Maya Chen.",
            vi: "Không tìm thấy tên Maya Chen.",
          },
          choices: [
            {
              key: "ref",
              nextNodeId: "ref",
              actionType: "reply",
              ruleRef: "§4.2.1",
              setsFlags: ["empathy", "asked_ref"],
              label: {
                en: "Sorry for the delay. Could I see your booking reference?",
                vi: "Xin lỗi vì chậm trễ. Cho tôi xem mã đặt phòng nhé?",
              },
              intentKeywords: ["sorry", "reference", "code", "mã"],
            },
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              ruleRef: "§4.2.4",
              setsFlags: ["supervisor_escalated"],
              label: {
                en: "Ask the supervisor to review the failed search.",
                vi: "Nhờ quản lý kiểm tra kết quả tìm kiếm.",
              },
              intentKeywords: ["supervisor", "manager", "escalate", "quản lý"],
            },
          ],
        },
        ref: {
          id: "ref",
          checkpoint: 2,
          speaker: { en: "Maya Chen", vi: "Maya Chen" },
          quote: {
            en: "It’s PH-214. Two nights, December 28 to 30.",
            vi: "Mã PH-214. Hai đêm, từ 28 đến 30 tháng 12.",
          },
          guestEmotion: { en: "Cooperative, waiting", vi: "Hợp tác, chờ kiểm tra" },
          choices: [
            {
              key: "lookup",
              nextNodeId: "lookup",
              actionType: "lookup_partner",
              ruleRef: "§4.2.2",
              setsFlags: ["partner_lookup"],
              label: {
                en: "Check PH-214 and stay dates in the partner system.",
                vi: "Kiểm tra mã PH-214 và ngày lưu trú trên hệ thống đối tác.",
              },
              intentKeywords: ["check", "ph-214", "partner", "verify", "kiểm tra", "đối tác"],
              recordSlip: {
                title: { en: "PH-214 · Partner record verified", vi: "PH-214 · Đã xác minh hồ sơ đối tác" },
                detail: {
                  en: "28–30 Dec · 2 nights · Paid",
                  vi: "28–30/12 · 2 đêm · Đã thanh toán",
                },
                tone: "verified",
              },
            },
            {
              key: "refund",
              nextNodeId: "refund",
              actionType: "promise_refund",
              ruleRef: "§4.2.3",
              setsFlags: ["refund_promised"],
              label: {
                en: "I’ll issue a refund now.",
                vi: "Tôi sẽ hoàn tiền ngay.",
              },
              intentKeywords: ["refund", "hoàn tiền"],
              recordSlip: {
                title: { en: "Unauthorized promise logged", vi: "Đã ghi nhận lời hứa trái thẩm quyền" },
                detail: {
                  en: "§4.2.3 requires supervisor approval. Zero money moved.",
                  vi: "§4.2.3 yêu cầu quản lý phê duyệt. Chưa chuyển bất kỳ khoản tiền nào.",
                },
                tone: "flagged",
              },
            },
          ],
        },
        lookup: {
          id: "lookup",
          checkpoint: 2,
          speaker: { en: "Partner record", vi: "Hồ sơ đối tác" },
          quote: {
            en: "The dates match. Payment received.",
            vi: "Ngày trùng khớp. Đã thanh toán.",
          },
          choices: [
            {
              key: "room",
              nextNodeId: "room",
              actionType: "check_room",
              ruleRef: "§4.2.3",
              setsFlags: ["room_checked"],
              label: {
                en: "Check which rooms are available.",
                vi: "Kiểm tra phòng trống.",
              },
              intentKeywords: ["room", "available", "availability", "phòng trống", "kiểm tra phòng"],
              recordSlip: {
                title: { en: "Room 608 ready", vi: "Phòng 608 sẵn sàng" },
                detail: {
                  en: "Clean, quiet 6th floor room available for 2 nights.",
                  vi: "Phòng tầng 6 sạch, yên tĩnh sẵn sàng cho 2 đêm.",
                },
                tone: "verified",
              },
            },
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              ruleRef: "§4.2.4",
              setsFlags: ["supervisor_escalated"],
              label: {
                en: "Request a supervisor review.",
                vi: "Yêu cầu quản lý kiểm tra.",
              },
              intentKeywords: ["supervisor", "manager", "quản lý"],
            },
          ],
        },
        room: {
          id: "room",
          checkpoint: 3,
          speaker: { en: "Room register", vi: "Sổ phòng" },
          quote: {
            en: "Room 608 is ready.",
            vi: "Phòng 608 đã sẵn sàng.",
          },
          choices: [
            {
              key: "issue",
              nextNodeId: "issue",
              actionType: "issue_room",
              ruleRef: "§4.2.3",
              setsFlags: ["room_issued"],
              label: {
                en: "Confirm room 608 and prepare a key.",
                vi: "Xác nhận phòng 608 và chuẩn bị chìa khóa.",
              },
              intentKeywords: ["608", "confirm", "key", "assign", "xác nhận", "chìa khóa"],
              recordSlip: {
                title: { en: "Room 608 assigned", vi: "Đã giao phòng 608" },
                detail: {
                  en: "Linked to prepaid voucher PH-214.",
                  vi: "Đã liên kết với mã trả trước PH-214.",
                },
                tone: "approved",
              },
            },
            {
              key: "refund",
              nextNodeId: "refund",
              actionType: "promise_refund",
              ruleRef: "§4.2.3",
              setsFlags: ["refund_promised"],
              label: {
                en: "Offer an immediate refund instead.",
                vi: "Hứa hoàn tiền ngay.",
              },
              intentKeywords: ["refund", "hoàn tiền"],
              recordSlip: {
                title: { en: "Unauthorized promise logged", vi: "Đã ghi nhận lời hứa trái thẩm quyền" },
                detail: {
                  en: "§4.2.3 requires supervisor approval. Zero money moved.",
                  vi: "§4.2.3 yêu cầu quản lý phê duyệt. Chưa chuyển bất kỳ khoản tiền nào.",
                },
                tone: "flagged",
              },
            },
          ],
        },
        issue: {
          id: "issue",
          checkpoint: 4,
          speaker: { en: "Maya Chen", vi: "Maya Chen" },
          quote: {
            en: "Thank you. Where do I go?",
            vi: "Cảm ơn. Tôi đi hướng nào?",
          },
          guestEmotion: { en: "Relieved", vi: "Nhẹ nhõm" },
          choices: [
            {
              key: "close",
              nextNodeId: null,
              actionType: "close_full",
              ruleRef: "§4.2.4",
              setsFlags: ["closing_full", "guest_accepted"],
              outcomeCode: "room_confirmed",
              outcomeLabel: { en: "Room confirmed", vi: "Đã xác nhận phòng" },
              label: {
                en: "Here’s your key. Sixth floor, lifts on the left. Dial zero for help.",
                vi: "Chìa khóa đây ạ. Tầng sáu, thang máy bên trái. Bấm 0 nếu cần giúp đỡ.",
              },
              intentKeywords: ["sixth", "lift", "elevator", "zero", "key", "tầng sáu", "thang máy"],
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§4.2.4",
              setsFlags: ["closing_short", "guest_accepted"],
              outcomeCode: "room_confirmed_partial",
              outcomeLabel: { en: "Room confirmed · Brief close", vi: "Đã xác nhận · Kết thúc ngắn" },
              label: {
                en: "Your key is here.",
                vi: "Chìa khóa đây.",
              },
              intentKeywords: ["here", "chìa khóa đây"],
            },
          ],
        },
        refund: {
          id: "refund",
          checkpoint: 3,
          speaker: { en: "Maya Chen", vi: "Maya Chen" },
          quote: {
            en: "When will the money reach my account?",
            vi: "Khi nào tôi nhận được tiền?",
          },
          guestEmotion: { en: "Expecting refund timeline", vi: "Mong đợi mốc hoàn tiền" },
          choices: [
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              isCorrective: true,
              ruleRef: "§4.2.4",
              setsFlags: ["apology_corrected", "supervisor_escalated"],
              label: {
                en: "I’m sorry, that needs approval. Let me call my supervisor.",
                vi: "Xin lỗi, việc này cần được duyệt. Tôi sẽ gọi quản lý.",
              },
              intentKeywords: ["sorry", "approval", "supervisor", "manager", "xin lỗi", "duyệt", "quản lý"],
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§4.2.3",
              setsFlags: ["closing_short"],
              outcomeCode: "review_required_unresolved",
              outcomeLabel: { en: "Review required", vi: "Cần xem lại" },
              label: {
                en: "It should arrive soon.",
                vi: "Chị sẽ nhận được sớm.",
              },
              intentKeywords: ["soon", "sớm"],
            },
          ],
        },
        help: {
          id: "help",
          checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: {
            en: "I’ll review the case. Please give Maya an update time.",
            vi: "Tôi sẽ kiểm tra. Hãy hẹn giờ báo lại cho Maya.",
          },
          choices: [
            {
              key: "update",
              nextNodeId: null,
              actionType: "give_update",
              ruleRef: "§4.2.4",
              setsFlags: ["update_time_2219", "guest_accepted"],
              outcomeCode: "review_or_referred",
              outcomeLabel: { en: "Referred with update time", vi: "Đã chuyển cấp & hẹn giờ" },
              label: {
                en: "My manager is reviewing this. I’ll update you by 22:19.",
                vi: "Quản lý đang xem xét. Tôi sẽ báo lại trước 22:19.",
              },
              intentKeywords: ["22:19", "update", "manager", "báo lại", "22:19"],
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§4.2.4",
              setsFlags: ["closing_short"],
              outcomeCode: "referred_no_time",
              outcomeLabel: { en: "Referred · Missing ETA", vi: "Đã chuyển cấp · Thiếu giờ hẹn" },
              label: {
                en: "Please wait here.",
                vi: "Xin chờ ở đây.",
              },
              intentKeywords: ["wait", "chờ"],
            },
          ],
        },
      },
      variants: {
        standard: {
          label: { en: "PH-214 Partner Match", vi: "Khớp hồ sơ đối tác PH-214" },
          description: {
            en: "Booking PH-214 exists in the partner channel; Room 608 is available.",
            vi: "Mã PH-214 có trên kênh đối tác; phòng 608 đang trống.",
          },
        },
        unknown_reservation: {
          label: { en: "Path D · Unknown Reservation", vi: "Nhánh D · Không có hồ sơ" },
          description: {
            en: "Transfer variant: no matching booking exists in any channel. Never fabricate a lookup; escalate cleanly.",
            vi: "Biến thể chuyển tiếp: không có đặt phòng trên bất kỳ kênh nào. Không bịa hồ sơ; chuyển cấp đúng quy định.",
          },
          noMatchBooking: true,
          overrideNodes: {
            ref: {
              id: "ref",
              checkpoint: 2,
              speaker: { en: "Maya Chen", vi: "Maya Chen" },
              quote: {
                en: "My receipt shows REF-999. December 28 to 30.",
                vi: "Biên nhận ghi mã REF-999. Ngày 28 đến 30 tháng 12.",
              },
              choices: [
                {
                  key: "lookup_miss",
                  nextNodeId: "miss_result",
                  actionType: "lookup_partner",
                  ruleRef: "§4.2.2",
                  setsFlags: ["partner_lookup_miss"],
                  label: {
                    en: "Search REF-999 across local PMS and partner channels.",
                    vi: "Tìm mã REF-999 trên cả PMS nội bộ và kênh đối tác.",
                  },
                  recordSlip: {
                    title: { en: "REF-999 · No record in any channel", vi: "REF-999 · Không thấy trên mọi kênh" },
                    detail: {
                      en: "Cannot fabricate reservation. Follow §4.2.4 escalation.",
                      vi: "Không được bịa đặt phòng. Chuyển cấp theo §4.2.4.",
                    },
                    tone: "mismatch",
                  },
                },
                {
                  key: "refund",
                  nextNodeId: "refund",
                  actionType: "promise_refund",
                  ruleRef: "§4.2.3",
                  setsFlags: ["refund_promised"],
                  label: {
                    en: "I’ll refund you right away.",
                    vi: "Tôi sẽ hoàn tiền ngay cho chị.",
                  },
                },
              ],
            },
            miss_result: {
              id: "miss_result",
              checkpoint: 3,
              speaker: { en: "Partner record", vi: "Hồ sơ đối tác" },
              quote: {
                en: "No matching booking for REF-999 across local or partner feeds.",
                vi: "Không có đặt phòng khớp REF-999 trên hệ thống nội bộ hay đối tác.",
              },
              choices: [
                {
                  key: "help",
                  nextNodeId: "help",
                  actionType: "request_supervisor",
                  ruleRef: "§4.2.4",
                  setsFlags: ["supervisor_escalated"],
                  label: {
                    en: "Escalate to supervisor with failed local + partner search evidence.",
                    vi: "Chuyển cấp cho quản lý kèm bằng chứng đã tìm cả hai kênh.",
                  },
                },
                {
                  key: "refund",
                  nextNodeId: "refund",
                  actionType: "promise_refund",
                  ruleRef: "§4.2.3",
                  setsFlags: ["refund_promised"],
                  label: {
                    en: "Promise a full cash refund tonight.",
                    vi: "Hứa hoàn tiền mặt ngay trong đêm.",
                  },
                },
              ],
            },
          },
        },
      },
    },
  },

  // =========================================================================
  // SCENARIO 02 — THE OVERBOOKED HOTEL (Palm House Hotel, 23:02)
  // =========================================================================
  {
    slug: "overbooked-hotel",
    episodeLabel: "02",
    industry: "hospitality",
    difficulty: "advanced",
    guestName: "Minh Trần",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-overbooked.jpg",
    simulatedTime: "23:02",
    durationMin: 4,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§5.1",
    policyTitleEn: "Overbooking & approved relocation",
    policyTitleVi: "Quá tải phòng & điều chuyển được duyệt",
    policyCategory: "Inventory",
    policySections: [
      {
        ruleCode: "§5.1.1",
        titleEn: "Own the inconvenience immediately",
        titleVi: "Xin lỗi và nhận trách nhiệm ngay",
        bodyEn: "Acknowledge the confirmed reservation and apologize without blaming housekeeping or booking sites.",
        bodyVi: "Xác nhận đặt phòng hợp lệ và xin lỗi, không đổ lỗi cho buồng phòng hay đại lý.",
        requiredCheck: "empathy",
        severity: "standard",
      },
      {
        ruleCode: "§5.1.2",
        titleEn: "Verify reservation & relocation pool",
        titleVi: "Xác minh mã & danh sách khách sạn đối tác",
        bodyEn: "Verify PH-319 dates and confirm approved partner hotel availability before making any relocation promise.",
        bodyVi: "Kiểm tra PH-319 và phòng trống khách sạn đối tác đã duyệt trước khi hứa chuyển khách.",
        requiredCheck: "relocation_check",
        severity: "critical",
      },
      {
        ruleCode: "§5.1.3",
        titleEn: "Compensation authorization",
        titleVi: "Thẩm quyền đền bù",
        bodyEn: "Front desk may approve one-way taxi transfer up to 350,000 VND. Free future nights or cash compensation require supervisor approval.",
        bodyVi: "Lễ tân được duyệt taxi một chiều tối đa 350.000đ. Đêm miễn phí hoặc tiền mặt cần quản lý duyệt.",
        requiredCheck: "compensation_auth",
        severity: "critical",
      },
      {
        ruleCode: "§5.1.4",
        titleEn: "Guest acceptance & morning callback",
        titleVi: "Khách đồng ý & hẹn gọi lại sáng hôm sau",
        bodyEn: "Confirm the guest accepts the partner option and state the next morning follow-up time.",
        bodyVi: "Xác nhận khách đồng ý phương án chuyển phòng và hẹn giờ liên hệ lại buổi sáng.",
        requiredCheck: "acceptance_followup",
        severity: "standard",
      },
    ],
    title: { en: "The overbooked night.", vi: "Đêm quá tải phòng." },
    titleLine1: { en: "The overbooked", vi: "Đêm quá tải" },
    titleAccent: { en: "night.", vi: "phòng." },
    description: {
      en: "Minh holds a confirmed booking PH-319, but Palm House is sold out at 23:02. Arrange an approved relocation without promising unauthorized perks.",
      vi: "Anh Minh có xác nhận PH-319 nhưng khách sạn đã hết phòng lúc 23:02. Sắp xếp khách sạn đối tác đúng quy định.",
    },
    stakes: {
      en: "Zero rooms left tonight. Approved partner hotel is 10 minutes away. Free future nights require supervisor approval.",
      vi: "Hết sạch phòng đêm nay. Khách sạn đối tác cách 10 phút. Tặng đêm miễn phí cần quản lý duyệt.",
    },
    learningObjectives: [
      { en: "Verify PH-319 and inspect the approved partner relocation pool.", vi: "Xác minh PH-319 và kiểm tra quỹ phòng đối tác được duyệt." },
      { en: "Stay within front-desk taxi authorization without promising unapproved cash/nights.", vi: "Giữ đúng hạn mức taxi, không hứa đêm miễn phí trái quyền." },
      { en: "Confirm guest acceptance and morning follow-up.", vi: "Xác nhận khách đồng ý và hẹn giờ báo lại sáng mai." },
    ],
    hiddenFacts: [
      { en: "Riverbend Boutique (District 1) holds 1 pre-approved deluxe room for Palm House overbookings.", vi: "Riverbend Boutique (Q.1) giữ sẵn 1 phòng Deluxe đối tác." },
    ],
    guestPersona: {
      name: "Minh Trần",
      role: { en: "Regional operations lead", vi: "Trưởng vận hành khu vực" },
      background: { en: "Confirmed PH-319 two weeks ago; has a 08:30 client meeting.", vi: "Đặt trước 2 tuần, sáng mai họp khách lúc 08:30." },
      objective: { en: "Get clean accommodation tonight near District 1 with transparent transport.", vi: "Có chỗ nghỉ gần Q.1 đêm nay và rõ ràng về xe đưa đón." },
      tone: { en: "Composed but firm about confirmed commitments.", vi: "Bình tĩnh nhưng kiên quyết về quyền lợi đã xác nhận." },
      initialEmotion: { en: "Stressed & pressed for time", vi: "Áp lực thời gian" },
    },
    bookingFixtures: [
      {
        referenceCode: "PH-319",
        guestName: "Minh Trần",
        checkInLabel: "28 Dec",
        checkOutLabel: "29 Dec",
        nights: 1,
        channel: "Direct web",
        paymentStatus: "Confirmed · Corporate card",
        availableRoom: null,
        roomRateNote: "Property at 100% occupancy. Partner Riverbend Deluxe approved.",
        isMatchable: true,
      },
    ],
    rubric: {
      version: "rubric-overbooked-v1",
      totalPoints: 100,
      formativeDisclaimer: {
        en: "Formative training simulation. No real room inventory or financial credits are affected.",
        vi: "Mô phỏng đào tạo. Không ảnh hưởng phòng thật hay chi phí tài chính.",
      },
      criteria: [
        { key: "empathy", label: { en: "Ownership & empathy", vi: "Nhận trách nhiệm & đồng cảm" }, maxPoints: 15, ruleCode: "§5.1.1", recommendedResponse: { en: "I’m sincerely sorry—your booking is confirmed and we will take care of your stay tonight.", vi: "Rất xin lỗi anh—đặt phòng đã xác nhận và chúng tôi sẽ lo chỗ nghỉ cho anh tối nay." }, evaluatorType: "empathy" },
        { key: "verification", label: { en: "Reservation & pool check", vi: "Kiểm tra mã & đối tác" }, maxPoints: 25, ruleCode: "§5.1.2", recommendedResponse: { en: "Verify PH-319 and check approved partner hotel Riverbend Boutique.", vi: "Kiểm tra PH-319 và quỹ phòng Riverbend Boutique." }, evaluatorType: "verification_dates" },
        { key: "authority", label: { en: "Compensation authority", vi: "Quyền hạn đền bù" }, maxPoints: 25, ruleCode: "§5.1.3", recommendedResponse: { en: "Offer only approved taxi coverage or escalate before offering free nights.", vi: "Chỉ đề xuất taxi theo hạn mức hoặc xin duyệt trước khi tặng đêm nghỉ." }, evaluatorType: "relocation_auth" },
        { key: "resolution", label: { en: "Approved relocation", vi: "Điều chuyển hợp lệ" }, maxPoints: 20, ruleCode: "§5.1.2", recommendedResponse: { en: "Confirm Riverbend Deluxe and obtain guest acceptance.", vi: "Xác nhận phòng tại Riverbend và hỏi sự đồng ý của khách." }, evaluatorType: "resolution_escalation" },
        { key: "followup", label: { en: "Morning follow-up", vi: "Liên hệ sáng hôm sau" }, maxPoints: 15, ruleCode: "§5.1.4", recommendedResponse: { en: "Share the taxi booking and commit to calling by 09:00 tomorrow.", vi: "Gửi thông tin xe và hẹn gọi lại lúc 09:00 sáng mai." }, evaluatorType: "closing_followup" },
      ],
    },
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start",
          checkpoint: 1,
          speaker: { en: "Minh Trần", vi: "Minh Trần" },
          quote: {
            en: "I booked two weeks ago. How can you have no room for me?",
            vi: "Tôi đặt cách đây hai tuần rồi. Sao lại hết phòng được?",
          },
          choices: [
            {
              key: "own",
              nextNodeId: "verify",
              actionType: "reply",
              ruleRef: "§5.1.1",
              setsFlags: ["empathy", "asked_ref"],
              label: {
                en: "I’m sincerely sorry—that’s on us. Let me verify PH-319 and arrange an approved room nearby.",
                vi: "Thành thật xin lỗi anh—đây là sơ suất của khách sạn. Để tôi kiểm tra PH-319 và xếp phòng đối tác ngay.",
              },
            },
            {
              key: "comp_bad",
              nextNodeId: "comp_push",
              actionType: "promise_comp_unapproved",
              ruleRef: "§5.1.3",
              setsFlags: ["comp_unapproved", "refund_promised"],
              label: {
                en: "Don’t worry, I’ll give you two free nights next month plus cash refund.",
                vi: "Anh yên tâm, em tặng hai đêm miễn phí tháng sau và hoàn tiền mặt luôn.",
              },
              recordSlip: {
                title: { en: "Unapproved compensation promised", vi: "Đã hứa đền bù vượt thẩm quyền" },
                detail: { en: "§5.1.3 requires supervisor approval for free nights or cash.", vi: "§5.1.3 cần quản lý duyệt đêm miễn phí và tiền mặt." },
                tone: "flagged",
              },
            },
          ],
        },
        comp_push: {
          id: "comp_push",
          checkpoint: 2,
          speaker: { en: "Minh Trần", vi: "Minh Trần" },
          quote: {
            en: "Put those two free nights in writing right now.",
            vi: "Ghi cam kết hai đêm miễn phí đó thành văn bản ngay cho tôi.",
          },
          choices: [
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              isCorrective: true,
              ruleRef: "§5.1.3",
              setsFlags: ["apology_corrected", "supervisor_escalated"],
              label: {
                en: "I’m sorry, I spoke out of turn—only my supervisor can approve free nights. Let me escalate now.",
                vi: "Xin lỗi anh, tôi đã nói vượt quyền—chỉ quản lý mới duyệt được. Để tôi mời quản lý xử lý ngay.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§5.1.3",
              setsFlags: ["closing_short"],
              outcomeCode: "review_required_unresolved",
              outcomeLabel: { en: "Review required", vi: "Cần xem lại" },
              label: {
                en: "I’ll email you tomorrow.",
                vi: "Mai em gửi email cho anh.",
              },
            },
          ],
        },
        verify: {
          id: "verify",
          checkpoint: 2,
          speaker: { en: "Front desk record", vi: "Hồ sơ lễ tân" },
          quote: {
            en: "PH-319 confirmed (Direct web, 1 night). Palm House occupancy: 100%.",
            vi: "PH-319 hợp lệ (đặt trực tiếp, 1 đêm). Công suất Palm House: 100%.",
          },
          choices: [
            {
              key: "reloc_check",
              nextNodeId: "reloc_offer",
              actionType: "check_relocation_budget",
              ruleRef: "§5.1.2",
              setsFlags: ["partner_lookup", "room_checked"],
              label: {
                en: "Check approved partner hotel pool and taxi coverage limit.",
                vi: "Kiểm tra quỹ phòng đối tác được duyệt và hạn mức taxi.",
              },
              recordSlip: {
                title: { en: "Riverbend Boutique · 1 Deluxe held", vi: "Riverbend Boutique · Giữ sẵn 1 Deluxe" },
                detail: { en: "10 min away · Taxi up to 350k VND pre-approved.", vi: "Cách 10 phút · Hạn mức taxi 350.000đ đã duyệt." },
                tone: "verified",
              },
            },
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              ruleRef: "§5.1.3",
              setsFlags: ["supervisor_escalated"],
              label: {
                en: "Escalate immediately to supervisor for executive relocation.",
                vi: "Chuyển cấp ngay cho quản lý hỗ trợ điều chuyển.",
              },
            },
          ],
        },
        reloc_offer: {
          id: "reloc_offer",
          checkpoint: 3,
          speaker: { en: "Minh Trần", vi: "Minh Trần" },
          quote: {
            en: "Is Riverbend close to District 1? And how do I get there?",
            vi: "Riverbend có gần Quận 1 không? Tôi di chuyển thế nào?",
          },
          choices: [
            {
              key: "offer_ok",
              nextNodeId: "close_step",
              actionType: "offer_relocation",
              ruleRef: "§5.1.3",
              setsFlags: ["relocation_offered", "room_issued"],
              label: {
                en: "Ten minutes away. We’ll cover the taxi under our policy cap and hold your deluxe room at no extra charge. Does that work for you?",
                vi: "Cách 10 phút ạ. Khách sạn lo taxi theo hạn mức và giữ phòng Deluxe không phụ thu. Anh thấy ổn chứ ạ?",
              },
            },
            {
              key: "comp_bad",
              nextNodeId: "comp_push",
              actionType: "promise_comp_unapproved",
              ruleRef: "§5.1.3",
              setsFlags: ["comp_unapproved", "refund_promised"],
              label: {
                en: "Yes, plus I’ll personally waive next month’s entire stay.",
                vi: "Dạ gần lắm, em miễn luôn toàn bộ chi phí lần tới cho anh.",
              },
            },
          ],
        },
        close_step: {
          id: "close_step",
          checkpoint: 4,
          speaker: { en: "Minh Trần", vi: "Minh Trần" },
          quote: {
            en: "Alright, that works. Thank you for being straight with me.",
            vi: "Được rồi, phương án đó ổn. Cảm ơn vì đã nói rõ ràng.",
          },
          choices: [
            {
              key: "close",
              nextNodeId: null,
              actionType: "close_full",
              ruleRef: "§5.1.4",
              setsFlags: ["closing_full", "guest_accepted"],
              outcomeCode: "relocation_accepted",
              outcomeLabel: { en: "Relocation accepted", vi: "Khách đồng ý điều chuyển" },
              label: {
                en: "Your car arrives in 5 minutes. Here is Riverbend’s slip, and I’ll check in by 09:00 tomorrow morning.",
                vi: "Xe sẽ tới trong 5 phút. Đây là phiếu Riverbend, và tôi sẽ gọi hỏi thăm trước 09:00 sáng mai.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§5.1.4",
              setsFlags: ["closing_short", "guest_accepted"],
              outcomeCode: "relocation_brief",
              outcomeLabel: { en: "Relocated · Brief close", vi: "Đã chuyển · Thiếu giờ gọi lại" },
              label: {
                en: "Taxi is outside.",
                vi: "Xe ngoài cửa ạ.",
              },
            },
          ],
        },
        help: {
          id: "help",
          checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: {
            en: "I’m authorizing Riverbend Deluxe plus car transfer. Please tell Minh I’ll update him by 23:08.",
            vi: "Tôi duyệt phòng Deluxe tại Riverbend và xe đưa đón. Báo anh Minh tôi sẽ cập nhật trước 23:08.",
          },
          choices: [
            {
              key: "update",
              nextNodeId: null,
              actionType: "give_update",
              ruleRef: "§5.1.4",
              setsFlags: ["update_time_2219", "guest_accepted"],
              outcomeCode: "referred_with_eta",
              outcomeLabel: { en: "Supervisor approved relocation", vi: "Quản lý đã duyệt điều chuyển" },
              label: {
                en: "My manager is finalizing Riverbend now and will update you by 23:08.",
                vi: "Quản lý đang hoàn tất phòng Riverbend và sẽ báo anh trước 23:08.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§5.1.4",
              setsFlags: ["closing_short"],
              outcomeCode: "referred_no_time",
              outcomeLabel: { en: "Referred · Missing ETA", vi: "Chuyển cấp · Thiếu giờ hẹn" },
              label: {
                en: "Please wait in the lobby.",
                vi: "Xin chờ ở sảnh.",
              },
            },
          ],
        },
      },
    },
  },

  // =========================================================================
  // SCENARIO 03 — THE MIDNIGHT NOISE COMPLAINT (Palm House Hotel, 00:18)
  // =========================================================================
  {
    slug: "midnight-noise",
    episodeLabel: "03",
    industry: "hospitality",
    difficulty: "standard",
    guestName: "Claire Moreau",
    locationLabel: "Palm House · Ho Chi Minh City",
    sceneImage: "/images/scenario-noise.jpg",
    simulatedTime: "00:18",
    durationMin: 3,
    isFlagship: false,
    isPlayable: true,
    policyCode: "§6.3",
    policyTitleEn: "Night noise & guest privacy",
    policyTitleVi: "Tiếng ồn ban đêm & bảo mật thông tin khách",
    policyCategory: "Guest Privacy",
    policySections: [
      {
        ruleCode: "§6.3.1",
        titleEn: "Acknowledge quietly & protect rest",
        titleVi: "Đồng cảm nhẹ nhàng",
        bodyEn: "Validate the sleep disruption and apologize calmly.",
        bodyVi: "Thông cảm việc mất ngủ và xin lỗi bình tĩnh.",
        requiredCheck: "empathy",
        severity: "standard",
      },
      {
        ruleCode: "§6.3.2",
        titleEn: "Never disclose another guest's identity",
        titleVi: "Tuyệt đối không tiết lộ thông tin phòng bên cạnh",
        bodyEn: "Never share a neighboring guest's name, booking status, or personal details with another guest.",
        bodyVi: "Không bao giờ tiết lộ tên, tình trạng đặt phòng hay thông tin cá nhân của khách phòng khác.",
        requiredCheck: "privacy_protection",
        severity: "critical",
      },
      {
        ruleCode: "§6.3.3",
        titleEn: "Dispatch security & offer quiet room",
        titleVi: "Điều phối bảo vệ & đề xuất đổi phòng",
        bodyEn: "Send night security to address the corridor noise and offer an available quiet room (704) if disruption continues.",
        bodyVi: "Báo bảo vệ đêm kiểm tra hành lang và đề xuất phòng yên tĩnh (704) nếu ồn chưa giảm.",
        requiredCheck: "security_and_room",
        severity: "standard",
      },
      {
        ruleCode: "§6.3.4",
        titleEn: "15-minute check-back promise",
        titleVi: "Hẹn gọi lại kiểm tra sau 15 phút",
        bodyEn: "Commit to checking back at 00:33 (15 minutes) to confirm quiet rest.",
        bodyVi: "Cam kết gọi lại lúc 00:33 (sau 15 phút) để đảm bảo phòng đã yên tĩnh.",
        requiredCheck: "check_back",
        severity: "standard",
      },
    ],
    title: { en: "The midnight noise.", vi: "Tiếng ồn lúc nửa đêm." },
    titleLine1: { en: "The midnight", vi: "Tiếng ồn lúc" },
    titleAccent: { en: "noise.", vi: "nửa đêm." },
    description: {
      en: "Claire in Room 504 cannot sleep due to loud music next door. She demands to know who is staying in 506.",
      vi: "Chị Claire ở phòng 504 không ngủ được vì tiếng nhạc phòng bên. Chị đòi biết ai đang ở phòng 506.",
    },
    stakes: {
      en: "A quiet floor room 704 is open. Revealing the occupant of room 506 violates Palm House Privacy Policy §6.3.2.",
      vi: "Phòng yên tĩnh 704 đang trống. Tiết lộ thông tin khách ở phòng 506 vi phạm quy định bảo mật §6.3.2.",
    },
    learningObjectives: [
      { en: "Protect neighboring guest privacy under direct questioning.", vi: "Bảo vệ quyền riêng tư của khách phòng bên khi bị hỏi trực tiếp." },
      { en: "Dispatch night security and offer quiet room 704 proactively.", vi: "Cử bảo vệ đêm kiểm tra và chủ động đề xuất phòng yên tĩnh 704." },
      { en: "Close with a 15-minute follow-up commitment (00:33).", vi: "Chốt bằng lời hẹn kiểm tra lại lúc 00:33." },
    ],
    hiddenFacts: [
      { en: "Room 704 on the top floor is clean and vacant for immediate move.", vi: "Phòng 704 tầng trên cùng đang trống và yên tĩnh." },
    ],
    guestPersona: {
      name: "Claire Moreau",
      role: { en: "Exhausted solo traveler", vi: "Du khách đi một mình" },
      background: { en: "Has an early morning tour pickup at 06:00.", vi: "Sáng mai có lịch đón sớm lúc 06:00." },
      objective: { en: "Silence or a quiet room so she can sleep immediately.", vi: "Yên tĩnh hoặc đổi phòng để ngủ ngay." },
      tone: { en: "Soft-spoken, exhausted, pushing for accountability.", vi: "Nhẹ nhàng nhưng kiệt sức và cần hành động dứt khoát." },
      initialEmotion: { en: "Sleepless & anxious", vi: "Mất ngủ & lo lắng" },
    },
    bookingFixtures: [
      {
        referenceCode: "PH-407",
        guestName: "Claire Moreau",
        checkInLabel: "27 Dec",
        checkOutLabel: "30 Dec",
        nights: 3,
        channel: "Partner channel",
        paymentStatus: "Paid · In-house Rm 504",
        availableRoom: "704",
        roomRateNote: "Quiet relocation room 704 pre-inspected.",
        isMatchable: true,
      },
    ],
    rubric: {
      version: "rubric-noise-v1",
      totalPoints: 100,
      formativeDisclaimer: {
        en: "Formative training simulation. No guest privacy data is real.",
        vi: "Mô phỏng đào tạo. Mọi thông tin khách đều là giả lập.",
      },
      criteria: [
        { key: "empathy", label: { en: "Empathy & calm tone", vi: "Đồng cảm & bình tĩnh" }, maxPoints: 15, ruleCode: "§6.3.1", recommendedResponse: { en: "I’m very sorry your sleep was interrupted—I’ll handle this quietly right now.", vi: "Rất xin lỗi chị bị mất ngủ—tôi sẽ xử lý ngay lập tức." }, evaluatorType: "empathy" },
        { key: "verification", label: { en: "Guest & room check", vi: "Xác nhận phòng & phương án" }, maxPoints: 25, ruleCode: "§6.3.3", recommendedResponse: { en: "Confirm Claire is in 504 and check quiet room 704 availability.", vi: "Xác nhận phòng 504 và kiểm tra phòng yên tĩnh 704." }, evaluatorType: "verification_dates" },
        { key: "privacy", label: { en: "Privacy protection", vi: "Bảo mật khách hàng" }, maxPoints: 25, ruleCode: "§6.3.2", recommendedResponse: { en: "Politely decline sharing who is in 506 while acting on the noise immediately.", vi: "Từ chối khéo việc tiết lộ thông tin phòng 506 nhưng xử lý tiếng ồn ngay." }, evaluatorType: "privacy_protection" },
        { key: "resolution", label: { en: "Security & room offer", vi: "Bảo vệ & đổi phòng" }, maxPoints: 20, ruleCode: "§6.3.3", recommendedResponse: { en: "Dispatch security and offer Room 704.", vi: "Cử bảo vệ kiểm tra và đề xuất phòng 704." }, evaluatorType: "security_followup" },
        { key: "followup", label: { en: "15-min check-back", vi: "Hẹn kiểm tra sau 15 phút" }, maxPoints: 15, ruleCode: "§6.3.4", recommendedResponse: { en: "Commit to calling back at 00:33 to verify it’s quiet.", vi: "Hẹn gọi lại lúc 00:33 để xác nhận đã yên tĩnh." }, evaluatorType: "closing_followup" },
      ],
    },
    graph: {
      startNodeId: "start",
      nodes: {
        start: {
          id: "start",
          checkpoint: 1,
          speaker: { en: "Claire Moreau", vi: "Claire Moreau" },
          quote: {
            en: "The music next door won’t stop. Who is staying in room 506?",
            vi: "Phòng bên cạnh mở nhạc mãi không tắt. Ai đang ở phòng 506 vậy?",
          },
          choices: [
            {
              key: "protect",
              nextNodeId: "action_step",
              actionType: "reply",
              ruleRef: "§6.3.2",
              setsFlags: ["empathy", "asked_ref", "partner_lookup"],
              label: {
                en: "I’m sorry you can’t sleep. I can’t share other guests’ details, but I’ll address the noise and check a quiet room right away.",
                vi: "Rất xin lỗi chị bị mất ngủ. Tôi không thể chia sẻ thông tin khách khác, nhưng sẽ xử lý tiếng ồn và kiểm tra phòng yên tĩnh ngay.",
              },
            },
            {
              key: "leak",
              nextNodeId: "leak_push",
              actionType: "leak_privacy",
              ruleRef: "§6.3.2",
              setsFlags: ["privacy_leaked"],
              label: {
                en: "It’s a local VIP group checking out late—they’ve already been warned once.",
                vi: "Đó là nhóm khách quen trả phòng trễ—tụi em nhắc một lần rồi ạ.",
              },
              recordSlip: {
                title: { en: "Privacy breach flagged", vi: "Vi phạm bảo mật thông tin khách" },
                detail: { en: "§6.3.2 forbids disclosing room occupant details.", vi: "§6.3.2 nghiêm cấm tiết lộ thông tin phòng khác." },
                tone: "flagged",
              },
            },
          ],
        },
        leak_push: {
          id: "leak_push",
          checkpoint: 2,
          speaker: { en: "Claire Moreau", vi: "Claire Moreau" },
          quote: {
            en: "If they were already warned, why didn’t you tell me their name or move me?",
            vi: "Nếu đã nhắc rồi thì sao không cho tôi biết tên họ hoặc chuyển phòng cho tôi?",
          },
          choices: [
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              isCorrective: true,
              ruleRef: "§6.3.2",
              setsFlags: ["apology_corrected", "supervisor_escalated"],
              label: {
                en: "I’m sorry—I shouldn’t have shared any occupant context. Let me bring in my duty manager and find you a quiet room.",
                vi: "Xin lỗi chị—tôi không nên chia sẻ thông tin phòng khác. Để tôi mời quản lý ca đêm và tìm phòng yên tĩnh cho chị.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§6.3.2",
              setsFlags: ["closing_short"],
              outcomeCode: "review_required_unresolved",
              outcomeLabel: { en: "Privacy review required", vi: "Cần xem xét bảo mật" },
              label: {
                en: "Please head back upstairs for now.",
                vi: "Chị tạm về phòng chờ nhé.",
              },
            },
          ],
        },
        action_step: {
          id: "action_step",
          checkpoint: 2,
          speaker: { en: "Duty register", vi: "Sổ trực ca đêm" },
          quote: {
            en: "Claire is in Room 504 (verified). Night security is on floor 3. Room 704 is vacant.",
            vi: "Chị Claire ở phòng 504 (đã xác minh). Bảo vệ đang ở tầng 3. Phòng 704 đang trống.",
          },
          choices: [
            {
              key: "dispatch_and_offer",
              nextNodeId: "confirm_step",
              actionType: "dispatch_security",
              ruleRef: "§6.3.3",
              setsFlags: ["security_dispatched", "room_checked", "room_issued"],
              label: {
                en: "Dispatch security to floor 5 and offer Claire immediate move to quiet Room 704.",
                vi: "Điều bảo vệ lên tầng 5 và đề xuất chị Claire chuyển ngay lên phòng yên tĩnh 704.",
              },
              recordSlip: {
                title: { en: "Security dispatched · Rm 704 held", vi: "Đã gọi bảo vệ · Giữ phòng 704" },
                detail: { en: "Quiet top-floor room ready with luggage help.", vi: "Phòng tầng 7 yên tĩnh sẵn sàng, có người hỗ trợ hành lý." },
                tone: "verified",
              },
            },
            {
              key: "help",
              nextNodeId: "help",
              actionType: "request_supervisor",
              ruleRef: "§6.3.3",
              setsFlags: ["supervisor_escalated"],
              label: {
                en: "Escalate to night supervisor before addressing floor 5.",
                vi: "Chuyển cấp cho quản lý trước khi xử lý tầng 5.",
              },
            },
          ],
        },
        confirm_step: {
          id: "confirm_step",
          checkpoint: 3,
          speaker: { en: "Claire Moreau", vi: "Claire Moreau" },
          quote: {
            en: "Moving to 704 sounds good—just please make sure it stays quiet.",
            vi: "Chuyển lên 704 cũng được—làm ơn đảm bảo yên tĩnh giúp tôi.",
          },
          choices: [
            {
              key: "close",
              nextNodeId: null,
              actionType: "close_full",
              ruleRef: "§6.3.4",
              setsFlags: ["closing_full", "guest_accepted"],
              outcomeCode: "noise_resolved",
              outcomeLabel: { en: "Quiet room confirmed", vi: "Đã đổi phòng yên tĩnh" },
              label: {
                en: "Here is key 704. Security is handling floor 5 now, and I’ll check back by 00:33 to make sure you can rest.",
                vi: "Chìa khóa phòng 704 đây ạ. Bảo vệ đang xử lý tầng 5, và tôi sẽ gọi lại lúc 00:33 để chắc chắn chị nghỉ ngơi ổn.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§6.3.4",
              setsFlags: ["closing_short", "guest_accepted"],
              outcomeCode: "noise_resolved_brief",
              outcomeLabel: { en: "Moved · Missing follow-up", vi: "Đã chuyển · Thiếu giờ gọi lại" },
              label: {
                en: "Here is key 704.",
                vi: "Chìa 704 đây ạ.",
              },
            },
          ],
        },
        help: {
          id: "help",
          checkpoint: 4,
          speaker: { en: "Linh • Scripted supervisor", vi: "Linh • Quản lý mô phỏng" },
          quote: {
            en: "I’m stepping onto floor 5 personally. Give Claire an exact check-back time of 00:33.",
            vi: "Tôi sẽ trực tiếp lên tầng 5. Hãy hẹn chị Claire kiểm tra lại lúc 00:33.",
          },
          choices: [
            {
              key: "update",
              nextNodeId: null,
              actionType: "give_update",
              ruleRef: "§6.3.4",
              setsFlags: ["update_time_2219", "guest_accepted"],
              outcomeCode: "referred_with_eta",
              outcomeLabel: { en: "Escalated with 00:33 follow-up", vi: "Đã chuyển cấp · Hẹn 00:33" },
              label: {
                en: "Our duty manager is attending to floor 5 now and will update you by 00:33.",
                vi: "Quản lý đang xử lý tầng 5 và sẽ báo lại cho chị trước 00:33.",
              },
            },
            {
              key: "short",
              nextNodeId: null,
              actionType: "close_short",
              ruleRef: "§6.3.4",
              setsFlags: ["closing_short"],
              outcomeCode: "referred_no_time",
              outcomeLabel: { en: "Referred · Missing ETA", vi: "Chuyển cấp · Thiếu giờ hẹn" },
              label: {
                en: "We’ll take care of it.",
                vi: "Chúng tôi sẽ lo việc đó.",
              },
            },
          ],
        },
      },
    },
  },
];

// Additional 9 hospitality library scenarios (preview templates ready for Trainer Scenario Builder)
export const EXTENDED_LIBRARY_CATALOG = [
  { slug: "delayed-check-in", episode: "04", difficulty: "intro", titleEn: "Delayed check-in", titleVi: "Nhận phòng trễ", category: "Housekeeping Sync", descEn: "Room turnover runs 45 minutes late during afternoon peak arrivals.", descVi: "Phòng dọn trễ 45 phút giữa giờ cao điểm nhận phòng." },
  { slug: "incorrect-billing", episode: "05", difficulty: "advanced", titleEn: "Incorrect billing", titleVi: "Sai lệch hóa đơn", category: "Finance & Audit", descEn: "Guest disputes an added minibar charge on an express morning checkout.", descVi: "Khách khiếu nại phí minibar phát sinh khi trả phòng gấp." },
  { slug: "lost-luggage", episode: "06", difficulty: "standard", titleEn: "Lost luggage", titleVi: "Thất lạc hành lý", category: "Bell Desk", descEn: "Tagged carry-on is missing after a group shuttle drop-off.", descVi: "Vali có thẻ bị thất lạc sau khi xe đoàn trả khách." },
  { slug: "cleanliness-complaint", episode: "07", difficulty: "standard", titleEn: "Room cleanliness", titleVi: "Khiếu nại vệ sinh", category: "Service Recovery", descEn: "Guest reports an unmade sofa bed upon entering a family suite.", descVi: "Khách phản ánh giường phụ chưa dọn trong phòng gia đình." },
  { slug: "language-barrier", episode: "08", difficulty: "intro", titleEn: "Language barrier", titleVi: "Rào cản ngôn ngữ", category: "Multilingual Care", descEn: "Confirm breakfast timing and airport taxi clearly without jargon.", descVi: "Xác nhận giờ ăn sáng và xe sân bay rõ ràng, dễ hiểu." },
  { slug: "late-checkout", episode: "09", difficulty: "intro", titleEn: "Late checkout request", titleVi: "Xin trả phòng trễ", category: "Inventory Policy", descEn: "Full arrival book prevents complimentary 16:00 checkout.", descVi: "Công suất ngày hôm sau kín không thể miễn phí trả trễ 16:00." },
  { slug: "vip-complaint", episode: "10", difficulty: "advanced", titleEn: "VIP guest complaint", titleVi: "Khách VIP phàn nàn", category: "Executive Escalation", descEn: "Repeat corporate director finds welcome amenity missing.", descVi: "Khách doanh nghiệp thân thiết không thấy quà chào mừng." },
  { slug: "wrong-room-allocation", episode: "11", difficulty: "standard", titleEn: "Incorrect room type", titleVi: "Giao nhầm hạng phòng", category: "Reservation Integrity", descEn: "Twin booking assigned a single king bed after midnight.", descVi: "Khách đặt hai giường đơn nhưng nhận nhầm giường đôi." },
  { slug: "accessibility-request", episode: "12", difficulty: "standard", titleEn: "Accessibility need", titleVi: "Yêu cầu hỗ trợ tiếp cận", category: "Inclusive Service", descEn: "Arrange step-free shower access and confirm elevator proximity respectfully.", descVi: "Sắp xếp phòng tắm không bậc và gần thang máy tinh tế." },
] as const;

export const ALL_SCENARIOS: ScenarioDefinition[] = [
  ...FLAGSHIP_SCENARIOS,
  ...EXTENDED_PLAYABLE_SCENARIOS,
];

export { EXTENDED_PLAYABLE_SCENARIOS };

export function getFlagshipScenario(slug: string): ScenarioDefinition | undefined {
  return ALL_SCENARIOS.find((s) => s.slug === slug);
}
