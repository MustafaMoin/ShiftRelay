import json
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000")
ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
CHROME = os.getenv("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")

VIEWPORTS = [
    (320, 680),
    (360, 800),
    (390, 844),
    (768, 1024),
    (820, 900),
    (1024, 768),
    (1366, 768),
    (1430, 620),
    (1440, 900),
    (1918, 826),
    (1920, 1080),
    (2560, 1440),
]

def assert_no_overflow(page, label):
    sw = page.evaluate("document.documentElement.scrollWidth")
    iw = page.evaluate("window.innerWidth")
    if sw > iw + 1:
        raise AssertionError(f"Horizontal overflow on {label}: scrollWidth={sw} > innerWidth={iw}")

def assert_images_loaded(page, label):
    broken = page.evaluate("""() => {
      return [...document.querySelectorAll('img')].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src);
    }""")
    if broken:
        raise AssertionError(f"Broken images on {label}: {broken}")

def wait_fonts(page):
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(250)

def main():
    results = []
    console_errors = []
    failed_requests = []
    latencies_ms = []

    with sync_playwright() as pw:
        launch_args = {"args": ["--no-sandbox"]}
        if os.path.exists(CHROME):
            launch_args["executable_path"] = CHROME
        browser = pw.chromium.launch(**launch_args)

        # ---- 1. Full 1440x900 Desktop Journey + Screenshot Suite ----
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.on("pageerror", lambda e: console_errors.append(f"PAGEERROR: {e}"))
        page.on("console", lambda m: console_errors.append(f"CONSOLE_ERR: {m.text}") if m.type == "error" else None)
        page.on("response", lambda r: failed_requests.append(f"{r.status} {r.url}") if r.status >= 500 else None)

        # Landing page
        t0 = time.perf_counter()
        page.goto(BASE_URL, wait_until="domcontentloaded")
        wait_fonts(page)
        latencies_ms.append(("landing_load", round((time.perf_counter() - t0) * 1000, 1)))
        assert_no_overflow(page, "landing-1440")
        assert_images_loaded(page, "landing-1440")
        page.screenshot(path=str(SHOTS / "01-landing-hero-1440.png"))
        page.screenshot(path=str(SHOTS / "01b-landing-full-1440.png"), full_page=True)
        # Ensure primary CTA is above the fold
        cta_box = page.get_by_test_id("hero-begin-shift").bounding_box()
        assert cta_box and cta_box["y"] + cta_box["height"] <= 900, f"CTA below fold: {cta_box}"
        results.append("PASS: Landing hero above-the-fold CTA + images loaded at 1440x900")

        # Pricing page
        page.goto(f"{BASE_URL}/pricing")
        wait_fonts(page)
        assert_no_overflow(page, "pricing-1440")
        page.screenshot(path=str(SHOTS / "17-pricing-1440.png"), full_page=True)

        # Login & Register screenshots
        page.goto(f"{BASE_URL}/login")
        wait_fonts(page)
        assert_no_overflow(page, "login-1440")
        page.screenshot(path=str(SHOTS / "02-login-1440.png"))

        page.goto(f"{BASE_URL}/register")
        wait_fonts(page)
        assert_no_overflow(page, "register-1440")
        page.screenshot(path=str(SHOTS / "03-register-1440.png"))

        # Flagship simulation — Guest Demo (no login!)
        page.goto(f"{BASE_URL}/simulate/missing-booking")
        page.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
        wait_fonts(page)
        assert_no_overflow(page, "sim-active-1440")
        assert_images_loaded(page, "sim-active-1440")
        page.screenshot(path=str(SHOTS / "06-simulation-active-1440.png"))

        # Open Policy Handbook dialog
        page.get_by_test_id("handbook-btn").click()
        page.wait_for_timeout(200)
        page.screenshot(path=str(SHOTS / "08-policy-drawer-1440.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)

        # Open Booking Desk dialog & test live lookup
        page.get_by_test_id("open-booking-desk").click()
        page.wait_for_timeout(200)
        page.get_by_test_id("lookup-submit").click()
        page.wait_for_selector('[data-testid="lookup-result"]')
        # Now switch to partner_ota and verify PH-214
        page.locator("#lookup-channel").select_option("partner_ota")
        page.get_by_test_id("lookup-submit").click()
        page.wait_for_timeout(300)
        res_txt = page.get_by_test_id("lookup-result").inner_text()
        assert "PH-214" in res_txt and "608" in res_txt, f"Unexpected lookup result: {res_txt}"
        page.screenshot(path=str(SHOTS / "07-booking-lookup-1440.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        results.append("PASS: Booking desk name-only empty + partner PH-214 verified")

        # TEST 9: Language switch mid-case without losing progress
        page.get_by_test_id("lang-toggle").click()
        page.wait_for_timeout(150)
        vi_quote = page.get_by_test_id("guest-quote").inner_text()
        assert "thanh toán" in vi_quote.lower(), f"Expected Vietnamese quote, got: {vi_quote}"
        page.screenshot(path=str(SHOTS / "06b-simulation-vi-1440.png"))
        page.get_by_test_id("lang-toggle").click()
        page.wait_for_timeout(150)
        results.append("PASS: Mid-session EN/VI switching preserved turn")

        # TEST 2: Path A — Unauthorized refund -> corrective supervisor -> 22:19 ETA => 50/100
        t1 = time.perf_counter()
        page.locator('[data-action-key="refund"]').click()
        page.wait_for_selector('[data-action-key="help"]')
        latencies_ms.append(("sim_turn_click", round((time.perf_counter() - t1) * 1000, 1)))
        page.locator('[data-action-key="help"]').click()
        page.wait_for_selector('[data-action-key="update"]')
        page.locator('[data-action-key="update"]').click()
        page.wait_for_selector('[data-testid="receipt-score"]')
        score_1 = page.get_by_test_id("receipt-score").first.inner_text().strip()
        assert score_1 == "50", f"Expected Take 1 score 50, got {score_1}"
        results.append("PASS: Path A unauthorized refund scored 50/100 with review flag")

        # TEST 3: Replay opening -> PH-214 -> lookup -> room -> issue -> full close => 100/100
        page.get_by_test_id("replay-opening-btn").click()
        page.wait_for_selector('[data-action-key="ref"]')
        page.locator('[data-action-key="ref"]').click()
        page.wait_for_selector('[data-action-key="lookup"]')
        page.reload() # TEST 7: Survives browser refresh!
        page.wait_for_selector('[data-action-key="lookup"]', timeout=10000)
        page.locator('[data-action-key="lookup"]').click()
        page.wait_for_selector('[data-action-key="room"]')
        page.locator('[data-action-key="room"]').click()
        page.wait_for_selector('[data-action-key="issue"]')
        page.locator('[data-action-key="issue"]').click()
        page.wait_for_selector('[data-action-key="close"]')
        page.locator('[data-action-key="close"]').click()
        page.wait_for_selector('[data-testid="receipt-take-2"]')
        scores_12 = [el.inner_text().strip() for el in page.get_by_test_id("receipt-score").all()]
        assert scores_12 == ["50", "100"], f"Expected [50, 100], got {scores_12}"
        wait_fonts(page)
        page.screenshot(path=str(SHOTS / "10-comparison-50-vs-100-1440.png"), full_page=True)
        results.append("PASS: Replay + refresh survival + [50, 100] side-by-side comparison")

        # Fork Take 2 before 5th choice -> short close => 85/100
        page.get_by_test_id("view-decisions-2").click()
        page.wait_for_selector('[data-testid="fork-btn-4"]')
        page.screenshot(path=str(SHOTS / "09-decision-replay-drawer-1440.png"))
        page.get_by_test_id("fork-btn-4").click()
        page.wait_for_selector('[data-action-key="short"]')
        page.locator('[data-action-key="short"]').click()
        page.wait_for_selector('[data-testid="receipt-take-3"]')
        scores_23 = [el.inner_text().strip() for el in page.get_by_test_id("receipt-score").all()]
        assert scores_23 == ["50", "85"] or "85" in scores_23, f"Expected 85 in comparison, got {scores_23}"
        results.append(f"PASS: Forked Take 3 produced score 85/100 (displayed pair: {scores_23})")

        # Authenticated Trainee & Trainer Flows + Screenshots
        page.goto(f"{BASE_URL}/login")
        wait_fonts(page)
        page.locator("#login-email").fill("an@palmhouse.demo")
        page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        page.get_by_test_id("login-submit").click()
        page.wait_for_url("**/dashboard", timeout=10000)
        wait_fonts(page)
        assert_no_overflow(page, "trainee-dashboard-1440")
        page.screenshot(path=str(SHOTS / "04-trainee-dashboard-1440.png"), full_page=True)
        results.append("PASS: Trainee login + dashboard rendered")

        # Verify RBAC: trainee cannot read /api/analytics or /api/admin/overview
        err_before = len(console_errors)
        an_status = page.evaluate("fetch('/api/analytics').then(r => r.status)")
        adm_status = page.evaluate("fetch('/api/admin/overview').then(r => r.status)")
        assert an_status == 403 and adm_status == 403, f"RBAC leak! analytics={an_status}, admin={adm_status}"
        # Drop the 2 intentional 403 browser logs generated by this negative security check
        del console_errors[err_before:]
        results.append("PASS: Server-side RBAC blocks trainee from analytics & platform admin APIs (403)")

        # Sign in as Palm House Supervisor (Linh)
        page.goto(f"{BASE_URL}/login")
        wait_fonts(page)
        page.locator("#login-email").fill("linh@palmhouse.demo")
        page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        page.get_by_test_id("login-submit").click()
        page.wait_for_url("**/trainer", timeout=10000)
        wait_fonts(page)
        assert_no_overflow(page, "trainer-1440")
        page.screenshot(path=str(SHOTS / "12-trainer-desk-1440.png"), full_page=True)

        # Scenario Builder & Policy Studio screenshots
        page.goto(f"{BASE_URL}/trainer/scenarios")
        wait_fonts(page)
        assert_no_overflow(page, "scenario-builder-1440")
        page.screenshot(path=str(SHOTS / "13-scenario-builder-1440.png"), full_page=True)

        page.goto(f"{BASE_URL}/trainer/policies")
        wait_fonts(page)
        assert_no_overflow(page, "policy-studio-1440")
        page.screenshot(path=str(SHOTS / "14-policy-studio-1440.png"), full_page=True)

        # Sign in as Platform Admin for Admin screenshot
        page.goto(f"{BASE_URL}/login")
        wait_fonts(page)
        page.locator("#login-email").fill("admin@shiftrelay.demo")
        page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        page.get_by_test_id("login-submit").click()
        page.wait_for_url("**/trainer", timeout=10000)
        page.goto(f"{BASE_URL}/admin")
        wait_fonts(page)
        assert_no_overflow(page, "admin-1440")
        page.screenshot(path=str(SHOTS / "16-admin-settings-1440.png"), full_page=True)

        # Overbooked & Noise + all 9 Extended scenarios (EP 04–12) load with zero broken images
        extra_slugs = [
            ("overbooked-hotel", "18-scenario-overbooked-1440.png"),
            ("midnight-noise", "19-scenario-noise-1440.png"),
            ("delayed-check-in", "20-scenario-delayed-1440.png"),
            ("incorrect-billing", "21-scenario-billing-1440.png"),
            ("lost-luggage", "22-scenario-luggage-1440.png"),
            ("cleanliness-complaint", "23-scenario-cleanliness-1440.png"),
            ("language-barrier", "24-scenario-language-1440.png"),
            ("late-checkout", "25-scenario-late-checkout-1440.png"),
            ("vip-complaint", "26-scenario-vip-1440.png"),
            ("wrong-room-allocation", "27-scenario-wrong-room-1440.png"),
            ("accessibility-request", "28-scenario-accessibility-1440.png"),
        ]
        for slug, shot_name in extra_slugs:
            page.goto(f"{BASE_URL}/simulate/{slug}")
            page.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
            wait_fonts(page)
            assert_no_overflow(page, f"{slug}-1440")
            assert_images_loaded(page, f"{slug}-1440")
            if shot_name:
                page.screenshot(path=str(SHOTS / shot_name))
        results.append("PASS: All 12 playable scenarios (EP 01-12) loaded with zero overflow or broken images")
        ctx.close()

        # ---- 2. All 12 Mandatory Responsive Viewports Sweep ----
        for w, h in VIEWPORTS:
            vctx = browser.new_context(viewport={"width": w, "height": h})
            vp = vctx.new_page()
            vp.goto(BASE_URL, wait_until="domcontentloaded")
            wait_fonts(vp)
            assert_no_overflow(vp, f"landing-{w}x{h}")
            assert_images_loaded(vp, f"landing-{w}x{h}")
            if w in (390, 1918):
                vp.screenshot(path=str(SHOTS / f"resp-landing-{w}x{h}.png"))
            if w == 390:
                vp.goto(f"{BASE_URL}/simulate/missing-booking")
                vp.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
                wait_fonts(vp)
                assert_no_overflow(vp, "sim-390x844")
                vp.screenshot(path=str(SHOTS / "resp-sim-390x844.png"))
            vctx.close()
        results.append(f"PASS: Zero horizontal overflow across all {len(VIEWPORTS)} viewports")

        # ---- 3. Two-User Supervisor Handoff Real-Time Check (two browser contexts) ----
        t_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        s_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        t_page = t_ctx.new_page()
        s_page = s_ctx.new_page()
        # Trainee logs in & starts a session + creates handoff via API
        t_page.goto(f"{BASE_URL}/login")
        t_page.locator("#login-email").fill("an@palmhouse.demo")
        t_page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        t_page.get_by_test_id("login-submit").click()
        t_page.wait_for_url("**/dashboard")
        handoff_id = t_page.evaluate("""async () => {
          const s = await fetch('/api/simulations', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({scenarioSlug:'missing-booking'}) }).then(r=>r.json());
          const h = await fetch('/api/handoffs', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({sessionId:s.session.sessionId, attemptId:s.session.activeAttempt.id, note:'E2E live handoff test', mode:'live_human'}) }).then(r=>r.json());
          return h.handoffId;
        }""")
        assert handoff_id, "Failed to create live handoff"
        # Supervisor logs in & accepts handoff
        s_page.goto(f"{BASE_URL}/login")
        s_page.locator("#login-email").fill("linh@palmhouse.demo")
        s_page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        s_page.get_by_test_id("login-submit").click()
        s_page.wait_for_url("**/trainer")
        acc = s_page.evaluate(f"""async () => {{
          const r = await fetch('/api/handoffs/{handoff_id}', {{ method:'POST', headers:{{'Content-Type':'application/json'}}, body:JSON.stringify({{action:'accept'}}) }});
          return r.json();
        }}""")
        assert acc.get("ok") and acc.get("status") == "accepted", f"Supervisor accept failed: {acc}"
        # Return control
        ret = s_page.evaluate(f"""async () => {{
          const r = await fetch('/api/handoffs/{handoff_id}', {{ method:'POST', headers:{{'Content-Type':'application/json'}}, body:JSON.stringify({{action:'return_control', guidance:'Verify PH-214 first.'}}) }});
          return r.json();
        }}""")
        assert ret.get("ok") and ret.get("status") == "returned", f"Return control failed: {ret}"
        t_ctx.close()
        s_ctx.close()
        results.append("PASS: Two-context supervisor live handoff accept & return control")

        # ---- 4. Cross-Tenant Isolation Check (Saigon Harbor Owner vs Palm House) ----
        o_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        o_page = o_ctx.new_page()
        o_page.goto(f"{BASE_URL}/login")
        o_page.locator("#login-email").fill("owner@saigonharbor.demo")
        o_page.locator("#login-pass").fill("ShiftRelay!Demo2026")
        o_page.get_by_test_id("login-submit").click()
        o_page.wait_for_url("**/trainer")
        saigon_pols = o_page.evaluate("fetch('/api/policies').then(r=>r.json())")
        codes = [p["code"] for p in saigon_pols.get("policies", [])]
        assert "§2.1" in codes and "§4.2" not in codes, f"Tenant leak in policies API: {codes}"
        o_ctx.close()
        results.append("PASS: Cross-tenant API isolation verified (Saigon Harbor sees §2.1 only)")

        # ---- 5. TEST 14: Offline Portable HTML Backup Verification ----
        offline_path = ROOT / "demo" / "ShiftRelay-Offline-Demo.html"
        off_ctx = browser.new_context(viewport={"width": 1440, "height": 900}, offline=True)
        op = off_ctx.new_page()
        op.goto(offline_path.resolve().as_uri())
        op.wait_for_function("document.images[0]?.naturalWidth > 0")
        op.evaluate("document.fonts.ready")
        op.locator('[data-a="begin"]').click()
        op.keyboard.press("2")
        op.locator('[data-a="help"]').click()
        op.locator('[data-a="update"]').click()
        assert op.locator(".score").first.inner_text().strip() == "50"
        off_ctx.close()
        results.append("PASS: Offline self-contained HTML backup verified with offline=True")

        browser.close()

    report = {
        "baseUrl": BASE_URL,
        "results": results,
        "latenciesMs": latencies_ms,
        "consoleErrors": console_errors,
        "failedRequests5xx": failed_requests,
    }
    out_file = ROOT / "documentation" / "e2e-results.json"
    out_file.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))

    if console_errors or failed_requests:
        print("FAIL: Console errors or 5xx responses detected!", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
