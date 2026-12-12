import React from 'react';
import {Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CompiledScene, ScreenRef, TypedText} from './timeline';
import {resolveScreen} from './timeline';

const TypedLine: React.FC<{t: TypedText; y: number}> = ({t, y}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = t.step;
  const typing = t.chars < s.text.length;
  // caret blinks at ~2 Hz once typing stops; solid while typing
  const caretOn = typing || Math.floor(frame / (fps * 0.5)) % 2 === 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: s.x,
        top: y,
        translate: '0 -50%',
        fontSize: s.fontSize ?? 17,
        fontWeight: s.fontWeight ?? 400,
        color: s.color ?? '#111',
        whiteSpace: 'pre',
        lineHeight: 1.2,
        display: 'flex',
        alignItems: 'center',
        ...(s.mask
          ? {background: s.mask.color, width: s.mask.w, height: s.mask.h ?? (s.fontSize ?? 17) * 1.5}
          : {}),
      }}
    >
      {s.text.slice(0, t.chars)}
      <span
        style={{
          display: 'inline-block',
          width: 2,
          height: (s.fontSize ?? 17) * 1.15,
          marginLeft: 1,
          background: s.color ?? '#0a84ff',
          opacity: caretOn ? 1 : 0,
        }}
      />
    </div>
  );
};

/**
 * One app screen inside the device viewport, with scroll and optional pinned
 * header / footer slices taken from the same image.
 */
export const ScreenView: React.FC<{c: CompiledScene; screen: ScreenRef; background?: string}> = ({
  c,
  screen,
  background = '#ffffff',
}) => {
  const img = resolveScreen(c.screens, screen.screen);
  const W = c.viewport.width;
  const H = c.viewport.height;
  const cw = img.width / c.exportScale;
  const ch = img.height / c.exportScale;
  const opts = c.spec.screenOptions?.[screen.screen] ?? {};
  const scrolls = ch > H + 0.5;
  const ft = scrolls ? (opts.fixedTop ?? 0) : 0;
  const fb = scrolls ? (opts.fixedBottom ?? 0) : 0;
  const src = staticFile(img.src);
  const imgStyle: React.CSSProperties = {position: 'absolute', left: 0, width: cw, height: ch, maxWidth: 'none'};

  const pinned = screen.typed.filter((t) => t.pinned);
  const inHeader = screen.typed.filter((t) => !t.pinned && t.contentY < ft);
  const inBody = screen.typed.filter((t) => !t.pinned && t.contentY >= ft);

  return (
    <div style={{position: 'absolute', inset: 0, width: W, height: H, overflow: 'hidden', background}}>
      {/* scrolling body */}
      <div style={{position: 'absolute', left: 0, top: ft, width: W, height: H - ft - fb, overflow: 'hidden'}}>
        <Img src={src} style={{...imgStyle, top: -screen.scroll - ft}} />
        {inBody.map((t, i) => (
          <TypedLine key={i} t={t} y={t.contentY - screen.scroll - ft} />
        ))}
      </div>
      {ft > 0 ? (
        <div style={{position: 'absolute', left: 0, top: 0, width: W, height: ft, overflow: 'hidden'}}>
          <Img src={src} style={{...imgStyle, top: 0}} />
          {inHeader.map((t, i) => (
            <TypedLine key={i} t={t} y={t.contentY} />
          ))}
        </div>
      ) : (
        inHeader.map((t, i) => <TypedLine key={i} t={t} y={t.contentY - screen.scroll} />)
      )}
      {fb > 0 ? (
        <div style={{position: 'absolute', left: 0, bottom: 0, width: W, height: fb, overflow: 'hidden'}}>
          <Img src={src} style={{...imgStyle, top: -(ch - fb)}} />
        </div>
      ) : null}
      {pinned.map((t, i) => (
        <TypedLine key={`p${i}`} t={t} y={t.contentY} />
      ))}
    </div>
  );
};
