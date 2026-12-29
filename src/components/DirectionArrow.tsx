import React from "react";
import { COLORS, TYPOGRAPHY } from "../theme/tokens";

export type ArrowDirection = "up" | "down" | "arc-left" | "arc-right" | "back-and-forth";

export interface DirectionArrowProps {
  direction: ArrowDirection;
  x: number;
  y: number;
  label?: string;
  localMs: number;
}

const PATHS: Record<ArrowDirection, { d: string; head: string }> = {
  up: {
    d: "M70 116 L70 26",
    head: "M54 44 L70 24 L86 44",
  },
  down: {
    d: "M70 24 L70 114",
    head: "M54 96 L70 116 L86 96",
  },
  "arc-right": {
    d: "M22 104 C28 42 74 22 118 46",
    head: "M102 32 L120 47 L98 56",
  },
  "arc-left": {
    d: "M118 104 C112 42 66 22 22 46",
    head: "M38 32 L20 47 L42 56",
  },
  "back-and-forth": {
    d: "M24 70 C52 46 88 46 116 70",
    head: "M38 56 L22 70 L39 78 M102 56 L118 70 L101 78",
  },
};

export const DirectionArrow: React.FC<DirectionArrowProps> = ({
  direction,
  x,
  y,
  label,
  localMs,
}) => {
  const drawProgress = Math.max(0, Math.min(1, localMs / 450));
  const eased = 1 - Math.pow(1 - drawProgress, 3);
  const pulse = 0.78 + 0.22 * Math.sin((localMs / 1000) * Math.PI * 2.2);
  const pathLength = 180;
  const spec = PATHS[direction];

  return (
    <div
      data-testid="direction-arrow"
      style={{
        position: "absolute",
        left: x - 70,
        top: y - 70,
        width: 140,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: eased * pulse,
        pointerEvents: "none",
      }}
    >
      <svg width="140" height="140" viewBox="0 0 140 140" fill="none">
        <defs>
          <filter id="arrow-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d={spec.d}
          stroke={COLORS.accentMint}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={pathLength}
          strokeDashoffset={pathLength * (1 - eased)}
          filter="url(#arrow-glow)"
        />
        <path
          d={spec.head}
          stroke={COLORS.accentMint}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={eased > 0.65 ? (eased - 0.65) / 0.35 : 0}
          filter="url(#arrow-glow)"
        />
      </svg>
      {label ? (
        <span
          style={{
            marginTop: -12,
            fontFamily: TYPOGRAPHY.fontFamily,
            fontSize: 26,
            fontWeight: 600,
            color: COLORS.textPrimary,
            textShadow: "0 2px 12px rgba(0, 0, 0, 0.85)",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
};
