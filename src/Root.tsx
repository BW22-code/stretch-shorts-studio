import React from "react";
import { Composition } from "remotion";
import { VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from "./theme/tokens";
import { StretchShort, type StretchShortProps } from "./compositions/StretchShort";

const DEFAULT_PROPS: StretchShortProps = {
  episode: {
    slug: "sample-thoracic-open-book",
    title: "흉추 회전 스트레칭",
    repBadge: "8~10회 × 2세트",
    theme: "warm-wellness",
    audio: { mode: "tts", voice: "ko-KR-SunHiNeural", rate: "+0%", pitch: "+0Hz" },
    video: {
      clips: [
        {
          src: "demo/thoracic-demo.mp4",
          playbackRate: 1,
          loop: true,
          muted: true,
          cropPosition: "center center",
        },
      ],
      transition: {
        type: "crossfade",
        durationFrames: 12,
        kenBurns: true,
      },
    },
    segments: [
      {
        id: "hook",
        text: "허리 아픈데 **등부터** 풀어야 하는 이유",
        pauseAfterMs: 350,
        introHook: { headline: "허리 통증, 등부터 푸세요", subline: "벽 1분 흉추 회전" },
      },
    ],
  },
  timings: {
    totalDurationMs: 3000,
    segments: [
      {
        id: "hook",
        startMs: 0,
        speechEndMs: 2650,
        endMs: 3000,
        beats: [{ text: "허리 아픈데 **등부터**\n풀어야 하는 이유", startMs: 0, endMs: 2650 }],
      },
    ],
  },
  clipDurationsSec: [10],
  voiceSrc: "",
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="StretchShort"
      component={StretchShort}
      durationInFrames={90}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }) => {
        const frames = Math.max(
          VIDEO_FPS,
          Math.ceil((props.timings.totalDurationMs / 1000) * VIDEO_FPS)
        );
        return {
          durationInFrames: frames,
          fps: VIDEO_FPS,
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
        };
      }}
    />
  );
};
