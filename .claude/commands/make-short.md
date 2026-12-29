---
description: Turn a raw stretching video in input/ into a finished 1080x1920 Korean YouTube Short with TTS, box-free muscle overlays, timers, and safe-zone subtitles.
argument-hint: <input/video.mp4> <stretching topic or routine description>
---

Follow this exact workflow to produce a high-quality Korean stretching YouTube Short from `$ARGUMENTS`:

1. **Inspect the input footage**
   - Identify the video path from `$ARGUMENTS` (or check `input/` if omitted).
   - Run `npm run inspect -- <video-path>` to read resolution, fps, duration, and rotation.

2. **Design the episode (`episodes/<slug>/episode.json`)**
   - Pick a clean lowercase hyphenated `<slug>` (e.g. `ankle-pumping`, `cobra-child-pose`, `upper-limb-wave`).
   - Follow the 6-segment high-retention structure in `CLAUDE.md`:
     - `hook` (`introHook` headline with `\n` line break + subline)
     - `anatomy` (box-free translucent silhouette with 1–2 accurate `MuscleId`s and short Korean `label`)
     - `setup` (clear starting position)
     - `action` / `breath-hold` (`arrow` + `breathTimer` with matching `pauseAfterMs`)
     - `caution` (`postureCue` with `type: "dont"`)
     - `outro` (clear rep/set takeaway with `postureCue` `type: "do"`)
   - Keep each segment's Korean narration concise (~16–28 chars) with 1 `**keyword**` highlight so subtitles sit cleanly in 1–2 balanced lines.
   - Reference the raw video in `video.clips` (`muted: true`, `loop: true`, optional `trimStartSec`/`trimEndSec`/`playbackRate`).
   - Reference `episodes/sample-thoracic-open-book/episode.json` for exact schema structure.

3. **Generate TTS & QA preview frames first**
   - Run `npm run build-episode -- <slug> -- --force-tts --qa-only`.
   - Open and visually inspect every PNG in `output/<slug>-qa/`.
   - Check:
     - Are Korean subtitles cleanly wrapped (no awkward orphan words)?
     - Are all overlays strictly clear of YouTube Shorts' bottom and right UI zones?
     - Does the box-free anatomy silhouette highlight the exact target muscles with a readable single-line label?
   - If any adjustment improves visual craft, edit `episodes/<slug>/episode.json` and re-run `--qa-only` (add `--force-tts` only if narration text or pauses changed).

4. **Render the final MP4 and verify**
   - Run `npm run build-episode -- <slug>`.
   - Verify the output file via `npm run inspect -- output/<slug>.mp4` (`1080×1920`, `30fps`, `hasAudio: true`).
   - Report the final MP4 path, total duration, voice used, and summary of the sequence to the user.
