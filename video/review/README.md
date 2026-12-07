# Narrated review preview

This 13.4-second composition is an audition for the final product film. It uses the actual Chromium recording of the mainnet-connected redesign and one Kokoro Michael neural voice. The captions are included separately as WebVTT.

To reproduce with Remotion 4.0.548, put the composition in an isolated Remotion workspace and copy the redesign capture to `public/replay.webm`. Generate `narration-raw.wav` with the pinned Kokoro ONNX 1.0 model, its voice pack and `narrate.py`, then normalize it to `public/narration.wav`. Render composition `LastDrop-Creative-Review` as H.264 with AAC audio.

The interactive demo is available separately at `/demo`. The site's native video player accepts an approved public video through `VITE_DEMO_VIDEO` and uses `/demo-poster.webp` and `/demo-captions.vtt` for the companion assets. The deployed preview uses the pre-video copy until publication of an approved film.
