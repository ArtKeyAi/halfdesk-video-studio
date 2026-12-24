// The studio's words and formats: lengths as clocks, dates as days, platforms by name, and a video's stages.
import type { RecordRow } from '@halfdesk/dashboard';

/** 27 → "0:27", 3723 → "1:02:03"; empty for nothing. */
export function clock(seconds: unknown): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '–';
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A local date as YYYY-MM-DD. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** "2026-12-03" → "Thu 3 Dec". */
export function dayLabel(iso: unknown): string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return '–';
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()] ?? ''} ${d} ${(MONTHS[m - 1] ?? '').slice(0, 3)}`;
}

/** Days from today to an ISO date (negative in the past), or null. */
export function daysFromToday(iso: unknown): number | null {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.round((new Date(y, m - 1, d).getTime() - start) / 86_400_000);
}

/** A moment ("2026-12-11T13:05:00.000Z") as a local day and time: "Fri 11 Dec, 14:05"; '–' for nothing. */
export function momentLabel(iso: unknown): string {
  if (typeof iso !== 'string' || !iso) return '–';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '–';
  return `${dayLabel(isoDay(date))}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** A page's site, as people say it: "https://www.example.com/pricing" → "example.com". */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

export function whenLabel(iso: unknown): string {
  const days = daysFromToday(iso);
  if (days === null) return 'Not scheduled';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1 && days < 7) return `In ${days} days`;
  if (days < -1 && days > -7) return `${-days} days ago`;
  return dayLabel(iso);
}

export const PLATFORMS: Record<string, string> = {
  youtube: 'YouTube',
  shorts: 'Shorts',
  tiktok: 'TikTok',
  reels: 'Reels',
  linkedin: 'LinkedIn',
  x: 'X',
};

export function platformList(value: unknown): string[] {
  return String(value ?? '')
    .split(/[,\s]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => PLATFORMS[p]);
}

export function platformNames(value: unknown): string {
  const list = platformList(value);
  return list.length ? list.map((p) => PLATFORMS[p]).join(', ') : '–';
}

/** A video's stages, in order, with the status that means it has reached each. */
export const STAGES = [
  { id: 'script', label: 'Script', status: 'scripting' },
  { id: 'voice', label: 'Voice', status: 'voicing' },
  { id: 'visuals', label: 'Visuals', status: 'visuals' },
  { id: 'edit', label: 'Edit', status: 'editing' },
  { id: 'render', label: 'Render', status: 'rendering' },
  { id: 'ready', label: 'Ready', status: 'ready' },
  { id: 'published', label: 'Published', status: 'published' },
] as const;

export const STATUS_ORDER = ['planned', 'scripting', 'voicing', 'visuals', 'editing', 'rendering', 'ready', 'published'];

/** How far along a video is: 0 (planned) to 7 (published). */
export function stageIndex(status: unknown): number {
  // Waiting for a hook to be picked is still the script stage.
  const i = STATUS_ORDER.indexOf(status === 'approval' ? 'scripting' : String(status ?? 'planned'));
  return i < 0 ? 0 : i;
}

export const field = (row: RecordRow | null | undefined, name: string): string => {
  const value = row?.fields[name];
  return value === undefined || value === null ? '' : String(value);
};

export const num = (row: RecordRow | null | undefined, name: string): number | null => {
  const value = row?.fields[name];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .split('-')
      .slice(0, 6)
      .join('-') || 'video'
  );
}

/** A slug no other row uses: "bloom", then "bloom-2", "bloom-3"… */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export const sentence = (value: string) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : value);

/** A slug read as words, for a row whose title we don't have: "why-things-dont-break" → "Why things dont break". */
export const humanize = (slug: string) => sentence(slug.replace(/[-_]+/g, ' ').trim());

/**
 * An idea's score out of 100 (10 to 100), the ideas collection's scale. A row scored on the rubric's 1–10 scale (8.3)
 * reads as 83, so older rows and new ones compare.
 */
export function ideaScore(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  return Math.round(Math.min(100, value < 10 ? value * 10 : value));
}

/** A cache-busting file URL suffix, so a re-rendered file with the same name plays its new version. */
export const bust = (modifiedAt: number | string | undefined) => (modifiedAt ? `?v=${encodeURIComponent(String(modifiedAt))}` : '');
