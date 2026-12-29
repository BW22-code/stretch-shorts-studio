import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EpisodeSchema, TimingsSchema } from "../src/schema/episode.ts";
import { inspectVideo } from "./inspect-video.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VOICE_SCRIPT = path.join(__dirname, "generate-voice.py");

function resolvePythonCommand() {
  const candidates = [];
  if (process.env.PYTHON) {
    candidates.push({ cmd: process.env.PYTHON, prefixArgs: [] });
  }
  if (process.platform === "win32") {
    candidates.push({ cmd: "py", prefixArgs: ["-3"] });
    candidates.push({ cmd: "python", prefixArgs: [] });
    candidates.push({ cmd: "python3", prefixArgs: [] });
  } else {
    candidates.push({ cmd: "python3", prefixArgs: [] });
    candidates.push({ cmd: "python", prefixArgs: [] });
  }

  for (const cand of candidates) {
    try {
      execFileSync(cand.cmd, [...cand.prefixArgs, "--version"], { stdio: "pipe" });
      return cand;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    "Python 3 interpreter not found on PATH (tried python3/python/py). Install Python 3 and run `pip install edge-tts` (or pass PYTHON=/path/to/python3)."
  );
}

/**
 * Validates episode.json, generates or checks voiceover audio + timings.json,
 * and guarantees monotonic non-overlapping segment & beat coverage.
 *
 * @param {string} episodeDir
 * @param {{ mockAudio?: boolean; force?: boolean }} [options]
 */
export function validateAndSyncEpisode(episodeDir, options = {}) {
  const { mockAudio = false, force = false } = options;
  const episodeJsonPath = path.join(episodeDir, "episode.json");
  if (!fs.existsSync(episodeJsonPath)) {
    throw new Error(`episode.json not found in ${episodeDir}`);
  }

  const rawEpisode = JSON.parse(fs.readFileSync(episodeJsonPath, "utf8"));
  const episode = EpisodeSchema.parse(rawEpisode);

  const timingsPath = path.join(episodeDir, "timings.json");
  const audioFileName =
    episode.audio.mode === "file" ? episode.audio.file ?? "voice.mp3" : "voice.mp3";
  const audioPath = path.resolve(episodeDir, audioFileName);

  if (episode.audio.mode === "tts") {
    if (force || !fs.existsSync(audioPath) || !fs.existsSync(timingsPath)) {
      const py = resolvePythonCommand();
      const pyArgs = [...py.prefixArgs, VOICE_SCRIPT, episodeJsonPath];
      if (mockAudio) pyArgs.push("--mock-audio");
      try {
        execFileSync(py.cmd, pyArgs, { stdio: "inherit" });
      } catch (err) {
        throw new Error(
          `Voice synthesis failed via ${py.cmd}. Ensure edge-tts & ffmpeg are installed, or retry with --mock-audio. (${err?.message ?? err})`
        );
      }
    }
  } else {
    if (!fs.existsSync(audioPath)) {
      throw new Error(
        `audio.mode is "file" but voiceover file not found: ${audioPath}. Place your recorded voiceover there.`
      );
    }
    if (!fs.existsSync(timingsPath)) {
      throw new Error(
        `audio.mode is "file" but timings.json not found: ${timingsPath}. Provide segment startMs/endMs in timings.json.`
      );
    }
  }

  const rawTimings = JSON.parse(fs.readFileSync(timingsPath, "utf8"));
  const timings = TimingsSchema.parse(rawTimings);

  // Enforce 1:1 segment ID match & exact order
  const expectedIds = episode.segments.map((s) => s.id);
  const actualIds = timings.segments.map((s) => s.id);

  if (
    expectedIds.length !== actualIds.length ||
    expectedIds.some((id, idx) => id !== actualIds[idx])
  ) {
    const missing = expectedIds.filter((id) => !actualIds.includes(id));
    const extra = actualIds.filter((id) => !expectedIds.includes(id));
    throw new Error(
      `timings.json segment mismatch with episode.json. Expected order: [${expectedIds.join(", ")}] vs Actual: [${actualIds.join(", ")}] (Missing: [${missing.join(", ")}], Extra: [${extra.join(", ")}])`
    );
  }

  // Enforce monotonic non-overlapping intervals & beat parent bounds
  for (let i = 0; i < timings.segments.length; i++) {
    const seg = timings.segments[i];
    if (seg.startMs >= seg.speechEndMs || seg.speechEndMs > seg.endMs) {
      throw new Error(
        `Invalid timing bounds for segment "${seg.id}": startMs=${seg.startMs}, speechEndMs=${seg.speechEndMs}, endMs=${seg.endMs}`
      );
    }
    if (i > 0) {
      const prev = timings.segments[i - 1];
      if (seg.startMs < prev.endMs) {
        throw new Error(
          `Overlapping segments in timings.json: "${prev.id}" ends at ${prev.endMs}ms but "${seg.id}" starts at ${seg.startMs}ms`
        );
      }
    }
    for (let b = 0; b < seg.beats.length; b++) {
      const beat = seg.beats[b];
      if (beat.startMs >= beat.endMs) {
        throw new Error(`Invalid beat bounds in segment "${seg.id}" beat ${b}`);
      }
      if (beat.startMs < seg.startMs || beat.endMs > seg.endMs) {
        throw new Error(
          `Beat ${b} in segment "${seg.id}" ([${beat.startMs}, ${beat.endMs}]ms) is outside parent segment bounds ([${seg.startMs}, ${seg.endMs}]ms)`
        );
      }
      if (b > 0 && beat.startMs < seg.beats[b - 1].endMs) {
        throw new Error(`Overlapping beats in segment "${seg.id}" at beat ${b}`);
      }
    }
  }

  // Verify real audio stream & reconcile totalDurationMs
  const audioMeta = inspectVideo(audioPath);
  const probedMs = Math.round(audioMeta.durationSec * 1000);
  if (!audioMeta.hasAudio || probedMs <= 0) {
    throw new Error(
      `Voiceover file "${audioPath}" has no valid audio stream (hasAudio=${audioMeta.hasAudio}, durationMs=${probedMs}).`
    );
  }

  const lastEndMs = timings.segments[timings.segments.length - 1].endMs;
  const totalDurationMs = Math.max(timings.totalDurationMs, probedMs, lastEndMs);

  const synced = {
    ...timings,
    totalDurationMs,
  };

  if (synced.totalDurationMs !== timings.totalDurationMs) {
    fs.writeFileSync(timingsPath, JSON.stringify(synced, null, 2) + "\n", "utf8");
  }

  return synced;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const args = process.argv.slice(2);
  const slugOrDir = args.find((a) => !a.startsWith("--"));
  const mockAudio = args.includes("--mock-audio");
  const force = args.includes("--force");
  if (!slugOrDir) {
    console.error("Usage: tsx scripts/sync-episode.mjs <slug-or-dir> [--mock-audio] [--force]");
    process.exit(1);
  }
  const epDir = fs.existsSync(slugOrDir)
    ? path.resolve(slugOrDir)
    : path.resolve("episodes", slugOrDir);
  const synced = validateAndSyncEpisode(epDir, { mockAudio, force });
  console.log(
    `Synced ${path.basename(epDir)}: ${synced.segments.length} segments, ${(synced.totalDurationMs / 1000).toFixed(2)}s`
  );
}
