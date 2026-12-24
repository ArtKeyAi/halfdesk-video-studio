// Directing a video: picking the hook its script opens on (the one stop before it's made), and asking for a change to a
// draft in plain words.
import { Button, Field, LoadingButton, Notice, Section, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, startRun, Textarea, useActiveRuns, useJsonFile } from '@halfdesk/dashboard';
import { useState } from 'react';
import { errorText } from './Forms';
import { EditFileButton } from './VideoForms';
import { ModelField, useBrandVoice, VoiceField, type Pick } from './VoicePicker';

interface Hook {
  id: string;
  spoken?: string;
  headline?: string;
  frame0?: string;
  shape?: string;
  why?: string;
}

const hooksIn = (data: unknown): Hook[] => (Array.isArray(data) ? data.filter((h): h is Hook => Boolean(h) && typeof h === 'object' && typeof (h as Hook).id === 'string') : []);

export const VOICES = [
  { value: 'default', label: 'Default' },
  { value: 'elevenlabs', label: 'ElevenLabs' },
  { value: 'this computer', label: "This computer's voice" },
] as const;

/** Which voice reads a video: the default is ElevenLabs when it's connected. */
export function VoiceChoice({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {VOICES.map((voice) => (
          <SelectItem key={voice.value} value={voice.value}>
            {voice.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The five hooks as choices, the strongest first, and the button that makes the video with the picked one. */
export function HookPicker({ slug, again = false }: { slug: string; again?: boolean }) {
  const file = useJsonFile<unknown>(`videos/${slug}/hooks.json`);
  const hooks = hooksIn(file.data);
  const [picked, setPicked] = useState<string | null>(null);
  const [voice, setVoice] = useState('default');
  const brand = useBrandVoice();
  const [narrator, setNarrator] = useState<Pick>({ id: '', name: '' });
  const [model, setModel] = useState('');
  const [animation, setAnimation] = useState('key beats');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (hooks.length === 0) return null;
  const current = picked ?? hooks[0]?.id ?? 'A';
  const make = async () => {
    setBusy(true);
    setError(null);
    try {
      const cloud = voice !== 'this computer';
      await startRun({
        workflow: 'build-video',
        inputs: { slug, hook: current, voice, narrator: cloud && narrator.id ? (narrator.name ? `${narrator.name} (${narrator.id})` : narrator.id) : '', model: cloud ? model : '', animation },
      });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section
      title={again ? 'Hooks' : 'Pick the hook'}
      description={again ? undefined : 'The script is on the Script tab. The hook is its first line, its headline and its first frame. Picking one makes the video.'}
      actions={<EditFileButton path={`videos/${slug}/script.md`} title="Edit the script" label="Edit script" note="The first line is the hook: the one you pick replaces it." />}
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" role="radiogroup" aria-label="Hooks">
          {hooks.map((hook, i) => {
            const on = hook.id === current;
            return (
              <button
                key={hook.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPicked(hook.id)}
                className={`flex min-w-0 flex-col gap-2 rounded-md border p-4 text-left ${on ? 'border-border-strong bg-bg-subtle' : 'border-border'}`}
              >
                <span className="flex items-center gap-2 text-caption text-fg-secondary">
                  <span className="font-medium text-fg">{hook.id}</span>
                  {i === 0 && <span>Strongest</span>}
                </span>
                <span className="font-medium">{hook.spoken}</span>
                {hook.headline && <span className="text-fg-secondary">On screen: {hook.headline.replace(/\*/g, '')}</span>}
                {hook.frame0 && <span className="text-caption text-fg-tertiary">First frame: {hook.frame0}</span>}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" style={{ maxWidth: 720 }}>
          <Field id={`hook-voice-${slug}`} label="Voice" hint="Default is ElevenLabs when it's connected. You approve its cost first.">
            <VoiceChoice id={`hook-voice-${slug}`} value={voice} onChange={setVoice} />
          </Field>
          <Field id={`hook-animation-${slug}`} label="Hand-made animation" hint="With Remotion installed. More of it takes longer.">
            <Select value={animation} onValueChange={setAnimation}>
              <SelectTrigger id={`hook-animation-${slug}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="key beats">The hook and key beats</SelectItem>
                <SelectItem value="every beat">Every scene</SelectItem>
                <SelectItem value="storyboard only">None, quickest</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {voice !== 'this computer' && (
            <>
              <VoiceField id={`hook-narrator-${slug}`} label="ElevenLabs voice" value={narrator} onChange={setNarrator} inherit={brand.voice} />
              <ModelField id={`hook-model-${slug}`} value={model} onChange={setModel} inherit={brand.model} />
            </>
          )}
        </div>
        {error && <Notice tone="failed">{error}</Notice>}
        <div>
          <LoadingButton variant={again ? 'secondary' : 'primary'} loading={busy} onClick={() => void make()}>
            {again ? `Make it again with hook ${current}` : `Make it with hook ${current}`}
          </LoadingButton>
        </div>
      </div>
    </Section>
  );
}

/** Asks for one change to a draft, in the person's own words. */
export function ChangeBox({ slug }: { slug: string }) {
  const [change, setChange] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const working = (useActiveRuns().data ?? []).some((run) => run.status === 'running');
  const send = async () => {
    if (!change.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await startRun({ workflow: 'revise-video', inputs: { slug, change: change.trim() } });
      setChange('');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title="Change something">
      <div className="flex flex-col gap-3">
        <Textarea aria-label="What to change" rows={3} value={change} onChange={(e) => setChange(e.target.value)} placeholder="Show the dashboard sooner, and use less camera movement." />
        {error && <Notice tone="failed">{error}</Notice>}
        <div className="flex flex-wrap items-center gap-3">
          <LoadingButton loading={busy} disabled={!change.trim()} onClick={() => void send()}>
            Make the change
          </LoadingButton>
          <span className="text-caption text-fg-tertiary">{working ? 'It starts after the run that is working now.' : 'Only what the change touches is redone, then a new draft.'}</span>
        </div>
      </div>
    </Section>
  );
}
