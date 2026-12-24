// Studio voiceover (gated: money): voices a video's whole script in one take with ElevenLabs, a paid cloud voice, with
// its word timestamps. Only this action gets ELEVENLABS_API_KEY, after the user approves the cost, so it also loads the
// person's voices for the Brand kit's picker (free): ElevenLabs lists voices only to a key, and one action can hold it.
// `node scripts/voiceover-cloud.mjs <slug> [voice] [model]` writes the same files as Make voiceover; voice and model
// are names or IDs. `node scripts/voiceover-cloud.mjs "" "" "" "load my voices"` writes brand/elevenlabs-voices.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { groupWords, STYLES, toSrt } from './lib/captions.mjs';
import { loadVoices, resolveModel, resolveVoice, VOICES_FILE } from './lib/elevenlabs.mjs';
import { startJob } from './lib/jobs.mjs';
import { connect } from './lib/services.mjs';
import { speak, spokenText } from './lib/tts.mjs';
import { voiceSettings } from './lib/voices.mjs';
import { arg, done, fail, main, rel, rowOf, setting, upsert, videoDir, writeJson } from './lib/studio.mjs';

const EARLY = ['planned', 'scripting', 'approval', 'voicing'];

/** ElevenLabs' key, from Connect. */
async function keyOf() {
  // ElevenLabs, connected in Halfdesk (the run waits while the person connects it); outside Halfdesk, the environment.
  const elevenlabs = await connect('elevenlabs');
  const apiKey = elevenlabs?.keys?.ELEVENLABS_API_KEY ?? setting('ELEVENLABS_API_KEY');
  // The official MCP server's speech tool isn't documented on elevenlabs.io/docs (its name, arguments, timings), so a
  // sign-in can't voice a script with word timings here: https://elevenlabs.io/docs/eleven-api/resources/mcp-server
  if (!apiKey && elevenlabs?.via === 'mcp') fail("ElevenLabs is connected by sign-in, which Studio voiceover can't use: add an ElevenLabs API key instead in Connect.");
  return apiKey;
}

/** The account's own voices and the library's popular ones, kept for the Brand kit's picker. */
async function load() {
  const key = await keyOf();
  if (!key) fail('Connect ElevenLabs with an API key first.');
  const job = startJob({ kind: 'voices', title: 'Your ElevenLabs voices' });
  try {
    const { yours, library, partial } = await loadVoices(key, (p, s) => job.update(p, s));
    writeJson(VOICES_FILE, { loadedAt: new Date().toISOString(), yours, library });
    job.finish({ file: rel(VOICES_FILE) });
    done(`Loaded ${yours.length} of your own ElevenLabs voices and ${library.length} from its library.${partial ? " The library didn't answer, so only yours are up to date." : ''}`, { yours: yours.length, library: library.length });
  } catch (error) {
    job.failed(error);
    throw error;
  }
}

await main(async () => {
  if (arg(3).startsWith('load')) return load();
  const slug = arg(0);
  if (!slug) fail('Say which video to voice.');
  const settings = voiceSettings();
  const voiceWith = resolveVoice(arg(1), settings);
  const model = resolveModel(arg(2), settings);
  const dir = videoDir(slug);
  const scriptFile = join(dir, 'script.md');
  if (!existsSync(scriptFile)) fail(`${slug} has no script yet. Write the script first.`);
  const apiKey = await keyOf();
  const text = spokenText(readFileSync(scriptFile, 'utf8'));
  const job = startJob({ kind: 'voiceover', video: slug, title: `Studio voiceover · ${rowOf('videos', slug)?.title ?? slug}` });
  try {
    mkdirSync(join(dir, 'voice'), { recursive: true });
    const voice = await speak({
      text,
      engine: 'elevenlabs',
      voice: voiceWith,
      model,
      pronunciations: settings.pronunciations ?? {},
      apiKey,
      out: join(dir, 'voice', 'voiceover.wav'),
      workDir: join(dir, 'work', 'voice-cloud'),
      onProgress: (p, s) => job.update(p * 0.95, s),
    });
    // A voice or model picked for this video alone is kept with it, so a later change of its words uses them again.
    const own = voiceWith.id !== resolveVoice('', settings).id || model.id !== resolveModel('', settings).id;
    writeJson(join(dir, 'voice', 'segments.json'), { engine: 'elevenlabs', voice: voiceWith.id, voiceName: voiceWith.name, model: model.id, own, duration: +voice.duration.toFixed(3), createdAt: new Date().toISOString(), segments: voice.segments });
    const words = voice.segments.flatMap((s) => s.words);
    mkdirSync(join(dir, 'captions'), { recursive: true });
    writeFileSync(join(dir, 'captions', 'captions.srt'), toSrt(groupWords(words, STYLES.clean), STYLES.clean));
    writeJson(join(dir, 'captions', 'words.json'), words);
    const row = rowOf('videos', slug);
    if (row) upsert('videos', slug, { length: Math.round(voice.duration), ...(EARLY.includes(row.status ?? 'planned') ? { status: 'visuals' } : {}) });
    job.finish({ file: rel(join(dir, 'voice', 'voiceover.wav')) });
    const characters = text.length;
    done(`Voiced with ElevenLabs, ${voiceWith.name || voiceWith.id} on ${model.name}: ${voice.duration.toFixed(1)} s, ${characters.toLocaleString('en-US')} characters.`, { file: rel(join(dir, 'voice', 'voiceover.wav')), duration: voice.duration, characters, voice: voiceWith.id, model: model.id });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
