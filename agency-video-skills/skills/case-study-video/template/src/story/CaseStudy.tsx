import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {linearTiming, TransitionPresentation, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {Background, fontStack, useThemeFonts} from '../flow/Chrome';
import type {ScreensManifest} from '../flow/types';
import {SceneView} from './scenes';
import {buildTimeline, themeFromBrand} from './timing';
import type {Brand, Storyboard, TimelineEntry, Voiceover} from './types';

export type CaseStudyProps = {
  story: Storyboard;
  screens: ScreensManifest;
  /** filled in by calculateMetadata; scripts read it via selectComposition */
  timeline?: TimelineEntry[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const presentation = (kind: Storyboard['meta']['transition']): TransitionPresentation<any> => {
  switch (kind) {
    case 'slide':
      return slide({direction: 'from-right'}) as TransitionPresentation<any>;
    case 'wipe':
      return wipe({direction: 'from-left'}) as TransitionPresentation<any>;
    default:
      return fade() as TransitionPresentation<any>;
  }
};

/** Burned-in subtitles: the scene's voiceover text, split into short lines, spread over the voice. */
const Subtitles: React.FC<{vo: Voiceover; brand: Brand}> = ({vo, brand}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (!vo.text) return null;
  const words = vo.text.trim().split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; ) {
    let line = words[i++];
    while (i < words.length && (line + ' ' + words[i]).length <= 42) line += ' ' + words[i++];
    chunks.push(line);
  }
  const start = (vo.delay ?? 0.4) * fps;
  const total = (vo.duration ?? words.length * 0.4) * fps;
  const per = total / chunks.length;
  const idx = Math.floor((frame - start) / per);
  if (idx < 0 || idx >= chunks.length) return null;
  const u = height > width ? width / 1080 : width / 1920;
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: (height > width ? 260 : 56) * u}}>
      <div
        style={{
          background: 'rgba(0,0,0,0.62)',
          color: '#fff',
          fontSize: 38 * u,
          fontWeight: 600,
          padding: `${10 * u}px ${22 * u}px`,
          borderRadius: 10 * u,
          fontFamily: fontStack(themeFromBrand(brand)),
          maxWidth: '80%',
          textAlign: 'center',
        }}
      >
        {chunks[idx]}
      </div>
    </AbsoluteFill>
  );
};

/** Music that dips under the voice. */
const Music: React.FC<{story: Storyboard; timeline: TimelineEntry[]}> = ({story, timeline}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const m = story.music!;
  const base = m.volume ?? 0.22;
  const spans = timeline
    .map((t) => {
      const vo = story.scenes[t.index].voiceover;
      if (!vo?.src || !vo.duration) return null;
      const a = t.from + (vo.delay ?? 0.4) * fps;
      return [a, a + vo.duration * fps] as const;
    })
    .filter(Boolean) as (readonly [number, number])[];
  return (
    <Audio
      src={staticFile(m.src)}
      loop
      volume={(f) => {
        let v = base;
        if (m.duckUnderVoice !== false) {
          for (const [a, b] of spans) {
            const k = Math.min(
              interpolate(f, [a - 8, a], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              interpolate(f, [b, b + 12], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            );
            v = Math.min(v, base * (1 - 0.7 * k));
          }
        }
        // fade in/out
        v *= interpolate(f, [0, fps], [0, 1], {extrapolateRight: 'clamp'});
        v *= interpolate(f, [durationInFrames - 1.5 * fps, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
        return v;
      }}
    />
  );
};

export const CaseStudy: React.FC<CaseStudyProps> = ({story, screens, timeline}) => {
  const brand = story.brand;
  useThemeFonts(themeFromBrand(brand));
  const tl = timeline ?? buildTimeline(story, screens).entries;
  const {fps, width, height} = useVideoConfig();
  const trans = story.meta.transition === 'none' ? 0 : Math.round((story.meta.transitionDuration ?? 0.5) * fps);
  const u = height > width ? width / 1080 : width / 1920;
  return (
    <AbsoluteFill style={{fontFamily: fontStack(themeFromBrand(brand))}}>
      <Background theme={themeFromBrand(brand)} />
      <TransitionSeries>
        {story.scenes.map((scene, i) => (
          <React.Fragment key={i}>
            {i > 0 && trans > 0 ? (
              <TransitionSeries.Transition presentation={presentation(story.meta.transition)} timing={linearTiming({durationInFrames: trans})} />
            ) : null}
            <TransitionSeries.Sequence durationInFrames={tl[i].frames}>
              <SceneView scene={scene} brand={brand} screens={screens} />
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}
      </TransitionSeries>

      {/* voiceover and subtitles are laid out on the absolute timeline, outside the transitions */}
      {tl.map((t) => {
        const vo = story.scenes[t.index].voiceover;
        if (!vo) return null;
        const delay = Math.round((vo.delay ?? 0.4) * fps);
        return (
          <Sequence key={t.index} from={t.from} durationInFrames={t.frames}>
            {vo.src ? (
              <Sequence from={delay}>
                <Audio src={staticFile(vo.src)} />
              </Sequence>
            ) : null}
            {story.meta.subtitles ? <Subtitles vo={vo} brand={brand} /> : null}
          </Sequence>
        );
      })}
      {story.music ? <Music story={story} timeline={tl} /> : null}

      {story.meta.confidential ? (
        <div style={{position: 'absolute', right: 40 * u, bottom: 30 * u, fontSize: 18 * u, letterSpacing: 1.5 * u, color: brand.mutedText ?? `${brand.text}99`, textTransform: 'uppercase'}}>
          {story.meta.confidential}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
