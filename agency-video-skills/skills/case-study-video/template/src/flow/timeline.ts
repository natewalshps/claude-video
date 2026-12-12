import {Easing} from 'remotion';
import {geometryFor} from './devices';
import type {
  FlowSceneSpec,
  NavTransition,
  OverlayStep,
  ScreenImage,
  ScreensManifest,
  Step,
  TypeStep,
} from './types';

/*
 * The engine is a pure function of the frame: `stateAt(scene, frame)` replays the
 * steps up to that frame, applying finished steps fully and the current one partly.
 * No state is carried between frames, so any frame renders on its own (Remotion
 * renders frames out of order and in parallel).
 */

// Motion curves (Material 3 + iOS-like). Never linear.
export const EASE = {
  standard: Easing.bezier(0.2, 0, 0, 1),
  enter: Easing.bezier(0.05, 0.7, 0.1, 1),
  exit: Easing.bezier(0.3, 0, 0.8, 0.15),
  ios: Easing.bezier(0.32, 0.72, 0, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** progress of `p` inside the window [a, b], clamped 0..1 */
export const win = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/** Default timing per step, in seconds: [animation, hold]. Tuned "one notch slower" for client review. */
const DEFAULTS: Record<Step['do'], [number, number]> = {
  show: [0.5, 1.0],
  wait: [1.0, 0],
  scroll: [1.2, 0.5],
  tap: [0.9, 0.15],
  push: [0.6, 0.9],
  replace: [0.35, 0.8],
  back: [0.55, 0.7],
  open: [0.5, 1.1],
  dismiss: [0.38, 0.6],
  type: [1.0, 0.6],
  zoom: [0.9, 0.6],
  highlight: [0.5, 1.3],
  pointer: [0.6, 0],
};

const OPEN_DURATION: Record<OverlayStep['kind'], number> = {
  sheet: 0.5,
  drawer: 0.45,
  modal: 0.4,
  popover: 0.28,
  toast: 0.4,
  fullscreen: 0.55,
};

export type Segment = {
  index: number;
  step: Step;
  /** first frame of the animation */
  start: number;
  /** frames of animation */
  anim: number;
  /** first frame after hold */
  end: number;
};

export type CompiledScene = {
  spec: FlowSceneSpec;
  segments: Segment[];
  durationInFrames: number;
  fps: number;
  screens: ScreensManifest;
  /** image pixels per design unit */
  exportScale: number;
  viewport: {width: number; height: number};
  pointerMode: 'touch' | 'cursor' | 'none';
  captionCount: number;
};

export const resolveScreen = (screens: ScreensManifest, name: string): ScreenImage => {
  const s = screens[name];
  if (!s) {
    const known = Object.keys(screens).join(', ') || '(none – run `npm run screens`)';
    throw new Error(`Unknown screen "${name}". Known screens: ${known}`);
  }
  return s;
};

const firstScreenName = (steps: Step[]) => {
  for (const s of steps) if ('screen' in s && (s.do === 'show' || s.do === 'push' || s.do === 'replace')) return s.screen;
  return null;
};

/** Content height of a screen in design units. */
export const contentHeight = (c: CompiledScene, name: string) => resolveScreen(c.screens, name).height / c.exportScale;

export const maxScroll = (c: CompiledScene, name: string) => Math.max(0, contentHeight(c, name) - c.viewport.height);

export const compileScene = (
  spec: FlowSceneSpec,
  screens: ScreensManifest,
  fps: number,
  pace = 1,
): CompiledScene => {
  const g = geometryFor(spec.device);
  const viewport = g.screen;
  let exportScale = typeof spec.device.exportScale === 'number' ? spec.device.exportScale : 0;
  if (!exportScale) {
    const first = firstScreenName(spec.steps);
    exportScale = first ? resolveScreen(screens, first).width / viewport.width : 1;
  }
  const pointerMode = spec.device.pointer ?? g.defaultPointer;

  // Simulate scroll positions while compiling so scroll durations can depend on distance.
  const segments: Segment[] = [];
  let t = 0;
  const scrollOf: Record<string, number> = {};
  const stack: string[] = [];
  const sec = (v: number) => Math.max(1, Math.round(v * fps));
  let captionCount = 0;

  spec.steps.forEach((step, index) => {
    const [defAnim, defHold] = DEFAULTS[step.do];
    let anim = defAnim * pace;
    let hold = defHold * pace;
    const top = stack[stack.length - 1];

    switch (step.do) {
      case 'show':
        stack.length = 0;
        stack.push(step.screen);
        scrollOf[step.screen] = 0;
        break;
      case 'push':
        stack.push(step.screen);
        scrollOf[step.screen] = step.scroll ?? 0;
        if (step.transition === 'none') anim = 1 / fps;
        break;
      case 'replace':
        stack[stack.length - 1] = step.screen;
        scrollOf[step.screen] = step.scroll ?? 0;
        if (step.transition === 'none') anim = 1 / fps;
        break;
      case 'back':
        stack.pop();
        if (step.transition === 'none') anim = 1 / fps;
        break;
      case 'scroll': {
        if (!top) break;
        const from = scrollOf[top] ?? 0;
        const h = resolveScreen(screens, top).height / exportScale;
        const max = Math.max(0, h - viewport.height);
        const to = Math.max(0, Math.min(max, step.to ?? from + (step.by ?? 0)));
        scrollOf[top] = to;
        anim = Math.min(2.6, Math.max(0.8, 0.65 + Math.abs(to - from) / 900)) * pace;
        break;
      }
      case 'open':
        anim = OPEN_DURATION[step.kind] * pace;
        break;
      case 'type':
        anim = (step.perChar ?? 0.07) * step.text.length + 0.2;
        break;
      default:
        break;
    }
    if (step.duration !== undefined) anim = step.duration;
    if (step.hold !== undefined) hold = step.hold;
    if (step.caption) captionCount++;

    const start = t;
    const a = sec(anim);
    const end = start + a + Math.round(hold * fps);
    segments.push({index, step, start, anim: a, end});
    t = end;
  });

  return {
    spec,
    segments,
    durationInFrames: Math.max(1, t),
    fps,
    screens,
    exportScale,
    viewport,
    pointerMode,
    captionCount,
  };
};

/* ------------------------------------------------------------------ */
/* State at a frame                                                    */
/* ------------------------------------------------------------------ */

/** `pinned` = typed into a fixed header/footer (does not move with scroll); then contentY is a viewport y */
export type TypedText = {step: TypeStep; contentY: number; chars: number; pinned?: boolean};

export type ScreenRef = {screen: string; scroll: number; typed: TypedText[]};

export type NavAnim = {
  from: ScreenRef;
  to: ScreenRef;
  transition: NavTransition;
  /** eased-free progress 0..1 */
  p: number;
  /** 1 = forward (push/replace), -1 = back */
  dir: 1 | -1;
};

export type OverlayState = {
  step: OverlayStep;
  /** opening progress 0..1 */
  p: number;
  /** closing progress 0..1 (0 = fully open) */
  out: number;
  key: number;
};

export type Camera = {z: number; x: number; y: number};

export type PointerState = {
  x: number;
  y: number;
  visible: number;
  press: number;
  /** 0..1 while a ripple is expanding, -1 otherwise */
  ripple: number;
  /** long-press ring progress 0..1, -1 otherwise */
  ring: number;
};

export type CaptionValue = {title?: string; body?: string} | null;

export type FlowState = {
  stack: ScreenRef[];
  nav: NavAnim | null;
  overlays: OverlayState[];
  pointer: PointerState;
  camera: Camera;
  caption: CaptionValue;
  captionSince: number;
  prevCaption: CaptionValue;
  captionIndex: number;
  highlight: {x: number; y: number; w: number; h: number; radius: number; label?: string; p: number; out: number} | null;
  /** first-shown progress, for the very first screen fade-in */
  intro: number;
};

const normCaption = (c: Step['caption']): CaptionValue => {
  if (c === undefined || c === null) return null;
  if (typeof c === 'string') return {body: c};
  return c;
};

const cloneRef = (r: ScreenRef): ScreenRef => ({screen: r.screen, scroll: r.scroll, typed: [...r.typed]});

export const stateAt = (c: CompiledScene, frame: number): FlowState => {
  const vw = c.viewport.width;
  const vh = c.viewport.height;
  const st: FlowState = {
    stack: [],
    nav: null,
    overlays: [],
    pointer: {x: vw * 0.6, y: vh * 0.7, visible: 0, press: 0, ripple: -1, ring: -1},
    camera: {z: 1, x: vw / 2, y: vh / 2},
    caption: null,
    captionSince: -9999,
    prevCaption: null,
    captionIndex: 0,
    highlight: null,
    intro: 1,
  };
  let cursorShown = false;
  let overlayKey = 0;

  for (const seg of c.segments) {
    if (frame < seg.start) break;
    const raw = clamp01((frame - seg.start) / seg.anim);
    const done = frame >= seg.start + seg.anim;
    const step = seg.step;
    const top = st.stack[st.stack.length - 1];
    const toViewportY = (y?: number, contentY?: number) =>
      contentY !== undefined ? contentY - (top?.scroll ?? 0) : (y ?? 0);

    // The previous step's transient things end when a new step starts.
    st.nav = null;
    st.highlight = null;
    st.pointer.ripple = -1;
    st.pointer.ring = -1;
    st.pointer.press = 0;
    if (c.pointerMode === 'touch') st.pointer.visible = 0;

    if (step.caption !== undefined) {
      const next = normCaption(step.caption);
      st.prevCaption = st.caption;
      st.caption = next;
      st.captionSince = seg.start;
      if (next) st.captionIndex++;
    }

    switch (step.do) {
      case 'show': {
        st.stack = [{screen: step.screen, scroll: 0, typed: []}];
        st.overlays = [];
        st.intro = raw;
        break;
      }
      case 'wait':
        break;
      case 'scroll': {
        if (!top) break;
        const from = top.scroll;
        const max = maxScroll(c, top.screen);
        const to = Math.max(0, Math.min(max, step.to ?? from + (step.by ?? 0)));
        const e = EASE.inOut(raw);
        top.scroll = from + (to - from) * e;
        if (c.pointerMode === 'touch' && step.gesture !== false && !done) {
          // finger swipes opposite to the scroll direction
          const travel = Math.sign(to - from) * Math.min(Math.abs(to - from), vh * 0.42);
          const y0 = vh * 0.5 + travel / 2;
          st.pointer.x = vw * 0.62;
          st.pointer.y = y0 - travel * EASE.inOut(win(raw, 0.08, 0.92));
          st.pointer.visible = Math.min(win(raw, 0, 0.12), 1 - win(raw, 0.86, 1));
          st.pointer.press = st.pointer.visible;
        }
        break;
      }
      case 'tap': {
        const tx = step.x;
        const ty = toViewportY(step.y, step.contentY);
        if (c.pointerMode === 'cursor') {
          const fx = st.pointer.x;
          const fy = st.pointer.y;
          const m = EASE.standard(win(raw, 0, 0.55));
          st.pointer.x = cursorShown ? fx + (tx - fx) * m : tx;
          st.pointer.y = cursorShown ? fy + (ty - fy) * m : ty;
          st.pointer.visible = cursorShown ? 1 : win(raw, 0, 0.25);
          cursorShown = true;
          st.pointer.press = Math.min(win(raw, 0.55, 0.66), 1 - win(raw, 0.7, 0.82));
          st.pointer.ripple = raw > 0.62 && !done ? win(raw, 0.62, 1) : -1;
        } else if (c.pointerMode === 'touch') {
          st.pointer.x = tx;
          st.pointer.y = ty;
          const pressEnd = step.long ? 0.85 : 0.55;
          st.pointer.visible = done ? 0 : Math.min(win(raw, 0, 0.22), 1 - win(raw, 0.78, 1));
          st.pointer.press = Math.min(win(raw, 0.18, 0.4), 1 - win(raw, pressEnd, pressEnd + 0.12));
          st.pointer.ripple = raw > pressEnd && !done ? win(raw, pressEnd, 1) : -1;
          st.pointer.ring = step.long && !done ? win(raw, 0.3, 0.85) : -1;
        }
        break;
      }
      case 'pointer': {
        const m = EASE.standard(raw);
        st.pointer.x = cursorShown ? st.pointer.x + (step.x - st.pointer.x) * m : step.x;
        st.pointer.y = cursorShown ? st.pointer.y + (step.y - st.pointer.y) * m : step.y;
        if (c.pointerMode === 'cursor') {
          cursorShown = step.visible !== false;
          st.pointer.visible = cursorShown ? 1 : 1 - raw;
        }
        break;
      }
      case 'push':
      case 'replace': {
        const from = top ? cloneRef(top) : {screen: step.screen, scroll: 0, typed: []};
        const to: ScreenRef = {screen: step.screen, scroll: step.scroll ?? 0, typed: []};
        if (step.do === 'push') st.stack.push(to);
        else st.stack[Math.max(0, st.stack.length - 1)] = to;
        const transition = step.transition ?? (step.do === 'push' ? 'slide' : 'crossfade');
        if (!done) st.nav = {from, to, transition, p: raw, dir: 1};
        // overlays close together with the navigation
        st.overlays = done ? [] : st.overlays.map((o) => ({...o, out: Math.max(o.out, raw)}));
        break;
      }
      case 'back': {
        if (st.stack.length < 2) break;
        const from = cloneRef(st.stack.pop()!);
        const to = st.stack[st.stack.length - 1];
        if (!done) st.nav = {from, to: cloneRef(to), transition: step.transition ?? 'slide', p: raw, dir: -1};
        st.overlays = done ? [] : st.overlays.map((o) => ({...o, out: Math.max(o.out, raw)}));
        break;
      }
      case 'open': {
        st.overlays.push({step, p: raw, out: 0, key: overlayKey++});
        break;
      }
      case 'dismiss': {
        if (!st.overlays.length) break;
        if (step.all) {
          st.overlays = done ? [] : st.overlays.map((o) => ({...o, out: raw}));
        } else {
          const last = st.overlays[st.overlays.length - 1];
          if (done) st.overlays.pop();
          else last.out = raw;
        }
        break;
      }
      case 'type': {
        if (!top) break;
        const per = step.perChar ?? 0.07;
        const chars = Math.min(step.text.length, Math.floor((frame - seg.start) / (per * c.fps)) + 1);
        const opts = c.spec.screenOptions?.[top.screen] ?? {};
        const scrolls = maxScroll(c, top.screen) > 0;
        const vy = step.y ?? 0;
        const pinned =
          step.contentY === undefined &&
          scrolls &&
          (vy < (opts.fixedTop ?? 0) || vy > c.viewport.height - (opts.fixedBottom ?? 0));
        const contentY = step.contentY ?? (pinned ? vy : vy + top.scroll);
        const existing = top.typed.findIndex((t) => t.step.x === step.x && t.contentY === contentY);
        const entry = {step, contentY, chars: Math.max(0, chars), pinned};
        if (existing >= 0) top.typed[existing] = entry;
        else top.typed.push(entry);
        break;
      }
      case 'zoom': {
        const from = st.camera;
        const tx = step.scale <= 1.001 ? vw / 2 : (step.x ?? vw / 2);
        const ty = step.scale <= 1.001 ? vh / 2 : toViewportY(step.y ?? vh / 2, step.contentY);
        const e = EASE.inOut(raw);
        // interpolate 1/zoom and the centre together: the focus point stays put while scaling
        const u = 1 / from.z + (1 / step.scale - 1 / from.z) * e;
        st.camera = {z: 1 / u, x: from.x + (tx - from.x) * e, y: from.y + (ty - from.y) * e};
        break;
      }
      case 'highlight': {
        const y = toViewportY(step.y, step.contentY);
        const outStart = seg.end - Math.round(0.3 * c.fps);
        const out = frame >= outStart ? clamp01((frame - outStart) / (0.3 * c.fps)) : 0;
        if (frame < seg.end) {
          st.highlight = {x: step.x, y, w: step.w, h: step.h, radius: step.radius ?? 14, label: step.label, p: raw, out};
        }
        break;
      }
      default:
        break;
    }

    // Toasts leave by themselves.
    st.overlays = st.overlays.filter((o) => {
      if (o.step.kind !== 'toast' || o.step.autoDismiss === undefined) return true;
      const openSeg = c.segments.find((s) => s.step === o.step)!;
      const closeAt = openSeg.start + openSeg.anim + Math.round(o.step.autoDismiss * c.fps);
      if (frame < closeAt) return true;
      o.out = clamp01((frame - closeAt) / (0.3 * c.fps));
      return o.out < 1;
    });
  }

  return st;
};

/** Seconds → frames helper for components. */
export const secs = (fps: number, s: number) => Math.round(s * fps);
