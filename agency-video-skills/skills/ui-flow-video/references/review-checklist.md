# Review checklist (run on stills before the full render, and on the final contact sheet)

Render: `node scripts/stills.mjs --scale 0.5 --every 1` and open the PNGs. For each problem, note the
second and fix the step, then re-render only those seconds.

**Accuracy**
- [ ] Every tap/click lands on a real control (check the still at the tap's press moment).
- [ ] Every screen shown is one the user supplied; no invented UI, labels or data.
- [ ] Order matches the real product flow (ask if unsure).
- [ ] No real personal data (names, emails, card numbers) visible.

**Readability**
- [ ] Caption on screen at the same time as the screen it describes.
- [ ] Each caption stays ≥ 1.5 s; titles ≤ 40 chars.
- [ ] Zoomed shots hold long enough to read (≥ 1 s at full zoom).
- [ ] In 9:16, nothing important in the top 250 px or bottom 380 px (platform UI covers it).

**Motion**
- [ ] No jumps: scroll positions continuous, overlays close before / with navigation.
- [ ] Pinned headers/tab bars do not scroll away (`fixedTop`/`fixedBottom` set).
- [ ] Typed text sits inside the field and the placeholder is hidden (`mask`).
- [ ] Pace: no step under 0.3 s; end holds ≥ 1 s on the last screen.

**Technical**
- [ ] `npm run check` shows 0 errors.
- [ ] All screens share one export scale per scene.
- [ ] Final contact sheet (`bash scripts/contact-sheet.sh out/ui-flow.mp4 1.5 5`) reviewed.
