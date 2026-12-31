import React from 'react';
import {Composition} from 'remotion';
import {Video, Thumb, DURATION} from './Video';
export const Root = () => (
  <>
    <Composition id="Video" component={Video} durationInFrames={DURATION} fps={30} width={1080} height={1920} />
    <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
