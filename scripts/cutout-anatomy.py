#!/usr/bin/env python3
"""
Removes a solid white / light-neutral studio background from an AI-generated 3D
anatomy illustration into a clean transparent RGBA PNG with soft anti-aliased
edges and an optional bottom waist fade so it floats box-free over video footage.
"""

import argparse
from collections import deque
from pathlib import Path
import sys


def cutout_white_bg(
    src_path: Path,
    out_path: Path,
    threshold: int = 224,
    bottom_fade: float = 0.16,
    trim: bool = True,
):
    try:
        from PIL import Image, ImageFilter
    except ImportError:
        sys.stderr.write(
            "Error: Python package 'Pillow' is not installed. Run: pip install pillow\n"
        )
        sys.exit(1)

    if not src_path.exists():
        sys.stderr.write(f"Error: Source anatomy image not found: {src_path}\n")
        sys.exit(1)

    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    px = img.load()

    visited = [[False] * w for _ in range(h)]
    bg_mask = [[False] * w for _ in range(h)]
    q = deque()

    seed_thresh = min(245, threshold + 8)

    def is_neutral_light(r, g, b, min_lum):
        return min(r, g, b) > min_lum and (max(r, g, b) - min(r, g, b)) < 14

    for x in range(w):
        for y in (0, h - 1):
            if not visited[y][x] and is_neutral_light(*px[x, y][:3], seed_thresh):
                visited[y][x] = True
                bg_mask[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x] and is_neutral_light(*px[x, y][:3], seed_thresh):
                visited[y][x] = True
                bg_mask[y][x] = True
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_neutral_light(r, g, b, threshold):
                    visited[ny][nx] = True
                    bg_mask[ny][nx] = True
                    q.append((nx, ny))

    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    fade_start_y = h * (1.0 - max(0.0, min(0.4, bottom_fade)))

    for y in range(h):
        fade_mult = 1.0
        if bottom_fade > 0 and y > fade_start_y:
            denom = max(1.0, h - fade_start_y)
            fade_mult = max(0.0, 1.0 - (y - fade_start_y) / denom)

        for x in range(w):
            if bg_mask[y][x]:
                apx[x, y] = 0
            else:
                r, g, b, orig_a = px[x, y]
                lum = 0.299 * r + 0.587 * g + 0.114 * b
                edge_a = 255 if lum < 238 else int(max(0.0, (255.0 - lum) / 17.0 * 255.0))
                apx[x, y] = int(min(orig_a, edge_a) * fade_mult)

    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=1.1))
    img.putalpha(alpha)

    if trim:
        bbox = img.getbbox()
        if bbox:
            img = img.crop(bbox)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="PNG")
    print(f"Saved transparent 3D anatomy cutout: {out_path} ({img.width}x{img.height})")


def main():
    parser = argparse.ArgumentParser(
        description="Convert a white-background 3D anatomy render into a transparent cutout PNG."
    )
    parser.add_argument("src", help="Input image (.jpg / .png / .webp)")
    parser.add_argument("out", help="Output transparent PNG path")
    parser.add_argument("--threshold", type=int, default=224, help="Light background threshold (0-255)")
    parser.add_argument(
        "--bottom-fade",
        type=float,
        default=0.16,
        help="Soft bottom fade fraction (0 to disable, default 0.16)",
    )
    parser.add_argument("--no-trim", action="store_true", help="Do not trim outer transparent margin")
    args = parser.parse_args()
    cutout_white_bg(
        Path(args.src),
        Path(args.out),
        threshold=args.threshold,
        bottom_fade=args.bottom_fade,
        trim=not args.no_trim,
    )


if __name__ == "__main__":
    main()
