import React from "react";
import type { MuscleId } from "../../schema/episode";
import { getTheme, type ThemeName } from "../../theme/tokens";

export interface SilhouetteProps {
  activeMuscles: MuscleId[];
  pulseOpacity: number;
  accentColor: string;
  theme?: ThemeName;
  viewBox?: string;
  width?: number;
  height?: number;
  zoomRegion?: "upper" | "core" | "lower" | "full";
  stretchPhase?: number; // 0..1 rhythmic stretch cycle
  children?: React.ReactNode;
}

export const FRONT_MUSCLE_ANCHORS: Partial<Record<MuscleId, { x: number; y: number }>> = {
  neck: { x: 110, y: 66 },
  trapezius: { x: 136, y: 82 },
  shoulders: { x: 158, y: 100 },
  chest: { x: 132, y: 118 },
  hip_flexors: { x: 132, y: 204 },
  quads: { x: 132, y: 262 },
  calves: { x: 134, y: 344 },
  ankles_arch: { x: 134, y: 392 },
};

export const SilhouetteFront: React.FC<SilhouetteProps> = ({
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
  const breatheScale = 1 + stretchPhase * 0.045;
  const muscleStyle = (m: MuscleId) => {
    const active = isActive(m);
    return {
      fill: active ? accentColor : "rgba(255,255,255,0.02)",
      fillOpacity: active ? pulseOpacity : 0.25,
      stroke: active ? accentColor : palette.silhouetteGuide,
      strokeWidth: active ? 1.5 : 0.65,
      filter: active ? "url(#muscle-glow-front)" : undefined,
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
      aria-label="전면 인체 근육 실루엣"
      style={{ overflow: "visible" }}
    >
      <defs>
        <filter id="muscle-glow-front" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="soft-crop-front" cx="50%" cy="50%" r="54%">
          <stop offset="62%" stopColor="white" stopOpacity="1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="soft-crop-mask-front">
          <rect x={vbX - 20} y={vbY - 20} width={vbW + 40} height={vbH + 40} fill="url(#soft-crop-front)" />
        </mask>
      </defs>

      <g mask={zoomRegion !== "full" ? "url(#soft-crop-mask-front)" : undefined}>
        {/* Head */}
        <ellipse
          cx="110"
          cy="34"
          rx="18"
          ry="22"
          fill={palette.silhouetteFill}
          stroke={palette.silhouetteStroke}
          strokeWidth="1.6"
        />

        {/* Sculpted Front Body Contour */}
        <path
          d="M99 54
             C98 63 96 69 91 74
             C77 80 62 85 55 96
             C49 106 46 132 43 158
             C40 180 37 196 36 210
             C35 218 41 221 46 214
             C51 200 55 178 60 156
             C63 142 66 130 70 124
             C72 142 74 162 77 178
             C74 192 71 206 72 222
             C73 250 78 282 82 308
             C80 332 82 362 86 386
             C86 394 79 402 82 406
             C87 409 98 407 100 398
             C102 372 104 338 105 306
             C106 276 107 244 110 226
             C113 244 114 276 115 306
             C116 338 118 372 120 398
             C122 407 133 409 138 406
             C141 402 134 394 134 386
             C138 362 140 332 138 308
             C142 282 147 250 148 222
             C149 206 146 192 143 178
             C146 162 148 142 150 124
             C154 130 157 142 160 156
             C165 178 169 200 174 214
             C179 221 185 218 184 210
             C183 196 180 180 177 158
             C174 132 171 106 165 96
             C158 85 143 80 129 74
             C124 69 122 63 121 54 Z"
          fill={palette.silhouetteFill}
          stroke={palette.silhouetteStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Delicate anatomical ribcage, clavicle & midline guides */}
        <path
          d="M80 86 Q110 93 140 86 M110 92 L110 198 M88 142 Q110 134 132 142 M90 156 Q110 148 130 156"
          stroke={palette.silhouetteGuide}
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Neck */}
        <g data-muscle="neck" data-active={String(isActive("neck"))}>
          <path
            d="M101 58 C100 66 98 73 96 79 L107 82 L107 58 Z M119 58 C120 66 122 73 124 79 L113 82 L113 58 Z"
            {...muscleStyle("neck")}
          />
        </g>

        {/* Upper Trapezius */}
        <g data-muscle="trapezius" data-active={String(isActive("trapezius"))}>
          <path
            d="M95 74 C86 78 76 82 69 87 C77 89 88 86 99 82 Z M125 74 C134 78 144 82 151 87 C143 89 132 86 121 82 Z"
            {...muscleStyle("trapezius")}
          />
        </g>

        {/* Shoulders */}
        <g
          data-muscle="shoulders"
          data-active={String(isActive("shoulders"))}
          style={
            isActive("shoulders")
              ? { transformOrigin: "110px 102px", transform: `scale(${breatheScale.toFixed(4)})` }
              : undefined
          }
        >
          <path
            d="M68 88 C58 92 53 102 52 116 C56 122 63 120 68 112 C71 103 72 95 68 88 Z M152 88 C162 92 167 102 168 116 C164 122 157 120 152 112 C149 103 148 95 152 88 Z"
            {...muscleStyle("shoulders")}
          />
        </g>

        {/* Chest (Pectoralis Major + subtle muscle fiber striations) */}
        <g
          data-muscle="chest"
          data-active={String(isActive("chest"))}
          style={
            isActive("chest")
              ? { transformOrigin: "110px 116px", transform: `scale(${breatheScale.toFixed(4)})` }
              : undefined
          }
        >
          <path
            d="M73 102 C82 97 96 98 107 102 L107 132 C94 136 80 133 74 124 C71 116 71 108 73 102 Z M147 102 C138 97 124 98 113 102 L113 132 C126 136 140 133 146 124 C149 116 149 108 147 102 Z"
            {...muscleStyle("chest")}
          />
          {isActive("chest") ? (
            <path
              d="M78 112 Q92 108 105 111 M78 122 Q92 119 105 123 M142 112 Q128 108 115 111 M142 122 Q128 119 115 123"
              stroke="rgba(255,255,255,0.48)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          ) : null}
        </g>

        {/* Hip Flexors */}
        <g data-muscle="hip_flexors" data-active={String(isActive("hip_flexors"))}>
          <path
            d="M76 186 C86 190 98 198 104 214 C96 220 84 217 75 208 C73 199 74 191 76 186 Z M144 186 C134 190 122 198 116 214 C124 220 136 217 145 208 C147 199 146 191 144 186 Z"
            {...muscleStyle("hip_flexors")}
          />
        </g>

        {/* Quads */}
        <g data-muscle="quads" data-active={String(isActive("quads"))}>
          <path
            d="M78 224 C86 222 98 224 104 232 C105 256 104 282 100 298 C92 302 85 298 83 288 C78 266 76 242 78 224 Z M142 224 C134 222 122 224 116 232 C115 256 116 282 120 298 C128 302 135 298 137 288 C142 266 144 242 142 224 Z"
            {...muscleStyle("quads")}
          />
        </g>

        {/* Calves */}
        <g data-muscle="calves" data-active={String(isActive("calves"))}>
          <path
            d="M84 316 C90 314 97 316 101 322 C102 342 100 364 96 376 C91 378 87 374 86 366 C83 348 82 330 84 316 Z M136 316 C130 314 123 316 119 322 C118 342 120 364 124 376 C129 378 133 374 134 366 C137 348 138 330 136 316 Z"
            {...muscleStyle("calves")}
          />
        </g>

        {/* Ankles & Foot Arch */}
        <g data-muscle="ankles_arch" data-active={String(isActive("ankles_arch"))}>
          <path
            d="M86 382 L99 382 C100 392 98 403 86 404 C81 403 83 392 86 382 Z M134 382 L121 382 C120 392 122 403 134 404 C139 403 137 392 134 382 Z"
            {...muscleStyle("ankles_arch")}
          />
        </g>
      </g>

      {children}
    </svg>
  );
};
