# agency-video-skills

A Claude Code plugin with three skills for agency video work. Everything renders locally. No
script uploads files, calls a cloud API or sends telemetry.

| skill | makes | engine | typical time |
|---|---|---|---|
| [`case-study-video`](skills/case-study-video/SKILL.md) | 1–3 min deck-replacement video: challenge → approach → product → results, plus PDF leave-behind and chapters | Remotion | 1–3 h to first draft |
| [`ui-flow-video`](skills/ui-flow-video/SKILL.md) | UI screens or Figma frames animated in iPhone/Android/iPad/MacBook/browser frames: scrolling, taps, push/back, sheets, drawers, modals, toasts, typing, zoom, highlights | Remotion | 30–90 min |
| [`device-mockup-3d`](skills/device-mockup-3d/SKILL.md) | 3–6 s 3D hero shot of a screen or video on a procedural phone/tablet/laptop (orbit, pull-back, lid opening…) | Blender (Cycles) | minutes to preview, 15–60 min to render on CPU |

They share one engine: `case-study-video`'s `product` scene is the `ui-flow-video` engine, and the
`ui-flow-video` `ScreenOnly` render feeds `device-mockup-3d`.

## Install

From a clone of this repo:

```bash
claude plugin marketplace add ./
```

```bash
claude plugin install agency-video-skills@claude-video
```

Or copy a skill folder into `~/.claude/skills/` (personal) or `<project>/.claude/skills/` (project).

## Requirements

- Node 20+ and npm (Remotion 4.0.549, React 19, pinned exact versions in each `template/package.json`)
- Remotion downloads a headless Chrome on first render unless `REMOTION_BROWSER_EXECUTABLE` points to one
- ffmpeg (contact sheets, PDF leave-behind, chapters, Blender encodes)
- Python 3 (stdlib only for the helper scripts)
- Optional: Blender 4.2+/5.x or `pip install bpy` for `device-mockup-3d`; `say` (macOS) or `espeak-ng` for scratch voiceover

## Quick start

```bash
bash skills/ui-flow-video/scripts/new-project.sh ~/videos/acme-app-flow
```

```bash
cd ~/videos/acme-app-flow && npm install && npm run check && npm run stills && npm run render
```

```bash
bash skills/case-study-video/scripts/new-project.sh ~/videos/acme-case-study
```

Each template ships a working fictional example ("Harvest" grocery app, "Northwind" client), so you can
render something before adding real material. Replace all example content before sharing.

## Maintaining

- The flow engine lives in `skills/ui-flow-video/template/src/flow/`. After changing it, run
  `bash tools/sync-shared.sh` to copy it (and the shared scripts) into `case-study-video`.
- Keep versions pinned. Upgrade Remotion with `npx remotion upgrade` in a test project, then update both templates.

## Licences and credits

- This plugin: MIT (repo LICENSE).
- **Remotion is not MIT**: free for individuals and companies of up to 3 people; larger companies need a
  Remotion Company License (https://www.remotion.dev/license). Check this before client work.
- Ideas and techniques adapted (no code copied verbatim unless noted) from MIT-licensed bundles in this
  repo: agent-video-toolkit (camera zoom maths from its Stage component, video-design rules,
  playwright/synthetic-ui-demo approach, Blender device-shot idea), product-launch-video (storyboard-first
  workflow), video-motion-craft, claude-remotion-skill, motion-design-skill (easing/motion rules),
  claude-video-skills (motion style), agent-skills (Remotion best practices).
- The example screens, logos and brand are fictional and made for this repo.
