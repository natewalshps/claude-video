/**
 * The flow spec: everything a UI walkthrough video needs, as JSON.
 * Claude (or a person) edits `src/flow.json`; the engine turns it into frames.
 *
 * Units
 * - Time is in SECONDS everywhere in the spec.
 * - Positions are in DESIGN UNITS of the device screen: the coordinate system of the
 *   Figma frame at 1x (an iPhone frame is 393 wide, a desktop frame 1440 wide).
 *   A 3x export of a 393-wide frame is 1179 px; the engine divides by the export scale.
 * - `x`/`y` of taps, zooms, highlights are VIEWPORT positions (what is visible right now).
 *   Use `contentY` instead of `y` to give a position on the full, scrollable frame;
 *   the engine subtracts the current scroll.
 */

export type DeviceType = 'iphone' | 'android' | 'ipad' | 'macbook' | 'browser' | 'none';

export type Rect = {x: number; y: number; w: number; h: number};

export type ScreenImage = {
  /** path inside public/, e.g. "screens/home.png" */
  src: string;
  /** pixel size of the image file (written by scripts/prepare-screens.py) */
  width: number;
  height: number;
};

export type ScreenOptions = {
  /** design units at the top of this screen that stay put while the rest scrolls (nav bar) */
  fixedTop?: number;
  /** design units at the bottom that stay put (tab bar, sticky CTA) */
  fixedBottom?: number;
};

export type NavTransition = 'slide' | 'fade' | 'fadeThrough' | 'slideUp' | 'crossfade' | 'none';

export type OverlayKind = 'sheet' | 'drawer' | 'modal' | 'popover' | 'toast' | 'fullscreen';

type StepBase = {
  /** seconds the animation itself takes (each step type has a sensible default) */
  duration?: number;
  /** extra seconds to hold after the animation, so the viewer can read the result */
  hold?: number;
  /** caption shown from this step on. A string, or {title, body}. null clears it. */
  caption?: string | {title?: string; body?: string} | null;
  /** optional sound effect file in public/ to play when the step starts */
  sfx?: string;
  /** free text for humans; ignored by the engine */
  note?: string;
};

export type ShowStep = StepBase & {do: 'show'; screen: string};
export type WaitStep = StepBase & {do: 'wait'};
export type ScrollStep = StepBase & {
  do: 'scroll';
  /** absolute scroll position in design units (0 = top) */
  to?: number;
  /** relative scroll in design units (positive = down) */
  by?: number;
  /** show a finger swipe on touch devices (default true) */
  gesture?: boolean;
};
export type TapStep = StepBase & {
  do: 'tap';
  x: number;
  y?: number;
  contentY?: number;
  /** long press shows a longer press ring */
  long?: boolean;
};
export type NavStep = StepBase & {
  do: 'push' | 'replace';
  screen: string;
  transition?: NavTransition;
  /** scroll position the new screen starts at */
  scroll?: number;
};
export type BackStep = StepBase & {do: 'back'; transition?: NavTransition};
export type OverlayStep = StepBase & {
  do: 'open';
  kind: OverlayKind;
  /** name of an image in screens/ */
  screen: string;
  /** take only this region of the image (design units). Lets one Figma frame "Home / filter open" supply the sheet. */
  crop?: Rect;
  /** where the overlay's top-left sits on the screen (design units). Defaults depend on kind / crop. */
  at?: {x: number; y: number};
  /** drawer side or sheet edge */
  from?: 'left' | 'right' | 'bottom' | 'top';
  /** dim the screen behind (0..1). Defaults per kind. */
  scrim?: number;
  /** toast only: seconds before it leaves by itself */
  autoDismiss?: number;
};
export type DismissStep = StepBase & {do: 'dismiss'; all?: boolean};
export type TypeStep = StepBase & {
  do: 'type';
  text: string;
  x: number;
  y?: number;
  contentY?: number;
  fontSize?: number;
  color?: string;
  fontWeight?: number;
  /** seconds per character (default 0.07) */
  perChar?: number;
  /** paint a box behind the text to hide a placeholder in the screenshot: width (and height) in design units */
  mask?: {w: number; h?: number; color: string};
};
export type ZoomStep = StepBase & {
  do: 'zoom';
  /** 1 = no zoom. Values 1.4–2.2 read well. */
  scale: number;
  x?: number;
  y?: number;
  contentY?: number;
};
export type HighlightStep = StepBase & {
  do: 'highlight';
  x: number;
  y?: number;
  contentY?: number;
  w: number;
  h: number;
  radius?: number;
  label?: string;
};
export type PointerStep = StepBase & {do: 'pointer'; x: number; y: number; visible?: boolean};

export type Step =
  | ShowStep
  | WaitStep
  | ScrollStep
  | TapStep
  | NavStep
  | BackStep
  | OverlayStep
  | DismissStep
  | TypeStep
  | ZoomStep
  | HighlightStep
  | PointerStep;

export type DeviceSpec = {
  type: DeviceType;
  /** frame colour */
  color?: 'black' | 'silver' | 'white' | 'graphite' | string;
  /** override the screen size in design units (defaults per device) */
  screen?: {width: number; height: number};
  /** export scale of the screen images; "auto" = image width / screen width */
  exportScale?: number | 'auto';
  /** draw a generic status bar on top of the screens (for exports without one) */
  statusBar?: boolean;
  /** text in the browser address bar */
  url?: string;
  /** use your own frame PNG instead of the drawn one */
  frameImage?: {src: string; width: number; height: number; screen: Rect};
  /** static 3D tilt in degrees, for a 2.5D look */
  tilt?: {x?: number; y?: number; z?: number};
  /** how the device enters: rise | fade | none */
  entrance?: 'rise' | 'fade' | 'none';
  /** pointer style. Defaults: touch for phones/tablets, cursor for desktop */
  pointer?: 'touch' | 'cursor' | 'none';
};

export type CaptionLayout = 'side' | 'bottom' | 'top' | 'none';

export type FlowSceneSpec = {
  type?: 'flow';
  id?: string;
  device: DeviceSpec;
  /** where captions go relative to the device */
  captions?: CaptionLayout;
  /** which side the device sits when captions are "side" */
  deviceSide?: 'left' | 'right';
  /** show "1 / 6" progress next to captions */
  stepCounter?: boolean;
  screenOptions?: Record<string, ScreenOptions>;
  steps: Step[];
};

export type TitleSceneSpec = {
  type: 'title';
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  logo?: string;
  duration?: number;
};

export type SceneSpec = FlowSceneSpec | TitleSceneSpec;

export type Theme = {
  background: string;
  /** second background colour for the gradient */
  background2?: string;
  text: string;
  mutedText?: string;
  accent: string;
  fontFamily?: string;
  /** local font files in public/, loaded before rendering */
  fonts?: {family: string; src: string; weight?: string | number; style?: string}[];
  /** subtle grain + vignette for a filmic finish */
  finish?: boolean;
};

export type FlowSpec = {
  meta: {
    title?: string;
    fps?: number;
    /** output frame: 16:9 (1920x1080), 9:16 (1080x1920), 1:1, 4:5 – or give width/height */
    format?: '16:9' | '9:16' | '1:1' | '4:5';
    width?: number;
    height?: number;
    /** multiply every default duration (1.15 = calmer). Explicit durations are not scaled. */
    pace?: number;
    /** seconds of crossfade between scenes */
    sceneTransition?: number;
  };
  theme: Theme;
  /** background music in public/, mixed under everything */
  music?: {src: string; volume?: number};
  scenes: SceneSpec[];
};

export type ScreensManifest = Record<string, ScreenImage>;
