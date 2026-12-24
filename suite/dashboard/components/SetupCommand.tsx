// Setup's pieces: a copyable command or path (Copy, or the text selected for Ctrl+C when the frame can't reach the
// clipboard), and one checklist row with its state dot, what it is, what was found and how to fix it.
import { Button, ChevronDownIcon, ChevronUpIcon, CopyIcon, StatusDot, type StatusTone } from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Command({ text, label }: { text: string; label?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'selected'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = setTimeout(() => setState('idle'), 2400);
    return () => clearTimeout(timer);
  }, [state]);
  const select = () => {
    const node = ref.current;
    const selection = window.getSelection();
    if (!node || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      select();
      setState('selected');
    }
  };
  return (
    <div className="flex w-full min-w-0 items-center gap-2 rounded-sm border border-border bg-bg-subtle py-1 pl-3 pr-1" style={{ maxWidth: 640 }}>
      <code ref={ref} className="min-w-0 flex-1 select-text truncate font-mono text-mono" title={text} onClick={select}>
        {text}
      </code>
      <Button size="sm" variant="ghost" className="shrink-0" aria-label={label ? `Copy ${label}` : 'Copy'} onClick={() => void copy()}>
        <CopyIcon width={14} height={14} />
        {state === 'copied' ? 'Copied' : state === 'selected' ? 'Press Ctrl+C' : 'Copy'}
      </Button>
    </div>
  );
}

/** Steps in order: each a sentence, with an optional command under it. */
export function Steps({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3">{children}</div>;
}

export function Step({ children, command, label }: { children: ReactNode; command?: string; label?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="text-fg-secondary">{children}</p>
      {command && <Command text={command} label={label} />}
    </div>
  );
}

export interface Check {
  id: string;
  tone: StatusTone;
  title: string;
  /** A word or two at the right: Ready, Missing, Optional, Not set. */
  status: string;
  detail?: ReactNode;
  fix?: ReactNode;
}

export function CheckRow({ check }: { check: Check }) {
  // What's missing and needed, or recommended, shows its fix at once; an optional item keeps it behind "How to add it".
  const [open, setOpen] = useState(check.tone === 'waiting');
  const shown = check.tone === 'failed' || open;
  return (
    <div className="flex min-w-0 gap-3 px-4 py-3">
      <span className="flex shrink-0 items-center" style={{ height: 20 }}>
        <StatusDot tone={check.tone} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-baseline justify-between gap-3">
          <span className="min-w-0 truncate font-medium" title={check.title}>
            {check.title}
          </span>
          <span className={check.tone === 'failed' ? 'shrink-0 text-caption text-fg' : 'shrink-0 text-caption text-fg-secondary'}>{check.status}</span>
        </div>
        {check.detail && <div className="min-w-0 text-fg-secondary">{check.detail}</div>}
        {check.fix && check.tone !== 'failed' && (
          <div>
            <Button size="sm" variant="ghost" className="-ml-2" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? 'Hide the steps' : 'How to add it'}
              {open ? <ChevronUpIcon width={14} height={14} /> : <ChevronDownIcon width={14} height={14} />}
            </Button>
          </div>
        )}
        {check.fix && shown && <div className="mt-1 flex min-w-0 flex-col gap-3 pb-1">{check.fix}</div>}
      </div>
    </div>
  );
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <div className="divide-y divide-border rounded-md border border-border">
      {checks.map((check) => (
        <CheckRow key={check.id} check={check} />
      ))}
    </div>
  );
}
