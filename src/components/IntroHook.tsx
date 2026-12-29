import React from "react";
import { COLORS, SAFE_ZONE, TYPOGRAPHY } from "../theme/tokens";

export interface IntroHookProps {
  headline: string;
  subline?: string;
  localMs: number;
  durationMs: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const IntroHook: React.FC<IntroHookProps> = ({
  headline,
  subline,
  localMs,
  durationMs,
}) => {
  const enter = clamp(localMs / 320, 0, 1);
  const exit = clamp((durationMs - localMs) / 280, 0, 1);
  const easedEnter = 1 - Math.pow(1 - enter, 3);
  const opacity = Math.min(easedEnter, exit);
  const translateY = (1 - easedEnter) * 26;

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: 640,
        width: SAFE_ZONE.subtitleMaxWidth,
        opacity,
        transform: `translate3d(0, ${translateY}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 48,
          height: 4,
          borderRadius: 999,
          backgroundColor: COLORS.accentMint,
          marginBottom: 20,
          boxShadow: `0 0 16px ${COLORS.accentMintGlow}`,
        }}
      />
      <div
        style={{
          fontSize: TYPOGRAPHY.hookSize,
          fontWeight: 700,
          lineHeight: 1.24,
          letterSpacing: "-0.025em",
          color: COLORS.textPrimary,
          textShadow: "0 6px 28px rgba(0, 0, 0, 0.72)",
          wordBreak: "keep-all",
          whiteSpace: "pre-line",
        }}
      >
        {headline}
      </div>
      {subline ? (
        <div
          style={{
            marginTop: 16,
            fontSize: 34,
            fontWeight: 500,
            color: COLORS.textSecondary,
            letterSpacing: "-0.015em",
            textShadow: "0 4px 18px rgba(0, 0, 0, 0.72)",
          }}
        >
          {subline}
        </div>
      ) : null}
    </div>
  );
};
