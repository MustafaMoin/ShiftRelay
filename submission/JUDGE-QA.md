# JUDGE Q&A PREPARATION

**Q1: Why not just prompt ChatGPT or Gemini directly?**  
A: Generic chatbots hallucinate booking confirmations, refund approvals, and hotel policy rules. ShiftRelay AI separates natural dialogue from state: our deterministic server state machine owns PH-214 lookups, room 608 availability, §4.2 refund authority, and evidence-based scoring—so AI can *never* invent a booking or move money.

**Q2: What makes decision replay genuinely different from re-starting a quiz?**  
A: Every turn stores an immutable state snapshot and event sequence. Forking restores the *exact* state immediately before that single choice—no future leakage, no lost parent attempt, and pinned policy versions—so Take 1 (`50/100` refund flag), Take 2 (`100/100`), and Take 3 (`85/100` key-only) coexist cleanly in the night ledger.

**Q3: How do you handle real-time voice and supervisor collaboration without vendor lock-in?**  
A: Browser Web Speech API with real `AnalyserNode` level metering works locally with zero keys and never stores raw audio by default. Supervisor rooms run over authenticated Server-Sent Events by default and include an explicit Agora RTC server token adapter (`src/integrations/agora/rtc.ts`) when live RTC credentials are provisioned.

**Q4: How do you prove multi-tenant SaaS viability?**  
A: We ship two isolated seeded hotels—Palm House (`§4.2`) and Saigon Harbor Suites (`§2.1` dual sign-off). Automated integration and Playwright tests prove cross-tenant API reads return empty/403, and Policy Studio lets managers upload their own handbook safely with human approval before publishing.

**Q5: Are the pricing numbers and HCMC stats validated?**  
A: The 71.8% recruitment-difficulty figure comes from Hoteljob.vn via VietnamPlus (and measures hiring strain, *not* software demand). Our `$99`/`$299` monthly plans and ~`$0.098/session` variable cost model are transparent hypotheses awaiting our 2-week Ho Chi Minh City hotel pilot. Zero fake customers or revenue are claimed.
