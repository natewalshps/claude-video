#!/usr/bin/env node
/**
 * Render single frames without rendering the whole video: the fast review loop.
 *
 *   node scripts/stills.mjs 2.5 7 12.25              # seconds, composition UIFlow
 *   node scripts/stills.mjs --every 2                 # one still every 2 s
 *   node scripts/stills.mjs --comp ScreenOnly 1 3
 *   node scripts/stills.mjs --scale 0.5 --every 1     # half-size, faster
 *
 * Writes out/stills/<comp>-<seconds>s.png and prints the paths. Bundles once,
 * renders locally in headless Chrome; nothing leaves the machine.
 * Set REMOTION_BROWSER_EXECUTABLE to reuse an installed Chrome/Chromium.
 */
import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const args = process.argv.slice(2);
let comp = process.env.STILLS_COMP || 'UIFlow';
let every = 0;
let scale = 1;
const times = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--comp') comp = args[++i];
  else if (a === '--every') every = Number(args[++i]);
  else if (a === '--scale') scale = Number(args[++i]);
  else if (a === '--help' || a === '-h') {
    console.log('usage: node scripts/stills.mjs [--comp ID] [--scale S] [--every SECONDS | t1 t2 ...]');
    process.exit(0);
  } else times.push(Number(a));
}

const root = process.cwd();
const entry = path.join(root, 'src', 'index.ts');
const outDir = path.join(root, 'out', 'stills');
fs.mkdirSync(outDir, {recursive: true});

const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
const serveUrl = await bundle({entryPoint: entry, onProgress: () => {}});
const composition = await selectComposition({serveUrl, id: comp, browserExecutable});
const {fps, durationInFrames} = composition;

let list = times;
if (every > 0) {
  list = [];
  for (let t = 0; t < durationInFrames / fps; t += every) list.push(Number(t.toFixed(3)));
}
if (!list.length) list = [0, (durationInFrames / fps) / 2];

for (const t of list) {
  const frame = Math.min(durationInFrames - 1, Math.max(0, Math.round(t * fps)));
  const output = path.join(outDir, `${comp}-${t}s.png`);
  await renderStill({serveUrl, composition, frame, output, scale, browserExecutable, overwrite: true});
  console.log(`${output}  (frame ${frame})`);
}
console.log(`${comp}: ${(durationInFrames / fps).toFixed(2)} s at ${fps} fps, ${composition.width}x${composition.height}`);
