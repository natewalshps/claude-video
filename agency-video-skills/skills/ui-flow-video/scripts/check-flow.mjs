#!/usr/bin/env node
/**
 * Lint src/flow.json against the screens in src/screens.generated.json before rendering.
 *
 *   node scripts/check-flow.mjs            # from the project folder
 *
 * Errors (exit 1): unknown screens, unknown step types, missing first "show",
 * dismiss with nothing open, back with nothing to go back to.
 * Warnings: taps outside the screen, mixed export scales, long captions,
 * overlays never closed, zooms that are too strong, very fast pacing.
 * Pure Node, no dependencies, no network.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const flow = JSON.parse(fs.readFileSync(path.join(root, 'src/flow.json'), 'utf8'));
const screensPath = path.join(root, 'src/screens.generated.json');
const screens = fs.existsSync(screensPath) ? JSON.parse(fs.readFileSync(screensPath, 'utf8')) : {};

const SCREEN = {
  iphone: [393, 852],
  android: [412, 915],
  ipad: [820, 1180],
  macbook: [1440, 900],
  browser: [1440, 900],
  none: [393, 852],
};
const STEPS = new Set(['show', 'wait', 'scroll', 'tap', 'push', 'replace', 'back', 'open', 'dismiss', 'type', 'zoom', 'highlight', 'pointer']);
const KINDS = new Set(['sheet', 'drawer', 'modal', 'popover', 'toast', 'fullscreen']);

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

if (!Object.keys(screens).length) err('screens', 'no screens indexed. Put images in public/screens/ and run `npm run screens`.');
if (!Array.isArray(flow.scenes) || !flow.scenes.length) err('flow', '"scenes" must be a non-empty array');

(flow.scenes ?? []).forEach((scene, si) => {
  const sw = `scene ${si + 1}${scene.id ? ` (${scene.id})` : ''}`;
  if (scene.type === 'title') {
    if (!scene.title) err(sw, 'title scene needs "title"');
    return;
  }
  const dev = scene.device ?? {};
  if (!SCREEN[dev.type]) err(sw, `device.type must be one of ${Object.keys(SCREEN).join(', ')}`);
  const [vw, vh] = dev.screen ? [dev.screen.width, dev.screen.height] : (SCREEN[dev.type] ?? SCREEN.iphone);
  const steps = scene.steps ?? [];
  if (!steps.length) err(sw, 'no steps');
  if (steps[0] && steps[0].do !== 'show') err(`${sw} step 1`, 'the first step must be {"do":"show","screen":...}');

  let scale = typeof dev.exportScale === 'number' ? dev.exportScale : 0;
  const stack = [];
  let overlays = 0;
  const scroll = {};
  const contentH = (name) => (screens[name] ? screens[name].height / (scale || 1) : vh);

  steps.forEach((st, i) => {
    const w = `${sw} step ${i + 1} (${st.do})`;
    if (!STEPS.has(st.do)) return err(w, `unknown step type "${st.do}"`);
    if ('screen' in st && !screens[st.screen]) return err(w, `unknown screen "${st.screen}"`);
    const top = stack[stack.length - 1];

    if (['show', 'push', 'replace'].includes(st.do)) {
      const img = screens[st.screen];
      const k = img.width / vw;
      if (!scale) scale = k;
      else if (Math.abs(k - scale) > 0.02)
        warn(w, `"${st.screen}" is ${img.width}px wide = ${k.toFixed(2)}x of the ${vw}-unit screen, but the scene uses ${scale.toFixed(2)}x. Re-export at the same scale or it will look zoomed.`);
      if (st.do === 'show') stack.length = 0;
      if (st.do === 'replace') stack.pop();
      stack.push(st.screen);
      scroll[st.screen] = st.scroll ?? 0;
      overlays = 0;
    }
    if (st.do === 'back') {
      if (stack.length < 2) err(w, 'nothing to go back to');
      stack.pop();
      overlays = 0;
    }
    if (st.do === 'open') {
      if (!KINDS.has(st.kind)) err(w, `kind must be one of ${[...KINDS].join(', ')}`);
      if (st.kind !== 'toast' || st.autoDismiss === undefined) overlays++;
    }
    if (st.do === 'dismiss') {
      if (overlays <= 0) err(w, 'nothing open to dismiss');
      overlays = st.all ? 0 : overlays - 1;
    }
    if (st.do === 'scroll' && top) {
      const max = Math.max(0, contentH(top) - vh);
      if (max <= 0) warn(w, `"${top}" is not taller than the screen (${vh} units); nothing to scroll. Export the full-length frame.`);
      const target = st.to ?? (scroll[top] ?? 0) + (st.by ?? 0);
      if (target > max + 1) warn(w, `scroll target ${target} is past the end (${Math.round(max)}); it will stop at the end.`);
      scroll[top] = Math.max(0, Math.min(max, target));
    }
    if (['tap', 'type', 'highlight', 'zoom', 'pointer'].includes(st.do)) {
      const y = st.contentY !== undefined ? st.contentY - (scroll[top] ?? 0) : st.y;
      if (st.x !== undefined && (st.x < 0 || st.x > vw)) warn(w, `x=${st.x} is outside the ${vw}-unit screen`);
      if (y !== undefined && (y < 0 || y > vh))
        warn(w, `y=${Math.round(y)} (after scroll ${Math.round(scroll[top] ?? 0)}) is outside the ${vh}-unit screen; scroll first or check the coordinate.`);
    }
    if (st.do === 'zoom' && (st.scale < 1 || st.scale > 3)) warn(w, `zoom ${st.scale}: 1–2.2 reads best; above 3 the screenshot pixels show`);
    if (st.duration !== undefined && st.duration < 0.2 && !['wait'].includes(st.do)) warn(w, `duration ${st.duration}s is very fast; viewers will miss it`);
    const cap = st.caption;
    if (cap && typeof cap === 'object') {
      if ((cap.title ?? '').length > 42) warn(w, `caption title is ${cap.title.length} chars; keep it under ~40`);
      if ((cap.body ?? '').length > 110) warn(w, `caption body is ${cap.body.length} chars; keep it under ~110`);
    } else if (typeof cap === 'string' && cap.length > 110) warn(w, 'caption is long; keep it under ~110 chars');
  });
  if (overlays > 0) warn(sw, `${overlays} overlay(s) still open at the end of the scene`);
});

for (const m of warnings) console.log(`warning  ${m}`);
for (const m of errors) console.log(`ERROR    ${m}`);
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
