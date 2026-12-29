# Stretch Shorts Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone, Claude Code–ready Remotion studio (`/home/antigravity/stretch-shorts-studio`, pushed to Private GitHub repo `BW22-code/stretch-shorts-studio`) that transforms silently filmed stretching clips into editorial-grade `1080×1920` Korean YouTube Shorts with automated `edge-tts` voiceover sync, box-free translucent SVG muscle animations, and safe-zone-compliant motion typography.

**Architecture:** Episode content lives in Zod-validated `episodes/<slug>/episode.json` files using ordered narration segments rather than hand-computed frames. A Python/Node pipeline (`generate-voice.py` + `sync-episode.mjs` + `build-episode.mjs`) synthesizes per-segment Korean neural voiceover via `edge-tts` (or validates user-supplied `voice.mp3` timestamps in `file` mode), computes exact millisecond beat timings (`timings.json`), and renders QA keyframe PNGs plus the final `1080×1920` 30fps H.264/AAC MP4 through modular Remotion components.

**Tech Stack:** Node.js 22+, TypeScript, Remotion 4.x, React, Zod, Vitest, FFmpeg/FFprobe, Python 3.12 + `edge-tts`, bundled Pretendard WOFF2 fonts.

**Spec:** `/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/eeb9d07c-9b96-4f83-b944-6e7b2b05844c/stretch-shorts-studio-design.md` (copied into `docs/superpowers/specs/2026-12-29-stretch-shorts-studio-design.md` in Task 1).

## Global Constraints

- Output format: `1080×1920`, `30 fps`, H.264 (`yuv420p`) + AAC stereo audio.
- Bundled Korean typography: local Pretendard (`Regular` 400, `Medium` 500, `SemiBold` 600, `Bold` 700) in `public/fonts/`, committed to Git.
- YouTube Shorts safe zones: top `y >= 150px` (progress bar at `148px`, `HeaderBadge` at `x: 56px, y: 165px`), right clearance `x <= 910px`, bottom clearance `y <= 1520px`, lower-half text/cues strictly inside `x: 64..890px, y <= 1480px`.
- Zero rectangular card borders or opaque boxes around anatomy graphics; zero thick CapCut outlines or opaque text boxes around subtitles.
- Post-voiceover-first audio: default `audio.mode = "tts"` uses free `edge-tts` (default `ko-KR-SunHiNeural`) with zero API keys; `audio.mode = "file"` uses user-provided `voice.mp3`/`.wav` + segment timestamps in `timings.json` (no Whisper in v1).
- Git asset policy: commit source code, `CLAUDE.md`, `.claude/commands/make-short.md`, `public/fonts/`, and `episodes/sample-thoracic-open-book/episode.json`; `.gitignore` raw/generated media (`input/*`, `output/*`, `episodes/*/voice.mp3`, `episodes/*/timings.json`, `public/demo/*`).
- Deliverable repo: Private GitHub repo `BW22-code/stretch-shorts-studio`.

## Review Focus

- Unclosed or nested `**keyword**` markup in Korean narration must never leak literal `**` into TTS input or crash subtitle parsing (tested in Task 1).
- Raw/trimmed footage shorter than total narration duration (including `playbackRate !== 1`) must compute loop cycles cleanly so no black or frozen frames appear at the end (tested in Task 4).
- `audio.mode = "file"` with overlapping, out-of-order, or missing segment IDs in `timings.json` must fail fast with a clear diagnostic before Remotion runs (tested in Task 2).
- Long Korean narration segments (>32 chars) without explicit `beats` must auto-split cleanly into 1–2 line beats (≤16 chars/line) so subtitles never overflow `x <= 890px` or exceed 2 lines (tested in Task 1).
- Missing `edge-tts`/`ffmpeg` or offline network failure during TTS synthesis must exit with a clear, actionable message, while `--mock-audio` enables deterministic offline verification (tested in Task 2).

---

### Task 1: Project Scaffolding, Fonts, Theme Tokens, Schemas & Text Helpers

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/package.json`
- Create: `/home/antigravity/stretch-shorts-studio/tsconfig.json`
- Create: `/home/antigravity/stretch-shorts-studio/vitest.config.ts`
- Create: `/home/antigravity/stretch-shorts-studio/remotion.config.ts`
- Create: `/home/antigravity/stretch-shorts-studio/.gitignore`
- Create: `/home/antigravity/stretch-shorts-studio/docs/superpowers/specs/2026-12-29-stretch-shorts-studio-design.md`
- Create: `/home/antigravity/stretch-shorts-studio/public/fonts/Pretendard-{Regular,Medium,SemiBold,Bold}.woff2`
- Create: `/home/antigravity/stretch-shorts-studio/src/theme/tokens.ts`
- Create: `/home/antigravity/stretch-shorts-studio/src/schema/episode.ts`
- Create: `/home/antigravity/stretch-shorts-studio/src/utils/subtitles.ts`
- Test: `/home/antigravity/stretch-shorts-studio/tests/schema.test.ts`
- Test: `/home/antigravity/stretch-shorts-studio/tests/subtitles.test.ts`

**Interfaces:**
- Consumes: none.
- Produces:
  - `src/theme/tokens.ts`: `VIDEO_WIDTH = 1080`, `VIDEO_HEIGHT = 1920`, `VIDEO_FPS = 30`, `SAFE_ZONE = { top: 150, bottom: 1520, left: 64, right: 890, rightActionEdge: 910 }`, `COLORS`, `TYPOGRAPHY`.
  - `src/schema/episode.ts`: `MUSCLE_IDS` (12 IDs), `MuscleId`, `MuscleIdSchema`, `EpisodeSchema`, `EpisodeConfig`, `SegmentSchema`, `SegmentConfig`, `TimingsSchema`, `EpisodeTimings`, `SubtitleBeat`.
  - `src/utils/subtitles.ts`: `stripEmphasis(text: string): string`, `parseEmphasisSpans(text: string): Array<{ text: string; highlight: boolean }>`, `splitKoreanBeats(text: string, maxCharsPerLine?: number, maxLines?: number): string[]`.

- [ ] **Step 1: Initialize project directory, git repo, system deps (`ffmpeg`, `edge-tts`), Node packages, and Pretendard fonts**

  Initialize `/home/antigravity/stretch-shorts-studio` with `git init -b main`, copy the approved spec into `docs/superpowers/specs/2026-12-29-stretch-shorts-studio-design.md`, write `package.json` (`remotion`, `@remotion/cli`, `@remotion/bundler`, `@remotion/renderer`, `react`, `react-dom`, `zod`, devDeps `typescript`, `vitest`, `@types/react`, `@testing-library/react`, `jsdom`), `tsconfig.json`, `vitest.config.ts`, `remotion.config.ts`, and `.gitignore`. Install `npm install`, ensure `ffmpeg` is available (`sudo apt-get update && sudo apt-get install -y ffmpeg` if missing), install `edge-tts` (`pip install --break-system-packages edge-tts` or venv if needed), and download Pretendard WOFF2 weights (`Regular`, `Medium`, `SemiBold`, `Bold`) into `public/fonts/`.

- [ ] **Step 2: Write failing tests in `tests/schema.test.ts` and `tests/subtitles.test.ts`**

  ```ts
  // tests/schema.test.ts
  import { describe, it, expect } from "vitest";
  import { EpisodeSchema, MUSCLE_IDS, TimingsSchema } from "../src/schema/episode";

  describe("EpisodeSchema", () => {
    it("accepts a valid TTS episode with anatomy, breathTimer, postureCue, and arrow", () => {
      const parsed = EpisodeSchema.parse({
        slug: "sample-thoracic",
        title: "흉추 회전 스트레칭",
        repBadge: "8~10회 × 2세트",
        audio: { mode: "tts", voice: "ko-KR-SunHiNeural", rate: "+0%" },
        video: { clips: [{ src: "demo/thoracic-demo.mp4", loop: true, muted: true }] },
        segments: [
          {
            id: "hook",
            text: "허리 아픈데 **등부터** 풀어야 하는 이유",
            pauseAfterMs: 350,
            introHook: { headline: "허리 통증, 등부터 푸세요", subline: "벽 1분 흉추 회전" },
          },
          {
            id: "open",
            text: "벽에서 팔을 **180도** 열어주세요",
            pauseAfterMs: 2000,
            anatomy: { view: "back", muscles: ["thoracic", "shoulders"], label: "흉추 · 어깨" },
            breathTimer: { mode: "exhale", label: "내쉬며 2초 유지", durationMs: 2000 },
            postureCue: { type: "dont", text: "허리 과도하게 꺾기 금지" },
            arrow: { direction: "arc-right", x: 540, y: 760 },
          },
        ],
      });
      expect(parsed.segments).toHaveLength(2);
      expect(MUSCLE_IDS).toHaveLength(12);
    });

    it("rejects unknown MuscleId values", () => {
      expect(() =>
        EpisodeSchema.parse({
          slug: "bad",
          title: "bad",
          repBadge: "10회",
          audio: { mode: "tts" },
          video: { clips: [{ src: "a.mp4" }] },
          segments: [
            { id: "s1", text: "테스트", anatomy: { view: "front", muscles: ["biceps"], label: "이두" } },
          ],
        })
      ).toThrow();
    });
  });
  ```

  ```ts
  // tests/subtitles.test.ts
  import { describe, it, expect } from "vitest";
  import { stripEmphasis, parseEmphasisSpans, splitKoreanBeats } from "../src/utils/subtitles";

  describe("subtitle text helpers", () => {
    it("strips ** markers cleanly even when unclosed or nested", () => {
      expect(stripEmphasis("어깨 **힘 빼고** 180도 열어주세요")).toBe("어깨 힘 빼고 180도 열어주세요");
      expect(stripEmphasis("어깨 **힘 빼고 열어주세요")).toBe("어깨 힘 빼고 열어주세요");
      expect(stripEmphasis("****강조**** 테스트")).toBe("강조 테스트");
    });

    it("parses highlight spans and handles unclosed markers safely", () => {
      expect(parseEmphasisSpans("벽에서 **180도** 열기")).toEqual([
        { text: "벽에서 ", highlight: false },
        { text: "180도", highlight: true },
        { text: " 열기", highlight: false },
      ]);
      const unclosed = parseEmphasisSpans("벽에서 **180도 열기");
      expect(unclosed.map((s) => s.text).join("")).toBe("벽에서 180도 열기");
    });

    it("splits long Korean narration into <=2-line beats of <=16 visible chars per line", () => {
      const longText =
        "벽을 보고 서서 양팔을 T자로 가볍게 댄 뒤 한쪽 팔을 **머리 위로** 크게 돌리며 시선으로 손끝을 따라가 주세요.";
      const beats = splitKoreanBeats(longText, 16, 2);
      expect(beats.length).toBeGreaterThanOrEqual(2);
      for (const beat of beats) {
        const lines = beat.split("\n");
        expect(lines.length).toBeLessThanOrEqual(2);
        for (const line of lines) {
          expect(stripEmphasis(line).length).toBeLessThanOrEqual(16);
        }
      }
    });
  });
  ```

- [ ] **Step 3: Run tests to verify they fail**

  Run: `npx vitest run tests/schema.test.ts tests/subtitles.test.ts`
  Expected: FAIL (missing modules `../src/schema/episode` and `../src/utils/subtitles`).

- [ ] **Step 4: Implement `src/theme/tokens.ts`, `src/schema/episode.ts`, and `src/utils/subtitles.ts`**

  - `src/theme/tokens.ts`: export exact spec constants (`VIDEO_WIDTH = 1080`, `VIDEO_HEIGHT = 1920`, `VIDEO_FPS = 30`, `SAFE_ZONE`, wellness editorial `COLORS` including warm white `#F8FAFC`, mint-emerald `#34D399`, coral `#FB7185`, soothing sky `#38BDF8`, frosted glass pill values, and `TYPOGRAPHY` referencing `'Pretendard'`).
  - `src/schema/episode.ts`: define Zod schemas matching Section 5 of the spec (12 `MUSCLE_IDS`, `EpisodeSchema` with defaults `voice: "ko-KR-SunHiNeural"`, `rate: "+0%"`, `muted: true`, `loop: true`, `playbackRate: 1`, optional `bgm: { src, volumeDb }`, and `TimingsSchema` with `totalDurationMs` and `segments: Array<{ id, startMs, endMs, speechEndMs, beats: Array<{ text, startMs, endMs }> }>`).
  - `src/utils/subtitles.ts`: implement `stripEmphasis`, `parseEmphasisSpans`, and `splitKoreanBeats` preserving `**...**` spans across line/beat wraps and guaranteeing unclosed `**` never leaks raw asterisks.

- [ ] **Step 5: Run tests to verify they pass**

  Run: `npx vitest run tests/schema.test.ts tests/subtitles.test.ts`
  Expected: PASS (all tests green).

- [ ] **Step 6: Commit Task 1**

  ```bash
  git add .gitignore package.json package-lock.json tsconfig.json vitest.config.ts remotion.config.ts docs/ public/fonts/ src/theme/ src/schema/ src/utils/ tests/
  git commit -m "feat: scaffold stretch-shorts-studio with fonts, tokens, schemas, and subtitle helpers"
  ```

---

### Task 2: Media Inspection, Demo Footage & Voice/Timing Pipeline (`scripts/`)

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/scripts/inspect-video.mjs`
- Create: `/home/antigravity/stretch-shorts-studio/scripts/create-demo-footage.mjs`
- Create: `/home/antigravity/stretch-shorts-studio/scripts/generate-voice.py`
- Create: `/home/antigravity/stretch-shorts-studio/scripts/sync-episode.mjs`
- Test: `/home/antigravity/stretch-shorts-studio/tests/pipeline.test.ts`

**Interfaces:**
- Consumes: `src/schema/episode.ts` (`EpisodeSchema`, `TimingsSchema`), `src/utils/subtitles.ts` (`stripEmphasis`, `splitKoreanBeats`).
- Produces:
  - `scripts/inspect-video.mjs`: CLI (`node scripts/inspect-video.mjs <path>`) + exported `inspectVideo(filePath: string): VideoMetadata` (`{ width, height, fps, durationSec, rotation, hasAudio }`).
  - `scripts/create-demo-footage.mjs`: CLI + exported `createDemoFootage(outputPath: string, durationSec?: number): void` creating a clean `1080×1920` 30fps studio gradient video via FFmpeg.
  - `scripts/generate-voice.py`: CLI `python3 scripts/generate-voice.py <episode.json> [--mock-audio]` writing `voice.mp3` and `timings.json` into the episode directory.
  - `scripts/sync-episode.mjs`: CLI + exported `validateAndSyncEpisode(episodeDir: string, options?: { mockAudio?: boolean }): EpisodeTimings` validating both `audio.mode = "tts"` and `audio.mode = "file"`, rejecting missing/overlapping/out-of-order segment IDs.

- [ ] **Step 1: Write failing tests in `tests/pipeline.test.ts`**

  Test cases:
  1. `createDemoFootage` produces a valid `1080×1920`, `30fps`, `~4s` MP4 confirmed by `inspectVideo`.
  2. `generate-voice.py --mock-audio` reads a temp `episode.json` (with `**keyword**` markup and `pauseAfterMs`), generates `voice.mp3` + valid `timings.json` matching `TimingsSchema`, strips `**` from spoken text, and splits long segments into `beats[]` summing cleanly to `speechEndMs`.
  3. `validateAndSyncEpisode` in `audio.mode = "file"` succeeds when `voice.mp3` and monotonic non-overlapping `timings.json` cover all `episode.json` segment IDs.
  4. `validateAndSyncEpisode` in `audio.mode = "file"` throws a descriptive error when a segment ID is missing or two segments overlap (`seg2.startMs < seg1.endMs`).
  5. `generate-voice.py` emits a clear actionable error (exit non-zero, readable stderr) when invoked with an invalid episode path.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run tests/pipeline.test.ts`
  Expected: FAIL (missing scripts).

- [ ] **Step 3: Implement `scripts/inspect-video.mjs`, `scripts/create-demo-footage.mjs`, `scripts/generate-voice.py`, and `scripts/sync-episode.mjs`**

  - `scripts/inspect-video.mjs`: invoke `ffprobe -v quiet -print_format json -show_format -show_streams`, compute numeric `fps` from `r_frame_rate`, detect display rotation from `side_data_list`/`tags.rotate`, throw clear install message if `ffprobe` is missing.
  - `scripts/create-demo-footage.mjs`: use FFmpeg `geq`/gradient + subtle pulsing studio lighting filter to output `1080×1920` 30fps `yuv420p` H.264 MP4 (default `public/demo/thoracic-demo.mp4`, `12s`).
  - `scripts/generate-voice.py`: load `episode.json`, strip `**` from each segment's text; in normal mode call `edge_tts.Communicate(clean_text, voice, rate=rate)` per segment (catching import/network errors with clear recovery message); in `--mock-audio` mode synthesize proportional-duration silent/subtle-chime clips (`max(1200ms, len(clean_text) * 95ms)`) via FFmpeg; probe each segment duration via `ffprobe`; generate silence gaps for `pauseAfterMs`; concatenate via FFmpeg into `voice.mp3` (`44100Hz` stereo AAC/MP3); split each segment into 1–2 line beats (≤16 chars/line) proportioned by character length and write `timings.json`.
  - `scripts/sync-episode.mjs`: validate `episode.json` with `EpisodeSchema`; if `audio.mode === "tts"` run `generate-voice.py` (when `voice.mp3`/`timings.json` missing or `--force`); if `audio.mode === "file"` verify `voice.mp3`/`.wav` exists, validate `timings.json` with `TimingsSchema`, enforce 1:1 segment ID match, monotonic non-overlapping intervals (`prev.endMs <= curr.startMs`), and sync `totalDurationMs` with probed audio duration.

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run tests/pipeline.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit Task 2**

  ```bash
  git add scripts/inspect-video.mjs scripts/create-demo-footage.mjs scripts/generate-voice.py scripts/sync-episode.mjs tests/pipeline.test.ts
  git commit -m "feat: add media inspection, demo footage, edge-tts voice synthesis, and timing sync scripts"
  ```

---

### Task 3: Box-Free SVG Anatomy Component Library

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/src/components/anatomy/SilhouetteFront.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/anatomy/SilhouetteBack.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/anatomy/SilhouetteSide.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/AnatomyOverlay.tsx`
- Test: `/home/antigravity/stretch-shorts-studio/tests/anatomy.test.tsx`

**Interfaces:**
- Consumes: `src/schema/episode.ts` (`MuscleId`, `MUSCLE_IDS`), `src/theme/tokens.ts` (`COLORS`, `SAFE_ZONE`, `TYPOGRAPHY`).
- Produces:
  - `SilhouetteFront`, `SilhouetteBack`, `SilhouetteSide`: React components accepting `{ activeMuscles: MuscleId[]; pulseOpacity: number; accentColor: string }`.
  - `MUSCLE_VIEW_COVERAGE: Record<MuscleId, Array<"front" | "back" | "side">>` exported from `AnatomyOverlay.tsx`.
  - `AnatomyOverlay`: accepts `{ view: "front" | "back" | "side"; muscles: MuscleId[]; label: string; position?: "top-left" | "mid-left"; frame: number; fps: number; durationInFrames: number }`.

- [ ] **Step 1: Write failing tests in `tests/anatomy.test.tsx`**

  Verify using React Testing Library (`jsdom`):
  1. Every one of the 12 `MUSCLE_IDS` renders a matching `[data-muscle="<id>"]` SVG element in its supported view(s) (`front`, `back`, or `side`).
  2. Active muscles receive `data-active="true"` while inactive muscles have `data-active="false"`.
  3. `AnatomyOverlay` renders the Korean label and SVG silhouette with **zero rectangular card border or solid opaque background** (no `border:` style or solid box background on container; only feathered radial halo).
  4. Container positioning stays inside the upper-left / mid-left safe zone (`left >= 56`, `top >= 260`, width `<= 320`, never crossing `x = 910`).

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run tests/anatomy.test.tsx`
  Expected: FAIL (missing components).

- [ ] **Step 3: Implement `SilhouetteFront.tsx`, `SilhouetteBack.tsx`, `SilhouetteSide.tsx`, and `AnatomyOverlay.tsx`**

  - Craft clean, well-proportioned minimalist anatomical vector silhouettes (`viewBox="0 0 220 420"`) with delicate translucent body contour (`stroke="rgba(255,255,255,0.28)"`, `fill="rgba(255,255,255,0.06)"`), subtle spine/clavicle/pelvis guide lines, and anatomically placed muscle group paths for all 12 `MuscleId`s with `<filter id="muscle-glow">` (`feGaussianBlur`) so active muscles softly glow and breathe with `pulseOpacity`.
  - `AnatomyOverlay.tsx`: smooth fade/slide entrance & exit, feathered `radial-gradient` legibility halo (fully transparent at 70% radius), hairline SVG leader line (`1.5px`) from highlighted region to crisp Pretendard label with soft drop shadow.

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run tests/anatomy.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit Task 3**

  ```bash
  git add src/components/anatomy/ src/components/AnatomyOverlay.tsx tests/anatomy.test.tsx
  git commit -m "feat: add box-free translucent SVG anatomy silhouette and pulsing muscle highlight overlay"
  ```

---

### Task 4: Editorial Motion Overlays & Video Layer (`src/components/`)

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/src/utils/timeline.ts`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/VideoLayer.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/HeaderBadge.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/IntroHook.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/SubtitleOverlay.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/BreathTimer.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/PostureCue.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/components/DirectionArrow.tsx`
- Test: `/home/antigravity/stretch-shorts-studio/tests/components.test.tsx`

**Interfaces:**
- Consumes: `src/schema/episode.ts`, `src/theme/tokens.ts`, `src/utils/subtitles.ts`.
- Produces:
  - `src/utils/timeline.ts`:
    - `computeClipPlan(clips, totalDurationFrames, fps, clipDurationsSec): Array<{ clipIndex, fromFrame, durationInFrames, startFromFrame, playbackRate }>` (handles `trimStartSec`, `trimEndSec`, `playbackRate`, and seamless looping to cover `totalDurationFrames`).
    - `findActiveSegment(segments, timings, currentMs): { segment, timing, localMs } | null`
    - `findActiveBeat(timing, currentMs): { beat, localMs, beatDurationMs } | null`
  - UI Components: `VideoLayer`, `HeaderBadge`, `IntroHook`, `SubtitleOverlay`, `BreathTimer`, `PostureCue`, `DirectionArrow`.

- [ ] **Step 1: Write failing tests in `tests/components.test.tsx`**

  Test cases:
  1. `computeClipPlan` loops a 5s clip at `playbackRate: 0.75` or `1.0` cleanly so summed `durationInFrames === totalDurationFrames` with zero uncovered tail frames (Review Focus #2).
  2. `findActiveSegment` and `findActiveBeat` select exact segments and beats across frame boundaries without gaps or overlaps.
  3. `SubtitleOverlay` renders `**keyword**` spans in accent color, stays strictly within `left >= 64` and `maxWidth <= 826` (`64 + 826 = 890 <= SAFE_ZONE.right`), and has no opaque background box.
  4. `BreathTimer` renders countdown seconds and clamps circular ring progress strictly within `[0, 1]`.
  5. `PostureCue` renders distinct `✓` (mint) vs `✕` (coral) frosted pill styling inside the safe zone.

- [ ] **Step 2: Run tests to verify they fail**

  Run: `npx vitest run tests/components.test.tsx`
  Expected: FAIL (missing modules).

- [ ] **Step 3: Implement `src/utils/timeline.ts` and all 7 UI/Video components**

  - `VideoLayer.tsx`: renders Remotion `<OffthreadVideo>` sequences from `computeClipPlan` (`objectFit: 'cover'`, muted by default) plus a subtle bottom gradient scrim (`linear-gradient(to top, rgba(10,14,23,0.58) 0%, rgba(10,14,23,0.18) 26%, transparent 48%)`) for effortless subtitle contrast.
  - `HeaderBadge.tsx`: top `3px` thin progress bar at `y: 148px` + dark frosted pill (`x: 56px, y: 165px`) displaying routine title and rep/set badge.
  - `IntroHook.tsx`: clean opening 1.5–2.0s typographic hook headline + subtle accent divider + subline with smooth spring/fade exit.
  - `SubtitleOverlay.tsx`: renders active phrase beat at `y: 1290..1470px`, `left: 64px`, `width: 826px` (`maxRight = 890px`), `Pretendard` `54px`, soft drop shadow, accented `**keyword**` styling with subtle scale-in on beat entry.
  - `BreathTimer.tsx`: circular SVG progress ring positioned cleanly on the lower-left/mid-left safe zone (`x: 56px`), displaying remaining seconds + `들이마시기` / `내쉬기` / `유지` label.
  - `PostureCue.tsx`: compact frosted glass O/X pill (`✓` mint / `✕` coral) positioned just above the subtitle band (`y ≈ 1190px`, `x: 64..890px`).
  - `DirectionArrow.tsx`: smooth animated curved SVG arrow (`stroke-dashoffset` draw-in + gentle travel) supporting `up`, `down`, `arc-left`, `arc-right`, `back-and-forth`.

- [ ] **Step 4: Run tests to verify they pass**

  Run: `npx vitest run tests/components.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit Task 4**

  ```bash
  git add src/utils/timeline.ts src/components/VideoLayer.tsx src/components/HeaderBadge.tsx src/components/IntroHook.tsx src/components/SubtitleOverlay.tsx src/components/BreathTimer.tsx src/components/PostureCue.tsx src/components/DirectionArrow.tsx tests/components.test.tsx
  git commit -m "feat: add editorial motion overlays, safe-zone subtitles, breath timer, and looping video layer"
  ```

---

### Task 5: Master Remotion Composition, Build Orchestrator & Verified Sample Demo

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/src/compositions/StretchShort.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/Root.tsx`
- Create: `/home/antigravity/stretch-shorts-studio/src/index.ts`
- Create: `/home/antigravity/stretch-shorts-studio/scripts/build-episode.mjs`
- Create: `/home/antigravity/stretch-shorts-studio/episodes/sample-thoracic-open-book/episode.json`
- Modify: `/home/antigravity/stretch-shorts-studio/package.json` (add npm scripts: `validate`, `inspect`, `demo`, `build-episode`, `studio`, `test`)

**Interfaces:**
- Consumes: all `src/components/*`, `src/schema/episode.ts`, `src/theme/tokens.ts`, `scripts/sync-episode.mjs`, `scripts/create-demo-footage.mjs`, `scripts/inspect-video.mjs`.
- Produces:
  - Remotion composition ID `StretchShort` (`1080×1920`, `30fps`, dynamic `durationInFrames` from `timings.totalDurationMs`).
  - CLI `npm run build-episode -- <slug> [--mock-audio] [--qa-only]` -> produces `output/<slug>-qa/*.png` (5 keyframes: intro, anatomy, timer, posture-cue, outro) and `output/<slug>.mp4`.
  - CLI `npm run demo` -> ensures `public/demo/thoracic-demo.mp4` exists and builds `sample-thoracic-open-book`.

- [ ] **Step 1: Implement `src/compositions/StretchShort.tsx`, `src/Root.tsx`, and `src/index.ts`**

  - Load local Pretendard `@font-face` rules (`Regular`, `Medium`, `SemiBold`, `Bold`) using Remotion `staticFile("fonts/...")` so headless Chromium always uses bundled Korean fonts.
  - Assemble all layers in `StretchShort.tsx`: `VideoLayer` → `HeaderBadge` → `IntroHook` → `AnatomyOverlay` → `DirectionArrow` → `BreathTimer` → `PostureCue` → `SubtitleOverlay` + `<Audio>` for `voice.mp3` + optional `<Audio>` for BGM ducked by `volumeDb` with fade-in/out.
  - Register `StretchShort` in `src/Root.tsx` with `calculateMetadata` setting exact `durationInFrames` from `timings.totalDurationMs`.

- [ ] **Step 2: Implement `scripts/build-episode.mjs` and sample episode `episodes/sample-thoracic-open-book/episode.json`**

  - `build-episode.mjs`:
    1. Resolve `episodes/<slug>/episode.json`.
    2. Stage referenced clips from `input/` (or `public/demo/`) + `voice.mp3` into Remotion's public asset mount (or symlink under `public/_staging/<slug>/` cleaned up or overwritten cleanly per build) so Remotion's static server serves them reliably across platforms.
    3. Run `validateAndSyncEpisode`, inspect clip durations via `inspectVideo`, bundle once via `@remotion/bundler`, render 5 QA keyframe stills (`renderStill`) into `output/<slug>-qa/`, and render final `output/<slug>.mp4` (`renderMedia`, `codec: "h264"`, `pixelFormat: "yuv420p"`, `audioCodec: "aac"`).
  - Author `episodes/sample-thoracic-open-book/episode.json` modeled after the #3 top Korean stretching Short (`스탠딩 월 오픈북 흉추 회전`, ~25–30s, 6 concise segments showcasing intro hook, back/shoulder glowing anatomy, `arc-right` arrow, 2-second exhale hold ring, `✕` posture cue, and wrap-up).

- [ ] **Step 3: Execute end-to-end demo render and verify MP4 + QA frames visually**

  Run: `npm run demo` (using real `edge-tts` if outbound access works, falling back with clear log or verifying both `edge-tts` and `--mock-audio`).
  Verify:
  1. `node scripts/inspect-video.mjs output/sample-thoracic-open-book.mp4` reports `width: 1080`, `height: 1920`, `fps: 30`, `hasAudio: true`.
  2. Visually inspect the rendered QA PNG frames in `output/sample-thoracic-open-book-qa/` via `view_file` to verify crisp Pretendard Korean text, zero rectangular muscle boxes, glowing thoracic/shoulder highlights, breathing ring, O/X cue pill, and strict YouTube Shorts safe-zone compliance. Fix any visual flaw immediately and re-render.

- [ ] **Step 4: Commit Task 5**

  ```bash
  git add src/compositions/ src/Root.tsx src/index.ts scripts/build-episode.mjs episodes/sample-thoracic-open-book/episode.json package.json
  git commit -m "feat: wire Remotion composition, build orchestrator, and verified thoracic demo episode"
  ```

---

### Task 6: Claude Code Automation (`CLAUDE.md`, `/make-short`, `README.md`) & Private GitHub Repo Delivery

**Files:**
- Create: `/home/antigravity/stretch-shorts-studio/CLAUDE.md`
- Create: `/home/antigravity/stretch-shorts-studio/.claude/commands/make-short.md`
- Create: `/home/antigravity/stretch-shorts-studio/README.md`

**Interfaces:**
- Consumes: all scripts (`npm run inspect`, `npm run build-episode`, `npm run demo`, `npm test`), `src/schema/episode.ts` schema & `MUSCLE_IDS`.
- Produces: turnkey Claude Code workspace + Private GitHub repository `BW22-code/stretch-shorts-studio`.

- [ ] **Step 1: Author `CLAUDE.md`, `.claude/commands/make-short.md`, and Korean `README.md`**

  - `CLAUDE.md`: concise operating manual for Claude Code covering folder conventions (`input/`, `episodes/`, `output/`), stretching Shorts script guidelines (3s hook, single dynamic movement, breath/rep cadence, 1 `✕` mistake cue, 20–45s target), complete `episode.json` structure + 12 valid `MuscleId`s, commands (`npm run inspect`, `npm run build-episode -- <slug>`, `npm run demo`), and mandatory visual QA check of `output/<slug>-qa/*.png`.
  - `.claude/commands/make-short.md`: slash command accepting `$ARGUMENTS` (e.g., `input/clip.mp4 흉추 회전 스트레칭`) guiding Claude Code step-by-step: inspect video → draft script & `episode.json` → build MP4 + QA frames → visually inspect QA stills for safe zones/Korean wrapping → report final `output/<slug>.mp4`.
  - `README.md`: friendly Korean quick-start for cloning on the user's PC (`git clone`, `npm install`, `pip install edge-tts`, `npm run demo`, using Claude Code `/make-short`).

- [ ] **Step 2: Run full verification suite (`npm test` + `npx tsc --noEmit` + `npm run demo`)**

  Run: `npx tsc --noEmit && npm test`
  Expected: 0 TypeScript errors, all unit/integration/component tests PASS, clean working tree check (`git status` shows no ignored large media staged).

- [ ] **Step 3: Commit docs & push to new Private GitHub repo `BW22-code/stretch-shorts-studio`**

  1. Commit `CLAUDE.md`, `.claude/commands/make-short.md`, `README.md`, and `docs/superpowers/plans/2026-12-29-stretch-shorts-studio.md`.
  2. Call `create_github_repository` with `name: "stretch-shorts-studio"`, `private: true`, `description: "Remotion + Claude Code automated Korean stretching YouTube Shorts studio"`.
  3. Add remote `origin` and `git push -u origin main`.
  4. Verify `git ls-remote origin` confirms `refs/heads/main` is pushed cleanly.
