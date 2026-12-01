// Live work: renders, voiceovers and searches in progress, read from the progress files the actions keep under
// renders/jobs/ (the app pushes each change, so the bars move without polling).
import { Button, formatAgo, formatBytes, formatDuration, Meter, Skeleton, StatusDot, useFiles, useJsonFile, useNow, type DashboardFile } from '@dashagent/dashboard';
import { useOpenVideo } from './studio';
import { clock } from './format';

export interface Job {
  id: string;
  kind: 'render' | 'voiceover' | 'footage' | 'transcribe' | 'sample';
  video: string | null;
  title: string;
  status: 'running' | 'queued' | 'done' | 'failed';
  stage: string;
  progress: number;
  startedAt: number;
  heartbeat: number;
  finishedAt?: number;
  file?: string;
  error?: string;
  size?: number;
  length?: number;
  encoder?: string;
}

/** The job files, newest first. */
export function useJobFiles(limit = 12): { files: DashboardFile[]; loading: boolean; error: string | null } {
  const files = useFiles('renders/jobs/*.json');
  const sorted = [...(files.data ?? [])].sort((a, b) => b.modifiedAt - a.modifiedAt).slice(0, limit);
  return { files: sorted, loading: files.loading, error: files.error };
}

const KIND: Record<string, string> = { render: 'Render', voiceover: 'Voiceover', footage: 'Footage', transcribe: 'Transcript', sample: 'Sample short' };

/** Whether a running job has gone quiet: its run was stopped or the app closed. */
export const isStale = (job: Job, now: number) => (job.status === 'running' || job.status === 'queued') && now - job.heartbeat > 30_000;

export function JobRow({ path, onOpen }: { path: string; onOpen?: (job: Job) => void }) {
  const file = useJsonFile<Job>(path);
  const job = file.data;
  const now = useNow(Boolean(job && (job.status === 'running' || job.status === 'queued')));
  const openVideo = useOpenVideo();
  if (!job) return <Skeleton className="h-12 w-full" />;
  const stale = isStale(job, now);
  const active = !stale && (job.status === 'running' || job.status === 'queued');
  const elapsed = (job.finishedAt ?? now) - job.startedAt;
  const tone = stale ? 'idle' : job.status === 'failed' ? 'failed' : job.status === 'queued' ? 'idle' : 'running';
  const state = stale ? 'Stopped' : job.status === 'queued' ? 'Waiting its turn' : job.status === 'failed' ? 'Failed' : job.status === 'done' ? 'Done' : job.stage;
  return (
    <div className="flex flex-col gap-2 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <StatusDot tone={tone} pulse={active && job.status === 'running'} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium" title={job.title}>
            {job.title}
          </span>
          <span className="truncate text-caption text-fg-tertiary" title={job.error ?? state}>
            {KIND[job.kind] ?? job.kind} · {job.status === 'failed' && job.error ? job.error : state}
            {job.status === 'done' && job.length ? ` · ${clock(job.length)}` : ''}
            {job.status === 'done' && job.size ? ` · ${formatBytes(job.size)}` : ''}
          </span>
        </div>
        <span className="shrink-0 text-caption text-fg-tertiary tabular-nums">{active ? formatDuration(elapsed) : formatAgo(job.finishedAt ?? job.heartbeat)}</span>
        {job.status === 'done' && job.file && onOpen && (
          <Button size="sm" variant="ghost" onClick={() => onOpen(job)}>
            Play
          </Button>
        )}
        {job.video && !onOpen && (
          <Button size="sm" variant="ghost" onClick={() => job.video && openVideo(job.video)}>
            Open
          </Button>
        )}
      </div>
      {active && <Meter value={job.status === 'queued' ? null : Math.round(job.progress * 100)} label={`${KIND[job.kind] ?? 'Job'} progress`} />}
    </div>
  );
}
