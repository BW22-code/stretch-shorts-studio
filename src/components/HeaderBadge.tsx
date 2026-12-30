import React from "react";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, VIDEO_WIDTH, type ThemeName } from "../theme/tokens";

export interface HeaderBadgeProps {
  title: string;
  repBadge: string;
  progress: number;
  theme?: ThemeName;
  hidePill?: boolean;
}

export const HeaderBadge: React.FC<HeaderBadgeProps> = ({
  title,
  repBadge,
  progress,
  theme = "warm-wellness",
  hidePill = false,
}) => {
  const palette = getTheme(theme);
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Delicate organic progress bar inside top safe zone */}
      <div
        style={{
          position: "absolute",
          left: SAFE_ZONE.headerLeft,
          top: SAFE_ZONE.progressBarTop,
          width: VIDEO_WIDTH - SAFE_ZONE.headerLeft * 2,
          height: 3.5,
          borderRadius: 999,
          backgroundColor: palette.progressTrack,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${clamped * 100}%`,
            height: "100%",
            borderRadius: 999,
            background: `linear-gradient(90deg, ${palette.accentPrimary}, ${palette.accentWarm})`,
          }}
        />
      </div>

      {/* Soft frosted wellness routine pill (hidden while top-inset 3D Muse strip owns top area) */}
      {!hidePill ? (
        <div
          style={{
            position: "absolute",
            left: SAFE_ZONE.headerLeft,
            top: SAFE_ZONE.headerTop,
            maxWidth: SAFE_ZONE.right - SAFE_ZONE.headerLeft,
            display: "inline-flex",
            alignItems: "center",
            gap: 13,
            padding: "11px 22px",
            borderRadius: 999,
            backgroundColor: palette.glassBg,
            backdropFilter: "blur(16px)",
            border: `1px solid ${palette.glassBorder}`,
            fontFamily: TYPOGRAPHY.fontFamily,
            boxShadow: palette.glassShadow,
          }}
        >
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              backgroundColor: palette.accentPrimary,
              boxShadow: `0 0 10px ${palette.accentPrimaryGlow}`,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: TYPOGRAPHY.badgeSize,
              fontWeight: 600,
              color: palette.glassText,
              letterSpacing: "-0.015em",
            }}
          >
            {title}
          </span>
          <span
            style={{
              width: 1,
              height: 18,
              backgroundColor: palette.glassBorder,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: TYPOGRAPHY.badgeSize - 2,
              fontWeight: 600,
              color: palette.accentPrimary,
              letterSpacing: "-0.01em",
              flexShrink: 0,
            }}
          >
            {repBadge}
          </span>
        </div>
      ) : null}
    </div>
  );
};
