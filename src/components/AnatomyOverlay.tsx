import React from "react";
import {
  MUSCLE_VIEW_COVERAGE,
  type AnatomyMotion,
  type AnatomyView,
  type AnatomyZoom,
  type MuscleId,
} from "../schema/episode";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, type ThemeName } from "../theme/tokens";
import { FRONT_MUSCLE_ANCHORS, SilhouetteFront } from "./anatomy/SilhouetteFront";
import { BACK_MUSCLE_ANCHORS, SilhouetteBack } from "./anatomy/SilhouetteBack";
import { SIDE_MUSCLE_ANCHORS, SilhouetteSide } from "./anatomy/SilhouetteSide";

export { MUSCLE_VIEW_COVERAGE, type AnatomyView };

export type ResolvedZoomRegion = "upper" | "core" | "lower" | "full";
export type ResolvedMotionType = "open" | "elongate" | "pump" | "rotate";

const UPPER_MUSCLES = new Set<MuscleId>(["neck", "trapezius", "shoulders", "chest", "thoracic"]);
const CORE_MUSCLES = new Set<MuscleId>(["lumbar", "glutes", "hip_flexors"]);
const LOWER_MUSCLES = new Set<MuscleId>(["quads", "hamstrings", "calves", "ankles_arch"]);

export const ZOOM_VIEWBOXES: Record<
  ResolvedZoomRegion,
  { x: number; y: number; w: number; h: number; displayW: number; displayH: number }
> = {
  upper: { x: 24, y: 8, w: 172, h: 180, displayW: 252, displayH: 264 },
  core: { x: 26, y: 132, w: 168, h: 158, displayW: 252, displayH: 238 },
  lower: { x: 28, y: 212, w: 164, h: 202, displayW: 236, displayH: 290 },
  full: { x: 0, y: 0, w: 220, h: 420, displayW: 196, displayH: 374 },
};

const MOTION_BADGE_LABELS: Record<ResolvedMotionType, string> = {
  open: "열기 · 확장",
  elongate: "길게 이완",
  pump: "순환 펌핑",
  rotate: "부드러운 회전",
};

export function resolveAnatomyZoom(
  muscles: MuscleId[],
  requested: AnatomyZoom = "auto"
): ResolvedZoomRegion {
  if (requested !== "auto") return requested;
  const hasUpper = muscles.some((m) => UPPER_MUSCLES.has(m));
  const hasCore = muscles.some((m) => CORE_MUSCLES.has(m));
  const hasLower = muscles.some((m) => LOWER_MUSCLES.has(m));

  if (hasUpper && !hasCore && !hasLower) return "upper";
  if (hasCore && !hasUpper && !hasLower) return "core";
  if (hasLower && !hasUpper && !hasCore) return "lower";
  // Adjacent upper+core or core+lower still prefer tightest primary group
  if (hasUpper && hasCore && !hasLower) return "upper";
  if (hasCore && hasLower && !hasUpper) return "core";
  return "full";
}

export function resolveAnatomyMotion(
  muscles: MuscleId[],
  requested: AnatomyMotion = "auto"
): ResolvedMotionType {
  if (requested !== "auto") return requested;
  if (muscles.includes("ankles_arch") || muscles.includes("calves")) return "pump";
  if (muscles.includes("chest") || muscles.includes("thoracic") || muscles.includes("shoulders")) {
    return "open";
  }
  if (muscles.includes("glutes")) return "rotate";
  return "elongate";
}

export interface AnatomyOverlayProps {
  view: AnatomyView;
  muscles: MuscleId[];
  label: string;
  position?: "top-left" | "mid-left";
  accent?: "coral" | "mint";
  zoom?: AnatomyZoom;
  motion?: AnatomyMotion;
  theme?: ThemeName;
  frame: number;
  fps: number;
  durationInFrames: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

const KineticMotionVectors: React.FC<{
  motion: ResolvedMotionType;
  cx: number;
  cy: number;
  phase: number;
  accentColor: string;
}> = ({ motion, cx, cy, phase, accentColor }) => {
  const spread = 6 + phase * 10;
  const waveOpacity = 0.42 + phase * 0.55;

  if (motion === "open") {
    // Outward bilateral chest/thoracic expansion arcs + gentle spread arrows
    return (
      <g data-testid="kinetic-muscle-motion" data-motion="open" opacity={waveOpacity}>
        <path
          d={`M ${cx - 10 - spread * 0.7} ${cy - 10} Q ${cx - 18 - spread} ${cy} ${cx - 10 - spread * 0.7} ${cy + 10}`}
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${cx + 10 + spread * 0.7} ${cy - 10} Q ${cx + 18 + spread} ${cy} ${cx + 10 + spread * 0.7} ${cy + 10}`}
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${cx - 14 - spread} ${cy} L ${cx - 21 - spread} ${cy} M ${cx - 18 - spread} ${cy - 3.5} L ${cx - 22 - spread} ${cy} L ${cx - 18 - spread} ${cy + 3.5}`}
          stroke={accentColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M ${cx + 14 + spread} ${cy} L ${cx + 21 + spread} ${cy} M ${cx + 18 + spread} ${cy - 3.5} L ${cx + 22 + spread} ${cy} L ${cx + 18 + spread} ${cy + 3.5}`}
          stroke={accentColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (motion === "pump") {
    // Rhythmic upward circulation / muscle-pump wave chevrons
    const rise = phase * 12;
    return (
      <g data-testid="kinetic-muscle-motion" data-motion="pump" opacity={waveOpacity}>
        <path
          d={`M ${cx - 10} ${cy + 8 - rise} L ${cx} ${cy - 1 - rise} L ${cx + 10} ${cy + 8 - rise}`}
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d={`M ${cx - 8} ${cy + 18 - rise * 0.8} L ${cx} ${cy + 10 - rise * 0.8} L ${cx + 8} ${cy + 18 - rise * 0.8}`}
          stroke={accentColor}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75}
          fill="none"
        />
      </g>
    );
  }

  if (motion === "rotate") {
    // Curved rotational arc around spine/pelvis
    return (
      <g data-testid="kinetic-muscle-motion" data-motion="rotate" opacity={waveOpacity}>
        <path
          d={`M ${cx - 16} ${cy + 8} A 18 12 0 0 1 ${cx + 16} ${cy - 6}`}
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${cx + 11} ${cy - 10} L ${cx + 18} ${cy - 6} L ${cx + 12} ${cy + 1}`}
          stroke={accentColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    );
  }

  // Default "elongate": bidirectional vertical stretching chevrons
  return (
    <g data-testid="kinetic-muscle-motion" data-motion="elongate" opacity={waveOpacity}>
      <path
        d={`M ${cx} ${cy - 8} L ${cx} ${cy - 16 - spread * 0.8} M ${cx - 4.5} ${cy - 12 - spread * 0.8} L ${cx} ${cy - 17 - spread * 0.8} L ${cx + 4.5} ${cy - 12 - spread * 0.8}`}
        stroke={accentColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${cx} ${cy + 8} L ${cx} ${cy + 16 + spread * 0.8} M ${cx - 4.5} ${cy + 12 + spread * 0.8} L ${cx} ${cy + 17 + spread * 0.8} L ${cx + 4.5} ${cy + 12 + spread * 0.8}`}
        stroke={accentColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};

export const AnatomyOverlay: React.FC<AnatomyOverlayProps> = ({
  view,
  muscles,
  label,
  position = "top-left",
  accent = "coral",
  zoom = "auto",
  motion = "auto",
  theme = "warm-wellness",
  frame,
  fps,
  durationInFrames,
}) => {
  const palette = getTheme(theme);
  const fadeInFrames = Math.max(1, Math.round(fps * 0.35));
  const fadeOutFrames = Math.max(1, Math.round(fps * 0.3));
  const enter = clamp(frame / fadeInFrames, 0, 1);
  const exit = clamp((durationInFrames - frame) / fadeOutFrames, 0, 1);
  const easedEnter = 1 - Math.pow(1 - enter, 3);
  const opacity = Math.min(easedEnter, exit);
  const translateX = (1 - easedEnter) * -16;

  // Smooth breathing / stretching kinetic wave (0..1)
  const stretchPhase = 0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 1.4 - Math.PI / 2);
  const pulseOpacity = 0.58 + 0.34 * stretchPhase;
  const accentColor = accent === "mint" ? palette.accentPrimary : palette.accentWarm;
  const accentGlow = accent === "mint" ? palette.accentPrimaryGlow : palette.accentWarmGlow;

  const zoomRegion = resolveAnatomyZoom(muscles, zoom);
  const resolvedMotion = resolveAnatomyMotion(muscles, motion);
  const box = ZOOM_VIEWBOXES[zoomRegion];
  const viewBoxStr = `${box.x} ${box.y} ${box.w} ${box.h}`;

  const anchorMap =
    view === "front"
      ? FRONT_MUSCLE_ANCHORS
      : view === "back"
        ? BACK_MUSCLE_ANCHORS
        : SIDE_MUSCLE_ANCHORS;

  // Compute centroid of active muscles so kinetic vectors & callout center on the exact active zone
  const activeAnchors = muscles
    .map((m) => anchorMap[m])
    .filter((a): a is { x: number; y: number } => Boolean(a));
  const primaryAnchor =
    activeAnchors.length > 0
      ? {
          x: activeAnchors.reduce((s, a) => s + a.x, 0) / activeAnchors.length,
          y: activeAnchors.reduce((s, a) => s + a.y, 0) / activeAnchors.length,
        }
      : { x: 110, y: 120 };

  // Project SVG anchor into display pixels for the hairline callout
  const anchorPxX = Math.round(((primaryAnchor.x - box.x) / box.w) * box.displayW);
  const anchorPxY = Math.round(((primaryAnchor.y - box.y) / box.h) * box.displayH);

  const top = position === "mid-left" ? 390 : SAFE_ZONE.anatomyTop;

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
        width: 470,
        height: box.displayH + 24,
        opacity,
        transform: `translate3d(${translateX}px, 0, 0)`,
        pointerEvents: "none",
      }}
    >
      {/* Fully feathered organic halo (zero rectangular edge or box border) */}
      <div
        style={{
          position: "absolute",
          left: -26,
          top: -22,
          width: box.displayW + 76,
          height: box.displayH + 56,
          background: palette.anatomyHalo,
        }}
      />

      {/* Zoomed Translucent Anatomical SVG with Kinetic Muscle Motion */}
      <div style={{ position: "relative", width: box.displayW, height: box.displayH }}>
        <SilhouetteComponent
          activeMuscles={muscles}
          pulseOpacity={pulseOpacity}
          accentColor={accentColor}
          theme={theme}
          viewBox={viewBoxStr}
          width={box.displayW}
          height={box.displayH}
          zoomRegion={zoomRegion}
          stretchPhase={stretchPhase}
        >
          <KineticMotionVectors
            motion={resolvedMotion}
            cx={view === "side" ? primaryAnchor.x : 110}
            cy={primaryAnchor.y}
            phase={stretchPhase}
            accentColor={accentColor}
          />
        </SilhouetteComponent>

        {/* Hairline callout connector & soft floating Korean label (zero box) */}
        <svg
          width={box.displayW + 120}
          height={box.displayH}
          viewBox={`0 0 ${box.displayW + 120} ${box.displayH}`}
          style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
        >
          <circle cx={anchorPxX} cy={anchorPxY} r="4.5" fill={accentColor} />
          <circle cx={anchorPxX} cy={anchorPxY} r={8 + stretchPhase * 4} fill={accentGlow} opacity={0.55} />
          <polyline
            points={`${anchorPxX + 7},${anchorPxY} ${Math.max(anchorPxX + 26, box.displayW - 22)},${anchorPxY - 12} ${box.displayW + 8},${anchorPxY - 12}`}
            fill="none"
            stroke={palette.anatomyCalloutStroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div
          style={{
            position: "absolute",
            left: box.displayW + 16,
            top: Math.max(12, anchorPxY - 46),
            width: 240,
            fontFamily: TYPOGRAPHY.fontFamily,
            textShadow: palette.anatomyLabelShadow,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 19,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              color: accentColor,
              marginBottom: 4,
            }}
          >
            <span>자극 부위</span>
            <span style={{ opacity: 0.45 }}>·</span>
            <span style={{ fontWeight: 500 }}>{MOTION_BADGE_LABELS[resolvedMotion]}</span>
          </div>
          <div
            style={{
              fontSize: TYPOGRAPHY.labelSize,
              fontWeight: 700,
              color: palette.anatomyLabelColor,
              lineHeight: 1.24,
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
