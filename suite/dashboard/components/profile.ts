// brand/profile.md, read and updated in place. Onboarding changes the name, what the channel makes, who it's for,
// its platforms and its tone, and keeps every other line (the pillars, what the channel never does) as it was.
// No imports, so its tests run in plain Node.

export const TONES = ['conversational', 'energetic', 'calm', 'authoritative', 'playful'] as const;
export type Tone = (typeof TONES)[number];

export interface ProfileDraft {
  name: string;
  topic: string;
  audience: string;
  platforms: string[];
  tone: Tone;
}

export interface ProfileFields {
  name: string;
  topic: string;
  audience: string;
  tone: Tone | null;
  /** The platforms the Platforms section names, or null when there's no such section. */
  platforms: string[] | null;
}

interface Section {
  heading: string;
  body: string[];
}

interface Parsed {
  front: string[] | null;
  preamble: string[];
  title: string | null;
  intro: string[];
  sections: Section[];
}

const isTone = (value: string): value is Tone => (TONES as readonly string[]).includes(value);
/** "(What the channel makes: add a line.)": the template's placeholder, not the user's words. */
const placeholder = (text: string) => /^\(.*\)$/s.test(text.trim());
/** A section's words, with each paragraph's wrapped lines joined back into one, as a form field shows them. */
const text = (lines: string[]) => {
  const joined = lines
    .join('\n')
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.split('\n').map((line) => line.trim()).join(' '))
    .join('\n\n');
  return placeholder(joined) ? '' : joined;
};
const AUDIENCE = /^who it'?s for$/i;

function parse(source: string): Parsed {
  let lines = source.replace(/\r\n/g, '\n').split('\n');
  let front: string[] | null = null;
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) {
      front = lines.slice(1, end);
      lines = lines.slice(end + 1);
    }
  }
  const firstSection = lines.findIndex((line) => line.startsWith('## '));
  const head = firstSection < 0 ? lines : lines.slice(0, firstSection);
  const rest = firstSection < 0 ? [] : lines.slice(firstSection);
  const h1 = head.findIndex((line) => line.startsWith('# '));
  const sections: Section[] = [];
  for (const line of rest) {
    if (line.startsWith('## ')) sections.push({ heading: line.slice(3).trim(), body: [] });
    else sections[sections.length - 1]?.body.push(line);
  }
  return {
    front,
    preamble: h1 < 0 ? [] : head.slice(0, h1),
    title: h1 < 0 ? null : (head[h1] ?? '').slice(2).trim(),
    intro: h1 < 0 ? head : head.slice(h1 + 1),
    sections,
  };
}

function frontValue(front: string[] | null, key: string): string {
  const line = (front ?? []).find((l) => l.startsWith(`${key}:`));
  return line ? line.slice(key.length + 1).trim().replace(/^["']|["']$/g, '') : '';
}

function setFront(front: string[], key: string, value: string): string[] {
  const i = front.findIndex((l) => l.startsWith(`${key}:`));
  if (i < 0) return [...front, `${key}: ${value}`];
  return front.map((line, j) => (j === i ? `${key}: ${value}` : line));
}

/** The platforms a line of text names, by their display names ("YouTube, Shorts" → youtube, shorts). */
export function platformsIn(line: string, names: Record<string, string>): string[] {
  return Object.entries(names)
    .filter(([, label]) => (label.length === 1 ? new RegExp(`(^|[^A-Za-z])${label}([^A-Za-z]|$)`) : new RegExp(`\\b${label}\\b`, 'i')).test(line))
    .map(([id]) => id);
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function parseProfile(source: string | null | undefined, names: Record<string, string>): ProfileFields {
  if (!source?.trim()) return { name: '', topic: '', audience: '', tone: null, platforms: null };
  const p = parse(source);
  const toneSection = p.sections.find((s) => /^tone$/i.test(s.heading));
  const sectionTone = toneSection ? text(toneSection.body).toLowerCase().replace(/[^a-z].*$/s, '') : '';
  const frontTone = frontValue(p.front, 'tone').toLowerCase();
  const platforms = p.sections.find((s) => /^platforms$/i.test(s.heading));
  return {
    name: frontValue(p.front, 'name') || p.title || '',
    topic: text(p.intro),
    audience: text(p.sections.find((s) => AUDIENCE.test(s.heading))?.body ?? []),
    tone: isTone(frontTone) ? frontTone : isTone(sectionTone) ? sectionTone : null,
    platforms: platforms ? platformsIn(text(platforms.body), names) : null,
  };
}

const toneLine = (tone: Tone) => `${tone.charAt(0).toUpperCase()}${tone.slice(1)}.`;
const platformLine = (platforms: string[], names: Record<string, string>) => platforms.map((p) => names[p] ?? p).join(', ') || 'not chosen yet';

/** A new channel's profile, from the onboarding's answers. */
export function profileText(d: ProfileDraft, names: Record<string, string>): string {
  return `---\nname: ${d.name}\ntone: ${d.tone}\n---\n# ${d.name}\n\n${d.topic.trim() || '(What the channel makes: add a line.)'}\n\n## Who it's for\n${d.audience.trim() || '(Who watches: add a line.)'}\n\n## Platforms\n${platformLine(d.platforms, names)}\n\n## Tone\n${toneLine(d.tone)}\n\n## Pillars\n(The three or four topics the channel keeps coming back to. Find ideas uses them.)\n`;
}

/**
 * The profile with the onboarding's answers in it. An existing file keeps everything else, line for line: its other
 * frontmatter, its pillars and every other section. An empty answer keeps what the file says. A Platforms section that
 * already names the chosen platforms keeps its own wording ("YouTube on Fridays").
 */
export function mergeProfile(source: string | null | undefined, d: ProfileDraft, names: Record<string, string>): string {
  if (!source?.trim()) return profileText(d, names);
  const p = parse(source);
  const was = parseProfile(source, names);
  const front = setFront(setFront(p.front ?? [], 'name', d.name), 'tone', d.tone);
  const block = (line: string) => [line, ''];
  const sections = p.sections.map((s): Section => {
    if (AUDIENCE.test(s.heading) && d.audience.trim() && d.audience.trim() !== was.audience) return { ...s, body: block(d.audience.trim()) };
    if (/^platforms$/i.test(s.heading) && !sameSet(was.platforms ?? [], d.platforms)) return { ...s, body: block(platformLine(d.platforms, names)) };
    if (/^tone$/i.test(s.heading) && was.tone !== d.tone) return { ...s, body: block(toneLine(d.tone)) };
    return s;
  });
  if (d.audience.trim() && !p.sections.some((s) => AUDIENCE.test(s.heading))) sections.push({ heading: "Who it's for", body: block(d.audience.trim()) });
  if (!p.sections.some((s) => /^platforms$/i.test(s.heading))) sections.push({ heading: 'Platforms', body: block(platformLine(d.platforms, names)) });
  const intro = d.topic.trim() && d.topic.trim() !== was.topic ? ['', d.topic.trim(), ''] : [...p.intro];
  // A section added after text that doesn't end on a blank line gets one between them.
  if (sections.length > p.sections.length) {
    const i = p.sections.length - 1;
    const before = i >= 0 ? sections[i]?.body : intro;
    if (before && before[before.length - 1] !== '') {
      if (i >= 0 && sections[i]) sections[i] = { ...sections[i], body: [...before, ''] };
      else intro.push('');
    }
  }
  const lines = [
    '---',
    ...front,
    '---',
    ...p.preamble,
    `# ${d.name}`,
    ...intro,
    ...sections.flatMap((s) => [`## ${s.heading}`, ...s.body]),
  ];
  const out = lines.join('\n');
  return out.endsWith('\n') ? out : `${out}\n`;
}
