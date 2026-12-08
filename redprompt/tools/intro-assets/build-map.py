"""Stitch the game's 64 radar tiles into one map image for the intro cinematic.

Reads the tiles from the local game assets (they are not part of this repo) and
writes game/public/intro/vc-map.jpg. Run from anywhere:  python build-map.py
"""
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
TILES = ROOT / "assets-dos/vc-assets/local/models/gta3.img"
OUT = ROOT / "game/public/intro/vc-map.jpg"


def rgb565(v):
    return ((v >> 11) * 255 // 31, ((v >> 5) & 63) * 255 // 63, (v & 31) * 255 // 31)


def dxt1(data, w, h):
    img = Image.new("RGB", (w, h))
    px = img.load()
    off = 0
    for by in range(0, h, 4):
        for bx in range(0, w, 4):
            c0, c1, bits = struct.unpack_from("<HHI", data, off)
            off += 8
            a, b = rgb565(c0), rgb565(c1)
            if c0 > c1:
                pal = [a, b, tuple((2 * x + y) // 3 for x, y in zip(a, b)), tuple((x + 2 * y) // 3 for x, y in zip(a, b))]
            else:
                pal = [a, b, tuple((x + y) // 2 for x, y in zip(a, b)), (0, 0, 0)]
            for i in range(16):
                px[bx + i % 4, by + i // 4] = pal[(bits >> (2 * i)) & 3]
    return img


def read_tile(path):
    """Decode the first texture of a RenderWare D3D8 texture dictionary."""
    d = path.read_bytes()
    pos = 0
    while True:  # find the Texture Native chunk (0x15) and its struct
        kind, size, _ = struct.unpack_from("<III", d, pos)
        if kind == 0x16:  # dictionary: step inside
            pos += 12
        elif kind == 0x15:
            pos += 24  # native chunk header + struct chunk header
            break
        else:
            pos += 12 + size
    platform = struct.unpack_from("<I", d, pos)[0]
    head = pos + 8 + 64  # platform, filter flags, two 32-byte names
    raster, d3d, w, h, depth, levels, rtype, comp = struct.unpack_from("<IIHHBBBB", d, head)
    pos = head + 16
    if raster & 0x2000:  # 8-bit palette
        pal = d[pos : pos + 1024]
        pos += 1024
        size = struct.unpack_from("<I", d, pos)[0]
        idx = d[pos + 4 : pos + 4 + size]
        img = Image.new("RGB", (w, h))
        img.putdata([(pal[i * 4], pal[i * 4 + 1], pal[i * 4 + 2]) for i in idx[: w * h]])
        return img
    size = struct.unpack_from("<I", d, pos)[0]
    data = d[pos + 4 : pos + 4 + size]
    if (platform == 8 and comp == 1) or d3d == 0x31545844:
        return dxt1(data, w, h)
    if depth == 32:
        return Image.frombytes("RGB", (w, h), data, "raw", "BGRX")
    raise ValueError(f"{path.name}: unsupported raster {raster:#x} depth {depth} comp {comp}")


def main():
    tiles = [read_tile(TILES / f"radar{i:02d}.txd") for i in range(64)]
    size = tiles[0].width
    out = Image.new("RGB", (size * 8, size * 8))
    for i, tile in enumerate(tiles):
        out.paste(tile, ((i % 8) * size, (i // 8) * size))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, quality=88)
    print("wrote", OUT, out.size)


if __name__ == "__main__":
    main()
