// The look, from the channel's Brand kit: a white page, black type and strong primaries, one colour per subject. The
// render writes `@studio/data` for each video (brand, beats, spoken words, pictures), so a scene never hard-codes them.
import raw from '@studio/data';

export type Box = {x: number; y: number; w: number; h: number};
export type Word = {text: string; at: number};
/** A captured page or picture: its file in the public folder, its size, and where each text on it sits (pixels). */
export type Shot = {src: string; w: number; h: number; url: string | null; kind: string; title: string; seconds: number | null; boxes: (Box & {text: string; tag: string})[]};
export type Visual = {kind: string; template?: string; props?: Record<string, unknown>; asset?: string | null; url?: string; focus?: string; focusBox?: number[]; mark?: string; click?: boolean; color?: string; from?: number; fill?: boolean; query?: string};
/** One storyboard scene on the voice: `from` and `frames` in frames, its words timed from its own start. */
export type Beat = {id: string; index: number; from: number; frames: number; say: string; words: Word[]; headline: string; visual: Visual; overlay?: {template: string; props?: Record<string, unknown>} | null; field?: string | null; note?: string | null; role: 'intro' | 'scene' | 'outro'};
export type StudioData = {
  slug: string; title: string; width: number; height: number; fps: number; frames: number;
  brand: {name: string; logo: string | null; font: string | null; fontFile: string | null; colors: {ground: string; ink: string; accent: string}; sound: boolean; masthead: boolean};
  beats: Beat[]; words: Word[]; shots: Record<string, Shot>;
};
export const STUDIO = raw as unknown as StudioData;

const own = STUDIO.brand.font ? `'${STUDIO.brand.font}', ` : '';
const face = STUDIO.brand.fontFile ? "'Studio Brand', " : '';
export const PALETTE = {
  ground: STUDIO.brand.colors.ground,
  ink: STUDIO.brand.colors.ink,
  white: '#FFFFFF',
  accent: STUDIO.brand.colors.accent,
  display: `${face}${own}'Archivo Variable', 'Archivo', 'Segoe UI', Arial, sans-serif`,
  mono: "'JetBrains Mono', Consolas, monospace",
};

/** One permanent colour per subject. `accent` is the channel's own; pick a named one for a product and keep it. */
export const SUBJECT = {accent: PALETTE.accent, yellow: '#FFD000', vermilion: '#E8412C', emerald: '#0E9F6E', cobalt: '#2E6BFF', raspberry: '#C2185B', neutral: '#9AA0A6'};
export type Subject = keyof typeof SUBJECT;
export const subject = (name?: string | null): string | undefined => {
  if (!name) return undefined;
  if (name in SUBJECT) return SUBJECT[name as Subject];
  return /^#[0-9a-f]{6}$/i.test(name) ? name : undefined;
};

const channel = (hex: string, i: number) => {
  const v = parseInt(hex.slice(1 + i*2, 3 + i*2), 16)/255;
  return v <= .03928 ? v/12.92 : ((v + .055)/1.055) ** 2.4;
};
const light = (hex: string) => .2126*channel(hex, 0) + .7152*channel(hex, 1) + .0722*channel(hex, 2);
const against = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return ((x ?? 0) + .05)/((y ?? 0) + .05); };
/** Readable type on a colour field: ink or white, whichever stands out more. */
export const onColor = (color: string) => (against(color, PALETTE.ink) >= against(color, PALETTE.white) ? PALETTE.ink : PALETTE.white);
/** An ink with some of it taken away, for quieter type and hairlines. */
export const soft = (alpha: number, color = PALETTE.ink) => `${color}${Math.round(alpha*255).toString(16).padStart(2, '0')}`;

export const beat = (id: string): Beat => {
  const found = STUDIO.beats.find((b) => b.id === id);
  if (!found) throw new Error(`No scene "${id}" in the storyboard. Scenes: ${STUDIO.beats.map((b) => b.id).join(', ')}`);
  return found;
};
/** A picture of this video by its path in the suite, or by the end of it ("page-example-com-01.png"). */
export const shot = (path: string): Shot => {
  const key = Object.keys(STUDIO.shots).find((k) => k === path || k.endsWith(`/${path}`));
  const found = key ? STUDIO.shots[key] : undefined;
  if (!found) throw new Error(`No picture "${path}" for this video. Pictures: ${Object.keys(STUDIO.shots).join(', ') || 'none'}`);
  return found;
};
