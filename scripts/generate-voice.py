#!/usr/bin/env python3
"""
Synthesizes per-segment Korean narration via free edge-tts (or --mock-audio for
offline testing), stitches segments + pauseAfterMs silence gaps into voice.mp3,
and emits exact millisecond segment & phrase-beat timings to timings.json.
"""

import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


def strip_emphasis(text: str) -> str:
    return re.sub(r"\*{2,}", "", text)


def parse_emphasis_spans(text: str):
    normalized = re.sub(r"\*{3,}", "**", text)
    parts = normalized.split("**")
    if len(parts) % 2 == 0:
        clean = strip_emphasis(normalized)
        return [{"text": clean, "highlight": False}] if clean else []
    spans = []
    for idx, chunk in enumerate(parts):
        if not chunk:
            continue
        spans.append({"text": chunk, "highlight": idx % 2 == 1})
    return spans


def serialize_tokens(tokens):
    out = []
    in_hl = False
    for ch, hl in tokens:
        if hl and not in_hl:
            out.append("**")
            in_hl = True
        elif not hl and in_hl:
            out.append("**")
            in_hl = False
        out.append(ch)
    if in_hl:
        out.append("**")
    return "".join(out)


def trim_tokens(tokens):
    start = 0
    end = len(tokens)
    while start < end and tokens[start][0].isspace():
        start += 1
    while end > start and tokens[end - 1][0].isspace():
        end -= 1
    return tokens[start:end]


def split_korean_beats(text: str, max_chars_per_line: int = 16, max_lines: int = 2):
    clean_single = strip_emphasis(text).strip()
    if not clean_single:
        return []
    if len(clean_single) <= max_chars_per_line and "\n" not in text:
        spans = parse_emphasis_spans(text)
        tokens = [(ch, s["highlight"]) for s in spans for ch in s["text"]]
        return [serialize_tokens(tokens)]

    spans = parse_emphasis_spans(re.sub(r"\s*\n\s*", " ", text))
    all_tokens = [(ch, s["highlight"]) for s in spans for ch in s["text"]]

    words = []
    cur = []
    for tok in all_tokens:
        if tok[0].isspace():
            if cur:
                words.append(cur)
                cur = []
        else:
            cur.append(tok)
    if cur:
        words.append(cur)

    lines = []
    cur_line = []
    for word in words:
        if len(word) > max_chars_per_line:
            if cur_line:
                lines.append(cur_line)
                cur_line = []
            for offset in range(0, len(word), max_chars_per_line):
                lines.append(word[offset : offset + max_chars_per_line])
            continue

        needed = len(word) if not cur_line else len(cur_line) + 1 + len(word)
        if needed <= max_chars_per_line:
            if cur_line:
                cur_line.append((" ", False))
            cur_line.extend(word)
        else:
            if cur_line:
                lines.append(cur_line)
            cur_line = list(word)
    if cur_line:
        lines.append(cur_line)

    beats = []
    for i in range(0, len(lines), max_lines):
        chunk = [serialize_tokens(trim_tokens(ln)) for ln in lines[i : i + max_lines]]
        chunk = [c for c in chunk if c]
        if chunk:
            beats.append("\n".join(chunk))
    return beats


def require_binary(name: str):
    if shutil.which(name) is None:
        sys.stderr.write(
            f"Error: '{name}' not found on PATH. Install FFmpeg (brew install ffmpeg / sudo apt-get install -y ffmpeg).\n"
        )
        sys.exit(1)


def probe_duration_ms(audio_path: Path) -> int:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    sec = float(result.stdout.strip())
    return max(100, int(round(sec * 1000)))


def make_silence_wav(out_path: Path, duration_ms: int):
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=44100:cl=stereo",
            "-t",
            f"{duration_ms / 1000.0:.3f}",
            "-c:a",
            "pcm_s16le",
            str(out_path),
        ],
        capture_output=True,
        check=True,
    )


def make_mock_segment_wav(out_path: Path, clean_text: str):
    # Proportional Korean speaking cadence (~95ms/char, min 1.2s) with ultra-quiet tone
    duration_ms = max(1200, len(clean_text) * 95)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=220:sample_rate=44100:duration={duration_ms / 1000.0:.3f}",
            "-af",
            "volume=0.02,afade=t=in:d=0.05,afade=t=out:st="
            + f"{max(0.05, duration_ms / 1000.0 - 0.08):.3f}:d=0.08",
            "-ac",
            "2",
            "-ar",
            "44100",
            "-c:a",
            "pcm_s16le",
            str(out_path),
        ],
        capture_output=True,
        check=True,
    )
    return duration_ms


async def synth_edge_tts_wav(
    clean_text: str, voice: str, rate: str, pitch: str, tmp_dir: Path, idx: int
) -> Path:
    try:
        import edge_tts
    except ImportError:
        sys.stderr.write(
            "Error: Python package 'edge-tts' is not installed.\n"
            "Install it with: pip install edge-tts (or run with --mock-audio for offline testing).\n"
        )
        sys.exit(1)

    mp3_path = tmp_dir / f"seg_{idx:03d}.mp3"
    wav_path = tmp_dir / f"seg_{idx:03d}.wav"

    try:
        communicate = edge_tts.Communicate(clean_text, voice=voice, rate=rate, pitch=pitch)
        await communicate.save(str(mp3_path))
    except Exception as exc:
        sys.stderr.write(
            f"Error: edge-tts synthesis failed for segment {idx} ({exc}).\n"
            "Check internet connectivity or run with --mock-audio for offline testing.\n"
        )
        sys.exit(1)

    # Convert to uniform 44.1kHz stereo PCM WAV for sample-accurate concatenation
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(mp3_path),
            "-ac",
            "2",
            "-ar",
            "44100",
            "-c:a",
            "pcm_s16le",
            str(wav_path),
        ],
        capture_output=True,
        check=True,
    )
    return wav_path


def allocate_beats(beat_texts, start_ms: int, speech_end_ms: int):
    speech_dur = max(100, speech_end_ms - start_ms)
    weights = [max(1, len(strip_emphasis(b).replace("\n", "").strip())) for b in beat_texts]
    total_w = sum(weights)

    beats = []
    cursor = start_ms
    for idx, (text, w) in enumerate(zip(beat_texts, weights)):
        if idx == len(beat_texts) - 1:
            end_ms = speech_end_ms
        else:
            dur = max(200, int(round(speech_dur * (w / total_w))))
            end_ms = min(speech_end_ms - 50 * (len(beat_texts) - 1 - idx), cursor + dur)
            end_ms = max(cursor + 50, end_ms)
        beats.append({"text": text, "startMs": cursor, "endMs": end_ms})
        cursor = end_ms
    return beats


async def build_voice(episode_path: Path, mock_audio: bool):
    if not episode_path.exists():
        sys.stderr.write(f"Error: Episode file not found: {episode_path}\n")
        sys.exit(1)

    require_binary("ffmpeg")
    require_binary("ffprobe")

    episode = json.loads(episode_path.read_text(encoding="utf-8"))
    audio_cfg = episode.get("audio", {})
    voice = audio_cfg.get("voice", "ko-KR-SunHiNeural")
    rate = audio_cfg.get("rate", "+0%")
    pitch = audio_cfg.get("pitch", "+0Hz")
    segments = episode.get("segments", [])
    if not segments:
        sys.stderr.write("Error: episode.json has no segments.\n")
        sys.exit(1)

    ep_dir = episode_path.parent
    voice_out = ep_dir / "voice.mp3"
    timings_out = ep_dir / "timings.json"

    with tempfile.TemporaryDirectory(prefix="stretch-tts-") as tmp:
        tmp_dir = Path(tmp)
        concat_files = []
        segment_timings = []
        cursor_ms = 0

        for idx, seg in enumerate(segments):
            seg_id = seg["id"]
            raw_text = seg["text"]
            clean_text = strip_emphasis(raw_text).strip()
            pause_ms = int(seg.get("pauseAfterMs", 300))

            if mock_audio:
                wav_path = tmp_dir / f"seg_{idx:03d}.wav"
                make_mock_segment_wav(wav_path, clean_text)
            else:
                wav_path = await synth_edge_tts_wav(
                    clean_text, voice, rate, pitch, tmp_dir, idx
                )

            speech_dur_ms = probe_duration_ms(wav_path)
            start_ms = cursor_ms
            speech_end_ms = start_ms + speech_dur_ms
            concat_files.append(wav_path)

            if pause_ms > 0:
                sil_path = tmp_dir / f"sil_{idx:03d}.wav"
                make_silence_wav(sil_path, pause_ms)
                concat_files.append(sil_path)
                end_ms = speech_end_ms + pause_ms
            else:
                end_ms = speech_end_ms

            explicit_beats = seg.get("beats")
            beat_texts = (
                explicit_beats
                if isinstance(explicit_beats, list) and len(explicit_beats) > 0
                else split_korean_beats(raw_text, max_chars_per_line=16, max_lines=2)
            )
            if not beat_texts:
                beat_texts = [raw_text]

            segment_timings.append(
                {
                    "id": seg_id,
                    "startMs": start_ms,
                    "speechEndMs": speech_end_ms,
                    "endMs": end_ms,
                    "beats": allocate_beats(beat_texts, start_ms, speech_end_ms),
                }
            )
            cursor_ms = end_ms

        concat_list = tmp_dir / "concat.txt"
        def escape_concat_path(p: Path) -> str:
            return p.as_posix().replace("'", "'\\''")

        concat_list.write_text(
            "\n".join(f"file '{escape_concat_path(p)}'" for p in concat_files) + "\n",
            encoding="utf-8",
        )

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-ac",
                "2",
                "-ar",
                "44100",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(voice_out),
            ],
            capture_output=True,
            check=True,
        )

    final_audio_ms = probe_duration_ms(voice_out)
    total_duration_ms = max(cursor_ms, final_audio_ms)

    timings_payload = {
        "totalDurationMs": total_duration_ms,
        "segments": segment_timings,
    }
    timings_out.write_text(
        json.dumps(timings_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Generated {voice_out.name} ({total_duration_ms / 1000.0:.2f}s) and {timings_out.name} "
        f"[mode={'mock' if mock_audio else f'edge-tts:{voice}'}]"
    )


def main():
    parser = argparse.ArgumentParser(description="Generate Korean voiceover + timings.json")
    parser.add_argument("episode_json", help="Path to episodes/<slug>/episode.json")
    parser.add_argument(
        "--mock-audio",
        action="store_true",
        help="Generate offline proportional placeholder audio instead of calling edge-tts",
    )
    args = parser.parse_args()
    asyncio.run(build_voice(Path(args.episode_json), args.mock_audio))


if __name__ == "__main__":
    main()
