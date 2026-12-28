# QUICKSTART

## 1. Run Locally (2 Minutes)

Prerequisites: **Node.js 20+** and **npm**.

```bash
cd ShiftRelay-AI
cp .env.example .env.local
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Visit **http://127.0.0.1:3000**.

## 2. Try the Flagship Judge Journey (No Login Required)

1. Click **Begin shift** on the full-bleed hero.
2. Open **Handbook** (`§4.2`) or **Booking desk** to inspect the simulated PMS vs. Partner OTA lookup (`PH-214`).
3. Toggle **VI / EN** mid-conversation to verify instant bilingual switching without losing your turn.
4. **Take 1 (Unauthorized refund):** Press `2` (*I'll refund you right away*), then `1` (corrective apology + supervisor), then `1` (update by `22:19`). Expect **50 / 100**, review flag logged, **$0.00 moved**.
5. Click **Replay opening**.
6. **Take 2 (Correct verification):** Choose `1` → `1` → `1` → `1` → `1`. Expect **100 / 100** compared side-by-side against **50 / 100**.
7. Click **View decisions** on Take 2 → **Replay from here** at Step 5 → choose key-only response. Expect **85 / 100** with Takes 1 & 2 preserved intact.

## 3. Try Multi-Tenant Isolation & Trainer Tools

Visit **http://127.0.0.1:3000/login**:
- Sign in as `linh@palmhouse.demo` (`ShiftRelay!Demo2026`) → `/trainer` (live handoff queue, Scenario Builder, Policy Studio, analytics CSV export).
- Sign in as `owner@saigonharbor.demo` (`ShiftRelay!Demo2026`) → `/trainer/policies` (sees only Policy `§2.1`, never Palm House `§4.2`).

## 4. Offline Backup

Open `demo/ShiftRelay-Offline-Demo.html` in Chrome, Edge, Firefox, or Safari with Wi-Fi turned off.
