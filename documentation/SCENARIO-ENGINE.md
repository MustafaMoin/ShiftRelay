# SCENARIO, POLICY, REPLAY & SCORING ENGINES

## Scenario Engine (`src/modules/simulation/`)
- **All 12 Playable Scenarios (`EP 01–12`, `src/modules/simulation/scenarios-data.ts` + `extended-scenarios.ts`):**
  - `01` *The Missing Booking* (`PH-214`, Maya Chen, 22:14, Policy `§4.2`, Room `608`) + **Path D** (`unknown_reservation`, `REF-999`, zero fabrication).
  - `02` *The Overbooked Night* (`PH-319`, Minh Trần, 23:02, Policy `§5.1`, Riverbend Boutique relocation, 350k VND taxi cap).
  - `03` *The Midnight Noise* (`PH-407`, Claire Moreau, 00:18, Policy `§6.3`, privacy protection for Room 506, quiet Room `704`, 00:33 check-back).
  - `04` *Delayed Check-In* (`PH-512`, Hannah & Leo Park, 16:20, Policy `§7.1`, Suite `402` ETA `17:05`).
  - `05` *Incorrect Billing* (`PH-604`, Kenji Sato, 07:45, Policy `§8.2`, slip `#MB-91`, `09:45` VAT folio SLA).
  - `06` *Lost Luggage* (`#BG-44`, Priya Nair, 20:42, Policy `§9.1`, Shuttle Van `#2`, `21:12` trace callback).
  - `07` *Room Cleanliness* (`PH-702`, Elena Rossi, 21:15, Policy `§10.1`, inspected Suite `509`, `21:30` check-back).
  - `08` *Language Barrier* (`PH-801`, Haruto Takahashi, 19:30, Policy `§11.1`, written `05:30` card, fixed `380,000 VND`).
  - `09` *Late Checkout Request* (`PH-908`, David Kim, 10:15, Policy `§12.1`, `13:00` grace + lounge workspace).
  - `10` *VIP Guest Complaint* (`PH-1001`, Victoria Lâm, 21:50, Policy `§13.1`, missing welcome tray, `22:00` drop).
  - `11` *Incorrect Room Type* (`PH-1102`, Sam & Alex Rivera, 23:40, Policy `§14.1`, Twin `411` swap + old card deactivated).
  - `12` *Accessibility Need* (`PH-1203`, Marcus Bell, 18:05, Policy `§15.1`, step-free Room `201`, privacy & zero surcharge).
- **Graph Validator:** `validateScenarioGraph()` detects missing start nodes, dangling `nextNodeId` targets, unreachable nodes, missing terminal exits, and cycles before publishing.

## Policy Engine (`src/modules/policy/extractor.ts`)
- Accepts pasted text, `.txt`, `.md`, unlocked text `.pdf`, and `.docx`.
- Extracts candidate clauses with character spans (`spanStart`, `spanEnd`) and severity classification (`critical`, `standard`, `guidance`).
- Scans for prompt-injection phrases and isolates all content strictly as untrusted data.
- Immutable versioning: publishing vN archives vN-1 without mutating existing `attempts.policy_version_id`.

## Replay Engine (`src/modules/replay/service.ts`)
- `forkAttemptAtDecision(parentAttemptId, orgId, userId, decisionIndex)` creates a child attempt linked via `parent_attempt_id`, `fork_event_id`, and `fork_decision_index`.
- Copies strictly events with `seq < targetSeq` and restores the exact `state_snapshot_json` **before** that choice (zero future leakage, zero double-counting).
- Original `scenario_version_id` and `policy_version_id` stay pinned forever.

## Scoring Engine (`src/modules/scoring/evaluate.ts`)
- Evaluates strictly from recorded state flags and event evidence—never from hardcoded path IDs.
- Flagship Missing Booking rubric: Empathy `15` + Reference & dates `25` + Payment & authority `25` + Resolution/escalation `20` + Follow-up `15` = `100`.
- Verified scores: Path A (refund → apology/supervisor → 22:19 ETA) = **50/100** (review flag, `$0` moved); Path B (PH-214 verified → 608 → full directions) = **100/100**; Path B forked before last turn (key only) = **85/100**.
- Trainer overrides require an explicit reason and write an immutable `coaching_notes` + `audit_logs` record.
