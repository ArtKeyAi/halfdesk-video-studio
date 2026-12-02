// The first run: welcome, the channel, its look, the tools on this computer, and a first video in about a minute.
// It writes brand/profile.md and brand/brand.json, which every agent and action reads. Coming back to it (after Back,
// or a visit to another page) shows what's already saved, and saving changes only what it asks: the brand kit's other
// settings and the profile's pillars stay as they are.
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
  useFile,
  useFiles,
  WorkflowButton,
  writeFile,
  writeJsonFile,
} from '@halfdesk/dashboard';
import { useEffect, useState, type ReactNode } from 'react';
import { PLATFORMS } from './format';
import { errorText, PlatformPicker } from './Forms';
import { JobRow, useFreshFiles, useJobFiles } from './Jobs';
import { VideoPlayer } from './Media';
import { mergeProfile, parseProfile, TONES, type Tone } from './profile';

type Preset = { id: string; label: string; ink: string; paper: string; accent: string; accentInk: string };
const PRESETS: [Preset, ...Preset[]] = [
  { id: 'ember', label: 'Ember', ink: '#16120f', paper: '#f6efe4', accent: '#e8833a', accentInk: '#16120f' },
  { id: 'ocean', label: 'Ocean', ink: '#0d1418', paper: '#eef4f6', accent: '#2bb3c0', accentInk: '#0d1418' },
  { id: 'forest', label: 'Forest', ink: '#101611', paper: '#eef2ea', accent: '#5fae6e', accentInk: '#101611' },
  { id: 'sun', label: 'Sun', ink: '#121212', paper: '#fafafa', accent: '#ffcf33', accentInk: '#121212' },
  { id: 'paper', label: 'Paper', ink: '#f7f5f0', paper: '#151515', accent: '#e0443a', accentInk: '#ffffff' },
  { id: 'mono', label: 'Mono', ink: '#0f0f10', paper: '#f2f2f2', accent: '#ffffff', accentInk: '#0f0f10' },
];
const CAPTIONS = [
  { value: 'pop', label: 'Pop' },
  { value: 'clean', label: 'Clean' },
  { value: 'karaoke', label: 'Karaoke' },
  { value: 'boxed', label: 'Boxed' },
] as const;
const STEPS = ['Welcome', 'Your channel', 'Your look', 'Tools', 'First video'];
const ALL_PLATFORMS = ['youtube', 'shorts', 'tiktok', 'reels'];

interface Draft {
  name: string;
  topic: string;
  audience: string;
  platforms: string[];
  tone: Tone;
  preset: string;
  captions: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const HEX = /^#[0-9a-f]{6}$/i;

/** The brand's own colours as a preset, when they aren't one of ours (the brand kit changed them). */
function customPreset(colors: unknown): Preset | null {
  if (!isRecord(colors)) return null;
  const { ink, paper, accent, accentInk } = colors;
  if (![ink, paper, accent].every((c) => typeof c === 'string' && HEX.test(c))) return null;
  if (PRESETS.some((p) => p.ink === ink && p.paper === paper && p.accent === accent)) return null;
  return { id: 'custom', label: 'Your colours', ink: ink as string, paper: paper as string, accent: accent as string, accentInk: typeof accentInk === 'string' && HEX.test(accentInk) ? accentInk : (ink as string) };
}

function presetOf(colors: unknown): string {
  if (customPreset(colors)) return 'custom';
  const c = isRecord(colors) ? colors : {};
  return PRESETS.find((p) => p.ink === c.ink && p.paper === c.paper && p.accent === c.accent)?.id ?? 'ember';
}

/** What brand.json already says, as the form's starting point. */
function draftFrom(existing: Record<string, unknown> | null): Draft {
  const platforms = Array.isArray(existing?.platforms) ? existing.platforms.filter((p): p is string => typeof p === 'string' && p in PLATFORMS) : null;
  return {
    name: typeof existing?.name === 'string' ? existing.name : '',
    topic: '',
    audience: '',
    platforms: platforms ?? ALL_PLATFORMS,
    tone: 'conversational',
    preset: presetOf(existing?.colors),
    captions: typeof existing?.captions === 'string' ? existing.captions : 'pop',
  };
}

/** One step: a form, so Enter in a field does what the step's main button does. */
function Step({ title, children, footer, onSubmit }: { title: string; children: ReactNode; footer: ReactNode; onSubmit: () => void }) {
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="text-title">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">{footer}</div>
    </form>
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
          Needed. On Windows, run <span className="font-mono text-mono">winget install --id Gyan.FFmpeg -e</span> in a terminal, then restart Halfdesk.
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
  const [step, setStepNow] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // brand.json is loaded before this shows; the profile fills in the channel's words once, when it arrives.
  const [draft, setDraft] = useState<Draft>(() => draftFrom(existing));
  const [custom] = useState<Preset | null>(() => customPreset(existing?.colors));
  const profile = useFile('brand/profile.md');
  const [hydrated, setHydrated] = useState(false);
  // The channel step was seen, so its answers are the user's: only then does saving touch the profile.
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (hydrated || (profile.data === undefined && !profile.error)) return;
    setHydrated(true);
    if (typeof profile.data !== 'string') return;
    const saved = parseProfile(profile.data, PLATFORMS);
    setDraft((d) => ({
      ...d,
      name: d.name || saved.name,
      topic: d.topic || saved.topic,
      audience: d.audience || saved.audience,
      tone: saved.tone ?? d.tone,
    }));
  }, [hydrated, profile.data, profile.error]);
  const logo = useFiles('brand/logo.*').data?.[0];
  const presets = custom ? [custom, ...PRESETS] : PRESETS;
  const preset = presets.find((p) => p.id === draft.preset) ?? PRESETS[0];
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setStep = (next: number) => {
    setError(null);
    if (next >= 1) setTouched(true);
    setStepNow(next);
    setFurthest((f) => Math.max(f, next));
  };
  const save = async (onboarded: boolean) => {
    if (saving) return false;
    setSaving(true);
    setError(null);
    try {
      const name = draft.name.trim();
      if (touched && name) {
        const current = typeof profile.data === 'string' ? profile.data : null;
        const text = mergeProfile(current, { name, topic: draft.topic, audience: draft.audience, platforms: draft.platforms, tone: draft.tone }, PLATFORMS);
        if (text !== current) await writeFile({ path: 'brand/profile.md', text });
      }
      const base = existing ?? {};
      // The defaults fill only what brand.json doesn't say yet: the brand kit's own settings stay.
      await writeJsonFile({
        path: 'brand/brand.json',
        data: {
          logo: logo?.path ?? 'brand/logo.png',
          logoPosition: 'top-right',
          logoOnVideo: Boolean(logo),
          intro: { enabled: false, seconds: 2.6 },
          outro: { enabled: true, title: 'Watch this next', cta: 'Subscribe for more', seconds: 3 },
          music: { volume: 0.14, mood: draft.tone === 'energetic' ? 'upbeat, light' : 'warm, unhurried' },
          voice: { engine: 'auto', voice: '', rate: 0 },
          ...base,
          name: name || (typeof base.name === 'string' && base.name ? base.name : 'My channel'),
          colors: { ...(isRecord(base.colors) ? base.colors : {}), ink: preset.ink, paper: preset.paper, accent: preset.accent, accentInk: preset.accentInk },
          captions: draft.captions,
          platforms: draft.platforms,
          onboarded,
        },
      });
      return true;
    } catch (e) {
      setError(`Couldn't save your settings: ${errorText(e)}`);
      return false;
    } finally {
      setSaving(false);
    }
  };
  const back =
    step > 0 ? (
      <Button variant="ghost" onClick={() => setStep(step - 1)}>
        Back
      </Button>
    ) : null;
  const canReach = (i: number) => i !== step && i <= furthest && (i <= 1 || draft.name.trim() !== '');
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <ol className="flex flex-wrap items-center gap-2" aria-label="Setup steps">
        {STEPS.map((label, i) => {
          const className = `inline-flex items-center gap-1 rounded-sm px-2 py-1 text-label ${i === step ? 'bg-bg-emphasis text-fg' : i < furthest || i < step ? 'text-fg-secondary' : 'text-fg-tertiary'}`;
          const mark = i < furthest && i !== step && <CheckIcon width={12} height={12} />;
          return (
            <li key={label} aria-current={i === step ? 'step' : undefined}>
              {canReach(i) ? (
                <button type="button" className={`${className} cursor-pointer transition-colors duration-120`} onClick={() => setStep(i)}>
                  {mark}
                  {label}
                </button>
              ) : (
                <span className={className}>
                  {mark}
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="rounded-md border border-border p-6">
        {step === 0 && (
          <Step
            title="Your video studio, on this computer"
            onSubmit={() => setStep(1)}
            footer={
              <>
                <Button type="submit" variant="primary">
                  Set up your channel
                </Button>
                <LoadingButton variant="ghost" loading={saving} onClick={() => void save(true)}>
                  Skip for now
                </LoadingButton>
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
            onSubmit={() => draft.name.trim() && setStep(2)}
            footer={
              <>
                {back}
                <Button type="submit" variant="primary" disabled={!draft.name.trim()}>
                  Continue
                </Button>
              </>
            }
          >
            <div className="flex max-w-[640px] flex-col gap-4">
              <Field id="ob-name" label="Channel or business name">
                <Input id="ob-name" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Slow Coffee Club" autoFocus />
              </Field>
              <Field id="ob-topic" label="What you make" hint="One or two lines. The studio's ideas and scripts start from it.">
                <Textarea id="ob-topic" rows={2} value={draft.topic} onChange={(e) => set('topic', e.target.value)} placeholder="Home coffee, done patiently: one method or one variable at a time." />
              </Field>
              <Field id="ob-audience" label="Who it's for">
                <Input id="ob-audience" value={draft.audience} onChange={(e) => set('audience', e.target.value)} placeholder="People with a grinder and a kettle who want better coffee at home" />
              </Field>
              <Field id="ob-platforms" label="Where you post">
                <PlatformPicker id="ob-platforms" value={draft.platforms} onChange={(value) => set('platforms', value)} />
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
            onSubmit={() => void save(false).then((ok) => ok && setStep(3))}
            footer={
              <>
                {back}
                <LoadingButton type="submit" variant="primary" loading={saving}>
                  Save and continue
                </LoadingButton>
              </>
            }
          >
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex min-w-0 flex-1 flex-col gap-4">
                <Field id="ob-colours" label="Colours">
                  <div className="flex flex-wrap gap-2" id="ob-colours">
                    {presets.map((p) => (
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
          </Step>
        )}
        {step === 3 && (
          <Step
            title="Tools on this computer"
            onSubmit={() => setStep(4)}
            footer={
              <>
                {back}
                <Button type="submit" variant="primary">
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
            onSubmit={() => void save(true)}
            footer={
              <>
                {back}
                <LoadingButton type="submit" loading={saving}>
                  Go to the studio
                </LoadingButton>
              </>
            }
          >
            <FirstVideo />
          </Step>
        )}
      </div>
      {error && (
        <Notice tone="failed" action={<Button onClick={() => setError(null)}>Dismiss</Button>}>
          {error}
        </Notice>
      )}
    </div>
  );
}
