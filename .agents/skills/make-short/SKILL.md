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

2. **Design `episodes/<slug>/episode.json` for Instagram Reels & Meta Muse 3D Split**
   - Choose a clean lowercase hyphenated `<slug>` (e.g. `wall-chest-open`, `ankle-pumping`, `cobra-child-pose`).
   - Follow the high-retention 6-segment structure from `AGENTS.md`:
     - `hook` (`introHook` headline with `\n` line break + short `subline`)
     - `anatomy` (1–2 valid `(view, muscle)` pairs matching the observed movement, concise Korean `label`, `stepBadge: "01"`, and **`musePromptHint`** describing the exact stretching posture observed in `output/_frames/` in clear English so Meta Muse Video 2 generates an accurate 3D moving anatomy clip!)
     - `setup` (clear starting position)
     - `action` / `breath-hold` (`arrow` positioned from sampled frames + `breathTimer` with matching `pauseAfterMs`)
     - `caution` (`postureCue` with `type: "dont"`)
     - `outro` (clear rep/set takeaway with `postureCue` `type: "do"`)
   - Keep each segment concise (~16–28 Korean characters) with 1 `**keyword**` highlight so subtitles sit cleanly in 1–2 balanced lines.
   - If the user has ALREADY uploaded Meta Muse 3D MP4 clip(s), save them to `public/anatomy/<slug>-<segment-id>.mp4` and set `"mediaSrc": "anatomy/<slug>-<segment-id>.mp4"`, `"layout": "top-inset"`, `"stepBadge": "01"`.
   - If no Muse MP4 exists yet, you may either omit `mediaSrc` (clean 2.3× zoomed kinetic SVG fallback while waiting for Muse) OR optionally generate a 3D cutout PNG via `generate_image` + `npm run cutout-anatomy`.

3. **Generate TTS & QA preview frames first**
   - Run `npm run build-episode -- <slug> -- --force-tts --qa-only`.
   - Visually inspect every PNG in `output/<slug>-qa/`:
     - Soft, warm contrast over the actual video background (no muddy shadows or harsh tech boxes)
     - Clean top-inset Muse 3D strip (or zoomed anatomy close-up) with zero overlap against `HeaderBadge`, `BreathTimer`, or the person's face
     - Clean Korean wrapping (no 1–2 char orphan lines) and strict Instagram Reels / Shorts safe-zone clearance (`x <= 890px`, `y <= 1480px`)
   - Refine `episodes/<slug>/episode.json` and re-run `--qa-only` if anything looks off (pass `--force-tts` only if narration text or pauses changed).

4. **Render the final MP4 and hand over the copy-paste Google Flow / Meta Muse 3D prompts**
   - Run `npm run build-episode -- <slug>` (or `npm run muse-kit -- <slug>` if the user wants prompts first before final render). This automatically writes `output/<slug>-muse-prompts.md` and extracts pose reference frames into `output/<slug>-muse-refs/`.
   - Verify the final file via `npm run inspect -- output/<slug>.mp4` (`1080×1920`, `30fps`, `hasAudio: true`).
   - **MANDATORY:** Read `output/<slug>-muse-prompts.md` and present the **ready-to-copy-paste Google Flow / Meta Muse prompt(s)** + reference keyframe path directly in your reply so the user can immediately paste them into Google Flow (`flow.google.com`, `16:9`, `4~6s`) or Meta Muse and upload the resulting 3D MP4 back to finish the top-inset Reels merge!
