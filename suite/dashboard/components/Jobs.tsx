// Live work: renders, voiceovers and searches in progress, read from the progress files the actions keep under
// renders/jobs/ (the app pushes each change, so the bars move without polling).
import { Button, formatAgo, formatBytes, formatDuration, Meter, Skeleton, StatusDot, useActiveRuns, useFiles, useJsonFile, useNow, type DashboardFile } from '@halfdesk/dashboard';
import { useEffect } from 'react';
import { useOpenVideo } from './studio';
import { clock } from './format';

export interface Job {
  id: string;
  kind: 'render' | 'voiceover' | 'voices' | 'footage' | 'transcribe' | 'sample' | 'setup' | 'check';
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

/**
 * Files under a glob that stay current while actions run. The app may not push a file that appears after the page
 * mounted (a progress file, a new render), so the list is refreshed when a run starts or ends, and every 1.5 s while
 * one runs.
 */
export function useFreshFiles(glob: string) {
  const files = useFiles(glob);
  const runs = useActiveRuns().data ?? [];
  const signature = runs.map((run) => `${run.id}:${run.status}`).join(',');
  const active = runs.some((run) => run.status === 'running');
  const { refresh } = files;
  useEffect(() => {
    void refresh();
  }, [signature, refresh]);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => void refresh(), 1500);
    return () => clearInterval(timer);
  }, [active, refresh]);
  return files;
}

/** The job files, newest first. */
export function useJobFiles(limit = 12): { files: DashboardFile[]; loading: boolean; error: string | null } {
  const files = useFreshFiles('renders/jobs/*.json');
  const sorted = [...(files.data ?? [])].sort((a, b) => b.modifiedAt - a.modifiedAt).slice(0, limit);
  return { files: sorted, loading: files.loading, error: files.error };
}

const KIND: Record<string, string> = { render: 'Render', voiceover: 'Voiceover', voices: 'Voices', footage: 'Footage', transcribe: 'Transcript', sample: 'Sample short', setup: 'Setup', check: 'Animation check' };

/** Whether a running job has gone quiet: its run was stopped or the app closed. */
export const isStale = (job: Job, now: number) => (job.status === 'running' || job.status === 'queued') && now - job.heartbeat > 30_000;

export function JobRow({ path, onOpen }: { path: string; onOpen?: (job: Job) => void }) {
  const file = useJsonFile<Job>(path);
  const job = file.data;
  // Progress files change many times a run; read again while the job works, in case a change isn't pushed.
  const working = job?.status === 'running' || job?.status === 'queued';
  const { refresh } = file;
  useEffect(() => {
    if (!working) return undefined;
    const timer = setInterval(() => void refresh(), 1000);
    return () => clearInterval(timer);
  }, [working, refresh]);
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
