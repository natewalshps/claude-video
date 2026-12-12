---
name: case-study-video
description: Make an agency case-study video that replaces a presentation deck – the client's challenge, our approach, the digital product we built (real screens in device mockups with scrolling, taps, sheets and modals) and the results (animated stats, charts, quotes) – as a branded, narrated or silent motion-graphics video, plus a PDF leave-behind and chapter markers. Rendered locally with Remotion from a JSON storyboard. Use for client case studies, credentials / capabilities videos, pitch follow-ups, project wrap-ups, QBR and award-entry videos, and any "turn this deck into a video" request. Triggers include case study video, deck to video, replace the presentation, credentials video, project showcase, results video, award entry video, client story.
---

# Case-study video

A case-study video is a deck that plays itself: one idea per scene, motion only where it helps the
argument, and the product shown working. This skill turns a storyboard (`src/storyboard.json`) into
that video, and produces the deck-like extras people still expect: a PDF of the key frames and
chapter markers for presenters.

```
brief / deck / notes ─► narrative (references/narrative.md) ─► storyboard.json ─► check ─► stills ─► render
                                                     screens ─► public/screens + npm run screens ┘        └► leave-behind PDF + chapters
```

## Before you start: confirm with the user (one message)

1. **Source material**: the deck, brief, results, quotes, screens, brand guide. Which numbers are
   approved for external use? (Never invent metrics, quotes, client names or logos.)
2. **Audience and use**: presented live (silent, presenter talks) / sent ahead (needs voiceover or subtitles) / social cut.
3. **Length**: 60–120 s is the sweet spot; ≤ 3 min. Format 16:9 unless told otherwise.
4. **Brand**: colours, fonts (local font files), agency and client logos; client approval status of each asset.
5. **Voice**: none, scratch (local OS voice for timing), or recorded VO files.

Then build a first full draft without more questions. Ask before installing anything (`npm install`
fetches Remotion/React; Remotion downloads a headless Chrome on first render unless
`REMOTION_BROWSER_EXECUTABLE` is set).

## Workflow

1. `bash <this-skill>/scripts/new-project.sh ./<client>-case-study` (`--empty` for a blank skeleton).
2. **Write the narrative first** (in chat or a `narrative.md`): pick a structure from
   `references/narrative.md`, write one sentence per scene, mark where the product appears and which
   proof (stat / quote / chart) supports each claim. Show it to the user if they want to approve the story before visuals.
3. **Assets**: brand to `public/brand/`, screens to `public/screens/` (`npm run screens`), photos /
   clips to `public/media/`, partner logos to `public/logos/`, fonts to `public/fonts/`.
4. **Storyboard**: fill `src/storyboard.json` – scene types in `references/storyboard-spec.md`. For the
   product scenes use `screens` + `mode` for a quick cycle/scroll, or `steps` (the `ui-flow-video` step
   language) for real interactions.
5. **Voice (optional)**: `npm run vo:scratch` (local `say` / `espeak-ng`), or drop recorded files in
   `public/vo/01-*.wav …` and `npm run vo:measure`. Scenes stretch to fit their voiceover.
   `python3 scripts/voiceover.py script` writes a script for a voice actor or client sign-off.
6. `npm run check` → 0 errors.
7. **Review on stills**: `npm run leave-behind` renders one settled frame per scene (and the PDF) – the
   fastest way to see the whole video. Open the PNGs in `out/leave-behind/` and go through
   `references/review-checklist.md`. Fix, repeat. For motion problems use `node scripts/stills.mjs --comp CaseStudy <seconds>`.
8. **Render** `npm run render:draft` → share with the user → `npm run render`.
9. **Deliver**: `out/case-study.mp4`, `npm run leave-behind` → `out/leave-behind.pdf`, `out/chapters.txt`,
   and `out/case-study.chapters.mp4` (same video with chapter markers so a presenter can jump between sections).

## Scene types

`title` · `chapter` · `statement` (kinetic sentence with highlighted words) · `bullets` · `process`
(timeline of phases) · `stats` (count-up cards) · `chart` (bars) · `quote` · `product` (device mockup,
reusing the ui-flow engine) · `image` (Ken Burns) · `video` (screen recording or a Blender render) ·
`beforeAfter` (wipe) · `logos` · `team` · `end`. All take `duration`, `voiceover`, `chapter`, `notes`.

## Rules

- **Truth first**: every number, quote, logo and screen comes from the user's material. Stats get a
  `footnote` with source/timeframe. Mark fictional placeholders and never ship them.
- **One idea per scene**, one accent colour per scene, ≤ 5 bullets, ≤ 4 stats, titles ≤ 60 chars.
- **Show the product working** rather than describing it: at least one `product` scene with real steps.
- **Pace for reading**: defaults allow ~0.3 s per word; when presenting live, set `meta.pace` 1.1–1.2.
- **Client confidentiality**: render locally; do not send client material to third-party AI/TTS
  services unless the user explicitly decides to. `meta.confidential` adds a corner label.
- **Music/VO rights**: only files the user has rights to. No music is bundled.
- **Remotion licence**: free for individuals and companies with up to 3 people; agencies need a
  Remotion Company License (remotion.pro) – flag this to the user before production use.

## Files

- `template/` – Remotion project: `src/story/` (scenes, timing, composition), `src/flow/` (device/UI engine shared with ui-flow-video), `src/storyboard.json` (fictional example), `public/` (example assets)
- `scripts/new-project.sh` · `check-storyboard.mjs` · `voiceover.py` · `leave-behind.mjs` (+ `images-to-pdf.py`) · `stills.mjs` · `contact-sheet.sh` · `prepare-screens.py`
- `references/narrative.md` – story structures that replace decks, scene-by-scene
- `references/storyboard-spec.md` – every scene type and field
- `references/design.md` – type, colour, layout and motion rules
- `references/review-checklist.md` – what to check before sending
