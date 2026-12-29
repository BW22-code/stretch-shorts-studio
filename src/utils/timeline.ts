import type {
  EpisodeTimings,
  SegmentConfig,
  SegmentTiming,
  SubtitleBeat,
  VideoClipConfig,
  VideoTransitionConfig,
} from "../schema/episode";

export interface PlannedClipSlice {
  clipIndex: number;
  src: string;
  fromFrame: number;
  durationInFrames: number;
  startFromFrame: number;
  playbackRate: number;
  muted: boolean;
  cropPosition: string;
  freezeFrame?: number;
  transitionInFrames: number;
}

function getClipSliceGeometry(
  clip: VideoClipConfig,
  clipIndex: number,
  sourceDurationSec: number,
  fps: number,
  rateOverride?: number
) {
  if (!Number.isFinite(sourceDurationSec) || sourceDurationSec <= 0) {
    throw new Error(`Invalid source duration (${sourceDurationSec}s) for clip[${clipIndex}] "${clip.src}"`);
  }
  const trimStart = clip.trimStartSec ?? 0;
  if (trimStart >= sourceDurationSec) {
    throw new Error(
      `Invalid trimStartSec (${trimStart}s) for clip[${clipIndex}] "${clip.src}": exceeds clip duration (${sourceDurationSec}s)`
    );
  }
  const trimEnd = Math.min(
    sourceDurationSec,
    clip.trimEndSec !== undefined ? clip.trimEndSec : sourceDurationSec
  );
  if (trimEnd <= trimStart) {
    throw new Error(
      `Invalid trim range [${trimStart}s, ${trimEnd}s] for clip[${clipIndex}] "${clip.src}"`
    );
  }

  const rate = rateOverride ?? clip.playbackRate ?? 1;
  const availableSec = trimEnd - trimStart;
  const startFromFrame = Math.floor(trimStart * fps);
  // Always floor output frames so playback never seeks past actual clip EOF
  const outputSliceFrames = Math.max(1, Math.floor((availableSec / rate) * fps));
  const lastValidSourceFrame = Math.max(
    startFromFrame,
    Math.floor(trimEnd * fps) - 1
  );

  return { startFromFrame, outputSliceFrames, rate, lastValidSourceFrame };
}

function safeOverlap(
  requestedOverlap: number,
  prevDurationFrames: number,
  nextMaxFrames: number
): number {
  if (requestedOverlap <= 0) return 0;
  return Math.max(
    0,
    Math.min(
      requestedOverlap,
      Math.floor(prevDurationFrames / 3),
      Math.floor(nextMaxFrames / 3)
    )
  );
}

function fillWindowWithClip(
  slices: PlannedClipSlice[],
  clip: VideoClipConfig,
  clipIndex: number,
  sourceDurationSec: number,
  windowStartFrame: number,
  windowDurationFrames: number,
  fps: number,
  requestedOverlap: number,
  rateOverride?: number
) {
  const { startFromFrame, outputSliceFrames, rate, lastValidSourceFrame } =
    getClipSliceGeometry(clip, clipIndex, sourceDurationSec, fps, rateOverride);

  let cursor = windowStartFrame;
  const windowEnd = windowStartFrame + windowDurationFrames;

  while (cursor < windowEnd) {
    const prev = slices[slices.length - 1];
    const overlap = prev
      ? safeOverlap(requestedOverlap, prev.durationInFrames, Math.min(outputSliceFrames, windowEnd - cursor + requestedOverlap))
      : 0;
    const fromFrame = Math.max(0, cursor - overlap);
    const remaining = windowEnd - fromFrame;
    const takeFrames = Math.min(outputSliceFrames, remaining);
    const actualOverlap = Math.max(0, cursor - fromFrame);

    slices.push({
      clipIndex,
      src: clip.src,
      fromFrame,
      durationInFrames: takeFrames,
      startFromFrame,
      playbackRate: rate,
      muted: clip.muted ?? true,
      cropPosition: clip.cropPosition ?? "center center",
      transitionInFrames: actualOverlap,
    });
    cursor = fromFrame + takeFrames;

    if (clip.loop === false && cursor < windowEnd) {
      slices.push({
        clipIndex,
        src: clip.src,
        fromFrame: cursor,
        durationInFrames: windowEnd - cursor,
        startFromFrame,
        playbackRate: rate,
        muted: clip.muted ?? true,
        cropPosition: clip.cropPosition ?? "center center",
        freezeFrame: lastValidSourceFrame,
        transitionInFrames: 0,
      });
      break;
    }
  }
}

/**
 * Computes a gapless frame-exact playback plan covering `totalDurationFrames`,
 * honoring trimStartSec, trimEndSec, playbackRate, per-clip `loop: false`,
 * optional segment-level `clipIndex` / `playbackRate` overrides, and smooth
 * overlapping scene transitions without ever seeking past a clip's actual EOF.
 */
export function computeClipPlan(
  clips: VideoClipConfig[],
  totalDurationFrames: number,
  fps: number,
  clipDurationsSec: number[],
  segments?: SegmentConfig[],
  timings?: EpisodeTimings,
  transition?: VideoTransitionConfig
): PlannedClipSlice[] {
  if (clips.length === 0 || totalDurationFrames <= 0) return [];

  // Validate all referenced clips upfront so invalid trims fail fast
  for (let i = 0; i < clips.length; i++) {
    getClipSliceGeometry(clips[i], i, clipDurationsSec[i] ?? 10, fps);
  }

  const requestedOverlap =
    transition && transition.type !== "none" ? Math.max(0, transition.durationFrames) : 0;

  // Segment-directed mode when any segment specifies clipIndex or playbackRate
  const hasSegmentOverrides =
    Boolean(segments && timings) &&
    segments!.some((s) => s.clipIndex !== undefined || s.playbackRate !== undefined);

  if (hasSegmentOverrides && segments && timings) {
    const slices: PlannedClipSlice[] = [];
    for (let i = 0; i < timings.segments.length; i++) {
      const t = timings.segments[i];
      const seg = segments.find((s) => s.id === t.id);
      const startFrame = Math.min(totalDurationFrames, Math.round((t.startMs / 1000) * fps));
      const nextFrame =
        i === timings.segments.length - 1
          ? totalDurationFrames
          : Math.min(totalDurationFrames, Math.round((t.endMs / 1000) * fps));
      const durFrames = nextFrame - startFrame;
      if (durFrames <= 0) continue;

      const clipIndex = Math.min(clips.length - 1, seg?.clipIndex ?? 0);
      fillWindowWithClip(
        slices,
        clips[clipIndex],
        clipIndex,
        clipDurationsSec[clipIndex] ?? 10,
        startFrame,
        durFrames,
        fps,
        requestedOverlap,
        seg?.playbackRate
      );
    }
    return slices;
  }

  // Default sequential + loopable pool mode
  const slices: PlannedClipSlice[] = [];
  let cursor = 0;

  const pushNextClip = (idx: number) => {
    const clip = clips[idx];
    const { startFromFrame, outputSliceFrames, rate } = getClipSliceGeometry(
      clip,
      idx,
      clipDurationsSec[idx] ?? 10,
      fps
    );
    const prev = slices[slices.length - 1];
    const overlap = prev
      ? safeOverlap(requestedOverlap, prev.durationInFrames, outputSliceFrames)
      : 0;
    const fromFrame = Math.max(0, cursor - overlap);
    const takeFrames = Math.min(outputSliceFrames, totalDurationFrames - fromFrame);
    const actualOverlap = Math.max(0, cursor - fromFrame);

    slices.push({
      clipIndex: idx,
      src: clip.src,
      fromFrame,
      durationInFrames: takeFrames,
      startFromFrame,
      playbackRate: rate,
      muted: clip.muted ?? true,
      cropPosition: clip.cropPosition ?? "center center",
      transitionInFrames: actualOverlap,
    });
    cursor = fromFrame + takeFrames;
  };

  // Pass 1: play every clip once in order
  for (let idx = 0; idx < clips.length && cursor < totalDurationFrames; idx++) {
    pushNextClip(idx);
  }

  if (cursor >= totalDurationFrames) {
    return slices;
  }

  // Subsequent passes: cycle ONLY clips with loop !== false
  const loopableIndices = clips
    .map((c, idx) => (c.loop !== false ? idx : -1))
    .filter((idx) => idx >= 0);

  if (loopableIndices.length === 0) {
    // All clips are loop: false -> hold cleanly on the last valid frame of the final clip
    const lastIdx = clips.length - 1;
    const lastClip = clips[lastIdx];
    const { startFromFrame, rate, lastValidSourceFrame } = getClipSliceGeometry(
      lastClip,
      lastIdx,
      clipDurationsSec[lastIdx] ?? 10,
      fps
    );
    slices.push({
      clipIndex: lastIdx,
      src: lastClip.src,
      fromFrame: cursor,
      durationInFrames: totalDurationFrames - cursor,
      startFromFrame,
      playbackRate: rate,
      muted: lastClip.muted ?? true,
      cropPosition: lastClip.cropPosition ?? "center center",
      freezeFrame: lastValidSourceFrame,
      transitionInFrames: 0,
    });
    return slices;
  }

  let loopCursor = 0;
  while (cursor < totalDurationFrames) {
    const idx = loopableIndices[loopCursor % loopableIndices.length];
    pushNextClip(idx);
    loopCursor++;
  }

  return slices;
}

export interface ActiveSegmentMatch {
  segment: SegmentConfig;
  timing: SegmentTiming;
  localMs: number;
}

export function findActiveSegment(
  segments: SegmentConfig[],
  timings: EpisodeTimings,
  currentMs: number
): ActiveSegmentMatch | null {
  for (let i = 0; i < timings.segments.length; i++) {
    const t = timings.segments[i];
    const isLast = i === timings.segments.length - 1;
    if (currentMs >= t.startMs && (currentMs < t.endMs || (isLast && currentMs <= t.endMs))) {
      const seg = segments.find((s) => s.id === t.id);
      if (!seg) return null;
      return {
        segment: seg,
        timing: t,
        localMs: currentMs - t.startMs,
      };
    }
  }
  return null;
}

export interface ActiveBeatMatch {
  beat: SubtitleBeat;
  localMs: number;
  beatDurationMs: number;
}

export function findActiveBeat(timing: SegmentTiming, currentMs: number): ActiveBeatMatch | null {
  for (const beat of timing.beats) {
    if (currentMs >= beat.startMs && currentMs < beat.endMs) {
      return {
        beat,
        localMs: currentMs - beat.startMs,
        beatDurationMs: Math.max(1, beat.endMs - beat.startMs),
      };
    }
  }
  return null;
}
