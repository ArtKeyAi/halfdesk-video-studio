// Voiceover: speaks a script sentence by sentence with a local engine, joins the parts, and keeps exact timings.
// Engines are external programs the user installs (Kokoro through sherpa-onnx, Piper) or a local server
// (TTS_SERVER_URL, OpenAI-compatible, such as Kokoro-FastAPI); the system voice needs nothing installed.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ffmpegPath } from './tools.mjs';
import { setting } from './studio.mjs';
import { joinWavs, readWav } from './wav.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/** Runs a program; resolves with stdout, rejects with its last error line. */
export function run(file, args, { input, cwd, timeoutMs = 600_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { cwd, windowsHide: true, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.once('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`Couldn't start ${file}: ${error.message}`));
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(`${file.split(/[\\/]/).pop()} failed (${code}): ${stderr.trim().split('\n').slice(-2).join(' ') || stdout.trim().split('\n').pop()}`));
    });
    if (input !== undefined) {
      child.stdin.end(input);
    }
  });
}

/** The spoken text of a script: no headings, stage directions, links or Markdown marks. */
export function spokenText(script) {
  return script
    .replace(/^---[\s\S]*?---\s*/, '') // frontmatter
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .filter((line) => !/^\s*#/.test(line)) // headings (scene labels)
    .filter((line) => !/^\s*[[(].*[\])]\s*$/.test(line)) // a line that is only a stage direction
    .filter((line) => !/\[needs source\]/i.test(line)) // a line waiting for a source isn't spoken
    .join('\n')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links
    .replace(/\[[^\]]*\]/g, '') // [B-roll: …]
    .replace(/\*\*|__|\*|_|`/g, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

const ABBREVIATIONS = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K|No|Inc|Ltd|Co|approx|min|max)\.$/i;

/** Sentences to speak one at a time. Paragraph ends get a longer pause; long sentences split at a comma. */
export function splitSentences(text, { maxWords = 28 } = {}) {
  const out = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    const flat = paragraph.replace(/\s+/g, ' ').trim();
    if (!flat) continue;
    const pieces = [];
    let current = '';
    for (const token of flat.split(/(?<=[.!?…])\s+/)) {
      current = current ? `${current} ${token}` : token;
      if (!ABBREVIATIONS.test(current)) {
        pieces.push(current);
        current = '';
      }
    }
    if (current) pieces.push(current);
    for (const piece of pieces) {
      const words = piece.split(' ');
      if (words.length <= maxWords) {
        out.push({ text: piece, pause: 0.28 });
        continue;
      }
      // Split a long sentence at commas, keeping parts under the limit.
      let part = [];
      for (const word of words) {
        part.push(word);
        if (part.length >= maxWords * 0.5 && /[,;:]$/.test(word)) {
          out.push({ text: part.join(' '), pause: 0.12 });
          part = [];
        }
      }
      if (part.length) out.push({ text: part.join(' '), pause: 0.28 });
    }
    if (out.length) out[out.length - 1].pause = 0.55;
  }
  if (out.length) out[out.length - 1].pause = 0.2;
  return out;
}

const clean = (word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'’%$€£]+$/gu, '');

/** Spreads a sentence's words across its speech by length, for engines that give no word timings. */
export function estimateWords(text, start, end) {
  const words = text.split(/\s+/).filter((w) => clean(w));
  const lead = Math.min(0.08, (end - start) * 0.05);
  const span = Math.max(0.05, end - start - lead * 2);
  const weights = words.map((w) => clean(w).length + 2 + (/[,;:]$/.test(w) ? 3 : 0));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let t = start + lead;
  return words.map((w, i) => {
    const d = (weights[i] / total) * span;
    const word = { text: w, start: +t.toFixed(3), end: +(t + d).toFixed(3) };
    t += d;
    return word;
  });
}

/** Converts any audio file to mono 16-bit WAV: 24 kHz, what the local engines speak in, unless a rate is given. */
async function normalise(input, output, rate = 24_000) {
  await run(ffmpegPath(), ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-ac', '1', '-ar', String(rate), '-sample_fmt', 's16', output]);
}

// The engines. Each speaks sentences to files in `dir` and returns, per sentence, its file and any word timings.

async function systemVoice(sentences, { voice, rate = 0, dir }) {
  if (process.platform === 'win32') {
    const input = join(dir, 'sapi-input.json');
    writeFileSync(input, JSON.stringify({ voice: voice ?? '', rate, sentences: sentences.map((s) => s.text), outDir: dir }), 'utf8');
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(here, 'sapi.ps1'), '-InputFile', input]);
    const result = JSON.parse(readFileSync(join(dir, 'sapi.json'), 'utf8').replace(/^﻿/, ''));
    return result.segments.map((segment) => ({ file: segment.file, words: segment.words.map((w) => ({ text: w.text, start: w.start })) }));
  }
  const parts = [];
  for (const [i, sentence] of sentences.entries()) {
    const raw = join(dir, `raw-${String(i).padStart(3, '0')}${process.platform === 'darwin' ? '.aiff' : '.wav'}`);
    if (process.platform === 'darwin') await run('say', [...(voice ? ['-v', voice] : []), '-o', raw, sentence.text]);
    else await run('espeak-ng', [...(voice ? ['-v', voice] : []), '-w', raw, sentence.text]);
    const file = join(dir, `seg-${String(i).padStart(3, '0')}.wav`);
    await normalise(raw, file);
    parts.push({ file, words: null });
  }
  return parts;
}

async function piperVoice(sentences, { voice, dir, piper = process.env.PIPER_PATH || 'piper' }) {
  if (!voice || !existsSync(voice)) throw new Error('Choose a Piper voice file (.onnx) in Brand kit → Voice.');
  const parts = [];
  for (const [i, sentence] of sentences.entries()) {
    const raw = join(dir, `raw-${String(i).padStart(3, '0')}.wav`);
    await run(piper, ['-m', voice, '-f', raw], { input: sentence.text });
    const file = join(dir, `seg-${String(i).padStart(3, '0')}.wav`);
    await normalise(raw, file);
    parts.push({ file, words: null });
  }
  return parts;
}

/** Kokoro through sherpa-onnx's offline TTS program, with a Kokoro model folder (model.onnx, voices.bin, tokens.txt). */
async function kokoroVoice(sentences, { voice = '0', modelDir, dir, rate = 0, program = process.env.SHERPA_TTS_PATH || 'sherpa-onnx-offline-tts' }) {
  if (!modelDir || !existsSync(join(modelDir, 'model.onnx'))) throw new Error('Kokoro isn\'t set up: the model folder has no model.onnx. See Setup → Voices.');
  const speed = Math.max(0.6, Math.min(1.6, 1 + rate / 10));
  const extra = [];
  if (existsSync(join(modelDir, 'espeak-ng-data'))) extra.push(`--kokoro-data-dir=${join(modelDir, 'espeak-ng-data')}`);
  const lexicons = ['lexicon-us-en.txt', 'lexicon-gb-en.txt'].map((f) => join(modelDir, f)).filter(existsSync);
  if (lexicons.length) extra.push(`--kokoro-lexicon=${lexicons.join(',')}`);
  const parts = [];
  for (const [i, sentence] of sentences.entries()) {
    const raw = join(dir, `raw-${String(i).padStart(3, '0')}.wav`);
    await run(program, [
      `--kokoro-model=${join(modelDir, 'model.onnx')}`,
      `--kokoro-voices=${join(modelDir, 'voices.bin')}`,
      `--kokoro-tokens=${join(modelDir, 'tokens.txt')}`,
      ...extra,
      `--sid=${voice}`,
      `--speed=${speed}`,
      `--output-filename=${raw}`,
      sentence.text,
    ]);
    const file = join(dir, `seg-${String(i).padStart(3, '0')}.wav`);
    await normalise(raw, file);
    parts.push({ file, words: null });
  }
  return parts;
}

/** A local OpenAI-compatible speech server (Kokoro-FastAPI and others): POST <url>/audio/speech. */
async function serverVoice(sentences, { voice = 'af_heart', rate = 0, dir, url = setting('TTS_SERVER_URL') }) {
  if (!url) throw new Error('Set the TTS server address (TTS_SERVER_URL) in Connect, such as http://127.0.0.1:8880/v1.');
  const base = url.replace(/\/+$/, '');
  const parts = [];
  for (const [i, sentence] of sentences.entries()) {
    const response = await fetch(`${base}/audio/speech`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'kokoro', input: sentence.text, voice, response_format: 'wav', speed: Math.max(0.6, Math.min(1.6, 1 + rate / 10)) }),
    });
    if (!response.ok) throw new Error(`The TTS server answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
    const raw = join(dir, `raw-${String(i).padStart(3, '0')}.wav`);
    writeFileSync(raw, Buffer.from(await response.arrayBuffer()));
    const file = join(dir, `seg-${String(i).padStart(3, '0')}.wav`);
    await normalise(raw, file);
    parts.push({ file, words: null });
  }
  return parts;
}

/** How many characters one ElevenLabs request takes, by model (elevenlabs.io/docs/overview/models), with some room. */
const REQUEST_CHARS = { eleven_v4: 90_000, eleven_v4_turbo: 90_000, eleven_v3: 4_500, eleven_flash_v2_5: 36_000, eleven_flash_v2: 27_000 };
export const CLOUD_MODEL = 'eleven_v4';
export const CLOUD_VOICE = '21m00Tcm4TlvDq8ikWAM';

/**
 * The text of one take and where each written word sits in it. `pronunciations` maps a written word to how it's said
 * ("Halfdesk": "half desk"): the voice gets the spoken form, the captions keep the written one.
 */
export function takeText(sentences, pronunciations = {}) {
  const spoken = new Map(Object.entries(pronunciations).map(([word, say]) => [clean(word).toLowerCase(), String(say).trim()]));
  let text = '';
  const marks = sentences.map((sentence, i) => {
    // A new paragraph is a longer breath; sentences inside one run on, as they do when a person reads.
    if (i > 0) text += (sentences[i - 1].pause ?? 0) >= 0.5 ? '\n\n' : ' ';
    return sentence.text
      .split(/\s+/)
      .filter(Boolean)
      .map((word, j) => {
        if (j > 0) text += ' ';
        const bare = clean(word);
        const own = /['’]s$/i.test(bare) ? bare.slice(0, -2) : bare;
        const say = spoken.get(bare.toLowerCase()) ?? spoken.get(own.toLowerCase());
        const from = text.length;
        text += say && own ? word.replace(own, say) : word;
        return { text: word, from, to: text.length };
      });
  });
  return { text, marks };
}

/** Times for the marked words from ElevenLabs' character alignment, which covers the text it was sent. */
export function timeWords(marks, alignment) {
  const starts = [];
  const ends = [];
  (alignment?.characters ?? []).forEach((ch, k) => {
    // A "character" can be longer than one code unit; every unit of it gets its times.
    for (let u = 0; u < ch.length; u++) {
      starts.push(alignment.character_start_times_seconds[k]);
      ends.push(alignment.character_end_times_seconds[k]);
    }
  });
  if (starts.length === 0) return null;
  const at = (list, i) => list[Math.max(0, Math.min(list.length - 1, i))];
  return marks.map((words) => words.filter((w) => clean(w.text)).map((w) => ({ text: w.text, start: at(starts, w.from), end: at(ends, w.to - 1) })));
}

/** Sentences in groups that each fit one request. */
function requests(sentences, limit) {
  const groups = [[]];
  let size = 0;
  for (const sentence of sentences) {
    if (size > 0 && size + sentence.text.length + 2 > limit) {
      groups.push([]);
      size = 0;
    }
    groups[groups.length - 1].push(sentence);
    size += sentence.text.length + 2;
  }
  return groups;
}

/**
 * ElevenLabs (cloud, paid, behind the money gate): the whole script in one take, so the sentences lead into each other,
 * with its character timestamps turned into words. POST /v1/text-to-speech/{voice}/with-timestamps.
 * Returns { take: true, files, segments }: one file per request (one, for any script a short or a long video has).
 */
async function elevenlabsVoice(sentences, { voice = CLOUD_VOICE, dir, model = CLOUD_MODEL, pronunciations = {}, apiKey = process.env.ELEVENLABS_API_KEY }) {
  const key = apiKey;
  if (!key || key.startsWith('dev-placeholder-')) throw new Error('Connect ElevenLabs with an API key first.');
  const base = (process.env.STUDIO_API_BASE ? `${process.env.STUDIO_API_BASE.replace(/\/+$/, '')}/api.elevenlabs.io` : 'https://api.elevenlabs.io');
  const takes = [];
  for (const [i, group] of requests(sentences, REQUEST_CHARS[model] ?? 9_000).entries()) {
    const { text, marks } = takeText(group, pronunciations);
    const response = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: model }),
    });
    if (response.status === 401) throw new Error('ElevenLabs refused the API key. Check it in Connect.');
    if (!response.ok) {
      const said = (await response.text()).slice(0, 220);
      if (response.status === 404 || /voice_not_found/i.test(said)) throw new Error(`ElevenLabs doesn't know the voice "${voice}". Add it to My Voices there, and paste its voice ID in Brand kit.`);
      if (/quota|credits/i.test(said)) throw new Error('Your ElevenLabs plan has no credits left for this script.');
      throw new Error(`ElevenLabs answered ${response.status}: ${said}`);
    }
    const body = await response.json();
    if (!body.audio_base64) throw new Error('ElevenLabs sent no audio.');
    const raw = join(dir, `take-${String(i).padStart(2, '0')}.mp3`);
    writeFileSync(raw, Buffer.from(body.audio_base64, 'base64'));
    const file = join(dir, `take-${String(i).padStart(2, '0')}.wav`);
    await normalise(raw, file, 44_100);
    takes.push({ file, sentences: group, words: timeWords(marks, body.alignment ?? body.normalized_alignment) });
  }
  return { takes };
}

export const ENGINES = { system: systemVoice, piper: piperVoice, kokoro: kokoroVoice, server: serverVoice, elevenlabs: elevenlabsVoice };

/** Whole takes joined into one voiceover, with each sentence's and word's time in it. */
function joinTakes(takes, out) {
  const joined = joinWavs(takes.map((take, i) => ({ file: take.file, pauseAfter: i < takes.length - 1 ? 0.35 : 0.2 })), out);
  const segments = takes.flatMap((take, i) => {
    const from = joined.starts[i];
    const length = readWav(take.file).duration;
    // No alignment came back: spread the words over the take by length, sentence by sentence.
    const words = take.words ?? spreadTake(take.sentences, length);
    return take.sentences.map((sentence, k) => {
      const own = words[k];
      const next = words[k + 1]?.[0]?.start ?? length;
      const placed = own.map((w, j) => ({ text: w.text, start: +(from + w.start).toFixed(3), end: +(from + Math.max(w.start + 0.04, Math.min(own[j + 1]?.start ?? w.end, length))).toFixed(3) }));
      const start = placed[0]?.start ?? +(from + length).toFixed(3);
      const end = placed.length ? Math.max(placed[placed.length - 1].end, start) : start;
      return { text: sentence.text, start, end: +Math.min(end, from + next).toFixed(3), words: placed, timing: take.words ? 'engine' : 'estimated' };
    });
  });
  return { duration: joined.duration, segments };
}

function spreadTake(sentences, length) {
  const all = estimateWords(sentences.map((s) => s.text).join(' '), 0, length);
  let at = 0;
  return sentences.map((s) => {
    const count = s.text.split(/\s+/).filter((w) => clean(w)).length;
    return all.slice(at, (at += count));
  });
}

/**
 * Speaks a script. Writes `out` (the whole voiceover) and returns its segments with exact sentence timings and word
 * timings (the engine's own where it has them, else estimated within each sentence).
 */
export async function speak({ text, engine = 'system', out, workDir, onProgress, ...options }) {
  const speakEngine = ENGINES[engine];
  if (!speakEngine) throw new Error(`Unknown voice engine "${engine}".`);
  const sentences = splitSentences(text);
  if (sentences.length === 0) throw new Error('The script has nothing to say.');
  mkdirSync(workDir, { recursive: true });
  mkdirSync(dirname(out), { recursive: true });
  onProgress?.(0.05, `Voicing ${sentences.length} sentences`);
  const parts = await speakEngine(sentences, { ...options, dir: workDir });
  onProgress?.(0.85, 'Joining the voice');
  if (parts.takes) return { file: out, ...joinTakes(parts.takes, out) };
  const joined = joinWavs(parts.map((part, i) => ({ file: part.file, pauseAfter: sentences[i].pause })), out);
  const segments = parts.map((part, i) => {
    const start = joined.starts[i];
    const length = readWav(part.file).duration;
    const end = start + length;
    let words;
    if (part.words && part.words.length > 0) {
      // Guard: positions past the audio mean the engine counted in another rate; scale them into the sentence.
      const last = part.words[part.words.length - 1].start;
      const scale = last > length * 0.97 ? (length * 0.85) / last : 1;
      part.words = part.words.map((w) => ({ ...w, start: w.start * scale }));
      words = part.words
        .map((w, j) => ({ text: w.text, start: +(start + w.start).toFixed(3), end: +(start + (part.words[j + 1]?.start ?? length)).toFixed(3) }))
        .filter((w) => clean(w.text));
      // Engines report the words as spoken ("3" may become "three"); keep the script's own words with these times
      // when the counts match, so captions read as written.
      const written = sentences[i].text.split(/\s+/).filter((w) => clean(w));
      if (written.length === words.length) words = words.map((w, j) => ({ ...w, text: written[j] }));
    } else {
      words = estimateWords(sentences[i].text, start, end);
    }
    return { text: sentences[i].text, start: +start.toFixed(3), end: +end.toFixed(3), words, timing: part.words?.length ? 'engine' : 'estimated' };
  });
  onProgress?.(1, 'Voice ready');
  return { file: out, duration: joined.duration, segments };
}

/** The installed Windows voices (name, culture, gender); [] elsewhere. */
export async function systemVoices(workDir) {
  if (process.platform !== 'win32') return [];
  mkdirSync(workDir, { recursive: true });
  const file = join(workDir, 'voices.json');
  writeFileSync(file, '{}');
  await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(here, 'sapi.ps1'), '-InputFile', file, '-ListVoices']);
  return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')).voices ?? [];
}
