import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CaptionValue} from './timeline';
import {EASE} from './timeline';
import type {Theme} from './types';

export const fontStack = (t: Theme) =>
  `${t.fontFamily ? `"${t.fontFamily}", ` : ''}Inter, "SF Pro Display", "Helvetica Neue", Arial, sans-serif`;

/** Loads local font files listed in theme.fonts before any frame renders. No network. */
export const useThemeFonts = (theme: Theme) => {
  const [handle] = useState(() => (theme.fonts?.length ? delayRender('Loading theme fonts') : null));
  useEffect(() => {
    if (!theme.fonts?.length || handle === null) return;
    Promise.all(
      theme.fonts.map((f) => {
        const face = new FontFace(f.family, `url(${staticFile(f.src)})`, {
          weight: String(f.weight ?? 'normal'),
          style: f.style ?? 'normal',
        });
        return face.load().then((loaded) => document.fonts.add(loaded));
      }),
    )
      .then(() => continueRender(handle))
      .catch((err) => cancelRender(err));
  }, [handle, theme.fonts]);
};

/** Soft two-colour gradient with slow drifting light, plus optional grain + vignette. Deterministic. */
export const Background: React.FC<{theme: Theme}> = ({theme}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const b2 = theme.background2 ?? theme.background;
  const ax = 30 + 8 * Math.sin(frame / 140);
  const ay = 25 + 6 * Math.cos(frame / 170);
  const bx = 75 + 7 * Math.cos(frame / 160);
  const by = 80 + 5 * Math.sin(frame / 120);
  return (
    <AbsoluteFill style={{background: theme.background}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 60% at ${ax}% ${ay}%, ${b2} 0%, transparent 70%), radial-gradient(50% 50% at ${bx}% ${by}%, ${theme.accent}22 0%, transparent 70%)`,
        }}
      />
      {theme.finish ? (
        <>
          <svg width={width} height={height} style={{position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'overlay'}}>
            <filter id="grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 97} />
            </filter>
            <rect width="100%" height="100%" filter="url(#grain)" />
          </svg>
          <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.35) 100%)'}} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** Caption block that animates in when its text changes and the old one out. */
export const CaptionBlock: React.FC<{
  theme: Theme;
  caption: CaptionValue;
  prev: CaptionValue;
  since: number;
  index: number;
  total: number;
  showCounter: boolean;
  align: 'left' | 'center';
  width: number;
  scale: number;
}> = ({theme, caption, prev, since, index, total, showCounter, align, width, scale}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame - since;
  const outDur = Math.round(0.22 * fps);
  const showingPrev = t < outDur && prev;
  const enter = spring({frame: t - (prev ? outDur : 0), fps, config: {damping: 200, stiffness: 120}, durationInFrames: Math.round(0.6 * fps)});
  const value = showingPrev ? prev : caption;
  if (!value) return null;
  const k = showingPrev ? 1 - EASE.exit(t / outDur) : enter;
  const muted = theme.mutedText ?? `${theme.text}b3`;
  return (
    <div
      style={{
        width,
        textAlign: align,
        color: theme.text,
        fontFamily: fontStack(theme),
        opacity: k,
        translate: `0 ${(1 - k) * 28 * scale}px`,
      }}
    >
      {showCounter && total > 1 && !showingPrev ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14 * scale,
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            fontSize: 22 * scale,
            letterSpacing: 2 * scale,
            fontWeight: 600,
            color: theme.accent,
            marginBottom: 22 * scale,
          }}
        >
          <span>{String(index).padStart(2, '0')}</span>
          <span style={{width: 48 * scale, height: 2 * scale, background: theme.accent, opacity: 0.6}} />
          <span style={{color: muted}}>{String(total).padStart(2, '0')}</span>
        </div>
      ) : null}
      {value.title ? (
        <div style={{fontSize: 64 * scale, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1 * scale, marginBottom: 18 * scale}}>
          {value.title}
        </div>
      ) : null}
      {value.body ? (
        <div style={{fontSize: (value.title ? 34 : 46) * scale, fontWeight: value.title ? 400 : 600, lineHeight: 1.3, color: value.title ? muted : theme.text}}>
          {value.body}
        </div>
      ) : null}
    </div>
  );
};

/** Title card scene. */
export const TitleCard: React.FC<{
  theme: Theme;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  logo?: string;
}> = ({theme, eyebrow, title, subtitle, logo}) => {
  const frame = useCurrentFrame();
  const {fps, width, durationInFrames} = useVideoConfig();
  const u = width / 1920;
  const portrait = useVideoConfig().height > width;
  const s = portrait ? u * 1.5 : u;
  const enter = (delay: number) =>
    spring({frame: frame - delay, fps, config: {damping: 200, stiffness: 110}, durationInFrames: Math.round(0.8 * fps)});
  const exit = interpolate(frame, [durationInFrames - 0.35 * fps, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.exit,
  });
  const line = (delay: number): React.CSSProperties => ({
    opacity: enter(delay) * exit,
    translate: `0 ${(1 - enter(delay)) * 40 * s}px`,
  });
  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color: theme.text,
        fontFamily: fontStack(theme),
        padding: 120 * s,
      }}
    >
      {logo ? <Img src={staticFile(logo)} style={{height: 72 * s, marginBottom: 48 * s, ...line(0)}} /> : null}
      {eyebrow ? (
        <div style={{fontSize: 26 * s, letterSpacing: 6 * s, textTransform: 'uppercase', color: theme.accent, fontWeight: 600, marginBottom: 28 * s, ...line(4)}}>
          {eyebrow}
        </div>
      ) : null}
      <div style={{fontSize: 104 * s, fontWeight: 750, lineHeight: 1.02, letterSpacing: -2.5 * s, maxWidth: 1400 * s, ...line(8)}}>{title}</div>
      {subtitle ? (
        <div style={{fontSize: 38 * s, marginTop: 30 * s, color: theme.mutedText ?? `${theme.text}b3`, maxWidth: 1200 * s, lineHeight: 1.3, ...line(14)}}>
          {subtitle}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
