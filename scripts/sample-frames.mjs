import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inspectVideo } from "./inspect-video.mjs";

/**
 * Extracts evenly spaced timestamped JPEG frames from a raw stretching video
 * so Antigravity / Claude Code can visually inspect the person's real movements,
 * automatically choose active muscles, stretch motion (open/elongate/pump/rotate),
 * lighting theme (warm-wellness vs dark-editorial), and non-overlapping arrow positions.
 *
 * @param {string} videoPath
 * @param {string} outDir
 * @param {number} [count=5]
 */
export function sampleFrames(videoPath, outDir, count = 5) {
  const meta = inspectVideo(videoPath);
  const safeCount = Math.max(1, Math.min(12, count));
  fs.mkdirSync(outDir, { recursive: true });

  const duration = Math.max(0.2, meta.durationSec);
  const frames = [];

  for (let i = 0; i < safeCount; i++) {
    const ratio = safeCount === 1 ? 0.5 : (i + 0.5) / safeCount;
    const timestampSec = Number((duration * ratio).toFixed(2));
    const fileName = `frame-${String(i + 1).padStart(2, "0")}-${timestampSec.toFixed(1)}s.jpg`;
    const dest = path.join(outDir, fileName);

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-ss",
        String(timestampSec),
        "-i",
        videoPath,
        "-frames:v",
        "1",
        "-vf",
        "scale=540:-2",
        "-q:v",
        "3",
        dest,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );

    frames.push({ index: i + 1, timestampSec, file: dest });
  }

  return { video: meta, frames };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const videoPath = process.argv[2];
  const outDir = process.argv[3] || path.resolve("output/_frames");
  const count = Number(process.argv[4] || 5);
  if (!videoPath) {
    console.error("Usage: node scripts/sample-frames.mjs <video-path> [out-dir] [count]");
    process.exit(1);
  }
  const result = sampleFrames(videoPath, outDir, count);
  console.log(JSON.stringify(result, null, 2));
}
