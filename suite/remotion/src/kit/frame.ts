// Where to look on a captured page: the crop that shows one thing big enough to read on a phone. Pure, so it's tested
// without a browser.
export type Rect = {x: number; y: number; w: number; h: number};

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The text box a focus names: an exact text, else one that starts with it, else the smallest that holds it. */
export function findBox<T extends Rect & {text: string}>(boxes: readonly T[], focus: string): T | null {
  const wanted = plain(focus);
  if (!wanted) return null;
  const size = (b: Rect) => b.w*b.h;
  const by = (test: (text: string) => boolean) => [...boxes].filter((b) => test(plain(b.text))).sort((a, b) => size(a) - size(b))[0] ?? null;
  return by((t) => t === wanted) ?? by((t) => t.startsWith(wanted)) ?? by((t) => ` ${t} `.includes(` ${wanted} `)) ?? by((t) => t.includes(wanted));
}

/**
 * The part of an image to show in a window of `aspect` (width / height). Without a focus: the top of the page at its
 * full width. With one: close enough that it fills about 60% of the width, with some page around it for context.
 * `wide` (1 or more) steps back from that, for the shot before a push-in. `closest` is the least of the picture's width
 * it ever shows: a page is read, so it stays further out than a photo.
 */
export function regionFor(image: {w: number; h: number}, aspect: number, focus?: Rect | null, wide = 1, closest = .42): Rect {
  const fit = (w: number) => {
    let width = Math.min(w, image.w);
    let height = width/aspect;
    if (height > image.h) { height = image.h; width = height*aspect; }
    return {w: width, h: height};
  };
  if (!focus) {
    const {w, h} = fit(image.w);
    return {x: (image.w - w)/2, y: 0, w, h};
  }
  const close = Math.max(focus.w/.6, image.w*closest, focus.h*1.5*aspect);
  const {w, h} = fit(close*wide);
  return {x: clamp(focus.x + focus.w/2 - w/2, 0, image.w - w), y: clamp(focus.y + focus.h/2 - h*.42, 0, image.h - h), w, h};
}

/** Between two regions, the way a camera moves: the zoom on a log scale, the centre along with it. */
export function mixRegion(a: Rect, b: Rect, p: number): Rect {
  if (p <= 0) return a;
  if (p >= 1) return b;
  const w = a.w*Math.pow(b.w/a.w, p), h = a.h*Math.pow(b.h/a.h, p);
  const x = a.x + a.w/2 + (b.x + b.w/2 - a.x - a.w/2)*p, y = a.y + a.h/2 + (b.y + b.h/2 - a.y - a.h/2)*p;
  return {x: x - w/2, y: y - h/2, w, h};
}
