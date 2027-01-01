// The storyboard's scenes in the editorial look. Each is a small component on its beat's own clock (frame 0 is where its
// first word starts), so a hand-written Video.tsx can use any of them beside its own scenes.
import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {fitted, Headline, highlight, starred, TYPE, unstarred, useLayout, useMark} from './editorial';
import {findBox, regionFor, type Rect} from './frame';
import {handEllipse, handUnderline, HandStroke} from './HandmadeKit';
import {EASE, motionProgress, weighted} from './MotionKit';
import {Cue, Lands, Media, mix, PAPER, Push, Screen, Tag, windowIn, type Look, type Mark} from './paper';
import type {CursorKey} from './ScreenKit';
import {onColor, PALETTE, soft, STUDIO, type Beat, type Box, type Shot, type Word} from './theme';

const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'it', 'is', 'your', 'you', 'for', 'with', 'by', 'its']);
/** The frame a phrase is said in a beat: its words together, else its first telling word. `fallback` when it isn't said. */
export function saidAt(words: readonly Word[], phrase: string, fallback: number): number {
  const wanted = phrase.split(/\s+/).map(bare).filter(Boolean);
  for (let i = 0; i + wanted.length <= words.length && wanted.length > 0; i++) {
    if (wanted.every((w, j) => bare(words[i + j]?.text ?? '') === w)) return words[i]?.at ?? fallback;
  }
  const key = wanted.find((w) => !SMALL.has(w) && words.some((word) => bare(word.text) === w || (w.length > 4 && bare(word.text).startsWith(w.slice(0, -1)))));
  return key ? words.find((word) => bare(word.text) === key || (key.length > 4 && bare(word.text).startsWith(key.slice(0, -1))))?.at ?? fallback : fallback;
}
const str = (value: unknown, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string' && v.trim() !== '') : []);
const siteOf = (url: string | null) => { try { return url ? new URL(url).hostname.replace(/^www\./, '') : null; } catch { return null; } };
export const pictureOf = (beat: Beat): Shot | null => (beat.visual.asset ? STUDIO.shots[beat.visual.asset] ?? null : null);
const starsIn = (text: string) => starred(text).filter((p) => p.key).map((p) => p.text).join(' ');
/** The first frame of the video is its cover: whatever opens it is already on the page. */
const opens = (beat: Beat) => beat.from === 0;

/** The box of words a scene points at: a text on the page, or `focusBox` as fractions of the picture. */
function focusOf(beat: Beat, picture: Shot): Rect | null {
  const f = beat.visual.focusBox;
  if (f && f.length === 4) return {x: (f[0] ?? 0)*picture.w, y: (f[1] ?? 0)*picture.h, w: (f[2] ?? 1)*picture.w, h: (f[3] ?? 1)*picture.h};
  return beat.visual.focus ? findBox(picture.boxes, beat.visual.focus) : null;
}

/** One picture held over several scenes: the camera travels from one point to the next, so nothing cuts. */
export function ScreenScene({beats}: {beats: readonly Beat[]}) {
  const layout = useLayout();
  const first = beats[0];
  const picture = first ? pictureOf(first) : null;
  if (!first || !picture) return null;
  const headed = beats.some((b) => b.headline);
  // A page has words to read; a picture can be looked at from closer.
  const closest = picture.boxes.length ? .64 : .42;
  const pointed = beats.some((b) => focusOf(b, picture));
  const box = windowIn(headed ? layout.pic : layout.full, picture, layout.wide, pointed ? .85 : .3);
  const aspect = box.w/box.h;
  const looks: Look[] = [];
  const marks: Mark[] = [];
  const cursor: CursorKey[] = [];
  const clicks: number[] = [];
  let previous: Rect | null = null;
  beats.forEach((b, i) => {
    const start = b.from - first.from;
    const focus = focusOf(b, picture);
    const region = regionFor(picture, aspect, focus, 1, closest);
    if (i === 0) {
      // Open a step back from the point, then push in to it.
      looks.push({at: 0, region: focus ? regionFor(picture, aspect, focus, 1.7, closest) : region});
    }
    const far: number = previous ? Math.hypot(region.x - previous.x, region.y - previous.y)/picture.w : 0;
    const move = Math.round(Math.min(34, 20 + far*12, Math.max(10, b.frames*.4)));
    const setOff = i === 0 ? Math.min(opens(b) ? 4 : 10, Math.round(b.frames*.15)) : start;
    looks.push({at: setOff, region, move});
    previous = region;
    if (!focus) return;
    const arrived = setOff + Math.round(move*.75);
    const said = start + saidAt(b.words, b.visual.focus ?? '', Math.round(b.frames*.35));
    const at = Math.min(Math.max(arrived, said - 3), start + b.frames - 14);
    const next = beats[i + 1] ? start + b.frames : undefined;
    const kind = b.visual.mark ?? (b.visual.click ? 'ring' : 'marker');
    if (kind === 'marker' || kind === 'ring' || kind === 'underline') marks.push({b: focus, at: opens(b) && kind === 'ring' ? -12 : at, kind, until: next});
    if (b.visual.click) {
      const x = focus.x + focus.w*.5, y = focus.y + focus.h*.62;
      if (cursor.length === 0) cursor.push({frame: Math.max(0, at - 16), x: x + region.w*.22, y: y + region.h*.3});
      const hit = at + 8;
      cursor.push({frame: hit, x, y, click: true, cursor: 'hand', travel: 16});
      clicks.push(hit);
    }
  });
  return <>
    {beats.map((b, i) => {
      const start = b.from - first.from;
      // The same headline over two scenes is one headline.
      if (!b.headline || beats[i - 1]?.headline === b.headline) return null;
      let last = i;
      while (beats[last + 1]?.headline === b.headline) last += 1;
      const until = beats[last + 1];
      return <Headline key={b.id} text={b.headline} box={layout.head} at={i === 0 ? 2 : start + 2} still={i === 0 && opens(b)} exitAt={until ? until.from - first.from - 6 : undefined} markAt={start + saidAt(b.words, starsIn(b.headline), 14)}/>;
    })}
    <Screen shot={picture} box={box} looks={looks} marks={marks} cursor={cursor.length ? cursor : undefined} tag={picture.kind === 'screenshot' ? siteOf(picture.url) : null}/>
    {clicks.map((at) => <Cue key={at} name="click" at={at}/>)}
  </>;
}

/** Footage, a photo or an AI image: on a card under its headline, or filling the frame when it has none. */
export function MediaScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const picture = pictureOf(beat);
  if (!picture) return <StatementScene beat={beat}/>;
  if (!beat.headline || beat.visual.fill) return <Media shot={picture} from={beat.visual.from} paper={false} box={{x: 0, y: 0, w: layout.W, h: layout.H}}/>;
  return <>
    <Headline text={beat.headline} box={layout.head} at={2} still={opens(beat)} markAt={saidAt(beat.words, starsIn(beat.headline), 14)}/>
    <Media shot={picture} from={beat.visual.from} box={layout.pic}/>
  </>;
}

/** Words alone: a headline the size of the page. The whole line is there at once and each word turns to ink as it's
 *  said; the line's own point gets the highlighter. Used for a line worth reading, and when a picture is missing. */
export function StatementScene({beat, text}: {beat: Beat; text?: string}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const marker = useMark();
  const own = text ?? (beat.headline || str(beat.visual.props?.text));
  const line = own || beat.say;
  const box = {...layout.full, h: layout.full.h*.8};
  const fit = fitted(line, box, {max: layout.wide ? 128 : 124, min: 52, lines: line.length > 70 ? 6 : line.length > 34 ? 5 : 3, weight: 740, lineHeight: 1.08});
  const emphasis = list(beat.visual.props?.emphasis).map(bare);
  const stars = starred(line).filter((p) => p.key).flatMap((p) => p.text.split(/\s+/).map(bare));
  const keys = new Set([...emphasis, ...stars]);
  const words = fit.lines.map((l) => l.trim().split(/\s+/));
  const count = words.flat().length;
  // Its words are the voice's when it shows the sentence itself; otherwise they're simply there.
  const follows = !own && beat.words.length === count;
  let n = -1;
  return <Push frames={beat.frames}>
    <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', ...TYPE.headline, letterSpacing: '0px', fontSize: fit.size, lineHeight: 1.08}}>
      {words.map((row, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{row.map((word, j) => {
        n += 1;
        const at = follows ? beat.words[n]?.at ?? 0 : 0;
        const said = !follows || opens(beat) && n < 3 ? 1 : motionProgress(frame, at - 2, 6, EASE.arrive);
        const key = keys.has(bare(word));
        const markAt = follows ? at + 2 : saidAt(beat.words, word, 12);
        return <React.Fragment key={j}>{j > 0 ? ' ' : ''}<span style={{opacity: mix(.24, 1, said), ...(key ? highlight(motionProgress(frame, markAt, 10, EASE.arrive), marker) : {})}}>{word}</span></React.Fragment>;
      })}</div>)}
    </div>
  </Push>;
}

/** A name and a line about it. */
export function TitleScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const title = str(beat.visual.props?.title, beat.headline || beat.say);
  const sub = str(beat.visual.props?.subtitle);
  const box = {...layout.full, h: layout.full.h*.5};
  const still = opens(beat);
  const p = still ? 1 : weighted(frame, fps, 14, 'type');
  return <Push frames={beat.frames}>
    <Headline text={title} box={box} max={176} lines={3} still={still} at={2} align="middle" markAt={saidAt(beat.words, starsIn(title) || title, 10)}/>
    {sub && <div style={{position: 'absolute', left: box.x, top: box.y + box.h + 34, width: box.w, ...TYPE.body, color: 'inherit', opacity: still ? 1 : Math.min(1, Math.max(0, (frame - 14)/3)), transform: `translateY(${28*(1 - p)}px)`}}>{unstarred(sub)}</div>}
  </Push>;
}

/** One or two words that land with their sentence, ringed or underlined by hand. */
export function CalloutScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const marker = useMark();
  const text = str(beat.visual.props?.text, beat.headline || beat.say);
  const box = {...layout.full, h: layout.full.h*.62};
  const fit = fitted(text, {w: box.w*.92, h: box.h}, {max: 260, min: 90, lines: 2, weight: 780});
  // The words land with the sheet, never after it, so the page is never blank; the stroke waits for them to be said.
  const at = opens(beat) ? 0 : 4;
  const said = Math.max(at + 9, Math.min(saidAt(beat.words, text, 14) - 2, beat.frames - 20));
  const p = opens(beat) ? 1 : weighted(frame, fps, at, 'object');
  const height = fit.size*1.04*fit.lines.length;
  const top = box.y + box.h/2 - height/2;
  const long = Math.min(box.w*.92, Math.max(...fit.lines.map((l) => l.length))*fit.size*.56);
  return <Push frames={beat.frames}>
    <div style={{position: 'absolute', left: box.x, top, ...TYPE.hook, letterSpacing: '0px', fontWeight: 780, fontSize: fit.size, lineHeight: 1.04, opacity: Math.min(1, opens(beat) ? 1 : Math.max(0, (frame - at)/2)), transform: `scale(${mix(1.16, 1, p)})`, transformOrigin: '0 50%'}}>
      {fit.lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l}</div>)}
    </div>
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={layout.W} height={layout.H}>
      <HandStroke points={handUnderline(box.x, top + height + 22, long, {seed: beat.id, rise: -10})} at={said} duration={14} size={22} color={marker}/>
    </svg>
    <Cue name="pop" at={said}/>
  </Push>;
}

/** Points that arrive as they're said, under a headline that stays. The one being said carries the highlighter. */
export function ListScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const items = list(beat.visual.props?.items).slice(0, 6);
  const marker = useMark();
  const title = str(beat.visual.props?.title, beat.headline);
  const box = title ? layout.pic : layout.full;
  const row = Math.min(box.h/Math.max(items.length, 1), layout.tall ? 178 : 150);
  const size = Math.min(...items.map((item) => fitted(item, {w: box.w - 110, h: row*.8}, {max: 74, min: 38, lines: 2, weight: 680}).size));
  let earliest = 6;
  const times = items.map((item, i) => {
    const at = Math.max(earliest, saidAt(beat.words, item, 8 + Math.round((i*(beat.frames - 24))/Math.max(items.length, 1))) - 4);
    earliest = at + 8;
    return Math.min(at, beat.frames - 12);
  });
  return <Push frames={beat.frames} peak={1.02}>
    {title && <Headline text={title} box={layout.head} at={2} still={opens(beat)}/>}
    {items.map((item, i) => {
      const at = times[i] ?? 0, next = times[i + 1];
      const on = motionProgress(frame, at + 2, 10, EASE.arrive)*(next === undefined ? 1 : 1 - motionProgress(frame, next, 8, EASE.leave));
      const fit = fitted(item, {w: box.w - 110, h: row*.8}, {max: size, min: 34, lines: 2, weight: 680});
      return <React.Fragment key={i}>
        <Lands at={at} dy={34}>
          <div style={{position: 'absolute', left: box.x, top: box.y + i*row, width: box.w, height: row, display: 'flex', alignItems: 'center', gap: 34, borderTop: `3px solid ${soft(i === 0 ? 0 : .14)}`}}>
            <div style={{...TYPE.headline, fontSize: 64, fontWeight: 780, width: 62, color: 'inherit', opacity: .9}}>{i + 1}</div>
            <div style={{...TYPE.headline, letterSpacing: '0px', fontWeight: 680, fontSize: fit.size, lineHeight: 1.08}}>{fit.lines.map((l, j) => <div key={j} style={{whiteSpace: 'nowrap'}}><span style={highlight(on, marker)}>{l}</span></div>)}</div>
          </div>
        </Lands>
        <Cue name="tick" at={at}/>
      </React.Fragment>;
    })}
  </Push>;
}

/** One number, counting up to its value as it's said, with its source. */
export function StatScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const value = str(beat.visual.props?.value), label = str(beat.visual.props?.label), source = str(beat.visual.props?.source);
  const m = /^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/.exec(value);
  const box = {...layout.full, h: layout.full.h*.5};
  const fit = fitted(value, box, {max: 380, min: 120, lines: 1, weight: 780});
  const end = Math.min(Math.max(18, saidAt(beat.words, value, 24)), Math.max(18, beat.frames - 20));
  const p = motionProgress(frame, 0, end, EASE.arrive);
  let shown = value;
  if (m && p < 1) {
    const [, pre = '', number = '', post = ''] = m;
    const places = (number.split('.')[1] ?? '').length;
    const n = parseFloat(number.replace(/,/g, ''))*mix(opens(beat) ? 1 : .1, 1, p);
    shown = `${pre}${number.includes(',') ? n.toLocaleString('en-US', {minimumFractionDigits: places, maximumFractionDigits: places}) : n.toFixed(places)}${post}`;
  }
  return <Push frames={beat.frames}>
    <div style={{position: 'absolute', left: box.x, top: box.y, height: box.h, display: 'flex', alignItems: 'flex-end', ...TYPE.hook, letterSpacing: '0px', fontWeight: 780, lineHeight: .92, fontSize: fit.size, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{shown}</div>
    {label && <div style={{position: 'absolute', left: box.x + 6, top: box.y + box.h + 34, width: box.w, ...TYPE.headline, fontSize: 66, fontWeight: 660}}>{label}</div>}
    {source && <Tag x={box.x + 6} y={layout.full.y + layout.full.h - 30} at={end} size={30} color="inherit" style={{opacity: .7}}>Source: {source}</Tag>}
    <Cue name="pop-up" at={end}/>
  </Push>;
}

/** Two things side by side or one over the other. With a picture for each, a hand on the slider wipes one into the other. */
export function CompareScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const props = beat.visual.props ?? {};
  const left = str(props.leftAsset) ? STUDIO.shots[str(props.leftAsset)] : undefined, right = str(props.rightAsset) ? STUDIO.shots[str(props.rightAsset)] : undefined;
  const box = beat.headline ? layout.pic : layout.full;
  const second = Math.max(10, saidAt(beat.words, str(props.right) || str(props.rightLabel), Math.round(beat.frames*.45)) - 4);
  if (left && right) {
    const p = mix(.94, .08, motionProgress(frame, Math.min(second, beat.frames - 40), 36, EASE.camera));
    const cut = box.w*p;
    return <>
      {beat.headline && <Headline text={beat.headline} box={layout.head} at={2} still={opens(beat)}/>}
      <Media shot={right} box={box}/>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: cut, height: box.h, overflow: 'hidden'}}><Media shot={left} box={{x: 0, y: 0, w: box.w, h: box.h}} paper={false}/></div>
      <div style={{position: 'absolute', left: box.x + cut - 4, top: box.y - 14, width: 8, height: box.h + 28, background: PALETTE.accent}}/>
      <Tag x={box.x} y={box.y + box.h + 18}>{str(props.leftLabel, 'Before')}</Tag>
      <Tag x={box.x + box.w - 220} y={box.y + box.h + 18} at={second}>{str(props.rightLabel, 'After')}</Tag>
    </>;
  }
  const gap = 34, tall = !layout.wide;
  const half: [Box, Box] = tall
    ? [{...box, h: (box.h - gap)/2}, {...box, y: box.y + (box.h + gap)/2, h: (box.h - gap)/2}]
    : [{...layout.full, w: (layout.full.w - gap)/2}, {...layout.full, x: layout.full.x + (layout.full.w + gap)/2, w: (layout.full.w - gap)/2}];
  const card = (b: Box, label: string, text: string, on: boolean) => {
    const fit = fitted(text, {w: b.w - 96, h: b.h - 170}, {max: 104, min: 44, lines: 3, weight: 740});
    return <div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, padding: 48, ...(on ? {background: PALETTE.accent, color: onColor(PALETTE.accent)} : {...PAPER, color: PALETTE.ink})}}>
      <div style={{...TYPE.label, fontSize: 36, opacity: .75}}>{label}</div>
      <div style={{...TYPE.headline, letterSpacing: '0px', fontSize: fit.size, marginTop: 22}}>{fit.lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l}</div>)}</div>
    </div>;
  };
  return <>
    {beat.headline && tall && <Headline text={beat.headline} box={layout.head} at={2} still={opens(beat)}/>}
    <Lands at={opens(beat) ? -20 : 4}>{card(half[0], str(props.leftLabel, 'Before'), str(props.left), false)}</Lands>
    <Lands at={second} dy={60}>{card(half[1], str(props.rightLabel, 'After'), str(props.right), true)}</Lands>
    <Cue name="pop" at={second}/>
  </>;
}

/** A real, sourced quote, marked up as it's read. */
export function QuoteScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const marker = useMark();
  const quote = str(beat.visual.props?.quote, beat.say), by = str(beat.visual.props?.by);
  const box = {...layout.full, h: layout.full.h*.72};
  const fit = fitted(quote, box, {max: 96, min: 44, lines: 7, weight: 640, lineHeight: 1.16});
  const p = motionProgress(frame, 4, Math.max(20, beat.frames - 30), (t) => t);
  const total = fit.lines.join('').length || 1;
  let before = 0;
  return <Push frames={beat.frames}>
    <div style={{position: 'absolute', left: box.x, top: box.y, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', ...TYPE.body, fontWeight: 640, fontSize: fit.size, lineHeight: 1.16}}>
      {fit.lines.map((line, i) => {
        const from = before/total;
        before += line.length;
        return <div key={i} style={{whiteSpace: 'nowrap'}}><span style={highlight((p - from)/((line.length || 1)/total), marker)}>{line}</span></div>;
      })}
    </div>
    {by && <Tag x={box.x} y={box.y + box.h + 30} at={10} size={40} color="inherit">{by}</Tag>}
  </Push>;
}

/** A command typed into a real terminal's colours, and what it answers. The one dark thing in the look. */
export function TerminalScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const frame = useCurrentFrame();
  const command = str(beat.visual.props?.command), output = list(beat.visual.props?.output).slice(0, 8);
  const box = beat.headline ? layout.pic : layout.full;
  const size = Math.max(26, Math.min(60, (box.w - 130)/Math.max(14, Math.min(command.length + 3, 44))/.6));
  const start = opens(beat) ? 0 : 8;
  const typing = Math.min(Math.max(14, command.length*1.1), beat.frames*.5);
  const shown = command.slice(0, Math.ceil(command.length*motionProgress(frame, start, typing, (t) => t)));
  return <>
    {beat.headline && <Headline text={beat.headline} box={layout.head} at={2} still={opens(beat)}/>}
    <Lands at={opens(beat) ? -20 : 2} dy={60}>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, minHeight: Math.min(box.h, 200 + output.length*size*1.6), padding: 44, background: '#16181D', color: '#F2F2F2', ...TYPE.code, fontSize: size, boxShadow: `0 18px 40px ${soft(.24)}`}}>
        <div style={{wordBreak: 'break-word'}}><span style={{color: '#9AA0A6'}}>$ </span>{shown}{Math.floor(frame/8) % 2 === 0 || shown.length < command.length ? <span style={{background: '#F2F2F2', color: '#16181D'}}>&nbsp;</span> : null}</div>
        {output.map((line, i) => frame >= start + typing + 8 + i*5 ? <div key={i} style={{color: '#C9CDD3'}}>{line}</div> : null)}
      </div>
    </Lands>
    <Cue name="typing" at={start} volume={.6}/>
  </>;
}

/** Something worth a screenshot: a title and numbered steps, all there at once, to save. */
export function CardScene({beat}: {beat: Beat}) {
  const layout = useLayout();
  const lines = list(beat.visual.props?.lines ?? beat.visual.props?.items).slice(0, 6);
  const title = str(beat.visual.props?.title, beat.headline), note = str(beat.visual.props?.note);
  const box = layout.full;
  const head = fitted(title, {w: box.w - 96, h: 190}, {max: 80, min: 44, lines: 2});
  const row = Math.min(140, (box.h - 330)/Math.max(lines.length, 1));
  const height = 110 + head.size*1.06*head.lines.length + lines.length*row + (note ? 70 : 0);
  return <Push frames={beat.frames}>
    <Lands at={opens(beat) ? -20 : 2} dy={-70}>
      <div style={{position: 'absolute', left: box.x, top: box.y, width: box.w, height, padding: 48, ...PAPER, color: PALETTE.ink}}>
        <div style={{...TYPE.headline, letterSpacing: '0px', fontSize: head.size}}>{head.lines.map((l, i) => <div key={i} style={{whiteSpace: 'nowrap'}}>{l}</div>)}</div>
        {lines.map((line, i) => {
          const fit = fitted(line, {w: box.w - 180, h: row*.8}, {max: 48, min: 30, lines: 2, weight: 620});
          return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 26, height: row}}>
            <div style={{...TYPE.label, fontSize: 44, fontWeight: 780, width: 40}}>{i + 1}</div>
            <div style={{...TYPE.body, fontWeight: 620, fontSize: fit.size, lineHeight: 1.12}}>{fit.lines.map((l, j) => <div key={j} style={{whiteSpace: 'nowrap'}}>{l}</div>)}</div>
          </div>;
        })}
        {note && <div style={{...TYPE.label, fontSize: 30, color: soft(.62), marginTop: 14}}>{note}</div>}
      </div>
    </Lands>
  </Push>;
}

/** A ring around nothing in particular is noise, so this one is for hand-written scenes: a hand ring at a box. */
export function Ring({b, at, seed, color = PALETTE.accent, pad = 18, size = 7}: {b: Box; at: number; seed: string; color?: string; pad?: number; size?: number}) {
  const {W, H} = useLayout();
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={H}><HandStroke points={handEllipse(b.x + b.w/2, b.y + b.h/2, b.w/2 + pad, b.h/2 + pad*.8, {seed, overlap: .16})} at={at} duration={13} size={size} color={color}/></svg>;
}
