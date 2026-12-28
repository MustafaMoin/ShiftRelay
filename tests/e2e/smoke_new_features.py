import json
import os
import re
import time
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000")
CHROME = os.getenv("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
SHOTS = os.path.join(os.path.dirname(__file__), "..", "..", "screenshots")
os.makedirs(SHOTS, exist_ok=True)


def main():
    results = []
    console_errors = []

    with sync_playwright() as pw:
        args = {"args": ["--no-sandbox"]}
        if os.path.exists(CHROME):
            args["executable_path"] = CHROME
        browser = pw.chromium.launch(**args)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)

        # 1. Branded 404 page
        resp404 = page.goto(f"{BASE_URL}/this-route-does-not-exist", wait_until="networkidle")
        assert resp404 is not None and resp404.status == 404, f"Expected 404, got {resp404.status if resp404 else None}"
        body404 = page.inner_text("body")
        assert "404" in body404 or "not found" in body404.lower(), f"404 page missing copy: {body404[:200]}"
        page.screenshot(path=os.path.join(SHOTS, "v2-404.png"))
        results.append("PASS: Branded 404 page returns HTTP 404")

        # 2. Verify-email & reset-password & /login?invite=
        r_ve = page.goto(f"{BASE_URL}/verify-email", wait_until="networkidle")
        assert r_ve is not None and r_ve.status == 200
        page.screenshot(path=os.path.join(SHOTS, "v2-verify-email.png"))
        r_rp = page.goto(f"{BASE_URL}/reset-password", wait_until="networkidle")
        assert r_rp is not None and r_rp.status == 200
        r_li = page.goto(f"{BASE_URL}/login?invite=tok_sample_123456", wait_until="networkidle")
        assert r_li is not None and r_li.status == 200
        assert "invitation detected" in page.inner_text("body").lower()
        results.append("PASS: /verify-email, /reset-password, and /login?invite= render cleanly")

        # 3. Register -> local email outbox -> verify token -> replay rejected
        uniq_email = f"smoke.{int(time.time())}@palmhouse.test"
        reg = ctx.request.post(
            f"{BASE_URL}/api/auth/register",
            headers={"origin": BASE_URL},
            data={
                "email": uniq_email,
                "password": "SmokeTest!Password2026",
                "fullName": "Smoke Tester",
                "organizationName": "Smoke Test Inn",
                "locale": "en",
            },
        )
        reg_json = reg.json()
        assert reg.status == 201 and reg_json.get("emailDeliveryMode") == "local_outbox", f"reg failed: {reg.status} {reg_json}"

        # Non-admin blocked from outbox
        non_adm_ob = ctx.request.get(f"{BASE_URL}/api/admin/outbox")
        assert non_adm_ob.status == 403, f"Expected 403 for non-admin outbox, got {non_adm_ob.status}"

        # New org sole owner cannot demote self (409 LAST_OWNER)
        org_info = ctx.request.get(f"{BASE_URL}/api/org").json()
        sole_mem_id = org_info["members"][0]["id"]
        demote = ctx.request.patch(
            f"{BASE_URL}/api/org/members/{sole_mem_id}",
            headers={"origin": BASE_URL},
            data={"role": "trainee"},
        )
        assert demote.status == 409 and demote.json().get("error", {}).get("code") == "LAST_OWNER", f"Expected LAST_OWNER, got {demote.status} {demote.text()}"

        # Create invite & revoke it
        inv = ctx.request.post(
            f"{BASE_URL}/api/org",
            headers={"origin": BASE_URL},
            data={"email": "temp.staff@example.test", "role": "trainee"},
        )
        assert inv.status == 201, f"invite failed: {inv.status} {inv.text()}"
        inv_id = inv.json()["invitationId"]
        del_inv = ctx.request.delete(f"{BASE_URL}/api/org/invitations/{inv_id}", headers={"origin": BASE_URL})
        assert del_inv.status == 200, f"revoke failed: {del_inv.status} {del_inv.text()}"

        # Stripe sandbox checkout returns zero-charge sandbox_local
        chk = ctx.request.patch(
            f"{BASE_URL}/api/org",
            headers={"origin": BASE_URL},
            data={"planTier": "starter", "startCheckout": True},
        )
        chk_json = chk.json()
        assert chk.status == 200 and chk_json.get("checkout", {}).get("mode") == "sandbox_local", f"checkout failed: {chk_json}"
        results.append("PASS: Register outbox, non-admin 403 outbox, LAST_OWNER 409, invite revoke, Stripe sandbox fallback")

        # 4. Login as Platform Admin -> read outbox -> verify email token -> reject replay
        login_adm = ctx.request.post(
            f"{BASE_URL}/api/auth/login",
            headers={"origin": BASE_URL},
            data={"email": "admin@shiftrelay.demo", "password": "ShiftRelay!Demo2026"},
        )
        assert login_adm.status == 200, f"admin login failed: {login_adm.text()}"
        ob = ctx.request.get(f"{BASE_URL}/api/admin/outbox").json()
        emails = ob.get("emails", [])
        match = next((e for e in emails if e["recipient"] == uniq_email), None)
        assert match is not None and match.get("action_url"), f"No verification email for {uniq_email}"
        tok = parse_qs(urlparse(match["action_url"]).query)["token"][0]
        v1 = ctx.request.post(f"{BASE_URL}/api/auth/verify-email", headers={"origin": BASE_URL}, data={"token": tok})
        assert v1.status == 200 and v1.json().get("ok") is True, f"verify failed: {v1.text()}"
        v2 = ctx.request.post(f"{BASE_URL}/api/auth/verify-email", headers={"origin": BASE_URL}, data={"token": tok})
        assert v2.status == 400, f"Expected 400 on token replay, got {v2.status}"
        results.append("PASS: Platform admin outbox read + one-time email token verification + replay rejection")

        # Screenshot updated /admin as Platform Admin
        page.goto(f"{BASE_URL}/admin", wait_until="networkidle")
        page.wait_for_selector("text=Local email outbox", timeout=10000)
        page.wait_for_timeout(200)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "Overflow on /admin"
        page.screenshot(path=os.path.join(SHOTS, "v2-admin.png"), full_page=True)
        results.append("PASS: /admin renders members, invites, sandbox billing, and local email outbox without overflow")

        # 5. Login as Palm House owner -> check /api/analytics skillBreakdown -> screenshot /trainer
        login_owner = ctx.request.post(
            f"{BASE_URL}/api/auth/login",
            headers={"origin": BASE_URL},
            data={"email": "owner@palmhouse.demo", "password": "ShiftRelay!Demo2026"},
        )
        assert login_owner.status == 200
        an = ctx.request.get(f"{BASE_URL}/api/analytics").json()
        skills = an.get("skillBreakdown", [])
        assert len(skills) >= 5, f"Expected >=5 skillBreakdown rows, got {len(skills)}: {an}"
        page.goto(f"{BASE_URL}/trainer", wait_until="networkidle")
        page.wait_for_selector("#skill-gap-heading", timeout=10000)
        page.wait_for_timeout(200)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "Overflow on /trainer"
        page.screenshot(path=os.path.join(SHOTS, "v2-trainer-skills.png"), full_page=True)
        results.append(f"PASS: /trainer renders real DB skillBreakdown SVG chart ({len(skills)} categories)")

        # Clear intentional negative-test 404/403 browser console messages (only keep unexpected)
        unexpected = [
            e for e in console_errors
            if not re.search(r"status of 404|status of 403", e)
        ]

        ctx.close()
        browser.close()

    print(json.dumps({"results": results, "unexpectedConsoleErrors": unexpected}, indent=2))
    assert not unexpected, f"Unexpected console errors: {unexpected}"


if __name__ == "__main__":
    main()
