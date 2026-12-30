import React from "react";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, type ThemeName } from "../theme/tokens";

export interface BreathTimerProps {
  mode: "inhale" | "exhale" | "hold";
  label: string;
  durationMs: number;
  elapsedMs: number;
  theme?: ThemeName;
}

const MODE_KOREAN_LABELS = {
  inhale: "들이마시기",
  exhale: "천천히 내쉬기",
  hold: "자세 유지",
} as const;

export const BreathTimer: React.FC<BreathTimerProps> = ({
  mode,
  label,
  durationMs,
  elapsedMs,
  theme = "warm-wellness",
}) => {
  const palette = getTheme(theme);
  const safeDuration = Math.max(1, durationMs);
  const progress = Math.max(0, Math.min(1, elapsedMs / safeDuration));
  const remainingSec = Math.max(0, Math.ceil((safeDuration - Math.min(elapsedMs, safeDuration)) / 1000));

  const size = 118;
  const strokeWidth = 6.5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const ringColor =
    mode === "inhale"
      ? palette.accentBreathInhale
      : mode === "exhale"
        ? palette.accentBreathExhale
        : palette.accentBreathHold;

  const enterOpacity = Math.max(0, Math.min(1, elapsedMs / 160));
  const trackStroke =
    theme === "warm-wellness" ? "rgba(60, 50, 42, 0.14)" : "rgba(255, 255, 255, 0.16)";

  return (
    <div
      data-testid="breath-timer"
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: 970,
        maxWidth: SAFE_ZONE.subtitleMaxWidth,
        display: "inline-flex",
        alignItems: "center",
        gap: 18,
        padding: "13px 28px 13px 15px",
        borderRadius: 999,
        backgroundColor: palette.glassBg,
        backdropFilter: "blur(16px)",
        border: `1px solid ${palette.glassBorder}`,
        opacity: enterOpacity,
        fontFamily: TYPOGRAPHY.fontFamily,
        wordBreak: "keep-all",
        boxShadow: palette.glassShadow,
        pointerEvents: "none",
      }}
    >
      <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackStroke}
            strokeWidth={strokeWidth}
          />
          <circle
            data-testid="breath-progress"
            data-progress={String(progress)}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: TYPOGRAPHY.timerNumberSize,
            fontWeight: 700,
            color: palette.glassText,
          }}
        >
          {remainingSec}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <span
          style={{
            fontSize: 19,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: ringColor,
          }}
        >
          {MODE_KOREAN_LABELS[mode]}
        </span>
        <span
          style={{
            fontSize: TYPOGRAPHY.timerLabelSize + 4,
            fontWeight: 600,
            color: palette.glassText,
            letterSpacing: "-0.015em",
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};
