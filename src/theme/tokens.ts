export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;

export type ThemeName = "warm-wellness" | "dark-editorial";

/**
 * YouTube Shorts / Instagram Reels safe-zone boundaries on a 1080x1920 canvas:
 * - Top 0..150px: status bar & top icons
 * - Right 910..1080px: Like / Comment / Share / Remix stack
 * - Bottom 1520..1920px: channel handle, caption, audio ticker
 * - Lower-half text stays strictly within x: 64..890px, y <= 1480px
 */
export const SAFE_ZONE = {
  top: 150,
  bottom: 1520,
  left: 64,
  right: 890,
  rightActionEdge: 910,
  headerLeft: 56,
  headerTop: 165,
  progressBarTop: 148,
  anatomyLeft: 48,
  anatomyTop: 252,
  subtitleTop: 1290,
  subtitleMaxBottom: 1480,
  subtitleMaxWidth: 826, // 64 + 826 = 890 <= SAFE_ZONE.right
  postureCueTop: 1182,
} as const;

export interface ThemePalette {
  name: ThemeName;
  canvasBg: string;
  // Subtitle & overlay text over footage
  textPrimary: string;
  textSecondary: string;
  textShadow: string;
  // Pill / frosted glass surfaces (header badge, breath timer, O/X posture cue)
  glassBg: string;
  glassBorder: string;
  glassText: string;
  glassMuted: string;
  glassShadow: string;
  // Organic accents
  accentPrimary: string;
  accentPrimaryGlow: string;
  accentSubtitle: string;
  accentSubtitleGlow: string;
  accentWarm: string;
  accentWarmGlow: string;
  accentBreathInhale: string;
  accentBreathExhale: string;
  accentBreathHold: string;
  // Anatomy silhouette & soft organic halo
  silhouetteStroke: string;
  silhouetteFill: string;
  silhouetteGuide: string;
  anatomyHalo: string;
  anatomyLabelColor: string;
  anatomyLabelShadow: string;
  anatomyCalloutStroke: string;
  // Readability scrim over footage
  scrimTop: string;
  scrimMid: string;
  scrimBottom: string;
  // Progress bar track
  progressTrack: string;
}

export const THEMES: Record<ThemeName, ThemePalette> = {
  "warm-wellness": {
    name: "warm-wellness",
    canvasBg: "#F4EFE8",
    textPrimary: "#FFFDF9",
    textSecondary: "rgba(255, 251, 245, 0.88)",
    textShadow: "0 3px 16px rgba(32, 24, 18, 0.62), 0 1px 3px rgba(32, 24, 18, 0.55)",
    glassBg: "rgba(255, 251, 246, 0.86)",
    glassBorder: "rgba(182, 166, 148, 0.38)",
    glassText: "#2C2621",
    glassMuted: "#73665A",
    glassShadow: "0 10px 28px rgba(42, 32, 22, 0.14)",
    accentPrimary: "#3F9674",
    accentPrimaryGlow: "rgba(63, 150, 116, 0.36)",
    accentSubtitle: "#FFE0B2",
    accentSubtitleGlow: "rgba(255, 210, 145, 0.45)",
    accentWarm: "#E26A54",
    accentWarmGlow: "rgba(226, 106, 84, 0.46)",
    accentBreathInhale: "#3F9674",
    accentBreathExhale: "#4B93B5",
    accentBreathHold: "#E26A54",
    silhouetteStroke: "rgba(60, 50, 42, 0.58)",
    silhouetteFill: "rgba(255, 252, 247, 0.52)",
    silhouetteGuide: "rgba(92, 78, 66, 0.24)",
    anatomyHalo:
      "radial-gradient(ellipse at 48% 50%, rgba(255, 251, 245, 0.78) 0%, rgba(255, 251, 245, 0.38) 48%, rgba(255, 251, 245, 0) 74%)",
    anatomyLabelColor: "#2C2621",
    anatomyLabelShadow: "0 1px 10px rgba(255, 251, 245, 0.92), 0 0 18px rgba(255, 251, 245, 0.85)",
    anatomyCalloutStroke: "rgba(60, 50, 42, 0.52)",
    scrimTop: "rgba(38, 30, 24, 0.16)",
    scrimMid: "rgba(32, 24, 18, 0.16)",
    scrimBottom: "rgba(28, 21, 16, 0.52)",
    progressTrack: "rgba(255, 251, 245, 0.42)",
  },
  "dark-editorial": {
    name: "dark-editorial",
    canvasBg: "#0F172A",
    textPrimary: "#F8FAFC",
    textSecondary: "rgba(248, 250, 252, 0.78)",
    textShadow: "0 4px 20px rgba(0, 0, 0, 0.78), 0 1px 4px rgba(0, 0, 0, 0.85)",
    glassBg: "rgba(15, 23, 42, 0.56)",
    glassBorder: "rgba(255, 255, 255, 0.16)",
    glassText: "#F8FAFC",
    glassMuted: "rgba(248, 250, 252, 0.68)",
    glassShadow: "0 10px 28px rgba(0, 0, 0, 0.28)",
    accentPrimary: "#34D399",
    accentPrimaryGlow: "rgba(52, 211, 153, 0.48)",
    accentSubtitle: "#34D399",
    accentSubtitleGlow: "rgba(52, 211, 153, 0.48)",
    accentWarm: "#FB7185",
    accentWarmGlow: "rgba(251, 113, 133, 0.55)",
    accentBreathInhale: "#34D399",
    accentBreathExhale: "#38BDF8",
    accentBreathHold: "#FB7185",
    silhouetteStroke: "rgba(255, 255, 255, 0.34)",
    silhouetteFill: "rgba(255, 255, 255, 0.08)",
    silhouetteGuide: "rgba(255, 255, 255, 0.16)",
    anatomyHalo:
      "radial-gradient(ellipse at 48% 50%, rgba(10, 15, 28, 0.52) 0%, rgba(10, 15, 28, 0.20) 46%, rgba(10, 15, 28, 0) 74%)",
    anatomyLabelColor: "#F8FAFC",
    anatomyLabelShadow: "0 2px 12px rgba(0, 0, 0, 0.82)",
    anatomyCalloutStroke: "rgba(248, 250, 252, 0.72)",
    scrimTop: "rgba(10, 14, 23, 0.42)",
    scrimMid: "rgba(10, 14, 23, 0.18)",
    scrimBottom: "rgba(10, 14, 23, 0.62)",
    progressTrack: "rgba(255, 255, 255, 0.18)",
  },
};

export function getTheme(name: ThemeName = "warm-wellness"): ThemePalette {
  return THEMES[name] ?? THEMES["warm-wellness"];
}

// Backwards-compatible legacy COLORS export mapped to default palette
export const COLORS = {
  textPrimary: "#F8FAFC",
  textSecondary: "rgba(248, 250, 252, 0.78)",
  textMuted: "rgba(248, 250, 252, 0.58)",
  accentMint: "#34D399",
  accentMintGlow: "rgba(52, 211, 153, 0.48)",
  accentCoral: "#FB7185",
  accentCoralGlow: "rgba(251, 113, 133, 0.55)",
  accentSky: "#38BDF8",
  accentSkyGlow: "rgba(56, 189, 248, 0.45)",
  glassBg: "rgba(15, 23, 42, 0.52)",
  glassBorder: "rgba(255, 255, 255, 0.14)",
  silhouetteStroke: "rgba(255, 255, 255, 0.30)",
  silhouetteFill: "rgba(255, 255, 255, 0.06)",
  silhouetteGuide: "rgba(255, 255, 255, 0.14)",
  scrimBottom: "rgba(10, 14, 23, 0.62)",
  scrimMid: "rgba(10, 14, 23, 0.18)",
} as const;

export const TYPOGRAPHY = {
  fontFamily: "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif",
  hookSize: 66,
  subtitleSize: 54,
  subtitleLineHeight: 1.36,
  badgeSize: 27,
  labelSize: 30,
  cueSize: 31,
  timerNumberSize: 42,
  timerLabelSize: 24,
} as const;
