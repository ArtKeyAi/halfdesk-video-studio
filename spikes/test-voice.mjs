// Spike: speak a short script with the Windows voice, check word timings, write SRT and ASS captions.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { speak, spokenText, systemVoices } from './lib/tts.mjs';
import { groupWords, STYLES, toAss, toSrt } from './lib/captions.mjs';

const out = join(import.meta.dirname, 'out');
mkdirSync(out, { recursive: true });
const script = `# Hook
Most people brew cold brew too hot. That's why it tastes bitter.

# Fix
[B-roll: pouring water over grounds]
Use cold, filtered water, and give it 14 hours in the fridge. Then strain it twice.
`;
const voices = await systemVoices(join(out, 'voice-work'));
console.log('voices:', voices.map((v) => v.name).join(', '));
const started = Date.now();
const voice = await speak({ text: spokenText(script), engine: 'system', rate: 1, out: join(out, 'voice.wav'), workDir: join(out, 'voice-work') });
console.log(`spoke ${voice.segments.length} sentences, ${voice.duration.toFixed(2)} s of audio in ${((Date.now() - started) / 1000).toFixed(1)} s`);
for (const s of voice.segments) console.log(`  ${s.start.toFixed(2)}–${s.end.toFixed(2)} [${s.timing}] ${s.words.map((w) => `${w.text}@${w.start.toFixed(2)}`).join(' ')}`);
const words = voice.segments.flatMap((s) => s.words);
for (const [name, style] of Object.entries(STYLES)) {
  const captions = groupWords(words, style);
  writeFileSync(join(out, `captions-${name}.ass`), toAss(captions, { width: 1080, height: 1920, style, colors: { accent: '#FFD23F' } }));
  if (name === 'clean') writeFileSync(join(out, 'captions.srt'), toSrt(captions, style));
  console.log(`${name}: ${captions.length} captions: ${captions.map((c) => c.text).join(' | ')}`);
}
writeFileSync(join(out, 'voice.json'), JSON.stringify(voice, null, 2));
