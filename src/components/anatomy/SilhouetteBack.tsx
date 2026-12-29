import React from "react";
import type { MuscleId } from "../../schema/episode";
import { COLORS } from "../../theme/tokens";
import type { SilhouetteProps } from "./SilhouetteFront";

export const BACK_MUSCLE_ANCHORS: Partial<Record<MuscleId, { x: number; y: number }>> = {
  neck: { x: 110, y: 66 },
  trapezius: { x: 132, y: 92 },
  shoulders: { x: 158, y: 100 },
  thoracic: { x: 126, y: 132 },
  lumbar: { x: 124, y: 176 },
  glutes: { x: 132, y: 214 },
  hamstrings: { x: 132, y: 268 },
  calves: { x: 134, y: 344 },
  ankles_arch: { x: 134, y: 392 },
};

export const SilhouetteBack: React.FC<SilhouetteProps> = ({
  activeMuscles,
  pulseOpacity,
  accentColor,
}) => {
  const isActive = (m: MuscleId) => activeMuscles.includes(m);
  const muscleStyle = (m: MuscleId) => {
    const active = isActive(m);
    return {
      fill: active ? accentColor : "rgba(255,255,255,0.03)",
      fillOpacity: active ? pulseOpacity : 0.4,
      stroke: active ? accentColor : "rgba(255,255,255,0.12)",
      strokeWidth: active ? 1.4 : 0.7,
      filter: active ? "url(#muscle-glow-back)" : undefined,
    };
  };

  return (
    <svg
      viewBox="0 0 220 420"
      width="200"
      height="382"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="후면 인체 근육 실루엣"
    >
      <defs>
        <filter id="muscle-glow-back" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Head */}
      <ellipse
        cx="110"
        cy="34"
        rx="18"
        ry="22"
        fill={COLORS.silhouetteFill}
        stroke={COLORS.silhouetteStroke}
        strokeWidth="1.6"
      />

      {/* Sculpted Back Body Contour */}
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
           C86 394 82 402 85 406
           C90 409 98 407 100 398
           C102 372 104 338 105 306
           C106 276 107 244 110 226
           C113 244 114 276 115 306
           C116 338 118 372 120 398
           C122 407 130 409 135 406
           C138 402 134 394 134 386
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
        fill={COLORS.silhouetteFill}
        stroke={COLORS.silhouetteStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Subtle spine centerline */}
      <path
        d="M110 66 L110 206"
        stroke={COLORS.silhouetteGuide}
        strokeWidth="1.1"
        strokeDasharray="3 5"
        strokeLinecap="round"
      />

      {/* Posterior Neck */}
      <g data-muscle="neck" data-active={String(isActive("neck"))}>
        <path
          d="M101 57 L119 57 C120 66 122 73 124 78 L96 78 C98 73 100 66 101 57 Z"
          {...muscleStyle("neck")}
        />
      </g>

      {/* Trapezius (Diamond) */}
      <g data-muscle="trapezius" data-active={String(isActive("trapezius"))}>
        <path
          d="M98 76 L72 88 L90 108 L110 120 L130 108 L148 88 L122 76 Z"
          {...muscleStyle("trapezius")}
        />
      </g>

      {/* Rear Deltoids / Shoulders */}
      <g data-muscle="shoulders" data-active={String(isActive("shoulders"))}>
        <path
          d="M68 88 C58 93 52 103 52 117 C57 123 64 120 69 112 C72 103 72 94 68 88 Z M152 88 C162 93 168 103 168 117 C163 123 156 120 151 112 C148 103 148 94 152 88 Z"
          {...muscleStyle("shoulders")}
        />
      </g>

      {/* Thoracic Spine / Mid-Back (Rhomboids + Upper Lats) */}
      <g data-muscle="thoracic" data-active={String(isActive("thoracic"))}>
        <path
          d="M74 108 C84 110 98 118 107 124 L107 160 C92 158 80 150 74 136 C71 126 72 116 74 108 Z M146 108 C136 110 122 118 113 124 L113 160 C128 158 140 150 146 136 C149 126 148 116 146 108 Z"
          {...muscleStyle("thoracic")}
        />
      </g>

      {/* Lumbar (Lower Back / Erector Spinae) */}
      <g data-muscle="lumbar" data-active={String(isActive("lumbar"))}>
        <path
          d="M84 162 C94 164 102 164 107 164 L107 194 C96 196 86 194 80 186 C79 177 81 168 84 162 Z M136 162 C126 164 118 164 113 164 L113 194 C124 196 134 194 140 186 C141 177 139 168 136 162 Z"
          {...muscleStyle("lumbar")}
        />
      </g>

      {/* Glutes */}
      <g data-muscle="glutes" data-active={String(isActive("glutes"))}>
        <path
          d="M76 196 C86 194 100 196 108 202 L108 228 C96 234 80 232 74 220 C72 211 73 202 76 196 Z M144 196 C134 194 120 196 112 202 L112 228 C124 234 140 232 146 220 C148 211 147 202 144 196 Z"
          {...muscleStyle("glutes")}
        />
      </g>

      {/* Hamstrings */}
      <g data-muscle="hamstrings" data-active={String(isActive("hamstrings"))}>
        <path
          d="M78 236 C88 236 99 236 105 242 C105 264 103 288 98 302 C90 304 84 298 82 288 C78 268 77 250 78 236 Z M142 236 C132 236 121 236 115 242 C115 264 117 288 122 302 C130 304 136 298 138 288 C142 268 143 250 142 236 Z"
          {...muscleStyle("hamstrings")}
        />
      </g>

      {/* Calves (Gastrocnemius & Soleus) */}
      <g data-muscle="calves" data-active={String(isActive("calves"))}>
        <path
          d="M83 314 C90 310 98 312 102 320 C103 338 100 356 96 374 C90 376 86 370 84 358 C81 342 81 324 83 314 Z M137 314 C130 310 122 312 118 320 C117 338 120 356 124 374 C130 376 134 370 136 358 C139 342 139 324 137 314 Z"
          {...muscleStyle("calves")}
        />
      </g>

      {/* Achilles / Ankles */}
      <g data-muscle="ankles_arch" data-active={String(isActive("ankles_arch"))}>
        <path
          d="M87 378 L98 378 C99 390 98 403 88 404 C83 403 85 390 87 378 Z M133 378 L122 378 C121 390 122 403 132 404 C137 403 135 390 133 378 Z"
          {...muscleStyle("ankles_arch")}
        />
      </g>
    </svg>
  );
};
