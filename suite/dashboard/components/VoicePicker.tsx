// Choosing an ElevenLabs voice and model: a list to search and listen to (your own voices, the library's popular ones,
// and the ready ones), a voice ID to paste, and the models with their prices. The list of models and ready voices is
// scripts/lib/elevenlabs.json, which the scripts read too; your own come from brand/elevenlabs-voices.json, which
// Studio voiceover loads once you approve it.
import {
  ActionButton,
  Button,
  DialogDescription,
  DialogTitle,
  Field,
  Input,
  LoadingButton,
  Notice,
  PlayIcon,
  runAction,
  SearchInput,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StopIcon,
  useJsonFile,
} from '@halfdesk/dashboard';
import { useEffect, useRef, useState } from 'react';
import { DialogShell, errorText, FormShell } from './Forms';
import { sentence } from './format';
import { Waiting } from './Waiting';

export interface Voice {
  id: string;
  name: string;
  about?: string;
  gender?: string;
  age?: string;
  accent?: string;
  use?: string;
  made?: string;
  sample?: string;
  rate?: number;
}
interface Model {
  id: string;
  name: string;
  about: string;
  price: number;
}
interface Catalog {
  voice: string;
  model: string;
  models: Model[];
  voices: Voice[];
  retiring: { on: string; voices: Array<{ id: string; name: string; use: string }> };
}
interface Loaded {
  loadedAt?: string;
  yours?: Voice[];
  library?: Voice[];
}
export interface Pick {
  id: string;
  name: string;
}

const LOAD = 'load my voices for free';
const MADE: Record<string, string> = { cloned: 'Your clone', generated: 'Designed' };
const USES: Record<string, string> = {
  narrative_story: 'Narration',
  social_media: 'Social media',
  informative_educational: 'Explainers',
  advertisement: 'Ads',
  conversational: 'Conversational',
  entertainment_tv: 'Entertainment',
  characters_animation: 'Characters',
};
const useOf = (v: Voice) => (v.use ? (USES[v.use] ?? sentence(v.use.replace(/_/g, ' '))) : '');
const voicesIn = (list: unknown): Voice[] => (Array.isArray(list) ? list.filter((v): v is Voice => Boolean(v) && typeof (v as Voice).id === 'string' && typeof (v as Voice).name === 'string') : []);

/** The catalogue and the loaded voices, with the ready voices' samples filled in from the library once it's loaded. */
export function useVoices() {
  const catalog = useJsonFile<Catalog>('scripts/lib/elevenlabs.json').data;
  const file = useJsonFile<Loaded>('brand/elevenlabs-voices.json').data;
  const yours = voicesIn(file?.yours);
  const library = voicesIn(file?.library);
  const ready = voicesIn(catalog?.voices).map((v) => library.find((l) => l.id === v.id) ?? v);
  const readyIds = new Set(ready.map((v) => v.id));
  return { catalog, yours, library: [...ready, ...library.filter((v) => !readyIds.has(v.id))], loadedAt: file?.loadedAt };
}

/** What a voice is called: its known name, the one saved with it, or its ID. */
export function useVoiceName(id: string, saved = '') {
  const { catalog, yours, library } = useVoices();
  const old = catalog?.retiring.voices.find((v) => v.id === id);
  const find = (wanted: string) => [...yours, ...library].find((v) => v.id === wanted);
  const voice = find(id || (catalog?.voice ?? ''));
  return {
    name: voice?.name || saved || old?.name || id || 'The studio’s default',
    voice,
    /** The stock voice ElevenLabs is retiring, when this is one, and one to use instead. */
    retiring: old && catalog ? { name: old.name, on: catalog.retiring.on, instead: find(old.use) } : null,
  };
}

const facts = (v: Voice) =>
  [v.rate && `Costs ${v.rate}× as much`, v.made && MADE[v.made], v.gender && sentence(v.gender), v.accent && `${sentence(v.accent)} accent`, useOf(v)].filter(Boolean).join(' · ');

const GROUPS = [
  { value: 'yours', label: 'Yours' },
  { value: 'library', label: 'Library' },
] as const;
type GroupName = (typeof GROUPS)[number]['value'];
const SHOWN = 40;

/** The list: search, listen, pick; and a voice ID to paste. `value` is the picked voice's ID, empty for the default. */
export function VoiceList({ value, onPick }: { value: string; onPick: (voice: Pick) => void }) {
  const { yours, library, loadedAt, catalog } = useVoices();
  const [group, setGroup] = useState<GroupName | null>(null);
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState<string | null>(null);
  const [silent, setSilent] = useState<string | null>(null);
  const [pasted, setPasted] = useState('');
  const audio = useRef<HTMLAudioElement>(null);
  const shownGroup = group ?? (yours.length > 0 ? 'yours' : 'library');
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  // A search looks through both, so a voice is found wherever it is.
  const from = words.length > 0 ? [...yours, ...library] : shownGroup === 'yours' ? yours : library;
  const found = from.filter((v) => {
    const text = `${v.name} ${v.about ?? ''} ${v.gender ?? ''} ${v.accent ?? ''} ${v.age ?? ''} ${useOf(v)} ${v.id}`.toLowerCase().replace(/_/g, ' ');
    // "male" isn't in "female": a word matches where a word starts.
    return words.every((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text));
  });
  const current = value || (catalog?.voice ?? '');

  const play = (v: Voice) => {
    const el = audio.current;
    if (!el || !v.sample) return;
    if (playing === v.id) {
      el.pause();
      setPlaying(null);
      return;
    }
    setSilent(null);
    el.src = v.sample;
    setPlaying(v.id);
    el.play().catch((e: unknown) => {
      // Another voice was pressed before this one started.
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setPlaying(null);
      setSilent(v.name);
    });
  };
  const id = pasted.trim();
  const idOk = /^[A-Za-z0-9]{16,40}$/.test(id);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <audio ref={audio} preload="none" className="hidden" onEnded={() => setPlaying(null)} />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<GroupName> aria-label="Which voices" value={shownGroup} onValueChange={setGroup} options={[...GROUPS]} />
        <div className="min-w-0 flex-1">
          <SearchInput value={search} onChange={setSearch} placeholder="Name, accent or style" />
        </div>
      </div>
      <Waiting kinds={['money']} action="voiceover-cloud" title="Approve to load them" />
      {!loadedAt || (shownGroup === 'yours' && yours.length === 0 && words.length === 0) ? (
        <div className="flex flex-col items-start gap-2 rounded-md border border-border p-4">
          <p className="text-fg-secondary">
            {loadedAt
              ? 'Your ElevenLabs account has no voices of its own yet. Clone or save one there, then load them again.'
              : 'Load your own ElevenLabs voices and samples of the library’s popular ones. It’s free, and asks you once, because it uses your API key.'}
          </p>
          <ActionButton name="voiceover-cloud" inputs={{ task: LOAD }} size="sm" variant="secondary">
            {loadedAt ? 'Load again' : 'Load my voices'}
          </ActionButton>
        </div>
      ) : null}
      {found.length > 0 && (
        <ul className="flex flex-col divide-y divide-border overflow-y-auto rounded-md border border-border" style={{ maxHeight: 360 }} aria-label="Voices">
          {found.slice(0, SHOWN).map((v) => {
            const on = v.id === current;
            return (
              <li key={v.id} className={`flex min-w-0 items-center gap-3 p-3 ${on ? 'bg-bg-subtle' : ''}`}>
                <Button size="sm" variant="ghost" disabled={!v.sample} onClick={() => play(v)} aria-label={playing === v.id ? `Stop ${v.name}` : `Play ${v.name}`} title={v.sample ? undefined : 'Load your voices to hear it'}>
                  {playing === v.id ? <StopIcon /> : <PlayIcon />}
                </Button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium" title={v.name}>
                    {v.name}
                  </span>
                  {(facts(v) || v.about) && (
                    <span className="truncate text-caption text-fg-secondary" title={v.about}>
                      {facts(v) || v.about}
                    </span>
                  )}
                </div>
                <Button size="sm" variant={on ? 'ghost' : 'secondary'} disabled={on} onClick={() => onPick({ id: v.id, name: v.name })} aria-label={on ? `${v.name} is chosen` : `Use ${v.name}`}>
                  {on ? 'Chosen' : 'Use'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {found.length === 0 && words.length > 0 && <p className="text-fg-secondary">No voice here matches. Paste its voice ID below instead.</p>}
      {found.length > SHOWN && <p className="text-caption text-fg-tertiary">{`Showing ${SHOWN} of ${found.length}. Search to narrow them down.`}</p>}
      {silent && <Notice>{`${silent}'s sample didn't play. Load your voices again for a fresh one.`}</Notice>}
      <Field id="voice-id" label="Or a voice ID" hint="In ElevenLabs, open a voice’s menu and choose Copy voice ID." error={id && !idOk ? 'A voice ID is about 20 letters and digits.' : null}>
        <div className="flex items-center gap-2">
          <Input id="voice-id" value={pasted} spellCheck={false} onChange={(e) => setPasted(e.target.value)} />
          <Button
            disabled={!idOk}
            onClick={() => {
              onPick({ id, name: [...yours, ...library].find((v) => v.id === id)?.name ?? '' });
              setPasted('');
            }}
          >
            Use
          </Button>
        </div>
      </Field>
      {loadedAt && yours.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton name="voiceover-cloud" inputs={{ task: LOAD }} size="sm" variant="ghost">
            Load again
          </ActionButton>
          <span className="text-caption text-fg-tertiary">After you add or clone a voice in ElevenLabs. Free.</span>
        </div>
      )}
    </div>
  );
}

/** The voice in use, its sample, and Change, which opens the list. An empty `value` is `inherit`, or the studio's default. */
export function VoiceField({ id, label, value, onChange, inherit }: { id: string; label: string; value: Pick; onChange: (voice: Pick) => void; inherit?: Pick }) {
  const [open, setOpen] = useState(false);
  const shown = value.id ? value : (inherit ?? value);
  const { name, voice, retiring } = useVoiceName(shown.id, shown.name);
  const about = [!value.id && (inherit?.id ? 'From Brand kit' : 'The studio’s default'), voice && facts(voice)].filter(Boolean).join(' · ');
  return (
    <Field id={id} label={label}>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium" title={name}>
              {name}
            </span>
            {about && <span className="truncate text-caption text-fg-secondary">{about}</span>}
          </div>
          {value.id && (
            <Button size="sm" variant="ghost" onClick={() => onChange({ id: '', name: '' })}>
              {inherit ? 'Use Brand kit’s' : 'Use the default'}
            </Button>
          )}
          <Button id={id} size="sm" onClick={() => setOpen(true)}>
            Change
          </Button>
        </div>
        {retiring && (
          <Notice>
            {`ElevenLabs is retiring ${retiring.name} on ${retiring.on}. After that it can’t read your scripts. ${retiring.instead ? `${retiring.instead.name} is a lasting voice to try instead.` : 'Choose another.'}`}
          </Notice>
        )}
      </div>
      <DialogShell open={open} onOpenChange={setOpen} wide>
        <div className="flex flex-col gap-1 px-6 pt-6 pb-4">
          <DialogTitle>Choose a voice</DialogTitle>
          <DialogDescription>Listen, then pick who reads your scripts.</DialogDescription>
        </div>
        <div className="overflow-y-auto px-6 pb-6" style={{ minHeight: 0 }}>
          <VoiceList
            value={shown.id}
            onPick={(voice) => {
              onChange(voice);
              setOpen(false);
            }}
          />
        </div>
      </DialogShell>
    </Field>
  );
}

const OTHER = '__other';
const INHERIT = '__inherit';
const dollars = (price: number) => `$${price.toFixed(2)} per 1,000 characters`;

/**
 * The ElevenLabs model, Eleven v4 unless another is chosen. With `inherit` (a video's own choice), empty means the Brand
 * kit's. "Another model" takes an ID, for one newer than this list.
 */
export function ModelField({ id, value, onChange, inherit }: { id: string; value: string; onChange: (model: string) => void; inherit?: string }) {
  const { catalog } = useVoices();
  const models = catalog?.models ?? [];
  const known = models.some((m) => m.id === value);
  const [other, setOther] = useState(false);
  // Discard, or another choice, leaves "Another model" behind.
  useEffect(() => setOther((on) => on && !known), [known]);
  const typing = other || (value !== '' && models.length > 0 && !known);
  const base = models.find((m) => m.id === (inherit || catalog?.model));
  const model = value ? models.find((m) => m.id === value) : base;
  const chosen = typing ? OTHER : value || (inherit === undefined ? (catalog?.model ?? '') : INHERIT);
  return (
    <Field id={id} label="ElevenLabs model" hint={typing ? 'Its model ID, as ElevenLabs writes it, such as eleven_v4.' : model ? `${model.about} ${dollars(model.price)}.` : undefined}>
      <div className="flex flex-col gap-2">
        <Select
          value={chosen}
          onValueChange={(next) => {
            setOther(next === OTHER);
            onChange(next === OTHER || next === INHERIT ? '' : next);
          }}
        >
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {inherit !== undefined && <SelectItem value={INHERIT}>{`As in Brand kit (${base?.name ?? (inherit || 'Eleven v4')})`}</SelectItem>}
            {models.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name}
              </SelectItem>
            ))}
            {inherit === undefined && <SelectItem value={OTHER}>Another model</SelectItem>}
            {inherit !== undefined && typing && <SelectItem value={OTHER}>{value}</SelectItem>}
          </SelectContent>
        </Select>
        {typing && inherit === undefined && <Input aria-label="Model ID" value={value} spellCheck={false} onChange={(e) => onChange(e.target.value.trim())} />}
      </div>
    </Field>
  );
}

/** The Brand kit's saved ElevenLabs voice and model, for a video that follows them. */
export function useBrandVoice(): { voice: Pick; model: string } {
  const brand = useJsonFile<{ voice?: { cloudVoice?: unknown; cloudVoiceName?: unknown; cloudModel?: unknown } }>('brand/brand.json').data?.voice;
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  return { voice: { id: text(brand?.cloudVoice), name: text(brand?.cloudVoiceName) }, model: text(brand?.cloudModel) };
}

/** Reads one video's script with ElevenLabs, with the Brand kit's voice and model or this video's own. */
export function ReadWithElevenLabs({ slug, voice: last }: { slug: string; voice?: { id: string; name: string; model: string } }) {
  const brand = useBrandVoice();
  const [open, setOpen] = useState(false);
  const [voice, setVoice] = useState<Pick>({ id: '', name: '' });
  const [model, setModel] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = () => {
    setVoice(last ? { id: last.id, name: last.name } : { id: '', name: '' });
    setModel(last?.model ?? '');
    setError(null);
    setOpen(true);
  };
  const read = async () => {
    setSaving(true);
    setError(null);
    try {
      const label = voice.id ? (voice.name ? `${voice.name} (${voice.id})` : voice.id) : '';
      const result = await runAction('voiceover-cloud', { slug, voice: label, model });
      if (result.kind === 'quick' && !result.ok) setError(result.error ?? result.summary ?? 'It didn’t start.');
      else setOpen(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <LoadingButton size="sm" variant="secondary" loading={saving && !open} onClick={start}>
        ElevenLabs voice
      </LoadingButton>
      <DialogShell open={open} onOpenChange={setOpen} wide>
        <FormShell title="Read it with ElevenLabs" description="The whole script in one take. You approve the cost before it’s spent." submitLabel="Read the script" saving={saving} error={error} onSubmit={() => void read()}>
          <VoiceField id={`read-voice-${slug}`} label="Voice" value={voice} onChange={setVoice} inherit={brand.voice} />
          <ModelField id={`read-model-${slug}`} value={model} onChange={setModel} inherit={brand.model} />
        </FormShell>
      </DialogShell>
    </>
  );
}
