// The page: type roles, the ground, the hook's headline, the channel's mark and the closing line.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/jetbrains-mono/400.css';
import React, {createContext, useContext, useEffect, useState} from 'react';
import {fitTextOnNLines} from '@remotion/layout-utils';
import {AbsoluteFill, cancelRender, continueRender, delayRender, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {DUR, EASE, motionProgress, weighted} from './MotionKit';
import {onColor, PALETTE, STUDIO, type Box} from './theme';

/** The mark and the closing band stay out of the way until the hook has landed (2.5 s). */
export const HOOK = {brandAfterFrames: 75};

/** Type roles at normal width, sized for a 1080-wide phone frame. */
export const TYPE = {
  hook: {fontFamily: PALETTE.display, fontSize: 96, fontWeight: 760, lineHeight: 1.02, letterSpacing: '-0.012em'},
  headline: {fontFamily: PALETTE.display, fontSize: 76, fontWeight: 740, lineHeight: 1.04, letterSpacing: '-0.01em'},
  body: {fontFamily: PALETTE.display, fontSize: 46, fontWeight: 520, lineHeight: 1.2},
  label: {fontFamily: PALETTE.display, fontSize: 34, fontWeight: 650, lineHeight: 1.1},
  code: {fontFamily: PALETTE.mono, fontSize: 34, fontWeight: 400, lineHeight: 1.4},
} satisfies Record<string, React.CSSProperties>;

/** Where things go in each shape: `head` for the headline, `pic` for the picture under or beside it, `full` when a
 *  scene has no headline. In 9:16 everything stays out of the lower third and the right-hand buttons' way. */
export function useLayout(): {tall: boolean; wide: boolean; W: number; H: number; head: Box; pic: Box; full: Box; mark: {x: number; y: number}} {
  const {width: W, height: H} = useVideoConfig();
  if (H > W*1.2) return {tall: true, wide: false, W, H, head: {x: 60, y: 236, w: 940, h: 210}, pic: {x: 60, y: 480, w: 960, h: 830}, full: {x: 60, y: 250, w: 960, h: 1060}, mark: {x: 52, y: 60}};
  if (H > W*.9) return {tall: false, wide: false, W, H, head: {x: 56, y: 116, w: 968, h: 150}, pic: {x: 56, y: 290, w: 968, h: 660}, full: {x: 56, y: 130, w: 968, h: 810}, mark: {x: 48, y: 36}};
  return {tall: false, wide: true, W, H, head: {x: 110, y: 300, w: 640, h: 420}, pic: {x: 810, y: 130, w: 1000, h: 820}, full: {x: 160, y: 140, w: 1600, h: 800}, mark: {x: 96, y: 52}};
}

/** Holds the video back until its fonts are in, so the first frame is already set and measured right. */
export function Fonts({children}: {children: React.ReactNode}) {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('Loading the fonts'));
  useEffect(() => {
    const loads: Promise<unknown>[] = ['400', '500', '700', '800'].map((weight) => document.fonts.load(`${weight} 48px "Archivo Variable"`, 'Ag 0123'));
    loads.push(document.fonts.load('400 34px "JetBrains Mono"', 'Ag 0123'));
    if (STUDIO.brand.fontFile) loads.push(new FontFace('Studio Brand', `url("${staticFile(STUDIO.brand.fontFile)}")`).load().then((face) => document.fonts.add(face)));
    Promise.all(loads).then(() => { setReady(true); continueRender(handle); }).catch((error) => cancelRender(error));
  }, [handle]);
  return ready ? <>{children}</> : null;
}

/** The ground of a scene: the page, or a full colour field. */
export function PaletteStage({children, field, style}: {children?: React.ReactNode; field?: string; style?: React.CSSProperties}) {
  return <AbsoluteFill style={{background: field ?? PALETTE.ground, color: field ? onColor(field) : PALETTE.ink, fontFamily: PALETTE.display, ...style}}>{children}</AbsoluteFill>;
}

/** `text` with *starred* words picked out; the stars don't show. */
export const starred = (text: string) => text.split(/(\*[^*]+\*)/).filter(Boolean).map((part) => (part.startsWith('*') && part.endsWith('*') ? {text: part.slice(1, -1), key: true} : {text: part, key: false}));
export const unstarred = (text: string) => text.replace(/\*/g, '');

/** The largest size a text takes in a box, and its lines. Call it only inside <Fonts>. */
export function fitted(text: string, box: {w: number; h: number}, {max, min = 34, lines = 3, weight = 760, lineHeight = 1.04}: {max: number; min?: number; lines?: number; weight?: number; lineHeight?: number}): {size: number; lines: string[]} {
  const plain = unstarred(text).replace(/\s+/g, ' ').trim();
  if (!plain) return {size: max, lines: []};
  let best = {size: min, lines: [plain]};
  for (let n = 1; n <= lines; n++) {
    const fit = fitTextOnNLines({text: plain, maxLines: n, maxBoxWidth: box.w, fontFamily: PALETTE.display, fontWeight: weight, letterSpacing: '0px', maxFontSize: max});
    const size = Math.floor(Math.min(fit.fontSize, box.h/(fit.lines.length*lineHeight)));
    if (size > best.size || n === 1) best = {size: Math.max(min, size), lines: fit.lines};
  }
  return best;
}

/** The colour of the sheet a scene is on, or undefined on the white page. A mark in the page's own colour wouldn't show,
 *  so on a field in the channel's colour the highlighter is white. */
export const FieldContext = createContext<string | undefined>(undefined);
export const useMark = () => (useContext(FieldContext)?.toLowerCase() === PALETTE.accent.toLowerCase() ? PALETTE.white : PALETTE.accent);

const bareWord = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** A highlighter band behind words, grown left to right by `p` (0 to 1). */
export const highlight = (p: number, color = PALETTE.accent): React.CSSProperties => ({
  backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundSize: `${100*Math.min(1, Math.max(0, p))}% 100%`,
  color: p > .5 ? onColor(color) : undefined, boxDecorationBreak: 'slice', WebkitBoxDecorationBreak: 'slice', padding: '0 .06em', margin: '0 -.06em',
} as React.CSSProperties);

/** The headline of a scene. With `still` it is simply there (the first frame is the cover); else it lands on `at`. A
 *  *starred* word gets the highlighter at `markAt`. */
export function Headline({text, box, at = 0, still = false, exitAt, markAt, max = 96, lines = 2, color, align = 'top'}: {text: string; box: Box; at?: number; still?: boolean; exitAt?: number; markAt?: number; max?: number; lines?: number; color?: string; align?: 'top' | 'middle'}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const fit = fitted(text, box, {max, lines});
  const p = still ? 1 : weighted(frame, fps, at, 'type');
  const out = exitAt === undefined ? 0 : motionProgress(frame, exitAt, DUR.leave, EASE.leave);
  const mark = markAt === undefined ? 0 : motionProgress(frame, markAt, 12, EASE.arrive);
  const marker = useMark();
  // The starred words are found again in the fitted lines, in order.
  const keys = starred(text).filter((part) => part.key).flatMap((part) => part.text.split(/\s+/).map(bareWord));
  let next = 0;
  return <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: align === 'middle' ? box.h : undefined, display: 'flex', flexDirection: 'column', justifyContent: 'center', color, ...TYPE.hook, letterSpacing: '0px', fontSize: fit.size,
    opacity: Math.min(1, still ? 1 : Math.max(0, (frame - at)/3))*(1 - out), transform: `translateY(${44*(1 - p) - 40*out}px)`}}>
    {fit.lines.map((line, i) => {
      // Starred words next to each other share one band.
      const runs: {text: string; key: boolean}[] = [];
      for (const word of line.trim().split(/\s+/)) {
        const key = next < keys.length && bareWord(word) === keys[next];
        if (key) next += 1;
        const last = runs[runs.length - 1];
        if (last && last.key === key) last.text += ` ${word}`;
        else runs.push({text: word, key});
      }
      return <div key={i} style={{whiteSpace: 'nowrap'}}>{runs.map((run, j) => <React.Fragment key={j}>{j > 0 ? ' ' : ''}{run.key ? <span style={highlight(mark, marker)}>{run.text}</span> : run.text}</React.Fragment>)}</div>;
    })}
  </div>;
}

/** The channel's mark: a short tick in its colour and its name (or its logo). It comes in after the hook. */
export function BrandMark({color, style}: {color?: string; style?: React.CSSProperties}) {
  const p = motionProgress(useCurrentFrame(), 0, 8, EASE.arrive);
  const {mark} = useLayout();
  const {name, logo} = STUDIO.brand;
  if (!name && !logo) return null;
  return <div style={{position: 'absolute', left: mark.x, top: mark.y, color: color ?? PALETTE.ink, ...TYPE.label, fontSize: 36, fontWeight: 760, display: 'flex', alignItems: 'center', gap: 14, ...style}}>
    {logo ? <Img src={staticFile(logo)} style={{height: 54, width: 'auto', opacity: p}}/> : <>
      <div style={{width: 46*p, height: 12, borderRadius: 6, background: PALETTE.accent}}/>
      <span style={{opacity: p}}>{name}</span>
    </>}
  </div>;
}

/** The closing line over the last picture, not on a card of its own: a band in the channel's colour slides across and
 *  the words land on it, so nothing says the video is over before it is. */
export function Signoff({text, line, top, height = 190}: {text: string; line?: string; top: number; height?: number}) {
  const frame = useCurrentFrame();
  const {fps, width} = useVideoConfig();
  const bar = motionProgress(frame, 0, 10, EASE.move);
  const type = weighted(frame, fps, 4, 'type');
  const {head} = useLayout();
  const ink = onColor(PALETTE.accent);
  const fit = fitted(text, {w: width - head.x*2, h: line ? height*.5 : height*.7}, {max: 80, min: 40, lines: 1});
  return <div style={{position: 'absolute', left: 0, right: 0, top, height, overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${100*bar}%`, background: PALETTE.accent}}/>
    <div style={{position: 'absolute', left: head.x, right: head.x, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: ink, transform: `translateY(${50*(1 - type)}px)`, opacity: Math.min(1, Math.max(0, (frame - 4)/3))}}>
      <div style={{...TYPE.headline, fontSize: fit.size, whiteSpace: 'nowrap'}}>{text}</div>
      {line && <div style={{...TYPE.body, fontWeight: 600, fontSize: 38, marginTop: 8}}>{line}</div>}
    </div>
  </div>;
}
