// Make voiceover: voices a video's script on this computer, sentence by sentence, and keeps exact timings for the
// captions and the edit. `node scripts/voiceover.mjs <slug> [engine] [voice]`.
// Writes videos/<slug>/voice/voiceover.wav, voice/segments.json, captions/captions.srt and captions/words.json.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { groupWords, STYLES, toSrt } from './lib/captions.mjs';
import { startJob } from './lib/jobs.mjs';
import { speak, spokenText } from './lib/tts.mjs';
import { engineOptions, pickEngine, voiceSettings } from './lib/voices.mjs';
import { arg, done, fail, main, rel, rowOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

const EARLY = ['planned', 'scripting', 'approval', 'voicing'];

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const scriptFile = join(dir, 'script.md');
  if (!existsSync(scriptFile)) fail(`${slug} has no script yet. Write the script first.`);
  const text = spokenText(readFileSync(scriptFile, 'utf8'));
  if (/\[needs source\]/i.test(readFileSync(scriptFile, 'utf8'))) {
    // Lines marked as needing a source aren't spoken: spokenText drops bracketed text, so say so.
    console.log('Lines marked [needs source] are left out of the voice.');
  }
  const settings = voiceSettings();
  const engine = await pickEngine(arg(1, 'auto'), settings);
  const options = engineOptions(engine, settings, arg(2));
  const job = startJob({ kind: 'voiceover', video: slug, title: `Voiceover · ${rowOf('videos', slug)?.title ?? slug}` });
  try {
    mkdirSync(join(dir, 'voice'), { recursive: true });
    const voice = await speak({
      text,
      engine,
      ...options,
      out: join(dir, 'voice', 'voiceover.wav'),
      workDir: join(dir, 'work', 'voice'),
      onProgress: (p, stage) => job.update(p * 0.95, stage),
    });
    writeJson(join(dir, 'voice', 'segments.json'), {
      engine,
      voice: typeof options.voice === 'string' ? options.voice.split(/[\\/]/).pop() : options.voice ?? '',
      duration: +voice.duration.toFixed(3),
      createdAt: new Date().toISOString(),
      segments: voice.segments,
    });
    const words = voice.segments.flatMap((s) => s.words);
    mkdirSync(join(dir, 'captions'), { recursive: true });
    writeFileSync(join(dir, 'captions', 'captions.srt'), toSrt(groupWords(words, STYLES.clean), STYLES.clean));
    writeJson(join(dir, 'captions', 'words.json'), words);
    const row = rowOf('videos', slug);
    if (row) {
      upsert('videos', slug, {
        length: Math.round(voice.duration),
        ...(EARLY.includes(row.status ?? 'planned') ? { status: 'visuals' } : {}),
      });
    }
    job.finish({ file: rel(join(dir, 'voice', 'voiceover.wav')) });
    const estimated = voice.segments.some((s) => s.timing === 'estimated');
    done(`Voiced ${voice.segments.length} sentences, ${voice.duration.toFixed(1)} s, with ${engine === 'system' ? 'the system voice' : engine}${estimated ? ' (word times estimated within each sentence)' : ''}.`, {
      file: rel(join(dir, 'voice', 'voiceover.wav')),
      duration: voice.duration,
      engine,
      sentences: voice.segments.length,
    });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
