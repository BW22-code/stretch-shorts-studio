import { z } from "zod";

export const MUSCLE_IDS = [
  "neck",
  "trapezius",
  "shoulders",
  "chest",
  "thoracic",
  "lumbar",
  "glutes",
  "hip_flexors",
  "quads",
  "hamstrings",
  "calves",
  "ankles_arch",
] as const;

export const MuscleIdSchema = z.enum(MUSCLE_IDS);
export type MuscleId = z.infer<typeof MuscleIdSchema>;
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

export const AnatomyZoomSchema = z.enum(["auto", "upper", "core", "lower", "full"]);
export type AnatomyZoom = z.infer<typeof AnatomyZoomSchema>;

export const AnatomyMotionSchema = z.enum(["auto", "open", "elongate", "pump", "rotate"]);
export type AnatomyMotion = z.infer<typeof AnatomyMotionSchema>;

export const ThemeNameSchema = z.enum(["warm-wellness", "dark-editorial"]);

export const AnatomyDirectiveSchema = z
  .object({
    view: z.enum(["front", "back", "side"]),
    muscles: z.array(MuscleIdSchema).min(1),
    label: z.string().min(1),
    position: z.enum(["top-left", "mid-left"]).default("top-left"),
    accent: z.enum(["coral", "mint"]).default("coral"),
    zoom: AnatomyZoomSchema.default("auto"),
    motion: AnatomyMotionSchema.default("auto"),
    mediaSrc: z.string().min(1).optional(),
    mediaKind: z.enum(["auto", "image", "video"]).default("auto"),
    mediaDurationSec: z.number().positive().optional(),
    layout: z.enum(["floating", "top-inset"]).default("floating"),
    stepBadge: z.string().min(1).optional(),
    musePromptHint: z.string().min(1).optional(),
  })
  .superRefine((anatomy, ctx) => {
    for (let i = 0; i < anatomy.muscles.length; i++) {
      const m = anatomy.muscles[i];
      const allowedViews = MUSCLE_VIEW_COVERAGE[m];
      if (!allowedViews.includes(anatomy.view)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Muscle "${m}" is not visible on view "${anatomy.view}". Supported views: ${allowedViews.join(", ")}`,
          path: ["muscles", i],
        });
      }
    }
  });

export const BreathTimerDirectiveSchema = z.object({
  mode: z.enum(["inhale", "exhale", "hold"]),
  label: z.string().min(1),
  durationMs: z.number().int().positive(),
});

export const PostureCueDirectiveSchema = z.object({
  type: z.enum(["do", "dont"]),
  text: z.string().min(1),
});

export const DirectionArrowDirectiveSchema = z.object({
  direction: z.enum(["up", "down", "arc-left", "arc-right", "back-and-forth"]),
  label: z.string().optional(),
  x: z.number().min(0).max(1080),
  y: z.number().min(0).max(1920),
});

export const IntroHookDirectiveSchema = z.object({
  headline: z.string().min(1),
  subline: z.string().optional(),
});

export const SegmentSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  beats: z.array(z.string().min(1)).optional(),
  pauseAfterMs: z.number().int().min(0).default(300),
  introHook: IntroHookDirectiveSchema.optional(),
  anatomy: AnatomyDirectiveSchema.optional(),
  breathTimer: BreathTimerDirectiveSchema.optional(),
  postureCue: PostureCueDirectiveSchema.optional(),
  arrow: DirectionArrowDirectiveSchema.optional(),
  clipIndex: z.number().int().min(0).optional(),
  playbackRate: z.number().positive().optional(),
});

export const VideoClipSchema = z
  .object({
    src: z.string().min(1),
    trimStartSec: z.number().min(0).optional(),
    trimEndSec: z.number().positive().optional(),
    playbackRate: z.number().positive().default(1),
    loop: z.boolean().default(true),
    muted: z.boolean().default(true),
    cropPosition: z.string().default("center center"),
  })
  .superRefine((clip, ctx) => {
    if (
      clip.trimStartSec !== undefined &&
      clip.trimEndSec !== undefined &&
      clip.trimEndSec <= clip.trimStartSec
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `trimEndSec (${clip.trimEndSec}) must be greater than trimStartSec (${clip.trimStartSec})`,
        path: ["trimEndSec"],
      });
    }
  });

export const VideoTransitionSchema = z.object({
  type: z.enum(["crossfade", "blur-dissolve", "zoom-fade", "none"]).default("crossfade"),
  durationFrames: z.number().int().min(0).max(30).default(12),
  kenBurns: z.boolean().default(true),
});

export const AudioConfigSchema = z.object({
  mode: z.enum(["tts", "file"]).default("tts"),
  voice: z.string().default("ko-KR-SunHiNeural"),
  rate: z.string().default("+0%"),
  pitch: z.string().default("+0Hz"),
  file: z.string().optional(),
  bgm: z
    .object({
      src: z.string().min(1),
      volumeDb: z.number().min(-40).max(0).default(-20),
    })
    .optional(),
});

export const EpisodeSchema = z
  .object({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9-]+$/, "slug must be lowercase alphanumeric with hyphens"),
    title: z.string().min(1),
    repBadge: z.string().min(1),
    theme: ThemeNameSchema.default("warm-wellness"),
    audio: AudioConfigSchema.default({ mode: "tts" }),
    video: z.object({
      clips: z.array(VideoClipSchema).min(1),
      transition: VideoTransitionSchema.default({}),
    }),
    segments: z.array(SegmentSchema).min(1),
  })
  .superRefine((ep, ctx) => {
    const seen = new Set<string>();
    for (let i = 0; i < ep.segments.length; i++) {
      const id = ep.segments[i].id;
      if (seen.has(id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate segment id "${id}"`,
          path: ["segments", i, "id"],
        });
      }
      seen.add(id);
    }
  });

export const SubtitleBeatSchema = z.object({
  text: z.string().min(1),
  startMs: z.number().int().min(0),
  endMs: z.number().int().positive(),
});

export const SegmentTimingSchema = z.object({
  id: z.string().min(1),
  startMs: z.number().int().min(0),
  speechEndMs: z.number().int().positive(),
  endMs: z.number().int().positive(),
  beats: z.array(SubtitleBeatSchema).min(1),
});

export const TimingsSchema = z.object({
  totalDurationMs: z.number().int().positive(),
  segments: z.array(SegmentTimingSchema).min(1),
});

export type EpisodeConfig = z.infer<typeof EpisodeSchema>;
export type SegmentConfig = z.infer<typeof SegmentSchema>;
export type VideoClipConfig = z.infer<typeof VideoClipSchema>;
export type VideoTransitionConfig = z.infer<typeof VideoTransitionSchema>;
export type SubtitleBeat = z.infer<typeof SubtitleBeatSchema>;
export type SegmentTiming = z.infer<typeof SegmentTimingSchema>;
export type EpisodeTimings = z.infer<typeof TimingsSchema>;
