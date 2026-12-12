# Review checklist

Run `npm run leave-behind` (one settled still per scene) and open every PNG in
`out/leave-behind/`; for motion, `node scripts/stills.mjs --comp CaseStudy --scale 0.5 --every 1`.

**Truth and approvals**
- [ ] Every stat, quote, logo, screen and name comes from the user's material; nothing invented.
- [ ] Each stat/chart has a source + timeframe footnote.
- [ ] Client and partner logos are approved for this use. Quotes approved by the person quoted.
- [ ] No placeholders left (`npm run check` catches REPLACE/TODO/lorem/XX).
- [ ] No personal data in product screens.

**Story**
- [ ] The problem is clear within 15 s; the product appears by ~40% of the runtime.
- [ ] Every claim is followed by proof.
- [ ] Ends with what happens next (CTA / phase two), not just "thank you".

**Readability**
- [ ] Each scene readable in its time (read it aloud slowly while watching; it should finish first).
- [ ] One accent per scene; contrast OK; no text under 22 px at 1080p.
- [ ] Subtitles (if on) don't cover content; VO and on-screen text agree.

**Product scenes**
- [ ] Taps land on controls; overlays open where they should (see ui-flow-video's checklist).

**Technical**
- [ ] `npm run check`: 0 errors; scratch VO replaced before delivery.
- [ ] Audio: voice clear, music ducked (≈ -14 LUFS integrated if publishing online:
      `ffmpeg -i out/case-study.mp4 -af ebur128 -f null -`).
- [ ] Remotion licence covered for the company.
- [ ] Deliverables: MP4, chapters MP4, leave-behind PDF, chapters.txt.
