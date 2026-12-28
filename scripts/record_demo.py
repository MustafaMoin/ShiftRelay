import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "screenshots"
DEMO_DIR = ROOT / "demo"
DEMO_DIR.mkdir(parents=True, exist_ok=True)
OUT_MP4 = DEMO_DIR / "ShiftRelay-Demo.mp4"

FRAMES = [
    ("01-landing-hero-1440.png", 5.0),
    ("06-simulation-active-1440.png", 4.5),
    ("08-policy-drawer-1440.png", 4.0),
    ("07-booking-lookup-1440.png", 4.5),
    ("06b-simulation-vi-1440.png", 3.5),
    ("10-comparison-50-vs-100-1440.png", 6.0),
    ("09-decision-replay-drawer-1440.png", 4.0),
    ("12-trainer-desk-1440.png", 4.0),
    ("17-pricing-1440.png", 4.5),
]

def main():
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("System ffmpeg not found in PATH.")

    list_file = DEMO_DIR / "_frames.txt"
    lines = []
    for name, dur in FRAMES:
        p = SHOTS / name
        if p.exists():
            lines.append(f"file '{p.resolve().as_posix()}'")
            lines.append(f"duration {dur}")
    last_p = SHOTS / FRAMES[-1][0]
    lines.append(f"file '{last_p.resolve().as_posix()}'")
    list_file.write_text("\n".join(lines), encoding="utf-8")

    subprocess.run(
        [
            ffmpeg, "-y",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-vf", "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#071318,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", "23",
            "-r", "24", "-movflags", "+faststart",
            str(OUT_MP4),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    list_file.unlink(missing_ok=True)
    print(f"Encoded demo MP4: {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)")

    ffprobe = shutil.which("ffprobe")
    if ffprobe:
        res = subprocess.run(
            [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(OUT_MP4)],
            capture_output=True, text=True, check=True,
        )
        print("Verified duration (sec):", res.stdout.strip())

if __name__ == "__main__":
    main()
