// Paper and marks: cards that hold real pictures, a highlighter, a hand-drawn ring, small tags, and full-frame sheets
// that slide over each other. The camera never travels between sheets; it moves inside a picture instead.
import React from 'react';
import {Img, Loop, OffthreadVideo, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TYPE, useLayout} from './editorial';
import {mixRegion, regionFor, type Rect} from './frame';
import {handEllipse, handUnderline, HandStroke} from './HandmadeKit';
import {EASE, motionProgress, type Ease} from './MotionKit';
import {ScreenCursor, type CursorKey} from './ScreenKit';
import {Sfx, type SfxName} from './sfx';
import {PALETTE, soft, STUDIO, type Box, type Shot} from './theme';

export const mix = (a: number, b: number, p: number) => a + (b - a)*p;

/** A card for a real picture: white, an ink hairline, a soft ink shadow. */
export const PAPER: React.CSSProperties = {background: PALETTE.white, outline: `1px solid ${soft(.5)}`, boxShadow: `0 14px 34px ${soft(.16)}`};

/** A sound from the studio's library, unless the Brand kit turned sounds off. Clicks, typing, pops and ticks only: camera
 *  moves and slides stay silent. */
export function Cue({name, at, volume, vary = 2}: {name: SfxName; at: number; volume?: number; vary?: number}) {
  return STUDIO.brand.sound ? <Sfx name={name} at={at} volume={volume} vary={vary}/> : null;
}

/** Lands from below (or above, dy < 0) at `at`, and leaves the other way at `out`. */
export function Lands({at, out, dy = 40, children, style}: {at: number; out?: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties}) {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = motionProgress(frame, at, 12, EASE.arrive), q = out === undefined ? 0 : motionProgress(frame, out, 9, EASE.leave);
  if (q >= 1) return null;
  return <div style={{position: 'absolute', left: 0, top: 0, width: '100%', transform: `translateY(${dy*(1 - p) - dy*.8*q}px)`, opacity: Math.min(1, (frame - at)/3)*(1 - q), ...style}}>{children}</div>;
}

/** A small label in the page's type. It lands on `at`; `out` sends it away. */
export function Tag({x, y, at = 0, out, children, color = soft(.62), size = 30, style}: {x: number; y: number; at?: number; out?: number; children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties}) {
  const frame = useCurrentFrame();
  const p = motionProgress(frame, at, 10, EASE.arrive), q = out === undefined ? 0 : motionProgress(frame, out, 8, EASE.leave);
  if (p <= 0 || q >= 1) return null;
  return <div style={{position: 'absolute', left: x, top: y, ...TYPE.label, fontSize: size, fontWeight: 620, lineHeight: 1.15, color, whiteSpace: 'nowrap', opacity: Math.min(1, (frame - at)/3)*(1 - q), transform: `translateY(${16*(1 - p) - 12*q}px)`, ...style}}>{children}</div>;
}

/** A highlighter pass over a box, drawn left to right; the type under it stays black. Its ends are uneven, like a hand's. */
export function Marker({b, at, dur = 12, seed, color = PALETTE.accent}: {b: Box; at: number; dur?: number; seed: string; color?: string}) {
  const p = motionProgress(useCurrentFrame(), at, dur, EASE.arrive);
  if (p <= 0) return null;
  const r = (k: string) => random(`${seed}-${k}`);
  const edge = (k: string) => 2 + r(k)*6;
  const clip = `polygon(${edge('a')}px ${r('b')*3}px, 100% ${edge('c')*.4}px, calc(100% - ${edge('d')}px) 100%, 0 calc(100% - ${r('e')*3}px))`;
  return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w*p, height: b.h, background: color, mixBlendMode: 'multiply', transform: `rotate(${(r('t') - .5)*.9}deg)`, transformOrigin: '0 0', clipPath: clip}}/>;
}

/** Where the camera looks on a picture: it sets off toward `region` at `at` and takes `move` frames. */
export type Look = {at: number; region: Rect; move?: number; easing?: Ease};
/** A mark on a picture, in the picture's own pixels, so it stays on its words while the camera moves. */
export type Mark = {b: Rect; at: number; kind: 'marker' | 'ring' | 'underline'; color?: string; until?: number};

/** Pure: the region in view at a frame. */
export function regionAt(looks: readonly Look[], frame: number): Rect {
  const sorted = [...looks].sort((a, b) => a.at - b.at);
  let region = sorted[0]?.region;
  if (!region) throw new Error('A screen needs at least one look.');
  for (const look of sorted.slice(1)) {
    if (frame < look.at) break;
    region = mixRegion(region, look.region, motionProgress(frame, look.at, look.move ?? 30, look.easing ?? EASE.camera));
  }
  return region;
}

/** The window a picture gets in a box: the whole box, or shorter when the picture is wider than the box. `crop` lets a
 *  wide picture lose some of its sides to stand taller: 0 shows all of its width, 1 always fills the box. */
export function windowIn(box: Box, picture: {w: number; h: number}, middle = false, crop = 0): Box {
  const whole = Math.min(box.h, box.w*picture.h/picture.w);
  const h = whole + (box.h - whole)*crop;
  return {...box, h, y: middle ? box.y + (box.h - h)/2 : box.y};
}

/**
 * A real picture on a paper card, with a camera that moves inside it, marks drawn on its words and a cursor that clicks.
 * Everything is placed in the picture's own pixels; `regionFor` and `findBox` give the crop and the words' box.
 */
export function Screen({shot, box, looks, marks = [], cursor, drift = .02, paper = true, tag}: {shot: Shot; box: Box; looks: readonly Look[]; marks?: readonly Mark[]; cursor?: readonly CursorKey[]; drift?: number; paper?: boolean; tag?: string | null}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const region = regionAt(looks, frame);
  // A slow push while the camera rests, so a held picture is never a frozen one.
  const push = 1 + drift*frame/fps/2;
  const s = box.w/region.w;
  const cx = (region.x + region.w/2)*s, cy = (region.y + region.h/2)*s;
  const seen = marks.filter((m) => frame >= m.at && (m.until === undefined || frame < m.until));
  return <>
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, overflow: 'hidden', ...(paper ? PAPER : {})}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: shot.w*s, height: shot.h*s, transform: `translate(${box.w/2 - cx}px, ${box.h/2 - cy}px) scale(${push})`, transformOrigin: `${cx}px ${cy}px`}}>
        <Img src={staticFile(shot.src)} style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', maxWidth: 'none'}}/>
        {seen.filter((m) => m.kind === 'marker').map((m, i) => <Marker key={i} seed={`mark-${m.b.x}-${m.b.y}`} at={m.at} color={m.color} b={{x: (m.b.x - 6)*s, y: (m.b.y - 3)*s, w: (m.b.w + 12)*s, h: (m.b.h + 6)*s}}/>)}
        <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={shot.w*s} height={shot.h*s}>
          {seen.filter((m) => m.kind !== 'marker').map((m, i) => {
            const seed = `ring-${m.b.x}-${m.b.y}`;
            const b = {x: m.b.x*s, y: m.b.y*s, w: m.b.w*s, h: m.b.h*s};
            const points = m.kind === 'ring' ? handEllipse(b.x + b.w/2, b.y + b.h/2, b.w/2 + 24, b.h/2 + 18, {seed, overlap: .16}) : handUnderline(b.x, b.y + b.h + 8, b.w, {seed});
            return <HandStroke key={i} points={points} at={m.at} duration={13} size={m.kind === 'ring' ? 9 : 11} color={m.color ?? PALETTE.accent}/>;
          })}
        </svg>
        {cursor && cursor.length > 0 && <ScreenCursor keys={cursor.map((k) => ({...k, x: k.x*s, y: k.y*s}))} size={66} color={PALETTE.accent}/>}
      </div>
    </div>
    {tag && <Tag x={box.x} y={box.y + box.h + 18} at={8} size={28}>{tag}</Tag>}
  </>;
}

/** Footage or a photo in a box, cropped to fill it; short footage loops. */
export function Media({shot, box, from = 0, paper = true, drift = .03}: {shot: Shot; box: Box; from?: number; paper?: boolean; drift?: number}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const style: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover'};
  const start = Math.round(from*fps);
  const clip = <OffthreadVideo src={staticFile(shot.src)} muted trimBefore={start} style={style}/>;
  const length = shot.seconds ? Math.max(1, Math.floor(shot.seconds*fps) - start - 1) : 0;
  return <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, overflow: 'hidden', ...(paper ? PAPER : {})}}>
    {shot.seconds ? <Loop durationInFrames={length} layout="none">{clip}</Loop> : <Img src={staticFile(shot.src)} style={{...style, transform: `scale(${1 + drift*frame/fps/2})`}}/>}
  </div>;
}

export const SLIDE = 12;
export type Side = 'left' | 'right' | 'top' | 'bottom';
const toward = (side: Side): [number, number] => ({left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1]}[side] as [number, number]);
/** A full-frame sheet that slides in over the last one from `from` at `inAt` (without `inAt` it is simply there), with a
 *  thin shadow on its moving edge. `until` takes it away once the next one covers it. Slides are silent. */
export function Sheet({inAt, from = 'right', until, bg = PALETTE.ground, color, children}: {inAt?: number; from?: Side; until?: number; bg?: string; color?: string; children: React.ReactNode}) {
  const frame = useCurrentFrame();
  const {W, H} = useLayout();
  if ((inAt !== undefined && frame < inAt) || (until !== undefined && frame >= until)) return null;
  const p = inAt === undefined ? 1 : motionProgress(frame, inAt, SLIDE, EASE.arrive);
  const [dx, dy] = toward(from);
  return <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, background: bg, color: color ?? PALETTE.ink, overflow: 'hidden', transform: `translate(${W*dx*(1 - p)}px, ${H*dy*(1 - p)}px)`, boxShadow: p < 1 ? `${-dx*18}px ${-dy*18}px 38px ${soft(.22)}` : undefined}}>{children}</div>;
}

/** A slow, steady push on a still page. */
export function Push({frames, peak = 1.03, children}: {frames: number; peak?: number; children: React.ReactNode}) {
  const {W, H} = useLayout();
  const s = 1 + (peak - 1)*motionProgress(useCurrentFrame(), 0, frames, (t) => t);
  return <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '50% 42%', transform: `scale(${s})`}}>{children}</div>;
}
export {regionFor};
