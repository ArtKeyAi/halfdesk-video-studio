// The first run: welcome, the channel, its look, the tools on this computer, and a first video in about a minute.
// It writes brand/profile.md and brand/brand.json, which every agent and action reads.
import {
  ActionButton,
  Button,
  CheckIcon,
  Field,
  fileUrl,
  Input,
  LoadingButton,
  Notice,
  revealFile,
  runAction,
  Segmented,
  Skeleton,
  StatusDot,
  Textarea,
  useFiles,
  WorkflowButton,
  writeFile,
  writeJsonFile,
} from '@dashagent/dashboard';
import { useEffect, useState, type ReactNode } from 'react';
import { PLATFORMS } from './format';
import { JobRow, useFreshFiles, useJobFiles } from './Jobs';
import { VideoPlayer } from './Media';

type Preset = { id: string; label: string; ink: string; paper: string; accent: string; accentInk: string };
const PRESETS: [Preset, ...Preset[]] = [
  { id: 'ember', label: 'Ember', ink: '#16120f', paper: '#f6efe4', accent: '#e8833a', accentInk: '#16120f' },
  { id: 'ocean', label: 'Ocean', ink: '#0d1418', paper: '#eef4f6', accent: '#2bb3c0', accentInk: '#0d1418' },
  { id: 'forest', label: 'Forest', ink: '#101611', paper: '#eef2ea', accent: '#5fae6e', accentInk: '#101611' },
  { id: 'sun', label: 'Sun', ink: '#121212', paper: '#fafafa', accent: '#ffcf33', accentInk: '#121212' },
  { id: 'paper', label: 'Paper', ink: '#f7f5f0', paper: '#151515', accent: '#e0443a', accentInk: '#ffffff' },
  { id: 'mono', label: 'Mono', ink: '#0f0f10', paper: '#f2f2f2', accent: '#ffffff', accentInk: '#0f0f10' },
];
const TONES = ['conversational', 'energetic', 'calm', 'authoritative', 'playful'] as const;
const CAPTIONS = [
  { value: 'pop', label: 'Pop' },
  { value: 'clean', label: 'Clean' },
  { value: 'karaoke', label: 'Karaoke' },
  { value: 'boxed', label: 'Boxed' },
] as const;
const STEPS = ['Welcome', 'Your channel', 'Your look', 'Tools', 'First video'];

interface Draft {
  name: string;
  topic: string;
  audience: string;
  platforms: string[];
  tone: (typeof TONES)[number];
  preset: string;
  captions: string;
}

function profileText(d: Draft): string {
  const platforms = d.platforms.map((p) => PLATFORMS[p]).join(', ') || 'not chosen yet';
  return `---\nname: ${d.name}\ntone: ${d.tone}\n---\n# ${d.name}\n\n${d.topic.trim() || '(What the channel makes: add a line.)'}\n\n## Who it's for\n${d.audience.trim() || '(Who watches: add a line.)'}\n\n## Platforms\n${platforms}\n\n## Tone\n${d.tone.charAt(0).toUpperCase()}${d.tone.slice(1)}.\n\n## Pillars\n(The three or four topics the channel keeps coming back to. Find ideas uses them.)\n`;
}

function Step({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-title">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">{footer}</div>
    </div>
  );
}

/** A 9:16 preview of the brand's look, in its own colours (the user's brand, so its hues belong inside it). */
function LookPreview({ preset, captions, name }: { preset: Preset; captions: string; name: string }) {
  const word = (text: string, lit: boolean) => (
    <span style={{ color: lit ? preset.accent : '#ffffff', ...(captions === 'boxed' && !lit ? {} : {}) }}>{text}</span>
  );
  return (
    <div
      className="flex flex-col justify-between overflow-hidden rounded-md p-4"
      style={{ width: 168, aspectRatio: '9 / 16', background: preset.ink, color: preset.paper, flexShrink: 0 }}
      aria-label="A preview of your look"
    >
      <span style={{ fontSize: 9, opacity: 0.75 }}>{name || 'Your channel'}</span>
      <div className="flex flex-col gap-1">
        <span style={{ width: 22, height: 3, background: preset.accent }} />
        <span style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.05 }}>Your hook, big and clear</span>
      </div>
      <div className="text-center" style={{ fontSize: 11, fontWeight: 800, textTransform: captions === 'pop' ? 'uppercase' : 'none' }}>
        {captions === 'boxed' ? (
          <span style={{ background: 'rgb(0 0 0 / 0.75)', padding: '2px 6px', borderRadius: 3 }}>
            {word('the word', false)} {word('said', true)}
          </span>
        ) : captions === 'karaoke' ? (
          <span>
            {word('words fill', true)} <span style={{ color: 'rgb(255 255 255 / 0.6)' }}>as they're said</span>
          </span>
        ) : captions === 'clean' ? (
          <span style={{ fontWeight: 600 }}>Clean captions, two lines at most</span>
        ) : (
          <span style={{ WebkitTextStroke: '0.6px #000' }}>
            {word('the', false)} {word('word', true)} {word('said', false)}
          </span>
        )}
      </div>
    </div>
  );
}

interface ToolsReport {
  tools?: { ffmpeg?: { found: boolean; version: string | null; encoder: string | null }; browser?: { found: boolean; name: string | null } };
  voices?: { engines?: Array<{ id: string; title: string; ready: boolean; detail: string }> };
  keys?: Record<string, boolean>;
}

function ToolsCheck() {
  const [report, setReport] = useState<ToolsReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const check = () => {
    setBusy(true);
    setError(null);
    runAction('check-tools')
      .then((result) => {
        if (result.kind === 'quick') {
          if (result.ok) setReport(result.output as ToolsReport);
          else setError(result.error ?? result.summary ?? 'The check failed.');
        }
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false));
  };
  useEffect(check, []);
  if (error) return <Notice tone="failed" action={<Button onClick={check}>Check again</Button>}>{error}</Notice>;
  if (!report) return <Skeleton className="h-40 w-full" />;
  const ffmpeg = report.tools?.ffmpeg;
  const browser = report.tools?.browser;
  const voice = report.voices?.engines?.find((e) => e.ready);
  const natural = report.voices?.engines?.some((e) => e.ready && e.id !== 'system');
  const stock = report.keys?.PEXELS_API_KEY || report.keys?.PIXABAY_API_KEY;
  const rows: Array<{ tone: 'running' | 'failed' | 'idle'; title: string; detail: ReactNode }> = [
    {
      tone: ffmpeg?.found ? 'running' : 'failed',
      title: 'ffmpeg, for editing and rendering',
      detail: ffmpeg?.found ? `Version ${ffmpeg.version ?? ''}, ${ffmpeg.encoder && ffmpeg.encoder !== 'libx264' ? 'with GPU encoding' : 'CPU encoding'}` : (
        <span>
          Needed. On Windows, run <span className="font-mono text-mono">winget install --id Gyan.FFmpeg -e</span> in a terminal, then restart Dashagent.
        </span>
      ),
    },
    { tone: browser?.found ? 'running' : 'failed', title: 'A browser, for motion graphics', detail: browser?.found ? `${browser.name}, already installed` : 'Needed: install Microsoft Edge or Google Chrome.' },
    {
      tone: voice ? 'running' : 'failed',
      title: 'A voice',
      detail: natural ? `${voice?.title}, natural and local` : voice ? `${voice.title} works now. For natural voices, add Kokoro later (Setup shows how).` : 'No voice engine found.',
    },
    { tone: stock ? 'running' : 'idle', title: 'Stock footage (optional)', detail: stock ? 'A stock key is set' : 'Add a free Pexels or Pixabay key in Connect for real footage. Without one, scenes use motion graphics.' },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="divide-y divide-border rounded-md border border-border">
        {rows.map((row) => (
          <div key={row.title} className="flex items-start gap-3 px-4 py-3">
            <span className="flex shrink-0 pt-2">
              <StatusDot tone={row.tone} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="font-medium">{row.title}</span>
              <span className="text-fg-secondary">{row.detail}</span>
            </div>
          </div>
        ))}
      </div>
      <div>
        <LoadingButton loading={busy} onClick={check} variant="ghost">
          Check again
        </LoadingButton>
      </div>
    </div>
  );
}

function FirstVideo() {
  const jobs = useJobFiles(4);
  const sample = jobs.files.find((f) => f.path.includes('-sample-'));
  const files = useFreshFiles('videos/sample-short/renders/*.mp4');
  const made = files.data?.[0];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-fg-secondary">Two ways to start. The sample takes about a minute, needs no agent and costs nothing; ideas use your agent.</p>
      <div className="flex flex-wrap items-start gap-2">
        <ActionButton name="sample-short" variant="primary">
          Make a sample short
        </ActionButton>
        <WorkflowButton workflow="find-ideas">Find 10 video ideas</WorkflowButton>
      </div>
      {sample && <JobRow path={sample.path} />}
      {made && (
        <div className="flex flex-col gap-2">
          <span className="text-label">Your first short</span>
          <VideoPlayer path={made.path} aspect="9:16" version={made.modifiedAt} maxHeight={420} />
        </div>
      )}
    </div>
  );
}

export function Onboarding({ existing }: { existing: Record<string, unknown> | null }) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    name: typeof existing?.name === 'string' ? existing.name : '',
    topic: '',
    audience: '',
    platforms: ['youtube', 'shorts', 'tiktok', 'reels'],
    tone: 'conversational',
    preset: 'ember',
    captions: typeof existing?.captions === 'string' ? existing.captions : 'pop',
  });
  const logo = useFiles('brand/logo.*').data?.[0];
  const preset = PRESETS.find((p) => p.id === draft.preset) ?? PRESETS[0];
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const save = async (onboarded: boolean) => {
    setSaving(true);
    setError(null);
    try {
      if (draft.name.trim()) await writeFile({ path: 'brand/profile.md', text: profileText({ ...draft, name: draft.name.trim() }) });
      await writeJsonFile({
        path: 'brand/brand.json',
        data: {
          ...(existing ?? {}),
          name: draft.name.trim() || 'My channel',
          colors: { ink: preset.ink, paper: preset.paper, accent: preset.accent, accentInk: preset.accentInk },
          logo: logo?.path ?? 'brand/logo.png',
          logoPosition: 'top-right',
          logoOnVideo: Boolean(logo),
          captions: draft.captions,
          intro: { enabled: false, seconds: 2.6 },
          outro: { enabled: true, title: 'Watch this next', cta: 'Subscribe for more', seconds: 3 },
          music: { volume: 0.14, mood: draft.tone === 'energetic' ? 'upbeat, light' : 'warm, unhurried' },
          voice: { engine: 'auto', voice: '', rate: 0 },
          platforms: draft.platforms,
          onboarded,
        },
      });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const back = step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button> : null;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <ol className="flex flex-wrap items-center gap-2" aria-label="Setup steps">
        {STEPS.map((label, i) => (
          <li key={label} className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-label ${i === step ? 'bg-bg-emphasis text-fg' : i < step ? 'text-fg-secondary' : 'text-fg-tertiary'}`}>
            {i < step && <CheckIcon width={12} height={12} />}
            {label}
          </li>
        ))}
      </ol>
      <div className="rounded-md border border-border p-6">
        {step === 0 && (
          <Step
            title="Your video studio, on this computer"
            footer={
              <>
                <Button variant="primary" onClick={() => setStep(1)}>
                  Set up your channel
                </Button>
                <Button variant="ghost" onClick={() => void save(true)}>
                  Skip for now
                </Button>
              </>
            }
          >
            <p className="text-display">From an idea to a finished video.</p>
            <ul className="flex flex-col gap-2 text-fg-secondary">
              <li>Ideas, hooks and a calendar for YouTube, Shorts, TikTok and Reels.</li>
              <li>Scripts that sound like you, a voice, captions, footage and motion graphics, edited and rendered here.</li>
              <li>Thumbnails checked for phones, and everything ready to post. Nothing is posted without you.</li>
            </ul>
          </Step>
        )}
        {step === 1 && (
          <Step
            title="Your channel"
            footer={
              <>
                {back}
                <Button variant="primary" disabled={!draft.name.trim()} onClick={() => setStep(2)}>
                  Continue
                </Button>
              </>
            }
          >
            <div className="flex max-w-[640px] flex-col gap-4">
              <Field id="ob-name" label="Channel or business name">
                <Input id="ob-name" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Slow Coffee Club" />
              </Field>
              <Field id="ob-topic" label="What you make" hint="One or two lines. The studio's ideas and scripts start from it.">
                <Textarea id="ob-topic" rows={2} value={draft.topic} onChange={(e) => set('topic', e.target.value)} placeholder="Home coffee, done patiently: one method or one variable at a time." />
              </Field>
              <Field id="ob-audience" label="Who it's for">
                <Input id="ob-audience" value={draft.audience} onChange={(e) => set('audience', e.target.value)} placeholder="People with a grinder and a kettle who want better coffee at home" />
              </Field>
              <Field id="ob-platforms" label="Where you post">
                <div className="flex flex-wrap gap-2" id="ob-platforms">
                  {Object.entries(PLATFORMS).map(([id, label]) => {
                    const on = draft.platforms.includes(id);
                    return (
                      <Button key={id} size="sm" variant={on ? 'secondary' : 'ghost'} aria-pressed={on} className={on ? 'bg-bg-emphasis' : ''} onClick={() => set('platforms', on ? draft.platforms.filter((p) => p !== id) : [...draft.platforms, id])}>
                        {on && <CheckIcon width={12} height={12} />}
                        {label}
                      </Button>
                    );
                  })}
                </div>
              </Field>
              <Field id="ob-tone" label="How it sounds">
                <Segmented aria-label="Tone" value={draft.tone} onValueChange={(v) => set('tone', v)} options={TONES.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))} />
              </Field>
            </div>
          </Step>
        )}
        {step === 2 && (
          <Step
            title="Your look"
            footer={
              <>
                {back}
                <LoadingButton
                  variant="primary"
                  loading={saving}
                  onClick={() => {
                    void save(false).then((ok) => ok && setStep(3));
                  }}
                >
                  Save and continue
                </LoadingButton>
              </>
            }
          >
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <Field id="ob-colours" label="Colours">
                  <div className="flex flex-wrap gap-2" id="ob-colours">
                    {PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => set('preset', p.id)}
                        aria-pressed={draft.preset === p.id}
                        className={`flex items-center gap-2 rounded-sm px-2 py-1 transition-colors duration-120 ${draft.preset === p.id ? 'bg-bg-emphasis' : ''}`}
                        style={{ border: '1px solid var(--border-strong)' }}
                      >
                        <span className="flex overflow-hidden rounded-xs" style={{ border: '1px solid var(--border)' }}>
                          <span style={{ width: 12, height: 16, background: p.ink }} />
                          <span style={{ width: 12, height: 16, background: p.accent }} />
                        </span>
                        <span className="text-label">{p.label}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                <Field id="ob-captions" label="Captions">
                  <Segmented aria-label="Caption style" value={draft.captions as (typeof CAPTIONS)[number]['value']} onValueChange={(v) => set('captions', v)} options={CAPTIONS.map((c) => ({ value: c.value, label: c.label }))} />
                </Field>
                <Field id="ob-logo" label="Logo" hint="A PNG with a transparent background works best. Change everything later in Brand kit.">
                  <div className="flex flex-wrap items-center gap-3" id="ob-logo">
                    {logo ? (
                      <img src={`${fileUrl(logo.path)}?v=${logo.modifiedAt}`} alt="Your logo" className="h-10 w-fit rounded-xs" style={{ maxWidth: 160, objectFit: 'contain', background: preset.ink }} />
                    ) : (
                      <span className="text-fg-secondary">Save it as logo.png in the brand folder.</span>
                    )}
                    <Button size="sm" onClick={() => void revealFile({ path: 'brand' }).catch(() => undefined)}>
                      Open brand folder
                    </Button>
                  </div>
                </Field>
              </div>
              <LookPreview preset={preset} captions={draft.captions} name={draft.name} />
            </div>
            {error && <Notice tone="failed">{error}</Notice>}
          </Step>
        )}
        {step === 3 && (
          <Step
            title="Tools on this computer"
            footer={
              <>
                {back}
                <Button variant="primary" onClick={() => setStep(4)}>
                  Continue
                </Button>
              </>
            }
          >
            <ToolsCheck />
          </Step>
        )}
        {step === 4 && (
          <Step
            title="Make your first video"
            footer={
              <>
                {back}
                <LoadingButton loading={saving} onClick={() => void save(true)}>
                  Go to the studio
                </LoadingButton>
              </>
            }
          >
            <FirstVideo />
          </Step>
        )}
      </div>
    </div>
  );
}
