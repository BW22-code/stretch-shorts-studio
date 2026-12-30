import React from "react";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, type ThemeName } from "../theme/tokens";

export interface IntroHookProps {
  headline: string;
  subline?: string;
  localMs: number;
  durationMs: number;
  theme?: ThemeName;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const IntroHook: React.FC<IntroHookProps> = ({
  headline,
  subline,
  localMs,
  durationMs,
  theme = "warm-wellness",
}) => {
  const palette = getTheme(theme);
  const enter = clamp(localMs / 360, 0, 1);
  const exit = clamp((durationMs - localMs) / 300, 0, 1);
  const easedEnter = 1 - Math.pow(1 - enter, 3);
  const opacity = Math.min(easedEnter, exit);
  const translateY = (1 - easedEnter) * 22;

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: 630,
        width: SAFE_ZONE.subtitleMaxWidth,
        opacity,
        transform: `translate3d(0, ${translateY}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 44,
          height: 4,
          borderRadius: 999,
          background: `linear-gradient(90deg, ${palette.accentWarm}, ${palette.accentPrimary})`,
          marginBottom: 18,
          boxShadow: `0 2px 12px ${palette.accentWarmGlow}`,
        }}
      />
      <div
        style={{
          fontSize: TYPOGRAPHY.hookSize,
          fontWeight: 700,
          lineHeight: 1.26,
          letterSpacing: "-0.025em",
          color: palette.textPrimary,
          textShadow: palette.textShadow,
          wordBreak: "keep-all",
          whiteSpace: "pre-line",
        }}
      >
        {headline}
      </div>
      {subline ? (
        <div
          style={{
            marginTop: 14,
            fontSize: 33,
            fontWeight: 500,
            color: palette.textSecondary,
            letterSpacing: "-0.015em",
            textShadow: palette.textShadow,
          }}
        >
          {subline}
        </div>
      ) : null}
    </div>
  );
};
