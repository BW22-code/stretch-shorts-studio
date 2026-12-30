---
name: make-short
description: Turn a raw stretching video clip into a finished 1080x1920 Korean YouTube Short / Instagram Reel with automated video movement analysis, 2.3x zoomed kinetic muscle animations, warm wellness styling, Edge TTS voiceover, and safe-zone subtitles using Remotion.
---

# Make Stretching Short (`make-short`)

Use this skill whenever the user wants to produce a new stretching or mobility YouTube Short / Instagram Reel from a raw video clip (in `input/`, uploaded to the project, or a demo backdrop).

## Workflow

1. **Inspect & visually analyze the input footage (MANDATORY)**
   - Locate the user's video clip in `input/` (or copy an uploaded clip into `input/`).
   - Run `npm run inspect -- <video-path>` to read resolution, fps, duration, and rotation.
   - **Run `npm run sample-frames -- <video-path> output/_frames 5`** and visually inspect all 5 extracted JPEG frames!
   - From the actual frames, identify:
     - **Which body parts & muscles are actively stretching/moving** at each stage (e.g., elbows on wall pressing chest forward → `thoracic`, `chest`, `shoulders`, `motion: "open"`, `zoom: "upper"`).
     - **Room lighting & vibe:** Bright/warm home or pilates interior → `theme: "warm-wellness"` (default); dark moody gym/studio → `theme: "dark-editorial"`.
     - **Subject position on screen:** Place `arrow` (`x, y`) cleanly next to the moving joint/chest/limb without overlapping the face or colliding with `BreathTimer` (`y ≈ 970, left: 64`) or `AnatomyOverlay` (top-left).

2. **Generate pose-matched 3D photorealistic anatomy overlay (RECOMMENDED when `generate_image` is available)**
   - Using the best peak-stretch sampled frame from `output/_frames/` as `ImagePaths` reference, call `generate_image` to create a cropped upper/core/lower **translucent frosted-glass 3D medical anatomy illustration matching the exact stretching posture**, with ONLY the actively stretching muscles rendered as glowing striated warm terracotta-coral 3D muscle fibers on a **pure solid `#FFFFFF` white background** (zero text, zero borders, zero wall/furniture).
   - Convert it to a box-free transparent PNG with soft bottom edge fade:
     `npm run cutout-anatomy -- <generated-image-path> episodes/<slug>/anatomy-3d.png`
   - Reference `"mediaSrc": "anatomy-3d.png"` inside the segment's `anatomy` object (supports both transparent 3D `.png` images with automatic 2.5D breathing/glow motion AND 3D `.mp4` animation clips from Veo/Kling/Runway, with `"layout": "floating"` default or `"layout": "top-inset"` for close-up spine/disc relief clips).
   - If image generation is unavailable, omit `mediaSrc` to fall back cleanly to the built-in 2.3× zoomed kinetic SVG silhouettes.

3. **Author `episodes/<slug>/episode.json`**
   - Choose a clean lowercase hyphenated `<slug>` (e.g. `wall-chest-open`, `ankle-pumping`, `cobra-child-pose`).
   - Follow the high-retention 6-segment structure from `AGENTS.md`:
     - `hook` (`introHook` headline with `\n` line break + short `subline`)
     - `anatomy` (box-free **regional close-up** silhouette with `zoom: "auto"` [2.3× upper/core/lower close-up], `motion: "open" | "elongate" | "pump" | "rotate"`, 1–2 valid `(view, muscle)` pairs matching the observed movement, and concise Korean `label`)
     - `setup` (clear starting position)
     - `action` / `breath-hold` (`arrow` positioned from sampled frames + `breathTimer` with matching `pauseAfterMs`)
     - `caution` (`postureCue` with `type: "dont"`)
     - `outro` (clear rep/set takeaway with `postureCue` `type: "do"`)
   - Keep each segment concise (~16–28 Korean characters) with 1 `**keyword**` highlight so subtitles sit cleanly in 1–2 balanced lines.
   - Reference `episodes/sample-thoracic-open-book/episode.json` for exact schema structure, and ensure every `(view, muscle)` pair is valid (`front` / `back` / `side` coverage listed in `AGENTS.md`).

3. **Generate TTS & QA preview frames first**
   - Run `npm run build-episode -- <slug> -- --force-tts --qa-only`.
   - Visually inspect every PNG in `output/<slug>-qa/`:
     - Soft, warm contrast over the actual video background (no muddy shadows or harsh tech boxes)
     - Zoomed anatomy close-up (`upper`/`core`/`lower`) clearly shows the active moving muscles with kinetic stretch arrows
     - No overlap between `BreathTimer`/`DirectionArrow` and the person's face or primary moving arm
     - Clean Korean wrapping (no 1–2 char orphan lines) and strict safe-zone clearance (`x <= 890px`, `y <= 1480px`)
   - Refine `episodes/<slug>/episode.json` and re-run `--qa-only` if anything looks off (pass `--force-tts` only if narration text or pauses changed).

4. **Render the final MP4 and verify**
   - Run `npm run build-episode -- <slug>`.
   - Verify the final file via `npm run inspect -- output/<slug>.mp4` (`1080×1920`, `30fps`, `hasAudio: true`).
   - Share the rendered MP4 path (or embed/upload to Drive if requested), duration, voice used, and sequence summary with the user.
