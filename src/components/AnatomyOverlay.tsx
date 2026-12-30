import React from "react";
import { Img, Loop, OffthreadVideo, staticFile } from "remotion";
import {
  MUSCLE_VIEW_COVERAGE,
  type AnatomyMotion,
  type AnatomyView,
  type AnatomyZoom,
  type MuscleId,
} from "../schema/episode";
import { getTheme, SAFE_ZONE, TYPOGRAPHY, VIDEO_WIDTH, type ThemeName } from "../theme/tokens";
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

function resolveMediaKind(
  mediaSrc: string,
  requested: "auto" | "image" | "video" = "auto"
): "image" | "video" {
  if (requested !== "auto") return requested;
  const lower = mediaSrc.toLowerCase();
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) {
    return "video";
  }
  return "image";
}

export interface AnatomyOverlayProps {
  view: AnatomyView;
  muscles: MuscleId[];
  label: string;
  position?: "top-left" | "mid-left";
  accent?: "coral" | "mint";
  zoom?: AnatomyZoom;
  motion?: AnatomyMotion;
  mediaSrc?: string;
  mediaKind?: "auto" | "image" | "video";
  mediaDurationSec?: number;
  layout?: "floating" | "top-inset";
  stepBadge?: string;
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
  mediaSrc,
  mediaKind = "auto",
  mediaDurationSec,
  layout = "floating",
  stepBadge,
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
  const resolvedMotion = resolveAnatomyMotion(muscles, motion);
  const top = position === "mid-left" ? 390 : SAFE_ZONE.anatomyTop;

  // Mode 1: Photorealistic 3D Anatomy PNG cutout or Meta Muse 3D Animation MP4 clip
  if (mediaSrc) {
    const kind = resolveMediaKind(mediaSrc, mediaKind);
    const resolvedUrl =
      mediaSrc.startsWith("http://") || mediaSrc.startsWith("https://")
        ? mediaSrc
        : staticFile(mediaSrc);

    const loopDurationFrames =
      kind === "video" && mediaDurationSec && mediaDurationSec > 0
        ? Math.max(1, Math.floor(mediaDurationSec * fps))
        : null;

    const renderVideoNode = (videoStyle: React.CSSProperties) => {
      const vid = <OffthreadVideo src={resolvedUrl} muted style={videoStyle} />;
      if (loopDurationFrames && loopDurationFrames < durationInFrames) {
        return <Loop durationInFrames={loopDurationFrames}>{vid}</Loop>;
      }
      return vid;
    };

    // 2.5D rhythmic muscle expansion + subtle warm saturation glow wave
    const breatheScale = 1 + stretchPhase * 0.042;
    const glowBrightness = 1 + stretchPhase * 0.06;
    const glowSaturate = 1 + stretchPhase * 0.22;

    if (layout === "top-inset") {
      // Instagram Reels 3D Muse Split: silky feathered top strip + editorial step/benefit pill
      // Seam pill sits at y=446px (strictly inside Instagram 4:5 profile grid crop y: 285..1635)
      const insetH = 510;
      const pillTop = 446;
      return (
        <div
          data-testid="anatomy-overlay"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: VIDEO_WIDTH,
            height: insetH + 80,
            opacity,
            pointerEvents: "none",
          }}
        >
          <div
            data-testid="anatomy-3d-media"
            data-media-kind={kind}
            data-layout="top-inset"
            style={{
              width: VIDEO_WIDTH,
              height: insetH,
              WebkitMaskImage:
                "linear-gradient(180deg, black 0%, black 70%, transparent 100%)",
              maskImage: "linear-gradient(180deg, black 0%, black 70%, transparent 100%)",
              overflow: "hidden",
            }}
          >
            {kind === "video" ? (
              renderVideoNode({ width: "100%", height: "100%", objectFit: "cover" })
            ) : (
              <Img
                src={resolvedUrl}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${breatheScale.toFixed(4)})`,
                  filter: `brightness(${glowBrightness.toFixed(3)}) saturate(${glowSaturate.toFixed(3)})`,
                }}
              />
            )}
          </div>

          {/* Editorial Reels step & active muscle glass pill below the feathered seam */}
          <div
            data-testid="top-inset-label-pill"
            style={{
              position: "absolute",
              left: SAFE_ZONE.left,
              top: pillTop,
              maxWidth: SAFE_ZONE.right - SAFE_ZONE.left,
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 22px",
              borderRadius: 999,
              backgroundColor: palette.glassBg,
              backdropFilter: "blur(16px)",
              border: `1px solid ${palette.glassBorder}`,
              boxShadow: palette.glassShadow,
              fontFamily: TYPOGRAPHY.fontFamily,
            }}
          >
            {stepBadge ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "3px 11px",
                  borderRadius: 999,
                  backgroundColor: accentColor,
                  color: "#FFFDF9",
                  fontSize: 21,
                  fontWeight: 700,
                  letterSpacing: "-0.01em",
                  flexShrink: 0,
                }}
              >
                {stepBadge}
              </span>
            ) : (
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  backgroundColor: accentColor,
                  boxShadow: `0 0 ${8 + stretchPhase * 6}px ${accentGlow}`,
                  flexShrink: 0,
                }}
              />
            )}
            <span
              style={{
                fontSize: 27,
                fontWeight: 700,
                color: palette.glassText,
                letterSpacing: "-0.015em",
                wordBreak: "keep-all",
              }}
            >
              {label}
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
                fontSize: 21,
                fontWeight: 600,
                color: accentColor,
                flexShrink: 0,
              }}
            >
              자극 부위 · {MOTION_BADGE_LABELS[resolvedMotion]}
            </span>
          </div>
        </div>
      );
    }

    // Default "floating": Zero-box transparent 3D anatomy cutout floating organically in upper-left
    const mediaW = 360;
    const mediaH = 420;
    return (
      <div
        data-testid="anatomy-overlay"
        style={{
          position: "absolute",
          left: SAFE_ZONE.anatomyLeft - 8,
          top: top - 12,
          width: 620,
          height: mediaH,
          opacity,
          transform: `translate3d(${translateX}px, 0, 0)`,
          pointerEvents: "none",
        }}
      >
        {/* Fully feathered warm/dark halo behind 3D sculpture (zero box) */}
        <div
          style={{
            position: "absolute",
            left: -24,
            top: -16,
            width: mediaW + 54,
            height: mediaH + 20,
            background: palette.anatomyHalo,
          }}
        />

        {/* 3D Anatomy Image or Video with 2.5D breathing muscle motion */}
        <div
          data-testid="anatomy-3d-media"
          data-media-kind={kind}
          data-layout="floating"
          style={{
            position: "relative",
            width: mediaW,
            height: mediaH,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            WebkitMaskImage:
              kind === "video"
                ? "radial-gradient(ellipse 46% 46% at 50% 48%, black 60%, transparent 100%)"
                : undefined,
            maskImage:
              kind === "video"
                ? "radial-gradient(ellipse 46% 46% at 50% 48%, black 60%, transparent 100%)"
                : undefined,
          }}
        >
          {kind === "video" ? (
            renderVideoNode({
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "drop-shadow(0 10px 24px rgba(42, 32, 22, 0.18))",
            })
          ) : (
            <Img
              src={resolvedUrl}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                transformOrigin: "50% 45%",
                transform: `scale(${breatheScale.toFixed(4)})`,
                filter: `brightness(${glowBrightness.toFixed(3)}) saturate(${glowSaturate.toFixed(3)}) drop-shadow(0 10px 22px rgba(42, 32, 22, 0.16))`,
              }}
            />
          )}

          {/* Hairline callout dot + floating Korean muscle label */}
          <svg
            width={mediaW + 140}
            height={mediaH}
            viewBox={`0 0 ${mediaW + 140} ${mediaH}`}
            style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
          >
            <circle cx={mediaW * 0.62} cy={mediaH * 0.48} r="5" fill={accentColor} />
            <circle
              cx={mediaW * 0.62}
              cy={mediaH * 0.48}
              r={9 + stretchPhase * 5}
              fill={accentGlow}
              opacity={0.55}
            />
            <polyline
              points={`${mediaW * 0.62 + 8},${mediaH * 0.48} ${mediaW + 4},${mediaH * 0.48 - 14} ${mediaW + 28},${mediaH * 0.48 - 14}`}
              fill="none"
              stroke={palette.anatomyCalloutStroke}
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            style={{
              position: "absolute",
              left: mediaW + 36,
              top: mediaH * 0.48 - 50,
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
  }

  // Mode 2 (Fallback): 2.3x Zoomed Translucent SVG Silhouette with Kinetic Stretch Vectors
  const zoomRegion = resolveAnatomyZoom(muscles, zoom);
  const box = ZOOM_VIEWBOXES[zoomRegion];
  const viewBoxStr = `${box.x} ${box.y} ${box.w} ${box.h}`;

  const anchorMap =
    view === "front"
      ? FRONT_MUSCLE_ANCHORS
      : view === "back"
        ? BACK_MUSCLE_ANCHORS
        : SIDE_MUSCLE_ANCHORS;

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

  const anchorPxX = Math.round(((primaryAnchor.x - box.x) / box.w) * box.displayW);
  const anchorPxY = Math.round(((primaryAnchor.y - box.y) / box.h) * box.displayH);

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
