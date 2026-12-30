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

  // Render warm sunlit cream-beige pilates studio backdrop at 270x480 with Gaussian blur
  // and upscale to 1080x1920 so QA verifies legibility over bright home walls.
  const filter = [
    `color=c=#C9BCAE:s=270x480:r=30:d=${durationSec}[bg]`,
    `color=c=#EAE2D7:s=270x270:r=30:d=${durationSec},format=rgba,colorchannelmixer=aa=0.9[upper]`,
    `color=c=#D8B89C:s=160x160:r=30:d=${durationSec},format=rgba,colorchannelmixer=aa=0.35[glow]`,
    `[bg][upper]overlay=0:0[b1]`,
    `[b1][glow]overlay=x='55+18*sin(t*0.6)':y='135+14*cos(t*0.45)'[b2]`,
    `[b2]gblur=sigma=42,vignette=PI/6,scale=1080:1920:flags=bilinear,format=yuv420p[v]`,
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
