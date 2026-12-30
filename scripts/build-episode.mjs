import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { EpisodeSchema } from "../src/schema/episode.ts";
import { VIDEO_FPS } from "../src/theme/tokens.ts";
import { inspectVideo } from "./inspect-video.mjs";
import { validateAndSyncEpisode } from "./sync-episode.mjs";
import { generateMuseKit } from "./generate-muse-kit.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function resolveSourceFile(src, episodeDir) {
  const candidates = [
    path.resolve(ROOT_DIR, src),
    path.resolve(ROOT_DIR, "public", src),
    path.resolve(episodeDir, src),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error(
    `Referenced media file not found: "${src}". Checked: ${candidates.join(", ")}`
  );
}

function stageAsset(absSource, stagingDir, targetName) {
  fs.mkdirSync(stagingDir, { recursive: true });
  const dest = path.join(stagingDir, targetName);
  fs.copyFileSync(absSource, dest);
  return path.relative(path.join(ROOT_DIR, "public"), dest).split(path.sep).join("/");
}

function pickQaFrames(episode, timings, totalFrames) {
  const picks = [];
  const addPick = (name, ms) => {
    const frame = Math.max(0, Math.min(totalFrames - 1, Math.round((ms / 1000) * VIDEO_FPS)));
    picks.push({ name, frame });
  };

  const findTiming = (predicate) => {
    for (let i = 0; i < episode.segments.length; i++) {
      if (predicate(episode.segments[i])) {
        return timings.segments[i];
      }
    }
    return null;
  };

  // 1. Intro hook
  const hookT = findTiming((s) => Boolean(s.introHook)) ?? timings.segments[0];
  addPick("01-intro.png", hookT.startMs + Math.min(700, (hookT.speechEndMs - hookT.startMs) * 0.45));

  // 2. Anatomy overlay
  const anatT = findTiming((s) => Boolean(s.anatomy));
  if (anatT) {
    addPick("02-anatomy.png", anatT.startMs + (anatT.speechEndMs - anatT.startMs) * 0.5);
  }

  // 3. Arrow + BreathTimer (capture ~50% through the breath/hold window)
  const timerT = findTiming((s) => Boolean(s.breathTimer));
  if (timerT) {
    const timerSeg = episode.segments.find((s) => s.id === timerT.id);
    const segDur = timerT.endMs - timerT.startMs;
    const timerDur = timerSeg?.breathTimer?.durationMs ?? segDur * 0.5;
    const timerStartOffset = timerDur >= segDur * 0.75 ? 0 : Math.max(0, segDur - timerDur);
    addPick("03-breath-timer.png", timerT.startMs + timerStartOffset + timerDur * 0.5);
  }

  // 4. Posture O/X cue
  const cueT = findTiming((s) => Boolean(s.postureCue));
  if (cueT) {
    addPick("04-posture-cue.png", cueT.startMs + (cueT.speechEndMs - cueT.startMs) * 0.5);
  }

  // 5. Outro
  const lastT = timings.segments[timings.segments.length - 1];
  addPick("05-outro.png", lastT.startMs + (lastT.speechEndMs - lastT.startMs) * 0.5);

  return picks;
}

export async function buildEpisode(slug, options = {}) {
  const { mockAudio = false, forceTts = false, qaOnly = false } = options;
  const episodeDir = path.resolve(ROOT_DIR, "episodes", slug);
  const episodeJsonPath = path.join(episodeDir, "episode.json");
  if (!fs.existsSync(episodeJsonPath)) {
    throw new Error(`Episode not found: ${episodeJsonPath}`);
  }

  const episode = EpisodeSchema.parse(JSON.parse(fs.readFileSync(episodeJsonPath, "utf8")));
  const timings = validateAndSyncEpisode(episodeDir, { mockAudio, force: forceTts });

  const stagingDir = path.join(ROOT_DIR, "public", "_staging", slug);
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });

  try {
    // Stage video clips and measure exact durations
    const clipDurationsSec = [];
    const stagedClips = episode.video.clips.map((clip, idx) => {
      const absClip = resolveSourceFile(clip.src, episodeDir);
      const meta = inspectVideo(absClip);
      clipDurationsSec.push(meta.durationSec || 10);
      const ext = path.extname(absClip) || ".mp4";
      const stagedRel = stageAsset(absClip, stagingDir, `clip-${idx}${ext}`);
      return { ...clip, src: stagedRel };
    });

    // Stage voiceover audio with sanitized flat filename inside stagingDir
    const audioFileName =
      episode.audio.mode === "file" ? episode.audio.file ?? "voice.mp3" : "voice.mp3";
    const absVoice = path.resolve(episodeDir, audioFileName);
    const voiceExt = path.extname(absVoice) || ".mp3";
    const voiceRel = stageAsset(absVoice, stagingDir, `voice${voiceExt}`);

    // Stage optional BGM
    let bgmRel;
    if (episode.audio.bgm?.src) {
      const absBgm = resolveSourceFile(episode.audio.bgm.src, episodeDir);
      bgmRel = stageAsset(absBgm, stagingDir, `bgm${path.extname(absBgm) || ".mp3"}`);
    }

    // Stage optional 3D anatomy media files (PNG cutouts or Meta Muse MP4 animations) per segment
    const stagedSegments = episode.segments.map((seg, idx) => {
      if (!seg.anatomy?.mediaSrc) return seg;
      const src = seg.anatomy.mediaSrc;
      if (src.startsWith("http://") || src.startsWith("https://")) return seg;
      const absMedia = resolveSourceFile(src, episodeDir);
      const ext = path.extname(absMedia) || ".png";
      const stagedRel = stageAsset(absMedia, stagingDir, `anatomy-${idx}${ext}`);
      const isVideo =
        seg.anatomy.mediaKind === "video" ||
        (seg.anatomy.mediaKind === "auto" && [".mp4", ".mov", ".webm"].includes(ext.toLowerCase()));
      let mediaDurationSec = seg.anatomy.mediaDurationSec;
      if (isVideo && !mediaDurationSec) {
        try {
          const mediaMeta = inspectVideo(absMedia);
          if (mediaMeta.durationSec > 0) {
            mediaDurationSec = mediaMeta.durationSec;
          }
        } catch {
          // Non-fatal: fall back to playing without explicit loop duration
        }
      }
      return {
        ...seg,
        anatomy: {
          ...seg.anatomy,
          mediaSrc: stagedRel,
          ...(mediaDurationSec ? { mediaDurationSec } : {}),
        },
      };
    });

    const inputProps = {
      episode: {
        ...episode,
        video: { ...episode.video, clips: stagedClips },
        segments: stagedSegments,
      },
      timings,
      clipDurationsSec,
      voiceSrc: voiceRel,
      ...(bgmRel ? { bgmSrc: bgmRel } : {}),
    };

    console.log(`Bundling Remotion composition for "${slug}"...`);
    const serveUrl = await bundle({
      entryPoint: path.join(ROOT_DIR, "src", "index.ts"),
      publicDir: path.join(ROOT_DIR, "public"),
    });

    const composition = await selectComposition({
      serveUrl,
      id: "StretchShort",
      inputProps,
    });

    const qaDir = path.join(ROOT_DIR, "output", `${slug}-qa`);
    fs.mkdirSync(qaDir, { recursive: true });
    const qaPicks = pickQaFrames(episode, timings, composition.durationInFrames);

    console.log(`Rendering ${qaPicks.length} QA keyframe stills to ${qaDir}...`);
    for (const pick of qaPicks) {
      await renderStill({
        composition,
        serveUrl,
        output: path.join(qaDir, pick.name),
        frame: pick.frame,
        inputProps,
      });
    }

    const outMp4 = path.join(ROOT_DIR, "output", `${slug}.mp4`);
    if (!qaOnly) {
      console.log(
        `Rendering final Short (${composition.width}x${composition.height}, ${composition.durationInFrames} frames @ ${composition.fps}fps)...`
      );
      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        pixelFormat: "yuv420p",
        audioCodec: "aac",
        outputLocation: outMp4,
        inputProps,
        onProgress: ({ progress }) => {
          const pct = Math.round(progress * 100);
          if (pct % 25 === 0) {
            process.stdout.write(`\rRender progress: ${pct}%`);
          }
        },
      });
      process.stdout.write("\n");
      console.log(`Done! Output saved to: ${outMp4}`);
    }

    // Always generate copy-paste Meta Muse 3D anatomy prompts + reference keyframes
    let museKit = null;
    if (episode.segments.some((s) => Boolean(s.anatomy))) {
      museKit = generateMuseKit(slug);
      console.log(`Meta Muse 3D prompt kit saved to: ${museKit.promptFile}`);
    }

    return {
      outMp4,
      qaDir,
      qaFiles: qaPicks.map((p) => path.join(qaDir, p.name)),
      musePromptFile: museKit?.promptFile ?? null,
    };
  } finally {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const args = process.argv.slice(2);
  const slug = args.find((a) => !a.startsWith("--"));
  if (!slug) {
    console.error("Usage: tsx scripts/build-episode.mjs <slug> [--mock-audio] [--force-tts] [--qa-only]");
    process.exit(1);
  }
  const mockAudio = args.includes("--mock-audio");
  const forceTts = args.includes("--force-tts");
  const qaOnly = args.includes("--qa-only");

  buildEpisode(slug, { mockAudio, forceTts, qaOnly }).catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
