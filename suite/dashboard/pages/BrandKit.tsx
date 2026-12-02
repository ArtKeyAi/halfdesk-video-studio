// Brand kit: the channel's look and sound, kept in brand/brand.json. Colours, type, logo, captions, intro and end
// screen, music and voice; every render reads it. Save writes the file and keeps any keys this page doesn't know.
import {
  Button,
  Field,
  fileUrl,
  Input,
  Label,
  LoadingButton,
  Notice,
  Page,
  revealFile,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Switch,
  useFiles,
  useJsonFile,
  writeJsonFile,
} from '@halfdesk/dashboard';
import { useEffect, useState, type ReactNode } from 'react';
import { CAPTION_STYLES, CaptionPreview, type CaptionStyle } from '../components/BrandCaptions';
import { BrandDocuments, BrandPreviews } from '../components/BrandPreviews';
import { VoicePreview } from '../components/BrandVoice';
import { bust } from '../components/format';

type Raw = Record<string, unknown>;
type Position = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
type Engine = 'auto' | 'system' | 'kokoro' | 'piper' | 'server';

interface Brand {
  name: string;
  colors: { ink: string; paper: string; accent: string; accentInk: string };
  font: string | null;
  logo: string;
  logoPosition: Position;
  logoOnVideo: boolean;
  captions: CaptionStyle;
  intro: { enabled: boolean; seconds: number };
  outro: { enabled: boolean; title: string; cta: string; seconds: number };
  music: { volume: number; mood: string };
  voice: { engine: Engine; voice: string; rate: number };
}

const PATH = 'brand/brand.json';
const HEX = /^#[0-9a-f]{6}$/i;
const POSITIONS: Array<{ value: Position; label: string }> = [
  { value: 'top-left', label: 'Top left' },
  { value: 'top-right', label: 'Top right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-right', label: 'Bottom right' },
];
const ENGINES: Array<{ value: Engine; label: string; about: string }> = [
  { value: 'auto', label: 'Best available', about: 'The most natural engine that works on this computer.' },
  { value: 'system', label: 'System voice', about: 'Built into Windows or macOS. Works at once.' },
  { value: 'kokoro', label: 'Kokoro', about: 'Natural voices on this computer. Setup shows how to add them.' },
  { value: 'piper', label: 'Piper', about: 'Light, fast voices on this computer.' },
  { value: 'server', label: 'Local voice server', about: 'A speech server you run, set in Connect.' },
];
const DEFAULT_FONT = '__default';
const FONTS = ['Bahnschrift', 'Arial Black', 'Georgia', 'Verdana', 'Trebuchet MS', 'Impact'];
const VOLUMES = [
  { value: 0, label: 'Off' },
  { value: 0.1, label: 'Low' },
  { value: 0.18, label: 'Medium' },
];

const DEFAULTS: Brand = {
  name: '',
  colors: { ink: '#101114', paper: '#f4f1ea', accent: '#ff5a1f', accentInk: '#101114' },
  font: null,
  logo: 'brand/logo.png',
  logoPosition: 'top-right',
  logoOnVideo: true,
  captions: 'pop',
  intro: { enabled: false, seconds: 2.6 },
  outro: { enabled: true, title: 'Watch this next', cta: 'Subscribe for more', seconds: 3 },
  music: { volume: 0.1, mood: '' },
  voice: { engine: 'auto', voice: '', rate: 0 },
};

const obj = (value: unknown): Raw => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {});
const str = (value: unknown, fallback: string) => (typeof value === 'string' ? value : fallback);
const numOr = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
const hex = (value: unknown, fallback: string) => (typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback);
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T => (options.includes(value as T) ? (value as T) : fallback);

/** The file's values, with the studio's defaults for anything missing or malformed. */
function normalize(raw: Raw): Brand {
  const colors = obj(raw.colors);
  const intro = obj(raw.intro);
  const outro = obj(raw.outro);
  const music = obj(raw.music);
  const voice = obj(raw.voice);
  return {
    name: str(raw.name, DEFAULTS.name),
    colors: {
      ink: hex(colors.ink, DEFAULTS.colors.ink),
      paper: hex(colors.paper, DEFAULTS.colors.paper),
      accent: hex(colors.accent, DEFAULTS.colors.accent),
      accentInk: hex(colors.accentInk, DEFAULTS.colors.accentInk),
    },
    font: typeof raw.font === 'string' && raw.font.trim() ? raw.font : null,
    logo: str(raw.logo, DEFAULTS.logo),
    logoPosition: oneOf(raw.logoPosition, POSITIONS.map((p) => p.value), DEFAULTS.logoPosition),
    logoOnVideo: bool(raw.logoOnVideo, DEFAULTS.logoOnVideo),
    captions: oneOf(raw.captions, CAPTION_STYLES.map((s) => s.value), DEFAULTS.captions),
    intro: { enabled: bool(intro.enabled, DEFAULTS.intro.enabled), seconds: numOr(intro.seconds, DEFAULTS.intro.seconds) },
    outro: {
      enabled: bool(outro.enabled, DEFAULTS.outro.enabled),
      title: str(outro.title, DEFAULTS.outro.title),
      cta: str(outro.cta, DEFAULTS.outro.cta),
      seconds: numOr(outro.seconds, DEFAULTS.outro.seconds),
    },
    music: { volume: numOr(music.volume, DEFAULTS.music.volume), mood: str(music.mood, DEFAULTS.music.mood) },
    voice: {
      engine: oneOf(voice.engine, ENGINES.map((e) => e.value), DEFAULTS.voice.engine),
      voice: str(voice.voice, DEFAULTS.voice.voice),
      rate: numOr(voice.rate, DEFAULTS.voice.rate),
    },
  };
}

/** What Save writes: the file as it was, with this page's values over it, nested objects merged, unknown keys kept. */
function merged(raw: Raw, brand: Brand, logo: string): Raw {
  return {
    ...raw,
    name: brand.name.trim(),
    colors: { ...obj(raw.colors), ...brand.colors },
    font: brand.font,
    logo,
    logoPosition: brand.logoPosition,
    logoOnVideo: brand.logoOnVideo,
    captions: brand.captions,
    intro: { ...obj(raw.intro), ...brand.intro },
    outro: { ...obj(raw.outro), ...brand.outro },
    music: { ...obj(raw.music), ...brand.music },
    voice: { ...obj(raw.voice), ...brand.voice, voice: brand.voice.voice.trim() },
  };
}

const isMissing = (error: string | null) => Boolean(error && /there is no|there.s no|not found|no such|enoent|missing|does ?n[o'’]t exist|isn.t there|can.t find|cannot find|no file/i.test(error));

/** A section's form, capped at 640px. */
function Form({ children }: { children: ReactNode }) {
  return <div className="flex w-full max-w-[640px] flex-col gap-4">{children}</div>;
}

/** One settings group: its name and what it does on the left, its form on the right (stacked on narrow frames). */
function Group({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-6 border-t border-border pt-6 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-title-sm">{title}</h2>
        <p className="text-caption text-fg-secondary" style={{ maxWidth: 320 }}>
          {description}
        </p>
      </div>
      <div className="min-w-0 lg:col-span-2">{children}</div>
    </section>
  );
}

/** A switch with its label and a line on what it does. */
function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Label htmlFor={id}>{label}</Label>
        <span className="text-caption text-fg-secondary">{hint}</span>
      </div>
      <Switch id={id} aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** A colour: the picker and its hex. Six digits apply as you type; #rgb expands when you leave the field. */
function ColorField({ id, label, hint, value, onChange }: { id: string; label: string; hint: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [editing, setEditing] = useState(false);
  // The picker (or Discard) changes the value: show it, unless you're typing in the field.
  useEffect(() => {
    if (!editing) setText(value);
  }, [value, editing]);
  const expand = (t: string) => (/^#[0-9a-f]{3}$/i.test(t) ? `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}` : t);
  const full = expand(text.trim());
  const valid = HEX.test(full);
  const showError = !valid && (!editing || text.trim().length >= 7);
  return (
    <Field id={id} label={label} hint={hint} error={showError ? 'A colour is # and six hex digits, such as #16120f.' : null}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`Pick the ${label.toLowerCase()} colour`}
          value={value}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          className="shrink-0 cursor-pointer rounded-sm border border-border"
          style={{ width: 36, height: 32, padding: 2, background: 'var(--bg)' }}
        />
        <Input
          id={id}
          value={text}
          spellCheck={false}
          maxLength={7}
          invalid={showError}
          className="font-mono text-mono"
          style={{ maxWidth: 120 }}
          onFocus={() => setEditing(true)}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            if (HEX.test(next.trim())) onChange(next.trim().toLowerCase());
          }}
          onBlur={() => {
            setEditing(false);
            if (valid) {
              onChange(full.toLowerCase());
              setText(full.toLowerCase());
            }
          }}
        />
      </div>
    </Field>
  );
}

/** A number typed freely (empty or a lone minus while you type), kept within its range when it parses. */
function NumberField({ id, value, min, max, step, onChange }: { id: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(String(value));
  }, [value, editing]);
  return (
    <Input
      id={id}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={text}
      style={{ maxWidth: 120 }}
      onFocus={() => setEditing(true)}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        const number = Number(next);
        if (next.trim() !== '' && Number.isFinite(number)) onChange(Math.min(max, Math.max(min, number)));
      }}
      onBlur={() => setEditing(false)}
    />
  );
}

/** The brand at a glance, in its own colours and font: the user's brand, so its colours are allowed here. */
function Swatch({ brand, logo }: { brand: Brand; logo: string | null }) {
  const font = brand.font ? `'${brand.font}', 'Segoe UI', Arial, sans-serif` : "'Segoe UI', Arial, sans-serif";
  const corner = brand.logoPosition;
  return (
    <div className="relative w-full overflow-hidden rounded-md" style={{ background: brand.colors.ink, color: brand.colors.paper, border: '1px solid var(--border)', minHeight: 148 }} role="img" aria-label="Your colours together">
      <div className="flex flex-col gap-3 p-5" style={{ fontFamily: font }}>
        <span style={{ width: 28, height: 4, background: brand.colors.accent, display: 'block' }} />
        <span className="line-clamp-2" style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.15, maxWidth: '70%' }} title={brand.name || 'Your channel'}>
          {brand.name || 'Your channel'}
        </span>
        <span style={{ display: 'inline-block', width: 'fit-content', background: brand.colors.accent, color: brand.colors.accentInk, fontWeight: 700, fontSize: 13, padding: '4px 10px', borderRadius: 3 }}>
          {brand.outro.cta || 'Subscribe for more'}
        </span>
      </div>
      {logo && brand.logoOnVideo && (
        <img
          src={logo}
          alt=""
          className="absolute object-contain"
          style={{ width: 36, height: 36, top: corner.startsWith('top') ? 12 : undefined, bottom: corner.startsWith('bottom') ? 12 : undefined, left: corner.endsWith('left') ? 12 : undefined, right: corner.endsWith('right') ? 12 : undefined }}
        />
      )}
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="flex w-full max-w-[640px] flex-col gap-6">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

export function BrandKit() {
  const file = useJsonFile<Raw>(PATH);
  const brandFiles = useFiles('brand/*');
  const raw = obj(file.data);
  const rawKey = JSON.stringify(raw);
  // Missing: the folder's listing has no brand.json (or the read said so), so the form starts from the defaults.
  const listed = brandFiles.data ? brandFiles.data.some((f) => f.path === PATH) : null;
  const missing = !file.data && (listed === false || isMissing(file.error));
  const settled = missing || !file.loading || file.data !== undefined || file.error !== null;
  const readError = file.error && !missing ? file.error : null;

  const [draft, setDraft] = useState<Brand | null>(null);
  const [base, setBase] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [folderError, setFolderError] = useState<string | null>(null);

  // Start from the file, and follow it while nothing is edited (it's live: an agent or the onboarding may write it).
  useEffect(() => {
    if (!settled) return;
    const fresh = normalize(raw);
    const freshKey = JSON.stringify(fresh);
    setDraft((current) => (current === null || JSON.stringify(current) === base ? fresh : current));
    setBase(freshKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawKey, settled]);

  const dirty = draft !== null && JSON.stringify(draft) !== base;
  const logoFile = (brandFiles.data ?? []).find((f) => /^brand\/logo\.(png|jpe?g|webp|svg)$/i.test(f.path)) ?? null;
  const logoSrc = logoFile ? `${fileUrl(logoFile.path)}${bust(logoFile.modifiedAt)}` : null;

  const set = (change: (brand: Brand) => Brand) => {
    setDraft((current) => (current ? change(current) : current));
    setSavedAt(null);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setSaveError(null);
    try {
      await writeJsonFile({ path: PATH, data: merged(raw, draft, logoFile?.path ?? draft.logo) });
      setBase(JSON.stringify(draft));
      setSavedAt(Date.now());
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const actions = (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {dirty ? (
        <>
          <span className="text-caption text-fg-secondary">Unsaved changes</span>
          <Button variant="ghost" onClick={() => setDraft(normalize(raw))}>
            Discard
          </Button>
        </>
      ) : savedAt ? (
        <span className="text-caption text-fg-secondary">Saved</span>
      ) : null}
      <LoadingButton variant="primary" loading={saving} disabled={!draft || (!dirty && !missing)} onClick={() => void save()}>
        Save
      </LoadingButton>
    </div>
  );

  const volumeOptions = draft && !VOLUMES.some((v) => v.value === draft.music.volume) ? [...VOLUMES, { value: draft.music.volume, label: `As set (${Math.round(draft.music.volume * 100)}%)` }] : VOLUMES;
  const fontOptions = draft?.font && !FONTS.includes(draft.font) ? [...FONTS, draft.font] : FONTS;
  const caption = draft ? (CAPTION_STYLES.find((s) => s.value === draft.captions) ?? CAPTION_STYLES[0]) : undefined;

  return (
    <Page title="Brand kit" description="Your channel’s look and sound: colours, type, logo, captions, intro and end screen, music and voice. Every render uses it." actions={actions}>
      {missing && <Notice>No brand kit yet. These are the studio’s defaults; Save creates {PATH}.</Notice>}
      {readError && <Notice tone="failed">{`Couldn’t read ${PATH}: ${readError}. Saving replaces it with what’s shown here.`}</Notice>}
      {saveError && <Notice tone="failed">{`Couldn’t save: ${saveError}`}</Notice>}

      {!draft ? (
        <FormSkeleton />
      ) : (
        <>
          <Group title="Channel" description="The name on your intro, end screen and thumbnails.">
            <Form>
              <Field id="brand-name" label="Channel name">
                <Input id="brand-name" value={draft.name} placeholder="Your channel" maxLength={80} onChange={(e) => set((b) => ({ ...b, name: e.target.value }))} />
              </Field>
            </Form>
          </Group>

          <Group title="Colours" description="Four colours carry every motion graphic, caption and thumbnail.">
            <Form>
              <Swatch brand={draft} logo={logoSrc} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ColorField id="color-ink" label="Ink" hint="Backgrounds and dark text." value={draft.colors.ink} onChange={(v) => set((b) => ({ ...b, colors: { ...b.colors, ink: v } }))} />
                <ColorField id="color-paper" label="Paper" hint="Light text and light backgrounds." value={draft.colors.paper} onChange={(v) => set((b) => ({ ...b, colors: { ...b.colors, paper: v } }))} />
                <ColorField id="color-accent" label="Accent" hint="The spoken word, highlights and buttons." value={draft.colors.accent} onChange={(v) => set((b) => ({ ...b, colors: { ...b.colors, accent: v } }))} />
                <ColorField id="color-accent-ink" label="Text on accent" hint="Words on an accent-coloured block." value={draft.colors.accentInk} onChange={(v) => set((b) => ({ ...b, colors: { ...b.colors, accentInk: v } }))} />
              </div>
            </Form>
          </Group>

          <Group title="Type" description="The font of titles, motion graphics and thumbnails. Captions keep their own bold faces.">
            <Form>
              <Field id="brand-font" label="Font" hint="Fonts every Windows computer has. Your own font files can go in brand/fonts/.">
                <Select value={draft.font ?? DEFAULT_FONT} onValueChange={(v) => set((b) => ({ ...b, font: v === DEFAULT_FONT ? null : v }))}>
                  <SelectTrigger id="brand-font" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={DEFAULT_FONT}>Default (Segoe UI)</SelectItem>
                    {fontOptions.map((font) => (
                      <SelectItem key={font} value={font}>
                        <span style={{ fontFamily: `'${font}', 'Segoe UI', sans-serif` }}>{font}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </Form>
          </Group>

          <Group title="Logo" description="A small mark in a corner of every video.">
            <Form>
              <div className="flex items-center gap-4">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-bg-muted">
                  {logoSrc ? <img src={logoSrc} alt="Your logo" className="block size-full object-contain" style={{ padding: 6 }} /> : <span className="text-caption text-fg-tertiary">None</span>}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {logoFile ? (
                    <span className="truncate font-mono text-mono" title={logoFile.path}>
                      {logoFile.path}
                    </span>
                  ) : (
                    <span className="text-fg-secondary">No logo yet. Put a square PNG with a clear background in the brand folder, named logo.png.</span>
                  )}
                  <span className="text-caption text-fg-tertiary">{logoFile ? 'To change it, replace the file in the brand folder.' : 'It shows here as soon as it’s there.'}</span>
                </div>
                <Button
                  className="shrink-0"
                  onClick={() => {
                    setFolderError(null);
                    revealFile({ path: 'brand' }).catch((e: unknown) => setFolderError(e instanceof Error ? e.message : String(e)));
                  }}
                >
                  Open brand folder
                </Button>
              </div>
              {folderError && <Notice tone="failed">{folderError}</Notice>}
              <Toggle id="logo-on" label="Show the logo on videos" hint="In the corner below, on every scene but the intro and end screen." checked={draft.logoOnVideo} onChange={(on) => set((b) => ({ ...b, logoOnVideo: on }))} />
              <Field id="logo-position" label="Corner">
                <Segmented<Position> aria-label="Logo corner" value={draft.logoPosition} onValueChange={(v) => set((b) => ({ ...b, logoPosition: v }))} options={POSITIONS} disabled={!draft.logoOnVideo} />
              </Field>
            </Form>
          </Group>

          <Group title="Captions" description="Burned into every video, timed to each spoken word.">
            <Form>
              <Segmented<CaptionStyle> aria-label="Caption style" value={draft.captions} onValueChange={(v) => set((b) => ({ ...b, captions: v }))} options={CAPTION_STYLES.map(({ value, label }) => ({ value, label }))} />
              <div className="flex items-start gap-5">
                <CaptionPreview style={draft.captions} accent={draft.colors.accent} />
                <div className="flex min-w-0 flex-col gap-1 pt-1">
                  <span className="font-medium">{caption?.label}</span>
                  <p className="text-fg-secondary">{caption?.about}</p>
                </div>
              </div>
            </Form>
          </Group>

          <Group title="Intro and end screen" description="A short opener with your name, and a closing card that asks for the next step.">
            <Form>
              <Toggle id="intro-on" label="Open with an intro" hint="Your channel’s name over your colours, before the first word." checked={draft.intro.enabled} onChange={(on) => set((b) => ({ ...b, intro: { ...b.intro, enabled: on } }))} />
              {draft.intro.enabled && (
                <Field id="intro-seconds" label="Intro length" hint="In seconds. Short openers keep people watching: 2 to 3 is plenty.">
                  <NumberField id="intro-seconds" min={1} max={8} step={0.1} value={draft.intro.seconds} onChange={(v) => set((b) => ({ ...b, intro: { ...b.intro, seconds: v } }))} />
                </Field>
              )}
              <div className="border-t border-border" />
              <Toggle id="outro-on" label="End with an end screen" hint="A closing card with a title and a call to action." checked={draft.outro.enabled} onChange={(on) => set((b) => ({ ...b, outro: { ...b.outro, enabled: on } }))} />
              {draft.outro.enabled && (
                <>
                  <Field id="outro-title" label="End screen title">
                    <Input id="outro-title" value={draft.outro.title} maxLength={80} placeholder="Watch this next" onChange={(e) => set((b) => ({ ...b, outro: { ...b.outro, title: e.target.value } }))} />
                  </Field>
                  <Field id="outro-cta" label="Call to action">
                    <Input id="outro-cta" value={draft.outro.cta} maxLength={100} placeholder="Subscribe for more" onChange={(e) => set((b) => ({ ...b, outro: { ...b.outro, cta: e.target.value } }))} />
                  </Field>
                  <Field id="outro-seconds" label="End screen length" hint="In seconds.">
                    <NumberField id="outro-seconds" min={1} max={10} step={0.5} value={draft.outro.seconds} onChange={(v) => set((b) => ({ ...b, outro: { ...b.outro, seconds: v } }))} />
                  </Field>
                </>
              )}
            </Form>
          </Group>

          <Group title="Music" description="A quiet bed under the voice, found to match the mood.">
            <Form>
              <Field id="music-volume" label="Music volume" hint="Under the voice. Medium suits most shorts; low suits talking.">
                <Select value={String(draft.music.volume)} onValueChange={(v) => set((b) => ({ ...b, music: { ...b.music, volume: Number(v) } }))}>
                  <SelectTrigger id="music-volume" className="w-full" style={{ maxWidth: 240 }}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {volumeOptions.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="music-mood" label="Mood" hint="Words Find music searches with, such as warm acoustic, unhurried.">
                <Input id="music-mood" value={draft.music.mood} maxLength={120} placeholder="warm acoustic, unhurried" onChange={(e) => set((b) => ({ ...b, music: { ...b.music, mood: e.target.value } }))} />
              </Field>
            </Form>
          </Group>

          <Group title="Voice" description="Who reads your scripts. Every voice runs on this computer unless you choose a cloud voice for one video.">
            <Form>
              <Field id="voice-engine" label="Engine" hint={ENGINES.find((e) => e.value === draft.voice.engine)?.about}>
                <Select value={draft.voice.engine} onValueChange={(v) => set((b) => ({ ...b, voice: { ...b.voice, engine: v as Engine } }))}>
                  <SelectTrigger id="voice-engine" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ENGINES.map((engine) => (
                      <SelectItem key={engine.value} value={engine.value}>
                        {engine.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="voice-name" label="Voice" aside="Optional" hint="A Windows voice name such as Microsoft Zira Desktop, a Kokoro voice number, or a Piper .onnx path.">
                <Input id="voice-name" value={draft.voice.voice} spellCheck={false} placeholder="The engine’s default" onChange={(e) => set((b) => ({ ...b, voice: { ...b.voice, voice: e.target.value } }))} />
              </Field>
              <Field id="voice-rate" label="Speed" hint="From −10 (slow) to 10 (fast); 0 is the voice’s own pace.">
                <NumberField id="voice-rate" min={-10} max={10} step={1} value={draft.voice.rate} onChange={(v) => set((b) => ({ ...b, voice: { ...b.voice, rate: Math.round(v) } }))} />
              </Field>
              <VoicePreview engine={draft.voice.engine} voice={draft.voice.voice} />
            </Form>
          </Group>
        </>
      )}

      <BrandPreviews dirty={dirty} />
      <BrandDocuments />
    </Page>
  );
}
