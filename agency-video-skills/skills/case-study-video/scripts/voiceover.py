#!/usr/bin/env python3
"""
Voiceover helpers for a case-study project. Everything runs on this machine.

    python3 scripts/voiceover.py script            # write out/vo-script.md for a voice actor / client review
    python3 scripts/voiceover.py scratch           # make SCRATCH voice files with the OS voice (macOS `say`
                                                   #   or `espeak-ng`), so timing can be reviewed before a real record
    python3 scripts/voiceover.py measure           # read each voiceover file's length into storyboard.json

Recorded VO: save one file per scene as public/vo/<NN>-<anything>.wav (NN = scene number, 01, 02 …),
or set "voiceover": {"src": "vo/whatever.wav"} yourself, then run `measure`.

No cloud text-to-speech is used. If you want a cloud voice (e.g. ElevenLabs), that sends the script
to a third party: decide that consciously, generate the files outside this script, drop them in public/vo/.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path.cwd()
STORY = ROOT / "src" / "storyboard.json"
VO_DIR = ROOT / "public" / "vo"


def load():
    return json.loads(STORY.read_text())


def save(data):
    STORY.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return round(float(out), 2)


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:30] or "scene"


def scene_name(sc: dict, i: int) -> str:
    return sc.get("id") or sc.get("title") or sc.get("text", "")[:30] or sc.get("type", "scene")


def cmd_script(data):
    out = ROOT / "out" / "vo-script.md"
    out.parent.mkdir(exist_ok=True)
    lines = [f"# Voiceover script – {data['meta'].get('title', '')}", ""]
    total_words = 0
    for i, sc in enumerate(data["scenes"], 1):
        vo = sc.get("voiceover") or {}
        if not vo.get("text"):
            continue
        words = len(vo["text"].split())
        total_words += words
        lines += [f"## {i:02d} · {scene_name(sc, i)}", "", vo["text"], "",
                  f"_{words} words ≈ {words / 2.5:.1f} s at 150 wpm · file: vo/{i:02d}-{slug(scene_name(sc, i))}.wav_", ""]
    lines += [f"**Total:** {total_words} words ≈ {total_words / 2.5:.0f} s"]
    out.write_text("\n".join(lines) + "\n")
    print(f"wrote {out.relative_to(ROOT)}")


def tts_command(engine: str, text: str, target: Path):
    if engine == "say":
        return ["say", "-o", str(target.with_suffix(".aiff")), text]
    if engine == "espeak":
        exe = shutil.which("espeak-ng") or shutil.which("espeak")
        return [exe, "-s", "160", "-w", str(target.with_suffix(".tmp.wav")), text]
    raise SystemExit(f"unknown engine {engine}")


def cmd_scratch(data, engine: str | None, force: bool):
    if engine is None:
        engine = "say" if shutil.which("say") else "espeak" if (shutil.which("espeak-ng") or shutil.which("espeak")) else None
    if engine is None:
        raise SystemExit("No local voice found. macOS has `say`; on Linux install espeak-ng. Or record VO and use `measure`.")
    VO_DIR.mkdir(parents=True, exist_ok=True)
    n = 0
    for i, sc in enumerate(data["scenes"], 1):
        vo = sc.get("voiceover") or {}
        if not vo.get("text") or (vo.get("src") and not force and not vo["src"].startswith("vo/scratch-")):
            continue
        target = VO_DIR / f"scratch-{i:02d}-{slug(scene_name(sc, i))}.wav"
        subprocess.run(tts_command(engine, vo["text"], target), check=True)
        tmp = target.with_suffix(".aiff") if engine == "say" else target.with_suffix(".tmp.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-ar", "48000", "-ac", "1", str(target)], check=True)
        tmp.unlink(missing_ok=True)
        vo["src"] = f"vo/{target.name}"
        vo["duration"] = duration(target)
        sc["voiceover"] = vo
        n += 1
        print(f"scratch {target.name}  {vo['duration']} s")
    save(data)
    print(f"{n} scratch file(s). They are placeholders for timing review – replace with recorded VO before delivery.")


def cmd_measure(data):
    files = {p.name[:2]: p for p in VO_DIR.glob("[0-9][0-9]-*.*")} if VO_DIR.exists() else {}
    for i, sc in enumerate(data["scenes"], 1):
        vo = sc.get("voiceover") or {}
        if not vo.get("src") and f"{i:02d}" in files:
            vo["src"] = f"vo/{files[f'{i:02d}'].name}"
        if vo.get("src"):
            p = ROOT / "public" / vo["src"]
            if not p.exists():
                print(f"scene {i:02d}: missing {vo['src']}", file=sys.stderr)
                continue
            vo["duration"] = duration(p)
            sc["voiceover"] = vo
            print(f"scene {i:02d}: {vo['src']}  {vo['duration']} s")
    save(data)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["script", "scratch", "measure"])
    ap.add_argument("--engine", choices=["say", "espeak"], default=None)
    ap.add_argument("--force", action="store_true", help="scratch: overwrite scenes that already have a src")
    a = ap.parse_args()
    if not shutil.which("ffprobe"):
        raise SystemExit("ffmpeg/ffprobe is required")
    data = load()
    {"script": lambda: cmd_script(data), "scratch": lambda: cmd_scratch(data, a.engine, a.force), "measure": lambda: cmd_measure(data)}[a.command]()


if __name__ == "__main__":
    main()
