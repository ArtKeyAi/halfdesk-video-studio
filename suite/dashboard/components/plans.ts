// Pure helpers for the studio's own forms: putting a video on a day, and reading a posting kit into the parts people
// copy. No imports, so their tests run in plain Node.

export interface ReleaseRow {
  id: string;
  video: string;
  platform: string;
  status: string;
}

export interface ScheduleChanges {
  video: { publishDate: string };
  releases: Array<{ id: string; fields: Record<string, string> }>;
}

export const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const sentenceCase = (label: string) => label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();

/**
 * What puts a video on a day: its publish date, and one release per platform. The video's releases that aren't
 * published yet move to the day, keeping their status; a platform with none gets a new planned release, with the id
 * Plan the week would give it (<slug>-<platform>). Published releases keep the day they went out. A video with no
 * platforms gets the usual one for its format.
 */
export function scheduleChanges(slug: string, day: string, platforms: string[], format: string, releases: ReleaseRow[]): ScheduleChanges {
  if (!isDay(day)) throw new Error('Pick a day.');
  const own = releases.filter((r) => r.video === slug);
  const wanted = platforms.length > 0 ? platforms : [format === 'long' ? 'youtube' : 'shorts'];
  const moved = own.filter((r) => r.status !== 'published').map((r) => ({ id: r.id, fields: { date: day } }));
  const taken = new Set(own.map((r) => r.id));
  const added = wanted
    .filter((p) => !own.some((r) => r.platform === p))
    .map((p) => ({ id: `${slug}-${p}`, fields: { video: slug, platform: p, date: day, status: 'planned' } }))
    .filter((r) => !taken.has(r.id));
  return { video: { publishDate: day }, releases: [...moved, ...added] };
}

export interface KitField {
  label: string;
  value: string;
  /** Text to paste into the platform (a title, a description), rather than a note to the user (visibility). */
  copy: boolean;
}

export interface KitSection {
  heading: string;
  fields: KitField[];
  /** The section's text as written, for the parts with no labelled lines (credits, the checklist). */
  text: string;
}

// The labels the publishing skill writes, plain or bold ("**Title:** …"), maybe as a list item. Only these start a
// field, so "Full guide: …" inside a description stays in it.
const LABELS = /^(?:[-*]\s+)?(?:\*\*|__)?(Title|Title options|Description|Caption|Post text|Text|Hashtags|Tags|Chapters|Pinned comment|First comment|Thumbnail|Cover|Captions|Visibility|Category|Playlist|Schedule|Audience|Sound)(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*(.*)$/i;
// A section for a platform: with no labels, its whole text is the post.
const PLATFORM = /youtube|shorts|tiktok|reels|instagram|linkedin|twitter|^x$/i;
const COPY = /^(title|title options|description|caption|post text|text|hashtags|tags|chapters|pinned comment|first comment)$/i;
const TAGS = /(?:^|\s)(#[\p{L}\p{N}_]+)/gu;

/**
 * A posting kit (publish.md) as the parts people copy: one section per "## " heading, and in it a field per label the
 * publishing skill writes ("Title: …"). A label with nothing after it (Description:) takes every line below it up to
 * the next label; one with a value takes the lines right under it, up to a blank line. A section's hashtags become
 * their own field when it has none.
 */
export function parsePostKit(source: string): { title: string | null; sections: KitSection[] } {
  let lines = source.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) lines = lines.slice(end + 1);
  }
  let title: string | null = null;
  const sections: Array<{ heading: string; lines: string[] }> = [];
  for (const line of lines) {
    if (line.startsWith('## ')) sections.push({ heading: line.slice(3).trim(), lines: [] });
    else if (line.startsWith('# ') && sections.length === 0 && title === null) title = line.slice(2).trim();
    else sections[sections.length - 1]?.lines.push(line);
  }
  return {
    title,
    sections: sections.map(({ heading, lines: body }) => {
      const fields: KitField[] = [];
      // The field still taking lines, and whether a blank line ends it (one that had a value on its own line).
      let open: { field: KitField; inline: boolean } | null = null;
      for (const line of body) {
        const key = LABELS.exec(line);
        if (key) {
          const label = (key[1] ?? '').trim();
          const field = { label: sentenceCase(label), value: (key[2] ?? '').trim(), copy: COPY.test(label) };
          fields.push(field);
          open = { field, inline: field.value !== '' };
        } else if (open) {
          if (open.inline && !line.trim()) open = null;
          else open.field.value = open.field.value ? `${open.field.value}\n${line}` : line.trim();
        }
      }
      for (const field of fields) field.value = field.value.trim();
      const kept = fields.filter((f) => f.value);
      const text = body.join('\n').trim();
      if (kept.length === 0 && text && PLATFORM.test(heading)) kept.push({ label: 'Post text', value: text, copy: true });
      if (kept.length > 0 && !kept.some((f) => /^(hashtags|tags)$/i.test(f.label))) {
        const tags = [...text.matchAll(TAGS)].map((m) => m[1] ?? '');
        if (tags.length > 0) kept.push({ label: 'Hashtags', value: [...new Set(tags)].join(' '), copy: true });
      }
      return { heading, fields: kept, text };
    }),
  };
}
