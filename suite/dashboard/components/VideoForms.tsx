// The video's own forms: New video (Make video's form, in the studio's words), a day to post it, editing a script or
// a posting kit by hand, and the posting kit as parts to copy.
import {
  Button,
  Field,
  Input,
  LoadingButton,
  Markdown,
  Notice,
  openFile,
  Segmented,
  Sheet,
  Skeleton,
  startRun,
  Switch,
  Textarea,
  upsertRecord,
  useCollection,
  useFile,
  useParameters,
  writeFile,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { VoiceChoice } from './Direct';
import { dayLabel, field, isoDay, platformList, platformNames, slugify, uniqueSlug } from './format';
import { CopyButton, DialogShell, errorText, FormShell, PlatformPicker } from './Forms';
import { isDay, parsePostKit, scheduleChanges } from './plans';

type Size = 'sm' | 'md';
type Variant = 'primary' | 'secondary' | 'ghost';

const DEFAULTS = {
  short: { platforms: ['shorts', 'tiktok', 'reels'] },
  long: { platforms: ['youtube'], seconds: 300 },
} as const;

function NewVideoForm({ onDone }: { onDone: () => void }) {
  const videos = useCollection('videos', { limit: 1000 });
  const shortLength = Number(useParameters().data?.values?.shortLength) || 30;
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<'short' | 'long'>('short');
  const [seconds, setSeconds] = useState(String(shortLength));
  const [secondsTouched, setSecondsTouched] = useState(false);
  const [platforms, setPlatforms] = useState<string[]>([...DEFAULTS.short.platforms]);
  const [platformsTouched, setPlatformsTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [pages, setPages] = useState('');
  const [voice, setVoice] = useState('default');
  const [approve, setApprove] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const length = Number(seconds);
  const lengthBad = !Number.isFinite(length) || length < 5 || length > 3600;

  const changeFormat = (next: 'short' | 'long') => {
    setFormat(next);
    // Until you set them yourself, the length and platforms follow the format.
    if (!secondsTouched) setSeconds(String(next === 'long' ? DEFAULTS.long.seconds : shortLength));
    if (!platformsTouched) setPlatforms([...DEFAULTS[next].platforms]);
  };

  const submit = async () => {
    setTried(true);
    if (!title.trim() || lengthBad || !videos.data) return;
    setSaving(true);
    setError(null);
    try {
      // Its own slug, so a title like an older video's starts a new one instead of continuing that one.
      const slug = uniqueSlug(slugify(title), videos.data.map((r) => r.id));
      await startRun({ workflow: 'make-video', inputs: { title: title.trim(), format, seconds: Math.round(length), platforms: platforms.join(', '), notes: notes.trim(), pages: pages.trim(), voice, approve, slug } });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  };

  return (
    <FormShell
      title="New video"
      description={approve ? 'First the script and five hooks, for you to pick from. Then the voice, the pictures, the animation and a draft. Nothing is posted.' : 'Straight to a finished draft, with the strongest hook. Nothing is posted.'}
      submitLabel={approve ? 'Write the script' : 'Make video'}
      saving={saving || !videos.data}
      error={error}
      onSubmit={() => void submit()}
    >
      <Field id="nv-title" label="Title or topic" error={tried && !title.trim() ? 'Say what the video is about, such as "Why cold brew tastes bitter".' : null}>
        <Input id="nv-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="Why your cold brew tastes bitter" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="nv-format" label="Format">
          <Segmented
            aria-label="Format"
            value={format}
            onValueChange={changeFormat}
            options={[
              { value: 'short', label: 'Short, 9:16' },
              { value: 'long', label: 'Long, 16:9' },
            ]}
          />
        </Field>
        <Field id="nv-seconds" label="Length in seconds" error={tried && lengthBad ? 'Between 5 seconds and an hour.' : null}>
          <Input
            id="nv-seconds"
            inputMode="numeric"
            value={seconds}
            onChange={(e) => {
              setSeconds(e.target.value);
              setSecondsTouched(true);
            }}
          />
        </Field>
      </div>
      <Field id="nv-platforms" label="Where it goes">
        <PlatformPicker
          id="nv-platforms"
          value={platforms}
          onChange={(value) => {
            setPlatforms(value);
            setPlatformsTouched(true);
          }}
        />
      </Field>
      <Field id="nv-notes" label="Notes" aside="Optional" hint="What it's about, the facts and links to use. The script states only facts from here and your brand files.">
        <Textarea id="nv-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <Field id="nv-pages" label="Pages to show" aside="Optional" hint="Public addresses, one per line. Left empty, the pages the video is about are found and captured.">
        <Textarea id="nv-pages" rows={2} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="https://example.com/product" />
      </Field>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <label htmlFor="nv-approve" className="text-label">
            Show me the script first
          </label>
          <span className="text-caption text-fg-secondary">You pick the hook and the voice before anything is voiced or drawn.</span>
        </div>
        <Switch id="nv-approve" aria-label="Show me the script first" checked={approve} onCheckedChange={setApprove} />
      </div>
      {!approve && (
        <Field id="nv-voice" label="Voice" hint="Default is your ElevenLabs voice when it's connected, else this computer's.">
          <VoiceChoice id="nv-voice" value={voice} onChange={setVoice} />
        </Field>
      )}
    </FormShell>
  );
}

/** New video: a short form whose Make video button always shows, then the run in the panel. */
export function NewVideoButton({ variant = 'secondary', children = 'New video' }: { variant?: Variant; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <DialogShell open={open} onOpenChange={setOpen} wide>
        <NewVideoForm onDone={() => setOpen(false)} />
      </DialogShell>
    </>
  );
}

function ScheduleForm({ video, onDone }: { video: RecordRow; onDone: () => void }) {
  const releases = useCollection('releases', { where: { video: video.id }, limit: 100 });
  const current = field(video, 'publishDate');
  const [day, setDay] = useState(isDay(current) ? current : isoDay(new Date()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const platforms = platformList(video.fields.platforms);

  const submit = async () => {
    if (!isDay(day)) {
      setError('Pick a day.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const rows = (releases.data ?? []).map((r) => ({ id: r.id, video: field(r, 'video'), platform: field(r, 'platform'), status: field(r, 'status') }));
      const plan = scheduleChanges(video.id, day, platforms, field(video, 'format'), rows);
      await upsertRecord({ collection: 'videos', id: video.id, fields: plan.video });
      for (const release of plan.releases) await upsertRecord({ collection: 'releases', id: release.id, fields: release.fields });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  };

  return (
    <FormShell
      title={current ? 'Change the day' : 'Schedule'}
      description={`${field(video, 'title') || video.id} goes out on ${platforms.length ? platformNames(video.fields.platforms) : field(video, 'format') === 'long' ? 'YouTube' : 'Shorts'} that day. Nothing posts by itself: Export makes the files, and you post them.`}
      submitLabel="Save the day"
      saving={saving || (releases.loading && !releases.data)}
      error={error}
      onSubmit={() => void submit()}
    >
      <Field id="schedule-day" label="Goes out on" hint={isDay(day) ? dayLabel(day) : undefined}>
        <Input id="schedule-day" type="date" value={day} onChange={(e) => setDay(e.target.value)} autoFocus />
      </Field>
    </FormShell>
  );
}

/** Puts a video on a day by hand: its publish date and a release per platform, as Plan the week would. */
export function ScheduleButton({ video, size = 'sm', variant = 'ghost', children }: { video: RecordRow; size?: Size; variant?: Variant; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size={size}
        variant={variant}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        {children ?? (isDay(field(video, 'publishDate')) ? 'Change day' : 'Schedule')}
      </Button>
      <DialogShell open={open} onOpenChange={setOpen}>
        <ScheduleForm video={video} onDone={() => setOpen(false)} />
      </DialogShell>
    </>
  );
}

function FileEditor({ path, formId, note, check, onSaved, onSaving }: { path: string; formId: string; note?: string; check?: (text: string) => string | null; onSaved: () => void; onSaving: (saving: boolean) => void }) {
  const file = useFile(path);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The file as it was when the editor opened; later changes don't overwrite what you type.
  useEffect(() => {
    if (text === null && typeof file.data === 'string') setText(file.data);
  }, [file.data, text]);
  const save = async () => {
    if (saving || text === null) return;
    const problem = check?.(text) ?? null;
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    onSaving(true);
    setError(null);
    try {
      await writeFile({ path, text });
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
      onSaving(false);
    }
  };
  if (file.error && text === null) return <Notice tone="failed">{file.error}</Notice>;
  if (text === null) return <Skeleton className="h-64 w-full" />;
  if (file.truncated) {
    return (
      <Notice action={<Button onClick={() => void openFile({ path }).catch(() => undefined)}>Open the file</Button>}>
        This file is too long to edit here. Open it in your editor instead.
      </Notice>
    );
  }
  return (
    <form
      id={formId}
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {note && <p className="text-caption text-fg-secondary">{note}</p>}
      <Textarea
        aria-label="The file's text"
        rows={24}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl+Enter saves; Enter alone is a new line.
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void save();
          }
        }}
        autoFocus
      />
      {error && <Notice tone="failed">{error}</Notice>}
    </form>
  );
}

/** Edit a document by hand in a sheet: the raw text, frontmatter and all, saved as it is. */
export function EditFileButton({ path, title, note, check, label = 'Edit', size = 'sm' }: { path: string; title: string; note?: string; check?: (text: string) => string | null; label?: string; size?: Size }) {
  const [open, setOpen] = useState(false);
  // A new session each time it opens, so the editor starts from the file; it stays while the sheet slides out.
  const [session, setSession] = useState(0);
  const [saving, setSaving] = useState(false);
  const formId = `edit-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  return (
    <>
      <Button
        size={size}
        onClick={() => {
          setSession((s) => s + 1);
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={`${path}. Ctrl+Enter saves.`}
        size="lg"
        actions={
          <div className="flex gap-2">
            <LoadingButton type="submit" form={formId} variant="primary" loading={saving}>
              Save
            </LoadingButton>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        }
      >
        {session > 0 && <FileEditor key={session} path={path} formId={formId} note={note} check={check} onSaving={setSaving} onSaved={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}

export function jsonProblem(text: string): string | null {
  try {
    JSON.parse(text);
    return null;
  } catch (e) {
    return `That isn't valid JSON yet: ${errorText(e)}`;
  }
}

/** The posting kit as the parts people paste: each platform's title, description and hashtags with Copy. */
export function PostKit({ path }: { path: string }) {
  const file = useFile(path);
  if (file.error && file.data === undefined) return <Notice tone="failed">{file.error}</Notice>;
  if (file.data === undefined) return <Skeleton className="h-40 w-full" />;
  const kit = parsePostKit(file.data);
  if (kit.sections.length === 0) return <Markdown basePath={path}>{file.data}</Markdown>;
  return (
    <div className="flex flex-col gap-4">
      {kit.sections.map((section, i) => (
        <section key={`${section.heading}-${i}`} className="flex min-w-0 flex-col gap-3 rounded-md border border-border p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-title-sm">{section.heading}</h3>
            {section.fields.length === 0 && /credit/i.test(section.heading) && section.text && <CopyButton text={section.text} label={section.heading} />}
          </div>
          {section.fields.length > 0 ? (
            <dl className="flex flex-col divide-y divide-border">
              {section.fields.map((f, j) => (
                <div key={`${f.label}-${j}`} className="flex min-w-0 items-start gap-3 py-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <dt className="text-label text-fg-secondary">{f.label}</dt>
                    <dd className={`whitespace-pre-wrap ${f.copy ? 'text-fg' : 'text-fg-secondary'}`}>{f.value}</dd>
                  </div>
                  {f.copy && <CopyButton text={f.value} label={`${section.heading} ${f.label}`} />}
                </div>
              ))}
            </dl>
          ) : (
            <Markdown basePath={path}>{section.text || '–'}</Markdown>
          )}
        </section>
      ))}
    </div>
  );
}
