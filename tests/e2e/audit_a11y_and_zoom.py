import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000")
ROOT = Path(__file__).resolve().parents[2]
AXE_JS = (ROOT / "node_modules" / "axe-core" / "axe.min.js").read_text(encoding="utf-8")
CHROME = os.getenv("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")

PAGES = [
    ("/", "Landing"),
    ("/simulate/missing-booking", "Simulation Active"),
    ("/pricing", "Pricing"),
    ("/login", "Login"),
    ("/register", "Register"),
    ("/verify-email", "Verify Email"),
    ("/reset-password", "Reset Password"),
    ("/dashboard", "Dashboard (Guest)"),
    ("/privacy", "Privacy"),
    ("/terms", "Terms"),
]

def main():
    summary = {"pages": [], "zoom200": [], "keyboardFocus": None}
    critical_or_serious = []

    with sync_playwright() as pw:
        args = {"args": ["--no-sandbox"]}
        if os.path.exists(CHROME):
            args["executable_path"] = CHROME
        browser = pw.chromium.launch(**args)

        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()

        for route, label in PAGES:
            page.goto(f"{BASE_URL}{route}", wait_until="networkidle")
            if route.startswith("/simulate/"):
                page.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(200)
            page.evaluate(AXE_JS)
            res = page.evaluate("""async () => {
              const r = await axe.run(document, {
                runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
              });
              return r.violations.map(v => ({
                id: v.id,
                impact: v.impact,
                help: v.help,
                nodes: v.nodes.length,
                targets: v.nodes.slice(0, 3).map(n => n.target.join(' '))
              }));
            }""")
            serious = [v for v in res if v["impact"] in ("critical", "serious")]
            for v in serious:
                critical_or_serious.append({"page": label, **v})
            summary["pages"].append({"route": route, "label": label, "totalViolations": len(res), "violations": res})

        # Keyboard-only Tab + visible focus check on Simulation page
        page.goto(f"{BASE_URL}/simulate/missing-booking", wait_until="networkidle")
        page.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
        focused = []
        for _ in range(8):
            page.keyboard.press("Tab")
            info = page.evaluate("""() => {
              const el = document.activeElement;
              const cs = el ? getComputedStyle(el) : null;
              return el ? { tag: el.tagName, text: (el.innerText||'').trim().slice(0,30), outline: cs?.outlineStyle } : null;
            }""")
            focused.append(info)
        summary["keyboardFocus"] = focused
        ctx.close()

        # 200% Zoom Reflow Check (720px CSS viewport at DPR 2 mirrors 1440px desktop @ 200% zoom)
        zctx = browser.new_context(viewport={"width": 720, "height": 450}, device_scale_factor=2)
        zp = zctx.new_page()
        for route in ["/", "/simulate/missing-booking", "/pricing", "/dashboard"]:
            zp.goto(f"{BASE_URL}{route}", wait_until="networkidle")
            if route.startswith("/simulate/"):
                zp.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
            zp.evaluate("document.fonts.ready")
            sw = zp.evaluate("document.documentElement.scrollWidth")
            iw = zp.evaluate("window.innerWidth")
            summary["zoom200"].append({"route": route, "scrollWidth": sw, "innerWidth": iw, "pass": sw <= iw + 1})
        zctx.close()
        browser.close()

    out = ROOT / "documentation" / "a11y-audit.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps({
        "criticalOrSeriousCount": len(critical_or_serious),
        "criticalOrSerious": critical_or_serious,
        "zoom200Pass": all(z["pass"] for z in summary["zoom200"]),
        "zoom200": summary["zoom200"],
        "reportPath": str(out),
    }, indent=2))

    if critical_or_serious:
        sys.exit(1)

if __name__ == "__main__":
    main()
