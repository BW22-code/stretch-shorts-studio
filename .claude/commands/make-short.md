---
description: Turn a raw stretching video in input/ into a finished 1080x1920 Korean YouTube Short / Instagram Reel with visual movement analysis, 2.3x zoomed kinetic muscle animations, warm wellness styling, TTS, and safe-zone subtitles.
argument-hint: <input/video.mp4> <stretching topic or routine description>
---

Follow this exact workflow to produce a high-quality Korean stretching YouTube Short / Instagram Reel from `$ARGUMENTS`:

1. **Inspect & visually analyze the input footage (MANDATORY)**
   - Identify the video path from `$ARGUMENTS` (or check `input/` if omitted).
   - Run `npm run inspect -- <video-path>` to read resolution, fps, duration, and rotation.
   - **Run `npm run sample-frames -- <video-path> output/_frames 5`** and visually inspect the 5 extracted JPEG frames!
   - From the real video frames, automatically determine:
     - Which muscles are actively lengthening/working (`thoracic`, `chest`, `shoulders`, `lumbar`, `hip_flexors`, `calves`, etc.)
     - Which kinetic muscle animation fits best (`motion: "open" | "elongate" | "pump" | "rotate"`, with `zoom: "auto"` for 2.3× upper/core/lower close-up)
     - Which lighting theme fits the room (`theme: "warm-wellness"` default for bright/cozy home interiors, or `"dark-editorial"` for dark gyms)
     - Exact `(x, y)` coordinates for `arrow` so it complements the person's movement without covering their face or colliding with `BreathTimer`.

2. **Design the episode (`episodes/<slug>/episode.json`)**
   - Pick a clean lowercase hyphenated `<slug>` (e.g. `wall-chest-open`, `ankle-pumping`, `cobra-child-pose`).
   - Follow the 6-segment high-retention structure in `CLAUDE.md`, including `stepBadge` (`"01"`, `"02"`, ...) and `musePromptHint` (concise English description of the real observed pose) on every `anatomy` segment.
   - If the user already supplied Meta Muse 3D MP4 clip(s), attach them with `"mediaSrc"` and `"layout": "top-inset"`.
   - Keep each segment's Korean narration concise (~16–28 chars) with 1 `**keyword**` highlight so subtitles sit cleanly in 1–2 balanced lines.
   - Reference `episodes/sample-thoracic-open-book/episode.json` for exact schema structure.

3. **Generate TTS & QA preview frames first**
   - Run `npm run build-episode -- <slug> -- --force-tts --qa-only`.
   - Visually inspect every PNG in `output/<slug>-qa/` for warm contrast, zoomed/3D anatomy clarity, non-overlapping placement, and Instagram Reels / Shorts safe-zone compliance.
   - Refine `episodes/<slug>/episode.json` and re-run `--qa-only` if needed.

4. **Render the final MP4 and hand over copy-paste Meta Muse 3D prompts**
   - Run `npm run build-episode -- <slug>`. (Automatically generates `output/<slug>-muse-prompts.md` and `output/<slug>-muse-refs/*.jpg`!)
   - Verify the output file via `npm run inspect -- output/<slug>.mp4` (`1080×1920`, `30fps`, `hasAudio: true`).
   - Report the final MP4 path, total duration, voice used, AND paste the copy-paste ready Meta Muse 3D prompt(s) + reference keyframe path directly in chat so the user can generate the moving 3D anatomy clip(s) in Meta Muse (`16:9`, `4~6s`) right away.
