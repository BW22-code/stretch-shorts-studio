import React from "react";
import { COLORS, SAFE_ZONE, TYPOGRAPHY } from "../theme/tokens";

export interface BreathTimerProps {
  mode: "inhale" | "exhale" | "hold";
  label: string;
  durationMs: number;
  elapsedMs: number;
}

const MODE_COLORS = {
  inhale: { stroke: COLORS.accentMint, glow: COLORS.accentMintGlow },
  exhale: { stroke: COLORS.accentSky, glow: COLORS.accentSkyGlow },
  hold: { stroke: COLORS.accentCoral, glow: COLORS.accentCoralGlow },
} as const;

export const BreathTimer: React.FC<BreathTimerProps> = ({
  mode,
  label,
  durationMs,
  elapsedMs,
}) => {
  const safeDuration = Math.max(1, durationMs);
  const progress = Math.max(0, Math.min(1, elapsedMs / safeDuration));
  const remainingSec = Math.max(0, Math.ceil((safeDuration - Math.min(elapsedMs, safeDuration)) / 1000));

  const size = 128;
  const strokeWidth = 7;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const palette = MODE_COLORS[mode];

  const enterOpacity = Math.max(0, Math.min(1, elapsedMs / 120));

  return (
    <div
      data-testid="breath-timer"
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: 960,
        maxWidth: SAFE_ZONE.subtitleMaxWidth,
        display: "inline-flex",
        alignItems: "center",
        gap: 20,
        padding: "14px 28px 14px 16px",
        borderRadius: 999,
        backgroundColor: COLORS.glassBg,
        backdropFilter: "blur(14px)",
        border: `1px solid ${COLORS.glassBorder}`,
        opacity: enterOpacity,
        fontFamily: TYPOGRAPHY.fontFamily,
        wordBreak: "keep-all",
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.28)",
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
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth={strokeWidth}
          />
          <circle
            data-testid="breath-progress"
            data-progress={String(progress)}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ filter: `drop-shadow(0 0 8px ${palette.glow})` }}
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
            color: COLORS.textPrimary,
          }}
        >
          {remainingSec}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span
          style={{
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: palette.stroke,
            textTransform: "uppercase",
          }}
        >
          {mode === "inhale" ? "INHALE" : mode === "exhale" ? "EXHALE" : "HOLD"}
        </span>
        <span
          style={{
            fontSize: TYPOGRAPHY.timerLabelSize + 4,
            fontWeight: 600,
            color: COLORS.textPrimary,
            letterSpacing: "-0.015em",
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};
