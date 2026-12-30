import { describe, it, expect, afterAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { inspectVideo, parseProbeMetadata } from "../scripts/inspect-video.mjs";
import { createDemoFootage } from "../scripts/create-demo-footage.mjs";
import { sampleFrames } from "../scripts/sample-frames.mjs";
import { validateAndSyncEpisode } from "../scripts/sync-episode.mjs";
import { generateMuseKit } from "../scripts/generate-muse-kit.mjs";
import { TimingsSchema } from "../src/schema/episode";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "stretch-shorts-test-"));

afterAll(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

describe("media & voice timing pipeline", () => {
  it("generates a 1080x1920 30fps studio demo MP4 and inspects it via ffprobe", () => {
    const outPath = path.join(tmpRoot, "demo.mp4");
    createDemoFootage(outPath, 3);

    expect(fs.existsSync(outPath)).toBe(true);
    const meta = inspectVideo(outPath);
    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1920);
    expect(Math.round(meta.fps)).toBe(30);
    expect(meta.durationSec).toBeGreaterThanOrEqual(2.8);
    expect(meta.durationSec).toBeLessThanOrEqual(3.5);
  });

  it("synthesizes mock TTS voiceover and valid timings.json with beats and pauses", () => {
    const epDir = path.join(tmpRoot, "ep-tts");
    fs.mkdirSync(epDir, { recursive: true });
    const epPath = path.join(epDir, "episode.json");
    fs.writeFileSync(
      epPath,
      JSON.stringify({
        slug: "ep-tts",
        title: "흉추 회전 스트레칭",
        repBadge: "8~10회 × 2세트",
        audio: { mode: "tts", voice: "ko-KR-SunHiNeural", rate: "+0%" },
        video: { clips: [{ src: "demo/thoracic-demo.mp4" }] },
        segments: [
          {
            id: "hook",
            text: "허리 아픈데 **등부터** 풀어야 하는 이유",
            pauseAfterMs: 400,
          },
          {
            id: "long",
            text: "벽을 보고 서서 양팔을 T자로 가볍게 댄 뒤 한쪽 팔을 **머리 위로** 크게 돌리며 시선으로 손끝을 따라가 주세요",
            pauseAfterMs: 600,
          },
        ],
      })
    );

    const timings = validateAndSyncEpisode(epDir, { mockAudio: true, force: true });
    const validated = TimingsSchema.parse(timings);

    expect(fs.existsSync(path.join(epDir, "voice.mp3"))).toBe(true);
    expect(fs.existsSync(path.join(epDir, "timings.json"))).toBe(true);
    expect(validated.segments).toHaveLength(2);
    expect(validated.segments[0].startMs).toBe(0);
    expect(validated.segments[0].endMs).toBeGreaterThan(validated.segments[0].speechEndMs);
    expect(validated.segments[1].startMs).toBe(validated.segments[0].endMs);
    expect(validated.segments[1].beats.length).toBeGreaterThanOrEqual(2);
    expect(validated.totalDurationMs).toBeGreaterThanOrEqual(validated.segments[1].endMs);
  });

  it("validates audio.mode = 'file' with valid user-supplied voice.mp3 and timings.json", () => {
    const epDir = path.join(tmpRoot, "ep-file-ok");
    fs.mkdirSync(epDir, { recursive: true });
    // Copy mock voice from previous test or create a 4s mp3
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=44100:cl=stereo",
        "-t",
        "4",
        "-c:a",
        "libmp3lame",
        path.join(epDir, "voice.mp3"),
      ],
      { stdio: "pipe" }
    );

    fs.writeFileSync(
      path.join(epDir, "episode.json"),
      JSON.stringify({
        slug: "ep-file-ok",
        title: "발목 펌핑",
        repBadge: "15회 × 2세트",
        audio: { mode: "file", file: "voice.mp3" },
        video: { clips: [{ src: "input/a.mp4" }] },
        segments: [
          { id: "s1", text: "발끝을 **5초** 밀어주세요" },
          { id: "s2", text: "다시 **5초** 당겨주세요" },
        ],
      })
    );

    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 4000,
        segments: [
          {
            id: "s1",
            startMs: 0,
            speechEndMs: 1800,
            endMs: 2000,
            beats: [{ text: "발끝을 **5초** 밀어주세요", startMs: 0, endMs: 1800 }],
          },
          {
            id: "s2",
            startMs: 2000,
            speechEndMs: 3800,
            endMs: 4000,
            beats: [{ text: "다시 **5초** 당겨주세요", startMs: 2000, endMs: 3800 }],
          },
        ],
      })
    );

    const synced = validateAndSyncEpisode(epDir);
    expect(synced.segments).toHaveLength(2);
    expect(synced.totalDurationMs).toBeGreaterThanOrEqual(3900);
  });

  it("rejects audio.mode = 'file' when segment IDs are missing or overlapping", () => {
    const epDir = path.join(tmpRoot, "ep-file-bad");
    fs.mkdirSync(epDir, { recursive: true });
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=44100:cl=stereo",
        "-t",
        "4",
        "-c:a",
        "libmp3lame",
        path.join(epDir, "voice.mp3"),
      ],
      { stdio: "pipe" }
    );

    fs.writeFileSync(
      path.join(epDir, "episode.json"),
      JSON.stringify({
        slug: "ep-file-bad",
        title: "테스트",
        repBadge: "10회",
        audio: { mode: "file", file: "voice.mp3" },
        video: { clips: [{ src: "input/a.mp4" }] },
        segments: [
          { id: "s1", text: "하나" },
          { id: "s2", text: "둘" },
        ],
      })
    );

    // Overlapping timestamps
    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 4000,
        segments: [
          {
            id: "s1",
            startMs: 0,
            speechEndMs: 2500,
            endMs: 2500,
            beats: [{ text: "하나", startMs: 0, endMs: 2500 }],
          },
          {
            id: "s2",
            startMs: 2000,
            speechEndMs: 3800,
            endMs: 4000,
            beats: [{ text: "둘", startMs: 2000, endMs: 3800 }],
          },
        ],
      })
    );

    expect(() => validateAndSyncEpisode(epDir)).toThrow(/overlap/i);

    // Missing segment ID
    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 4000,
        segments: [
          {
            id: "s1",
            startMs: 0,
            speechEndMs: 1800,
            endMs: 2000,
            beats: [{ text: "하나", startMs: 0, endMs: 1800 }],
          },
        ],
      })
    );

    expect(() => validateAndSyncEpisode(epDir)).toThrow(/missing|mismatch/i);
  });

  it("emits a readable error when generate-voice.py receives a nonexistent episode file", () => {
    const scriptPath = path.resolve("scripts/generate-voice.py");
    let errOutput = "";
    try {
      execFileSync("python3", [scriptPath, path.join(tmpRoot, "nope.json")], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (err: unknown) {
      const e = err as { stderr?: string };
      errOutput = e.stderr ?? "";
    }
    expect(errOutput.toLowerCase()).toContain("not found");
  });

  it("reports expected vs actual IDs on out-of-order timings and rejects out-of-bounds beats or audio-less files", () => {
    const epDir = path.join(tmpRoot, "ep-file-edge");
    fs.mkdirSync(epDir, { recursive: true });
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=44100:cl=stereo",
        "-t",
        "4",
        "-c:a",
        "libmp3lame",
        path.join(epDir, "voice.mp3"),
      ],
      { stdio: "pipe" }
    );

    fs.writeFileSync(
      path.join(epDir, "episode.json"),
      JSON.stringify({
        slug: "ep-file-edge",
        title: "테스트",
        repBadge: "10회",
        audio: { mode: "file", file: "voice.mp3" },
        video: { clips: [{ src: "input/a.mp4" }] },
        segments: [
          { id: "s1", text: "하나" },
          { id: "s2", text: "둘" },
        ],
      })
    );

    // Out-of-order IDs must name expected vs actual
    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 4000,
        segments: [
          { id: "s2", startMs: 0, speechEndMs: 1800, endMs: 2000, beats: [{ text: "둘", startMs: 0, endMs: 1800 }] },
          { id: "s1", startMs: 2000, speechEndMs: 3800, endMs: 4000, beats: [{ text: "하나", startMs: 2000, endMs: 3800 }] },
        ],
      })
    );
    expect(() => validateAndSyncEpisode(epDir)).toThrow(/expected.*s1, s2.*actual.*s2, s1/i);

    // Out-of-bounds beat (exceeds parent segment endMs)
    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 4000,
        segments: [
          { id: "s1", startMs: 0, speechEndMs: 1800, endMs: 2000, beats: [{ text: "하나", startMs: 0, endMs: 2600 }] },
          { id: "s2", startMs: 2000, speechEndMs: 3800, endMs: 4000, beats: [{ text: "둘", startMs: 2000, endMs: 3800 }] },
        ],
      })
    );
    expect(() => validateAndSyncEpisode(epDir)).toThrow(/beat.*bounds|outside/i);

    // Video-only (no audio stream) file must be rejected
    const silentVid = path.join(epDir, "noaudio.mp4");
    createDemoFootage(silentVid, 2);
    fs.writeFileSync(
      path.join(epDir, "episode.json"),
      JSON.stringify({
        slug: "ep-file-edge",
        title: "테스트",
        repBadge: "10회",
        audio: { mode: "file", file: "noaudio.mp4" },
        video: { clips: [{ src: "input/a.mp4" }] },
        segments: [{ id: "s1", text: "하나" }],
      })
    );
    fs.writeFileSync(
      path.join(epDir, "timings.json"),
      JSON.stringify({
        totalDurationMs: 2000,
        segments: [
          { id: "s1", startMs: 0, speechEndMs: 1500, endMs: 2000, beats: [{ text: "하나", startMs: 0, endMs: 1500 }] },
        ],
      })
    );
    expect(() => validateAndSyncEpisode(epDir)).toThrow(/audio stream/i);
  });

  it("normalizes negative tags.rotate (-90) and side_data_list (-270) for vertical phone videos", () => {
    const metaFromTag = parseProbeMetadata(
      {
        format: { duration: "5.0" },
        streams: [
          {
            codec_type: "video",
            codec_name: "h264",
            width: 1920,
            height: 1080,
            r_frame_rate: "30/1",
            tags: { rotate: "-90" },
          },
        ],
      },
      "phone-tag.mp4"
    );
    expect(metaFromTag.rotation).toBe(90);
    expect(metaFromTag.width).toBe(1080);
    expect(metaFromTag.height).toBe(1920);

    const metaFromMatrix = parseProbeMetadata(
      {
        format: { duration: "5.0" },
        streams: [
          {
            codec_type: "video",
            codec_name: "h264",
            width: 1920,
            height: 1080,
            r_frame_rate: "30/1",
            side_data_list: [{ rotation: -270 }],
          },
        ],
      },
      "phone-matrix.mp4"
    );
    expect(metaFromMatrix.rotation).toBe(270);
    expect(metaFromMatrix.width).toBe(1080);
    expect(metaFromMatrix.height).toBe(1920);
  });

  it("extracts evenly spaced JPEG preview frames from raw video via sampleFrames", () => {
    const vidPath = path.join(tmpRoot, "sample-src.mp4");
    const framesDir = path.join(tmpRoot, "sampled-frames");
    createDemoFootage(vidPath, 3);
    const res = sampleFrames(vidPath, framesDir, 3);
    expect(res.frames).toHaveLength(3);
    for (const f of res.frames) {
      expect(fs.existsSync(f.file)).toBe(true);
      expect(fs.statSync(f.file).size).toBeGreaterThan(1000);
    }
  });

  it("removes white background into a transparent RGBA PNG via scripts/cutout-anatomy.py", () => {
    const srcImg = path.join(tmpRoot, "white-bg.png");
    const outImg = path.join(tmpRoot, "cutout.png");
    // Create a 100x100 pure white PNG with a red circle in the center
    execFileSync(
      "python3",
      [
        "-c",
        `from PIL import Image, ImageDraw; im=Image.new("RGB",(100,100),(255,255,255)); ImageDraw.Draw(im).ellipse((25,25,75,75),fill=(220,80,70)); im.save("${srcImg}")`,
      ],
      { stdio: "pipe" }
    );
    execFileSync("python3", [path.resolve("scripts/cutout-anatomy.py"), srcImg, outImg], {
      stdio: "pipe",
    });
    expect(fs.existsSync(outImg)).toBe(true);
    const cornerAlpha = execFileSync(
      "python3",
      [
        "-c",
        `from PIL import Image; im=Image.open("${outImg}").convert("RGBA"); print(im.getpixel((0,0))[3], im.getpixel((im.width//2, im.height//2))[3])`,
      ],
      { encoding: "utf8" }
    ).trim();
    const [edgeA, centerA] = cornerAlpha.split(" ").map(Number);
    expect(edgeA).toBe(0);
    expect(centerA).toBeGreaterThan(200);
  });

  it("generates copy-paste Meta Muse 3D anatomy prompts and reference keyframes via generateMuseKit", () => {
    const vidPath = path.join(tmpRoot, "wall-stretch.mp4");
    createDemoFootage(vidPath, 4);

    const epDir = path.join(tmpRoot, "ep-muse");
    const outDir = path.join(tmpRoot, "out-muse");
    fs.mkdirSync(epDir, { recursive: true });
    fs.writeFileSync(
      path.join(epDir, "episode.json"),
      JSON.stringify({
        slug: "ep-muse",
        title: "벽 흉추 열기 릴스",
        repBadge: "3초 유지 × 8회",
        theme: "warm-wellness",
        audio: { mode: "tts" },
        video: { clips: [{ src: vidPath }] },
        segments: [
          { id: "hook", text: "굽은 등, **벽에서 1분**이면 풀립니다." },
          {
            id: "thoracic-open",
            text: "가슴을 활짝 열며 **흉추**를 부드럽게 펴주세요.",
            anatomy: {
              view: "side",
              muscles: ["thoracic", "chest"],
              label: "흉추 · 대흉근 열기",
              layout: "top-inset",
              stepBadge: "01",
              musePromptHint: "standing facing wall with forearms pressed vertically, opening chest gently",
            },
          },
        ],
      })
    );

    const kit = generateMuseKit("ep-muse", { episodeDir: epDir, outputDir: outDir });
    expect(kit.items).toHaveLength(1);
    expect(fs.existsSync(kit.promptFile)).toBe(true);
    expect(kit.items[0].refImagePath).toBeTruthy();
    expect(fs.existsSync(kit.items[0].refImagePath!)).toBe(true);

    const md = fs.readFileSync(kit.promptFile, "utf8");
    expect(md).toContain("16:9");
    expect(md).toContain("thoracic spine");
    expect(md).toContain("pectoralis");
    expect(md).toContain("No text, no labels");
    expect(md).toContain("standing facing wall");
    expect(md).toContain("public/anatomy/ep-muse-thoracic-open.mp4");
  });
});

