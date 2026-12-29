import React from "react";
import { COLORS, SAFE_ZONE, TYPOGRAPHY } from "../theme/tokens";

export interface PostureCueProps {
  type: "do" | "dont";
  text: string;
  localMs: number;
}

export const PostureCue: React.FC<PostureCueProps> = ({ type, text, localMs }) => {
  const enter = Math.max(0, Math.min(1, localMs / 220));
  const eased = 1 - Math.pow(1 - enter, 3);
  const isDo = type === "do";
  const accent = isDo ? COLORS.accentMint : COLORS.accentCoral;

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
        gap: 14,
        padding: "12px 24px 12px 16px",
        borderRadius: 999,
        backgroundColor: COLORS.glassBg,
        backdropFilter: "blur(14px)",
        border: `1px solid ${isDo ? "rgba(52, 211, 153, 0.36)" : "rgba(251, 113, 133, 0.42)"}`,
        opacity: eased,
        transform: `translate3d(0, ${(1 - eased) * 14}px, 0)`,
        fontFamily: TYPOGRAPHY.fontFamily,
        boxShadow: "0 10px 26px rgba(0, 0, 0, 0.3)",
        pointerEvents: "none",
      }}
    >
      <span
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          backgroundColor: isDo ? "rgba(52, 211, 153, 0.2)" : "rgba(251, 113, 133, 0.22)",
          color: accent,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 22,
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
          color: COLORS.textPrimary,
          letterSpacing: "-0.015em",
        }}
      >
        {text}
      </span>
    </div>
  );
};
