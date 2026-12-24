# The studio kit (`@studio/kit`)

Everything below is exported from `@studio/kit`. Sizes are in the frame's own pixels (1080×1920, 1920×1080 or
1080×1080). `at` is always a frame on the clock of the surrounding `<Sequence>`.

## This video

- `STUDIO`: `{ title, width, height, fps, frames, brand, beats, words, shots }`.
- `beat('id')`: a storyboard scene on the voice: `{ from, frames, say, words: [{ text, at }], headline, visual }`.
- `saidAt(beat.words, 'phone', fallback)`: the frame a word or phrase is said, inside that beat.
- `shot('page-example-com-01.png')`: a picture of this video: `{ src, w, h, url, title, seconds, boxes }`. `boxes` are the
  texts on a captured page, in its own pixels. Use `staticFile(shot.src)` in an `<Img>`.
- `findBox(shot.boxes, 'Install')`: where those words are. `regionFor(shot, aspect, box, wide, closest)`: the crop that
  shows them big enough to read; `wide` above 1 steps back.

## The page

- `PaletteStage field={SUBJECT.cobalt}`: the white page, or a full colour field.
- `useLayout()`: `{ tall, wide, W, H, head, pic, full, mark }`, boxes for the headline, the picture and a scene without a
  headline.
- `PALETTE` (`ground`, `ink`, `accent`, `display`, `mono`), `SUBJECT`, `TYPE` (`hook`, `headline`, `body`, `label`,
  `code`), `onColor(colour)`, `soft(alpha)`.
- `<Headline text="Now it's *real size*" box={head} still markAt={30}/>`: fits the box; *starred* words get the
  highlighter. `still` for frame 0; else `at`, `exitAt`.
- `fitted(text, box, { max, lines })`: the size and lines a text takes. `highlight(p)`: a highlighter behind a span.
- `<Signoff text="Save this" line="for the next one" top={1090}/>`: the closing band, over the last picture.

## Pictures

- `<Screen shot box looks marks cursor tag/>`: a real picture on paper with a camera inside it.
  - `looks`: `[{ at, region, move }]`. The camera sets off toward each region at its frame.
  - `marks`: `[{ b, at, kind: 'marker' | 'ring' | 'underline', until }]`, in the picture's own pixels.
  - `cursor`: `[{ frame, x, y, click, cursor: 'hand', travel }]`, in the picture's own pixels.
- `<Media shot box from/>`: footage, or a photo with a slow push. `windowIn(box, shot)`: a box that suits its shape.
- `PAPER`: the card style. `<Sheet inAt from="right" until bg>`: a full page that slides over the last.
- `<Push frames peak>`: a slow push on a still page. `<Lands at out dy>`, `<Tag x y at>`.

## Marks and sound

- `<Ring b at seed/>`, `<Marker b at seed/>`, `handEllipse`, `handUnderline`, `handArrow`, `handLine` with
  `<HandStroke points at duration size color/>` inside an `<svg>`; `<RoughShape shape seed at/>`.
- `<Cue name="click" at/>`: `click`, `click-soft`, `typing`, `key`, `pop`, `pop-up`, `blip`, `tick`, `thud`, `hit`,
  `chime`, `success`, `error`, `shutter`. It respects the Brand kit's sound switch.

## Motion

- `motionProgress(frame, start, duration, EASE.arrive)`: 0 to 1. `EASE`: `arrive`, `leave`, `move`, `camera`, `shunt`.
- `weighted(frame, fps, at, 'type' | 'card' | 'object' | 'icon')`: a spring by weight; type never bounces.
- `<Land at weight from={{ y: 60 }} exitAt>`, `readFrames(text)`, `travelFrames(px)`, `unevenOffsets(n)`.
- `<OneTake scenes stations render>`: beats on one canvas and a camera between them. `CameraPath`, `followCamera`.
- `AnimatedCounter`, `Reveal`, `KineticText`, `Stagger`, `DepthLayer`.
- 3D, only when a beat needs depth: `import {Stage3D} from '@studio/stage3d'` (a lit stage in the page's colours, with a
  keyed camera and labels that follow it); your objects are its three.js children.

## The storyboard's own scenes

`StoryboardVideo` (the whole thing), `SceneOf`, `ScreenScene`, `ListScene`, `StatScene`, `CompareScene`, `QuoteScene`,
`TerminalScene`, `CardScene`, `CalloutScene`, `TitleScene`, `StatementScene`, `MediaScene`, `Masthead`.

## A hand-written opening over the storyboard

```tsx
import React from 'react';
import {Sequence, useCurrentFrame} from 'remotion';
import {beat, Cue, EASE, findBox, Headline, motionProgress, PaletteStage, regionFor, saidAt, Screen, shot, StoryboardVideo, useLayout} from '@studio/kit';

function Opening() {
  const {head, pic} = useLayout();
  const hook = beat('hook');
  const page = shot('page-example-com-01.png');
  const price = findBox(page.boxes, 'Total due');
  const at = saidAt(hook.words, 'bill', 20);
  return <PaletteStage>
    <Headline text="The bill *doubled*" box={head} still markAt={at}/>
    <Screen shot={page} box={pic} looks={[{at: 0, region: regionFor(page, pic.w/pic.h, price, 2)}, {at: 4, region: regionFor(page, pic.w/pic.h, price), move: 26}]}
      marks={price ? [{b: price, at, kind: 'ring'}] : []}/>
    <Cue name="pop" at={at}/>
  </PaletteStage>;
}

export default function Video() {
  const hook = beat('hook');
  return <>
    <StoryboardVideo/>
    <Sequence durationInFrames={hook.frames} name="Opening"><Opening/></Sequence>
  </>;
}
```

For a whole video by hand, leave `StoryboardVideo` out, give each beat its own `<Sequence from={beat.from}>`, and add
`<Masthead/>` last. Voice, music and captions are never yours to add: the render mixes them in.
