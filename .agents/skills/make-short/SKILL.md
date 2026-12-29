---
name: make-short
description: Turn a raw stretching video clip into a finished 1080x1920 Korean YouTube Short with automated Edge TTS voiceover, box-free translucent SVG muscle highlights, breathing timers, O/X posture cues, and safe-zone subtitles using Remotion.
---

# Make Stretching Short (`make-short`)

Use this skill whenever the user wants to produce a new stretching or mobility YouTube Short from a raw video clip (in `input/`, uploaded to the project, or a demo backdrop).

## Workflow

1. **Inspect the input footage**
   - Locate the user's video clip in `input/` (or copy an uploaded clip into `input/`).
   - Run `npm run inspect -- <video-path>` to read resolution, fps, duration, and rotation.

2. **Author `episodes/<slug>/episode.json`**
   - Choose a clean lowercase hyphenated `<slug>` (e.g. `ankle-pumping`, `cobra-child-pose`, `upper-limb-wave`).
   - Follow the high-retention 6-segment structure from `AGENTS.md`:
     - `hook` (`introHook` headline with `\n` line break + short `subline`)
     - `anatomy` (box-free translucent silhouette with 1–2 valid `(view, muscle)` pairs and concise Korean `label`)
     - `setup` (clear starting position)
     - `action` / `breath-hold` (`arrow` + `breathTimer` with matching `pauseAfterMs`)
     - `caution` (`postureCue` with `type: "dont"`)
     - `outro` (clear rep/set takeaway with `postureCue` `type: "do"`)
   - Keep each segment concise (~16–28 Korean characters) with 1 `**keyword**` highlight so subtitles sit cleanly in 1–2 balanced lines.
   - Reference `episodes/sample-thoracic-open-book/episode.json` for exact schema structure, and ensure every `(view, muscle)` pair is valid (`front` / `back` / `side` coverage listed in `AGENTS.md`).

3. **Generate TTS & QA preview frames first**
   - Run `npm run build-episode -- <slug> -- --force-tts --qa-only`.
   - Visually inspect every PNG in `output/<slug>-qa/`:
     - Clean Korean wrapping (no 1–2 char orphan lines)
     - Strict YouTube Shorts safe-zone clearance (right `x <= 890px`, bottom `y <= 1480px`)
     - Crisp single-line anatomy label with zero rectangular boxes
   - Refine `episodes/<slug>/episode.json` and re-run `--qa-only` if anything looks cramped (pass `--force-tts` if narration text or pauses changed).

4. **Render the final MP4 and verify**
   - Run `npm run build-episode -- <slug>`.
   - Verify the final file via `npm run inspect -- output/<slug>.mp4` (`1080×1920`, `30fps`, `hasAudio: true`).
   - Share the rendered MP4 path, duration, voice used, and sequence summary with the user.
