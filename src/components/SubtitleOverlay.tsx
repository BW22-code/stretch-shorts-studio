import React from "react";
import { COLORS, SAFE_ZONE, TYPOGRAPHY } from "../theme/tokens";
import { parseEmphasisSpans } from "../utils/subtitles";

export interface SubtitleOverlayProps {
  text: string;
  localMs: number;
  beatDurationMs: number;
  accent?: "mint" | "coral";
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  text,
  localMs,
  beatDurationMs,
  accent = "mint",
}) => {
  const enter = clamp(localMs / 180, 0, 1);
  const exit = clamp((beatDurationMs - localMs) / 140, 0, 1);
  const easedEnter = 1 - Math.pow(1 - enter, 3);
  const opacity = Math.min(easedEnter, exit);
  const translateY = (1 - easedEnter) * 14;
  const highlightPop = 1 + (1 - clamp(localMs / 260, 0, 1)) * 0.04;

  const accentColor = accent === "coral" ? COLORS.accentCoral : COLORS.accentMint;
  const accentGlow = accent === "coral" ? COLORS.accentCoralGlow : COLORS.accentMintGlow;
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
        opacity,
        transform: `translate3d(0, ${translateY}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        fontSize: TYPOGRAPHY.subtitleSize,
        fontWeight: 600,
        lineHeight: TYPOGRAPHY.subtitleLineHeight,
        letterSpacing: "-0.02em",
        color: COLORS.textPrimary,
        textAlign: "left",
        textShadow: "0 4px 20px rgba(0, 0, 0, 0.78), 0 1px 4px rgba(0, 0, 0, 0.85)",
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
                    textShadow: `0 0 18px ${accentGlow}, 0 4px 18px rgba(0, 0, 0, 0.8)`,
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
