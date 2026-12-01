// The render queue and every finished render: what's rendering now with its stage and progress, what waits its
// turn, and each finished version to play, compare, open or delete.
import {
  ActionButton,
  Button,
  EmptyState,
  formatBytes,
  formatDuration,
  Notice,
  openFile,
  Page,
  PlayIcon,
  revealFile,
  Section,
  Sheet,
  Skeleton,
  Table,
  useCollection,
  type RecordRow,
} from '@dashagent/dashboard';
import { useState } from 'react';
import { clock, field, num } from '../components/format';
import { JobRow, useJobFiles } from '../components/Jobs';
import { VideoPlayer } from '../components/Media';
import { StatusLabel } from '../components/Status';
import { useOpenVideo } from '../components/studio';

function Queue() {
  const jobs = useJobFiles(8);
  if (jobs.loading) return <Skeleton className="h-24 w-full" />;
  if (jobs.error) return <Notice tone="failed">{jobs.error}</Notice>;
  if (jobs.files.length === 0) {
    return <p className="text-fg-secondary">Nothing has rendered yet. Render a video from its workspace, and it shows here with its progress.</p>;
  }
  return (
    <div className="divide-y divide-border rounded-md border border-border px-4">
      {jobs.files.map((file) => (
        <JobRow key={file.path} path={file.path} />
      ))}
    </div>
  );
}

export function Renders() {
  const renders = useCollection('renders', { limit: 1000 });
  const videos = useCollection('videos', { limit: 1000 });
  const openVideo = useOpenVideo();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<RecordRow | null>(null);
  const titleOf = (slug: string) => videos.data?.find((v) => v.id === slug)?.fields.title ?? slug;
  const total = (renders.data ?? []).reduce((sum, r) => sum + (num(r, 'size') ?? 0), 0);
  return (
    <Page title="Renders" description="The render queue, live, and every version of every video. Renders take turns, one at a time, so the computer stays usable.">
      <Section title="Queue" description="What's rendering now, what waits its turn, and what just finished.">
        <Queue />
      </Section>
      <Section title="Finished renders" description={total > 0 ? `${formatBytes(total)} on disk. Delete old drafts to free space.` : undefined}>
        {renders.error ? (
          <Notice tone="failed">{renders.error}</Notice>
        ) : (
          <Table<RecordRow>
            rows={renders.data}
            loading={renders.loading}
            rowKey={(row) => row.id}
            selectedKey={open ? (shown?.id ?? null) : null}
            onRowClick={(row) => {
              setShown(row);
              setOpen(true);
            }}
            columns={[
              { key: 'video', title: 'Video', value: (row) => String(titleOf(field(row, 'video'))), render: (row) => <span className="line-clamp-2" title={String(titleOf(field(row, 'video')))}>{String(titleOf(field(row, 'video')))}</span> },
              { key: 'version', title: 'Version', width: '96px', numeric: true, value: (row) => num(row, 'version') ?? 0, render: (row) => `v${num(row, 'version') ?? '–'}` },
              { key: 'shape', title: 'Shape', width: '110px', value: (row) => `${field(row, 'aspect')} ${field(row, 'quality')}`, render: (row) => `${field(row, 'aspect')} · ${field(row, 'quality')}` },
              { key: 'length', title: 'Length', width: '96px', numeric: true, value: (row) => num(row, 'length') ?? 0, render: (row) => clock(num(row, 'length')) },
              { key: 'size', title: 'Size', width: '100px', numeric: true, value: (row) => num(row, 'size') ?? 0, render: (row) => (num(row, 'size') ? formatBytes(num(row, 'size') ?? 0) : '–') },
              { key: 'took', title: 'Took', width: '96px', numeric: true, value: (row) => num(row, 'seconds') ?? 0, render: (row) => (num(row, 'seconds') ? formatDuration((num(row, 'seconds') ?? 0) * 1000) : '–') },
              {
                key: 'status',
                title: 'Status',
                width: '120px',
                value: (row) => field(row, 'status'),
                render: (row) => (field(row, 'status') === 'failed' ? <StatusLabel value="failed" tone="failed" label="Failed" /> : field(row, 'status') === 'stopped' ? <StatusLabel value="stopped" label="Stopped" /> : <StatusLabel value="done" label="Done" />),
              },
            ]}
            empty={
              <EmptyState icon={PlayIcon} title="No renders yet">
                Open a video and choose Render. A draft takes seconds; a final render is full size, for posting.
              </EmptyState>
            }
          />
        )}
      </Section>
      <Sheet
        open={open && shown !== null}
        onOpenChange={setOpen}
        title={shown ? `${String(titleOf(field(shown, 'video')))} · v${num(shown, 'version') ?? ''}` : ''}
        description={shown ? `${field(shown, 'aspect')} · ${field(shown, 'quality')} · ${clock(num(shown, 'length'))}${field(shown, 'encoder') ? ` · ${field(shown, 'encoder') === 'libx264' ? 'CPU' : 'GPU'} encoder` : ''}` : undefined}
        size="lg"
        actions={
          shown && (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => openVideo(field(shown, 'video'))}>Open video</Button>
              {field(shown, 'file') && <Button onClick={() => void revealFile({ path: field(shown, 'file') })}>Show in folder</Button>}
              <ActionButton name="delete-render" inputs={{ id: shown.id }}>
                Delete render
              </ActionButton>
            </div>
          )
        }
      >
        {shown && field(shown, 'status') !== 'failed' && field(shown, 'file') ? (
          <div className="flex flex-col gap-4">
            <VideoPlayer path={field(shown, 'file')} aspect={field(shown, 'aspect')} version={shown.updatedAt} />
            <div>
              <Button variant="ghost" onClick={() => void openFile({ path: field(shown, 'file') })}>
                Open in your player
              </Button>
            </div>
          </div>
        ) : (
          shown && <Notice tone="failed">This render failed. Its run in Activity says why; render again from the video.</Notice>
        )}
      </Sheet>
    </Page>
  );
}
