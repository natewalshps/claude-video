import React from 'react';
import {CalculateMetadataFunction, Composition} from 'remotion';
import {compileVideo, firstFlow, Props, ScreenOnlyVideo, UIFlowVideo} from './flow/Video';
import type {FlowSpec, ScreensManifest} from './flow/types';
import flow from './flow.json';
import screens from './screens.generated.json';

const defaultProps: Props = {flow: flow as unknown as FlowSpec, screens: screens as ScreensManifest};

const calcMain: CalculateMetadataFunction<Props> = ({props}) => {
  const v = compileVideo(props);
  return {durationInFrames: v.total, fps: v.fps, width: v.width, height: v.height};
};

const calcScreen: CalculateMetadataFunction<Props> = ({props}) => {
  const {v, f} = firstFlow(props);
  // even pixel sizes for h264; at most 2x the design size
  const k = Math.min(2, f.c.exportScale);
  const even = (n: number) => Math.round(n / 2) * 2;
  return {
    durationInFrames: f.frames,
    fps: v.fps,
    width: even(f.c.viewport.width * k),
    height: even(f.c.viewport.height * k),
  };
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="UIFlow"
      component={UIFlowVideo}
      defaultProps={defaultProps}
      calculateMetadata={calcMain}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="ScreenOnly"
      component={ScreenOnlyVideo}
      defaultProps={defaultProps}
      calculateMetadata={calcScreen}
      durationInFrames={300}
      fps={30}
      width={786}
      height={1704}
    />
  </>
);
