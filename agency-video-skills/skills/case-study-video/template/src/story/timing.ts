import {compileScene} from '../flow/timeline';
import type {FlowSceneSpec, ScreensManifest, Step, Theme} from '../flow/types';
import type {Brand, ProductScene, StoryScene, Storyboard, TimelineEntry} from './types';

export const FORMATS = {
  '16:9': {width: 1920, height: 1080},
  '9:16': {width: 1080, height: 1920},
  '1:1': {width: 1080, height: 1080},
  '4:5': {width: 1080, height: 1350},
} as const;

export const themeFromBrand = (b: Brand): Theme => ({
  background: b.background,
  background2: b.background2,
  text: b.text,
  mutedText: b.mutedText,
  accent: b.accent,
  fontFamily: b.fontFamily,
  fonts: b.fonts,
  finish: b.finish,
});

/** Reading-time based defaults (≈0.3 s per word + entrance), "one notch slower" than feels necessary. */
const words = (s?: string) => (s ? s.trim().split(/\s+/).length : 0);

export const defaultSeconds = (s: StoryScene): number => {
  switch (s.type) {
    case 'title':
      return 4;
    case 'chapter':
      return 2.6;
    case 'statement':
      return Math.max(4, 1.6 + words(s.text) * 0.32);
    case 'bullets':
      return 2 + s.items.length * 1.3 + words(s.items.join(' ')) * 0.12;
    case 'process':
      return 2 + s.steps.length * 1.4;
    case 'stats':
      return 3 + s.items.length * 1.0;
    case 'quote':
      return Math.max(5, 2 + words(s.text) * 0.33);
    case 'product':
      return 6;
    case 'image':
      return 4.5;
    case 'video':
      return 6;
    case 'beforeAfter':
      return 5.5;
    case 'chart':
      return 3 + s.data.length * 0.5;
    case 'logos':
      return 3.5 + s.logos.length * 0.15;
    case 'team':
      return 3 + s.people.length * 0.4;
    case 'end':
      return 4.5;
  }
};

/** A product scene becomes a ui-flow scene with the text as its caption. */
export const productToFlow = (s: ProductScene, pace: number): FlowSceneSpec => {
  const caption = {title: s.title, body: s.body};
  let steps: Step[];
  if (s.steps?.length) {
    steps = s.steps.map((st, i) => (i === 0 && st.caption === undefined ? {...st, caption} : st));
  } else {
    const list = s.screens ?? [];
    if (!list.length) throw new Error(`product scene "${s.title}" needs "screens" or "steps"`);
    if ((s.mode ?? (list.length === 1 ? 'scroll' : 'cycle')) === 'scroll') {
      steps = [
        {do: 'show', screen: list[0], caption, hold: 1.2 * pace},
        {do: 'scroll', to: 99999, duration: 3.2 * pace, hold: 1 * pace},
      ];
    } else {
      steps = [{do: 'show', screen: list[0], caption, hold: 1.8 * pace}];
      for (const name of list.slice(1)) steps.push({do: 'replace', screen: name, transition: 'crossfade', duration: 0.5, hold: 1.8 * pace});
    }
  }
  return {
    type: 'flow',
    device: {entrance: 'rise', ...s.device},
    captions: 'side',
    deviceSide: s.deviceSide ?? 'right',
    stepCounter: false,
    screenOptions: s.screenOptions,
    steps,
  };
};

export const chapterName = (s: StoryScene, i: number): string => {
  if (s.chapter) return s.chapter;
  switch (s.type) {
    case 'title':
    case 'chapter':
    case 'bullets':
    case 'process':
    case 'product':
    case 'chart':
    case 'end':
      return s.title;
    case 'statement':
      return s.eyebrow ?? s.text.split(/[.!?]/)[0].slice(0, 60);
    case 'stats':
      return s.title ?? 'Results';
    case 'quote':
      return `Quote – ${s.author}`;
    case 'beforeAfter':
      return s.title ?? 'Before / after';
    case 'logos':
      return s.title ?? 'Partners';
    case 'team':
      return s.title ?? 'Team';
    default:
      return `Scene ${i + 1}`;
  }
};

export const buildTimeline = (story: Storyboard, screens: ScreensManifest) => {
  const fps = story.meta.fps ?? 30;
  const pace = story.meta.pace ?? 1;
  const trans = story.meta.transition === 'none' ? 0 : Math.round((story.meta.transitionDuration ?? 0.5) * fps);
  let at = 0;
  const entries: TimelineEntry[] = story.scenes.map((s, index) => {
    let secs = s.duration ?? defaultSeconds(s) * pace;
    if (s.type === 'product' && s.duration === undefined) {
      const c = compileScene(productToFlow(s, pace), screens, fps, 1);
      secs = c.durationInFrames / fps + 0.6;
    }
    const vo = s.voiceover;
    if (vo?.duration) secs = Math.max(secs, (vo.delay ?? 0.4) + vo.duration + 0.8);
    const frames = Math.max(trans + 2, Math.round(secs * fps));
    const from = at;
    at += frames - trans;
    return {index, type: s.type, chapter: chapterName(s, index), from, frames};
  });
  const total = Math.max(1, at + trans);
  const size = FORMATS[story.meta.format ?? '16:9'];
  return {fps, trans, entries, total, ...size};
};
