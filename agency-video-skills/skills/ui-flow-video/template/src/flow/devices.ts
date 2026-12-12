import type {DeviceSpec, DeviceType} from './types';

/**
 * Generic device geometry in design units. These are drawn, not photographs,
 * so they carry no manufacturer artwork. For pixel-exact marketing frames use
 * `device.frameImage` with frame art you are licensed to use.
 */
export type DeviceGeometry = {
  screen: {width: number; height: number};
  /** corner radius of the visible screen */
  screenRadius: number;
  /** frame thickness around the screen: top, right, bottom, left */
  bezel: [number, number, number, number];
  /** outer corner radius of the frame */
  frameRadius: number;
  /** extra space below the frame (laptop base) */
  baseHeight: number;
  /** extra space above the screen inside the frame (browser toolbar) */
  toolbar: number;
  defaultPointer: 'touch' | 'cursor';
};

export const DEVICES: Record<DeviceType, DeviceGeometry> = {
  iphone: {
    screen: {width: 393, height: 852},
    screenRadius: 55,
    bezel: [13, 13, 13, 13],
    frameRadius: 68,
    baseHeight: 0,
    toolbar: 0,
    defaultPointer: 'touch',
  },
  android: {
    screen: {width: 412, height: 915},
    screenRadius: 36,
    bezel: [11, 11, 11, 11],
    frameRadius: 46,
    baseHeight: 0,
    toolbar: 0,
    defaultPointer: 'touch',
  },
  ipad: {
    screen: {width: 820, height: 1180},
    screenRadius: 20,
    bezel: [24, 24, 24, 24],
    frameRadius: 42,
    baseHeight: 0,
    toolbar: 0,
    defaultPointer: 'touch',
  },
  macbook: {
    screen: {width: 1440, height: 900},
    screenRadius: 10,
    bezel: [26, 22, 30, 22],
    frameRadius: 26,
    baseHeight: 34,
    toolbar: 0,
    defaultPointer: 'cursor',
  },
  browser: {
    screen: {width: 1440, height: 900},
    screenRadius: 0,
    bezel: [0, 0, 0, 0],
    frameRadius: 14,
    baseHeight: 0,
    toolbar: 52,
    defaultPointer: 'cursor',
  },
  none: {
    screen: {width: 393, height: 852},
    screenRadius: 18,
    bezel: [0, 0, 0, 0],
    frameRadius: 18,
    baseHeight: 0,
    toolbar: 0,
    defaultPointer: 'touch',
  },
};

export const geometryFor = (device: DeviceSpec): DeviceGeometry => {
  const base = DEVICES[device.type] ?? DEVICES.iphone;
  const screen = device.screen ?? base.screen;
  if (device.frameImage) {
    const f = device.frameImage;
    return {
      ...base,
      screen,
      bezel: [f.screen.y, f.width - f.screen.x - f.screen.w, f.height - f.screen.y - f.screen.h, f.screen.x],
      baseHeight: 0,
      toolbar: 0,
    };
  }
  return {...base, screen};
};

/** Outer size of the drawn device in design units (frame + base). */
export const outerSize = (g: DeviceGeometry) => {
  const [t, r, b, l] = g.bezel;
  const lidW = g.screen.width + l + r;
  const lidH = g.screen.height + t + b + g.toolbar;
  const baseW = g.baseHeight > 0 ? lidW * 1.16 : lidW;
  return {width: baseW, height: lidH + g.baseHeight, lidW, lidH};
};

export const FRAME_COLORS: Record<string, {body: string; edge: string; inner: string}> = {
  black: {body: '#1b1c1f', edge: '#3a3b40', inner: '#050506'},
  graphite: {body: '#2c2d31', edge: '#55565c', inner: '#060607'},
  silver: {body: '#d9dadd', edge: '#f4f5f7', inner: '#0b0b0c'},
  white: {body: '#f1f1f3', edge: '#ffffff', inner: '#0b0b0c'},
};

export const frameColor = (c?: string) => FRAME_COLORS[c ?? 'black'] ?? {body: c!, edge: c!, inner: '#050506'};
