// When each video goes out, and where: a month of releases (one video on one platform), each opening its sheet with
// Open video and Mark published; then the videos that have no date yet.
import {
  Button,
  ChevronLeftIcon,
  ChevronRightIcon,
  Notice,
  Page,
  plural,
  Section,
  Sheet,
  Skeleton,
  StatusDot,
  Table,
  useCollection,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { MonthGrid, monthName, monthOf, platformName, sameMonth, shiftMonth, sortReleases, validDay, type Month } from '../components/CalendarGrid';
import { DayList, ReleaseDetails, releaseWhen } from '../components/CalendarRelease';
import { dayLabel, field, MONTHS, platformNames, sentence } from '../components/format';
import { VideoStatus } from '../components/Status';
import { useOpenVideo } from '../components/studio';
import { ScheduleButton } from '../components/VideoForms';

type Shown = { kind: 'release'; id: string } | { kind: 'day'; day: string };

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-caption text-fg-secondary">
      <span className="inline-flex items-center gap-1.5">
        <StatusDot tone="running" />
        Published
      </span>
      <span className="inline-flex items-center gap-1.5">
        <StatusDot tone="waiting" />
        Exported or uploaded, to post
      </span>
      <span className="text-fg-tertiary">No dot: planned</span>
    </div>
  );
}

export function Calendar() {
  const releases = useCollection('releases', { limit: 1000 });
  const videos = useCollection('videos', { limit: 1000 });
  const openVideo = useOpenVideo();
  const [month, setMonth] = useState<Month>(() => monthOf(new Date()));
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);

  const videoById = useMemo(() => new Map((videos.data ?? []).map((row) => [row.id, row])), [videos.data]);
  const titleOf = (row: RecordRow) => {
    const video = field(row, 'video');
    return field(row, 'title') || field(videoById.get(video), 'title') || video || 'Untitled video';
  };

  const byDay = useMemo(() => {
    const map = new Map<string, RecordRow[]>();
    for (const row of releases.data ?? []) {
      const day = validDay(row.fields.date);
      if (!day) continue;
      const list = map.get(day);
      if (list) list.push(row);
      else map.set(day, [row]);
    }
    for (const [day, list] of map) map.set(day, sortReleases(list, titleOf));
    return map;
    // titleOf reads videoById, which changes with the videos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releases.data, videoById]);

  const prefix = `${month.year}-${String(month.month + 1).padStart(2, '0')}-`;
  const inMonth = (releases.data ?? []).filter((row) => validDay(row.fields.date)?.startsWith(prefix));
  const publishedInMonth = inMonth.filter((row) => row.fields.status === 'published').length;
  const undated = (releases.data ?? []).filter((row) => !validDay(row.fields.date));
  const unscheduled = (videos.data ?? []).filter((row) => !validDay(row.fields.publishDate) && row.fields.status !== 'published');
  const thisMonth = sameMonth(month, monthOf(new Date()));
  const monthWord = MONTHS[month.month] ?? 'this month';

  const release = shown?.kind === 'release' ? (releases.data ?? []).find((row) => row.id === shown.id) ?? null : null;
  const dayRows = shown?.kind === 'day' ? (byDay.get(shown.day) ?? []) : [];
  const releaseVideo = release ? videoById.get(field(release, 'video')) : undefined;
  const openRelease = (row: RecordRow) => {
    setShown({ kind: 'release', id: row.id });
    setOpen(true);
  };

  return (
    <Page
      title="Calendar"
      description="When each video goes out, and where. Each entry is one video on one platform; open one to see it or mark it published."
      actions={
        <WorkflowButton workflow="plan-calendar" variant="primary">
          Plan the week
        </WorkflowButton>
      }
    >
      <Section>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Button variant="secondary" size="sm" aria-label="Previous month" title="Previous month" onClick={() => setMonth((m) => shiftMonth(m, -1))}>
                <ChevronLeftIcon width={16} height={16} />
              </Button>
              <Button variant="secondary" size="sm" aria-label="Next month" title="Next month" onClick={() => setMonth((m) => shiftMonth(m, 1))}>
                <ChevronRightIcon width={16} height={16} />
              </Button>
              <h2 className="truncate text-title-sm tabular-nums" aria-live="polite">
                {monthName(month)}
              </h2>
              <Button variant="ghost" size="sm" disabled={thisMonth} onClick={() => setMonth(monthOf(new Date()))}>
                Today
              </Button>
            </div>
            {!releases.loading && !releases.error && inMonth.length > 0 && (
              <span className="text-caption text-fg-secondary tabular-nums">
                {plural(inMonth.length, 'release', 'releases')} in {monthWord}
                {publishedInMonth > 0 ? ` · ${publishedInMonth} published` : ''}
              </span>
            )}
          </div>
          {releases.error ? (
            <Notice tone="failed">{releases.error}</Notice>
          ) : releases.loading && !releases.data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <>
              {inMonth.length === 0 && (
                <p className="text-fg-secondary">
                  Nothing scheduled in {monthWord}. Plan the week turns your best ideas into dated videos.
                </p>
              )}
              <MonthGrid month={month} byDay={byDay} titleOf={titleOf} onOpen={openRelease} onDay={(day) => { setShown({ kind: 'day', day }); setOpen(true); }} />
              <Legend />
              {undated.length > 0 && (
                <p className="text-caption text-fg-tertiary">
                  {plural(undated.length, 'release has', 'releases have')} no date, so {undated.length === 1 ? 'it isn’t' : 'they aren’t'} on the calendar.
                </p>
              )}
            </>
          )}
        </div>
      </Section>

      <Section title="Not scheduled yet" description="Videos with no publish date. Schedule one yourself, let Plan the week date them, or open one to work on it." count={unscheduled.length > 0 ? unscheduled.length : undefined}>
        {videos.error ? (
          <Notice tone="failed">{videos.error}</Notice>
        ) : videos.data && unscheduled.length === 0 ? (
          <p className="text-fg-secondary">
            {videos.data.length === 0
              ? 'No videos yet. Plan the week turns your best ideas into dated videos, and Make video on Videos starts one.'
              : 'Every video has a date. A new video waits here until Plan the week gives it one.'}
          </p>
        ) : (
          <Table<RecordRow>
            rows={videos.data ? unscheduled : undefined}
            loading={videos.loading}
            rowKey={(row) => row.id}
            caption="Videos with no publish date"
            limit={10}
            columns={[
              {
                key: 'title',
                title: 'Video',
                value: (row) => field(row, 'title') || row.id,
                render: (row) => (
                  <span className="line-clamp-2" title={field(row, 'title') || row.id}>
                    {field(row, 'title') || row.id}
                  </span>
                ),
              },
              { key: 'format', title: 'Format', width: '120px', value: (row) => field(row, 'format'), render: (row) => [sentence(field(row, 'format')), field(row, 'aspect')].filter(Boolean).join(' · ') || '–' },
              { key: 'platforms', title: 'Platforms', value: (row) => platformNames(row.fields.platforms), render: (row) => <span className="truncate" title={platformNames(row.fields.platforms)}>{platformNames(row.fields.platforms)}</span> },
              { key: 'status', title: 'Status', width: '150px', value: (row) => field(row, 'status'), render: (row) => <VideoStatus value={row.fields.status} /> },
              {
                key: 'open',
                title: '',
                sortable: false,
                sticky: true,
                render: (row) => (
                  <span className="inline-flex items-center gap-1">
                    <ScheduleButton video={row} variant="secondary" />
                    <Button size="sm" variant="ghost" onClick={() => openVideo(row.id)}>
                      Open
                    </Button>
                  </span>
                ),
              },
            ]}
            empty="Every video has a date. A new video waits here until Plan the week gives it one."
          />
        )}
      </Section>

      <Sheet
        open={open && (release !== null || shown?.kind === 'day')}
        onOpenChange={setOpen}
        size="md"
        title={release ? titleOf(release) : shown?.kind === 'day' ? dayLabel(shown.day) : ''}
        description={
          release
            ? `${platformName(release)} · ${releaseWhen(release)}`
            : shown?.kind === 'day'
              ? plural(dayRows.length, 'release', 'releases')
              : undefined
        }
        actions={
          release && field(release, 'video') ? (
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  setOpen(false);
                  openVideo(field(release, 'video'));
                }}
              >
                Open video
              </Button>
              {releaseVideo && field(release, 'status') !== 'published' && (
                <ScheduleButton video={releaseVideo} variant="ghost" size="md">
                  Change day
                </ScheduleButton>
              )}
            </div>
          ) : undefined
        }
      >
        {release ? (
          <ReleaseDetails row={release} videoTitle={titleOf(release)} />
        ) : shown?.kind === 'day' ? (
          <DayList rows={dayRows} titleOf={titleOf} onOpen={openRelease} />
        ) : null}
      </Sheet>
    </Page>
  );
}
