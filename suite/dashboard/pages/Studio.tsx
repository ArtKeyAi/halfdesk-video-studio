// The studio's home: what's left of the setup, what's in production and what it needs next, the render queue, this
// week's releases, and the verbs to start the next video. The app's setup chat sets the studio up, not this page.
import {
  ActionButton,
  Button,
  formatCount,
  Grid,
  Metric,
  Metrics,
  Notice,
  Page,
  Section,
  SetupChecklist,
  Skeleton,
  StatusDot,
  Table,
  useApprovals,
  useCollection,
  useJsonFile,
  usePages,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { clock, dayLabel, field, isoDay, num, PLATFORMS, platformNames, whenLabel } from '../components/format';
import { JobRow, useJobFiles } from '../components/Jobs';
import { StageBar } from '../components/StageBar';
import { VideoStatus } from '../components/Status';
import { useOpenVideo, VideoLink } from '../components/studio';
import { NewVideoButton } from '../components/VideoForms';
import { Waiting } from '../components/Waiting';

const count = (n: number | undefined) => (n === undefined ? '–' : formatCount(n));
const IN_PRODUCTION = ['scripting', 'approval', 'voicing', 'visuals', 'editing', 'rendering', 'ready'];

/** The one thing a video needs next, as the studio's verb. */
function NextStep({ row }: { row: RecordRow }) {
  const openVideo = useOpenVideo();
  const status = field(row, 'status');
  const slug = row.id;
  if (status === 'approval') {
    return (
      <Button
        size="sm"
        onClick={(e) => {
          e.stopPropagation();
          openVideo(slug);
        }}
      >
        Pick a hook
      </Button>
    );
  }
  if (status === 'planned' || status === 'scripting') {
    return (
      <WorkflowButton workflow="write-script" collection="videos" record={row} inputs={{ slug }} size="sm">
        Write script
      </WorkflowButton>
    );
  }
  if (status === 'voicing') {
    return (
      <ActionButton name="voiceover" collection="videos" record={row} inputs={{ slug, engine: 'auto' }} size="sm" variant="secondary">
        Make voiceover
      </ActionButton>
    );
  }
  if (status === 'visuals' || status === 'editing' || status === 'rendering') {
    return (
      <ActionButton name="render" collection="videos" record={row} inputs={{ slug, quality: 'draft', aspect: 'storyboard' }} size="sm" variant="secondary">
        Render draft
      </ActionButton>
    );
  }
  if (status === 'ready') {
    return (
      <ActionButton name="export" collection="videos" record={row} inputs={{ slug, platform: 'all' }} size="sm" variant="secondary">
        Export
      </ActionButton>
    );
  }
  return null;
}

function InProduction() {
  const videos = useCollection('videos', { limit: 1000 });
  const openVideo = useOpenVideo();
  const rows = (videos.data ?? [])
    .filter((row) => IN_PRODUCTION.includes(field(row, 'status')) || field(row, 'status') === 'planned')
    .sort((a, b) => (field(a, 'publishDate') || '9999').localeCompare(field(b, 'publishDate') || '9999'));
  if (videos.error) return <Notice tone="failed">{videos.error}</Notice>;
  return (
    <Table<RecordRow>
      rows={videos.loading ? undefined : rows}
      loading={videos.loading}
      rowKey={(row) => row.id}
      limit={6}
      onRowClick={(row) => openVideo(row.id)}
      columns={[
        {
          key: 'title',
          title: 'Video',
          value: (row) => field(row, 'title'),
          render: (row) => (
            <span className="flex min-w-0 flex-col">
              <VideoLink title={field(row, 'title') || row.id} onOpen={() => openVideo(row.id)} />
              <span className="truncate text-caption text-fg-tertiary">{`${field(row, 'format') === 'long' ? 'Long' : 'Short'} · ${platformNames(row.fields.platforms)}`}</span>
            </span>
          ),
        },
        { key: 'stage', title: 'Stage', width: '150px', sortable: false, render: (row) => <StageBar status={row.fields.status} /> },
        { key: 'status', title: 'Status', width: '150px', value: (row) => field(row, 'status'), render: (row) => <VideoStatus value={row.fields.status} /> },
        { key: 'date', title: 'Goes out', width: '130px', value: (row) => field(row, 'publishDate'), render: (row) => <span className="tabular-nums">{whenLabel(row.fields.publishDate)}</span> },
        { key: 'next', title: '', width: '150px', sortable: false, sticky: true, render: (row) => <NextStep row={row} /> },
      ]}
      empty="Nothing in production. New video starts one from a title; Ideas has the strongest ones to make next."
    />
  );
}

function RenderQueue() {
  const jobs = useJobFiles(4);
  const { go } = usePages();
  if (jobs.loading) return <Skeleton className="h-24 w-full" />;
  if (jobs.files.length === 0) return <p className="text-fg-secondary">No renders yet. Each video renders from its workspace, one at a time.</p>;
  return (
    <div className="flex flex-col">
      <div className="divide-y divide-border">
        {jobs.files.map((file) => (
          <JobRow key={file.path} path={file.path} />
        ))}
      </div>
      <div className="pt-2">
        <Button variant="ghost" size="sm" onClick={() => go('renders')}>
          All renders
        </Button>
      </div>
    </div>
  );
}

function ThisWeek() {
  const releases = useCollection('releases', { limit: 1000 });
  const videos = useCollection('videos', { limit: 1000 });
  const openVideo = useOpenVideo();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return isoDay(d);
  });
  const titleOf = (slug: string) => videos.data?.find((v) => v.id === slug)?.fields.title ?? slug;
  if (releases.loading) return <Skeleton className="h-32 w-full" />;
  // One line per video a day, with its platforms together.
  const byDay = days.map((day) => {
    const groups = new Map<string, RecordRow[]>();
    for (const r of (releases.data ?? []).filter((r) => field(r, 'date') === day)) groups.set(field(r, 'video'), [...(groups.get(field(r, 'video')) ?? []), r]);
    return { day, items: [...groups.entries()].map(([video, list]) => ({ id: `${day}-${video}`, video, platforms: list.map((r) => PLATFORMS[field(r, 'platform')] ?? field(r, 'platform')).join(', '), published: list.every((r) => field(r, 'status') === 'published') })) };
  });
  const any = byDay.some((d) => d.items.length > 0);
  return (
    <div className="flex flex-col gap-2">
      {!any && <p className="text-fg-secondary">Nothing goes out in the next seven days. Plan the week schedules your best ideas.</p>}
      {any &&
        byDay.map(({ day, items }) => (
          <div key={day} className="flex min-w-0 items-start gap-3 border-b border-border py-2">
            <span className="w-24 shrink-0 text-caption text-fg-tertiary tabular-nums">{dayLabel(day)}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {items.length === 0 ? (
                <span className="text-caption text-fg-disabled">–</span>
              ) : (
                items.map((item) => (
                  <button key={item.id} type="button" onClick={() => openVideo(item.video)} className="flex min-w-0 flex-col text-left cursor-pointer">
                    <span className="flex min-w-0 items-center gap-2">
                      {item.published && <StatusDot tone="running" />}
                      <span className="truncate" title={String(titleOf(item.video))}>
                        {String(titleOf(item.video))}
                      </span>
                    </span>
                    <span className="truncate text-caption text-fg-tertiary">{item.platforms}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        ))}
    </div>
  );
}

export function Studio() {
  const brand = useJsonFile<Record<string, unknown>>('brand/brand.json');
  // Written by Install Remotion. The app hides node_modules, so this file is how a page knows.
  const remotion = useJsonFile<{ version?: string }>('remotion/installed.json');
  const videos = useCollection('videos', { limit: 1000 });
  const waiting = useApprovals().data?.length ?? 0;
  const { go } = usePages();
  if (brand.loading && brand.data === undefined) {
    return (
      <Page title="Studio">
        <Skeleton className="h-40 w-full" />
      </Page>
    );
  }
  const rows = videos.data ?? [];
  const inProduction = rows.filter((r) => IN_PRODUCTION.includes(field(r, 'status')) && field(r, 'status') !== 'ready').length;
  const ready = rows.filter((r) => field(r, 'status') === 'ready').length;
  const since = isoDay(new Date(Date.now() - 30 * 86_400_000));
  const published = rows.filter((r) => field(r, 'status') === 'published' && field(r, 'publishDate') >= since);
  const minutes = published.reduce((sum, r) => sum + (num(r, 'length') ?? 0), 0);
  const loading = videos.loading && videos.data === undefined;
  const name = typeof brand.data?.name === 'string' && brand.data.name.trim() ? brand.data.name : 'Studio';
  return (
    <Page
      title={name}
      description="What's in production, what goes out this week, and what to make next."
      actions={<NewVideoButton variant="primary" />}
    >
      <SetupChecklist />
      {!brand.data && (
        <Notice action={<Button onClick={() => go('brand')}>Open Brand kit</Button>}>
          Videos use the studio's default look. Give them your name, colours, logo and captions in Brand kit.
        </Notice>
      )}
      {brand.data?.look !== 'classic' && !remotion.data && !remotion.loading && (
        <Notice action={<Button onClick={() => go('setup')}>Open Setup</Button>}>
          Videos are drawn by the simpler built-in engine. Install Remotion in Setup for the full editorial look and hand-made animation.
        </Notice>
      )}
      <Metrics>
        <Metric label="In production" value={loading ? '–' : count(inProduction)} hint="Scripted, voiced or editing" />
        <Metric label="Ready to post" value={loading ? '–' : count(ready)} hint={ready > 0 ? 'Rendered; export or upload' : 'Nothing waiting to post'} />
        <Metric label="Published, last 30 days" value={loading ? '–' : count(published.length)} hint={published.length > 0 ? `${clock(minutes)} of video` : 'Nothing published lately'} />
        <Metric
          label="Waiting for you"
          value={<span className="inline-flex items-center gap-2">{formatCount(waiting)}{waiting > 0 && <StatusDot tone="waiting" />}</span>}
          hint={waiting > 0 ? 'Approvals and questions' : 'Nothing to decide'}
        />
      </Metrics>
      <Section title="Start something">
        <div className="flex flex-wrap items-start gap-2">
          <WorkflowButton workflow="short-from-post">Short from a blog post</WorkflowButton>
          <WorkflowButton workflow="find-ideas">Find ideas</WorkflowButton>
          <WorkflowButton workflow="research-topic">Research a topic</WorkflowButton>
          <WorkflowButton workflow="plan-calendar">Plan the week</WorkflowButton>
          <Button onClick={() => go('ideas')}>Open ideas</Button>
        </div>
      </Section>
      <Waiting kinds={['money']} title="Costs to approve" description="Paid voices and images wait for your yes, with their price." />
      <Section title="In the works" description="Each video, planned or in production, and the one thing it needs next.">
        <InProduction />
      </Section>
      <Grid columns="main-aside" gap={8}>
        <Section title="Render queue">
          <RenderQueue />
        </Section>
        <Section title="Next seven days">
          <ThisWeek />
        </Section>
      </Grid>
    </Page>
  );
}
