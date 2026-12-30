import React from "react";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, type ThemeName } from "../theme/tokens";
import { parseEmphasisSpans } from "../utils/subtitles";

export interface SubtitleOverlayProps {
  text: string;
  localMs: number;
  beatDurationMs: number;
  accent?: "mint" | "coral";
  theme?: ThemeName;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  text,
  localMs,
  beatDurationMs,
  accent = "mint",
  theme = "warm-wellness",
}) => {
  const palette = getTheme(theme);
  const enter = clamp(localMs / 200, 0, 1);
  const exit = clamp((beatDurationMs - localMs) / 160, 0, 1);
  const easedEnter = 1 - Math.pow(1 - enter, 3);
  const opacity = Math.min(easedEnter, exit);
  const translateY = (1 - easedEnter) * 12;
  const highlightPop = 1 + (1 - clamp(localMs / 280, 0, 1)) * 0.03;

  const accentColor =
    accent === "coral"
      ? theme === "warm-wellness"
        ? "#FFB3A3"
        : palette.accentWarm
      : palette.accentSubtitle;
  const accentGlow =
    accent === "coral" ? palette.accentWarmGlow : palette.accentSubtitleGlow;
  const lines = text.split("\n").slice(0, 2);

  return (
    <div
      data-testid="subtitle-overlay"
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: SAFE_ZONE.subtitleTop,
        width: SAFE_ZONE.subtitleMaxWidth,
        maxHeight: SAFE_ZONE.subtitleMaxBottom - SAFE_ZONE.subtitleTop,
        overflow: "hidden",
        opacity,
        transform: `translate3d(0, ${translateY}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.subtitleSize,
        fontWeight: 600,
        lineHeight: TYPOGRAPHY.subtitleLineHeight,
        letterSpacing: "-0.02em",
        color: palette.textPrimary,
        textAlign: "left",
        textShadow: palette.textShadow,
        wordBreak: "keep-all",
        pointerEvents: "none",
      }}
    >
      {lines.map((line, lineIdx) => {
        const spans = parseEmphasisSpans(line);
        return (
          <div key={lineIdx} style={{ marginTop: lineIdx > 0 ? 6 : 0 }}>
            {spans.map((span, spanIdx) =>
              span.highlight ? (
                <span
                  key={spanIdx}
                  data-highlight="true"
                  style={{
                    display: "inline-block",
                    color: accentColor,
                    fontWeight: 700,
                    transform: `scale(${highlightPop})`,
                    textShadow: `0 0 14px ${accentGlow}, ${palette.textShadow}`,
                  }}
                >
                  {span.text}
                </span>
              ) : (
                <span key={spanIdx} data-highlight="false">
                  {span.text}
                </span>
              )
            )}
          </div>
        );
      })}
    </div>
  );
};
