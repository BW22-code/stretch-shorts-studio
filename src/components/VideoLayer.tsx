import React from "react";
import {
  AbsoluteFill,
  Freeze,
  OffthreadVideo,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import type { EpisodeTimings, SegmentConfig, VideoClipConfig } from "../schema/episode";
import { COLORS } from "../theme/tokens";
import { computeClipPlan } from "../utils/timeline";

export interface VideoLayerProps {
  clips: VideoClipConfig[];
  clipDurationsSec: number[];
  segments?: SegmentConfig[];
  timings?: EpisodeTimings;
}

export const VideoLayer: React.FC<VideoLayerProps> = ({
  clips,
  clipDurationsSec,
  segments,
  timings,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const plan = computeClipPlan(clips, durationInFrames, fps, clipDurationsSec, segments, timings);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0F172A" }}>
      {plan.map((slice, index) => {
        const videoSrc =
          slice.src.startsWith("http://") || slice.src.startsWith("https://")
            ? slice.src
            : staticFile(slice.src);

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
          <Sequence
            key={`${slice.clipIndex}-${slice.fromFrame}-${index}`}
            from={slice.fromFrame}
            durationInFrames={slice.durationInFrames}
          >
            <AbsoluteFill>
              {slice.freezeFrame !== undefined ? (
                <Freeze frame={slice.freezeFrame}>{videoEl}</Freeze>
              ) : (
                videoEl
              )}
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* Subtle top & bottom gradient scrims for effortless subtitle & header legibility */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `linear-gradient(180deg, rgba(10, 14, 23, 0.42) 0%, rgba(10, 14, 23, 0) 20%, rgba(10, 14, 23, 0) 56%, ${COLORS.scrimMid} 72%, ${COLORS.scrimBottom} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
