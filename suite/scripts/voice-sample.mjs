// Preview voice (quick): speaks a short sample with an engine and voice, into brand/voice-sample.wav, so Brand kit
// can play it. `node scripts/voice-sample.mjs [engine] [voice]`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { speak } from './lib/tts.mjs';
import { engineOptions, pickEngine, voiceSettings } from './lib/voices.mjs';
import { arg, done, main, readJson, rel, ROOT } from './lib/studio.mjs';

await main(async () => {
  const settings = voiceSettings();
  const engine = await pickEngine(arg(0, 'auto'), settings);
  const options = engineOptions(engine, settings, arg(1));
  const name = readJson(join(ROOT, 'brand', 'brand.json'), {}).name;
  const text = name ? `This is how ${name} sounds. Short sentences, said clearly, at an easy pace.` : 'This is how your videos will sound. Short sentences, said clearly, at an easy pace.';
  mkdirSync(join(ROOT, 'brand'), { recursive: true });
  const out = join(ROOT, 'brand', 'voice-sample.wav');
  const voice = await speak({ text, engine, ...options, out, workDir: join(ROOT, 'renders', '.cache', 'voice-sample') });
  done(`Sample ready: ${voice.duration.toFixed(1)} s with ${engine}.`, { file: rel(out), engine, duration: voice.duration, version: Date.now() });
});
