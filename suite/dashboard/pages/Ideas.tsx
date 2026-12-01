// The idea bank and the series: what the channel could make next, scored, each one a click from becoming a video.
import { Page, RecordTable, Segmented, WorkflowButton } from '@dashagent/dashboard';
import { useState } from 'react';
import { Score, StatusLabel } from '../components/Status';
import { field, sentence } from '../components/format';

function IdeaStatus({ value }: { value: string }) {
  if (value === 'in production') return <StatusLabel value={value} tone="running" pulse label="In production" />;
  if (value === 'done') return <StatusLabel value={value} tone="running" label="Made" />;
  return <StatusLabel value={value} label={sentence(value || 'new')} />;
}

function IdeasTable() {
  return (
    <RecordTable
      collection="ideas"
      fields={['title', 'hook', 'format', 'series', 'score', 'status']}
      render={{
        title: (row) => (
          <span className="line-clamp-2 font-medium" title={field(row, 'title')}>
            {field(row, 'title')}
          </span>
        ),
        hook: (row) => (
          <span className="line-clamp-2 text-fg-secondary" title={field(row, 'hook')}>
            {field(row, 'hook') || '–'}
          </span>
        ),
        format: (row) => (field(row, 'format') === 'long' ? 'Long, 16:9' : 'Short, 9:16'),
        score: (row) => <Score value={row.fields.score} />,
        status: (row) => <IdeaStatus value={field(row, 'status')} />,
      }}
      search={{ fields: ['title', 'hook', 'angle', 'pillar', 'series'], placeholder: 'Search ideas, hooks or pillars' }}
      filters={[{ field: 'status' }, { field: 'format' }]}
      details="sheet"
      rowActions={(row) =>
        ['new', 'planned'].includes(field(row, 'status') || 'new') ? (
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
        )
      }
      empty="No ideas yet. Find ideas suggests ten for your channel, each with a hook and a score."
    />
  );
}

function SeriesTable() {
  return (
    <RecordTable
      collection="series"
      fields={['title', 'format', 'cadence', 'platforms', 'episodes', 'status']}
      render={{
        title: (row) => (
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium" title={field(row, 'title')}>
              {field(row, 'title')}
            </span>
            <span className="line-clamp-2 text-caption text-fg-tertiary" title={field(row, 'description')}>
              {field(row, 'description')}
            </span>
          </span>
        ),
        status: (row) => (field(row, 'status') === 'active' ? <StatusLabel value="active" tone="running" label="Active" /> : <StatusLabel value={field(row, 'status')} />),
        cadence: (row) => sentence(field(row, 'cadence')),
        format: (row) => sentence(field(row, 'format')),
      }}
      details="sheet"
      rowActions={(row) =>
        field(row, 'status') === 'ended' ? null : (
          <WorkflowButton workflow="plan-series" collection="series" record={row} inputs={{ slug: row.id }} size="sm">
            Plan episodes
          </WorkflowButton>
        )
      }
      empty="No series yet. A series is a recurring show with its own cadence: ask Find ideas for a topic you'd return to every week."
    />
  );
}

export function Ideas() {
  const [view, setView] = useState<'ideas' | 'series'>('ideas');
  return (
    <Page
      title="Ideas"
      description="What the channel could make next, scored for how strong it is. Make video turns an idea into a script, a voice, a storyboard and a draft."
      actions={
        <WorkflowButton workflow="find-ideas" variant="primary">
          Find ideas
        </WorkflowButton>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          aria-label="Ideas or series"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'ideas', label: 'Ideas' },
            { value: 'series', label: 'Series' },
          ]}
        />
      </div>
      {view === 'ideas' ? <IdeasTable /> : <SeriesTable />}
    </Page>
  );
}
