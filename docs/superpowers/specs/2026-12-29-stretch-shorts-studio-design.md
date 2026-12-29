# Stretch Shorts Studio — Design Specification

**Date:** 2026-12-29  
**Target Directory:** `/home/antigravity/stretch-shorts-studio`  
**GitHub Deliverable (Proposed Default):** New **Private** repository `BW22-code/stretch-shorts-studio` so only you can access your templates/scripts and you can `git clone` it directly onto your PC for Claude Code *(can be changed to Public or local-only before creation).*

---

## 1. Intent & Why

Create Korean stretching YouTube Shorts modeled after top-performing dynamic mobility/stretching formats (upper-limb wave, wall open book thoracic rotation, ankle pumping, cobra-to-child's-pose rocking, calf/arch raise, hip opener).

- You **film the physical stretching movements yourself** (silently / without speaking on camera).
- **Claude Code** automates turning those raw clips into finished `1080×1920` YouTube Shorts with **visibly higher visual and typographic quality** than existing Shorts.
- **Core quality problem to solve:** Existing viral Shorts typically overlay cheap CapCut-style bordered text and jarring rectangular boxed anatomy PNGs (`네모칸 이미지`). Every graphic element in this pipeline must feel editorial, translucent, and naturally integrated into the footage.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **One-command automation in Claude Code:** Drop a raw stretching clip into `input/`, run `/make-short` (or ask Claude Code in natural language), and output a ready-to-upload `1080×1920` MP4 in `output/`.
2. **Post-voiceover-first audio & sync (Decided):**
   - **Default (`audio.mode = "tts"`):** Automatically synthesize natural Korean neural voiceover (`voice.mp3`) from the `episode.json` script via free **Edge TTS** (`edge-tts`) with zero API keys, measuring exact duration per segment to generate `timings.json`.
   - **Custom Voiceover (`audio.mode = "file"`, v1 lightweight):** Drop your own `voice.mp3`/`voice.wav` and specify segment `startMs`/`endMs` in `timings.json` (no heavy local Whisper model installation required in v1).
3. **Editorial-grade visual system (Zero clunky boxes):**
   - **Subtitles (Phrase-beat sync — Our Call):** Clean Korean sans-serif (**Pretendard**, bundled locally), 1–2 line natural phrase beats with smooth fade/spring entrance and accented `**keyword**` color emphasis on beat entry (calm, high-craft editorial feel—no frantic word-by-word karaoke). Backed by a subtle bottom gradient scrim for readability over any footage.
   - **Box-free Anatomy & Muscle Highlight Overlay:** Translucent SVG human silhouette (`front`, `back`, `side` views) floating directly over the video with **zero rectangular frame/border** (feathered radial halo only for legibility). Target muscle paths glow and gently pulse in sync with the narration, connected via a hairline callout to a clean Korean muscle label.
   - **Rhythm & Form Guides:** Circular breathing/hold ring (`들이마시기`, `내쉬기`, `2초 유지`), animated curved directional arrow, minimal frosted-glass header pill (routine title + rep/set count + thin top progress bar), compact O/X posture cues (`✓` / `✕`), and a clean 1.5–2s opening hook title.
4. **Video clip handling:** Inspect raw footage (`ffprobe`), support trimming (`startSec`/`endSec`), looping or speed adjustment (`playbackRate`) so a shorter clean movement take smoothly spans the full narration duration, and auto-crop/scale to `1080×1920` (9:16).
5. **Visual QA & runnable demo:** Include a full end-to-end sample episode (`sample-thoracic-open-book` / 흉추 회전 스트레칭) with an FFmpeg-generated vertical demo backdrop (`npm run demo`) so TTS generation, QA keyframe stills, and final MP4 rendering are verified end-to-end.

### Non-Goals
- No drag-and-drop timeline GUI editor (Remotion Studio can optionally be opened locally for live previewing, while Claude Code + `episode.json` is the primary workflow).
- No real-time computer-vision pose-tracking AR mesh glued onto moving limbs (fragile across angles/clothing; a floating box-free translucent anatomical silhouette works cleanly on any footage).
- No local Whisper speech-recognition pipeline in v1.
- No automated YouTube Data API uploading.

### Anti-Goals (Failure Conditions)
- Any solid rectangular box/card around anatomy graphics or CapCut-style thick-outlined/neon-box subtitles.
- Text or overlays colliding with YouTube Shorts UI chrome (right-side action stack or bottom caption/channel bar).
- Requiring paid API keys just to generate the first Short.
- Requiring manual frame math for every subtitle or graphic cue in default TTS mode.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| :--- | :--- | :--- | :--- |
| **A. Remotion Full-Automation Pipeline** | React/TypeScript/SVG/CSS video renderer + automated Korean TTS timing + Claude Code orchestration (`CLAUDE.md` & `/make-short`). | One-time template setup; afterward 100% consistent editorial graphics, zero-box SVG muscle animations, and one-command MP4 output. | **Selected** (User picked A for easy full automation + top visual quality) |
| **B. Hybrid Asset Export + External NLE** | Claude Code generates transparent MOV/PNG overlays & subtitles; user assembles in CapCut/Premiere/DaVinci. | Easier manual cut editing, but requires repetitive manual alignment per Short. | Rejected |
| **C. Python + FFmpeg + ASS Subtitles** | Lightweight FFmpeg filtergraph + ASS subtitle rendering. | Very fast, but lacks smooth typographic motion, frosted glass UI, and SVG pulsing muscle glow. | Rejected |

---

## 4. Technical Constraints & Git Asset Policy

- **Runtime:** Node.js 22+, TypeScript, Remotion 4.x, Zod, FFmpeg/FFprobe, Python 3 + `edge-tts`.
- **Fonts:** Local bundled **Pretendard** (`Regular`, `Medium`, `SemiBold`, `Bold`) in `public/fonts/` so offline headless rendering never falls back to system fonts.
- **Output Spec:** `1080×1920`, `30 fps`, H.264 (`yuv420p`), AAC stereo audio, typical duration `20–55s`.
- **Optional BGM:** Ambient track in `public/bgm/` mixed quietly under narration (`-18dB` to `-22dB` relative to voice) with fade-in/out.
- **Git / Binary Asset Policy (Our Call):**
  - **Committed to Git:** Source code, `CLAUDE.md`, `.claude/commands/make-short.md`, bundled Pretendard fonts (`public/fonts/`), and sample `episodes/sample-thoracic-open-book/episode.json` so anyone cloning immediately gets identical Korean typography and a ready-to-run sample.
  - **Git-ignored (`.gitignore`):** Large generated/user media (`input/*`, `output/*`, `episodes/*/voice.mp3`, `episodes/*/timings.json`, `public/demo/*`), regenerated on demand via `npm run demo` or `npm run build-episode -- <slug>`.

---

## 5. System Architecture & Data Flow

### Directory Layout
```text
stretch-shorts-studio/
├── CLAUDE.md                        # Claude Code operating manual & visual rules
├── .claude/
│   └── commands/
│       └── make-short.md            # Slash command guiding Claude Code end-to-end
├── package.json                     # Scripts: validate, inspect, tts, render, demo, build-episode, studio
├── tsconfig.json
├── remotion.config.ts
├── public/
│   ├── fonts/                       # Bundled Pretendard WOFF2 fonts (committed)
│   └── bgm/                         # Optional subtle ambient BGM tracks
├── input/                           # User drops raw recorded MP4/MOV clips here (gitignored)
├── episodes/
│   └── sample-thoracic-open-book/
│       ├── episode.json             # Single source of truth for script, clips, muscles, timers, cues
│       ├── voice.mp3                # Generated TTS or user-supplied voiceover (gitignored)
│       └── timings.json             # Auto-generated segment & phrase-beat timing map (gitignored)
├── output/                          # Rendered final 1080x1920 MP4s & QA keyframe PNGs (gitignored)
├── scripts/
│   ├── inspect-video.mjs            # ffprobe metadata -> resolution, fps, duration, rotation
│   ├── generate-voice.py            # Synthesizes each segment via edge-tts -> stitches voice.mp3 + timings.json
│   ├── sync-episode.mjs             # Validates episode.json + timings.json (both tts & file modes)
│   ├── build-episode.mjs            # One-command pipeline: validate -> voice/sync -> QA stills -> render MP4
│   └── create-demo-footage.mjs      # Generates vertical studio demo clip via FFmpeg for testing
└── src/
    ├── index.ts
    ├── Root.tsx                     # Registers StretchShort composition with dynamic duration via calculateMetadata
    ├── schema/
    │   └── episode.ts               # Zod schemas for episode.json and timings.json
    ├── theme/
    │   └── tokens.ts                # Colors, typography, YouTube Shorts safe-zone geometry
    ├── compositions/
    │   └── StretchShort.tsx         # Master 9:16 composition combining layers & audio mix
    └── components/
        ├── VideoLayer.tsx           # Multi-clip/trim/loop/speed footage + subtle bottom readability scrim
        ├── HeaderBadge.tsx          # Minimal frosted-glass top pill + thin progress bar
        ├── IntroHook.tsx            # Opening 1.5–2.0s typographic hook overlay
        ├── SubtitleOverlay.tsx      # Phrase-beat Korean subtitles with **highlight** accent & smooth motion
        ├── AnatomyOverlay.tsx       # Box-free translucent silhouette + pulsing muscles + callout label
        ├── anatomy/
        │   ├── SilhouetteFront.tsx  # Front body vector + semantic muscle path IDs
        │   ├── SilhouetteBack.tsx   # Back body vector + semantic muscle path IDs
        │   └── SilhouetteSide.tsx   # Side body vector + semantic muscle path IDs
        ├── BreathTimer.tsx          # Circular breathing / hold countdown ring
        ├── PostureCue.tsx           # Compact frosted O/X form cue pill (✓ / ✕)
        └── DirectionArrow.tsx       # Smooth curved SVG directional motion arrow
```

### Segment-Based Timeline & Sync Contract
`episode.json` defines an ordered array of `segments[]`:
- `id`: unique segment identifier (e.g., `"hook"`, `"setup"`, `"action-1"`, `"breath-hold"`, `"caution"`, `"outro"`)
- `text`: Korean narration text (`**keyword**` stripped before TTS, rendered with accent color in subtitles; optional `beats?: string[]` override or automatic 1–2 line phrase splitting at ~14 Korean chars/line)
- `pauseAfterMs`: natural breathing pause after the spoken line (e.g., `350` or `2000` during a hold)
- Optional visual directives attached to the segment:
  - `anatomy`: `{ view: "front" | "back" | "side", muscles: MuscleId[], label: string, position?: "top-left" | "mid-left" }`
  - `breathTimer`: `{ mode: "inhale" | "exhale" | "hold", label: string, durationMs: number }`
  - `postureCue`: `{ type: "do" | "dont", text: string }`
  - `arrow`: `{ direction: "up" | "down" | "arc-left" | "arc-right" | "back-and-forth", label?: string, x: number, y: number }`
  - `clipIndex` / `playbackRate` override

**Sync flow:**
1. **`audio.mode = "tts"` (Default):** `generate-voice.py` synthesizes each segment individually via `edge-tts` (default `ko-KR-SunHiNeural`, configurable voice/rate), probes exact duration per segment via `ffprobe`, stitches segments + `pauseAfterMs` silence gaps cleanly via FFmpeg into `voice.mp3`, and emits `timings.json` containing exact `startMs`/`endMs` per segment plus evenly proportioned sub-line phrase beats (`beats[]`) when a segment spans multiple 2-line chunks.
2. **`audio.mode = "file"` (Custom Voiceover, v1):** User places `episodes/<slug>/voice.mp3` (or `.wav`) and provides segment `startMs`/`endMs` in `timings.json`. `sync-episode.mjs` validates segment coverage and probes total audio length so Remotion renders identically with zero extra dependencies.

### Footage Mapping (`video` config)
- Supports one or more raw clips from `input/` (or generated demo clip).
- Each clip entry supports `{ src, trimStartSec?, trimEndSec?, playbackRate?, loop?, cropPosition? }`.
- Original footage audio is muted by default (`muted: true`); configurable if ambient audio is desired.
- If narration exceeds a clip's trimmed length, `loop: true` seamlessly loops the movement take.

---

## 6. Visual Design System

### YouTube Shorts Safe-Zone Contract (`1080×1920`)
- **Top clearance:** `y: 0–150px` reserved for phone status bar & YouTube top icons.
  - Thin `3px` progress bar at `y: 148px`; `HeaderBadge` at `x: 56px, y: 165px`.
- **Right clearance:** `x: 910–1080px` (`170px` wide) kept completely free of essential text/UI for Shorts' Like/Comment/Share/Remix column.
- **Bottom clearance:** `y: 1520–1920px` (`400px` tall) kept completely free for Shorts' channel/title/audio bar.
- **Lower-half text box constraint:** All subtitles and posture cues stay strictly inside `x: 64px .. 890px` and `y <= 1480px`.

### Typography & Subtitles
- Font: **Pretendard** (`Bold` 700 / `SemiBold` 600 / `Medium` 500).
- Main subtitle: `54px`, line-height `1.34`, warm white `#F8FAFC`, soft multi-layer drop shadow over a subtle bottom dark gradient scrim (`transparent` → `rgba(0,0,0,0.52)`). **No thick strokes, no solid opaque text boxes.**
- Highlighted spans (`**...**`): Soft mint-emerald (`#34D399`) or warm coral (`#FB7185` for pain/warning cues), subtly accented on phrase-beat entrance.
- Max 2 lines per beat, ~12–16 Korean characters per line.

### Box-Free Anatomy Overlay
- Positioned in upper-left / mid-left safe zone (`x: 56px`, `y: 280px`, ~`260×440px` footprint — **zero card border, zero opaque box**).
- Backed only by a fully feathered radial vignette (`radial-gradient(circle, rgba(15,23,42,0.44) 0%, rgba(15,23,42,0) 70%)`) for clean legibility over both bright and dark footage.
- Minimalist anatomical SVG paths covering 12 target muscle groups across `front`, `back`, and `side` views:
  - `neck`, `trapezius`, `shoulders`, `chest`, `thoracic`, `lumbar`, `glutes`, `hip_flexors`, `quads`, `hamstrings`, `calves`, `ankles_arch`
- Active muscles glow softly (`#FB7185` coral or `#34D399` mint with SVG Gaussian blur halo + gentle sine-wave pulse) with a hairline leader line to a crisp Korean label.

---

## 7. Claude Code Automation Workflow

1. **`CLAUDE.md`** documents directory layout, `inspect-video` command, stretching Shorts script structure (hook → single dynamic move → breath/rep cue → 1 common mistake `✕` → wrap-up), `episode.json` schema + valid `MuscleId`s, and visual QA verification steps.
2. **`.claude/commands/make-short.md`** lets the user run `/make-short input/clip.mp4 흉추 회전 스트레칭` in Claude Code to automatically inspect footage, author `episode.json`, generate voice + timings, render QA keyframe stills, and export `output/<slug>.mp4`.

---

## 8. Decisions Summary

### User Decisions
- **Engine:** Remotion full-automation pipeline (Approach A).
- **Audio workflow:** Post-voiceover-first (Option 2), with free `edge-tts` automatic sync as default and lightweight manual timestamps for custom voiceover files in v1 (Option 1 — no local Whisper in v1).

### Calls Made by Designer (Please Check)
- **Subtitle sync granularity:** Phrase-beat sync (1–2 line natural chunks with accented `**keyword**` entrance) instead of word-by-word karaoke—cleaner editorial look and identical behavior across `tts` and `file` modes.
- **GitHub repo default:** New **Private** repo `BW22-code/stretch-shorts-studio` (only you can see it; easy `git clone` for local Claude Code). Tell me if you prefer Public or local-only.
- **Git asset policy:** Commit bundled Pretendard fonts + sample `episode.json`; `.gitignore` raw/rendered media and provide `npm run demo` to regenerate demo footage & output.

### Left to Builder
- Exact SVG Bezier coordinates for `SilhouetteFront`, `SilhouetteBack`, and `SilhouetteSide`.
- Spring physics parameters, transition durations, and micro-motion easing curves.
- `generate-voice.py` implementation details (`edge-tts` + `ffmpeg` silence stitching) and Chromium rendering flags.
- Synthetic demo video backdrop styling in `create-demo-footage.mjs`.
