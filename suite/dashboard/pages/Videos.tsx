// The library: every video with its stage, length, version and date; a row opens its workspace in place.
import { EmptyState, LayersIcon, Notice, Page, SearchInput, Segmented, Table, Toolbar, useCollection, WorkflowButton, type RecordRow } from '@dashagent/dashboard';
import { useState } from 'react';
import { clock, field, num, platformNames, whenLabel } from '../components/format';
import { StageBar } from '../components/StageBar';
import { Score, VideoStatus } from '../components/Status';
import { useStudio } from '../components/studio';
import { Waiting } from '../components/Waiting';
import { Workspace } from '../components/Workspace';

type View = 'all' | 'production' | 'ready' | 'published';
const VIEW: Record<View, (status: string) => boolean> = {
  all: () => true,
  production: (s) => !['ready', 'published'].includes(s),
  ready: (s) => s === 'ready',
  published: (s) => s === 'published',
};

export function Videos() {
  const { video, setVideo } = useStudio();
  const videos = useCollection('videos', { limit: 1000 });
  const [view, setView] = useState<View>('all');
  const [query, setQuery] = useState('');
  if (video) return <Workspace slug={video} onBack={() => setVideo(null)} />;
  const q = query.trim().toLowerCase();
  const rows = (videos.data ?? []).filter((row) => VIEW[view](field(row, 'status') || 'planned') && (!q || `${field(row, 'title')} ${field(row, 'series')} ${row.id}`.toLowerCase().includes(q)));
  return (
    <Page
      title="Videos"
      description="Every video with its script, voice, storyboard, media, renders and thumbnails. Open one to work on it."
      actions={
        <WorkflowButton workflow="make-video" variant="primary">
          New video
        </WorkflowButton>
      }
    >
      <Waiting kinds={['publish']} title="Ready to upload" description="Each upload waits for your approval." />
      <Waiting kinds={['delete']} title="To delete" description="Deleting removes the files; it can't be undone." />
      <Toolbar
        end={
          <Segmented
            aria-label="Which videos"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'all', label: 'All' },
              { value: 'production', label: 'In production' },
              { value: 'ready', label: 'Ready' },
              { value: 'published', label: 'Published' },
            ]}
          />
        }
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Search videos or series" />
      </Toolbar>
      {videos.error ? (
        <Notice tone="failed">{videos.error}</Notice>
      ) : (
        <Table<RecordRow>
          rows={videos.loading && !videos.data ? undefined : rows}
          loading={videos.loading && !videos.data}
          rowKey={(row) => row.id}
          onRowClick={(row) => setVideo(row.id)}
          initialSort={{ key: 'date', direction: 'desc' }}
          columns={[
            {
              key: 'title',
              title: 'Video',
              value: (row) => field(row, 'title'),
              render: (row) => (
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 font-medium" title={field(row, 'title')}>
                    {field(row, 'title')}
                  </span>
                  <span className="truncate text-caption text-fg-tertiary" title={platformNames(row.fields.platforms)}>
                    {`${field(row, 'aspect') || (field(row, 'format') === 'long' ? '16:9' : '9:16')} · ${platformNames(row.fields.platforms)}`}
                  </span>
                </span>
              ),
            },
            { key: 'stage', title: 'Stage', width: '140px', sortable: false, render: (row) => <StageBar status={row.fields.status} /> },
            { key: 'status', title: 'Status', width: '140px', value: (row) => field(row, 'status'), render: (row) => <VideoStatus value={row.fields.status} /> },
            { key: 'length', title: 'Length', width: '90px', numeric: true, value: (row) => num(row, 'length') ?? 0, render: (row) => clock(num(row, 'length')) },
            { key: 'version', title: 'Version', width: '90px', numeric: true, value: (row) => num(row, 'version') ?? 0, render: (row) => (num(row, 'version') ? `v${num(row, 'version')}` : '–') },
            { key: 'human', title: 'Reads human', width: '120px', numeric: true, value: (row) => num(row, 'humanScore') ?? -1, render: (row) => <Score value={row.fields.humanScore} /> },
            { key: 'date', title: 'Goes out', width: '130px', value: (row) => field(row, 'publishDate'), render: (row) => <span className="tabular-nums">{whenLabel(row.fields.publishDate)}</span> },
          ]}
          empty={
            q || view !== 'all' ? (
              'No videos match.'
            ) : (
              <EmptyState icon={LayersIcon} title="No videos yet" action={<WorkflowButton workflow="make-video">New video</WorkflowButton>}>
                New video makes one from a title: script, voice, storyboard, footage, a draft render and thumbnails.
              </EmptyState>
            )
          }
        />
      )}
    </Page>
  );
}
