// A status in sentence case, with a dot only where the value is a state: done (green), needs you (amber), failed
// (red), working (green, pulsing). Every other value stays grey text.
import { StatusDot, type StatusTone } from '@halfdesk/dashboard';
import { ideaScore, sentence } from './format';

const VIDEO: Record<string, { tone?: StatusTone; pulse?: boolean; label?: string }> = {
  approval: { tone: 'waiting', label: 'Pick a hook' },
  published: { tone: 'running', label: 'Published' },
  ready: { tone: 'waiting', label: 'Ready to post' },
  rendering: { tone: 'running', pulse: true, label: 'Rendering' },
};

const RELEASE: Record<string, { tone?: StatusTone; label?: string }> = {
  published: { tone: 'running', label: 'Published' },
  exported: { tone: 'waiting', label: 'Exported, to post' },
  uploaded: { tone: 'waiting', label: 'Uploaded' },
};

export function StatusLabel({ value, tone, pulse, label }: { value: string; tone?: StatusTone; pulse?: boolean; label?: string }) {
  const text = label ?? sentence(value || '–');
  return (
    <span className="inline-flex min-w-0 items-center gap-2" title={text}>
      {tone && <StatusDot tone={tone} pulse={pulse} />}
      <span className={`truncate ${tone ? 'text-fg' : 'text-fg-secondary'}`}>{text}</span>
    </span>
  );
}

export function VideoStatus({ value }: { value: unknown }) {
  const status = String(value ?? 'planned');
  return <StatusLabel value={status} {...(VIDEO[status] ?? {})} />;
}

export function ReleaseStatus({ value }: { value: unknown }) {
  const status = String(value ?? 'planned');
  return <StatusLabel value={status} {...(RELEASE[status] ?? {})} />;
}

/**
 * An idea's strength out of 100, as plain figures: a weak idea isn't a failure, so no dot. A row written on the
 * rubric's 1–10 scale (8.3) reads as 83.
 */
export function IdeaScore({ value }: { value: unknown }) {
  const score = ideaScore(value);
  if (score === null) return <span className="text-fg-tertiary">–</span>;
  return (
    <span className="tabular-nums" title={`${score} out of 100`}>
      {score}
    </span>
  );
}

/** A check's score out of 100 (reads human, a thumbnail on a phone), with the failed dot under 60 and the waiting dot under 80. */
export function Score({ value }: { value: unknown }) {
  if (typeof value !== 'number') return <span className="text-fg-tertiary">–</span>;
  const tone: StatusTone | undefined = value < 60 ? 'failed' : value < 80 ? 'waiting' : undefined;
  return (
    <span className="inline-flex items-center gap-2 tabular-nums" title={`${value} out of 100`}>
      {tone && <StatusDot tone={tone} />}
      {Math.round(value)}
    </span>
  );
}
