# Motion and timing

Sources: Material 3 motion tokens, Apple HIG, and the motion rules collected in this repo's
`motion-design-skill-main` and `video-motion-craft-main` bundles (MIT).

## Curves used by the engine (`template/src/flow/timeline.ts` → `EASE`)

| name | cubic-bezier | used for |
|---|---|---|
| standard | (0.2, 0, 0, 1) | cursor travel, modal/popover in, crossfades |
| enter | (0.05, 0.7, 0.1, 1) | sheets, drawers, toasts, ripples (Material "emphasized decelerate") |
| exit | (0.3, 0, 0.8, 0.15) | anything leaving (fast start, no lingering) |
| ios | (0.32, 0.72, 0, 1) | push / back slide |
| inOut | (0.65, 0, 0.35, 1) | scroll, camera zoom |

Nothing is linear. Exits are shorter than entrances.

## Durations (UI reference → what we use in video)

| interaction | product UI | video default | why longer |
|---|---|---|---|
| button press | 120–180 ms | tap 0.9 s total | the viewer must see where the finger goes |
| modal | 300–400 ms | 0.4 s + 1.1 s hold | read the modal |
| page transition | 400–600 ms | 0.6 s + 0.9 s hold | land on the new screen |
| sheet | 300–500 ms | 0.5 s + 1.1 s hold | |

Rule of thumb: the first draft is usually a notch too fast. Reviewers read every word on screen.
Hold anything with text for ≥ 1 s, plus ~0.3 s per word for captions.

## Camera

- Zoom interpolates `1/scale` and the focus point together, so the point you zoom into stays still
  (no sideways "swim"; technique from agent-video-toolkit's Stage component, MIT).
- 1.4–2.0 reads well. Above ~2.5 the screenshot pixels show unless exported at 3x.
- Zoom in, hold 1–2 s on what matters, zoom back to 1 before the next navigation.

## Captions

- One idea per caption, title ≤ 40 chars, body ≤ 110.
- Change the caption on the step where its screen appears, not before.
- `captions: side` in 16:9 (presentations), `bottom` in 9:16 (social).

## Sound (optional)

No sounds are bundled (licensing). If the user supplies them: soft tap on taps, a quiet whoosh on
navigation, start the sound 2–3 frames before the visual, keep music ~ -18 LUFS under any voice.
