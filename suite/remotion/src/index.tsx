// The composition Remotion renders. `@studio/video` is the video's own Video.tsx when it has one, else the storyboard.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import Video from '@studio/video';
import {Fonts} from './kit/editorial';
import {STUDIO} from './kit/theme';

const Framed = () => <Fonts><Video/></Fonts>;
const Root = () => <Composition id="video" component={Framed} width={STUDIO.width} height={STUDIO.height} fps={STUDIO.fps} durationInFrames={Math.max(1, STUDIO.frames)}/>;
registerRoot(Root);
