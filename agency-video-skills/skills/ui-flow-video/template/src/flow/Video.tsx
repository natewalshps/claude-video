import React from 'react';
import {AbsoluteFill, Audio, staticFile} from 'remotion';
import {fade} from '@remotion/transitions/fade';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {Background, fontStack, TitleCard, useThemeFonts} from './Chrome';
import {FlowScene, ScreenOnlyScene} from './FlowScene';
import type {CompiledScene} from './timeline';
import {compileScene} from './timeline';
import type {FlowSceneSpec, FlowSpec, ScreensManifest, TitleSceneSpec} from './types';

export const FORMATS = {
  '16:9': {width: 1920, height: 1080},
  '9:16': {width: 1080, height: 1920},
  '1:1': {width: 1080, height: 1080},
  '4:5': {width: 1080, height: 1350},
} as const;

export type Props = {flow: FlowSpec; screens: ScreensManifest};

type Compiled =
  | {kind: 'flow'; c: CompiledScene; frames: number}
  | {kind: 'title'; spec: TitleSceneSpec; frames: number};

export const compileVideo = ({flow, screens}: Props) => {
  const fps = flow.meta.fps ?? 30;
  const pace = flow.meta.pace ?? 1;
  const scenes: Compiled[] = flow.scenes.map((sc) => {
    if (sc.type === 'title') return {kind: 'title', spec: sc, frames: Math.round((sc.duration ?? 3) * fps)};
    const c = compileScene(sc as FlowSceneSpec, screens, fps, pace);
    // half a second of breathing room after the last step
    return {kind: 'flow', c, frames: c.durationInFrames + Math.round(0.5 * fps)};
  });
  const trans = Math.round((flow.meta.sceneTransition ?? 0.5) * fps);
  const total =
    scenes.reduce((a, s) => a + s.frames, 0) - Math.max(0, scenes.length - 1) * Math.min(trans, ...scenes.map((s) => s.frames - 1));
  const size = flow.meta.width && flow.meta.height ? {width: flow.meta.width, height: flow.meta.height} : FORMATS[flow.meta.format ?? '16:9'];
  return {fps, scenes, trans, total: Math.max(1, total), ...size};
};

export const UIFlowVideo: React.FC<Props> = (props) => {
  const {flow} = props;
  useThemeFonts(flow.theme);
  const v = compileVideo(props);
  const trans = Math.min(v.trans, ...v.scenes.map((s) => s.frames - 1));
  return (
    <AbsoluteFill style={{fontFamily: fontStack(flow.theme)}}>
      <Background theme={flow.theme} />
      <TransitionSeries>
        {v.scenes.map((s, i) => (
          <React.Fragment key={i}>
            {i > 0 && trans > 0 ? (
              <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: trans})} />
            ) : null}
            <TransitionSeries.Sequence durationInFrames={s.frames}>
              {s.kind === 'flow' ? (
                <FlowScene c={s.c} theme={flow.theme} />
              ) : (
                <TitleCard theme={flow.theme} eyebrow={s.spec.eyebrow} title={s.spec.title} subtitle={s.spec.subtitle} logo={s.spec.logo} />
              )}
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}
      </TransitionSeries>
      {flow.music ? <Audio src={staticFile(flow.music.src)} volume={flow.music.volume ?? 0.25} loop /> : null}
    </AbsoluteFill>
  );
};

/** First flow scene's screen only, at screen resolution (for Blender / external compositing). */
export const firstFlow = (props: Props) => {
  const v = compileVideo(props);
  const f = v.scenes.find((s) => s.kind === 'flow') as {kind: 'flow'; c: CompiledScene; frames: number} | undefined;
  if (!f) throw new Error('ScreenOnly needs at least one flow scene');
  return {v, f};
};

export const ScreenOnlyVideo: React.FC<Props> = (props) => {
  useThemeFonts(props.flow.theme);
  const {f} = firstFlow(props);
  return (
    <AbsoluteFill style={{fontFamily: fontStack(props.flow.theme)}}>
      <ScreenOnlyScene c={f.c} theme={props.flow.theme} />
    </AbsoluteFill>
  );
};
