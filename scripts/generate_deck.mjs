import PptxGenJS from "pptxgenjs";
import path from "node:path";
import fs from "node:fs";

const ROOT = path.resolve(process.cwd());
const SHOTS = path.join(ROOT, "screenshots");
const OUT = path.join(ROOT, "presentation", "ShiftRelay-AI-Pitch-Deck.pptx");

const BG = "071318";
const SURFACE = "112329";
const GOLD = "F1C58A";
const INK = "F5F8FA";
const INK2 = "B8C7CC";
const OK = "61D6A1";
const ERR = "FF7D7D";

function imgIfExists(file) {
  const full = path.join(SHOTS, file);
  return fs.existsSync(full) ? full : null;
}

const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pptx.author = "ShiftRelay AI";
pptx.title = "ShiftRelay AI v1.0 — Pitch Deck";
pptx.subject = "Hospitality workforce training & decision replay";

function addBase(slide, kicker, title, slideNum) {
  slide.background = { color: BG };
  // Triple slanted gold mark
  slide.addShape(pptx.ShapeType.parallelogram, { x: 0.55, y: 0.35, w: 0.24, h: 0.08, fill: { color: GOLD } });
  slide.addShape(pptx.ShapeType.parallelogram, { x: 0.52, y: 0.45, w: 0.24, h: 0.08, fill: { color: GOLD } });
  slide.addShape(pptx.ShapeType.parallelogram, { x: 0.49, y: 0.55, w: 0.24, h: 0.08, fill: { color: GOLD } });
  slide.addText("ShiftRelay AI", { x: 0.85, y: 0.34, w: 2.2, h: 0.32, fontSize: 13, bold: true, color: INK, fontFace: "DM Sans" });
  slide.addText(kicker.toUpperCase(), { x: 0.55, y: 0.9, w: 8, h: 0.28, fontSize: 10, bold: true, color: GOLD, charSpacing: 2.5, fontFace: "DM Sans" });
  slide.addText(title, { x: 0.55, y: 1.18, w: 11.8, h: 0.72, fontSize: 30, bold: true, color: INK, fontFace: "DM Sans" });
  slide.addText(`Palm House fictional demo · Agora Edtech Sprint (HCM) · ${slideNum} / 8`, {
    x: 0.55, y: 7.02, w: 12.2, h: 0.3, fontSize: 9, color: INK2, fontFace: "DM Sans",
  });
}

// Slide 1 — Product Introduction
{
  const s = pptx.addSlide();
  s.background = { color: BG };
  const heroImg = path.join(ROOT, "public", "images", "lobby.png");
  if (fs.existsSync(heroImg)) {
    s.addImage({ path: heroImg, x: 6.0, y: 0, w: 7.333, h: 7.5, sizing: { type: "cover", w: 7.333, h: 7.5 } });
  }
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 6.9, h: 7.5, fill: { color: BG } });
  s.addShape(pptx.ShapeType.rect, { x: 6.6, y: 0, w: 1.2, h: 7.5, fill: { color: BG, transparency: 45 } });
  s.addText("EPISODE 01  /  AFTER HOURS", { x: 0.75, y: 1.5, w: 6, h: 0.3, fontSize: 11, bold: true, color: GOLD, charSpacing: 3 });
  s.addText("ShiftRelay AI", { x: 0.75, y: 2.0, w: 6.2, h: 0.9, fontSize: 48, bold: true, color: INK });
  s.addText("Rewind the shift.\nMaster the policy.", { x: 0.75, y: 2.95, w: 6.2, h: 1.35, fontSize: 34, bold: true, color: GOLD });
  s.addText(
    "Policy-grounded hospitality training where front-desk staff rehearse tough guest complaints, rewind a single decision, and receive evidence-backed coaching.",
    { x: 0.75, y: 4.5, w: 5.7, h: 1.2, fontSize: 16, color: INK2 }
  );
  s.addText("Version 1.0 · Fictional Palm House case (PH-214 / §4.2)", { x: 0.75, y: 6.85, w: 6, h: 0.35, fontSize: 10, color: INK2 });
}

// Slide 2 — Customer Problem
{
  const s = pptx.addSlide();
  addBase(s, "Customer Problem", "New hires learn policy under live guest pressure.", 2);
  s.addShape(pptx.ShapeType.roundRect, { x: 0.55, y: 2.2, w: 4.6, h: 3.7, fill: { color: SURFACE }, line: { color: GOLD, width: 1 } });
  s.addText("71.8%", { x: 0.9, y: 2.75, w: 3.9, h: 1.1, fontSize: 64, bold: true, color: GOLD });
  s.addText("of surveyed HCMC tourism businesses reported recruitment difficulty (Hoteljob.vn via VietnamPlus, 2026).", { x: 0.9, y: 3.95, w: 3.9, h: 1.1, fontSize: 14, color: INK });
  s.addText("Caveat: measures hiring difficulty, not proven software demand.", { x: 0.9, y: 5.15, w: 3.9, h: 0.5, fontSize: 10, color: INK2, italic: true });

  s.addText("What goes wrong at 22:14", { x: 5.65, y: 2.25, w: 7.0, h: 0.45, fontSize: 19, bold: true, color: INK });
  s.addText(
    [
      { text: "• A guest arrives exhausted with a prepaid receipt that fails a name-only PMS search.\n\n", options: { color: INK2 } },
      { text: "• Untrained receptionists promise unauthorized refunds or leak neighboring room privacy.\n\n", options: { color: INK2 } },
      { text: "• Manual shadowing is inconsistent, unrecorded, and hard for busy night supervisors to scale.\n\n", options: { color: INK2 } },
      { text: "• Generic chatbots hallucinate reservation records, refund approvals, and hotel policy.", options: { color: INK2 } },
    ],
    { x: 5.65, y: 2.85, w: 6.9, h: 3.4, fontSize: 15 }
  );
}

// Slide 3 — Existing Training Limitations
{
  const s = pptx.addSlide();
  addBase(s, "Market Alternatives", "Why shadowing and generic role-play fall short.", 3);
  const rows = [
    ["Capability", "Manual Shadowing", "Rapport (Hospitality)", "ShiftRelay AI"],
    ["Interactive voice/text practice", "Low (ad-hoc)", "Yes (3D avatars)", "Yes (EN/VI text + Web Speech)"],
    ["Immutable decision rewind", "No", "Unknown (not documented)", "Yes (exact pre-turn snapshot)"],
    ["Versioned policy grounding", "Verbal / PDF binder", "Unknown (prompt-based)", "Yes (pinned §4.2 / Policy Studio)"],
    ["Real-time supervisor handoff", "Walkie / desk interrupt", "Unknown", "Yes (SSE + Agora RTC adapter)"],
    ["No fabricated bookings/refunds", "Human judgment", "Prompt dependent", "Deterministic state machine"],
  ];
  s.addTable(
    rows.map((r, ri) =>
      r.map((cell, ci) => ({
        text: cell,
        options: {
          bold: ri === 0 || ci === 3,
          color: ri === 0 ? BG : ci === 3 ? GOLD : INK,
          fill: { color: ri === 0 ? GOLD : ri % 2 === 1 ? SURFACE : BG },
          fontSize: ri === 0 ? 12 : 11.5,
          align: "left",
        },
      }))
    ),
    { x: 0.55, y: 2.25, w: 12.2, colW: [3.3, 2.7, 3.0, 3.2], rowH: 0.62, border: { pt: 0.5, color: "203A42" } }
  );
  s.addText("Source: rapport.cloud/solutions/industry/hospitality (publicly documented features only; unverified items marked Unknown).", {
    x: 0.55, y: 6.3, w: 12.2, h: 0.35, fontSize: 10, color: INK2, italic: true,
  });
}

// Slide 4 — ShiftRelay AI Solution
{
  const s = pptx.addSlide();
  addBase(s, "The Solution", "One tense scenario. Three core mechanics.", 4);
  const simImg = imgIfExists("06-simulation-active-1440.png");
  if (simImg) {
    s.addImage({ path: simImg, x: 0.55, y: 2.15, w: 7.5, h: 4.22 });
  }
  const pillars = [
    { h: "1. Deterministic State", b: "Server validates PH-214 lookups, room 608 availability, and §4.2 authority. Zero fake money moved." },
    { h: "2. Immutable Rewind", b: "Fork strictly before any turn. Compare 50/100 vs. 100/100 vs. 85/100 with pinned policy versions." },
    { h: "3. Live Escalation", b: "Structured supervisor handoff carries known facts, missing checks, and ETA over real-time SSE." },
  ];
  pillars.forEach((p, i) => {
    s.addShape(pptx.ShapeType.roundRect, { x: 8.35, y: 2.15 + i * 1.48, w: 4.4, h: 1.3, fill: { color: SURFACE }, line: { color: "203A42", width: 1 } });
    s.addText(p.h, { x: 8.6, y: 2.3 + i * 1.48, w: 3.9, h: 0.32, fontSize: 14, bold: true, color: GOLD });
    s.addText(p.b, { x: 8.6, y: 2.66 + i * 1.48, w: 3.9, h: 0.68, fontSize: 11.5, color: INK2 });
  });
}

// Slide 5 — Interactive Proof: Before & After Decision Replay
{
  const s = pptx.addSlide();
  addBase(s, "Product Demonstration", "50 → 100 / 100 by changing one early decision.", 5);
  const cmpImg = imgIfExists("10-comparison-50-vs-100-1440.png");
  if (cmpImg) {
    s.addImage({ path: cmpImg, x: 0.55, y: 2.1, w: 8.2, h: 4.61 });
  }
  s.addShape(pptx.ShapeType.roundRect, { x: 9.05, y: 2.1, w: 3.7, h: 4.61, fill: { color: SURFACE }, line: { color: GOLD, width: 1 } });
  s.addText("Verified Rubric", { x: 9.3, y: 2.35, w: 3.2, h: 0.35, fontSize: 15, bold: true, color: GOLD });
  s.addText(
    "• Take 1 (Refund promise)\n   50 / 100 · Review flag\n   $0 moved\n\n• Take 2 (PH-214 verified)\n   100 / 100 · Room 608 issued\n\n• Take 3 (Fork @ step 5)\n   85 / 100 · Missing ETA",
    { x: 9.3, y: 2.85, w: 3.2, h: 2.8, fontSize: 13, color: INK }
  );
  s.addText("Scores computed from evidence — never hardcoded by path.", { x: 9.3, y: 5.95, w: 3.2, h: 0.55, fontSize: 10.5, color: OK, italic: true });
}

// Slide 6 — Technology & Differentiation
{
  const s = pptx.addSlide();
  addBase(s, "Technical Architecture", "Production-grade Next.js, RBAC, AI adapter & Policy Studio.", 6);
  const boxes = [
    { x: 0.55, y: 2.25, t: "Frontend & UX", d: "Next.js 15 App Router · React 19 · Strict TypeScript · After Hours tokens · EN/VI i18n · WCAG 2.2 AA" },
    { x: 4.75, y: 2.25, t: "Server & Security", d: "scrypt + AES-GCM TOTP MFA · Opaque hashed sessions · CSRF origin checks · Rate limits · 2-org RBAC isolation" },
    { x: 8.95, y: 2.25, t: "Relational Persistence", d: "libSQL/SQLite local + PostgreSQL RLS migration · Immutable attempt_events · Idempotent clientActionId" },
    { x: 0.55, y: 4.55, t: "AI & Safety Layer", d: "Multi-provider (Gemini / OpenAI / Scripted) · Zod schemas · Untrusted input isolation · Honest mode badges" },
    { x: 4.75, y: 4.55, t: "Voice & Real-Time", d: "Browser Web Speech PTT + real AnalyserNode · Authenticated SSE handoff room · Agora RTC token adapter" },
    { x: 8.95, y: 4.55, t: "Policy & Authoring", d: "TXT/MD/PDF/DOCX safe extractor · Prompt-injection flagging · Human publish approval · Graph validator" },
  ];
  boxes.forEach((b) => {
    s.addShape(pptx.ShapeType.roundRect, { x: b.x, y: b.y, w: 3.85, h: 1.9, fill: { color: SURFACE }, line: { color: "203A42", width: 1 } });
    s.addText(b.t, { x: b.x + 0.25, y: b.y + 0.25, w: 3.35, h: 0.35, fontSize: 14.5, bold: true, color: GOLD });
    s.addText(b.d, { x: b.x + 0.25, y: b.y + 0.68, w: 3.35, h: 1.0, fontSize: 12, color: INK2 });
  });
}

// Slide 7 — Target Customers & Business Model
{
  const s = pptx.addSlide();
  addBase(s, "Business Model (Hypotheses)", "B2B SaaS per property — disciplined 70% margin envelope.", 7);
  const plans = [
    { name: "STARTER", price: "$99 / mo", desc: "10 seats · 100 sessions/mo\nTarget var cost ≤ $29.70/mo\n(≤ $0.297/session ceiling)" },
    { name: "PROFESSIONAL", price: "$299 / mo", desc: "40 seats · 400 sessions/mo\nPolicy Studio + Live Trainer Desk\nTarget var cost ≤ $89.70/mo" },
    { name: "ENTERPRISE", price: "Custom", desc: "Multi-property hotel groups\nHospitality colleges & SSO\nDedicated HCMC onboarding" },
  ];
  plans.forEach((p, i) => {
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.55 + i * 4.18, y: 2.25, w: 3.9, h: 2.75,
      fill: { color: SURFACE }, line: { color: i === 1 ? GOLD : "203A42", width: i === 1 ? 2 : 1 },
    });
    s.addText(p.name, { x: 0.8 + i * 4.18, y: 2.5, w: 3.4, h: 0.3, fontSize: 11, bold: true, color: GOLD, charSpacing: 2 });
    s.addText(p.price, { x: 0.8 + i * 4.18, y: 2.9, w: 3.4, h: 0.65, fontSize: 32, bold: true, color: INK });
    s.addText(p.desc, { x: 0.8 + i * 4.18, y: 3.65, w: 3.4, h: 1.1, fontSize: 12.5, color: INK2 });
  });
  s.addShape(pptx.ShapeType.roundRect, { x: 0.55, y: 5.3, w: 12.22, h: 1.3, fill: { color: SURFACE }, line: { color: "203A42", width: 1 } });
  s.addText("Estimated Variable Cost (3-min AI + optional managed voice): ~$0.098 / session", { x: 0.85, y: 5.5, w: 11.6, h: 0.38, fontSize: 14, bold: true, color: OK });
  s.addText("At 100 sessions/mo on $99 Starter → ~$9.80 variable cost (~90% gross margin before support & CAC). Scripted & browser speech reduce API spend to near zero. Pricing requires buyer validation.", {
    x: 0.85, y: 5.9, w: 11.6, h: 0.55, fontSize: 12, color: INK2,
  });
}

// Slide 8 — Pilot Proposal & Expansion
{
  const s = pptx.addSlide();
  addBase(s, "Next Step & Roadmap", "Start with a 2-week Ho Chi Minh City hotel pilot.", 8);
  const trImg = imgIfExists("12-trainer-desk-1440.png");
  if (trImg) {
    s.addImage({ path: trImg, x: 6.5, y: 2.15, w: 6.25, h: 3.52 });
  }
  s.addText("Two-week pilot ask", { x: 0.55, y: 2.25, w: 5.6, h: 0.4, fontSize: 20, bold: true, color: GOLD });
  s.addText(
    "• 1 independent hotel or hospitality college\n• 10 front-desk trainees + 1 supervisor\n• Upload 1 real handbook into isolated Policy Studio\n• Measure completion, first-pass violations, escalation quality & supervisor minutes",
    { x: 0.55, y: 2.75, w: 5.6, h: 2.1, fontSize: 14, color: INK }
  );
  s.addText("Expansion path", { x: 0.55, y: 4.95, w: 5.6, h: 0.35, fontSize: 16, bold: true, color: GOLD });
  s.addText("Boutique Hotels → Hotel Chains → Colleges → Restaurants · Retail · Call Centers · Aviation", {
    x: 0.55, y: 5.35, w: 5.6, h: 0.75, fontSize: 13.5, color: INK2,
  });
  s.addText("Zero fabricated customers, metrics, or revenue claims.", {
    x: 6.5, y: 5.85, w: 6.25, h: 0.35, fontSize: 11, color: ERR, italic: true,
  });
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
await pptx.writeFile({ fileName: OUT });
console.log("Generated editable PPTX:", OUT);
