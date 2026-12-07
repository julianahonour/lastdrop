import json
from pathlib import Path
import statistics
import subprocess
import sys

work = Path(sys.argv[1])
exports = Path(sys.argv[2])
master = exports / "LastDrop-final-master.mp4"
timing = json.loads((work / "timing.json").read_text())
assert len(timing) == 8 and timing[0]["start"] == 0 and timing[-1]["end"] == 153
out = exports / "qa-frames"
out.mkdir(exist_ok=True)

def ffmpeg(*args, capture=False):
    return subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *map(str, args)],
                          check=True, stdout=subprocess.PIPE if capture else None).stdout

for index, scene in enumerate(timing, 1):
    for label, point in [("first", scene["start"] + .08), ("last", scene["end"] - .12)]:
        ffmpeg("-ss", point, "-i", master, "-frames:v", 1, "-vf", "scale=960:540",
               out / f"scene-{index}-{label}.png")

# Inspect the right-hand video and still panels at four frames per second.
# A white or black loading frame has almost no luminance spread across the crop.
for label, start, length, crop in [
    ("homepage", 27.16, 8.68, "800:450:1010:260"),
    ("walkthrough", 44.16, 22.68, "690:375:1120:400"),
    ("gift", 82.64, 2.20, "750:380:1040:300"),
]:
    size = 32 * 18
    raw = ffmpeg("-ss", start, "-i", master, "-t", length, "-an",
                 "-vf", f"fps=4,crop={crop},scale=32:18,format=gray", "-f", "rawvideo", "pipe:1", capture=True)
    spreads = [statistics.pstdev(raw[offset:offset + size]) for offset in range(0, len(raw), size)]
    assert spreads and min(spreads) > 6, (label, spreads)
    if label != "gift":
        assert len(set(raw[offset:offset + size] for offset in range(0, len(raw), size))) > 1, label
    print(f"{label}: {len(spreads)} samples, minimum luminance spread {min(spreads):.1f}")
