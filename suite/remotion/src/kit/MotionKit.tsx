// Motion for authored scenes: cameras, reveals, role-based curves, springs by weight and the one-take camera.
// Every value is a function of the frame, so any frame can be rendered on its own.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type Ease = (value: number) => number;
export const MOTION = {settle: Easing.bezier(.16, 1, .3, 1), travel: Easing.bezier(.65, 0, .35, 1), exit: Easing.bezier(.7, 0, .84, 0), linear: Easing.linear};
/** Pure, clamped and seekable. Times are relative to the surrounding Sequence. */
export function motionProgress(frame: number, start = 0, duration = 18, easing: Ease = MOTION.settle): number {
  if (duration <= 0) return frame >= start ? 1 : 0;
  return interpolate(frame, [start, start+duration], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
}
const mix = (a: number, b: number, p: number) => a+(b-a)*p;
type Timed = {start?: number; duration?: number; easing?: Ease};
type Wrapped = Timed & {children: React.ReactNode; style?: React.CSSProperties};
export type CameraPose = {x: number; y: number; zoom?: number; rotate?: number};

/** x/y are scene coordinates at the centre of the camera view. One move; use CameraPath for several. */
export function CameraRig({children, from, to, start = 0, duration = 30, easing = MOTION.travel, style}: Wrapped & {from?: CameraPose; to: CameraPose}) {
  const {width, height} = useVideoConfig();
  const initial = from ?? {x: width/2, y: height/2, zoom: 1, rotate: 0};
  return <CameraPath keys={[{frame: start, ...initial}, {frame: start+duration, ...to, easing}]} style={style}>{children}</CameraPath>;
}

/** A keyed camera stop. The move into it ends at `frame`; `duration` shortens it (default: the whole gap since the previous key). */
export type CameraKey = CameraPose & {frame: number; duration?: number; easing?: Ease};
/** Pure: the camera pose at a frame. Zoom interpolates perceptually (log scale). */
export function cameraAt(keys: readonly CameraKey[], frame: number): Required<CameraPose> {
  if (!keys.length) throw new Error('CameraPath needs at least one key');
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  const pose = (k: CameraKey) => ({x: k.x, y: k.y, zoom: k.zoom ?? 1, rotate: k.rotate ?? 0});
  if (frame <= sorted[0].frame) return pose(sorted[0]);
  for (let i = 1; i < sorted.length; i++) {
    const k = sorted[i];
    if (frame > k.frame) continue;
    const prev = pose(sorted[i-1]), next = pose(k);
    const moveStart = k.duration === undefined ? sorted[i-1].frame : Math.max(sorted[i-1].frame, k.frame - k.duration);
    const p = motionProgress(frame, moveStart, k.frame - moveStart, k.easing ?? MOTION.travel);
    if (prev.zoom <= 0 || next.zoom <= 0) throw new Error('Camera zoom must be positive');
    return {x: mix(prev.x, next.x, p), y: mix(prev.y, next.y, p), zoom: prev.zoom*Math.pow(next.zoom/prev.zoom, p), rotate: mix(prev.rotate, next.rotate, p)};
  }
  return pose(sorted[sorted.length-1]);
}
/** Multi-stop camera. `drift` adds a slow continuous push (zoom growth per second, e.g. 0.02) so holds never freeze.
 *  `viewport` sizes the camera window when it sits inside a card or ScreenFrame; default is the full composition. */
export function CameraPath({keys, children, drift = 0, viewport, style}: {keys: readonly CameraKey[]; children: React.ReactNode; drift?: number; viewport?: {width: number; height: number}; style?: React.CSSProperties}) {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const vw = viewport?.width ?? width, vh = viewport?.height ?? height;
  const c = cameraAt(keys, frame);
  const zoom = c.zoom*(1 + drift*frame/fps);
  const inner = <div style={{position: 'absolute', left: 0, top: 0, width: vw, height: vh, transformOrigin: '0 0', transform: `translate(${vw/2}px, ${vh/2}px) rotate(${-c.rotate}deg) scale(${zoom}) translate(${-c.x}px, ${-c.y}px)`}}>{children}</div>;
  return viewport ? <div style={{position: 'relative', width: vw, height: vh, overflow: 'hidden', ...style}}>{inner}</div> : <AbsoluteFill style={{overflow: 'hidden', ...style}}>{inner}</AbsoluteFill>;
}

/** Different depth factors on siblings produce explicit, frame-driven parallax. */
export function DepthLayer({children, depth = .3, travelX = 0, travelY = 0, start = 0, duration = 60, easing = MOTION.travel, style}: Wrapped & {depth?: number; travelX?: number; travelY?: number}) {
  const p = motionProgress(useCurrentFrame(), start, duration, easing);
  return <AbsoluteFill style={{transform: `translate(${travelX*depth*p}px, ${travelY*depth*p}px)`, ...style}}>{children}</AbsoluteFill>;
}
/** Masked reveal. `bleed` (px) keeps shadows and tilted corners visible while it runs; the mask is removed once complete. */
export function Reveal({children, direction = 'up', start = 0, duration = 20, easing, bleed = 120, style}: Wrapped & {direction?: 'up' | 'down' | 'left' | 'right' | 'iris'; bleed?: number}) {
  const p = motionProgress(useCurrentFrame(), start, duration, easing);
  const edge = `calc(${100*(1-p)}% + ${bleed - 2*p*bleed}px)`, b = `${-bleed}px`;
  const clips = {up: `inset(${edge} ${b} ${b} ${b})`, down: `inset(${b} ${b} ${edge} ${b})`, left: `inset(${b} ${edge} ${b} ${b})`, right: `inset(${b} ${b} ${b} ${edge})`, iris: `circle(calc(${p*72}% + ${p*bleed}px) at 50% 50%)`};
  return <div style={{clipPath: p >= 1 ? undefined : clips[direction], ...style}}>{children}</div>;
}
/** Blur-to-sharp focus pull (or the reverse): the reference's rack focus on the active item. */
export function FocusPull({children, from = 14, to = 0, start = 0, duration = 16, easing, dim = 0, style}: Wrapped & {from?: number; to?: number; dim?: number}) {
  const p = motionProgress(useCurrentFrame(), start, duration, easing);
  const blur = mix(from, to, p), sharpening = to < from;
  const opacity = mix(sharpening ? 1-dim : 1, sharpening ? 1 : 1-dim, p);
  return <div style={{filter: blur > .05 ? `blur(${blur}px)` : undefined, opacity, ...style}}>{children}</div>;
}
/** Use flex/grid on the wrapper. Children keep their own layout. `blur` starts each child soft. */
export function Stagger({children, start = 0, duration = 16, every = 3, distance = 28, blur = 0, easing, style}: Wrapped & {every?: number; distance?: number; blur?: number}) {
  const f = useCurrentFrame();
  return <div style={style}>{React.Children.toArray(children).map((child, i) => {
    const p = motionProgress(f, start+i*every, duration, easing);
    return <div key={React.isValidElement(child) ? child.key ?? i : i} style={{opacity: p, transform: `translateY(${distance*(1-p)}px) scale(${.94+.06*p})`, filter: blur && p < 1 ? `blur(${blur*(1-p)}px)` : undefined}}>{child}</div>;
  })}</div>;
}
export function KineticText({text, by = 'word', start = 0, duration = 14, every = 3, distance = 34, blur = 0, easing, style}: Timed & {text: string; by?: 'word' | 'character'; every?: number; distance?: number; blur?: number; style?: React.CSSProperties}) {
  const frame = useCurrentFrame();
  let rank = 0;
  const piece = (token: string, key: React.Key) => {
    const p = motionProgress(frame, start+rank++*every, duration, easing);
    return <span key={key} aria-hidden style={{display: 'inline-block', opacity: p, transform: `translateY(${distance*(1-p)}px) rotate(${2*(1-p)}deg)`, filter: blur && p < 1 ? `blur(${blur*(1-p)}px)` : undefined}}>{token}</span>;
  };
  return <div aria-label={text} style={style}>{text.split(/(\s+)/).map((word, i) => {
    if (!word) return null;
    if (/^\s+$/.test(word)) return <React.Fragment key={i}>{word}</React.Fragment>;
    // Characters stay grouped per word so lines never break mid-word.
    return by === 'word' ? piece(word, i) : <span key={i} style={{display: 'inline-block', whiteSpace: 'nowrap'}}>{Array.from(word).map((ch, j) => piece(ch, j))}</span>;
  })}</div>;
}
export function AnimatedCounter({from = 0, to, start = 0, duration = 35, easing, decimals = 0, prefix = '', suffix = '', format, style}: Timed & {from?: number; to: number; decimals?: number; prefix?: string; suffix?: string; format?: (value: number) => string; style?: React.CSSProperties}) {
  const value = mix(from, to, motionProgress(useCurrentFrame(), start, duration, easing));
  const label = format ? format(value) : value.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});
  return <span style={{fontVariantNumeric: 'tabular-nums', ...style}}>{prefix}{label}{suffix}</span>;
}
/** Wrap real Video/Img or explicitly illustrated UI; does not invent footage. */
export function ScreenFrame({children, tiltX = 0, tiltY = -8, rotate = -2, perspective = 1500, radius = 24, border = '#242724', background = '#101412', chrome = true, style}: {children: React.ReactNode; tiltX?: number; tiltY?: number; rotate?: number; perspective?: number; radius?: number; border?: string; background?: string; chrome?: boolean; style?: React.CSSProperties}) {
  return <div style={{background, border: `8px solid ${border}`, borderRadius: radius, overflow: 'hidden', boxShadow: '0 32px 65px rgba(0,0,0,.25)', transform: `perspective(${perspective}px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotateZ(${rotate}deg)`, ...style}}>
    {chrome && <div style={{height: 36, display: 'flex', alignItems: 'center', gap: 7, paddingLeft: 16, background: border}}>{['#ff7164','#e5ba63','#73b793'].map(color => <span key={color} style={{width: 9, height: 9, borderRadius: '50%', background: color}}/>)}</div>}
    <div style={{position: 'relative', overflow: 'hidden'}}>{children}</div>
  </div>;
}
export function FocusSpotlight({x, y, width, height, radius = 18, color = '#F0A22E', dim = .55, start = 0, duration = 12, easing}: Timed & {x: number; y: number; width: number; height: number; radius?: number; color?: string; dim?: number}) {
  const p = motionProgress(useCurrentFrame(), start, duration, easing);
  return <div style={{position: 'absolute', left: x, top: y, width, height, borderRadius: radius, boxSizing: 'border-box', border: `3px solid ${color}`, boxShadow: `0 0 0 5000px rgba(0,0,0,${dim})`, opacity: p, pointerEvents: 'none'}}/>;
}

/** durationInFrames is optional: scenes without one share whatever time the composition has left. */
export type SceneCue = {id: string; durationInFrames?: number};
/** Pure: scene lengths after unsized scenes fill the rest. */
export function resolveSceneDurations(scenes: readonly SceneCue[], total: number): number[] {
  const fixed = scenes.reduce((sum, s) => sum + (s.durationInFrames ?? 0), 0);
  const open = scenes.filter((s) => s.durationInFrames === undefined).length;
  const share = open ? Math.max(1, Math.floor((total - fixed)/open)) : 0;
  let spare = open ? Math.max(0, total - fixed - share*open) : 0;
  return scenes.map((s) => s.durationInFrames ?? share + (spare-- > 0 ? 1 : 0));
}
// ---- Role-based motion ----
// One curve on everything is the most-cited sign of AI-made motion, and MOTION.settle above is the official Remotion
// skill's default curve. New work picks a curve by what an element is doing and a spring by how heavy it is.

/** Pick by role, never by index. */
export const EASE = {
  arrive: Easing.bezier(.23, 1, .32, 1),  // entering and settling
  leave: Easing.bezier(.5, 0, .75, 0),    // exits accelerate away; give them about two thirds of the entrance time
  move: Easing.bezier(.77, 0, .175, 1),   // repositioning something already on screen
  camera: Easing.bezier(.45, 0, .15, 1),  // a motivated push or pull: gentle start, long settle
  shunt: Easing.bezier(.8, 0, .12, 1),    // a decisive snap or lane change
};
/** Starting durations in frames at 30 fps. Scale travel with distance (travelFrames). */
export const DUR = {arrive: 14, leave: 9, move: 18, camera: 30, hero: 24};
/** Springs by weight. Overshoot measured at 30 fps on the installed remotion: type 0%, card 2.3%, object 4.2%, icon 9.6%.
 *  Remotion's default spring overshoots 16%, which makes headlines wobble. */
export const WEIGHT = {
  type: {stiffness: 170, damping: 26},
  card: {stiffness: 170, damping: 20},
  object: {stiffness: 200, damping: 20},
  icon: {stiffness: 180, damping: 16},
} as const;
export type Weight = keyof typeof WEIGHT;
export function weighted(frame: number, fps: number, start: number, weight: Weight): number {
  return spring({frame: frame - start, fps, config: WEIGHT[weight]});
}
/** Longer moves take longer: about 1.3x at 200 px and 1.6x at 400 px. */
export const travelFrames = (px: number, base: number = DUR.move) => Math.round(base*(1 + Math.abs(px)*.0015));
/** Frames needed to read on-screen text at about 15 characters per second, plus a short settle. */
export const readFrames = (text: string, fps = 30, cps = 15) => Math.ceil(text.length/cps*fps) + 10;
/** Uneven, deterministic stagger offsets: gaps of min..max frames, the whole cascade capped. Stagger only real
 *  sequences; a group of equal items should land together. */
export function unevenOffsets(count: number, {seed = 'stagger', min = 2, max = 5, cap = 15}: {seed?: string; min?: number; max?: number; cap?: number} = {}): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(i === 0 ? 0 : Math.min(cap, out[i-1] + min + Math.round(random(`${seed}-${i}`)*(max-min))));
  return out;
}
export type Offset = {x?: number; y?: number; scale?: number; rotate?: number};
/** One landing on a weight's spring, from an offset chosen for this element. Nest two for follow-through: the container
 *  lands first and its content 2-4 frames later. Optional exit on EASE.leave. Opacity only covers the first 3 frames,
 *  so this is a move, not a fade-up. */
export function Land({at, weight, from, exitAt, exitTo, exitFrames = DUR.leave, children, style}: {at: number; weight: Weight; from: Offset; exitAt?: number; exitTo?: Offset; exitFrames?: number; children: React.ReactNode; style?: React.CSSProperties}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = weighted(frame, fps, at, weight);
  const q = exitAt === undefined ? 0 : motionProgress(frame, exitAt, exitFrames, EASE.leave);
  const to = exitTo ?? {};
  const x = mix(from.x ?? 0, 0, p) + (to.x ?? 0)*q, y = mix(from.y ?? 0, 0, p) + (to.y ?? 0)*q;
  const scale = mix(from.scale ?? 1, 1, p)*mix(1, to.scale ?? 1, q), rotate = mix(from.rotate ?? 0, 0, p) + (to.rotate ?? 0)*q;
  const opacity = Math.min(1, Math.max(0, (frame - at)/3))*(exitTo ? 1 : 1 - q);
  return <div style={{opacity, transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`, ...style}}>{children}</div>;
}

// ---- One continuous take: the camera travels one canvas, so nothing is cut ----
/** Where a beat sits on the shared canvas: the canvas point at the centre of the view, as in CameraPath. On arrival the beat
 *  fills the screen: a beat with `zoom: 3` is drawn a third of the size, so it can sit inside an earlier beat for the camera
 *  to dive into. `travel` is the camera move in frames (default grows with distance), ending on the beat's first frame.
 *  `keep: false` unmounts the beat once the camera has reached the next one; by default it stays on the canvas. */
export type Station = CameraPose & {travel?: number; easing?: Ease; keep?: boolean};
export type TakeBeat = {id: string; from: number; frames: number; travel: number; station: Required<CameraPose>; keep: boolean};
/** Pure: when each beat starts, how long the camera takes to reach it, and where it sits. Transitions in the cues are ignored. */
export function planOneTake(scenes: readonly SceneCue[], stations: Readonly<Record<string, Station>>, total: number, size: {width: number; height: number}): TakeBeat[] {
  const lengths = resolveSceneDurations(scenes.map(({id, durationInFrames}) => ({id, durationInFrames})), total);
  const beats: TakeBeat[] = [];
  scenes.forEach((scene, i) => {
    const s = stations[scene.id] ?? {x: size.width/2 + i*size.width*1.25, y: size.height/2};
    const station = {x: s.x, y: s.y, zoom: s.zoom ?? 1, rotate: s.rotate ?? 0};
    const prev = beats[i-1];
    const distance = prev ? Math.hypot(station.x - prev.station.x, station.y - prev.station.y) : 0;
    const travel = prev ? Math.max(1, Math.min(s.travel ?? Math.min(48, Math.round(DUR.camera*(1 + distance/4000))), prev.frames - 1)) : 0;
    beats.push({id: scene.id, from: prev ? prev.from + prev.frames : 0, frames: lengths[i], travel, station, keep: s.keep ?? true});
  });
  return beats;
}
/** The whole video as one take: each beat from `scenes.ts` is drawn in a screen-sized box at its station, and the camera
 *  travels from station to station, so nothing is cut. A beat's frame 0 is when the camera sets off towards it. Put the
 *  narration, SFX that span beats, the brand and the CTA outside, in screen space. */
export function OneTake({scenes, stations, render, drift = 0}: {scenes: readonly SceneCue[]; stations: Readonly<Record<string, Station>>; render: (scene: SceneCue, index: number) => React.ReactNode; drift?: number}) {
  const {durationInFrames, width, height} = useVideoConfig();
  const beats = planOneTake(scenes, stations, durationInFrames, {width, height});
  const keys: CameraKey[] = beats.map((b, i) => ({frame: b.from, ...b.station, ...(i ? {duration: b.travel, easing: stations[b.id]?.easing ?? EASE.camera} : {})}));
  return <CameraPath keys={keys} drift={drift}>
    {beats.map((b, i) => {
      const start = b.from - b.travel, next = beats[i+1];
      return <Sequence key={b.id} name={b.id} from={start} durationInFrames={b.keep || !next ? undefined : next.from - start} layout="none">
        <div style={{position: 'absolute', left: b.station.x - width/2, top: b.station.y - height/2, width, height,
          transform: `rotate(${b.station.rotate}deg) scale(${1/b.station.zoom})`, transformOrigin: '50% 50%'}}>{render(scenes[i], i)}</div>
      </Sequence>;
    })}
  </CameraPath>;
}
