import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EpisodeSchema } from "../src/schema/episode.ts";
import { inspectVideo } from "./inspect-video.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

const MUSCLE_ANATOMY_EN = {
  neck: "cervical spine vertebrae and sternocleidomastoid / upper neck muscles",
  trapezius: "upper and middle trapezius shoulder-neck muscle fibers",
  shoulders: "deltoid and rotator cuff shoulder joint muscles",
  chest: "pectoralis major and pectoralis minor chest muscle fibers",
  thoracic: "thoracic spine vertebrae, ribcage, and upper-back paraspinal muscles",
  lumbar: "lumbar spine vertebrae, intervertebral discs, and lower-back erector spinae",
  glutes: "gluteus maximus, gluteus medius, and deep piriformis hip muscles",
  hip_flexors: "iliopsoas and anterior hip flexor muscle fibers",
  quads: "quadriceps femoris front thigh muscles",
  hamstrings: "hamstring posterior thigh muscle fibers",
  calves: "gastrocnemius and soleus calf muscles",
  ankles_arch: "achilles tendon, ankle joint ligaments, and plantar foot arch muscles",
};

const VIEW_CAMERA_EN = {
  front: "clean three-quarter front anatomical close-up camera view",
  back: "clean three-quarter rear spinal anatomical close-up camera view",
  side: "clean lateral side-profile anatomical close-up camera view",
};

const MOTION_CHOREOGRAPHY_EN = {
  open: "smooth slow rhythmic chest-and-joint opening motion where the ribcage expands and highlighted muscle fibers gently lengthen outward, glowing warm coral-terracotta at peak stretch before returning smoothly",
  elongate:
    "smooth slow rhythmic lengthening motion where the highlighted muscle fibers stretch smoothly along their natural grain with a warm coral-terracotta glow at peak extension before relaxing smoothly",
  pump: "smooth rhythmic pumping and decompression motion where the highlighted muscles gently contract and release in a calm circulation pulse with warm coral-terracotta fiber illumination",
  rotate:
    "smooth slow controlled rotational mobility motion where the spine and joint articulate fluidly while the highlighted muscle fibers twist, lengthen, and glow warm coral-terracotta",
};

function resolveMotion(muscles, requested = "auto") {
  if (requested && requested !== "auto") return requested;
  if (muscles.includes("ankles_arch") || muscles.includes("calves")) return "pump";
  if (muscles.includes("chest") || muscles.includes("thoracic") || muscles.includes("shoulders")) {
    return "open";
  }
  if (muscles.includes("glutes")) return "rotate";
  return "elongate";
}

function resolveRegionFraming(muscles, requested = "auto") {
  const upper = new Set(["neck", "trapezius", "shoulders", "chest", "thoracic"]);
  const core = new Set(["lumbar", "glutes", "hip_flexors"]);
  const lower = new Set(["quads", "hamstrings", "calves", "ankles_arch"]);
  let region = requested;
  if (!region || region === "auto") {
    const hasU = muscles.some((m) => upper.has(m));
    const hasC = muscles.some((m) => core.has(m));
    const hasL = muscles.some((m) => lower.has(m));
    if (hasU && !hasC && !hasL) region = "upper";
    else if (hasC && !hasU && !hasL) region = "core";
    else if (hasL && !hasU && !hasC) region = "lower";
    else if (hasU && hasC && !hasL) region = "upper";
    else if (hasC && hasL && !hasU) region = "core";
    else region = "full";
  }
  switch (region) {
    case "upper":
      return "tight horizontal upper-torso, shoulder, neck, and ribcage close-up framing";
    case "core":
      return "tight horizontal lower-spine, pelvis, and hip-joint close-up framing";
    case "lower":
      return "tight horizontal leg, calf, and ankle close-up framing";
    default:
      return "clean horizontal anatomical medium shot";
  }
}

export function buildMusePromptForSegment(episode, segment, options = {}) {
  const anatomy = segment.anatomy;
  if (!anatomy) {
    throw new Error(`Segment "${segment.id}" has no anatomy directive.`);
  }

  const musclesDesc = anatomy.muscles
    .map((m) => MUSCLE_ANATOMY_EN[m] || m)
    .join(" and ");
  const cameraDesc = VIEW_CAMERA_EN[anatomy.view] || VIEW_CAMERA_EN.side;
  const motionKey = resolveMotion(anatomy.muscles, anatomy.motion);
  const motionDesc = MOTION_CHOREOGRAPHY_EN[motionKey];
  const framingDesc = resolveRegionFraming(anatomy.muscles, anatomy.zoom);

  const backdropDesc =
    (episode.theme ?? "warm-wellness") === "dark-editorial"
      ? "clean deep matte slate studio background (#0F172A) with soft editorial rim lighting"
      : "clean bright warm ivory studio background (#F5F0E8) with soft natural daylight and high-end minimalist wellness medical aesthetic";

  const poseLine = anatomy.musePromptHint
    ? `Exact stretching posture matching the attached reference image: ${anatomy.musePromptHint}.`
    : `Match the exact stretching posture and body angle of the person in the attached reference image (${episode.title} — ${anatomy.label}).`;

  const durationSec = Math.max(4, Math.min(6, Math.round(options.recommendedDurationSec ?? 5)));

  const prompt = [
    `3D photorealistic medical anatomy animation in 16:9 horizontal framing (${durationSec} seconds, seamless slow loop).`,
    poseLine,
    `Camera & framing: ${cameraDesc}, ${framingDesc}, centered cleanly with generous margin on top and bottom for a split-screen Reel overlay.`,
    `Visual style: translucent frosted-glass 3D human body with subtle ivory skeleton; ONLY the ${musclesDesc} are rendered as detailed, photorealistic striated 3D muscle fibers glowing warm coral-terracotta when stretched.`,
    `Motion: ${motionDesc}. Calm slow breathing tempo, anatomically accurate joint and spine movement, continuous smooth loop.`,
    `Lighting & background: ${backdropDesc}.`,
    `Strict rules: No text, no labels, no arrows, no numbers, no watermark, no split-screen border, no room furniture, no human speech or narration.`,
  ].join(" ");

  return {
    prompt,
    aspectRatio: "16:9",
    durationSec,
    motion: motionKey,
    targetRelPath: `anatomy/${episode.slug}-${segment.id}.mp4`,
    targetPublicPath: `public/anatomy/${episode.slug}-${segment.id}.mp4`,
  };
}

function tryResolveClip(src, episodeDir) {
  const candidates = [
    path.resolve(src),
    path.resolve(ROOT_DIR, src),
    path.resolve(ROOT_DIR, "public", src),
    path.resolve(episodeDir, src),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function extractReferenceFrame(videoPath, timestampSec, destPath) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-ss",
      String(Math.max(0, Number(timestampSec.toFixed(2)))),
      "-i",
      videoPath,
      "-frames:v",
      "1",
      "-vf",
      "scale=720:-2",
      "-q:v",
      "2",
      destPath,
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  return destPath;
}

/**
 * Generates copy-paste ready Meta Muse (Muse Video 2) 3D anatomy prompts + reference
 * keyframe JPGs for every anatomy segment in an episode.
 */
export function generateMuseKit(slug, options = {}) {
  const episodeDir = options.episodeDir ?? path.resolve(ROOT_DIR, "episodes", slug);
  const outputDir = options.outputDir ?? path.resolve(ROOT_DIR, "output");
  const episodeJsonPath = path.join(episodeDir, "episode.json");
  if (!fs.existsSync(episodeJsonPath)) {
    throw new Error(`Episode not found: ${episodeJsonPath}`);
  }

  const episode = EpisodeSchema.parse(JSON.parse(fs.readFileSync(episodeJsonPath, "utf8")));
  const timingsPath = path.join(episodeDir, "timings.json");
  const timings = fs.existsSync(timingsPath)
    ? JSON.parse(fs.readFileSync(timingsPath, "utf8"))
    : null;

  const anatomySegments = episode.segments
    .map((seg, idx) => ({ seg, idx }))
    .filter(({ seg }) => Boolean(seg.anatomy));

  fs.mkdirSync(outputDir, { recursive: true });
  const refsDir = path.join(outputDir, `${slug}-muse-refs`);
  const promptFile = path.join(outputDir, `${slug}-muse-prompts.md`);

  // Probe clips once so we can extract exact posture reference frames
  const clipMetaCache = new Map();
  const getClipInfo = (clipIndex) => {
    const safeIdx = Math.max(0, Math.min(episode.video.clips.length - 1, clipIndex ?? 0));
    if (clipMetaCache.has(safeIdx)) return clipMetaCache.get(safeIdx);
    const clip = episode.video.clips[safeIdx];
    const absPath = tryResolveClip(clip.src, episodeDir);
    if (!absPath) {
      clipMetaCache.set(safeIdx, null);
      return null;
    }
    try {
      const meta = inspectVideo(absPath);
      const info = { absPath, clip, meta };
      clipMetaCache.set(safeIdx, info);
      return info;
    } catch {
      clipMetaCache.set(safeIdx, null);
      return null;
    }
  };

  const items = anatomySegments.map(({ seg, idx }, order) => {
    const segTiming = timings?.segments?.[idx];
    const segDurSec = segTiming
      ? (segTiming.endMs - segTiming.startMs) / 1000
      : 5;

    const spec = buildMusePromptForSegment(episode, seg, {
      recommendedDurationSec: segDurSec,
    });

    let refImagePath = null;
    const clipInfo = getClipInfo(seg.clipIndex ?? 0);
    if (clipInfo) {
      const trimStart = clipInfo.clip.trimStartSec ?? 0;
      const trimEnd = clipInfo.clip.trimEndSec ?? clipInfo.meta.durationSec;
      const usable = Math.max(0.2, trimEnd - trimStart);
      const ratio = (order + 1) / (anatomySegments.length + 1);
      const sampleTime = trimStart + usable * ratio;
      const refName = `${String(order + 1).padStart(2, "0")}-${seg.id}-ref.jpg`;
      refImagePath = extractReferenceFrame(
        clipInfo.absPath,
        sampleTime,
        path.join(refsDir, refName)
      );
    }

    return {
      stepNumber: order + 1,
      segmentId: seg.id,
      label: seg.anatomy.label,
      muscles: seg.anatomy.muscles,
      view: seg.anatomy.view,
      stepBadge: seg.anatomy.stepBadge ?? String(order + 1).padStart(2, "0"),
      refImagePath,
      ...spec,
    };
  });

  const lines = [
    `# 3D 해부학 영상 프롬프트 키트 (Google Flow · Meta Muse 공용) — ${episode.title}`,
    "",
    `> **인스타그램 릴스 / 유튜브 쇼츠(9:16) 상단 3D 스플릿 전용** · **Google Flow** (Gemini AI Pro 크레딧 / 일일 무료 크레딧) 또는 **Meta Muse** 에 그대로 복사·붙여넣기해서 쓰세요.`,
    "",
    "## 사용 방법 (3단계 · 1분 컷)",
    "1. **Google Flow** (`https://flow.google.com`, 모델: `Veo 3.1 Lite` 또는 `Omni 1.2 Flash`) 또는 **Meta Muse** (`Muse Video 2`)를 엽니다.",
    "2. 각 항목의 **참조 사진(원본 동작 캡처)** 을 첨부(Flow의 경우 Ingredients/프레임 참조)하고, 비율 **`16:9` (가로)** · 길이 **`4~6초`** 로 설정한 뒤 아래 **복붙용 프롬프트**를 그대로 붙여넣어 생성합니다.",
    "3. 완성된 MP4를 다운로드해서 Antigravity 채팅창에 올리고 아래 한 줄만 말하세요:",
    "",
    "```text",
    `방금 올린 3D 해부학 영상들을 ${slug} 에피소드 상단 스플릿(top-inset)으로 합쳐서 최종 릴스 영상 렌더링해줘.`,
    "```",
    "",
    "---",
    "",
  ];

  if (items.length === 0) {
    lines.push("*(이 에피소드에는 `anatomy` 구간이 설정되어 있지 않습니다.)*");
  } else {
    for (const item of items) {
      lines.push(`## ${item.stepBadge}. ${item.label} (\`${item.segmentId}\`)`);
      lines.push("");
      lines.push(`- **추천 설정:** 비율 \`${item.aspectRatio}\` · 길이 \`${item.durationSec}초\` · 강조 근육: \`${item.muscles.join(", ")}\``);
      if (item.refImagePath) {
        const relRef = path.relative(ROOT_DIR, item.refImagePath).split(path.sep).join("/");
        lines.push(`- **Google Flow / Muse에 첨부할 참조 사진:** \`${relRef}\``);
      }
      lines.push(`- **다운로드 후 저장 경로:** \`${item.targetPublicPath}\` *(또는 채팅창에 바로 업로드)*`);
      lines.push("");
      lines.push("### 바로 복사해서 붙여넣기 (Google Flow · Meta Muse 공용 프롬프트)");
      lines.push("```text");
      lines.push(item.prompt);
      lines.push("```");
      lines.push("");
    }
  }

  fs.writeFileSync(promptFile, lines.join("\n"), "utf8");
  return { promptFile, refsDir, items };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const slug = process.argv[2];
  if (!slug) {
    console.error("Usage: tsx scripts/generate-muse-kit.mjs <slug>");
    process.exit(1);
  }
  const kit = generateMuseKit(slug);
  console.log(`Muse 3D prompt kit generated: ${kit.promptFile} (${kit.items.length} prompt(s))`);
}
