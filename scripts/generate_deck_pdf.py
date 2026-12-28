import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "screenshots"
OUT_PDF = ROOT / "presentation" / "ShiftRelay-AI-Pitch-Deck.pdf"
CHROME = os.getenv("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")

def uri(p: Path) -> str:
    return p.resolve().as_uri() if p.exists() else ""

html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ShiftRelay AI — Pitch Deck</title>
<style>
@page {{ size: 13.333in 7.5in; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: #071318; color: #f5f8fa; font-family: "Be Vietnam Pro", "Segoe UI", Arial, sans-serif; }}
.slide {{ width: 13.333in; height: 7.5in; padding: 0.6in 0.7in; position: relative; page-break-after: always; overflow: hidden; background: #071318; display: flex; flex-direction: column; }}
.kicker {{ font-size: 11pt; letter-spacing: 0.2em; text-transform: uppercase; color: #f1c58a; font-weight: 700; }}
h1 {{ margin: 10px 0 18px; font-size: 32pt; line-height: 1.08; letter-spacing: -0.03em; }}
.hero-bg {{ position: absolute; right: 0; top: 0; width: 58%; height: 100%; object-fit: cover; object-position: 68% 30%; }}
.hero-scrim {{ position: absolute; inset: 0; background: linear-gradient(90deg, #071318 0%, #071318 42%, rgba(7,19,24,0.2) 72%, rgba(7,19,24,0.45) 100%); }}
.card {{ background: #112329; border: 1px solid rgba(255,255,255,0.16); border-radius: 14px; padding: 20px; }}
.gold-top {{ border-top: 4px solid #f1c58a; }}
.grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 24px; flex: 1; }}
.grid3 {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }}
.foot {{ position: absolute; bottom: 0.35in; left: 0.7in; right: 0.7in; display: flex; justify-content: space-between; font-size: 9pt; color: #8fa3aa; }}
img.shot {{ width: 100%; border-radius: 10px; border: 1px solid rgba(255,255,255,0.18); }}
table {{ width: 100%; border-collapse: collapse; font-size: 12pt; }}
th, td {{ text-align: left; padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.14); }}
th {{ background: #f1c58a; color: #091415; }}
</style></head><body>

<section class="slide">
  <img class="hero-bg" src="{uri(ROOT / 'public/images/lobby.png')}" alt="Palm House">
  <div class="hero-scrim"></div>
  <div style="position:relative;z-index:2;max-width:6.2in;margin:auto 0;">
    <div class="kicker">Episode 01 · After Hours</div>
    <h1 style="font-size:54pt;margin:14px 0 8px;">ShiftRelay AI</h1>
    <div style="font-size:32pt;font-weight:700;color:#f1c58a;line-height:1.1;margin-bottom:18px;">Rewind the shift.<br>Master the policy.</div>
    <p style="font-size:15pt;color:#dce5e8;line-height:1.5;">Policy-grounded hospitality simulation with immutable decision replay, evidence-based coaching, and live supervisor handoffs.</p>
  </div>
  <div class="foot"><span>v1.0 · Fictional Palm House case (PH-214 / §4.2)</span><span>1 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Customer Problem</div>
  <h1>New hires learn policy under live guest pressure.</h1>
  <div class="grid2" style="align-items:center;">
    <div class="card gold-top" style="padding:36px;">
      <div style="font-size:66pt;font-weight:700;color:#f1c58a;line-height:1;">71.8%</div>
      <p style="font-size:15pt;line-height:1.5;margin:16px 0 10px;">of surveyed Ho Chi Minh City tourism businesses reported recruitment difficulty (Hoteljob.vn via VietnamPlus, 2026).</p>
      <p style="font-size:10.5pt;color:#8fa3aa;">Context note: recruitment strain does not prove software demand.</p>
    </div>
    <div style="display:flex;flex-direction:column;gap:14px;font-size:14.5pt;color:#dce5e8;line-height:1.55;">
      <div class="card">Late-night arrivals expose gaps when name-only PMS lookups fail.</div>
      <div class="card">Unapproved refund promises &amp; privacy leaks create immediate liability.</div>
      <div class="card">Shadowing is inconsistent; generic LLMs hallucinate bookings &amp; approvals.</div>
    </div>
  </div>
  <div class="foot"><span>Source: en.vietnamplus.vn</span><span>2 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Market Alternatives</div>
  <h1>Why shadowing and generic role-play fall short.</h1>
  <div class="card" style="padding:0;overflow:hidden;margin-top:12px;">
    <table>
      <tr><th>Capability</th><th>Manual Shadowing</th><th>Rapport (Hospitality)</th><th>ShiftRelay AI</th></tr>
      <tr><td>Interactive practice</td><td>Ad-hoc</td><td>3D AI Avatars</td><td style="color:#f1c58a;font-weight:700;">EN/VI Text + Web Speech</td></tr>
      <tr><td>Immutable decision rewind</td><td>No</td><td>Unknown</td><td style="color:#f1c58a;font-weight:700;">Exact pre-turn snapshot</td></tr>
      <tr><td>Versioned policy pinning</td><td>PDF binder</td><td>Unknown</td><td style="color:#f1c58a;font-weight:700;">Policy Studio §4.2 vN</td></tr>
      <tr><td>Live supervisor handoff</td><td>Desk interrupt</td><td>Unknown</td><td style="color:#f1c58a;font-weight:700;">SSE + Agora RTC adapter</td></tr>
      <tr><td>No fake bookings/refunds</td><td>Human judgment</td><td>Prompt-dependent</td><td style="color:#f1c58a;font-weight:700;">Deterministic server engine</td></tr>
    </table>
  </div>
  <div class="foot"><span>Source: rapport.cloud/solutions/industry/hospitality (unverified features marked Unknown)</span><span>3 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">The Solution</div>
  <h1>One tense scenario. Three core mechanics.</h1>
  <div class="grid2" style="grid-template-columns:1.55fr 1fr;align-items:center;">
    <img class="shot" src="{uri(SHOTS / '06-simulation-active-1440.png')}" alt="Simulation UI">
    <div style="display:flex;flex-direction:column;gap:14px;">
      <div class="card gold-top"><strong style="color:#f1c58a;">1. Deterministic State</strong><p style="margin:6px 0 0;font-size:12.5pt;color:#b8c7cc;">Server controls PH-214 lookups, room 608, and §4.2 refund authority.</p></div>
      <div class="card gold-top"><strong style="color:#f1c58a;">2. Immutable Rewind</strong><p style="margin:6px 0 0;font-size:12.5pt;color:#b8c7cc;">Rewind strictly before any decision; prior attempts stay intact.</p></div>
      <div class="card gold-top"><strong style="color:#f1c58a;">3. Structured Handoff</strong><p style="margin:6px 0 0;font-size:12.5pt;color:#b8c7cc;">Real-time SSE escalation carries known facts, missing checks &amp; ETA.</p></div>
    </div>
  </div>
  <div class="foot"><span>Actual rendered ShiftRelay AI v1.0 screenshot</span><span>4 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Product Demonstration</div>
  <h1>50 → 100 / 100 by changing one early decision.</h1>
  <div class="grid2" style="grid-template-columns:1.6fr 1fr;align-items:center;">
    <img class="shot" src="{uri(SHOTS / '10-comparison-50-vs-100-1440.png')}" alt="Comparison UI">
    <div class="card gold-top" style="display:flex;flex-direction:column;gap:14px;font-size:13.5pt;">
      <div><strong style="color:#ff7d7d;">Take 1 · 50 / 100</strong><br><span style="color:#b8c7cc;">Refund promised → Review flag · $0 moved</span></div>
      <div><strong style="color:#61d6a1;">Take 2 · 100 / 100</strong><br><span style="color:#b8c7cc;">PH-214 checked → Room 608 + directions</span></div>
      <div><strong style="color:#f1c58a;">Take 3 · 85 / 100</strong><br><span style="color:#b8c7cc;">Forked before final turn → missing ETA</span></div>
      <div style="font-size:10.5pt;color:#8fa3aa;">Computed dynamically from state evidence, never hardcoded.</div>
    </div>
  </div>
  <div class="foot"><span>Actual rendered comparison receipt screenshot</span><span>5 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Technical Architecture</div>
  <h1>Full-stack, multi-tenant, resilient by design.</h1>
  <div class="grid3" style="margin-top:14px;">
    <div class="card"><strong style="color:#f1c58a;">Frontend &amp; Design</strong><p style="font-size:12pt;color:#b8c7cc;">Next.js 15, React 19, strict TS, After Hours tokens, EN/VI i18n, WCAG 2.2 AA.</p></div>
    <div class="card"><strong style="color:#f1c58a;">Auth &amp; Isolation</strong><p style="font-size:12pt;color:#b8c7cc;">scrypt passwords, AES-GCM TOTP MFA, opaque sessions, CSRF checks, 2-org RBAC.</p></div>
    <div class="card"><strong style="color:#f1c58a;">Database &amp; Replay</strong><p style="font-size:12pt;color:#b8c7cc;">libSQL local + Postgres RLS SQL, immutable events, idempotent clientActionId.</p></div>
    <div class="card"><strong style="color:#f1c58a;">AI Adapter</strong><p style="font-size:12pt;color:#b8c7cc;">Gemini / OpenAI / Scripted fallback, Zod validation, honest mode indicator.</p></div>
    <div class="card"><strong style="color:#f1c58a;">Voice &amp; Realtime</strong><p style="font-size:12pt;color:#b8c7cc;">Web Speech PTT + real AnalyserNode, SSE room, Agora RTC token adapter.</p></div>
    <div class="card"><strong style="color:#f1c58a;">Policy Studio</strong><p style="font-size:12pt;color:#b8c7cc;">TXT/MD/PDF/DOCX extractor, prompt-injection flag, human approval versioning.</p></div>
  </div>
  <div class="foot"><span>22 automated unit/integration checks + 12-viewport Playwright QA</span><span>6 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Business Model (Hypotheses)</div>
  <h1>Per-property SaaS with disciplined unit economics.</h1>
  <div class="grid3" style="margin-top:8px;">
    <div class="card"><div class="kicker" style="font-size:9pt;">Starter</div><div style="font-size:34pt;font-weight:700;margin:8px 0;">$99<span style="font-size:13pt;color:#8fa3aa;">/mo</span></div><p style="font-size:12pt;color:#b8c7cc;">10 seats · 100 sessions/mo<br>Target var cost ≤ $29.70/mo</p></div>
    <div class="card gold-top"><div class="kicker" style="font-size:9pt;">Professional</div><div style="font-size:34pt;font-weight:700;margin:8px 0;color:#f1c58a;">$299<span style="font-size:13pt;color:#8fa3aa;">/mo</span></div><p style="font-size:12pt;color:#b8c7cc;">40 seats · 400 sessions/mo<br>Policy Studio + Trainer Desk</p></div>
    <div class="card"><div class="kicker" style="font-size:9pt;">Enterprise</div><div style="font-size:34pt;font-weight:700;margin:8px 0;">Custom</div><p style="font-size:12pt;color:#b8c7cc;">Multi-property · Colleges<br>SSO · Retention SLA</p></div>
  </div>
  <div class="card" style="margin-top:22px;border-color:rgba(97,214,161,0.4);">
    <strong style="color:#61d6a1;font-size:14pt;">Estimated Variable Cost: ~$0.098 / session (3-min AI + optional managed voice)</strong>
    <p style="margin:6px 0 0;font-size:12pt;color:#b8c7cc;">100 sessions/mo on $99 Starter ≈ $9.80 API cost (~90% gross margin before support/CAC). Scripted &amp; browser Web Speech run near $0. All pricing is a hypothesis awaiting validation.</p>
  </div>
  <div class="foot"><span>No real payments collected in v1.0</span><span>7 / 8</span></div>
</section>

<section class="slide">
  <div class="kicker">Next Step &amp; Roadmap</div>
  <h1>Two-week Ho Chi Minh City hotel pilot.</h1>
  <div class="grid2" style="grid-template-columns:1fr 1.25fr;align-items:center;">
    <div style="display:flex;flex-direction:column;gap:14px;font-size:14pt;line-height:1.55;">
      <div class="card gold-top"><strong style="color:#f1c58a;">Pilot Cohort</strong><br>1 hotel · 10 trainees · 1 supervisor · 1 real handbook uploaded into isolated Policy Studio.</div>
      <div class="card"><strong style="color:#f1c58a;">Success Metrics</strong><br>Completion rate, first-pass violations, escalation quality &amp; supervisor minutes saved.</div>
      <div class="card"><strong style="color:#f1c58a;">Expansion</strong><br>Hotels → Groups → Colleges → Restaurants, Retail, Call Centers &amp; Aviation.</div>
    </div>
    <img class="shot" src="{uri(SHOTS / '12-trainer-desk-1440.png')}" alt="Trainer Desk">
  </div>
  <div class="foot"><span>Zero fabricated customers, pilots, or revenue claims</span><span>8 / 8</span></div>
</section>

</body></html>
"""

tmp_html = ROOT / "presentation" / "deck-print.html"
tmp_html.write_text(html, encoding="utf-8")

with sync_playwright() as pw:
    args = {"args": ["--no-sandbox"]}
    if os.path.exists(CHROME):
        args["executable_path"] = CHROME
    b = pw.chromium.launch(**args)
    p = b.new_page(viewport={"width": 1280, "height": 720})
    p.goto(tmp_html.resolve().as_uri(), wait_until="networkidle")
    p.evaluate("document.fonts.ready")
    p.wait_for_timeout(300)
    p.pdf(path=str(OUT_PDF), width="13.333in", height="7.5in", print_background=True)
    b.close()

print("Generated PDF pitch deck:", OUT_PDF)
