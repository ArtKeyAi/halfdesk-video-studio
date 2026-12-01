// Transcribe: speech in a video or audio file → timed captions, with the whisper filter built into ffmpeg 8
// (whisper.cpp, MIT) and a ggml model the user downloads (Setup shows how). `node scripts/transcribe.mjs <file> [slug] [language]`.
// Writes captions next to the video (videos/<slug>/captions/) or next to the file.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { groupWords, STYLES, toSrt } from './lib/captions.mjs';
import { ffmpeg, probe } from './lib/edit.mjs';
import { startJob } from './lib/jobs.mjs';
import { estimateWords } from './lib/tts.mjs';
import { voicesHome } from './lib/voices.mjs';
import { arg, done, fail, inside, main, rel, rowOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

/** A path as an ffmpeg filter option value: forward slashes, and colons and quotes escaped. */
const filterPath = (path) => path.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

function parseSrt(text) {
  const time = (t) => {
    const [h, m, rest] = t.trim().split(':');
    return Number(h) * 3600 + Number(m) * 60 + Number(rest.replace(',', '.'));
  };
  return text
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim().split(/\r?\n/))
    .filter((lines) => lines.length >= 3 && lines[1].includes('-->'))
    .map((lines) => {
      const [a, b] = lines[1].split('-->');
      return { start: time(a), end: time(b), text: lines.slice(2).join(' ').trim() };
    })
    .filter((s) => s.text);
}

await main(async () => {
  const file = inside(arg(0));
  if (!existsSync(file)) fail(`${arg(0)} isn't there.`);
  const slug = arg(1);
  const language = arg(2, 'auto');
  const models = join(voicesHome(), 'whisper');
  let model = null;
  try {
    // The largest model present wins (better accuracy); names are ggml-<size>[.en].bin.
    const order = ['large', 'medium', 'small', 'base', 'tiny'];
    model = readdirSync(models)
      .filter((f) => /^ggml-.*\.bin$/.test(f))
      .sort((a, b) => order.findIndex((o) => a.includes(o)) - order.findIndex((o) => b.includes(o)))[0];
  } catch {
    model = null;
  }
  if (!model) fail(`No whisper model yet. Download one (such as ggml-base.en.bin from the whisper.cpp models) into ${models}, as Setup shows.`);
  const facts = await probe(file);
  const outDir = slug ? join(videoDir(slug), 'captions') : dirname(file);
  mkdirSync(outDir, { recursive: true });
  const job = startJob({ kind: 'transcribe', video: slug || null, title: `Transcribing ${basename(file)}` });
  try {
    const srtName = `transcript-${Date.now()}.srt`;
    const filter = `aresample=16000,whisper=model=${filterPath(join(models, model))}:language=${language}:queue=3:destination=${srtName}:format=srt`;
    await ffmpeg(['-i', file, '-vn', '-af', filter, '-f', 'null', '-'], { cwd: outDir, total: facts.duration, onProgress: (p) => job.update(p, 'Listening') });
    const segments = parseSrt(readFileSync(join(outDir, srtName), 'utf8'));
    if (segments.length === 0) fail('No speech was found in that file.');
    const words = segments.flatMap((s) => estimateWords(s.text, s.start, s.end));
    writeFileSync(join(outDir, 'captions.srt'), toSrt(groupWords(words, STYLES.clean), STYLES.clean));
    writeJson(join(outDir, 'words.json'), words);
    if (slug) {
      // A recorded video's speech becomes its voice timings too, so its scenes and captions line up.
      const voiceDir = join(videoDir(slug), 'voice');
      if (!existsSync(join(voiceDir, 'segments.json'))) {
        writeJson(join(voiceDir, 'segments.json'), {
          engine: 'transcript', source: rel(file), duration: facts.duration, createdAt: new Date().toISOString(),
          segments: segments.map((s) => ({ ...s, words: estimateWords(s.text, s.start, s.end), timing: 'estimated' })),
        });
      }
      if (rowOf('videos', slug)) upsert('videos', slug, { length: Math.round(facts.duration) });
    }
    job.finish({ file: rel(join(outDir, 'captions.srt')) });
    done(`Transcribed ${facts.duration.toFixed(0)} s into ${segments.length} lines with ${model}.`, { file: rel(join(outDir, 'captions.srt')), lines: segments.length, model });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
