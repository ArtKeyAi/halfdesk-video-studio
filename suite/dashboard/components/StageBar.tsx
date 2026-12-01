// How far a video has come: script, voice, visuals, edit, render, ready, published, as a row of steps.
import { CheckIcon } from '@dashagent/dashboard';
import { STAGES, stageIndex } from './format';

/** A compact bar of seven segments: done ones filled, the current one outlined. */
export function StageBar({ status }: { status: unknown }) {
  const reached = stageIndex(status);
  return (
    <div className="flex items-center gap-1" title={STAGES[Math.max(0, reached - 1)]?.label ?? 'Planned'} aria-label={`Stage ${reached} of ${STAGES.length}`}>
      {STAGES.map((stage, i) => (
        <span
          key={stage.id}
          className="rounded-xs"
          style={{
            width: 14,
            height: 4,
            background: i < reached ? 'var(--fg-secondary)' : 'var(--bg-emphasis)',
          }}
        />
      ))}
    </div>
  );
}

/** The workspace's stage strip: each stage with a check once passed, the current one emphasised. */
export function Stages({ status }: { status: unknown }) {
  const reached = stageIndex(status);
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Stages">
      {STAGES.map((stage, i) => {
        const done = i < reached;
        const current = i === reached - 1 || (reached === 0 && i === 0);
        return (
          <li key={stage.id} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-label ${current ? 'bg-bg-emphasis text-fg' : done ? 'text-fg-secondary' : 'text-fg-tertiary'}`}
              style={current ? undefined : { border: '1px solid var(--border)' }}
            >
              {done && <CheckIcon width={12} height={12} />}
              {stage.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
