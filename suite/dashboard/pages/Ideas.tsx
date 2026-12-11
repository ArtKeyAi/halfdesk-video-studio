// The idea bank and the series: what the channel could make next, scored, each one a click from becoming a video.
// Ideas and series can also be added and changed by hand. The tables keep four columns of their own, so the row's
// verb never covers them at 1024 or 1280 px.
import { Button, Page, PenIcon, RecordTable, Segmented, WorkflowButton, type RecordRow } from '@halfdesk/dashboard';
import { useState, type MouseEvent } from 'react';
import { IdeaDialog, seriesName, SeriesDialog, useSeriesNames } from '../components/IdeaForms';
import { IdeaScore, StatusLabel } from '../components/Status';
import { field, platformNames, sentence } from '../components/format';
import { Tip } from '../components/Web';

function IdeaStatus({ value }: { value: string }) {
  if (value === 'in production') return <StatusLabel value={value} tone="running" pulse label="In production" />;
  if (value === 'done') return <StatusLabel value={value} tone="running" label="Made" />;
  return <StatusLabel value={value} label={sentence(value || 'new')} />;
}

/** A small Edit button for a row, that doesn't also open the row's sheet. */
function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      title={label}
      onClick={(e: MouseEvent) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <PenIcon width={14} height={14} />
    </Button>
  );
}

function TwoLines({ first, second, strong }: { first: string; second: string; strong?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className={`line-clamp-2 ${strong ? 'font-medium' : ''}`} title={first}>
        {first || '–'}
      </span>
      {second && (
        <span className="line-clamp-2 text-caption text-fg-tertiary" title={second}>
          {second}
        </span>
      )}
    </span>
  );
}

const formatLabel = (row: RecordRow) => (field(row, 'format') === 'long' ? 'Long, 16:9' : 'Short, 9:16');

function IdeasTable({ onEdit }: { onEdit: (row: RecordRow) => void }) {
  const names = useSeriesNames();
  return (
    <RecordTable
      collection="ideas"
      fields={['title', 'series', 'score', 'status']}
      render={{
        title: (row) => <TwoLines first={field(row, 'title')} second={field(row, 'hook')} strong />,
        series: (row) => <TwoLines first={seriesName(names, field(row, 'series')) || 'No series'} second={formatLabel(row)} />,
        score: (row) => <IdeaScore value={row.fields.score} />,
        status: (row) => <IdeaStatus value={field(row, 'status')} />,
      }}
      search={{ fields: ['title', 'hook', 'angle', 'pillar', 'series'], placeholder: 'Search ideas, hooks or pillars' }}
      filters={[{ field: 'status' }, { field: 'format' }]}
      details="sheet"
      rowActions={(row) => (
        <>
          {['new', 'planned'].includes(field(row, 'status') || 'new') ? (
            <WorkflowButton
              workflow="make-video"
              collection="ideas"
              record={row}
              inputs={{ idea: row.id, slug: row.id, seconds: field(row, 'format') === 'long' ? 300 : 30, platforms: field(row, 'format') === 'long' ? 'youtube' : 'shorts, tiktok, reels' }}
              size="sm"
            >
              Make video
            </WorkflowButton>
          ) : field(row, 'status') === 'dropped' ? null : (
            <WorkflowButton workflow="write-hooks" collection="ideas" record={row} inputs={{ slug: row.id }} size="sm">
              Write hooks
            </WorkflowButton>
          )}
          <EditButton label="Edit idea" onClick={() => onEdit(row)} />
        </>
      )}
      empty="No ideas yet. Find ideas suggests ten for your channel, each with a hook and a score, or New idea adds your own."
    />
  );
}

function SeriesTable({ onEdit }: { onEdit: (row: RecordRow) => void }) {
  return (
    <RecordTable
      collection="series"
      fields={['title', 'cadence', 'episodes', 'status']}
      render={{
        title: (row) => <TwoLines first={field(row, 'title')} second={field(row, 'description')} strong />,
        cadence: (row) => (
          <TwoLines
            first={sentence(field(row, 'cadence'))}
            second={[field(row, 'format') === 'long' ? 'Long, 16:9' : field(row, 'format') === 'mixed' ? 'Short and long' : 'Short, 9:16', platformNames(row.fields.platforms)].filter((p) => p && p !== '–').join(' · ')}
          />
        ),
        status: (row) => (field(row, 'status') === 'active' ? <StatusLabel value="active" tone="running" label="Active" /> : <StatusLabel value={field(row, 'status')} />),
      }}
      details="sheet"
      rowActions={(row) => (
        <>
          {field(row, 'status') === 'ended' ? null : (
            <WorkflowButton workflow="plan-series" collection="series" record={row} inputs={{ slug: row.id }} size="sm">
              Plan episodes
            </WorkflowButton>
          )}
          <EditButton label="Edit series" onClick={() => onEdit(row)} />
        </>
      )}
      empty="No series yet. A series is a recurring show with its own cadence: New series adds one, and Plan episodes fills it with ideas."
    />
  );
}

export function Ideas() {
  const [view, setView] = useState<'ideas' | 'series'>('ideas');
  // Which form shows, and the row it changes (null adds one). It stays while the dialog closes, so nothing flickers.
  const [form, setForm] = useState<{ kind: 'idea' | 'series'; row: RecordRow | null } | null>(null);
  const [open, setOpen] = useState(false);
  const setEditing = (next: { kind: 'idea' | 'series'; row: RecordRow | null }) => {
    setForm(next);
    setOpen(true);
  };
  return (
    <Page
      title="Ideas"
      description="What the channel could make next, scored for how strong it is. Make video turns an idea into a script, a voice, a storyboard and a draft."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setEditing({ kind: view === 'ideas' ? 'idea' : 'series', row: null })}>{view === 'ideas' ? 'New idea' : 'New series'}</Button>
          <WorkflowButton workflow="find-ideas" variant="primary">
            Find ideas
          </WorkflowButton>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Segmented
          aria-label="Ideas or series"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'ideas', label: 'Ideas' },
            { value: 'series', label: 'Series' },
          ]}
        />
        {view === 'ideas' && (
          <Tip
            action={
              <WorkflowButton workflow="find-ideas" inputs={{ studio: true }} size="sm" variant="ghost">
                Find ideas with my YouTube Studio
              </WorkflowButton>
            }
          >
            Tip: Find ideas can read your channel's own numbers in YouTube Studio too (read only; uses your browser).
          </Tip>
        )}
      </div>
      {view === 'ideas' ? <IdeasTable onEdit={(row) => setEditing({ kind: 'idea', row })} /> : <SeriesTable onEdit={(row) => setEditing({ kind: 'series', row })} />}
      <IdeaDialog open={open && form?.kind === 'idea'} onOpenChange={setOpen} row={form?.kind === 'idea' ? form.row : null} />
      <SeriesDialog open={open && form?.kind === 'series'} onOpenChange={setOpen} row={form?.kind === 'series' ? form.row : null} />
    </Page>
  );
}
