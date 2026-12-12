/**
 * Storyboard spec for a case-study video. Claude edits src/storyboard.json;
 * the components render it. Times are in SECONDS.
 */
import type {DeviceSpec, FlowSceneSpec, ScreenOptions, Step} from '../flow/types';

export type Brand = {
  background: string;
  background2?: string;
  /** card / panel colour */
  surface?: string;
  text: string;
  mutedText?: string;
  /** the ONE hero colour. Use it for one thing per scene. */
  accent: string;
  /** optional second colour for charts */
  accent2?: string;
  fontFamily?: string;
  /** local font files in public/ (no web fonts are fetched) */
  fonts?: {family: string; src: string; weight?: string | number; style?: string}[];
  /** agency logo in public/ (SVG or PNG) */
  logo?: string;
  /** client logo in public/ */
  clientLogo?: string;
  /** grain + vignette */
  finish?: boolean;
};

export type Voiceover = {
  /** audio file in public/, e.g. "vo/02-problem.wav" */
  src?: string;
  /** the script for this scene (used for subtitles, scratch VO and review) */
  text?: string;
  /** seconds; written by `npm run vo:measure` */
  duration?: number;
  /** seconds into the scene before the voice starts */
  delay?: number;
};

type Base = {
  id?: string;
  /** seconds on screen; defaults per type, stretched to fit the voiceover */
  duration?: number;
  voiceover?: Voiceover;
  /** chapter name for MP4 chapters / the leave-behind PDF; defaults from the scene */
  chapter?: string;
  /** presenter / reviewer notes, ignored by the renderer */
  notes?: string;
};

export type TitleScene = Base & {type: 'title'; eyebrow?: string; title: string; subtitle?: string; date?: string};
export type ChapterScene = Base & {type: 'chapter'; number?: string | number; title: string; kicker?: string};
export type StatementScene = Base & {
  type: 'statement';
  eyebrow?: string;
  text: string;
  /** words or phrases from `text` to colour with the accent */
  highlight?: string[];
};
export type BulletsScene = Base & {type: 'bullets'; eyebrow?: string; title: string; items: string[]};
export type ProcessScene = Base & {
  type: 'process';
  eyebrow?: string;
  title: string;
  steps: {label: string; detail?: string}[];
};
export type StatsScene = Base & {
  type: 'stats';
  eyebrow?: string;
  title?: string;
  items: {value: number; prefix?: string; suffix?: string; decimals?: number; label: string}[];
  /** small print under the numbers: source, timeframe */
  footnote?: string;
};
export type QuoteScene = Base & {type: 'quote'; text: string; author: string; role?: string; image?: string};
export type ProductScene = Base & {
  type: 'product';
  eyebrow?: string;
  title: string;
  body?: string;
  device: DeviceSpec;
  /** device on the left or right of the text */
  deviceSide?: 'left' | 'right';
  /** quick mode: screen names to show in turn (crossfade) – or one long screen to scroll */
  screens?: string[];
  mode?: 'cycle' | 'scroll';
  /** full control: ui-flow steps (same language as the ui-flow-video skill) */
  steps?: Step[];
  screenOptions?: Record<string, ScreenOptions>;
};
export type ImageScene = Base & {type: 'image'; src: string; caption?: string; eyebrow?: string; kenBurns?: boolean};
export type VideoScene = Base & {
  type: 'video';
  src: string;
  caption?: string;
  /** seconds into the clip to start */
  start?: number;
  muted?: boolean;
  fit?: 'cover' | 'contain';
};
export type BeforeAfterScene = Base & {
  type: 'beforeAfter';
  title?: string;
  before: string;
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
};
export type ChartScene = Base & {
  type: 'chart';
  eyebrow?: string;
  title: string;
  data: {label: string; value: number}[];
  unit?: string;
  /** label of the bar to draw in the accent colour (others are muted) */
  highlight?: string;
  footnote?: string;
};
export type LogosScene = Base & {type: 'logos'; title?: string; logos: string[]};
export type TeamScene = Base & {type: 'team'; title?: string; people: {name: string; role: string}[]};
export type EndScene = Base & {type: 'end'; title: string; subtitle?: string; cta?: string; contact?: string};

export type StoryScene =
  | TitleScene
  | ChapterScene
  | StatementScene
  | BulletsScene
  | ProcessScene
  | StatsScene
  | QuoteScene
  | ProductScene
  | ImageScene
  | VideoScene
  | BeforeAfterScene
  | ChartScene
  | LogosScene
  | TeamScene
  | EndScene;

export type Storyboard = {
  meta: {
    title: string;
    client?: string;
    fps?: number;
    format?: '16:9' | '9:16' | '1:1' | '4:5';
    /** multiply default durations (1.1 = calmer) */
    pace?: number;
    transition?: 'fade' | 'slide' | 'wipe' | 'none';
    transitionDuration?: number;
    /** burn the voiceover text in as subtitles */
    subtitles?: boolean;
    /** "Confidential – prepared for <client>" line in the corner */
    confidential?: string;
  };
  brand: Brand;
  music?: {src: string; volume?: number; duckUnderVoice?: boolean};
  scenes: StoryScene[];
};

/** Computed by calculateMetadata and passed back in as a prop. */
export type TimelineEntry = {
  index: number;
  type: StoryScene['type'];
  chapter: string;
  from: number;
  frames: number;
};

export type {FlowSceneSpec};
