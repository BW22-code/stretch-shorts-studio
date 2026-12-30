import React from "react";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, type ThemeName } from "../theme/tokens";

export interface PostureCueProps {
  type: "do" | "dont";
  text: string;
  localMs: number;
  theme?: ThemeName;
}

export const PostureCue: React.FC<PostureCueProps> = ({
  type,
  text,
  localMs,
  theme = "warm-wellness",
}) => {
  const palette = getTheme(theme);
  const enter = Math.max(0, Math.min(1, localMs / 240));
  const eased = 1 - Math.pow(1 - enter, 3);
  const isDo = type === "do";
  const accent = isDo ? palette.accentPrimary : palette.accentWarm;
  const badgeBg = isDo
    ? theme === "warm-wellness"
      ? "rgba(63, 150, 116, 0.16)"
      : "rgba(52, 211, 153, 0.2)"
    : theme === "warm-wellness"
      ? "rgba(226, 106, 84, 0.16)"
      : "rgba(251, 113, 133, 0.22)";

  return (
    <div
      data-testid="posture-cue"
      style={{
        position: "absolute",
        left: SAFE_ZONE.left,
        top: SAFE_ZONE.postureCueTop,
        maxWidth: SAFE_ZONE.subtitleMaxWidth,
        display: "inline-flex",
        alignItems: "center",
        gap: 13,
        padding: "11px 24px 11px 15px",
        borderRadius: 999,
        backgroundColor: palette.glassBg,
        backdropFilter: "blur(16px)",
        border: `1px solid ${palette.glassBorder}`,
        opacity: eased,
        transform: `translate3d(0, ${(1 - eased) * 12}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        boxShadow: palette.glassShadow,
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          backgroundColor: badgeBg,
          color: accent,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 21,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        {isDo ? "✓" : "✕"}
      </span>
      <span
        style={{
          fontSize: TYPOGRAPHY.cueSize,
          fontWeight: 600,
          color: palette.glassText,
          letterSpacing: "-0.015em",
          wordBreak: "keep-all",
        }}
      >
        {text}
      </span>
    </div>
  );
};
