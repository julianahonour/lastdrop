import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

root = Path(sys.argv[1])
voice = Kokoro(str(root / "kokoro.onnx"), str(root / "voices.bin"))
lines = [
    "Stop losing money on services you've already paid for but cannot use.",
    "LastDrop makes eligible prepaid service credits portable. Use what you need, then gift or resell the rest.",
]
clips = []
for line in lines:
    samples, rate = voice.create(line, voice="am_michael", speed=0.96, lang="en-us")
    clips.extend([samples, np.zeros(int(0.32 * rate), dtype=samples.dtype)])
sf.write(root / "narration-raw.wav", np.concatenate(clips), rate)
