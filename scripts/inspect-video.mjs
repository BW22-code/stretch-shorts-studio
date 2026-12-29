import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Parses raw ffprobe JSON into normalized video/audio metadata.
 * @param {any} parsed
 * @param {string} filePath
 */
export function parseProbeMetadata(parsed, filePath) {
  const streams = parsed.streams ?? [];
  const videoStream = streams.find((s) => s.codec_type === "video");
  const audioStream = streams.find((s) => s.codec_type === "audio");

  let fps = 30;
  if (videoStream?.r_frame_rate) {
    const [num, den] = String(videoStream.r_frame_rate).split("/").map(Number);
    if (num && den) {
      fps = Number((num / den).toFixed(3));
    }
  }

  let rawRotation = 0;
  if (videoStream?.tags?.rotate !== undefined) {
    rawRotation = Number(videoStream.tags.rotate) || 0;
  } else if (Array.isArray(videoStream?.side_data_list)) {
    const displayMatrix = videoStream.side_data_list.find(
      (d) => typeof d.rotation === "number"
    );
    if (displayMatrix) {
      rawRotation = displayMatrix.rotation;
    }
  }
  const rotation = ((Math.abs(rawRotation) % 360) + 360) % 360;

  const rawWidth = Number(videoStream?.width ?? 0);
  const rawHeight = Number(videoStream?.height ?? 0);
  const swapped = rotation === 90 || rotation === 270;

  return {
    file: path.resolve(filePath),
    width: swapped ? rawHeight : rawWidth,
    height: swapped ? rawWidth : rawHeight,
    fps,
    durationSec: Number(parsed.format?.duration ?? videoStream?.duration ?? audioStream?.duration ?? 0),
    rotation,
    hasAudio: Boolean(audioStream),
    videoCodec: videoStream?.codec_name ?? null,
    audioCodec: audioStream?.codec_name ?? null,
  };
}

/**
 * Inspects a video or audio file via ffprobe and returns structured metadata.
 * @param {string} filePath
 */
export function inspectVideo(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Media file not found: ${filePath}`);
  }

  let raw;
  try {
    raw = execFileSync(
      "ffprobe",
      ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
      { encoding: "utf8" }
    );
  } catch (err) {
    if (err && err.code === "ENOENT") {
      throw new Error(
        "ffprobe not found. Please install FFmpeg (e.g. `brew install ffmpeg` or `sudo apt-get install -y ffmpeg`)."
      );
    }
    throw new Error(`ffprobe failed for ${filePath}: ${err?.message ?? err}`);
  }

  return parseProbeMetadata(JSON.parse(raw), filePath);
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCli) {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node scripts/inspect-video.mjs <path-to-video>");
    process.exit(1);
  }
  try {
    const meta = inspectVideo(target);
    console.log(JSON.stringify(meta, null, 2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
