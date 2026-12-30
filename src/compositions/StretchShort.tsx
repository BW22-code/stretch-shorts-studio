import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { EpisodeConfig, EpisodeTimings } from "../schema/episode";
import { findActiveBeat, findActiveSegment } from "../utils/timeline";
import { VideoLayer } from "../components/VideoLayer";
import { HeaderBadge } from "../components/HeaderBadge";
import { IntroHook } from "../components/IntroHook";
import { AnatomyOverlay } from "../components/AnatomyOverlay";
import { DirectionArrow } from "../components/DirectionArrow";
import { BreathTimer } from "../components/BreathTimer";
import { PostureCue } from "../components/PostureCue";
import { SubtitleOverlay } from "../components/SubtitleOverlay";

export type StretchShortProps = {
  episode: EpisodeConfig;
  timings: EpisodeTimings;
  clipDurationsSec: number[];
  voiceSrc: string;
  bgmSrc?: string;
};

const FONT_CSS = `
@font-face {
  font-family: 'Pretendard';
  src: url('${staticFile("fonts/Pretendard-Regular.woff2")}') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Pretendard';
  src: url('${staticFile("fonts/Pretendard-Medium.woff2")}') format('woff2');
  font-weight: 500;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Pretendard';
  src: url('${staticFile("fonts/Pretendard-SemiBold.woff2")}') format('woff2');
  font-weight: 600;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Pretendard';
  src: url('${staticFile("fonts/Pretendard-Bold.woff2")}') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: block;
}
`;

export const StretchShort: React.FC<StretchShortProps> = ({
  episode,
  timings,
  clipDurationsSec,
  voiceSrc,
  bgmSrc,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const [fontHandle] = useState(() => delayRender("Loading bundled Pretendard fonts"));

  useEffect(() => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        continueRender(fontHandle);
      }
    };
    if (typeof document !== "undefined" && "fonts" in document) {
      Promise.all([
        document.fonts.load("400 32px Pretendard"),
        document.fonts.load("500 32px Pretendard"),
        document.fonts.load("600 54px Pretendard"),
        document.fonts.load("700 70px Pretendard"),
        document.fonts.ready,
      ])
        .then(done)
        .catch(done);
    } else {
      done();
    }
  }, [fontHandle]);

  const currentMs = (frame / fps) * 1000;
  const overallProgress = frame / Math.max(1, durationInFrames - 1);

  const active = findActiveSegment(episode.segments, timings, currentMs);
  const activeBeat = active ? findActiveBeat(active.timing, currentMs) : null;

  const segDurationMs = active ? Math.max(1, active.timing.endMs - active.timing.startMs) : 1;
  const segLocalFrame = active ? Math.max(0, Math.round((active.localMs / 1000) * fps)) : 0;
  const segDurationFrames = Math.max(1, Math.round((segDurationMs / 1000) * fps));

  const bgmVolumeLinear = episode.audio.bgm
    ? Math.pow(10, episode.audio.bgm.volumeDb / 20)
    : 0.1;

  // Breath timer activates smoothly during the hold window (or full segment if timer spans it)
  let breathElapsedMs: number | null = null;
  if (active?.segment.breathTimer) {
    const timerDur = active.segment.breathTimer.durationMs;
    const timerStartOffsetMs =
      timerDur >= segDurationMs * 0.75 ? 0 : Math.max(0, segDurationMs - timerDur);
    if (active.localMs >= timerStartOffsetMs) {
      breathElapsedMs = active.localMs - timerStartOffsetMs;
    }
  }

  const theme = episode.theme ?? "warm-wellness";
  const isTopInsetActive = Boolean(
    active?.segment.anatomy?.mediaSrc && active.segment.anatomy.layout === "top-inset"
  );

  return (
    <AbsoluteFill style={{ backgroundColor: theme === "warm-wellness" ? "#F4EFE8" : "#0F172A", overflow: "hidden" }}>
      <style>{FONT_CSS}</style>

      {/* 1. Background stretching footage + automatic scene transitions & scrim */}
      <VideoLayer
        clips={episode.video.clips}
        clipDurationsSec={clipDurationsSec}
        segments={episode.segments}
        timings={timings}
        transition={episode.video.transition}
        theme={theme}
      />

      {/* 2. Top progress bar & soft frosted routine pill */}
      <HeaderBadge
        title={episode.title}
        repBadge={episode.repBadge}
        progress={overallProgress}
        theme={theme}
        hidePill={isTopInsetActive}
      />

      {/* 3. Opening editorial hook */}
      {active?.segment.introHook ? (
        <IntroHook
          headline={active.segment.introHook.headline}
          subline={active.segment.introHook.subline}
          localMs={active.localMs}
          durationMs={segDurationMs}
          theme={theme}
        />
      ) : null}

      {/* 4. Zoomed box-free SVG or photorealistic 3D / Meta Muse anatomy overlay */}
      {active?.segment.anatomy ? (
        <AnatomyOverlay
          view={active.segment.anatomy.view}
          muscles={active.segment.anatomy.muscles}
          label={active.segment.anatomy.label}
          position={active.segment.anatomy.position}
          accent={active.segment.anatomy.accent}
          zoom={active.segment.anatomy.zoom}
          motion={active.segment.anatomy.motion}
          mediaSrc={active.segment.anatomy.mediaSrc}
          mediaKind={active.segment.anatomy.mediaKind}
          mediaDurationSec={active.segment.anatomy.mediaDurationSec}
          layout={active.segment.anatomy.layout}
          stepBadge={active.segment.anatomy.stepBadge}
          theme={theme}
          frame={segLocalFrame}
          fps={fps}
          durationInFrames={segDurationFrames}
        />
      ) : null}

      {/* 5. Curved directional movement arrow */}
      {active?.segment.arrow ? (
        <DirectionArrow
          direction={active.segment.arrow.direction}
          x={active.segment.arrow.x}
          y={active.segment.arrow.y}
          label={active.segment.arrow.label}
          localMs={active.localMs}
          theme={theme}
        />
      ) : null}

      {/* 6. Circular breathing / hold countdown ring */}
      {active?.segment.breathTimer && breathElapsedMs !== null ? (
        <BreathTimer
          mode={active.segment.breathTimer.mode}
          label={active.segment.breathTimer.label}
          durationMs={active.segment.breathTimer.durationMs}
          elapsedMs={breathElapsedMs}
          theme={theme}
        />
      ) : null}

      {/* 7. Compact O/X posture cue pill */}
      {active?.segment.postureCue ? (
        <PostureCue
          type={active.segment.postureCue.type}
          text={active.segment.postureCue.text}
          localMs={active.localMs}
          theme={theme}
        />
      ) : null}

      {/* 8. Phrase-beat synced Korean subtitles inside safe zone */}
      {activeBeat ? (
        <SubtitleOverlay
          text={activeBeat.beat.text}
          localMs={activeBeat.localMs}
          beatDurationMs={activeBeat.beatDurationMs}
          accent={active?.segment.postureCue?.type === "dont" ? "coral" : "mint"}
          theme={theme}
        />
      ) : null}

      {/* 9. Narration voiceover */}
      {voiceSrc ? <Audio src={staticFile(voiceSrc)} /> : null}

      {/* 10. Optional ducked background music with fade-in/out */}
      {bgmSrc ? (
        <Audio
          src={staticFile(bgmSrc)}
          loop
          volume={(f) => {
            const fadeIn = Math.min(1, f / (fps * 0.5));
            const fadeOut = Math.min(1, (durationInFrames - f) / (fps * 1.0));
            return bgmVolumeLinear * Math.max(0, Math.min(fadeIn, fadeOut));
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
