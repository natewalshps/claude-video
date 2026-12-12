---
name: device-mockup-3d
description: Render a cinematic 3D device shot – a UI screen image or screen recording playing on a procedural phone, tablet or laptop – with a camera move (orbit, turntable, pull-back from the screen, tilt reveal, float, laptop lid opening) in Blender, locally, to MP4 or transparent WebM. Use as a hero/opening/closing shot inside a ui-flow-video or case-study-video, or for a product reveal. Triggers include 3D phone mockup, 3D device, laptop opening, orbit the phone, pull back from the screen, product hero shot, turntable, Blender mockup.
---

# 3D device mockup (Blender)

Remotion's CSS device frames (ui-flow-video, case-study-video) are flat and fast, and its `tilt` option
gives a 2.5D look. When a video needs one real 3D moment – the camera pulling out of the screen
to reveal the phone, a laptop lid opening on the dashboard – render that shot here and drop it into the
Remotion video as a `video` scene.

```
ui-flow-video  ──npm run render:screen-only──►  screen-only.mp4 ─┐
screens/*.png  ──────────────────────────────────────────────────┴► shot.json ─► device_scene.py ─► device.mp4 / .webm
                                                                                          └► case-study `video` scene
```

## Requirements (ask before installing)

- **Blender 4.2+ or 5.x** (`blender -b -P …`), or the `bpy` Python module (`pip install bpy`; the
  wheel needs the matching Python, e.g. bpy 5.x → Python 3.13). Both are large downloads.
- **ffmpeg** to encode the frames (otherwise PNG frames only).
- Render engine: **Cycles on CPU works everywhere but is slow** – roughly 5–8 s per frame at 1280×720
  with 24 samples on a cloud container, so a 4 s shot at 1080p ≈ 15–30 min. EEVEE is much faster but
  needs a GPU/display (it fails in headless containers without EGL/Vulkan). Use `--preview` first,
  and render final shots on a workstation or GPU machine when possible.

## Workflow

1. Make the screen content:
   - a moving screen: in a ui-flow-video project, `npm run render:screen-only` → `out/screen-only.mp4`
     (just the screen, no frame), or any screen recording;
   - a still: any exported screen PNG.
2. Copy an example spec from `examples/` next to the screen file and edit it (`references/shot-spec.md`).
3. Preview (3 stills at half size, few samples):
   ```bash
   blender -b -P <skill>/scripts/device_scene.py -- --spec shot.json --preview
   # or: python <skill>/scripts/device_scene.py --spec shot.json --preview
   ```
   Look at `out/<name>/preview-*.png`: framing, screen orientation, brightness, background.
4. Render: same command without `--preview` → `out/<name>/frames/*.png` + `device.mp4`
   (or `device.webm` with alpha when `background.transparent`). Split long renders with `--frames 1-60`.
5. Use it: copy into the Remotion project's `public/media/` and add
   `{"type": "video", "src": "media/device.mp4", "fit": "cover"}` (case-study), or play it before/after
   the flow in an edit. Transparent WebM composites over any Remotion background (`<OffthreadVideo transparent>`).

## Rules

- Devices are **generic and procedural** (rounded slab, island, laptop lid/base) – no Apple/Samsung
  models or trademarks are downloaded or reproduced. If a client needs an exact device model, use their
  licensed asset with Blender directly.
- Everything renders locally; nothing is uploaded or downloaded.
- Match `fps` with the Remotion project; match `background.color` to the brand background so the cut is invisible.
- Keep shots short (3–6 s). One 3D moment per video is usually enough.

## Files

- `scripts/device_scene.py` – the whole scene builder/renderer (one file, stdlib + bpy)
- `examples/phone-pull-back.json` · `laptop-open.json` · `phone-float-transparent.json` (+ `dashboard.png`)
- `references/shot-spec.md` – every spec field and shot
