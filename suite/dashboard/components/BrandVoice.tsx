// Preview voice: speaks a short sample with the engine and voice on the form (saved or not), then plays it here.
import { fileUrl, LoadingButton, Notice, runAction } from '@dashagent/dashboard';
import { useState } from 'react';

interface Sample {
  file?: string;
  version?: number | string;
  engine?: string;
  duration?: number;
}

export function VoicePreview({ engine, voice }: { engine: string; voice: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState<{ src: string; note: string } | null>(null);

  const preview = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await runAction('voice-sample', { engine, voice: voice.trim() });
      if (result.kind !== 'quick') {
        setError('The sample didn’t come back. Try again in a moment.');
        return;
      }
      const output = (result.output ?? {}) as Sample;
      if (!result.ok || !output.file) {
        setError(result.error ?? result.summary ?? 'The voice couldn’t speak the sample.');
        return;
      }
      setSample({
        src: `${fileUrl(output.file)}?v=${encodeURIComponent(String(output.version ?? Date.now()))}`,
        note: result.summary ?? (output.engine ? `Spoken with ${output.engine}.` : 'Sample ready.'),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <LoadingButton loading={busy} onClick={() => void preview()}>
          Preview voice
        </LoadingButton>
        <span className="text-caption text-fg-tertiary">Speaks one sentence with the engine and voice above, saved or not.</span>
      </div>
      {sample && (
        <div className="flex flex-col gap-1">
          <audio key={sample.src} src={sample.src} controls autoPlay preload="auto" className="w-full" style={{ maxWidth: 480 }} />
          <span className="text-caption text-fg-secondary">{sample.note}</span>
        </div>
      )}
      {error && <Notice tone="failed">{error}</Notice>}
    </div>
  );
}
