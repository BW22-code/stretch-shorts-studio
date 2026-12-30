// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { SAFE_ZONE } from "../src/theme/tokens";
import type { EpisodeTimings, SegmentConfig, VideoClipConfig } from "../src/schema/episode";
import { computeClipPlan, findActiveSegment, findActiveBeat } from "../src/utils/timeline";
import { SubtitleOverlay } from "../src/components/SubtitleOverlay";
import { BreathTimer } from "../src/components/BreathTimer";
import { PostureCue } from "../src/components/PostureCue";
import { HeaderBadge } from "../src/components/HeaderBadge";
import { DirectionArrow } from "../src/components/DirectionArrow";
import { IntroHook } from "../src/components/IntroHook";

afterEach(() => {
  cleanup();
});

describe("timeline utilities", () => {
  it("loops short trimmed footage (including playbackRate !== 1) to cover totalDurationFrames with zero gap", () => {
    const clips: VideoClipConfig[] = [
      {
        src: "demo/clip.mp4",
        trimStartSec: 1,
        trimEndSec: 5, // 4s source slice -> at 0.8x speed = 5s output = 150 frames
        playbackRate: 0.8,
        loop: true,
        muted: true,
        cropPosition: "center center",
      },
    ];
    const totalFrames = 420; // 14s at 30fps
    const plan = computeClipPlan(clips, totalFrames, 30, [10]);

    expect(plan.length).toBeGreaterThanOrEqual(3);
    const covered = plan.reduce((acc, item) => acc + item.durationInFrames, 0);
    expect(covered).toBe(totalFrames);
    expect(plan[0].fromFrame).toBe(0);
    expect(plan[0].startFromFrame).toBe(30); // trimStartSec=1 * 30fps
    expect(plan[plan.length - 1].fromFrame + plan[plan.length - 1].durationInFrames).toBe(
      totalFrames
    );
  });

  it("finds active segment and beat cleanly across millisecond boundaries", () => {
    const segments: SegmentConfig[] = [
      { id: "s1", text: "첫 번째 **문장**", pauseAfterMs: 300 },
      { id: "s2", text: "두 번째 **문장**", pauseAfterMs: 500 },
    ];
    const timings: EpisodeTimings = {
      totalDurationMs: 5000,
      segments: [
        {
          id: "s1",
          startMs: 0,
          speechEndMs: 2000,
          endMs: 2300,
          beats: [
            { text: "첫 번째", startMs: 0, endMs: 1000 },
            { text: "**문장**", startMs: 1000, endMs: 2000 },
          ],
        },
        {
          id: "s2",
          startMs: 2300,
          speechEndMs: 4500,
          endMs: 5000,
          beats: [{ text: "두 번째 **문장**", startMs: 2300, endMs: 4500 }],
        },
      ],
    };

    const at500 = findActiveSegment(segments, timings, 500);
    expect(at500?.segment.id).toBe("s1");
    expect(findActiveBeat(at500!.timing, 500)?.beat.text).toBe("첫 번째");

    const at1500 = findActiveSegment(segments, timings, 1500);
    expect(findActiveBeat(at1500!.timing, 1500)?.beat.text).toBe("**문장**");

    // During pauseAfterMs (2150ms), segment is still s1, beat is null
    const atPause = findActiveSegment(segments, timings, 2150);
    expect(atPause?.segment.id).toBe("s1");
    expect(findActiveBeat(atPause!.timing, 2150)).toBeNull();

    // At boundary 2300ms, transitions cleanly to s2
    const at2300 = findActiveSegment(segments, timings, 2300);
    expect(at2300?.segment.id).toBe("s2");
  });
});

describe("editorial motion overlay components", () => {
  it("renders SubtitleOverlay with highlighted spans strictly inside safe zone and zero opaque box", () => {
    const { container, getByText } = render(
      <SubtitleOverlay text={"벽에서 팔을\n**180도** 열어주세요"} localMs={300} beatDurationMs={1800} />
    );
    const hl = getByText("180도");
    expect(hl.getAttribute("data-highlight")).toBe("true");

    const root = container.firstElementChild as HTMLElement;
    const left = parseFloat(root.style.left);
    const width = parseFloat(root.style.width);
    expect(left).toBeGreaterThanOrEqual(SAFE_ZONE.left);
    expect(left + width).toBeLessThanOrEqual(SAFE_ZONE.right);
    expect(root.style.backgroundColor).toBe("");
  });

  it("renders BreathTimer with clamped progress in [0, 1] and remaining seconds", () => {
    const { container, getByText } = render(
      <BreathTimer mode="exhale" label="내쉬며 2초 유지" durationMs={2000} elapsedMs={500} />
    );
    expect(getByText("내쉬며 2초 유지")).toBeTruthy();
    expect(getByText("2")).toBeTruthy();
    const ring = container.querySelector('[data-testid="breath-progress"]');
    const progress = Number(ring?.getAttribute("data-progress"));
    expect(progress).toBeGreaterThanOrEqual(0);
    expect(progress).toBeLessThanOrEqual(1);
    expect(progress).toBeCloseTo(0.25, 2);

    cleanup();
    const over = render(
      <BreathTimer mode="hold" label="유지" durationMs={2000} elapsedMs={5000} />
    );
    const clampedRing = over.container.querySelector('[data-testid="breath-progress"]');
    expect(Number(clampedRing?.getAttribute("data-progress"))).toBe(1);
  });

  it("renders PostureCue with distinct ✓ and ✕ indicators inside safe zone", () => {
    const { container, getByText } = render(
      <PostureCue type="dont" text="허리 과도하게 꺾기 금지" localMs={300} />
    );
    expect(getByText("✕")).toBeTruthy();
    expect(getByText("허리 과도하게 꺾기 금지")).toBeTruthy();
    const root = container.firstElementChild as HTMLElement;
    expect(parseFloat(root.style.left)).toBeGreaterThanOrEqual(SAFE_ZONE.left);

    cleanup();
    const doRender = render(<PostureCue type="do" text="복부에 살짝 힘 유지" localMs={300} />);
    expect(doRender.getByText("✓")).toBeTruthy();
  });

  it("renders HeaderBadge, IntroHook, and DirectionArrow without error", () => {
    const h = render(
      <HeaderBadge title="흉추 회전 스트레칭" repBadge="8~10회 × 2세트" progress={0.4} />
    );
    expect(h.getByText("흉추 회전 스트레칭")).toBeTruthy();
    expect(h.getByText("8~10회 × 2세트")).toBeTruthy();
    cleanup();

    const hiddenPill = render(
      <HeaderBadge title="흉추 회전 스트레칭" repBadge="8~10회 × 2세트" progress={0.4} hidePill />
    );
    expect(hiddenPill.queryByText("흉추 회전 스트레칭")).toBeNull();
    cleanup();

    const hook = render(
      <IntroHook headline="허리 통증, 등부터 푸세요" subline="벽 1분 흉추 회전" localMs={400} durationMs={2200} />
    );
    expect(hook.getByText("허리 통증, 등부터 푸세요")).toBeTruthy();
    cleanup();

    const arrow = render(
      <DirectionArrow direction="arc-right" x={540} y={760} label="180° 열기" localMs={400} />
    );
    expect(arrow.getByText("180° 열기")).toBeTruthy();
  });

  it("rejects out-of-range trimStartSec, floors slice frames to never overrun EOF, and respects mixed loop:false", () => {
    const badClips: VideoClipConfig[] = [
      { src: "a.mp4", trimStartSec: 5, playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
    ];
    expect(() => computeClipPlan(badClips, 90, 30, [4])).toThrow(/trimStartSec/i);

    // 10.02s * 30fps = 300.6 -> must floor to 300 (never 301 past EOF)
    const exactClips: VideoClipConfig[] = [
      { src: "a.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
    ];
    const floored = computeClipPlan(exactClips, 650, 30, [10.02]);
    expect(floored[0].durationInFrames).toBe(300);

    // Mixed loop: false (intro clip 0) + loop: true (main clip 1) -> clip 0 must NOT repeat on round 2
    const mixed: VideoClipConfig[] = [
      { src: "intro.mp4", playbackRate: 1, loop: false, muted: true, cropPosition: "center center" },
      { src: "main.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
    ];
    const plan = computeClipPlan(mixed, 300, 30, [2, 3]); // intro 60f, main 90f -> remaining 150f must use clip 1 only
    expect(plan[0].clipIndex).toBe(0);
    expect(plan.slice(1).every((s) => s.clipIndex === 1)).toBe(true);
    expect(plan.reduce((sum, s) => sum + s.durationInFrames, 0)).toBe(300);
  });

  it("applies segment-level clipIndex and playbackRate overrides when provided", () => {
    const clips: VideoClipConfig[] = [
      { src: "clip0.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
      { src: "clip1.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
    ];
    const segments: SegmentConfig[] = [
      { id: "s1", text: "하나", pauseAfterMs: 0, clipIndex: 0 },
      { id: "s2", text: "둘", pauseAfterMs: 0, clipIndex: 1, playbackRate: 0.5 },
    ];
    const timings: EpisodeTimings = {
      totalDurationMs: 4000,
      segments: [
        { id: "s1", startMs: 0, speechEndMs: 2000, endMs: 2000, beats: [{ text: "하나", startMs: 0, endMs: 2000 }] },
        { id: "s2", startMs: 2000, speechEndMs: 4000, endMs: 4000, beats: [{ text: "둘", startMs: 2000, endMs: 4000 }] },
      ],
    };
    const plan = computeClipPlan(clips, 120, 30, [5, 5], segments, timings);
    expect(plan.reduce((sum, s) => sum + s.durationInFrames, 0)).toBe(120);
    expect(plan[0].clipIndex).toBe(0);
    expect(plan[0].playbackRate).toBe(1);
    const second = plan.find((s) => s.fromFrame >= 60);
    expect(second?.clipIndex).toBe(1);
    expect(second?.playbackRate).toBe(0.5);
  });

  it("clamps BreathTimer width inside YouTube Shorts safe zone", () => {
    const { container } = render(
      <BreathTimer
        mode="exhale"
        label="아주 긴 호흡 안내 문구가 들어가도 우측 버튼을 절대 가리지 않습니다"
        durationMs={2000}
        elapsedMs={800}
      />
    );
    const root = container.firstElementChild as HTMLElement;
    const left = parseFloat(root.style.left);
    const maxWidth = parseFloat(root.style.maxWidth);
    expect(maxWidth).toBeGreaterThan(0);
    expect(left + maxWidth).toBeLessThanOrEqual(SAFE_ZONE.right);
  });

  it("plans overlapping crossfade slices without ever exceeding source clip EOF", () => {
    const clips: VideoClipConfig[] = [
      { src: "clip0.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
      { src: "clip1.mp4", playbackRate: 1, loop: true, muted: true, cropPosition: "center center" },
    ];
    // Each clip is 3s (90 frames). With 12-frame overlap, slice 1 starts at 78, never exceeds 90f duration.
    const plan = computeClipPlan(clips, 200, 30, [3, 3], undefined, undefined, {
      type: "crossfade",
      durationFrames: 12,
      kenBurns: true,
    });

    expect(plan.length).toBeGreaterThanOrEqual(3);
    expect(plan[0].fromFrame).toBe(0);
    expect(plan[0].transitionInFrames).toBe(0);
    expect(plan[1].fromFrame).toBe(78); // 90 - 12 overlap
    expect(plan[1].transitionInFrames).toBe(12);
    // Every slice strictly respects its 90-frame source length (zero EOF overrun)
    for (const slice of plan) {
      expect(slice.durationInFrames).toBeLessThanOrEqual(90);
    }
    const last = plan[plan.length - 1];
    expect(last.fromFrame + last.durationInFrames).toBe(200);
  });
});
