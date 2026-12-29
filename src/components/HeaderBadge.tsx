import React from "react";
import { COLORS, SAFE_ZONE, TYPOGRAPHY, VIDEO_WIDTH } from "../theme/tokens";

export interface HeaderBadgeProps {
  title: string;
  repBadge: string;
  progress: number;
}

export const HeaderBadge: React.FC<HeaderBadgeProps> = ({ title, repBadge, progress }) => {
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Ultra-thin editorial progress bar inside top safe zone */}
      <div
        style={{
          position: "absolute",
          left: SAFE_ZONE.headerLeft,
          top: SAFE_ZONE.progressBarTop,
          width: VIDEO_WIDTH - SAFE_ZONE.headerLeft * 2,
          height: 3,
          borderRadius: 999,
          backgroundColor: "rgba(255, 255, 255, 0.16)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${clamped * 100}%`,
            height: "100%",
            borderRadius: 999,
            background: `linear-gradient(90deg, ${COLORS.accentMint}, ${COLORS.accentSky})`,
          }}
        />
      </div>

      {/* Minimal frosted-glass routine badge */}
      <div
        style={{
          position: "absolute",
          left: SAFE_ZONE.headerLeft,
          top: SAFE_ZONE.headerTop,
          maxWidth: SAFE_ZONE.right - SAFE_ZONE.headerLeft,
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "11px 22px",
          borderRadius: 999,
          backgroundColor: COLORS.glassBg,
          backdropFilter: "blur(14px)",
          border: `1px solid ${COLORS.glassBorder}`,
          fontFamily: TYPOGRAPHY.fontFamily,
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.24)",
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: COLORS.accentMint,
            boxShadow: `0 0 12px ${COLORS.accentMintGlow}`,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: TYPOGRAPHY.badgeSize,
            fontWeight: 600,
            color: COLORS.textPrimary,
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </span>
        <span
          style={{
            width: 1,
            height: 20,
            backgroundColor: "rgba(255, 255, 255, 0.22)",
          }}
        />
        <span
          style={{
            fontSize: TYPOGRAPHY.badgeSize - 2,
            fontWeight: 500,
            color: COLORS.accentMint,
            letterSpacing: "-0.01em",
          }}
        >
          {repBadge}
        </span>
      </div>
    </div>
  );
};
