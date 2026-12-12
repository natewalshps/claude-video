---
name: ui-flow-video
description: Turn still UI screens (Figma frame exports, PNG/JPG screenshots, or frames pulled with the Figma MCP) into a product walkthrough video inside an iPhone, Android, iPad, MacBook or browser mockup – scrolling long screens, taps and clicks with ripples, push/back navigation, bottom sheets, drawers, modals, popovers, toasts, typing, zooms and highlights, with captions. Rendered locally with Remotion from a JSON flow spec. Use for prototype walkthroughs, app demos, feature explainers, "how it works" clips, App Store / social previews, and the product section of a case-study video. Triggers include UI video, prototype video, Figma to video, screens to video, app walkthrough, device mockup video, click-through video, scroll animation, modal / drawer / bottom sheet animation, phone mockup, MacBook mockup.
---

# UI flow video

Build a walkthrough video from **still screens** + a **flow spec** (`src/flow.json`). The engine
(`template/src/flow/`) is a pure function of the frame, so every frame renders deterministically and
you can render any single moment for review.

```
screens (PNG/JPG)  ──►  public/screens/  ──►  npm run screens  ──►  src/screens.generated.json
                                                                   │
src/flow.json (device, steps, captions)  ──────────────────────────┴──►  Remotion  ──►  out/ui-flow.mp4
```

## Before you start: what to confirm with the user (one short message)

1. **Screens**: where they are (folder, Figma link, attachments) and which flow to show, in order.
2. **Device + format**: iPhone / Android / iPad / MacBook / browser; 16:9 (presentations), 9:16 (social), 1:1 or 4:5.
3. **Captions**: side panel (16:9), below (9:16), or none; the brand colours / font.
4. **Confidentiality**: are the screens client-confidential? (Everything renders locally; just do not paste them
   into any third-party service.) Replace real customer data in screenshots with sample data.

Then work without further questions until you have a draft to show. Ask before installing anything
(`npm install` downloads Remotion + React from npm; Remotion downloads a headless Chrome on first
render unless `REMOTION_BROWSER_EXECUTABLE` points at an installed Chrome/Chromium).

## Workflow

1. **Create the project** (copies files only):
   `bash <this-skill>/scripts/new-project.sh ./<name>` (`--empty` to drop the example "Harvest" app).
2. **Get the screens in** – see `references/inputs.md`:
   - Figma: export frames as PNG at 2x or 3x (same scale for every frame), long frames at full height;
     export sheets / modals / drawers as their own frames or crop them from an "open" state frame.
   - With the Figma MCP connected: `get_metadata` gives frame sizes and child positions (= tap coordinates),
     `get_screenshot` gives images. Put them in `public/screens/`.
   - `npm run screens` (or `python3 scripts/prepare-screens.py --import ~/Downloads/export --screen-width 393`)
     indexes them and prints each image's design size.
3. **Look at every screen** (Read the PNGs) and note coordinates of what you will tap: x/y in the frame's
   **1x design units** (Figma coordinates). For long screens note `contentY` (position on the full frame).
4. **Write `src/flow.json`** – spec in `references/flow-spec.md`. Pattern per interaction:
   `tap` the control → the result (`push`, `open`, `replace`, `type`, `scroll`) → hold so it can be read.
   Put a `caption` on the step where each idea starts (title ≤ 40 chars, body ≤ 110).
5. **Lint**: `npm run check` – fixes unknown screens, taps outside the screen, mixed export scales, unclosed overlays.
6. **Review stills before the full render** (fast): `node scripts/stills.mjs --scale 0.5 --every 1.5`
   or exact moments `node scripts/stills.mjs 3.2 7.9`. **Open the PNGs and look**: does each tap land on the
   control? Is the caption on screen when its screen is? Use `references/review-checklist.md`.
7. **Render**: `npm run render:draft` (half size) → show the user → `npm run render`.
   `bash scripts/contact-sheet.sh out/ui-flow.mp4 1.5 5` gives a one-image overview to check and to share.
8. Optional:
   - **3D device shot**: `npm run render:screen-only` renders just the screen as a video, which the
     `device-mockup-3d` skill maps onto a Blender phone/laptop.
   - **Inside a case study**: the `case-study-video` skill's `product` scene accepts the same `steps`.

## The step vocabulary (summary)

| step | what it does | key fields |
|---|---|---|
| `show` | first screen of a scene (fades in) | `screen` |
| `scroll` | eased scroll; finger swipe on touch devices | `to` or `by` (design units) |
| `tap` | finger dot or cursor + press + ripple | `x`, `y` or `contentY`, `long` |
| `push` / `back` | navigate forward / back | `screen`, `transition`: slide · fade · fadeThrough · slideUp · none |
| `replace` | swap the current screen (tab switch, toggled state) | `screen`, `transition`: crossfade · none |
| `open` | overlay: `sheet` · `drawer` · `modal` · `popover` · `toast` · `fullscreen` | `screen`, `crop`, `at`, `from`, `scrim`, `autoDismiss` |
| `dismiss` | close the top overlay (or `all`) | |
| `type` | types text into a field, with caret | `text`, `x`, `y`, `fontSize`, `color`, `mask` |
| `zoom` | camera push-in on a point; `scale: 1` returns | `scale`, `x`, `y` |
| `highlight` | spotlight a region with optional label | `x`, `y`, `w`, `h`, `label` |
| `pointer` | move the cursor without clicking | `x`, `y` |
| `wait` | hold | `duration` |

Every step also takes `duration`, `hold`, `caption`, `sfx`, `note`. Defaults are deliberately a
notch slow (client reviewers read everything); use `meta.pace` (e.g. 0.85) to speed up globally.

## Rules that keep these videos credible

- **Never invent UI.** Only show screens the user supplied. If a state is missing (pressed button,
  filled form, sheet open), ask for it or use `type`/`highlight`/`replace` – do not draw fake UI.
- **Coordinates are design units** (1x). A 3x export of a 393-wide iPhone frame is 1179 px; tap at the
  Figma position, not the pixel position. Keep one export scale per scene (`npm run check` warns).
- **Human speed**: ~0.9 s per tap, 0.5–0.6 s per navigation, ≥1 s hold on the result. One idea per caption.
- **Taps land on controls** – verify on stills at the tap frame, every time you change coordinates.
- **Fixed headers / tab bars**: set `screenOptions.<screen>.fixedTop` / `fixedBottom` so they stay
  pinned while the body scrolls.
- **Device frames are generic drawings** (no manufacturer artwork). For pixel-exact marketing frames,
  pass `device.frameImage` with frame art you are licensed to use (e.g. from the platform's design resources).
- **Sound**: none by default. `sfx` per step takes a file in `public/` that you have rights to.
- **Licensing**: Remotion is free for individuals and companies of up to 3 people; larger companies need
  a Remotion Company License (remotion.pro). An agency must check this before client work.

## Files

- `template/` – the Remotion project (`src/flow/` engine, `src/flow.json` example, `public/screens/` example screens)
- `scripts/new-project.sh` – copy the template into a new project
- `scripts/prepare-screens.py` – index / import screens (stdlib only)
- `scripts/check-flow.mjs` – lint the flow
- `scripts/stills.mjs` – render chosen frames (bundles once; fast review loop)
- `scripts/contact-sheet.sh` – tile a rendered video into one image (ffmpeg)
- `scripts/make-sample-screens.mjs` – regenerates the fictional example screens (optional, needs Playwright)
- `references/flow-spec.md` – every field, with examples
- `references/inputs.md` – getting screens and coordinates out of Figma, screenshots, websites
- `references/motion.md` – timing and easing values used, and how to tune them
- `references/review-checklist.md` – what to check on stills and the final render
