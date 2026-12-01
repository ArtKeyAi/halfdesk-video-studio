// A small live look at each caption style on a dark 9:16 frame, in the brand's accent: the same sizes, fonts and
// positions the renderer uses (scripts/lib/captions.mjs), scaled to the box. These are the user's own brand colours,
// so they're allowed here, inside the preview only.
import type { CSSProperties, ReactNode } from 'react';

export type CaptionStyle = 'pop' | 'clean' | 'karaoke' | 'boxed' | 'none';

export const CAPTION_STYLES: Array<{ value: CaptionStyle; label: string; about: string }> = [
  { value: 'pop', label: 'Pop', about: 'Big and bold, two or three words at a time, the spoken word lit in your accent. Made for Shorts, Reels and TikTok.' },
  { value: 'clean', label: 'Clean', about: 'Plain subtitles, up to two lines, white with a thin outline. Best for long videos and talking heads.' },
  { value: 'karaoke', label: 'Karaoke', about: 'A line at a time, each word filling with your accent as it’s said.' },
  { value: 'boxed', label: 'Boxed', about: 'White text on a dark box, the spoken word in your accent. Reads on any footage.' },
  { value: 'none', label: 'None', about: 'No captions burned in. Export still makes the caption files for each platform.' },
];

const HEIGHT = 256;
const WIDTH = 144;
const FRAME = '#141414';

/** A text outline of `px` pixels, drawn with shadows so it works in every browser. */
const outline = (px: number, color = '#000') =>
  [`${-px}px ${-px}px 0 ${color}`, `${px}px ${-px}px 0 ${color}`, `${-px}px ${px}px 0 ${color}`, `${px}px ${px}px 0 ${color}`, `0 ${px}px 0 ${color}`, `0 ${-px}px 0 ${color}`].join(', ');

function Line({ top, children, style }: { top: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute flex justify-center text-center" style={{ left: 8, right: 8, top: `${top * 100}%`, transform: 'translateY(-50%)', ...style }}>
      {children}
    </div>
  );
}

function Look({ style, accent }: { style: CaptionStyle; accent: string }) {
  if (style === 'pop') {
    return (
      <Line top={0.62} style={{ fontFamily: "'Arial Black', 'Segoe UI', sans-serif", fontWeight: 900, fontSize: 0.072 * HEIGHT, lineHeight: 1.05, textTransform: 'uppercase', color: '#fff', textShadow: outline(1.5), whiteSpace: 'nowrap' }}>
        <span>
          It <span style={{ color: accent }}>pops</span>
        </span>
      </Line>
    );
  }
  if (style === 'clean') {
    return (
      <Line top={0.88} style={{ fontFamily: "'Segoe UI Semibold', 'Segoe UI', sans-serif", fontWeight: 600, fontSize: 0.05 * HEIGHT, lineHeight: 1.2, color: '#fff', textShadow: outline(1) }}>
        <span>
          This is how your captions
          <br />
          look on a long video
        </span>
      </Line>
    );
  }
  if (style === 'karaoke') {
    return (
      <Line top={0.78} style={{ fontFamily: "'Segoe UI Black', 'Segoe UI', sans-serif", fontWeight: 900, fontSize: 0.058 * HEIGHT, lineHeight: 1.1, color: '#fff', textShadow: outline(1), whiteSpace: 'nowrap' }}>
        <span>
          <span style={{ color: accent }}>Word by</span> word
        </span>
      </Line>
    );
  }
  if (style === 'boxed') {
    return (
      <Line top={0.8}>
        <span style={{ fontFamily: "'Segoe UI Semibold', 'Segoe UI', sans-serif", fontWeight: 700, fontSize: 0.055 * HEIGHT, lineHeight: 1.25, color: '#fff', background: 'rgba(0, 0, 0, 0.78)', padding: '3px 6px', borderRadius: 3, whiteSpace: 'nowrap' }}>
          Reads <span style={{ color: accent }}>anywhere</span>
        </span>
      </Line>
    );
  }
  return (
    <Line top={0.5} style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.55)' }}>
      <span>No captions</span>
    </Line>
  );
}

/** The chosen caption style on a dark 9:16 frame, with a faint suggestion of footage behind it. */
export function CaptionPreview({ style, accent }: { style: CaptionStyle; accent: string }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-md"
      role="img"
      aria-label={`How ${CAPTION_STYLES.find((s) => s.value === style)?.label ?? style} captions look`}
      style={{ width: WIDTH, height: HEIGHT, background: FRAME, border: '1px solid var(--border)' }}
    >
      <div className="absolute" style={{ left: 0, right: 0, top: '18%', height: '34%', background: 'rgba(255, 255, 255, 0.06)' }} />
      <div className="absolute" style={{ left: '30%', right: '30%', top: '24%', height: '22%', borderRadius: 4, background: 'rgba(255, 255, 255, 0.08)' }} />
      <Look style={style} accent={accent} />
    </div>
  );
}
