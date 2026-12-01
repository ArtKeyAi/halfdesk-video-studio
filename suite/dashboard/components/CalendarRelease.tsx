// One release in the calendar's sheet: the video, where and when it goes out, where it stands and its link, with a
// small form to mark it published once it's live. Also a busy day's list of releases.
import { Field, Input, LoadingButton, Notice, upsertRecord, type RecordRow } from '@dashagent/dashboard';
import { useEffect, useState, type ReactNode } from 'react';
import { platformName, validDay } from './CalendarGrid';
import { dayLabel, field, whenLabel } from './format';
import { ReleaseStatus } from './Status';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline gap-4 py-2.5">
      <dt className="w-24 shrink-0 text-label text-fg-secondary">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

/** "Thu 3 Dec · In 2 days", or "Not dated". */
export function releaseWhen(row: RecordRow): string {
  const day = validDay(row.fields.date);
  if (!day) return 'Not dated';
  const when = whenLabel(day);
  const label = dayLabel(day);
  return when === label ? label : `${label} · ${when}`;
}

const isLink = (text: string) => /^https?:\/\/\S+$/i.test(text);

export function ReleaseDetails({ row, videoTitle }: { row: RecordRow; videoTitle: string }) {
  const published = field(row, 'status') === 'published';
  const link = field(row, 'url');
  const [url, setUrl] = useState(link);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // A different release starts the form over.
  useEffect(() => {
    setUrl(field(row, 'url'));
    setError(null);
    setSaved(false);
  }, [row.id]);

  const save = async () => {
    const value = url.trim();
    if (value && !isLink(value)) {
      setError('A link starts with https:// and has no spaces. Copy it from the post itself.');
      return;
    }
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await upsertRecord({ collection: 'releases', id: row.id, fields: value ? { status: 'published', url: value } : { status: 'published' } });
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <dl className="divide-y divide-border border-y border-border">
        <Fact label="Video">
          <span className="block line-clamp-2" title={videoTitle}>
            {videoTitle}
          </span>
          {field(row, 'video') && (
            <span className="block truncate text-caption text-fg-tertiary" title={field(row, 'video')}>
              {field(row, 'video')}
            </span>
          )}
        </Fact>
        <Fact label="Platform">{platformName(row)}</Fact>
        <Fact label="Date">
          <span className="tabular-nums">{releaseWhen(row)}</span>
        </Fact>
        <Fact label="Status">
          <ReleaseStatus value={row.fields.status} />
        </Fact>
        <Fact label="Link">
          {link ? (
            isLink(link) ? (
              <a href={link} target="_blank" rel="noreferrer" className="block truncate underline" title={link}>
                {link}
              </a>
            ) : (
              <span className="block truncate" title={link}>
                {link}
              </span>
            )
          ) : (
            <span className="text-fg-tertiary">{published ? 'No link saved' : 'Not posted yet'}</span>
          )}
        </Fact>
      </dl>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-title-sm">{published ? 'Link to the post' : 'Mark as published'}</h3>
          <p className="text-fg-secondary">
            {published
              ? 'Change the link if the post moved. The calendar keeps every change in the release’s history.'
              : 'Once it’s live, paste the post’s link and mark it published. The studio never posts for you.'}
          </p>
        </div>
        <Field id="release-url" label="Post link" hint="Optional. Where the video went live.">
          <Input
            id="release-url"
            type="url"
            inputMode="url"
            placeholder="https://"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setSaved(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void save();
              }
            }}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <LoadingButton loading={saving} onClick={() => void save()}>
            {published ? 'Save link' : 'Mark published'}
          </LoadingButton>
          {saved && <span className="text-caption text-fg-secondary">{published ? 'Saved.' : 'Marked published.'}</span>}
        </div>
        {error && <Notice tone="failed">{error}</Notice>}
      </div>
    </div>
  );
}

/** A busy day's releases, each opening its own details. */
export function DayList({ rows, titleOf, onOpen }: { rows: RecordRow[]; titleOf: (row: RecordRow) => string; onOpen: (row: RecordRow) => void }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {rows.map((row) => {
        return (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onOpen(row)}
              className="flex w-full min-w-0 cursor-pointer items-center gap-3 px-2 py-2.5 text-left transition-colors duration-120 ease-out hover:bg-bg-subtle"
            >
              <span className="w-20 shrink-0 font-medium">{platformName(row)}</span>
              <span className="min-w-0 flex-1 truncate text-fg-secondary" title={titleOf(row)}>
                {titleOf(row)}
              </span>
              <span className="shrink-0 text-caption">
                <ReleaseStatus value={row.fields.status} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
