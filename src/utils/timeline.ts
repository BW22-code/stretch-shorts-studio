import type {
  EpisodeTimings,
  SegmentConfig,
  SegmentTiming,
  SubtitleBeat,
  VideoClipConfig,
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
}

/**
 * Computes a gapless frame-exact playback plan covering `totalDurationFrames`,
 * honoring trimStartSec, trimEndSec, playbackRate, and looping when footage is
 * shorter than the narration audio.
 */
export function computeClipPlan(
  clips: VideoClipConfig[],
  totalDurationFrames: number,
  fps: number,
  clipDurationsSec: number[]
): PlannedClipSlice[] {
  if (clips.length === 0 || totalDurationFrames <= 0) return [];

  const slices: PlannedClipSlice[] = [];
  let cursor = 0;
  let roundIndex = 0;

  while (cursor < totalDurationFrames) {
    const clipIdx = roundIndex % clips.length;
    const clip = clips[clipIdx];
    const sourceDurationSec = Math.max(0.5, clipDurationsSec[clipIdx] ?? 10);
    const trimStart = Math.max(0, clip.trimStartSec ?? 0);
    const trimEnd = Math.min(
      sourceDurationSec,
      clip.trimEndSec !== undefined ? clip.trimEndSec : sourceDurationSec
    );
    const sourceSliceSec = Math.max(0.5, trimEnd - trimStart);
    const rate = clip.playbackRate ?? 1;
    const outputSliceFrames = Math.max(1, Math.round((sourceSliceSec / rate) * fps));
    const remaining = totalDurationFrames - cursor;
    const takeFrames = Math.min(outputSliceFrames, remaining);

    slices.push({
      clipIndex: clipIdx,
      src: clip.src,
      fromFrame: cursor,
      durationInFrames: takeFrames,
      startFromFrame: Math.round(trimStart * fps),
      playbackRate: rate,
      muted: clip.muted ?? true,
      cropPosition: clip.cropPosition ?? "center center",
    });

    cursor += takeFrames;
    roundIndex++;

    // If all clips have been played once and the last clip has loop=false, extend last slice cleanly
    if (roundIndex >= clips.length && clips.every((c) => c.loop === false)) {
      if (cursor < totalDurationFrames && slices.length > 0) {
        slices[slices.length - 1].durationInFrames += totalDurationFrames - cursor;
      }
      break;
    }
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
