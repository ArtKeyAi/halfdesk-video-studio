import React from 'react';
import {Img, useCurrentFrame} from 'remotion';
import {MOTION, motionProgress, type CameraKey} from './MotionKit';

// Screen demos: an animated cursor, a camera that follows it, and page captures from helpers/capture-page.mjs.
// Coordinates are scene pixels = capture image pixels, so points from capture.json can be used directly.

export type CursorVariant = 'arrow' | 'hand';
/** The cursor arrives at (x, y) on `frame`; it travels during the `travel` frames before that (default 16) and rests otherwise. */
export type CursorKey = {frame: number; x: number; y: number; click?: boolean; cursor?: CursorVariant; travel?: number; arc?: number; zoom?: number};
const sortKeys = <T extends {frame: number}>(keys: readonly T[]) => [...keys].sort((a, b) => a.frame - b.frame);

/** Pure: cursor position and look at a frame. Moves ease in/out along a slight arc. */
export function cursorAt(keys: readonly CursorKey[], frame: number): {x: number; y: number; cursor: CursorVariant} {
  if (!keys.length) throw new Error('ScreenCursor needs at least one key');
  const sorted = sortKeys(keys);
  if (frame <= sorted[0].frame) return {x: sorted[0].x, y: sorted[0].y, cursor: sorted[0].cursor ?? 'arrow'};
  for (let i = 1; i < sorted.length; i++) {
    const k = sorted[i], prev = sorted[i-1];
    if (frame > k.frame) continue;
    const moveStart = Math.max(prev.frame, k.frame - (k.travel ?? 16));
    const p = motionProgress(frame, moveStart, k.frame - moveStart, MOTION.travel);
    const dx = k.x - prev.x, dy = k.y - prev.y, dist = Math.hypot(dx, dy) || 1;
    const bow = (k.arc ?? .12)*dist*Math.sin(Math.PI*p);
    return {x: prev.x + dx*p - dy/dist*bow, y: prev.y + dy*p + dx/dist*bow, cursor: (p > .6 ? k.cursor : prev.cursor) ?? 'arrow'};
  }
  const last = sorted[sorted.length-1];
  return {x: last.x, y: last.y, cursor: last.cursor ?? 'arrow'};
}
/** Frames on which the cursor clicks: handy for <Sfx name="click" at={f}/>. */
export const clickFrames = (keys: readonly CursorKey[]) => sortKeys(keys).filter((k) => k.click).map((k) => k.frame);

const ARROW = {w: 16, h: 24, hotspot: [1.5, 1.5], shapes: [<path key="a" d="M1.5 1.5 L1.5 19.5 L6 15.3 L9 22.2 L11.9 21 L8.9 14.2 L14.6 14.2 Z"/>]};
const HAND = {w: 24, h: 28, hotspot: [10.8, 1.2], shapes: [
  <rect key="f" x="8.5" y="1.2" width="4.6" height="15" rx="2.3"/>, <rect key="m" x="12.6" y="8.6" width="4.4" height="10" rx="2.2"/>,
  <rect key="r" x="16.5" y="10" width="4.2" height="9" rx="2.1"/>,
  <path key="p" d="M8.5 13 L20.7 14 L20.7 20 C20.7 24.6 17.8 27 13.8 27 L11.4 27 C8.8 27 7.3 25.8 6.1 23.6 L3.3 18.4 C2.7 17.2 3.8 15.8 5.1 16.3 L8.5 18.2 Z"/>]};

/** Enlarged vector cursor with press and click ripple. Place it inside the same CameraPath as the page capture. */
export function ScreenCursor({keys, size = 72, color = '#FFD000', fill = '#FFFFFF', outline = '#111111'}: {keys: readonly CursorKey[]; size?: number; color?: string; fill?: string; outline?: string}) {
  const frame = useCurrentFrame();
  const {x, y, cursor} = cursorAt(keys, frame);
  const shape = cursor === 'hand' ? HAND : ARROW, unit = size/shape.h;
  const clicks = clickFrames(keys);
  const press = clicks.reduce((m, c) => Math.max(m, motionProgress(frame, c-3, 3, MOTION.linear)*(1 - motionProgress(frame, c, 7, MOTION.settle))), 0);
  return <>
    {clicks.filter((c) => frame >= c && frame < c + 26).map((c) => {
      const flash = motionProgress(frame, c, 12, MOTION.linear), fr = size*(.3 + .25*flash);
      return <React.Fragment key={c}>
        <div style={{position: 'absolute', left: x - fr, top: y - fr, width: 2*fr, height: 2*fr, borderRadius: '50%', background: color, opacity: .6*(1-flash), pointerEvents: 'none'}}/>
        {[0, 6].map((delay) => {
          if (frame < c + delay) return null;
          const q = motionProgress(frame, c + delay, 20, MOTION.settle), fade = motionProgress(frame, c + delay, 20, MOTION.linear), r = size*(.22 + 1.05*q);
          return <div key={delay} style={{position: 'absolute', left: x - r, top: y - r, width: 2*r, height: 2*r, borderRadius: '50%', boxSizing: 'border-box', border: `${Math.max(3, size*.16*(1-fade))}px solid ${color}`, opacity: (1-fade)*(delay ? .7 : 1), pointerEvents: 'none'}}/>;
        })}
      </React.Fragment>;
    })}
    <svg width={shape.w*unit} height={size} viewBox={`0 0 ${shape.w} ${shape.h}`} style={{position: 'absolute', left: x - shape.hotspot[0]*unit, top: y - shape.hotspot[1]*unit, overflow: 'visible', transformOrigin: `${shape.hotspot[0]*unit}px ${shape.hotspot[1]*unit}px`, transform: `scale(${1 - .18*press})`, filter: `drop-shadow(0 ${size*.06}px ${size*.08}px rgba(0,0,0,.35))`}}>
      <g fill={outline} stroke={outline} strokeWidth={2.2} strokeLinejoin="round">{shape.shapes}</g>
      <g fill={fill}>{shape.shapes}</g>
    </svg>
  </>;
}

/** Camera keys that follow a cursor path, clamped so the view stays on the capture.
 *  zoom: normal zoom (1 = native capture pixels); clickZoom: tighter framing on clicks; deadzone: screen px of cursor movement the camera ignores. */
export function followCamera(cursor: readonly CursorKey[], {viewport, bounds, zoom = 1, clickZoom, startZoom, lag = 4, travel = 22, deadzone = 140}: {
  viewport: {width: number; height: number}; bounds?: {width: number; height: number}; zoom?: number; clickZoom?: number; startZoom?: number; lag?: number; travel?: number; deadzone?: number;
}): CameraKey[] {
  const sorted = sortKeys(cursor);
  if (!sorted.length) return [];
  const clamp = (x: number, y: number, z: number) => {
    const hw = viewport.width/2/z, hh = viewport.height/2/z;
    const fit = (v: number, half: number, size?: number) => size === undefined ? v : size <= 2*half ? size/2 : Math.min(size - half, Math.max(half, v));
    return {x: fit(x, hw, bounds?.width), y: fit(y, hh, bounds?.height)};
  };
  const z0 = startZoom ?? sorted[0].zoom ?? zoom;
  const keys: CameraKey[] = [{frame: sorted[0].frame, ...clamp(sorted[0].x, sorted[0].y, z0), zoom: z0}];
  for (const k of sorted.slice(1)) {
    const z = k.zoom ?? (k.click && clickZoom ? clickZoom : zoom);
    const target = clamp(k.x, k.y, z), last = keys[keys.length-1];
    if (Math.hypot(target.x - last.x, target.y - last.y)*z < deadzone && Math.abs(z - (last.zoom ?? 1)) < .01) continue;
    keys.push({frame: Math.max(k.frame + lag, last.frame + 1), ...target, zoom: z, duration: travel});
  }
  return keys;
}

/** Capture images shown in order; each takes over at `from` with a short cross-fade. Size in capture pixels. */
export type Shot = {src: string; from: number; width: number; height: number};
export function ShotStack({shots, fade = 6}: {shots: readonly Shot[]; fade?: number}) {
  const frame = useCurrentFrame();
  const sorted = sortKeys(shots.map((s) => ({...s, frame: s.from})));
  let active = 0;
  sorted.forEach((s, i) => { if (frame >= s.from) active = i; });
  const current = sorted[active], previous = sorted[active-1];
  const p = motionProgress(frame, current.from, fade, MOTION.linear);
  const img = (s: Shot, opacity: number) => <Img key={s.src} src={s.src} style={{position: 'absolute', left: 0, top: 0, width: s.width, height: s.height, opacity}}/>;
  return <>{previous && p < 1 ? img(previous, 1) : null}{img(current, previous ? p : 1)}</>;
}

/** capture.json written by helpers/capture-page.mjs (points and sizes in image pixels). */
export type Capture = {
  url: string; viewport: {width: number; height: number}; scale: number; image: {width: number; height: number}; shots: string[];
  steps: {action: string; target?: string; point?: {x: number; y: number}; box?: {x: number; y: number; width: number; height: number}; shot: string; t: number}[];
  video: {file: string; width: number; height: number} | null;
};
/** Turn a capture into a starting cursor path and shot list: one step every `gap` frames from `start`.
 *  `base` is the public folder, e.g. staticFile('projects/my-video/capture/'). Edit the result freely. */
export function fromCapture(capture: Capture, {base, start = 20, gap = 45, entry}: {base: string; start?: number; gap?: number; entry?: {x: number; y: number}}) {
  const {width, height} = capture.image;
  const at = entry ?? {x: width*.72, y: height*.78};
  const cursor: CursorKey[] = [{frame: 0, ...at}];
  const shots: Shot[] = [{src: base + capture.shots[0], from: 0, width, height}];
  capture.steps.forEach((step, i) => {
    const frame = start + i*gap;
    if (step.point) cursor.push({frame, ...step.point, click: step.action === 'click', cursor: step.action === 'click' || step.action === 'hover' ? 'hand' : 'arrow'});
    if (step.shot && step.shot !== shots[shots.length-1].src.slice(base.length)) shots.push({src: base + step.shot, from: frame + (step.action === 'click' ? 4 : 0), width, height});
  });
  return {cursor, shots};
}
