#!/usr/bin/env python3
"""
Combine images into a PDF, one image per page, page size = image aspect at 1920 pt wide max.

    python3 images-to-pdf.py out.pdf a.png b.png ...

Standard library + ffmpeg only (ffmpeg converts each image to JPEG, which PDF embeds directly).
No network, no third-party Python packages.
"""
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path


def jpeg_size(data: bytes):
    i = 2
    while i < len(data):
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", data[i + 5:i + 9])
            return w, h
        length = struct.unpack(">H", data[i + 2:i + 4])[0]
        i += 2 + length
    raise ValueError("not a JPEG")


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    out = Path(sys.argv[1])
    images = [Path(p) for p in sys.argv[2:]]
    if not shutil.which("ffmpeg"):
        print("ffmpeg is required", file=sys.stderr)
        return 1
    jpegs = []
    with tempfile.TemporaryDirectory() as tmp:
        for n, img in enumerate(images):
            j = Path(tmp) / f"{n:04d}.jpg"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(img), "-q:v", "3", str(j)], check=True)
            jpegs.append(j.read_bytes())

    objs = []  # (body bytes)

    def add(body: bytes) -> int:
        objs.append(body)
        return len(objs)

    pages_id = None
    page_ids = []
    catalog_id = add(b"")  # placeholder 1
    pages_id = add(b"")  # placeholder 2
    for n, data in enumerate(jpegs):
        w, h = jpeg_size(data)
        scale = min(1.0, 960 / w)  # 960 pt wide pages: 13.3 in, like a 16:9 slide
        pw, ph = w * scale, h * scale
        img_id = add(b"<< /Type /XObject /Subtype /Image /Width %d /Height %d /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length %d >>\nstream\n" % (w, h, len(data)) + data + b"\nendstream")
        content = b"q %.2f 0 0 %.2f 0 0 cm /Im%d Do Q" % (pw, ph, n)
        content_id = add(b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream")
        page_id = add(b"<< /Type /Page /Parent %d 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /XObject << /Im%d %d 0 R >> >> /Contents %d 0 R >>" % (pages_id, pw, ph, n, img_id, content_id))
        page_ids.append(page_id)
    objs[catalog_id - 1] = b"<< /Type /Catalog /Pages %d 0 R >>" % pages_id
    objs[pages_id - 1] = b"<< /Type /Pages /Kids [%s] /Count %d >>" % (b" ".join(b"%d 0 R" % p for p in page_ids), len(page_ids))

    buf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = []
    for i, body in enumerate(objs, start=1):
        offsets.append(len(buf))
        buf += b"%d 0 obj\n" % i + body + b"\nendobj\n"
    xref = len(buf)
    buf += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)
    for off in offsets:
        buf += b"%010d 00000 n \n" % off
    buf += b"trailer\n<< /Size %d /Root %d 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objs) + 1, catalog_id, xref)
    out.write_bytes(bytes(buf))
    print(f"wrote {out} ({len(page_ids)} pages)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
