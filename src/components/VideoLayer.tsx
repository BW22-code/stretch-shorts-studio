import React from "react";
import {
  AbsoluteFill,
  Freeze,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  EpisodeTimings,
  SegmentConfig,
  VideoClipConfig,
  VideoTransitionConfig,
} from "../schema/episode";
import { getTheme, type ThemeName } from "../theme/tokens";
import { computeClipPlan, type PlannedClipSlice } from "../utils/timeline";

export interface VideoLayerProps {
  clips: VideoClipConfig[];
  clipDurationsSec: number[];
  segments?: SegmentConfig[];
  timings?: EpisodeTimings;
  transition?: VideoTransitionConfig;
  theme?: ThemeName;
}

const DEFAULT_TRANSITION: VideoTransitionConfig = {
  type: "crossfade",
  durationFrames: 12,
  kenBurns: true,
};

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const TransitionClip: React.FC<{
  slice: PlannedClipSlice;
  transition: VideoTransitionConfig;
}> = ({ slice, transition }) => {
  const localFrame = useCurrentFrame();

  const videoSrc =
    slice.src.startsWith("http://") || slice.src.startsWith("https://")
      ? slice.src
      : staticFile(slice.src);

  const inFrames = slice.transitionInFrames;
  const rawProgress = inFrames > 0 ? Math.max(0, Math.min(1, localFrame / inFrames)) : 1;
  const eased = easeInOutCubic(rawProgress);

  // Subtle editorial Ken Burns micro-zoom (1.00 -> 1.035) across the slice
  const sliceProgress = localFrame / Math.max(1, slice.durationInFrames - 1);
  const kenBurnsScale = transition.kenBurns ? 1 + sliceProgress * 0.035 : 1;

  let opacity = 1;
  let extraScale = 1;
  let blurPx = 0;

  if (inFrames > 0 && transition.type !== "none") {
    opacity = eased;
    if (transition.type === "blur-dissolve") {
      blurPx = (1 - eased) * 14;
      extraScale = 1 + (1 - eased) * 0.04;
    } else if (transition.type === "zoom-fade") {
      extraScale = 1 + (1 - eased) * 0.08;
    }
  }

  const totalScale = kenBurnsScale * extraScale;

  const videoEl = (
    <OffthreadVideo
      src={videoSrc}
      startFrom={slice.freezeFrame !== undefined ? 0 : slice.startFromFrame}
      playbackRate={slice.freezeFrame !== undefined ? 1 : slice.playbackRate}
      muted={slice.muted}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: slice.cropPosition,
      }}
    />
  );

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: totalScale !== 1 ? `scale(${totalScale.toFixed(4)})` : undefined,
        filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        willChange: "opacity, transform, filter",
      }}
    >
      {slice.freezeFrame !== undefined ? (
        <Freeze frame={slice.freezeFrame}>{videoEl}</Freeze>
      ) : (
        videoEl
      )}
    </AbsoluteFill>
  );
};

export const VideoLayer: React.FC<VideoLayerProps> = ({
  clips,
  clipDurationsSec,
  segments,
  timings,
  transition = DEFAULT_TRANSITION,
  theme = "warm-wellness",
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const palette = getTheme(theme);
  const plan = computeClipPlan(
    clips,
    durationInFrames,
    fps,
    clipDurationsSec,
    segments,
    timings,
    transition
  );

  return (
    <AbsoluteFill style={{ backgroundColor: palette.canvasBg }}>
      {plan.map((slice, index) => (
        <Sequence
          key={`${slice.clipIndex}-${slice.fromFrame}-${index}`}
          from={slice.fromFrame}
          durationInFrames={slice.durationInFrames}
        >
          <TransitionClip slice={slice} transition={transition} />
        </Sequence>
      ))}

      {/* Subtle top & bottom gradient scrims for effortless subtitle & header legibility */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `linear-gradient(180deg, ${palette.scrimTop} 0%, rgba(0, 0, 0, 0) 18%, rgba(0, 0, 0, 0) 58%, ${palette.scrimMid} 74%, ${palette.scrimBottom} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
