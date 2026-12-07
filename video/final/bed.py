import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

work = Path(sys.argv[1])
duration = json.loads((work / "timing.json").read_text())[-1]["end"]
rate = 48000
t = np.arange(duration * rate, dtype=np.float32) / rate
bed = np.zeros_like(t)
for frequency, balance, period in [(130.81, .27, 13), (196, .23, 17), (261.63, .23, 23), (329.63, .16, 29)]:
    level = .42 + .24 * np.sin(2 * np.pi * t / period)
    bed += balance * level * np.sin(2 * np.pi * frequency * t)
fade = np.minimum(np.clip(t / 2.5, 0, 1), np.clip((duration - t) / 2, 0, 1))
sf.write(work / "bed.wav", bed * fade * .019, rate)
