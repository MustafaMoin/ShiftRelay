import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.getenv("BASE_URL", "http://127.0.0.1:3000")
ROOT = Path(__file__).resolve().parents[1]
OUT_MP4 = ROOT / "demo" / "ShiftRelay-Demo.mp4"
CHROME = os.getenv("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")

def main():
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("ffmpeg not found in PATH")

    frames_dir = Path(tempfile.mkdtemp(prefix="sr_live_vid_"))
    frame_meta = []  # (path, elapsed_sec)
    t_start = time.perf_counter()

    def snap(page, hold=0.0):
        # Capture genuine live rendered frame
        idx = len(frame_meta)
        p = frames_dir / f"f_{idx:05d}.png"
        page.screenshot(path=str(p))
        frame_meta.append((p, time.perf_counter() - t_start))
        if hold > 0:
            time.sleep(hold)
            p2 = frames_dir / f"f_{idx+1:05d}.png"
            shutil.copyfile(p, p2)
            frame_meta.append((p2, time.perf_counter() - t_start))

    def move_and_click(page, locator, pause_before=0.4, pause_after=0.9):
        box = locator.bounding_box()
        if box:
            page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, steps=6)
            snap(page, 0.25)
        time.sleep(pause_before)
        locator.click()
        page.wait_for_timeout(280)
        snap(page, pause_after)

    try:
        with sync_playwright() as pw:
            args = {"args": ["--no-sandbox"]}
            if os.path.exists(CHROME):
                args["executable_path"] = CHROME
            browser = pw.chromium.launch(**args)
            ctx = browser.new_context(viewport={"width": 1280, "height": 720})
            page = ctx.new_page()

            # Inject crisp gold visual cursor pointer so judges follow every real click!
            page.add_init_script("""() => {
              document.addEventListener('DOMContentLoaded', () => {
                const c = document.createElement('div');
                c.style.cssText = 'position:fixed;z-index:99999;width:18px;height:18px;border-radius:50%;border:2px solid #f1c58a;background:rgba(241,197,138,0.28);pointer-events:none;transform:translate(-50%,-50%);transition:transform 0.08s ease;left:-40px;top:-40px;box-shadow:0 0 12px rgba(241,197,138,0.55);';
                document.body.appendChild(c);
                window.addEventListener('mousemove', e => { c.style.left = e.clientX+'px'; c.style.top = e.clientY+'px'; });
                window.addEventListener('mousedown', () => { c.style.transform = 'translate(-50%,-50%) scale(0.75)'; });
                window.addEventListener('mouseup', () => { c.style.transform = 'translate(-50%,-50%) scale(1)'; });
              });
            }""")

            # 1. Hero opening
            page.goto(BASE_URL, wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            snap(page, 2.6)

            # 2. Enter flagship simulation
            move_and_click(page, page.get_by_test_id("hero-begin-shift"), 0.4, 1.4)
            page.wait_for_selector('[data-testid="guest-quote"]', timeout=10000)
            snap(page, 1.8)

            # 3. Open Handbook §4.2
            move_and_click(page, page.get_by_test_id("handbook-btn"), 0.3, 1.6)
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)
            snap(page, 0.5)

            # 4. Toggle EN -> VI -> EN live mid-turn
            move_and_click(page, page.get_by_test_id("lang-toggle"), 0.3, 1.5)
            move_and_click(page, page.get_by_test_id("lang-toggle"), 0.3, 0.8)

            # 5. Path A: Unauthorized refund mistake -> supervisor -> 22:19 (50/100)
            move_and_click(page, page.locator('[data-action-key="refund"]'), 0.4, 1.3)
            move_and_click(page, page.locator('[data-action-key="help"]'), 0.4, 1.2)
            move_and_click(page, page.locator('[data-action-key="update"]'), 0.4, 2.0)

            # 6. Replay opening -> live Booking Desk lookup (empty -> PH-214 verified) -> 100/100
            move_and_click(page, page.get_by_test_id("replay-opening-btn"), 0.4, 0.9)
            move_and_click(page, page.get_by_test_id("open-booking-desk"), 0.3, 0.6)
            move_and_click(page, page.get_by_test_id("lookup-submit"), 0.3, 1.0)
            page.locator("#lookup-channel").select_option("partner_ota")
            move_and_click(page, page.get_by_test_id("lookup-submit"), 0.3, 1.8)
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)

            for key in ["ref", "lookup", "room", "issue", "close"]:
                move_and_click(page, page.locator(f'[data-action-key="{key}"]'), 0.3, 0.95)
            snap(page, 2.8)

            # 7. Open Decision Log Drawer -> Fork Step 5 -> key-only (85/100)
            move_and_click(page, page.get_by_test_id("view-decisions-2"), 0.3, 1.5)
            move_and_click(page, page.get_by_test_id("fork-btn-4"), 0.3, 1.0)
            move_and_click(page, page.locator('[data-action-key="short"]'), 0.3, 2.2)

            # 8. Show all 12 scenarios on Dashboard + Pricing unit economics
            page.goto(f"{BASE_URL}/dashboard", wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            snap(page, 2.0)
            page.evaluate("window.scrollTo(0, 620)")
            page.wait_for_timeout(350)
            snap(page, 2.4)

            page.goto(f"{BASE_URL}/pricing", wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            snap(page, 2.8)

            ctx.close()
            browser.close()

        # Build ffmpeg concat manifest matching real wall-clock timings (capped nicely)
        list_file = frames_dir / "concat.txt"
        lines = []
        for i in range(len(frame_meta)):
            p, ts = frame_meta[i]
            if i + 1 < len(frame_meta):
                dur = max(0.08, min(3.5, frame_meta[i + 1][1] - ts))
            else:
                dur = 2.0
            lines.append(f"file '{p.as_posix()}'")
            lines.append(f"duration {dur:.3f}")
        lines.append(f"file '{frame_meta[-1][0].as_posix()}'")
        list_file.write_text("\n".join(lines), encoding="utf-8")

        subprocess.run(
            [
                ffmpeg, "-y",
                "-f", "concat", "-safe", "0", "-i", str(list_file),
                "-vf", "scale=1280:720,format=yuv420p",
                "-c:v", "libx264", "-preset", "medium", "-crf", "23",
                "-r", "24", "-movflags", "+faststart",
                str(OUT_MP4),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        print(f"Live-cursor demo MP4 encoded: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes, {len(frame_meta)} frames)")
        ffprobe = shutil.which("ffprobe")
        if ffprobe:
            dur_out = subprocess.run(
                [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(OUT_MP4)],
                capture_output=True, text=True, check=True,
            )
            print("Verified duration (sec):", dur_out.stdout.strip())
    finally:
        shutil.rmtree(frames_dir, ignore_errors=True)

if __name__ == "__main__":
    main()
