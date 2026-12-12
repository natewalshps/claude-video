import React from 'react';
import {Img, staticFile} from 'remotion';
import {ScreenView} from './ScreenView';
import type {CompiledScene, FlowState, NavAnim, OverlayState} from './timeline';
import {EASE, resolveScreen, win} from './timeline';

/* ---------------- navigation ---------------- */

const NavTransitionView: React.FC<{c: CompiledScene; nav: NavAnim}> = ({c, nav}) => {
  const W = c.viewport.width;
  const H = c.viewport.height;
  const {transition, p, dir} = nav;
  const fromEl = <ScreenView c={c} screen={nav.from} />;
  const toEl = <ScreenView c={c} screen={nav.to} />;
  const layer = (child: React.ReactNode, style: React.CSSProperties, key: string) => (
    <div key={key} style={{position: 'absolute', inset: 0, ...style}}>
      {child}
    </div>
  );

  switch (transition) {
    case 'slide': {
      const e = EASE.ios(p);
      if (dir === 1) {
        return (
          <>
            {layer(fromEl, {translate: `${-0.3 * W * e}px 0`}, 'f')}
            {layer(null, {background: `rgba(0,0,0,${0.18 * e})`}, 'dim')}
            {layer(toEl, {translate: `${W * (1 - e)}px 0`, boxShadow: '-12px 0 30px rgba(0,0,0,0.18)'}, 't')}
          </>
        );
      }
      return (
        <>
          {layer(toEl, {translate: `${-0.3 * W * (1 - e)}px 0`}, 't')}
          {layer(null, {background: `rgba(0,0,0,${0.18 * (1 - e)})`}, 'dim')}
          {layer(fromEl, {translate: `${W * e}px 0`, boxShadow: '-12px 0 30px rgba(0,0,0,0.18)'}, 'f')}
        </>
      );
    }
    case 'slideUp': {
      const e = dir === 1 ? EASE.enter(p) : EASE.standard(p);
      if (dir === 1) {
        return (
          <>
            {layer(fromEl, {scale: `${1 - 0.04 * e}`}, 'f')}
            {layer(null, {background: `rgba(0,0,0,${0.3 * e})`}, 'dim')}
            {layer(toEl, {translate: `0 ${H * (1 - e)}px`}, 't')}
          </>
        );
      }
      return (
        <>
          {layer(toEl, {scale: `${0.96 + 0.04 * e}`}, 't')}
          {layer(null, {background: `rgba(0,0,0,${0.3 * (1 - e)})`}, 'dim')}
          {layer(fromEl, {translate: `0 ${H * e}px`}, 'f')}
        </>
      );
    }
    case 'fadeThrough': {
      const out = 1 - EASE.standard(win(p, 0, 0.35));
      const inn = EASE.enter(win(p, 0.35, 1));
      return (
        <>
          {layer(fromEl, {opacity: out}, 'f')}
          {layer(toEl, {opacity: inn, scale: `${0.92 + 0.08 * inn}`}, 't')}
        </>
      );
    }
    case 'none':
      return layer(toEl, {}, 't');
    case 'fade':
    case 'crossfade':
    default: {
      const e = EASE.standard(p);
      return (
        <>
          {layer(fromEl, {}, 'f')}
          {layer(toEl, {opacity: e}, 't')}
        </>
      );
    }
  }
};

/* ---------------- overlays: sheets, drawers, modals ---------------- */

const DEFAULT_SCRIM: Record<string, number> = {
  sheet: 0.4,
  drawer: 0.4,
  modal: 0.45,
  popover: 0,
  toast: 0,
  fullscreen: 0,
};

const OverlayView: React.FC<{c: CompiledScene; o: OverlayState}> = ({c, o}) => {
  const W = c.viewport.width;
  const H = c.viewport.height;
  const st = o.step;
  const img = resolveScreen(c.screens, st.screen);
  const fullW = img.width / c.exportScale;
  const fullH = img.height / c.exportScale;
  const crop = st.crop ?? {x: 0, y: 0, w: fullW, h: fullH};
  const w = crop.w;
  const h = crop.h;
  const from = st.from ?? (st.kind === 'drawer' ? 'left' : st.kind === 'toast' ? 'top' : 'bottom');

  // default resting position
  let x = st.at?.x ?? (st.crop ? crop.x : 0);
  let y = st.at?.y ?? (st.crop ? crop.y : 0);
  if (!st.at && !st.crop) {
    if (st.kind === 'sheet') {
      x = (W - w) / 2;
      y = from === 'top' ? 0 : H - h;
    } else if (st.kind === 'drawer') {
      x = from === 'right' ? W - w : 0;
      y = 0;
    } else if (st.kind === 'modal') {
      x = (W - w) / 2;
      y = (H - h) / 2;
    } else if (st.kind === 'toast') {
      x = (W - w) / 2;
      y = from === 'bottom' ? H - h - 40 : 56;
    } else if (st.kind === 'popover') {
      x = Math.min(W - w - 8, Math.max(8, x));
    }
  }

  const inE = st.kind === 'modal' || st.kind === 'popover' ? EASE.standard(o.p) : EASE.enter(o.p);
  const outE = EASE.exit(o.out);
  const shown = inE * (1 - outE);

  let translate = '0 0';
  let scale = 1;
  let opacity = 1;
  let origin = 'center';
  const hidden = 1 - shown;
  switch (st.kind) {
    case 'sheet':
    case 'fullscreen':
      translate = from === 'top' ? `0 ${-(y + h) * hidden}px` : `0 ${(H - y) * hidden}px`;
      break;
    case 'drawer':
      translate = from === 'right' ? `${(W - x) * hidden}px 0` : `${-(x + w) * hidden}px 0`;
      break;
    case 'modal':
      scale = 0.94 + 0.06 * shown;
      opacity = Math.min(1, shown * 1.6);
      break;
    case 'popover':
      scale = 0.9 + 0.1 * shown;
      opacity = shown;
      origin = `${x + w / 2 > W / 2 ? 'right' : 'left'} top`;
      break;
    case 'toast':
      translate = from === 'bottom' ? `0 ${(H - y) * hidden}px` : `0 ${-(y + h + 10) * hidden}px`;
      opacity = Math.min(1, shown * 2);
      break;
  }
  const scrim = (st.scrim ?? DEFAULT_SCRIM[st.kind]) * shown;
  const shadow =
    st.kind === 'fullscreen' ? 'none' : st.kind === 'popover' || st.kind === 'toast'
      ? '0 8px 28px rgba(0,0,0,0.22)'
      : '0 -6px 40px rgba(0,0,0,0.25)';

  return (
    <>
      {scrim > 0 ? <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${scrim})`}} /> : null}
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          overflow: 'hidden',
          translate,
          scale: `${scale}`,
          transformOrigin: origin,
          opacity,
          boxShadow: shadow,
          borderRadius: st.kind === 'modal' || st.kind === 'popover' || st.kind === 'toast' ? 14 : 0,
        }}
      >
        <Img
          src={staticFile(img.src)}
          style={{position: 'absolute', left: -crop.x, top: -crop.y, width: fullW, height: fullH, maxWidth: 'none'}}
        />
      </div>
    </>
  );
};

/* ---------------- pointer: finger dot or cursor ---------------- */

const CursorArrow: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 20 28" style={{display: 'block', overflow: 'visible'}}>
    <path
      d="M1.5 1.5 L1.5 22.5 L6.8 17.6 L10.4 26 L14 24.4 L10.5 16.2 L17.6 16.2 Z"
      fill="#111"
      stroke="#fff"
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </svg>
);

export const PointerView: React.FC<{c: CompiledScene; s: FlowState; accent: string}> = ({c, s, accent}) => {
  const p = s.pointer;
  if (c.pointerMode === 'none') return null;
  const desktop = c.viewport.width > 1000;
  if (c.pointerMode === 'cursor') {
    const size = desktop ? 22 : 16;
    return (
      <>
        {p.ripple >= 0 ? (
          <div
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: size * 2.4,
              height: size * 2.4,
              translate: '-50% -50%',
              borderRadius: '50%',
              border: `3px solid ${accent}`,
              scale: `${0.3 + 1.1 * EASE.enter(p.ripple)}`,
              opacity: 1 - p.ripple,
            }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: p.x - 1.5,
            top: p.y - 1.5,
            opacity: p.visible,
            scale: `${1 - 0.14 * p.press}`,
            transformOrigin: '1.5px 1.5px',
            filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.35))',
          }}
        >
          <CursorArrow size={size} />
        </div>
      </>
    );
  }
  // touch
  const d = 46;
  return (
    <>
      {p.ripple >= 0 ? (
        <div
          style={{
            position: 'absolute',
            left: p.x,
            top: p.y,
            width: d,
            height: d,
            translate: '-50% -50%',
            borderRadius: '50%',
            border: '2.5px solid rgba(255,255,255,0.95)',
            boxShadow: '0 0 0 1px rgba(0,0,0,0.12)',
            scale: `${1 + 1.1 * EASE.enter(p.ripple)}`,
            opacity: 0.9 * (1 - p.ripple),
          }}
        />
      ) : null}
      {p.ring >= 0 ? (
        <svg
          width={d + 22}
          height={d + 22}
          style={{position: 'absolute', left: p.x - (d + 22) / 2, top: p.y - (d + 22) / 2, rotate: '-90deg'}}
        >
          <circle
            cx={(d + 22) / 2}
            cy={(d + 22) / 2}
            r={(d + 14) / 2}
            fill="none"
            stroke={accent}
            strokeWidth={4}
            strokeDasharray={Math.PI * (d + 14)}
            strokeDashoffset={Math.PI * (d + 14) * (1 - p.ring)}
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: p.x,
          top: p.y,
          width: d,
          height: d,
          translate: '-50% -50%',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.42)',
          border: '2px solid rgba(255,255,255,0.9)',
          boxShadow: '0 2px 10px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(0,0,0,0.08)',
          scale: `${1 - 0.18 * p.press}`,
          opacity: p.visible,
        }}
      />
    </>
  );
};

/* ---------------- highlight / spotlight ---------------- */

const HighlightView: React.FC<{h: NonNullable<FlowState['highlight']>; accent: string}> = ({h, accent}) => {
  const e = EASE.enter(h.p) * (1 - EASE.exit(h.out));
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: h.x,
          top: h.y,
          width: h.w,
          height: h.h,
          borderRadius: h.radius,
          boxShadow: `0 0 0 9999px rgba(0,0,0,${0.38 * e}), 0 0 0 ${3}px ${accent}, 0 0 24px ${accent}`,
          opacity: e,
          scale: `${1.06 - 0.06 * e}`,
        }}
      />
      {h.label ? (
        <div
          style={{
            position: 'absolute',
            left: h.x + h.w / 2,
            top: h.y - 12,
            translate: `-50% ${-100 + 20 * (1 - e)}%`,
            background: accent,
            color: '#fff',
            fontSize: 15,
            fontWeight: 600,
            padding: '6px 12px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
            opacity: e,
          }}
        >
          {h.label}
        </div>
      ) : null}
    </>
  );
};

/* ---------------- status bar ---------------- */

const StatusBar: React.FC<{width: number; android?: boolean}> = ({width, android}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width,
      height: android ? 36 : 54,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: android ? '0 22px' : '6px 34px 0 46px',
      fontSize: android ? 14 : 17,
      fontWeight: 600,
      color: '#111',
      fontFamily: 'system-ui, -apple-system, Roboto, sans-serif',
    }}
  >
    <span>9:41</span>
    <svg width={68} height={13} viewBox="0 0 68 13">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i * 5} y={9 - i * 3} width={3.2} height={4 + i * 3} rx={0.8} fill="#111" />
      ))}
      <path d="M30 4.2a10 10 0 0 1 13 0l-1.6 1.7a7.6 7.6 0 0 0-9.8 0Z M33.2 7.6a5.4 5.4 0 0 1 6.6 0L36.5 11Z" fill="#111" />
      <rect x={47} y={1} width={18} height={11} rx={3} fill="none" stroke="#111" strokeOpacity={0.45} />
      <rect x={49} y={3} width={14} height={7} rx={1.6} fill="#111" />
    </svg>
  </div>
);

/* ---------------- the whole viewport ---------------- */

/** Everything inside the device's screen, in design units (origin = screen top-left). */
export const Viewport: React.FC<{c: CompiledScene; s: FlowState; accent: string; showPointer?: boolean}> = ({
  c,
  s,
  accent,
  showPointer = true,
}) => {
  const top = s.stack[s.stack.length - 1];
  return (
    <div style={{position: 'absolute', inset: 0, width: c.viewport.width, height: c.viewport.height}}>
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', opacity: EASE.standard(s.intro)}}>
        {s.nav ? <NavTransitionView c={c} nav={s.nav} /> : top ? <ScreenView c={c} screen={top} /> : null}
        {s.overlays.map((o) => (
          <OverlayView key={o.key} c={c} o={o} />
        ))}
        {c.spec.device.statusBar ? (
          <StatusBar width={c.viewport.width} android={c.spec.device.type === 'android'} />
        ) : null}
        {s.highlight ? <HighlightView h={s.highlight} accent={accent} /> : null}
      </div>
      {showPointer ? <PointerView c={c} s={s} accent={accent} /> : null}
    </div>
  );
};

