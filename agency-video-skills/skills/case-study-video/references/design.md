# Design and motion rules

Distilled from the bundles in this repo (video-motion-craft, claude-remotion-skill,
motion-design-skill, agent-video-toolkit video-design, claude-video-skills MOTION-STYLE – all MIT)
and adapted for agency case studies.

## Type (at 1920×1080; the template scales for other formats)

| role | size | weight |
|---|---|---|
| title scene | 118 px | 760 |
| chapter title | 96 px | 750 |
| statement | 62–78 px | 650 |
| scene title | 60–76 px | 740 |
| stat figure | 104 px | 780, tabular numbers |
| body / bullets | 34–40 px | 400 |
| labels / footnotes | 22–28 px | 400–650 |

Nothing below 22 px at 1080p. Two-line titles max. Left-aligned for content, centred for title/end.

## Colour

- 60/30/10: background / surface+text / accent.
- **One accent per scene**, on the one thing that matters (the 68%, the highlighted bar, the hero stat).
- Use the client's brand for the product, the agency's (or a neutral dark) for the frame around it –
  or the client's palette throughout if the video is co-branded. Decide once.
- Dark backgrounds flatter UI screenshots; light backgrounds suit print-like brands. Check contrast ≥ 4.5:1.

## Motion

- Every entrance animates 2 properties (opacity + position), springs without bounce for corporate tone
  (`damping 200`), ~0.6–0.8 s; stagger 3–6 frames between items.
- Exits are faster than entrances; every scene fades its content out over its last 0.3 s.
- Numbers count up with a slow spring and tabular figures so the width does not jitter.
- Anything on screen > 2 s gets a slow secondary motion (the background drifts; images Ken Burns).
- Transitions: fade by default; `slide`/`wipe` for energetic brands. Never mix styles in one video.
- No `Math.random()`, no CSS transitions/animations: Remotion renders frames independently.

## Layout

- Safe margins: 150 px sides, 110 px top/bottom at 1080p (template default).
- 9:16: readable content between y 250 and y 1536 at 1080×1920; captions below the device.
- Device mockups take ~50% width in 16:9 with the text beside them.

## What makes it look generated (avoid)

- Every scene the same layout (title + 3 cards). Vary: statement → process → product → stats.
- Gradient text, glowing borders on everything, emoji icons, stock "AI" imagery.
- More than one accent colour on screen. Centring every paragraph. Text over busy images without a scrim.
