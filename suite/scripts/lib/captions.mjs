// Captions from timed words: grouped to fit the frame, written as SRT and as styled ASS (libass) with word highlights.
// Grouping follows captacity's parser (MIT, https://github.com/unconv/captacity, segment_parser.py): a caption grows
// word by word while it fits, and never runs past a sentence end. The ASS writing follows stable-ts (MIT,
// https://github.com/jianfch/stable-ts, stable_whisper/text_output.py): time formats, `\k` karaoke and per-word colour
// tags. See THIRD_PARTY.md.

const pad = (n, w = 2) => String(n).padStart(w, '0');

export function srtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}

export function assTime(seconds) {
  const cs = Math.max(0, Math.round(seconds * 100));
  return `${Math.floor(cs / 360_000)}:${pad(Math.floor(cs / 6000) % 60)}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}

/** Caption styles: how many words to a caption, the lines, and the look. Colours are #rrggbb. */
export const STYLES = {
  // Big, bold, two or three words at a time, the spoken word lit: Shorts, Reels, TikTok.
  pop: { maxWords: 3, maxChars: 18, lines: 1, font: 'Arial Black', size: 0.072, bold: true, outline: 0.11, shadow: 0, highlight: 'accent', upper: true, position: 0.62 },
  // Clean subtitles: up to two lines, no highlight: long-form and talking heads.
  clean: { maxWords: 14, maxChars: 42, lines: 2, font: 'Segoe UI Semibold', size: 0.05, bold: false, outline: 0.06, shadow: 0.04, highlight: null, upper: false, position: 0.9 },
  // Karaoke: a line at a time, words fill in as they're said.
  karaoke: { maxWords: 7, maxChars: 32, lines: 1, font: 'Segoe UI Black', size: 0.058, bold: true, outline: 0.08, shadow: 0, highlight: 'fill', upper: false, position: 0.78 },
  // Boxed: white text on a dark box, the spoken word in the accent colour.
  boxed: { maxWords: 5, maxChars: 26, lines: 1, font: 'Segoe UI Semibold', size: 0.055, bold: true, outline: 0, shadow: 0, box: true, highlight: 'accent', upper: false, position: 0.8 },
};

const endsSentence = (word) => /[.!?…]["')\]]?$/.test(word);

/** Groups timed words into captions. `words` are { text, start, end } in seconds, in order. */
export function groupWords(words, style = STYLES.clean) {
  const captions = [];
  let current = null;
  const charsPerLine = style.maxChars;
  const fits = (list) => {
    const text = list.map((w) => w.text).join(' ');
    return list.length <= style.maxWords && text.length <= charsPerLine * style.lines;
  };
  for (const word of words) {
    if (current && (fits([...current.words, word]) && !endsSentence(current.words[current.words.length - 1].text))) {
      current.words.push(word);
      current.end = word.end;
      continue;
    }
    if (current) captions.push(current);
    current = { start: word.start, end: word.end, words: [word] };
  }
  if (current) captions.push(current);
  // Each caption stays until the next starts, if the gap is short, so captions don't flicker.
  for (let i = 0; i < captions.length - 1; i++) {
    if (captions[i + 1].start - captions[i].end < 0.6) captions[i].end = captions[i + 1].start;
  }
  return captions.map((c) => ({ ...c, text: c.words.map((w) => w.text).join(' ') }));
}

/** Breaks a caption's text into at most `lines` balanced lines. */
function lineBreak(words, lines, maxChars) {
  const text = words.join(' ');
  if (lines < 2 || text.length <= maxChars) return [words];
  let best = [words];
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const score = Math.abs(a.length - b.length) + (Math.max(a.length, b.length) > maxChars ? 1000 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = [words.slice(0, i), words.slice(i)];
    }
  }
  return best;
}

export function toSrt(captions, style = STYLES.clean) {
  return captions
    .map((c, i) => {
      const lines = lineBreak(c.words.map((w) => w.text), style.lines, style.maxChars).map((l) => l.join(' '));
      return `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${lines.join('\n')}\n`;
    })
    .join('\n');
}

/** #rrggbb (and an alpha 0..255, 0 = solid) to ASS's &HAABBGGRR. */
function assColour(hex, alpha = 0) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  const [r, g, b] = m ? [m[1].slice(0, 2), m[1].slice(2, 4), m[1].slice(4, 6)] : ['FF', 'FF', 'FF'];
  return `&H${pad(alpha.toString(16).toUpperCase(), 2)}${b}${g}${r}`.toUpperCase();
}

const escapeAss = (text) => text.replace(/\\/g, '\\\\').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\n/g, ' ');

/**
 * An ASS file for the frame size. `colors` is { text, accent, box } as #rrggbb; `font` overrides the style's font.
 * Highlights: `accent` lights the word being said in the accent colour; `fill` fills words as they're said (`\kf`).
 */
export function toAss(captions, { width, height, style = STYLES.clean, colors = {}, font, marginX = 0.07 }) {
  const fontSize = Math.round(style.size * (height > width ? width : height));
  const text = colors.text ?? '#FFFFFF';
  const accent = colors.accent ?? '#FFD23F';
  const outline = Math.max(0, Math.round(style.outline * fontSize));
  const shadow = Math.round((style.shadow ?? 0) * fontSize);
  const marginV = Math.round(height * (1 - style.position));
  const borderStyle = style.box ? 3 : 1;
  const back = style.box ? assColour(colors.box ?? '#000000', 0x40) : assColour('#000000', 0x80);
  const styleLine = [
    'Default', font ?? style.font, fontSize, assColour(text), style.highlight === 'fill' ? assColour(text, 0x99) : assColour(accent),
    assColour('#000000'), back, style.bold ? -1 : 0, 0, 0, 0, 100, 100, 0, 0, borderStyle, style.box ? Math.round(fontSize * 0.18) : outline, shadow,
    2, Math.round(width * marginX), Math.round(width * marginX), marginV, 1,
  ];
  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 0',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: ${styleLine.join(',')}`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];
  const events = [];
  const word = (w) => escapeAss(style.upper ? w.text.toUpperCase() : w.text);
  for (const c of captions) {
    const lines = lineBreak(c.words.map((w) => w.text), style.lines, style.maxChars);
    const breakAfter = new Set();
    let count = 0;
    for (const line of lines.slice(0, -1)) {
      count += line.length;
      breakAfter.add(count - 1);
    }
    const join = (parts) => parts.map((p, i) => p + (i === parts.length - 1 ? '' : breakAfter.has(i) ? '\\N' : ' ')).join('');
    if (style.highlight === 'fill') {
      // One event per caption; each word fills over its own duration (stable-ts's karaoke tags).
      const parts = c.words.map((w, i) => {
        const lead = i === 0 ? Math.max(0, w.start - c.start) : 0;
        const dur = Math.max(1, Math.round(((c.words[i + 1]?.start ?? w.end) - w.start + lead) * 100));
        return `{\\kf${dur}}${word(w)}`;
      });
      events.push(`Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Default,,0,0,0,,{\\fad(60,60)}${join(parts)}`);
    } else if (style.highlight === 'accent') {
      // One event per word in the caption: the whole caption, with the word being said in the accent colour.
      c.words.forEach((w, i) => {
        const start = i === 0 ? c.start : w.start;
        const end = i === c.words.length - 1 ? c.end : c.words[i + 1].start;
        const pop = i === 0 ? '{\\fscx92\\fscy92\\t(0,90,\\fscx100\\fscy100)}' : '';
        const parts = c.words.map((other, j) => (j === i ? `{\\1c${assColour(accent)}}${word(other)}{\\1c${assColour(text)}}` : word(other)));
        events.push(`Dialogue: 0,${assTime(start)},${assTime(end)},Default,,0,0,0,,${pop}${join(parts)}`);
      });
    } else {
      events.push(`Dialogue: 0,${assTime(c.start)},${assTime(c.end)},Default,,0,0,0,,${join(c.words.map(word))}`);
    }
  }
  return `${header.join('\n')}\n${events.join('\n')}\n`;
}
