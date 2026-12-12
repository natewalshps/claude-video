import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {fontStack} from '../flow/Chrome';
import {FlowScene} from '../flow/FlowScene';
import {compileScene} from '../flow/timeline';
import type {ScreensManifest} from '../flow/types';
import {productToFlow, themeFromBrand} from './timing';
import type {
  BeforeAfterScene,
  Brand,
  BulletsScene,
  ChapterScene,
  ChartScene,
  EndScene,
  ImageScene,
  LogosScene,
  ProcessScene,
  ProductScene,
  QuoteScene,
  StatementScene,
  StatsScene,
  StoryScene,
  TeamScene,
  TitleScene,
  VideoScene,
} from './types';

/* ------------------------------------------------------------------ helpers */

const OUT = Easing.bezier(0.16, 1, 0.3, 1);
const IN_OUT = Easing.bezier(0.83, 0, 0.17, 1);

/** layout unit: 1 at 1920 px wide landscape; portrait frames get bigger type */
const useUnit = () => {
  const {width, height} = useVideoConfig();
  const portrait = height > width;
  return {u: portrait ? (width / 1080) * 1.12 : width / 1920, portrait, width, height};
};

/** 0→1 spring entrance after `delay` frames */
const useEnter = (delay = 0, stiffness = 120) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping: 200, stiffness}, durationInFrames: Math.round(0.7 * fps)});
};

/** fades everything out over the last ~0.3 s so hard cuts never pop */
const useExit = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  return interpolate(frame, [durationInFrames - 0.3 * fps, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
};

const rise = (k: number, u: number, px = 36): React.CSSProperties => ({
  opacity: k,
  translate: `0 ${(1 - k) * px * u}px`,
});

const muted = (b: Brand) => b.mutedText ?? `${b.text}b3`;
const surface = (b: Brand) => b.surface ?? `${b.text}0d`;

const Eyebrow: React.FC<{brand: Brand; text?: string; delay?: number}> = ({brand, text, delay = 0}) => {
  const {u} = useUnit();
  const k = useEnter(delay);
  if (!text) return null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 18 * u,
        fontSize: 24 * u,
        letterSpacing: 5 * u,
        textTransform: 'uppercase',
        fontWeight: 650,
        color: brand.accent,
        marginBottom: 30 * u,
        ...rise(k, u, 20),
      }}
    >
      <span style={{width: 44 * u * k, height: 3 * u, background: brand.accent}} />
      {text}
    </div>
  );
};

const Frame: React.FC<{brand: Brand; children: React.ReactNode; align?: 'center' | 'left'; style?: React.CSSProperties}> = ({
  brand,
  children,
  align = 'left',
  style,
}) => {
  const {u, portrait} = useUnit();
  const exit = useExit();
  return (
    <AbsoluteFill
      style={{
        padding: portrait ? `${200 * u}px ${80 * u}px` : `${110 * u}px ${150 * u}px`,
        justifyContent: 'center',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        textAlign: align,
        color: brand.text,
        fontFamily: fontStack(themeFromBrand(brand)),
        opacity: exit,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ scenes */

const Title: React.FC<{s: TitleScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const titleWords = s.title.split(' ');
  const logos = useEnter(0);
  return (
    <Frame brand={brand} align="center">
      {brand.logo || brand.clientLogo ? (
        <div style={{display: 'flex', alignItems: 'center', gap: 34 * u, marginBottom: 64 * u, ...rise(logos, u)}}>
          {brand.logo ? <Img src={staticFile(brand.logo)} style={{height: 54 * u}} /> : null}
          {brand.logo && brand.clientLogo ? <span style={{fontSize: 40 * u, color: muted(brand)}}>×</span> : null}
          {brand.clientLogo ? <Img src={staticFile(brand.clientLogo)} style={{height: 54 * u}} /> : null}
        </div>
      ) : null}
      <Eyebrow brand={brand} text={s.eyebrow} delay={6} />
      <div style={{fontSize: 118 * u, fontWeight: 760, lineHeight: 1.02, letterSpacing: -3 * u, maxWidth: 1500 * u}}>
        {titleWords.map((w, i) => (
          <TitleWord key={i} word={w} delay={10 + i * 4} />
        ))}
      </div>
      {s.subtitle ? <Sub brand={brand} text={s.subtitle} delay={14 + titleWords.length * 4} size={40} /> : null}
      {s.date ? <Sub brand={brand} text={s.date} delay={20 + titleWords.length * 4} size={26} /> : null}
    </Frame>
  );
};

const TitleWord: React.FC<{word: string; delay: number}> = ({word, delay}) => {
  const k = useEnter(delay, 140);
  return (
    <span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', marginRight: '0.25em'}}>
      <span style={{display: 'inline-block', translate: `0 ${(1 - k) * 110}%`, opacity: Math.min(1, k * 1.5)}}>{word}</span>
    </span>
  );
};

const Sub: React.FC<{brand: Brand; text: string; delay: number; size: number}> = ({brand, text, delay, size}) => {
  const {u} = useUnit();
  const k = useEnter(delay);
  return (
    <div style={{fontSize: size * u, color: muted(brand), marginTop: 28 * u, lineHeight: 1.35, maxWidth: 1300 * u, ...rise(k, u, 24)}}>
      {text}
    </div>
  );
};

const Chapter: React.FC<{s: ChapterScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const k = useEnter(0, 90);
  const k2 = useEnter(8);
  const num = s.number !== undefined ? String(s.number).padStart(2, '0') : null;
  return (
    <Frame brand={brand}>
      {num ? (
        <div
          style={{
            fontSize: 220 * u,
            fontWeight: 800,
            lineHeight: 1,
            color: 'transparent',
            WebkitTextStroke: `${3 * u}px ${brand.accent}`,
            ...rise(k, u, 60),
          }}
        >
          {num}
        </div>
      ) : null}
      <div style={{height: 4 * u, width: 160 * u * k2, background: brand.accent, margin: `${36 * u}px 0`}} />
      <div style={{fontSize: 96 * u, fontWeight: 750, letterSpacing: -2 * u, lineHeight: 1.05, maxWidth: 1400 * u, ...rise(k2, u)}}>
        {s.title}
      </div>
      {s.kicker ? <Sub brand={brand} text={s.kicker} delay={16} size={36} /> : null}
    </Frame>
  );
};

const Statement: React.FC<{s: StatementScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tokens = s.text.split(/(\s+)/);
  const hl = (s.highlight ?? []).flatMap((h) => h.toLowerCase().split(/\s+/));
  let wi = 0;
  const per = Math.max(2, Math.min(5, Math.round((1.6 * fps) / Math.max(1, tokens.length / 2))));
  return (
    <Frame brand={brand}>
      <Eyebrow brand={brand} text={s.eyebrow} />
      <div style={{fontSize: (s.text.length > 140 ? 62 : 78) * u, fontWeight: 650, lineHeight: 1.18, letterSpacing: -1.2 * u, maxWidth: 1550 * u}}>
        {tokens.map((t, i) => {
          if (/^\s+$/.test(t)) return t;
          const idx = wi++;
          const start = 6 + idx * per;
          const k = interpolate(frame, [start, start + 0.5 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: OUT});
          const isHl = hl.includes(t.toLowerCase().replace(/[^\p{L}\p{N}%$€£-]/gu, ''));
          const ul = interpolate(frame, [start + 0.4 * fps, start + 1 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: IN_OUT});
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: 0.12 + 0.88 * k,
                translate: `0 ${(1 - k) * 18 * u}px`,
                color: isHl ? brand.accent : brand.text,
                backgroundImage: isHl ? `linear-gradient(${brand.accent}, ${brand.accent})` : undefined,
                backgroundSize: isHl ? `${ul * 100}% ${5 * u}px` : undefined,
                backgroundPosition: '0 95%',
                backgroundRepeat: 'no-repeat',
              }}
            >
              {t}
            </span>
          );
        })}
      </div>
    </Frame>
  );
};

const Bullets: React.FC<{s: BulletsScene; brand: Brand}> = ({s, brand}) => {
  const {u, portrait} = useUnit();
  const {fps} = useVideoConfig();
  const head = useEnter(0);
  const gap = Math.round(0.9 * fps);
  return (
    <Frame brand={brand}>
      <div style={{display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: 120 * u, width: '100%'}}>
        <div style={{flex: portrait ? undefined : '0 0 38%'}}>
          <Eyebrow brand={brand} text={s.eyebrow} />
          <div style={{fontSize: 76 * u, fontWeight: 740, letterSpacing: -1.5 * u, lineHeight: 1.06, ...rise(head, u)}}>{s.title}</div>
        </div>
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
          {s.items.map((it, i) => (
            <BulletRow key={i} brand={brand} n={i + 1} text={it} delay={12 + i * gap} last={i === s.items.length - 1} />
          ))}
        </div>
      </div>
    </Frame>
  );
};

const BulletRow: React.FC<{brand: Brand; n: number; text: string; delay: number; last: boolean}> = ({brand, n, text, delay, last}) => {
  const {u} = useUnit();
  const k = useEnter(delay);
  return (
    <div
      style={{
        display: 'flex',
        gap: 30 * u,
        alignItems: 'baseline',
        padding: `${26 * u}px 0`,
        borderBottom: last ? undefined : `${1.5 * u}px solid ${brand.text}22`,
        ...rise(k, u, 26),
      }}
    >
      <span style={{fontSize: 26 * u, fontWeight: 700, color: brand.accent, minWidth: 44 * u}}>{String(n).padStart(2, '0')}</span>
      <span style={{fontSize: 40 * u, lineHeight: 1.3}}>{text}</span>
    </div>
  );
};

const Process: React.FC<{s: ProcessScene; brand: Brand}> = ({s, brand}) => {
  const {u, portrait} = useUnit();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = useEnter(0);
  const per = Math.round(1.1 * fps);
  const n = s.steps.length;
  const line = interpolate(frame, [12, 12 + per * n], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: IN_OUT});
  return (
    <Frame brand={brand}>
      <Eyebrow brand={brand} text={s.eyebrow} />
      <div style={{fontSize: 72 * u, fontWeight: 740, letterSpacing: -1.5 * u, marginBottom: 90 * u, ...rise(head, u)}}>{s.title}</div>
      <div style={{position: 'relative', width: '100%', display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: portrait ? 50 * u : 0}}>
        {!portrait ? (
          <div style={{position: 'absolute', left: 0, top: 21 * u, height: 3 * u, width: `${line * (100 - 100 / n)}%`, background: brand.accent, marginLeft: `${50 / n}%`}} />
        ) : null}
        {s.steps.map((st, i) => {
          const d = 12 + i * per;
          return <ProcessStep key={i} brand={brand} i={i} n={n} label={st.label} detail={st.detail} delay={d} portrait={portrait} />;
        })}
      </div>
    </Frame>
  );
};

const ProcessStep: React.FC<{brand: Brand; i: number; n: number; label: string; detail?: string; delay: number; portrait: boolean}> = ({
  brand,
  i,
  n,
  label,
  detail,
  delay,
  portrait,
}) => {
  const {u} = useUnit();
  const k = useEnter(delay, 160);
  return (
    <div style={{flex: 1, display: 'flex', flexDirection: portrait ? 'row' : 'column', alignItems: portrait ? 'flex-start' : 'center', textAlign: portrait ? 'left' : 'center', gap: 28 * u, padding: `0 ${14 * u}px`}}>
      <div
        style={{
          width: 46 * u,
          height: 46 * u,
          borderRadius: '50%',
          flex: '0 0 auto',
          background: brand.background,
          border: `${3 * u}px solid ${brand.accent}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 20 * u,
          fontWeight: 700,
          color: brand.accent,
          scale: `${0.4 + 0.6 * k}`,
          opacity: k,
          zIndex: 1,
        }}
      >
        {i + 1}
      </div>
      <div style={rise(k, u, 20)}>
        <div style={{fontSize: (n > 4 ? 32 : 38) * u, fontWeight: 700}}>{label}</div>
        {detail ? <div style={{fontSize: (n > 4 ? 22 : 26) * u, color: muted(brand), marginTop: 12 * u, lineHeight: 1.35}}>{detail}</div> : null}
      </div>
    </div>
  );
};

const Stats: React.FC<{s: StatsScene; brand: Brand}> = ({s, brand}) => {
  const {u, portrait} = useUnit();
  const {fps} = useVideoConfig();
  const head = useEnter(0);
  const cols = portrait ? 1 : Math.min(4, s.items.length);
  return (
    <Frame brand={brand}>
      <Eyebrow brand={brand} text={s.eyebrow} />
      {s.title ? <div style={{fontSize: 68 * u, fontWeight: 740, letterSpacing: -1.5 * u, marginBottom: 70 * u, ...rise(head, u)}}>{s.title}</div> : null}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 28 * u, width: '100%'}}>
        {s.items.map((it, i) => (
          <StatCard key={i} brand={brand} item={it} delay={10 + i * Math.round(0.45 * fps)} hero={i === 0} />
        ))}
      </div>
      {s.footnote ? <div style={{fontSize: 22 * u, color: muted(brand), marginTop: 40 * u, opacity: head}}>{s.footnote}</div> : null}
    </Frame>
  );
};

const StatCard: React.FC<{brand: Brand; item: StatsScene['items'][number]; delay: number; hero: boolean}> = ({brand, item, delay, hero}) => {
  const {u} = useUnit();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = useEnter(delay);
  const count = spring({frame: frame - delay - 4, fps, config: {damping: 30, stiffness: 60}, durationInFrames: Math.round(1.6 * fps)});
  const v = item.value * Math.min(1, count);
  const text = v.toLocaleString('en-US', {minimumFractionDigits: item.decimals ?? 0, maximumFractionDigits: item.decimals ?? 0});
  return (
    <div style={{background: surface(brand), borderRadius: 22 * u, padding: `${40 * u}px ${36 * u}px`, borderTop: `${4 * u}px solid ${hero ? brand.accent : 'transparent'}`, ...rise(k, u, 40)}}>
      <div style={{fontSize: 104 * u, fontWeight: 780, letterSpacing: -3 * u, fontVariantNumeric: 'tabular-nums', color: hero ? brand.accent : brand.text, lineHeight: 1}}>
        {item.prefix ?? ''}
        {text}
        {item.suffix ?? ''}
      </div>
      <div style={{fontSize: 28 * u, color: muted(brand), marginTop: 20 * u, lineHeight: 1.3}}>{item.label}</div>
    </div>
  );
};

const Quote: React.FC<{s: QuoteScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const k = useEnter(0, 80);
  const k2 = useEnter(10);
  const k3 = useEnter(24);
  return (
    <Frame brand={brand}>
      <div style={{fontSize: 260 * u, lineHeight: 0.6, color: brand.accent, fontWeight: 800, height: 120 * u, ...rise(k, u)}}>“</div>
      <div style={{fontSize: (s.text.length > 160 ? 52 : 64) * u, fontWeight: 560, lineHeight: 1.25, letterSpacing: -0.8 * u, maxWidth: 1500 * u, ...rise(k2, u)}}>{s.text}</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 26 * u, marginTop: 56 * u, ...rise(k3, u, 20)}}>
        {s.image ? <Img src={staticFile(s.image)} style={{width: 84 * u, height: 84 * u, borderRadius: '50%', objectFit: 'cover'}} /> : <span style={{width: 56 * u, height: 3 * u, background: brand.accent}} />}
        <div>
          <div style={{fontSize: 32 * u, fontWeight: 700}}>{s.author}</div>
          {s.role ? <div style={{fontSize: 26 * u, color: muted(brand), marginTop: 6 * u}}>{s.role}</div> : null}
        </div>
      </div>
    </Frame>
  );
};

const Product: React.FC<{s: ProductScene; brand: Brand; screens: ScreensManifest}> = ({s, brand, screens}) => {
  const {fps} = useVideoConfig();
  const exit = useExit();
  const c = compileScene(productToFlow(s, 1), screens, fps, 1);
  return (
    <AbsoluteFill style={{opacity: exit, fontFamily: fontStack(themeFromBrand(brand))}}>
      <FlowScene c={c} theme={themeFromBrand(brand)} />
    </AbsoluteFill>
  );
};

const ImageS: React.FC<{s: ImageScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const exit = useExit();
  const kb = s.kenBurns === false ? 0 : frame / durationInFrames;
  const k = useEnter(10);
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <Img src={staticFile(s.src)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: `${1.04 + 0.06 * kb}`, translate: `${-1.5 * kb}% ${-1 * kb}%`}} />
      {s.caption ? (
        <AbsoluteFill style={{background: `linear-gradient(180deg, transparent 55%, ${brand.background}e0 100%)`, justifyContent: 'flex-end', padding: `${90 * u}px ${150 * u}px`, color: brand.text, fontFamily: fontStack(themeFromBrand(brand))}}>
          <Eyebrow brand={brand} text={s.eyebrow} delay={6} />
          <div style={{fontSize: 54 * u, fontWeight: 650, maxWidth: 1300 * u, lineHeight: 1.2, ...rise(k, u)}}>{s.caption}</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const VideoS: React.FC<{s: VideoScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const {fps} = useVideoConfig();
  const exit = useExit();
  const k = useEnter(10);
  return (
    <AbsoluteFill style={{opacity: exit, background: brand.background}}>
      <OffthreadVideo
        src={staticFile(s.src)}
        trimBefore={Math.round((s.start ?? 0) * fps)}
        muted={s.muted ?? true}
        style={{width: '100%', height: '100%', objectFit: s.fit ?? 'cover'}}
      />
      {s.caption ? (
        <AbsoluteFill style={{justifyContent: 'flex-end', padding: `${80 * u}px ${150 * u}px`, fontFamily: fontStack(themeFromBrand(brand))}}>
          <div style={{alignSelf: 'flex-start', background: `${brand.background}d9`, color: brand.text, fontSize: 38 * u, fontWeight: 600, padding: `${18 * u}px ${28 * u}px`, borderRadius: 14 * u, ...rise(k, u)}}>
            {s.caption}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const BeforeAfter: React.FC<{s: BeforeAfterScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = useEnter(0);
  // "before" lands first, then the divider sweeps to reveal "after"
  const wipe = interpolate(frame, [1.1 * fps, 2.3 * fps], [1, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: IN_OUT});
  const boxW = 1500 * u;
  const boxH = 760 * u;
  const label = (t: string | undefined, side: 'l' | 'r') =>
    t ? (
      <div style={{position: 'absolute', top: 24 * u, [side === 'l' ? 'left' : 'right']: 24 * u, background: side === 'r' ? brand.accent : `${brand.background}cc`, color: side === 'r' ? '#fff' : brand.text, fontSize: 24 * u, fontWeight: 700, padding: `${10 * u}px ${18 * u}px`, borderRadius: 999, letterSpacing: 2 * u, textTransform: 'uppercase'}}>
        {t}
      </div>
    ) : null;
  return (
    <Frame brand={brand} align="center">
      {s.title ? <div style={{fontSize: 60 * u, fontWeight: 740, marginBottom: 46 * u, ...rise(head, u)}}>{s.title}</div> : null}
      <div style={{position: 'relative', width: boxW, height: boxH, borderRadius: 24 * u, overflow: 'hidden', boxShadow: '0 30px 80px rgba(0,0,0,0.35)', opacity: head}}>
        <Img src={staticFile(s.after)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
        <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)`}}>
          <Img src={staticFile(s.before)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(0.85)'}} />
          {label(s.beforeLabel ?? 'Before', 'l')}
        </div>
        {wipe < 0.999 ? label(s.afterLabel ?? 'After', 'r') : null}
        <div style={{position: 'absolute', top: 0, bottom: 0, left: `${wipe * 100}%`, width: 4 * u, background: '#fff', translate: '-50% 0', boxShadow: '0 0 20px rgba(0,0,0,0.4)', opacity: wipe < 0.999 ? 1 : 0}} />
      </div>
    </Frame>
  );
};

const Chart: React.FC<{s: ChartScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = useEnter(0);
  const max = Math.max(...s.data.map((d) => d.value), 1);
  const chartH = 520 * u;
  return (
    <Frame brand={brand}>
      <Eyebrow brand={brand} text={s.eyebrow} />
      <div style={{fontSize: 64 * u, fontWeight: 740, letterSpacing: -1.2 * u, marginBottom: 60 * u, ...rise(head, u)}}>{s.title}</div>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 26 * u, height: chartH + 90 * u, width: '100%', borderBottom: `${2 * u}px solid ${brand.text}33`}}>
        {s.data.map((d, i) => {
          const start = 10 + i * Math.round(0.12 * fps);
          const g = spring({frame: frame - start, fps, config: {damping: 200, stiffness: 70}, durationInFrames: Math.round(1.2 * fps)});
          const isHl = s.highlight ? d.label === s.highlight : i === s.data.length - 1;
          return (
            <div key={i} style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%'}}>
              <div style={{fontSize: 28 * u, fontWeight: 700, marginBottom: 12 * u, color: isHl ? brand.accent : brand.text, opacity: g, fontVariantNumeric: 'tabular-nums'}}>
                {Math.round(d.value * g).toLocaleString('en-US')}
                {s.unit ?? ''}
              </div>
              <div style={{width: '100%', height: (d.value / max) * chartH * g, borderRadius: `${10 * u}px ${10 * u}px 0 0`, background: isHl ? brand.accent : brand.accent2 ?? `${brand.text}38`}} />
            </div>
          );
        })}
      </div>
      <div style={{display: 'flex', gap: 26 * u, width: '100%', marginTop: 16 * u}}>
        {s.data.map((d, i) => (
          <div key={i} style={{flex: 1, textAlign: 'center', fontSize: 24 * u, color: muted(brand), opacity: head}}>
            {d.label}
          </div>
        ))}
      </div>
      {s.footnote ? <div style={{fontSize: 22 * u, color: muted(brand), marginTop: 30 * u, opacity: head}}>{s.footnote}</div> : null}
    </Frame>
  );
};

const Logos: React.FC<{s: LogosScene; brand: Brand}> = ({s, brand}) => {
  const {u, portrait} = useUnit();
  const head = useEnter(0);
  const cols = portrait ? 2 : Math.min(5, Math.max(3, Math.ceil(Math.sqrt(s.logos.length * 1.6))));
  return (
    <Frame brand={brand} align="center">
      {s.title ? <div style={{fontSize: 60 * u, fontWeight: 740, marginBottom: 60 * u, ...rise(head, u)}}>{s.title}</div> : null}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, ${300 * u}px)`, gap: 24 * u}}>
        {s.logos.map((l, i) => (
          <LogoCell key={i} brand={brand} src={l} delay={8 + i * 3} />
        ))}
      </div>
    </Frame>
  );
};

const LogoCell: React.FC<{brand: Brand; src: string; delay: number}> = ({brand, src, delay}) => {
  const {u} = useUnit();
  const k = useEnter(delay);
  return (
    <div style={{height: 150 * u, background: surface(brand), borderRadius: 18 * u, display: 'flex', alignItems: 'center', justifyContent: 'center', ...rise(k, u, 20)}}>
      <Img src={staticFile(src)} style={{maxWidth: '62%', maxHeight: '48%', objectFit: 'contain'}} />
    </div>
  );
};

const Team: React.FC<{s: TeamScene; brand: Brand}> = ({s, brand}) => {
  const {u, portrait} = useUnit();
  const head = useEnter(0);
  return (
    <Frame brand={brand}>
      {s.title ? <div style={{fontSize: 64 * u, fontWeight: 740, marginBottom: 60 * u, ...rise(head, u)}}>{s.title}</div> : null}
      <div style={{display: 'grid', gridTemplateColumns: `repeat(${portrait ? 2 : 4}, 1fr)`, gap: `${44 * u}px ${30 * u}px`, width: '100%'}}>
        {s.people.map((p, i) => (
          <TeamCell key={i} brand={brand} name={p.name} role={p.role} delay={8 + i * 3} />
        ))}
      </div>
    </Frame>
  );
};

const TeamCell: React.FC<{brand: Brand; name: string; role: string; delay: number}> = ({brand, name, role, delay}) => {
  const {u} = useUnit();
  const k = useEnter(delay);
  return (
    <div style={{borderTop: `${3 * u}px solid ${brand.accent}`, paddingTop: 20 * u, ...rise(k, u, 20)}}>
      <div style={{fontSize: 32 * u, fontWeight: 700}}>{name}</div>
      <div style={{fontSize: 24 * u, color: muted(brand), marginTop: 8 * u}}>{role}</div>
    </div>
  );
};

const End: React.FC<{s: EndScene; brand: Brand}> = ({s, brand}) => {
  const {u} = useUnit();
  const k = useEnter(0);
  const k2 = useEnter(10);
  const k3 = useEnter(20);
  return (
    <Frame brand={brand} align="center">
      <div style={{fontSize: 100 * u, fontWeight: 760, letterSpacing: -2.5 * u, lineHeight: 1.04, maxWidth: 1500 * u, ...rise(k, u)}}>{s.title}</div>
      {s.subtitle ? <div style={{fontSize: 38 * u, color: muted(brand), marginTop: 28 * u, ...rise(k2, u)}}>{s.subtitle}</div> : null}
      {s.cta ? (
        <div style={{marginTop: 56 * u, background: brand.accent, color: '#fff', fontWeight: 700, fontSize: 32 * u, padding: `${22 * u}px ${44 * u}px`, borderRadius: 999, ...rise(k3, u)}}>{s.cta}</div>
      ) : null}
      {s.contact ? <div style={{fontSize: 26 * u, color: muted(brand), marginTop: 36 * u, ...rise(k3, u)}}>{s.contact}</div> : null}
      {brand.logo ? <Img src={staticFile(brand.logo)} style={{height: 46 * u, marginTop: 70 * u, opacity: k3}} /> : null}
    </Frame>
  );
};

/* ------------------------------------------------------------------ router */

export const SceneView: React.FC<{scene: StoryScene; brand: Brand; screens: ScreensManifest}> = ({scene, brand, screens}) => {
  switch (scene.type) {
    case 'title':
      return <Title s={scene} brand={brand} />;
    case 'chapter':
      return <Chapter s={scene} brand={brand} />;
    case 'statement':
      return <Statement s={scene} brand={brand} />;
    case 'bullets':
      return <Bullets s={scene} brand={brand} />;
    case 'process':
      return <Process s={scene} brand={brand} />;
    case 'stats':
      return <Stats s={scene} brand={brand} />;
    case 'quote':
      return <Quote s={scene} brand={brand} />;
    case 'product':
      return <Product s={scene} brand={brand} screens={screens} />;
    case 'image':
      return <ImageS s={scene} brand={brand} />;
    case 'video':
      return <VideoS s={scene} brand={brand} />;
    case 'beforeAfter':
      return <BeforeAfter s={scene} brand={brand} />;
    case 'chart':
      return <Chart s={scene} brand={brand} />;
    case 'logos':
      return <Logos s={scene} brand={brand} />;
    case 'team':
      return <Team s={scene} brand={brand} />;
    case 'end':
      return <End s={scene} brand={brand} />;
    default:
      return null;
  }
};
