#!/usr/bin/env node
/**
 * Deck-style outputs from the case-study video, so it can replace a presentation:
 *
 *   node scripts/leave-behind.mjs [out/case-study.mp4]
 *
 * 1. out/leave-behind/NN-<chapter>.png – one settled still per scene (no mid-animation frames)
 * 2. out/leave-behind.pdf             – those stills as a landscape PDF (send-ahead / leave-behind)
 * 3. out/chapters.txt                 – "0:00 Title" list (paste into a video description / player)
 * 4. out/chapters.ffmeta + <video>.chapters.mp4 – the MP4 with chapter markers, so presenters can
 *    jump between sections in QuickTime / VLC / most players (only if a rendered MP4 is given).
 *
 * Runs locally (Remotion renderer + ffmpeg + python3). Nothing is uploaded.
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.cwd();
const video = process.argv[2] ? path.resolve(process.argv[2]) : null;
const outDir = path.join(root, 'out');
const stillDir = path.join(outDir, 'leave-behind');
fs.rmSync(stillDir, {recursive: true, force: true});
fs.mkdirSync(stillDir, {recursive: true});

const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || null;
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), onProgress: () => {}});
const composition = await selectComposition({serveUrl, id: 'CaseStudy', browserExecutable});
const {fps} = composition;
const timeline = composition.props.timeline;
if (!timeline) throw new Error('timeline missing from composition props (calculateMetadata)');
const trans = Math.round(((composition.props.story.meta.transitionDuration ?? 0.5)) * fps);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'scene';
const stamp = (f) => {
  const s = Math.floor(f / fps);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const pngs = [];
for (const t of timeline) {
  // the moment after everything has animated in, before the exit / next transition
  const settle = t.from + Math.max(1, t.frames - trans - Math.round(0.45 * fps));
  const file = path.join(stillDir, `${String(t.index + 1).padStart(2, '0')}-${slug(t.chapter)}.png`);
  await renderStill({serveUrl, composition, frame: settle, output: file, browserExecutable, overwrite: true});
  pngs.push(file);
  console.log(`still  ${stamp(t.from)}  ${t.chapter}`);
}

// chapters: merge consecutive scenes with the same chapter name
const chapters = [];
for (const t of timeline) {
  if (!chapters.length || chapters[chapters.length - 1].title !== t.chapter) chapters.push({title: t.chapter, start: t.from});
}
const totalFrames = composition.durationInFrames;
fs.writeFileSync(path.join(outDir, 'chapters.txt'), chapters.map((c) => `${stamp(c.start)} ${c.title}`).join('\n') + '\n');
let meta = ';FFMETADATA1\n';
chapters.forEach((c, i) => {
  const end = i + 1 < chapters.length ? chapters[i + 1].start : totalFrames;
  meta += `[CHAPTER]\nTIMEBASE=1/${fps}\nSTART=${c.start}\nEND=${end - 1}\ntitle=${c.title.replace(/[=;#\\\n]/g, ' ')}\n`;
});
fs.writeFileSync(path.join(outDir, 'chapters.ffmeta'), meta);
console.log(`wrote out/chapters.txt (${chapters.length} chapters)`);

// PDF via the bundled stdlib-only converter
const pdf = path.join(outDir, 'leave-behind.pdf');
execFileSync('python3', [path.join(here, 'images-to-pdf.py'), pdf, ...pngs], {stdio: 'inherit'});

if (video && fs.existsSync(video)) {
  const target = video.replace(/\.mp4$/i, '') + '.chapters.mp4';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', path.join(outDir, 'chapters.ffmeta'), '-map_metadata', '1', '-map_chapters', '1', '-codec', 'copy', target], {stdio: 'inherit'});
  console.log(`wrote ${path.relative(root, target)} with chapter markers`);
} else if (video) {
  console.log(`(no video at ${video}; render first to get an MP4 with chapter markers)`);
}
