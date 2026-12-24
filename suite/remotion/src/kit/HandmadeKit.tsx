import React, {useMemo} from 'react';
import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import {getStroke} from 'perfect-freehand';
import rough from 'roughjs';
import type {Options as RoughOptions, Drawable} from 'roughjs/bin/core';
import {EASE, motionProgress, type Ease} from './MotionKit';

// Hand-made marks. Code-written SVG reads as machine-made when every line has one width and every shape is perfect, so
// these give variable-width strokes and sketchy shapes. Everything is seeded (never Math.random), so frames rendered
// side by side agree. Use them where a person would mark: a ring or an underline on a capture, never on type.

/** x, y and pressure (0-1). */
export type Pt = [number, number, number];
const TAU = Math.PI*2;
const rnd = (seed: string | number, key: string | number) => random(`${seed}:${key}`);
// Low-frequency wobble from two seeded sines, so a line wavers like a hand instead of jittering.
const wobbleAt = (seed: string | number, t: number, amp: number) =>
  amp*(.6*Math.sin(t*TAU*1.3 + rnd(seed, 'a')*TAU) + .4*Math.sin(t*TAU*2.7 + rnd(seed, 'b')*TAU));
// Pressure: quick press-in, an uneven middle, a lift-off.
const pressureAt = (seed: string | number, t: number) =>
  (.62 + .18*Math.sin(t*TAU*1.1 + rnd(seed, 'p')*TAU))*Math.min(1, t/.08 + .35)*Math.min(1, (1 - t)/.12 + .25);

type LineOptions = {seed?: string | number; bow?: number; wobble?: number; steps?: number};
/** A hand-drawn straight line: a slight bow (fraction of length) to a seeded side, plus a slow wobble (px). */
export function handLine(x1: number, y1: number, x2: number, y2: number, {seed = 1, bow = .035, wobble = 1.6, steps}: LineOptions = {}): Pt[] {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const n = steps ?? Math.max(8, Math.round(len/12));
  const nx = -(y2 - y1)/len, ny = (x2 - x1)/len;
  const bowPx = (rnd(seed, 'side') < .5 ? -1 : 1)*bow*len*(.6 + .4*rnd(seed, 'bow'));
  return Array.from({length: n + 1}, (_, i): Pt => {
    const t = i/n, off = bowPx*4*t*(1 - t) + wobbleAt(seed, t, wobble);
    return [x1 + (x2 - x1)*t + nx*off, y1 + (y2 - y1)*t + ny*off, pressureAt(seed, t)];
  });
}
/** Joined hand-drawn segments through the given corners. */
export function handPolyline(vertices: readonly [number, number][], {seed = 1, ...rest}: LineOptions = {}): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i < vertices.length; i++) {
    const [a, b] = [vertices[i - 1], vertices[i]];
    const seg = handLine(a[0], a[1], b[0], b[1], {seed: `${seed}-${i}`, ...rest});
    out.push(...(i === 1 ? seg : seg.slice(1)));
  }
  const n = out.length - 1;
  return out.map(([x, y], i) => [x, y, pressureAt(seed, n ? i/n : 0)]);
}
/** A hand-drawn ellipse: starts at a seeded angle, runs past the start (`overlap` of a turn) and doesn't quite close. */
export function handEllipse(cx: number, cy: number, rx: number, ry: number, {seed = 1, overlap = .14, wobble = .035, steps = 72}: {seed?: string | number; overlap?: number; wobble?: number; steps?: number} = {}): Pt[] {
  const start = rnd(seed, 'start')*TAU, drift = (rnd(seed, 'drift') - .5)*.12, tilt = (rnd(seed, 'tilt') - .5)*.2;
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  return Array.from({length: steps + 1}, (_, i): Pt => {
    const t = i/steps, a = start + TAU*(1 + overlap)*t;
    const k = 1 + wobble*Math.sin(t*TAU*1.7 + rnd(seed, 'k')*TAU) + drift*t;
    const x = rx*k*Math.cos(a), y = ry*k*Math.sin(a);
    return [cx + x*cos - y*sin, cy + x*sin + y*cos, pressureAt(seed, t)];
  });
}
/** A quick underline that rises slightly to the right. */
export const handUnderline = (x: number, y: number, width: number, {seed = 1, rise = -6}: {seed?: string | number; rise?: number} = {}) =>
  handLine(x, y, x + width, y + rise, {seed, bow: .02, wobble: 1.2});
/** Shaft and head as two strokes; draw the head after the shaft. */
export function handArrow(x1: number, y1: number, x2: number, y2: number, {seed = 1, head = 26}: {seed?: string | number; head?: number} = {}) {
  const angle = Math.atan2(y2 - y1, x2 - x1), spread = .48 + .1*rnd(seed, 'spread');
  const wing = (o: number): [number, number] => [x2 - head*Math.cos(angle + o), y2 - head*Math.sin(angle + o)];
  return {shaft: handLine(x1, y1, x2, y2, {seed, bow: .05}), head: handPolyline([wing(spread), [x2, y2], wing(-spread)], {seed: `${seed}-head`, wobble: .6})};
}

const avg = (a: number, b: number) => (a + b)/2;
function outlinePath(points: number[][]): string {
  if (points.length < 4) return '';
  const f = (n: number) => n.toFixed(2);
  let [a, b] = points;
  const c = points[2];
  let d = `M${f(a[0])},${f(a[1])} Q${f(b[0])},${f(b[1])} ${f(avg(b[0], c[0]))},${f(avg(b[1], c[1]))} T`;
  for (let i = 2; i < points.length - 1; i++) {
    a = points[i]; b = points[i + 1];
    d += `${f(avg(a[0], b[0]))},${f(avg(a[1], b[1]))} `;
  }
  return d + 'Z';
}
/** A variable-width ink stroke (perfect-freehand) that draws itself on from `at`. Use inside an <svg>.
 *  Width follows the points' pressure; ends taper. */
export function HandStroke({points, at = 0, duration = 16, ease = EASE.arrive, size = 10, color = 'currentColor', thinning = .6, opacity = 1}: {
  points: readonly Pt[]; at?: number; duration?: number; ease?: Ease; size?: number; color?: string; thinning?: number; opacity?: number;
}) {
  const p = motionProgress(useCurrentFrame(), at, duration, ease);
  if (p <= 0 || points.length < 2) return null;
  const visible = points.slice(0, Math.max(2, Math.ceil(points.length*p)));
  const outline = getStroke(visible as unknown as number[][], {size, thinning, smoothing: .6, streamline: .35, simulatePressure: false, last: p >= 1,
    start: {taper: size*2}, end: {taper: p >= 1 ? size*3 : 0}});
  return <path d={outlinePath(outline)} fill={color} opacity={opacity}/>;
}

/** A sketchy rough.js shape that draws on: outline first, then its fill. Use inside an <svg>. `seed` is required so
 *  every render draws the same wobble; vary it (and roughness 0.6-1.2, bowing 0.5-1.5) between shapes. */
export type RoughSpec = {kind: 'rect'; x: number; y: number; w: number; h: number} | {kind: 'ellipse'; cx: number; cy: number; w: number; h: number}
  | {kind: 'line'; x1: number; y1: number; x2: number; y2: number} | {kind: 'polygon'; points: [number, number][]} | {kind: 'path'; d: string};
const generator = rough.generator();
function drawRough(s: RoughSpec, o: RoughOptions): Drawable {
  switch (s.kind) {
    case 'rect': return generator.rectangle(s.x, s.y, s.w, s.h, o);
    case 'ellipse': return generator.ellipse(s.cx, s.cy, s.w, s.h, o);
    case 'line': return generator.line(s.x1, s.y1, s.x2, s.y2, o);
    case 'polygon': return generator.polygon(s.points, o);
    case 'path': return generator.path(s.d, o);
  }
}
export function RoughShape({shape, seed, at = 0, duration = 18, ease = EASE.arrive, stroke = 'currentColor', strokeWidth = 3, roughness = 1, bowing = 1, fill, fillStyle = 'hachure', options}: {
  shape: RoughSpec; seed: number; at?: number; duration?: number; ease?: Ease; stroke?: string; strokeWidth?: number; roughness?: number; bowing?: number;
  fill?: string; fillStyle?: RoughOptions['fillStyle']; options?: RoughOptions;
}) {
  const frame = useCurrentFrame();
  const key = JSON.stringify([shape, seed, stroke, strokeWidth, roughness, bowing, fill, fillStyle, options]);
  const sets = useMemo(() => {
    // rough.js copies undefined over its defaults, so pass only the options that are set.
    const o = Object.fromEntries(Object.entries({seed: Math.max(1, Math.round(seed)), stroke, strokeWidth, roughness, bowing, fill, fillStyle, ...options})
      .filter(([, v]) => v !== undefined)) as RoughOptions;
    return drawRough(shape, o).sets.map((set) => ({type: set.type, d: generator.opsToPath(set)}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const p = motionProgress(frame, at, duration, ease);
  if (p <= 0) return null;
  const outline = Math.min(1, p/.65), filling = Math.max(0, (p - .65)/.35);
  const fillWidth = options?.fillWeight ?? strokeWidth/2;
  return <g>{sets.map((s, i) => s.type === 'fillPath'
    ? <path key={i} d={s.d} fill={fill} stroke="none" opacity={filling}/>
    : <path key={i} d={s.d} fill="none" stroke={s.type === 'path' ? stroke : fill} strokeWidth={s.type === 'path' ? strokeWidth : fillWidth}
        strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - (s.type === 'path' ? outline : filling)}/>)}</g>;
}

/** Hand-made cadence: hold each drawing pose for `step` frames ("on twos" at 2). Keep cursors and UI at full rate. */
export const onTwos = (frame: number, step = 2) => Math.floor(frame/step)*step;

