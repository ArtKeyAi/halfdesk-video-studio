// The studio's own small forms: a dialog whose fields scroll under a footer that stays in view, Enter to save, and a
// fresh form each time it opens (the dialog's content unmounts on close). Also the platform picker and Copy.
import { Button, CheckIcon, CopyIcon, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, LoadingButton, Notice } from '@halfdesk/dashboard';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PLATFORMS } from './format';

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** A dialog for one form. Put a component that holds the form's state inside, so closing it starts the form over. */
export function DialogShell({ open, onOpenChange, wide, children }: { open: boolean; onOpenChange: (open: boolean) => void; wide?: boolean; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={wide ? { maxWidth: 560 } : undefined}>{children}</DialogContent>
    </Dialog>
  );
}

/** The form inside a DialogShell: title, fields that scroll, and Cancel and the submit button always in view. */
export function FormShell({
  title,
  description,
  submitLabel,
  saving,
  error,
  onSubmit,
  children,
}: {
  title: string;
  description: string;
  submitLabel: string;
  saving: boolean;
  error: string | null;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <form
      className="flex flex-col"
      style={{ minHeight: 0 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving) onSubmit();
      }}
    >
      <div className="flex flex-col gap-1 px-6 pt-6 pb-4">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </div>
      <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-4" style={{ minHeight: 0 }}>
        {children}
        {error && <Notice tone="failed">{error}</Notice>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-6 py-4">
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <LoadingButton type="submit" variant="primary" loading={saving}>
          {submitLabel}
        </LoadingButton>
      </div>
    </form>
  );
}

/** Toggles for the platforms a video or a series goes to. */
export function PlatformPicker({ id, value, onChange }: { id: string; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2" id={id} role="group">
      {Object.entries(PLATFORMS).map(([platform, label]) => {
        const on = value.includes(platform);
        return (
          <Button
            key={platform}
            type="button"
            size="sm"
            variant={on ? 'secondary' : 'ghost'}
            aria-pressed={on}
            className={on ? 'bg-bg-emphasis' : ''}
            onClick={() => onChange(on ? value.filter((p) => p !== platform) : [...value, platform])}
          >
            {on && <CheckIcon width={12} height={12} />}
            {label}
          </Button>
        );
      })}
    </div>
  );
}

/** Copies text. The frame may refuse the clipboard API, so it falls back to a hidden field and the copy command. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The frame's sandbox may refuse it; the fallback below works from a click.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/** One click to copy a title, a description or the hashtags, with "Copied" for a moment after. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const copy = async () => {
    const ok = await copyText(text);
    setState(ok ? 'copied' : 'failed');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1600);
  };
  return (
    <Button size="sm" variant="ghost" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => void copy()}>
      {state === 'copied' ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
      {state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : 'Copy'}
    </Button>
  );
}
