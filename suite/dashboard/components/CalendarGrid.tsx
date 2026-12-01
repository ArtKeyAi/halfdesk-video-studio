// The calendar's month: a Monday-first grid of days, each listing the releases dated on it (platform and video), with
// today marked in grey. A release opens its sheet; a busy day shows its first few and "N more", which opens the day.
import { StatusDot, type RecordRow, type StatusTone } from '@dashagent/dashboard';
import type { CSSProperties } from 'react';
import { field, isoDay, MONTHS, PLATFORMS, sentence } from './format';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SHOWN = 3;
const SEVEN: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' };

/** A month: its year and its month, 0 (January) to 11. */
export interface Month {
  year: number;
  month: number;
}

export const monthOf = (date: Date): Month => ({ year: date.getFullYear(), month: date.getMonth() });
export const shiftMonth = ({ year, month }: Month, by: number): Month => monthOf(new Date(year, month + by, 1));
export const monthName = ({ year, month }: Month) => `${MONTHS[month] ?? ''} ${year}`;
export const sameMonth = (a: Month, b: Month) => a.year === b.year && a.month === b.month;

/** A row's date as YYYY-MM-DD, or null when it isn't one. */
export function validDay(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const day = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

/** The days a month's grid shows: whole weeks, Monday first, with the neighbouring months' days to fill them. */
export function monthDays({ year, month }: Month): Date[] {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((offset + length) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(year, month, 1 - offset + i));
}

/** The dot a release's status gets: published went out (green), exported or uploaded waits on you (amber). */
export function releaseTone(status: unknown): StatusTone | null {
  if (status === 'published') return 'running';
  if (status === 'exported' || status === 'uploaded') return 'waiting';
  return null;
}

export const platformName = (row: RecordRow) => {
  const platform = field(row, 'platform');
  return PLATFORMS[platform] ?? (sentence(platform) || 'No platform');
};

const PLATFORM_ORDER = Object.keys(PLATFORMS);
/** A day's releases in a steady order: by video, then by platform. */
export function sortReleases(rows: RecordRow[], titleOf: (row: RecordRow) => string): RecordRow[] {
  return [...rows].sort((a, b) => titleOf(a).localeCompare(titleOf(b)) || PLATFORM_ORDER.indexOf(field(a, 'platform')) - PLATFORM_ORDER.indexOf(field(b, 'platform')));
}

/** One release in a day: its state dot, the platform's short name and the video, on one line. */
export function ReleaseChip({ row, title, onOpen }: { row: RecordRow; title: string; onOpen: (row: RecordRow) => void }) {
  const tone = releaseTone(row.fields.status);
  const platform = platformName(row);
  return (
    <button
      type="button"
      onClick={() => onOpen(row)}
      title={`${platform} · ${title}`}
      className="flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-sm border border-border bg-bg px-1.5 py-0.5 text-left text-caption transition-colors duration-120 ease-out hover:bg-bg-muted"
    >
      {tone && <StatusDot tone={tone} />}
      <span className="shrink-0 font-medium text-fg">{platform}</span>
      <span className="min-w-0 truncate text-fg-secondary">{title}</span>
    </button>
  );
}

export function MonthGrid({
  month,
  byDay,
  titleOf,
  onOpen,
  onDay,
}: {
  month: Month;
  byDay: Map<string, RecordRow[]>;
  titleOf: (row: RecordRow) => string;
  onOpen: (row: RecordRow) => void;
  onDay: (day: string) => void;
}) {
  const days = monthDays(month);
  const today = isoDay(new Date());
  return (
    <div className="overflow-hidden rounded-md border border-border" aria-label={monthName(month)}>
      <div style={SEVEN} className="border-b border-border bg-bg-subtle">
        {WEEKDAYS.map((day) => (
          <div key={day} className="px-2 py-1.5 text-caption text-fg-tertiary">
            {day}
          </div>
        ))}
      </div>
      <div style={SEVEN}>
        {days.map((date, i) => {
          const iso = isoDay(date);
          const inMonth = date.getMonth() === month.month;
          const isToday = iso === today;
          const items = byDay.get(iso) ?? [];
          const more = items.length - SHOWN;
          const cell: CSSProperties = {
            minHeight: 108,
            borderRight: i % 7 === 6 ? undefined : '1px solid var(--border)',
            borderBottom: i >= days.length - 7 ? undefined : '1px solid var(--border)',
          };
          const number: CSSProperties = isToday
            ? { background: 'var(--inverse-bg)', color: 'var(--inverse-fg)', borderRadius: 'var(--radius-xs)', minWidth: 22, height: 22, padding: '0 5px' }
            : { minWidth: 22, height: 22 };
          return (
            <div
              key={iso}
              aria-current={isToday ? 'date' : undefined}
              className={isToday ? 'flex min-w-0 flex-col gap-1 bg-bg-subtle p-1.5' : 'flex min-w-0 flex-col gap-1 p-1.5'}
              style={cell}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={isToday ? 'inline-flex items-center justify-center text-caption font-semibold tabular-nums' : inMonth ? 'inline-flex items-center justify-center text-caption text-fg-secondary tabular-nums' : 'inline-flex items-center justify-center text-caption text-fg-disabled tabular-nums'}
                  style={number}
                >
                  {date.getDate()}
                </span>
                {isToday && <span className="truncate text-caption text-fg-secondary">Today</span>}
              </div>
              {items.slice(0, SHOWN).map((row) => (
                <ReleaseChip key={row.id} row={row} title={titleOf(row)} onOpen={onOpen} />
              ))}
              {more > 0 && (
                <button
                  type="button"
                  onClick={() => onDay(iso)}
                  className="w-fit cursor-pointer rounded-sm px-1.5 text-left text-caption text-fg-secondary transition-colors duration-120 ease-out hover:bg-bg-muted hover:text-fg"
                >
                  {more} more
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
