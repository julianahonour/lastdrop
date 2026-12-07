# Editable LastDrop demo film

The approved [storyboard](STORYBOARD.md) and [narration](narration.json) drive this composition. `narrate.py` uses one Kokoro Michael voice and generates timing JSON, per-line WAV stems and WebVTT. `bed.py` generates a quiet original tone bed. The browser footage and screenshots are original LastDrop and public receipt captures. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M)

## Reproduce

1. Use Remotion and Remotion Player 4.0.548 with React 19 in an isolated workspace. Copy `film.jsx`, `film.css`, `index.jsx`, `index.html` and `player.jsx` to that workspace.
2. Put the Kokoro ONNX 1.0 quantized model and voice pack at `kokoro.onnx` and `voices.bin` in the working media directory. Run `narrate.py MEDIA_DIR` with `kokoro-onnx==0.5.0` and SoundFile. Reuse partial matching stems with `--resume`. Normalize narration, then mix the optional original bed from `bed.py` beneath it. Supply the resulting WAV as `public/narration.wav`.
3. Copy generated `captions.json` and `timing.json` to the Remotion workspace. Copy the repository’s `evidence/tapeout/mainnet-release.json` as `release.json`. The `public` directory contains `logo.svg`, `home.mp4`, `walkthrough.mp4` and captured `customer.png`, `merchant.png`, `policy.png`, `proof.png`, `activity.png`, `receipt.png` and `public.png`. Add `home-poster.png` and `walkthrough-poster.png` from the actual page captures and `gift.png` from the gifting recording.
4. The composition entry point is `index.jsx` with the ID `LastDrop-Final-Demonstration`. For real-time export, serve the workspace locally with Vite and invoke `node video/final/capture.mjs LOOPBACK_URL OUTPUT_DIR`. That records the Remotion Player and eight scene QA frames. Set `LASTDROP_CLEAN_CAPTURE=1` for a clean picture export and apply the separate caption track during the master encode. Trim the recorded black preroll using FFmpeg blackdetect. Align the mixed WAV to frame zero and encode as H.264/AAC using the exact duration in `duration.txt`.
5. The review site accepts a compiled public video URL through `VITE_DEMO_VIDEO` and uses `/demo-poster.webp` and `/demo-captions.vtt`. The interactive route remains `/demo`.

The rendered film is a historical controlled demonstration. The research figure concerns outstanding U.S. gift cards, vouchers and store credits. The alt.f terms are an independent example of commercial restrictions.

A recovered recording can be assembled with `python3 video/final/align-scenes.py TIMING RANGES OUTPUT`. Supply a JSON array with one `[capture path, first frame, end frame]` entry per scene. The assembler aligns 25 fps capture segments to the authored timeline. Pass the resulting visual through `LASTDROP_ALIGNED_VISUAL` and the matching stills directory through `LASTDROP_RENDER_DIR` when calling `export.sh`. Run `verify-export.py` to extract transition frames and check the product footage regions.
