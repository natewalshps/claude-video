import React from 'react';
import {CalculateMetadataFunction, Composition} from 'remotion';
import type {ScreensManifest} from './flow/types';
import {CaseStudy, CaseStudyProps} from './story/CaseStudy';
import {buildTimeline} from './story/timing';
import type {Storyboard} from './story/types';
import screens from './screens.generated.json';
import storyboard from './storyboard.json';

const defaultProps: CaseStudyProps = {story: storyboard as unknown as Storyboard, screens: screens as ScreensManifest};

const calc: CalculateMetadataFunction<CaseStudyProps> = ({props}) => {
  const t = buildTimeline(props.story, props.screens);
  return {
    durationInFrames: t.total,
    fps: t.fps,
    width: t.width,
    height: t.height,
    // expose scene timing to scripts (leave-behind PDF, chapters) via selectComposition
    props: {...props, timeline: t.entries},
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="CaseStudy"
    component={CaseStudy}
    defaultProps={defaultProps}
    calculateMetadata={calc}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
  />
);
