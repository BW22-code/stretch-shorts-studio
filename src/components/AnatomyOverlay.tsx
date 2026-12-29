import React from "react";
import type { MuscleId } from "../schema/episode";
import { COLORS, SAFE_ZONE, TYPOGRAPHY } from "../theme/tokens";
import { FRONT_MUSCLE_ANCHORS, SilhouetteFront } from "./anatomy/SilhouetteFront";
import { BACK_MUSCLE_ANCHORS, SilhouetteBack } from "./anatomy/SilhouetteBack";
import { SIDE_MUSCLE_ANCHORS, SilhouetteSide } from "./anatomy/SilhouetteSide";

export type AnatomyView = "front" | "back" | "side";

export const MUSCLE_VIEW_COVERAGE: Record<MuscleId, AnatomyView[]> = {
  neck: ["front", "back", "side"],
  trapezius: ["front", "back"],
  shoulders: ["front", "back", "side"],
  chest: ["front", "side"],
  thoracic: ["back", "side"],
  lumbar: ["back", "side"],
  glutes: ["back", "side"],
  hip_flexors: ["front", "side"],
  quads: ["front", "side"],
  hamstrings: ["back", "side"],
  calves: ["front", "back", "side"],
  ankles_arch: ["front", "back", "side"],
};

export interface AnatomyOverlayProps {
  view: AnatomyView;
  muscles: MuscleId[];
  label: string;
  position?: "top-left" | "mid-left";
  accent?: "coral" | "mint";
  frame: number;
  fps: number;
  durationInFrames: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export const AnatomyOverlay: React.FC<AnatomyOverlayProps> = ({
  view,
  muscles,
  label,
  position = "top-left",
  accent = "coral",
  frame,
  fps,
  durationInFrames,
}) => {
  const fadeInFrames = Math.max(1, Math.round(fps * 0.35));
  const fadeOutFrames = Math.max(1, Math.round(fps * 0.3));
  const enter = clamp(frame / fadeInFrames, 0, 1);
  const exit = clamp((durationInFrames - frame) / fadeOutFrames, 0, 1);
  const opacity = Math.min(enter, exit);
  const translateX = (1 - enter) * -18;

  // Smooth breathing glow pulse (~0.75 Hz)
  const pulseOpacity = 0.56 + 0.34 * (0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 1.5));
  const accentColor = accent === "mint" ? COLORS.accentMint : COLORS.accentCoral;
  const accentGlow = accent === "mint" ? COLORS.accentMintGlow : COLORS.accentCoralGlow;

  const anchorMap =
    view === "front"
      ? FRONT_MUSCLE_ANCHORS
      : view === "back"
        ? BACK_MUSCLE_ANCHORS
        : SIDE_MUSCLE_ANCHORS;
  const primaryAnchor = anchorMap[muscles[0]] ?? { x: 120, y: 150 };
  const anchorY = Math.round((primaryAnchor.y / 420) * 382);
  const anchorX = Math.round((primaryAnchor.x / 220) * 200);

  const top = position === "mid-left" ? 420 : SAFE_ZONE.anatomyTop;

  const SilhouetteComponent =
    view === "front"
      ? SilhouetteFront
      : view === "back"
        ? SilhouetteBack
        : SilhouetteSide;

  return (
    <div
      data-testid="anatomy-overlay"
      style={{
        position: "absolute",
        left: SAFE_ZONE.anatomyLeft,
        top,
        width: 310,
        height: 410,
        opacity,
        transform: `translate3d(${translateX}px, 0, 0)`,
        pointerEvents: "none",
      }}
    >
      {/* Fully feathered radial halo (zero rectangular edge or card border) */}
      <div
        style={{
          position: "absolute",
          left: -40,
          top: -30,
          width: 300,
          height: 440,
          background:
            "radial-gradient(ellipse at 44% 48%, rgba(10, 15, 28, 0.46) 0%, rgba(10, 15, 28, 0.16) 44%, rgba(10, 15, 28, 0) 72%)",
        }}
      />

      {/* Translucent Anatomical SVG */}
      <div style={{ position: "relative", width: 200, height: 382 }}>
        <SilhouetteComponent
          activeMuscles={muscles}
          pulseOpacity={pulseOpacity}
          accentColor={accentColor}
        />

        {/* Hairline callout connector & floating label (no box) */}
        <svg
          width="310"
          height="382"
          viewBox="0 0 310 382"
          style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
        >
          <circle cx={anchorX} cy={anchorY} r="4.5" fill={accentColor} />
          <circle cx={anchorX} cy={anchorY} r="9" fill={accentGlow} opacity={pulseOpacity} />
          <polyline
            points={`${anchorX + 6},${anchorY} ${Math.max(anchorX + 26, 178)},${anchorY - 12} 214,${anchorY - 12}`}
            fill="none"
            stroke="rgba(248, 250, 252, 0.72)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div
          style={{
            position: "absolute",
            left: 220,
            top: anchorY - 34,
            width: 170,
            fontFamily: TYPOGRAPHY.fontFamily,
            textShadow: "0 2px 12px rgba(0, 0, 0, 0.75)",
          }}
        >
          <div
            style={{
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: accentColor,
              marginBottom: 2,
            }}
          >
            TARGET
          </div>
          <div
            style={{
              fontSize: TYPOGRAPHY.labelSize,
              fontWeight: 700,
              color: COLORS.textPrimary,
              lineHeight: 1.2,
              wordBreak: "keep-all",
            }}
          >
            {label}
          </div>
        </div>
      </div>
    </div>
  );
};
