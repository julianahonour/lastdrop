"""Join recovered capture ranges to the authored scene timing, without altering audio."""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("timing", type=Path)
parser.add_argument("ranges", type=Path, help="JSON array of [capture path, first frame, end frame]")
parser.add_argument("output", type=Path)
args = parser.parse_args()
scenes = json.loads(args.timing.read_text())
ranges = json.loads(args.ranges.read_text())
if len(scenes) != len(ranges):
    parser.error("Supply one capture range per scene")

with tempfile.TemporaryDirectory(dir=args.output.resolve().parent) as folder:
    concat = Path(folder) / "concat.txt"
    files = []
    for index, (scene, (source, first, end)) in enumerate(zip(scenes, ranges)):
        duration = scene["end"] - scene["start"]
        span = (end - first) / 25
        output = Path(folder) / f"scene-{index + 1}.mp4"
        subprocess.run([
            "ffmpeg", "-v", "error", "-ss", str(first / 25), "-threads", "2", "-i", source,
            "-filter_threads", "1", "-vf",
            f"trim=duration={span},setpts=(PTS-STARTPTS)*{duration / span},fps=25,tpad=stop_mode=clone:stop_duration=0.25",
            "-an", "-frames:v", str(round(duration * 25)), "-c:v", "libx264", "-threads", "2",
            "-preset", "ultrafast", "-crf", "16", "-pix_fmt", "yuv420p", str(output),
        ], check=True)
        files.append(f"file '{output.name}'\n")
    concat.write_text("".join(files))
    subprocess.run([
        "ffmpeg", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(concat),
        "-c", "copy", str(args.output),
    ], check=True)
