export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_FPS = 30;

/**
 * YouTube Shorts safe-zone boundaries on a 1080x1920 canvas:
 * - Top 0..150px: status bar & Shorts top icons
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
  anatomyLeft: 56,
  anatomyTop: 270,
  subtitleTop: 1290,
  subtitleMaxBottom: 1480,
  subtitleMaxWidth: 826, // 64 + 826 = 890 <= SAFE_ZONE.right
  postureCueTop: 1185,
} as const;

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
  hookSize: 70,
  subtitleSize: 54,
  subtitleLineHeight: 1.34,
  badgeSize: 28,
  labelSize: 30,
  cueSize: 32,
  timerNumberSize: 44,
  timerLabelSize: 24,
} as const;
