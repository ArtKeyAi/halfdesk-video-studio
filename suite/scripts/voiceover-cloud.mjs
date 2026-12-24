// Studio voiceover (gated: money): voices a video's whole script in one take with ElevenLabs, a paid cloud voice, with
// its word timestamps. Only this action gets ELEVENLABS_API_KEY, after the user approves the cost.
// `node scripts/voiceover-cloud.mjs <slug> [voice id] [model]`. Writes the same files as Make voiceover.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { groupWords, STYLES, toSrt } from './lib/captions.mjs';
import { startJob } from './lib/jobs.mjs';
import { connect } from './lib/services.mjs';
import { CLOUD_MODEL, CLOUD_VOICE, speak, spokenText } from './lib/tts.mjs';
import { voiceSettings } from './lib/voices.mjs';
import { arg, done, fail, main, rel, rowOf, setting, upsert, videoDir, writeJson } from './lib/studio.mjs';

const EARLY = ['planned', 'scripting', 'approval', 'voicing'];

await main(async () => {
  const slug = arg(0);
  const settings = voiceSettings();
  const voiceId = arg(1) || settings.cloudVoice || CLOUD_VOICE;
  const model = arg(2) || settings.cloudModel || CLOUD_MODEL;
  const dir = videoDir(slug);
  const scriptFile = join(dir, 'script.md');
  if (!existsSync(scriptFile)) fail(`${slug} has no script yet. Write the script first.`);
  // ElevenLabs, connected in Halfdesk (the run waits while the person connects it); outside Halfdesk, the environment.
  const elevenlabs = await connect('elevenlabs');
  const apiKey = elevenlabs?.keys?.ELEVENLABS_API_KEY ?? setting('ELEVENLABS_API_KEY');
  // The official MCP server's speech tool isn't documented on elevenlabs.io/docs (its name, arguments, timings), so a
  // sign-in can't voice a script with word timings here: https://elevenlabs.io/docs/eleven-api/resources/mcp-server
  if (!apiKey && elevenlabs?.via === 'mcp') fail("ElevenLabs is connected by sign-in, which Studio voiceover can't use: add an ElevenLabs API key instead in Connect.");
  const text = spokenText(readFileSync(scriptFile, 'utf8'));
  const job = startJob({ kind: 'voiceover', video: slug, title: `Studio voiceover · ${rowOf('videos', slug)?.title ?? slug}` });
  try {
    mkdirSync(join(dir, 'voice'), { recursive: true });
    const voice = await speak({
      text,
      engine: 'elevenlabs',
      voice: voiceId,
      model,
      pronunciations: settings.pronunciations ?? {},
      apiKey,
      out: join(dir, 'voice', 'voiceover.wav'),
      workDir: join(dir, 'work', 'voice-cloud'),
      onProgress: (p, s) => job.update(p * 0.95, s),
    });
    writeJson(join(dir, 'voice', 'segments.json'), { engine: 'elevenlabs', voice: voiceId, model, duration: +voice.duration.toFixed(3), createdAt: new Date().toISOString(), segments: voice.segments });
    const words = voice.segments.flatMap((s) => s.words);
    mkdirSync(join(dir, 'captions'), { recursive: true });
    writeFileSync(join(dir, 'captions', 'captions.srt'), toSrt(groupWords(words, STYLES.clean), STYLES.clean));
    writeJson(join(dir, 'captions', 'words.json'), words);
    const row = rowOf('videos', slug);
    if (row) upsert('videos', slug, { length: Math.round(voice.duration), ...(EARLY.includes(row.status ?? 'planned') ? { status: 'visuals' } : {}) });
    job.finish({ file: rel(join(dir, 'voice', 'voiceover.wav')) });
    const characters = text.length;
    done(`Voiced with ElevenLabs (${model}): ${voice.duration.toFixed(1)} s in one take, ${characters.toLocaleString('en-US')} characters.`, { file: rel(join(dir, 'voice', 'voiceover.wav')), duration: voice.duration, characters, voice: voiceId, model });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
