import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from onnxruntime import InferenceSession, SessionOptions

work = Path(sys.argv[1])
scenes = json.loads(Path(__file__).with_name("narration.json").read_text())
options = SessionOptions()
options.intra_op_num_threads = 2
options.inter_op_num_threads = 1
voice = Kokoro.from_session(InferenceSession(str(work / "kokoro.onnx"), sess_options=options,
                                           providers=["CPUExecutionProvider"]), str(work / "voices.bin"))
work.joinpath("voices").mkdir(exist_ok=True)
timeline = np.zeros(175 * 24000, dtype=np.float32)
timing = []
scene_start = 0
cues = []

def timestamp(seconds):
    millis = round(seconds * 1000)
    return f"{millis // 3600000:02}:{millis // 60000 % 60:02}:{millis // 1000 % 60:02}.{millis % 1000:03}"

for index, scene in enumerate(scenes):
    lines = []
    for line_index, line in enumerate(scene["lines"]):
        speech = line.replace("TapeOut", "Tape Out").replace("USDC", "U S D C")
        speech = speech.replace("495-gate", "four hundred and ninety-five gate").replace("45 cents", "forty-five cents")
        stem = work / "voices" / f"{index+1}-{line_index+1}.wav"
        if "--resume" in sys.argv and stem.exists():
            samples, rate = sf.read(stem, dtype="float32")
        else:
            samples, rate = voice.create(speech, voice="am_michael", speed=0.98, lang="en-us")
            sf.write(stem, samples, rate)
        assert rate == 24000
        lines.append(samples)
    length = sum(map(len, lines)) / rate
    requested = scene["end"] - scene["start"]
    available = max(requested, int(np.ceil(length + 0.35 * max(0, len(lines) - 1) + 0.35)))
    scene_end = scene_start + available
    timing.append({"start": scene_start, "end": scene_end, "nominal": requested})
    gap = min(0.85, max(0.22, (available - length - 0.6) / max(1, len(lines)-1)))
    cursor = scene_start + 0.12
    for line_index, (line, samples) in enumerate(zip(scene["lines"], lines)):
        if index == 3 and line_index == 2:
            cursor = max(cursor, scene_start + 22)
        finish = cursor + len(samples) / rate
        assert finish <= scene_end, f"Scene {index+1} narration exceeds its slot"
        offset = round(cursor * rate)
        timeline[offset:offset + len(samples)] = samples
        cues.append({"start": cursor, "end": finish, "text": line})
        cursor = finish + gap
    print(f"{index+1}: {length:.2f}s voiced / {available}s available", flush=True)
    scene_start = scene_end

assert scene_start < 180
sf.write(work / "narration-raw.wav", timeline[:scene_start * 24000], 24000)
(work / "timing.json").write_text(json.dumps(timing, indent=2))
(work / "captions.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2))
(work / "lastdrop.vtt").write_text("WEBVTT\n\n" + "\n".join(
    f"{timestamp(c['start'])} --> {timestamp(c['end'])}\n{c['text']}\n" for c in cues
))
