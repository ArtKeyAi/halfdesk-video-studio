// A whole video from its storyboard: each scene on a sheet that slides over the last, scenes that share a picture held on
// one sheet while the camera travels inside it, the channel's mark after the hook, and the closing line over the last
// picture. A hand-written Video.tsx replaces this, and can still use any part of it.
import React from 'react';
import {Sequence} from 'remotion';
import {BrandMark, FieldContext, Headline, HOOK, PaletteStage, Signoff, useLayout} from './editorial';
import {regionFor} from './frame';
import {Screen, Sheet, SLIDE, Tag, windowIn, type Side} from './paper';
import {CalloutScene, CardScene, CompareScene, ListScene, MediaScene, pictureOf, QuoteScene, ScreenScene, StatementScene, StatScene, TerminalScene, TitleScene} from './scenes';
import {onColor, PALETTE, STUDIO, subject, type Beat} from './theme';

/** The last scene: the picture the video was about stays up, with the title over it and the closing line across it. */
function EndScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const title = typeof beat.visual.props?.title === 'string' ? beat.visual.props.title : beat.headline;
  const cta = typeof beat.visual.props?.cta === 'string' ? beat.visual.props.cta : '';
  const line = typeof beat.visual.props?.line === 'string' ? beat.visual.props.line : undefined;
  const last = pictureOf(beat) ?? [...STUDIO.beats].slice(0, beat.index).reverse().map(pictureOf).find((s) => s?.kind === 'screenshot') ?? null;
  const box = last ? windowIn({...layout.pic, h: layout.pic.h*(layout.tall ? .84 : .74)}, last, layout.wide) : null;
  const band = layout.tall ? 1090 : layout.H - (layout.wide ? 250 : 220);
  return <>
    {title && <Headline text={title} box={box ? layout.head : {...layout.full, h: layout.full.h*.6}} max={box ? 96 : 150} lines={box ? 2 : 3} align={box ? 'top' : 'middle'} at={2}/>}
    {last && box && <Screen shot={last} box={box} looks={[{at: 0, region: regionFor(last, box.w/box.h)}]}/>}
    {cta && <Sequence from={8} layout="none" name="Closing line"><Signoff text={cta} line={line} top={band} height={layout.tall ? 200 : 170}/></Sequence>}
  </>;
}

/** The scene a beat's visual asks for. */
export function SceneOf({beat}: {beat: Beat}) {
  const {kind, template} = beat.visual;
  if (pictureOf(beat)) {
    if (kind === 'screenshot') return <ScreenScene beats={[beat]}/>;
    if (kind !== 'motion' && kind !== 'color') return <MediaScene beat={beat}/>;
  }
  if (kind !== 'motion') return <StatementScene beat={beat}/>;
  switch (template) {
    case 'title': case 'intro': return <TitleScene beat={beat}/>;
    case 'callout': return <CalloutScene beat={beat}/>;
    case 'list': return <ListScene beat={beat}/>;
    case 'stat': return <StatScene beat={beat}/>;
    case 'compare': return <CompareScene beat={beat}/>;
    case 'quote': return <QuoteScene beat={beat}/>;
    case 'terminal': return <TerminalScene beat={beat}/>;
    case 'card': return <CardScene beat={beat}/>;
    case 'end-screen': return <EndScene beat={beat}/>;
    default: return <StatementScene beat={beat}/>;
  }
}

/** Consecutive scenes on the same picture are one shot. */
export function shotsOf(beats: readonly Beat[]): Beat[][] {
  const groups: Beat[][] = [];
  for (const beat of beats) {
    const group = groups[groups.length - 1], before = group?.[group.length - 1];
    const same = before && beat.visual.kind === 'screenshot' && before.visual.kind === 'screenshot' && beat.visual.asset && beat.visual.asset === before.visual.asset && (beat.field ?? null) === (before.field ?? null) && pictureOf(beat);
    if (group && same) group.push(beat);
    else groups.push([beat]);
  }
  return groups;
}

/** The channel's mark, from after the hook until the closing line. It sits above the sheets and stays readable on a field. */
export function Masthead() {
  const last = STUDIO.beats[STUDIO.beats.length - 1];
  const until = last?.visual.template === 'end-screen' ? last.from + 8 : STUDIO.frames;
  if (!STUDIO.brand.masthead || until <= HOOK.brandAfterFrames + 20) return null;
  return <Sequence from={HOOK.brandAfterFrames} durationInFrames={until - HOOK.brandAfterFrames} layout="none" name="Channel mark">
    <BrandMark style={{padding: '8px 16px 8px 12px', marginLeft: -12, marginTop: -8, background: PALETTE.ground}}/>
  </Sequence>;
}

const SIDES: Side[] = ['right', 'bottom', 'right', 'left', 'bottom'];

export function StoryboardVideo() {
  const shots = shotsOf(STUDIO.beats);
  const {pic} = useLayout();
  return <PaletteStage>
    {shots.map((group, i) => {
      const first = group[0];
      if (!first) return null;
      const next = shots[i + 1]?.[0];
      const inAt = i === 0 ? undefined : Math.max(0, first.from - 4);
      const field = subject(first.field) ?? (first.visual.kind === 'color' ? subject(first.visual.color) ?? PALETTE.accent : undefined);
      const frames = (next ? next.from : STUDIO.frames) - first.from;
      const overlay = first.overlay?.template === 'lower-third' ? first.overlay.props : null;
      return <FieldContext.Provider key={first.id} value={field}><Sheet inAt={inAt} from={first.visual.template === 'card' ? 'top' : SIDES[i % SIDES.length]} until={next ? next.from - 4 + SLIDE : undefined} bg={field} color={field ? onColor(field) : undefined}>
        <Sequence from={first.from} durationInFrames={frames + SLIDE} layout="none" name={group.map((b) => b.id).join(' + ')}>
          {group.length > 1 || (first.visual.kind === 'screenshot' && pictureOf(first)) ? <ScreenScene beats={group}/> : <SceneOf beat={first}/>}
          {overlay && <>
            <Tag x={pic.x} y={pic.y + pic.h + 66} at={12} size={46} color="inherit">{String(overlay.name ?? '')}</Tag>
            {overlay.role ? <Tag x={pic.x} y={pic.y + pic.h + 124} at={18} size={32} color="inherit" style={{opacity: .7}}>{String(overlay.role)}</Tag> : null}
          </>}
        </Sequence>
      </Sheet></FieldContext.Provider>;
    })}
    <Masthead/>
  </PaletteStage>;
}
export default StoryboardVideo;
