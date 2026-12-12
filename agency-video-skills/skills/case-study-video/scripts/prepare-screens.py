#!/usr/bin/env python3
"""
Index the screen images of a ui-flow-video project.

    python3 scripts/prepare-screens.py                 # index public/screens/
    python3 scripts/prepare-screens.py --import ~/Downloads/figma-export
                                                       # copy + slugify a folder of exports first

Writes src/screens.generated.json: {"home": {"src": "screens/home.png", "width": 786, "height": 3600}, ...}
and prints a table with the design size each image has at the likely export scale, so you can
spot a 3x export mixed into 2x screens, or a "long" frame that will scroll.

Standard library only. Reads image headers; never modifies or uploads images.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import struct
import sys
from pathlib import Path

EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def image_size(path: Path) -> tuple[int, int]:
    with path.open("rb") as f:
        head = f.read(32)
        if head[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", head[16:24])
            return w, h
        if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
            chunk = head[12:16]
            f.seek(0)
            data = f.read(64)
            if chunk == b"VP8X":
                w = 1 + int.from_bytes(data[24:27], "little")
                h = 1 + int.from_bytes(data[27:30], "little")
                return w, h
            if chunk == b"VP8 ":
                w, h = struct.unpack("<HH", data[26:30])
                return w & 0x3FFF, h & 0x3FFF
            if chunk == b"VP8L":
                b = data[21:25]
                w = 1 + (((b[1] & 0x3F) << 8) | b[0])
                h = 1 + (((b[3] & 0xF) << 10) | (b[2] << 2) | ((b[1] & 0xC0) >> 6))
                return w, h
        if head[:2] == b"\xff\xd8":
            f.seek(2)
            while True:
                marker = f.read(2)
                if len(marker) < 2 or marker[0] != 0xFF:
                    break
                if marker[1] in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    f.read(3)
                    h, w = struct.unpack(">HH", f.read(4))
                    return w, h
                (length,) = struct.unpack(">H", f.read(2))
                f.seek(length - 2, 1)
    raise ValueError(f"unsupported or corrupt image: {path}")


def slug(name: str) -> str:
    name = re.sub(r"@\dx$", "", name)  # drop @2x / @3x suffixes
    s = re.sub(r"[^a-zA-Z0-9]+", "-", name).strip("-").lower()
    return s or "screen"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--project", default=".", help="project folder (default: current directory)")
    ap.add_argument("--import", dest="import_dir", help="copy images from this folder into public/screens first")
    ap.add_argument("--screen-width", type=float, default=None,
                    help="design width of the device screen (393 iPhone, 412 Android, 1440 desktop) to report design sizes")
    args = ap.parse_args()

    root = Path(args.project).resolve()
    screens_dir = root / "public" / "screens"
    screens_dir.mkdir(parents=True, exist_ok=True)

    if args.import_dir:
        src = Path(args.import_dir).expanduser().resolve()
        if not src.is_dir():
            print(f"not a folder: {src}", file=sys.stderr)
            return 2
        for p in sorted(src.rglob("*")):
            if p.suffix.lower() in EXTS and p.is_file():
                dest = screens_dir / f"{slug(p.stem)}{p.suffix.lower()}"
                if dest.exists() and dest.stat().st_size == p.stat().st_size:
                    continue
                shutil.copy2(p, dest)
                print(f"imported {p.name} -> screens/{dest.name}")

    manifest: dict[str, dict] = {}
    rows = []
    for p in sorted(screens_dir.rglob("*")):
        if p.suffix.lower() not in EXTS or not p.is_file():
            continue
        rel = p.relative_to(root / "public").as_posix()
        name = p.relative_to(screens_dir).with_suffix("").as_posix()
        if name in manifest:
            print(f"warning: two images named '{name}' (different extensions); keeping the first", file=sys.stderr)
            continue
        w, h = image_size(p)
        manifest[name] = {"src": rel, "width": w, "height": h}
        rows.append((name, w, h))

    out = root / "src" / "screens.generated.json"
    out.write_text(json.dumps(manifest, indent=2) + "\n")

    print(f"\n{len(manifest)} screens -> {out.relative_to(root)}")
    if rows:
        print(f"{'name':32} {'pixels':>12}   design size at 1x/2x/3x")
        for name, w, h in rows:
            sizes = "  ".join(f"{w / k:.0f}x{h / k:.0f}" for k in (1, 2, 3))
            note = ""
            if args.screen_width:
                k = w / args.screen_width
                note = f"   (scale {k:.2f} vs screen width {args.screen_width:g})"
            print(f"{name:32} {w:>5}x{h:<6}   {sizes}{note}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
