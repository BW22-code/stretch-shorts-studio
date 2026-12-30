import React from "react";
import type { MuscleId } from "../../schema/episode";
import { getTheme } from "../../theme/tokens";
import type { SilhouetteProps } from "./SilhouetteFront";

export const SIDE_MUSCLE_ANCHORS: Partial<Record<MuscleId, { x: number; y: number }>> = {
  neck: { x: 112, y: 68 },
  shoulders: { x: 114, y: 100 },
  chest: { x: 126, y: 122 },
  thoracic: { x: 92, y: 128 },
  lumbar: { x: 96, y: 176 },
  glutes: { x: 88, y: 214 },
  hip_flexors: { x: 126, y: 204 },
  quads: { x: 126, y: 262 },
  hamstrings: { x: 94, y: 268 },
  calves: { x: 92, y: 344 },
  ankles_arch: { x: 114, y: 394 },
};

export const SilhouetteSide: React.FC<SilhouetteProps> = ({
  activeMuscles,
  pulseOpacity,
  accentColor,
  theme = "warm-wellness",
  viewBox = "0 0 220 420",
  width = 240,
  height = 260,
  zoomRegion = "full",
  stretchPhase = 0.5,
  children,
}) => {
  const palette = getTheme(theme);
  const isActive = (m: MuscleId) => activeMuscles.includes(m);
  const breatheScale = 1 + stretchPhase * 0.05;
  const muscleStyle = (m: MuscleId) => {
    const active = isActive(m);
    return {
      fill: active ? accentColor : "rgba(255,255,255,0.02)",
      fillOpacity: active ? pulseOpacity : 0.25,
      stroke: active ? accentColor : palette.silhouetteGuide,
      strokeWidth: active ? 1.5 : 0.65,
      filter: active ? "url(#muscle-glow-side)" : undefined,
    };
  };

  const [vbX, vbY, vbW, vbH] = viewBox.split(" ").map(Number);

  return (
    <svg
      viewBox={viewBox}
      width={width}
      height={height}
      data-zoom-region={zoomRegion}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="측면 인체 근육 실루엣"
      style={{ overflow: "visible" }}
    >
      <defs>
        <filter id="muscle-glow-side" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="soft-crop-side" cx="50%" cy="50%" r="54%">
          <stop offset="62%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="soft-crop-mask-side">
          <rect x={vbX - 20} y={vbY - 20} width={vbW + 40} height={vbH + 40} fill="url(#soft-crop-side)" />
        </mask>
      </defs>

      <g mask={zoomRegion !== "full" ? "url(#soft-crop-mask-side)" : undefined}>
        {/* Head (facing right) */}
        <path
          d="M108 14 C122 14 132 23 132 36 C132 46 127 54 118 57 C112 58 103 56 97 49 C92 41 93 26 100 18 C103 15 105 14 108 14 Z"
          fill={palette.silhouetteFill}
          stroke={palette.silhouetteStroke}
          strokeWidth="1.6"
        />

        {/* Sculpted Side Profile Body Contour (facing right) */}
        <path
          d="M102 55
             C99 65 96 74 90 84
             C82 98 80 120 84 142
             C88 158 92 172 88 188
             C81 200 76 214 80 230
             C83 254 87 282 93 308
             C88 326 86 352 92 380
             C93 388 92 396 93 402
             C102 406 132 406 144 402
             C148 399 144 393 134 390
             C124 388 118 384 114 378
             C114 356 116 332 117 310
             C124 282 132 252 133 222
             C134 206 131 190 128 176
             C131 158 135 138 134 118
             C133 102 126 88 120 76
             C118 68 117 62 117 56 Z"
          fill={palette.silhouetteFill}
          stroke={palette.silhouetteStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Subtle S-curve spinal alignment guide */}
        <path
          d="M105 64 C96 86 91 118 96 148 C101 172 100 190 95 206"
          stroke={palette.silhouetteGuide}
          strokeWidth="1.2"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />

        {/* Neck */}
        <g data-muscle="neck" data-active={String(isActive("neck"))}>
          <path d="M102 58 L116 58 L118 80 L96 80 Z" {...muscleStyle("neck")} />
        </g>

        {/* Shoulder */}
        <g
          data-muscle="shoulders"
          data-active={String(isActive("shoulders"))}
          style={
            isActive("shoulders")
              ? { transformOrigin: "108px 100px", transform: `scale(${breatheScale.toFixed(4)})` }
              : undefined
          }
        >
          <path
            d="M100 84 C112 82 122 88 122 102 C121 114 112 120 102 116 C94 111 94 94 100 84 Z"
            {...muscleStyle("shoulders")}
          />
        </g>

        {/* Chest */}
        <g
          data-muscle="chest"
          data-active={String(isActive("chest"))}
          style={
            isActive("chest")
              ? {
                  transformOrigin: "118px 122px",
                  transform: `translateX(${(stretchPhase * 2.5).toFixed(2)}px) scale(${breatheScale.toFixed(4)})`,
                }
              : undefined
          }
        >
          <path
            d="M120 104 C128 106 134 116 133 130 C130 138 122 140 116 134 C115 122 116 112 120 104 Z"
            {...muscleStyle("chest")}
          />
          {isActive("chest") ? (
            <path
              d="M119 116 Q125 117 130 119 M118 126 Q124 127 129 128"
              stroke="rgba(255,255,255,0.52)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          ) : null}
        </g>

        {/* Thoracic / Upper Back */}
        <g
          data-muscle="thoracic"
          data-active={String(isActive("thoracic"))}
          style={
            isActive("thoracic")
              ? {
                  transformOrigin: "96px 126px",
                  transform: `translateX(${(-stretchPhase * 2.2).toFixed(2)}px) scale(${breatheScale.toFixed(4)})`,
                }
              : undefined
          }
        >
          <path
            d="M89 96 C98 98 103 108 102 126 C102 140 98 152 91 154 C85 144 83 118 89 96 Z"
            {...muscleStyle("thoracic")}
          />
          {isActive("thoracic") ? (
            <path
              d="M88 114 Q94 118 99 120 M88 130 Q94 134 99 136"
              stroke="rgba(255,255,255,0.52)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          ) : null}
        </g>

        {/* Lumbar */}
        <g data-muscle="lumbar" data-active={String(isActive("lumbar"))}>
          <path
            d="M90 156 C98 158 103 166 102 180 C101 190 95 194 89 192 C88 182 88 168 90 156 Z"
            {...muscleStyle("lumbar")}
          />
        </g>

        {/* Glutes */}
        <g data-muscle="glutes" data-active={String(isActive("glutes"))}>
          <path
            d="M84 196 C94 194 104 202 104 216 C103 228 94 234 84 228 C78 220 79 206 84 196 Z"
            {...muscleStyle("glutes")}
          />
        </g>

        {/* Hip Flexors */}
        <g data-muscle="hip_flexors" data-active={String(isActive("hip_flexors"))}>
          <path
            d="M114 188 C124 190 131 200 131 214 C126 220 116 218 112 208 C110 198 111 192 114 188 Z"
            {...muscleStyle("hip_flexors")}
          />
        </g>

        {/* Quads */}
        <g data-muscle="quads" data-active={String(isActive("quads"))}>
          <path
            d="M114 224 C124 224 131 234 130 256 C128 278 122 296 114 298 C109 286 109 252 114 224 Z"
            {...muscleStyle("quads")}
          />
        </g>

        {/* Hamstrings */}
        <g data-muscle="hamstrings" data-active={String(isActive("hamstrings"))}>
          <path
            d="M86 236 C96 234 105 242 105 262 C105 282 101 298 94 300 C88 288 85 258 86 236 Z"
            {...muscleStyle("hamstrings")}
          />
        </g>

        {/* Calves */}
        <g data-muscle="calves" data-active={String(isActive("calves"))}>
          <path
            d="M92 312 C100 314 105 326 104 344 C103 360 99 374 93 376 C88 364 87 334 92 312 Z"
            {...muscleStyle("calves")}
          />
        </g>

        {/* Ankles & Foot Arch */}
        <g data-muscle="ankles_arch" data-active={String(isActive("ankles_arch"))}>
          <path
            d="M94 380 L112 380 C118 388 134 392 142 398 C136 404 104 405 94 401 Z"
            {...muscleStyle("ankles_arch")}
          />
        </g>
      </g>

      {children}
    </svg>
  );
};
