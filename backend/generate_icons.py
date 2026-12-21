"""
iOS (apple-touch-icon.png) および PWA Manifest 用の高精細PNGアイコンを生成するスクリプト。
外部画像ライブラリ不要（Python標準ライブラリのみ）でアンチエイリアス付きPNGを描画する。
"""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path


def write_png(path: Path, width: int, height: int, rgba_bytes: bytes) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)  # filter type 0
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png_data = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )
    path.write_bytes(png_data)


def render_icon(size: int) -> bytes:
    """深いネイビーの背景に朝日（アンバー円）と朝刊ラインを描画する。"""
    bg = (24, 34, 50)
    sun = (245, 158, 11)
    line1 = (250, 249, 246)
    line2 = (203, 213, 225)
    line3 = (148, 163, 184)

    def in_round_rect(x: float, y: float, rx0: float, ry0: float, rw: float, rh: float, r: float) -> bool:
        if x < rx0 or x > rx0 + rw or y < ry0 or y > ry0 + rh:
            return False
        cx = min(max(x, rx0 + r), rx0 + rw - r)
        cy = min(max(y, ry0 + r), ry0 + rh - r)
        return (x - cx) ** 2 + (y - cy) ** 2 <= r * r

    buf = bytearray(size * size * 4)
    # 2x2 スーパーサンプリングで輪郭を滑らかにする
    offsets = (0.25, 0.75)

    for py in range(size):
        for px in range(size):
            r_acc = g_acc = b_acc = 0.0
            for oy in offsets:
                for ox in offsets:
                    u = (px + ox) / size * 512.0
                    v = (py + oy) / size * 512.0
                    col = bg
                    # 朝日（円）
                    if math.hypot(u - 256.0, v - 186.0) <= 68.0:
                        col = sun
                    # 記事ライン3本
                    elif in_round_rect(u, v, 96.0, 276.0, 320.0, 22.0, 11.0):
                        col = line1
                    elif in_round_rect(u, v, 96.0, 324.0, 248.0, 18.0, 9.0):
                        col = line2
                    elif in_round_rect(u, v, 96.0, 366.0, 290.0, 18.0, 9.0):
                        col = line3
                    r_acc += col[0]
                    g_acc += col[1]
                    b_acc += col[2]

            idx = (py * size + px) * 4
            buf[idx] = int(r_acc / 4.0)
            buf[idx + 1] = int(g_acc / 4.0)
            buf[idx + 2] = int(b_acc / 4.0)
            buf[idx + 3] = 255

    return bytes(buf)


def main() -> None:
    public_dir = Path(__file__).resolve().parent.parent / "frontend" / "public"
    public_dir.mkdir(parents=True, exist_ok=True)
    targets = [
        ("apple-touch-icon.png", 180),
        ("icon-192.png", 192),
        ("icon-512.png", 512),
    ]
    for filename, sz in targets:
        out = public_dir / filename
        write_png(out, sz, sz, render_icon(sz))
        print(f"Generated {out} ({sz}x{sz})")


if __name__ == "__main__":
    main()
