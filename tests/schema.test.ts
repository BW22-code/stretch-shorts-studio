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
    expect(parsed.audio.mode).toBe("tts");
    expect(parsed.video.clips[0].loop).toBe(true);
    expect(parsed.video.clips[0].muted).toBe(true);
    expect(MUSCLE_IDS).toHaveLength(12);
  });

  it("applies sensible defaults for audio and video clip options", () => {
    const parsed = EpisodeSchema.parse({
      slug: "minimal",
      title: "발목 펌핑",
      repBadge: "15회 × 2세트",
      audio: { mode: "tts" },
      video: { clips: [{ src: "input/ankle.mp4" }] },
      segments: [{ id: "s1", text: "발끝을 5초 당겨주세요" }],
    });

    expect(parsed.audio.voice).toBe("ko-KR-SunHiNeural");
    expect(parsed.audio.rate).toBe("+0%");
    expect(parsed.video.clips[0].playbackRate).toBe(1);
    expect(parsed.video.clips[0].muted).toBe(true);
    expect(parsed.video.clips[0].loop).toBe(true);
    expect(parsed.segments[0].pauseAfterMs).toBe(300);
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
          {
            id: "s1",
            text: "테스트",
            anatomy: { view: "front", muscles: ["biceps"], label: "이두" },
          },
        ],
      })
    ).toThrow();
  });

  it("rejects duplicate segment IDs", () => {
    expect(() =>
      EpisodeSchema.parse({
        slug: "dup",
        title: "dup",
        repBadge: "10회",
        audio: { mode: "tts" },
        video: { clips: [{ src: "a.mp4" }] },
        segments: [
          { id: "same", text: "첫번째" },
          { id: "same", text: "두번째" },
        ],
      })
    ).toThrow();
  });

  it("validates TimingsSchema with phrase beats", () => {
    const timings = TimingsSchema.parse({
      totalDurationMs: 4200,
      segments: [
        {
          id: "hook",
          startMs: 0,
          speechEndMs: 3800,
          endMs: 4200,
          beats: [
            { text: "허리 아픈데 **등부터**", startMs: 0, endMs: 1900 },
            { text: "풀어야 하는 이유", startMs: 1900, endMs: 3800 },
          ],
        },
      ],
    });
    expect(timings.totalDurationMs).toBe(4200);
    expect(timings.segments[0].beats).toHaveLength(2);
  });

  it("rejects clips where trimEndSec <= trimStartSec", () => {
    expect(() =>
      EpisodeSchema.parse({
        slug: "bad-trim",
        title: "bad",
        repBadge: "10회",
        audio: { mode: "tts" },
        video: { clips: [{ src: "a.mp4", trimStartSec: 5, trimEndSec: 5 }] },
        segments: [{ id: "s1", text: "테스트" }],
      })
    ).toThrow(/trimEndSec/i);
  });

  it("rejects incompatible (view, muscle) combinations such as chest on back view", () => {
    expect(() =>
      EpisodeSchema.parse({
        slug: "bad-view",
        title: "bad",
        repBadge: "10회",
        audio: { mode: "tts" },
        video: { clips: [{ src: "a.mp4" }] },
        segments: [
          {
            id: "s1",
            text: "테스트",
            anatomy: { view: "back", muscles: ["thoracic", "chest"], label: "흉추 · 가슴" },
          },
        ],
      })
    ).toThrow(/view|chest/i);
  });

  it("validates the shipped sample-thoracic-open-book episode.json cleanly", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const samplePath = path.resolve("episodes/sample-thoracic-open-book/episode.json");
    const raw = JSON.parse(fs.readFileSync(samplePath, "utf8"));
    const parsed = EpisodeSchema.parse(raw);
    expect(parsed.slug).toBe("sample-thoracic-open-book");
  });

  it("defaults video.transition to smooth crossfade (12 frames) with subtle kenBurns motion", () => {
    const parsed = EpisodeSchema.parse({
      slug: "trans-default",
      title: "테스트",
      repBadge: "10회",
      audio: { mode: "tts" },
      video: { clips: [{ src: "a.mp4" }] },
      segments: [{ id: "s1", text: "테스트" }],
    });
    expect(parsed.video.transition).toEqual({
      type: "crossfade",
      durationFrames: 12,
      kenBurns: true,
    });

    const custom = EpisodeSchema.parse({
      slug: "trans-blur",
      title: "테스트",
      repBadge: "10회",
      audio: { mode: "tts" },
      video: {
        clips: [{ src: "a.mp4" }],
        transition: { type: "blur-dissolve", durationFrames: 15, kenBurns: false },
      },
      segments: [{ id: "s1", text: "테스트" }],
    });
    expect(custom.video.transition.type).toBe("blur-dissolve");
    expect(custom.video.transition.durationFrames).toBe(15);
    expect(custom.video.transition.kenBurns).toBe(false);
  });

  it("defaults episode theme to warm-wellness and anatomy zoom/motion to auto", () => {
    const parsed = EpisodeSchema.parse({
      slug: "warm-test",
      title: "벽 흉추 열기",
      repBadge: "3초 유지 × 8회",
      audio: { mode: "tts" },
      video: { clips: [{ src: "a.mp4" }] },
      segments: [
        {
          id: "s1",
          text: "굳은 **흉추와 가슴**을 열어주세요",
          anatomy: { view: "side", muscles: ["thoracic", "chest"], label: "흉추 · 가슴" },
        },
      ],
    });
    expect(parsed.theme).toBe("warm-wellness");
    expect(parsed.segments[0].anatomy?.zoom).toBe("auto");
    expect(parsed.segments[0].anatomy?.motion).toBe("auto");
  });

  it("accepts 3D anatomy mediaSrc (PNG image or MP4 video) with layout and mediaKind defaults", () => {
    const parsed = EpisodeSchema.parse({
      slug: "anatomy-3d",
      title: "벽 흉추 열기",
      repBadge: "3초 유지 × 8회",
      audio: { mode: "tts" },
      video: { clips: [{ src: "a.mp4" }] },
      segments: [
        {
          id: "s1",
          text: "굳은 **흉추와 가슴**을 열어주세요",
          anatomy: {
            view: "side",
            muscles: ["thoracic", "chest"],
            label: "흉추 · 대흉근",
            mediaSrc: "anatomy/wall-thoracic-3d.png",
          },
        },
      ],
    });
    expect(parsed.segments[0].anatomy?.mediaSrc).toBe("anatomy/wall-thoracic-3d.png");
    expect(parsed.segments[0].anatomy?.mediaKind).toBe("auto");
    expect(parsed.segments[0].anatomy?.layout).toBe("floating");
  });

  it("accepts Meta Muse 3D split options (stepBadge, musePromptHint, mediaDurationSec)", () => {
    const parsed = EpisodeSchema.parse({
      slug: "muse-reels-split",
      title: "벽 흉추 열기",
      repBadge: "3초 유지 × 8회",
      audio: { mode: "tts" },
      video: { clips: [{ src: "a.mp4" }] },
      segments: [
        {
          id: "s1",
          text: "굳은 **흉추와 가슴**을 열어주세요",
          anatomy: {
            view: "side",
            muscles: ["thoracic", "chest"],
            label: "흉추 · 대흉근 열기",
            layout: "top-inset",
            stepBadge: "01",
            musePromptHint: "standing facing wall with arms raised opening chest",
            mediaSrc: "anatomy/muse-thoracic.mp4",
            mediaDurationSec: 4,
          },
        },
      ],
    });
    expect(parsed.segments[0].anatomy?.layout).toBe("top-inset");
    expect(parsed.segments[0].anatomy?.stepBadge).toBe("01");
    expect(parsed.segments[0].anatomy?.musePromptHint).toContain("opening chest");
    expect(parsed.segments[0].anatomy?.mediaDurationSec).toBe(4);
  });
});

