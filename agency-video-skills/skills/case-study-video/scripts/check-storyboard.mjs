#!/usr/bin/env node
/**
 * Lint src/storyboard.json before rendering.
 *
 *   node scripts/check-storyboard.mjs
 *
 * ERRORS (exit 1): unknown scene types, missing required fields, files that are not in public/,
 *   product scenes pointing at unknown screens, leftover placeholders (REPLACE, TODO, lorem).
 * Warnings: text too long to read in the time, too many items, stats without a source footnote,
 *   voiceover files not measured, runtime over 3 minutes.
 * Pure Node, no network.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const story = JSON.parse(fs.readFileSync(path.join(root, 'src/storyboard.json'), 'utf8'));
const screensFile = path.join(root, 'src/screens.generated.json');
const screens = fs.existsSync(screensFile) ? JSON.parse(fs.readFileSync(screensFile, 'utf8')) : {};
const errors = [];
const warnings = [];
const E = (w, m) => errors.push(`${w}: ${m}`);
const W = (w, m) => warnings.push(`${w}: ${m}`);
const exists = (rel) => rel && fs.existsSync(path.join(root, 'public', rel));
const words = (s) => (s ? s.trim().split(/\s+/).length : 0);

const REQUIRED = {
  title: ['title'],
  chapter: ['title'],
  statement: ['text'],
  bullets: ['title', 'items'],
  process: ['title', 'steps'],
  stats: ['items'],
  quote: ['text', 'author'],
  product: ['title', 'device'],
  image: ['src'],
  video: ['src'],
  beforeAfter: ['before', 'after'],
  chart: ['title', 'data'],
  logos: ['logos'],
  team: ['people'],
  end: ['title'],
};

const b = story.brand ?? {};
for (const k of ['background', 'text', 'accent']) if (!b[k]) E('brand', `"${k}" is required`);
for (const k of ['logo', 'clientLogo']) if (b[k] && !exists(b[k])) E('brand', `${k} file public/${b[k]} not found`);
for (const f of b.fonts ?? []) if (!exists(f.src)) E('brand', `font file public/${f.src} not found`);
if (story.music && !exists(story.music.src)) E('music', `public/${story.music.src} not found`);

const placeholder = /\b(REPLACE|TODO|TBD|lorem ipsum|XX+%?)\b/i;
let seconds = 0;
const fps = story.meta?.fps ?? 30;

(story.scenes ?? []).forEach((s, i) => {
  const w = `scene ${String(i + 1).padStart(2, '0')} (${s.type})`;
  if (!REQUIRED[s.type]) return E(w, `unknown type. Use one of: ${Object.keys(REQUIRED).join(', ')}`);
  for (const k of REQUIRED[s.type]) if (s[k] === undefined || s[k] === '' || (Array.isArray(s[k]) && !s[k].length)) E(w, `"${k}" is required`);
  const json = JSON.stringify(s);
  if (placeholder.test(json)) E(w, `contains a placeholder (${json.match(placeholder)[0]}) – fill in real content`);

  for (const k of ['src', 'before', 'after', 'image']) if (s[k] && !exists(s[k])) E(w, `${k}: public/${s[k]} not found`);
  for (const l of s.logos ?? []) if (!exists(l)) E(w, `logo public/${l} not found`);

  if (s.type === 'product') {
    const names = [...(s.screens ?? []), ...(s.steps ?? []).filter((st) => st.screen).map((st) => st.screen)];
    if (!s.screens?.length && !s.steps?.length) E(w, 'needs "screens" or "steps"');
    for (const n of names) if (!screens[n]) E(w, `unknown screen "${n}" (put it in public/screens and run npm run screens)`);
  }
  if (s.type === 'video' && s.duration === undefined) W(w, 'set "duration" to the part of the clip you want (default 6 s)');

  // readability
  const title = s.title ?? '';
  if (title.length > 60) W(w, `title is ${title.length} chars; aim for ≤ 60 (two short lines)`);
  if (s.type === 'statement' && s.text.length > 180) W(w, `statement is ${s.text.length} chars; one idea, ≤ 180 chars`);
  if (s.type === 'bullets') {
    if (s.items.length > 5) W(w, `${s.items.length} bullets; keep to 3–5 or split the scene`);
    s.items.forEach((it, k) => it.length > 70 && W(w, `bullet ${k + 1} is ${it.length} chars; ≤ 70 reads in time`));
  }
  if (s.type === 'process' && s.steps.length > 6) W(w, `${s.steps.length} steps; ≤ 6 fit across the frame`);
  if (s.type === 'stats') {
    if (s.items.length > 4) W(w, `${s.items.length} stats; ≤ 4 per scene`);
    if (!s.footnote) W(w, 'add a "footnote" with the source / timeframe of the numbers (clients will ask)');
  }
  if (s.type === 'chart' && !s.footnote) W(w, 'add a "footnote" with the data source');
  if (s.type === 'quote' && words(s.text) > 40) W(w, 'quote is long; trim to the sentence that matters');

  const vo = s.voiceover;
  if (vo?.src && !exists(vo.src)) E(w, `voiceover public/${vo.src} not found`);
  if (vo?.src && !vo.duration) W(w, 'voiceover not measured – run `npm run vo:measure` so the scene is long enough');
  if (vo?.src?.includes('scratch-')) W(w, 'uses a SCRATCH voiceover – replace before delivery');
  if (vo?.text && s.duration && words(vo.text) / 2.5 > s.duration) W(w, `voiceover (~${(words(vo.text) / 2.5).toFixed(1)} s) is longer than duration ${s.duration} s`);

  seconds += s.duration ?? (vo?.duration ? vo.duration + 1.2 : 4.5);
});

if (seconds > 180) W('storyboard', `about ${Math.round(seconds)} s long; deck-replacement videos work best at 90–180 s. Cut or split into chapters.`);

for (const m of warnings) console.log(`warning  ${m}`);
for (const m of errors) console.log(`ERROR    ${m}`);
console.log(`\n${story.scenes?.length ?? 0} scenes, ~${Math.round(seconds)} s rough estimate · ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
