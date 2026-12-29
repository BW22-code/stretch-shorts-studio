import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Creates a clean 1080x1920 30fps studio-lit placeholder vertical video via FFmpeg
 * so the full Shorts rendering & visual QA pipeline can be verified before filming.
 *
 * @param {string} outputPath
 * @param {number} durationSec
 */
export function createDemoFootage(outputPath, durationSec = 10) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  // Render soft ambient studio gradient at 270x480 and smoothly upscale to 1080x1920
  // for silky studio lighting and sub-second encoding on any CPU.
  const filter = [
    `color=c=#1E293B:s=270x480:r=30:d=${durationSec}[bg]`,
    `color=c=#334155:s=270x240:r=30:d=${durationSec},format=rgba,colorchannelmixer=aa=0.55[upper]`,
    `color=c=#0F766E:s=180x180:r=30:d=${durationSec},format=rgba,colorchannelmixer=aa=0.22[glow]`,
    `[bg][upper]overlay=0:0[b1]`,
    `[b1][glow]overlay=x='45+16*sin(t*0.6)':y='105+12*cos(t*0.45)'[b2]`,
    `[b2]vignette=PI/4,scale=1080:1920:flags=bilinear,format=yuv420p[v]`,
  ].join(";");

  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-filter_complex",
        filter,
        "-map",
        "[v]",
        "-t",
        String(durationSec),
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outputPath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
  } catch (err) {
    if (err && err.code === "ENOENT") {
      throw new Error(
        "ffmpeg not found. Please install FFmpeg (e.g. `brew install ffmpeg` or `sudo apt-get install -y ffmpeg`)."
      );
    }
    throw new Error(`Failed to generate demo footage: ${err?.message ?? err}`);
  }

  return outputPath;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const outPath = process.argv[2] || path.resolve("public/demo/thoracic-demo.mp4");
  const durationSec = Number(process.argv[3] || 10);
  createDemoFootage(outPath, durationSec);
  console.log(`Generated studio demo footage: ${outPath} (${durationSec}s)`);
}
