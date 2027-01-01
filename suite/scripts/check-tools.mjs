// Check tools (quick): what this computer has for making videos. ffmpeg (and whether it has libass for captions,
// whisper for transcription, and a GPU encoder that really works), the browser for motion graphics, the voice
// engines and voices, the whisper model, and which optional keys it can see are set (names only, never values).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { findBrowser } from './lib/browser.mjs';
import { pickEncoder } from './lib/edit.mjs';
import { remotionState } from './lib/remotion.mjs';
import { findFfmpeg, findFfprobe } from './lib/tools.mjs';
import { run, systemVoices } from './lib/tts.mjs';
import { engines, voicesHome } from './lib/voices.mjs';
import { done, main, ROOT } from './lib/studio.mjs';

// The keys this action can see. ElevenLabs' and the images API's are reserved for their gated actions; the Setup page
// reads whether those services are connected from the app's setup.
const KEYS = ['PEXELS_API_KEY', 'PIXABAY_API_KEY', 'TTS_SERVER_URL'];

await main(async () => {
  const ffmpeg = findFfmpeg();
  const tools = { ffmpeg: { found: Boolean(ffmpeg), path: ffmpeg, version: null, captions: false, whisper: false, encoder: null } };
  if (ffmpeg) {
    const version = await run(ffmpeg, ['-hide_banner', '-version']).catch(() => '');
    tools.ffmpeg.version = /ffmpeg version (\S+)/.exec(version)?.[1] ?? null;
    const filters = await run(ffmpeg, ['-hide_banner', '-filters']).catch(() => '');
    tools.ffmpeg.captions = /\ssubtitles\s/.test(filters);
    tools.ffmpeg.whisper = /\swhisper\s/.test(filters);
    tools.ffmpeg.encoder = await pickEncoder(join(ROOT, 'renders', '.cache', 'encoder.json')).catch(() => 'libx264');
  }
  tools.ffprobe = { found: Boolean(findFfprobe()) };
  const browser = findBrowser();
  tools.browser = { found: Boolean(browser), path: browser, name: browser ? (/msedge/i.test(browser) ? 'Microsoft Edge' : /brave/i.test(browser) ? 'Brave' : /chrome/i.test(browser) ? 'Google Chrome' : 'Chromium') : null };
  const voiceEngines = await engines();
  const voices = await systemVoices(join(ROOT, 'renders', '.cache')).catch(() => []);
  // A whisper.cpp model (ggml-*.bin) for transcription, in the studio's voices folder.
  const whisperDir = join(voicesHome(), 'whisper');
  let whisperModel = null;
  try {
    whisperModel = readdirSync(whisperDir).find((f) => /^ggml-.*\.bin$/.test(f)) ?? null;
  } catch {
    whisperModel = null;
  }
  const keys = Object.fromEntries(KEYS.map((key) => [key, Boolean(process.env[key]) && !String(process.env[key]).startsWith('dev-placeholder-')]));
  const remotion = remotionState(ROOT);
  const blockers = [];
  if (!tools.ffmpeg.found) blockers.push('ffmpeg');
  if (!tools.browser.found) blockers.push('browser');
  const best = voiceEngines.find((e) => e.ready);
  done(
    blockers.length
      ? `Missing: ${blockers.join(' and ')}.`
      : `Ready: ffmpeg ${tools.ffmpeg.version ?? ''}, ${tools.browser.name}, ${best?.title ?? 'no voice'}, ${tools.ffmpeg.encoder === 'libx264' ? 'CPU encoding' : `GPU encoding (${tools.ffmpeg.encoder})`}.`,
    {
      tools,
      voices: { engines: voiceEngines, system: voices, home: voicesHome() },
      whisper: { filter: tools.ffmpeg.whisper, model: whisperModel, folder: whisperDir },
      keys,
      remotion: { installed: remotion.installed, version: remotion.version, skills: remotion.skills.length },
      blockers,
      platform: process.platform,
      runtime: { node: process.versions.node, electron: process.versions.electron ?? null, webSocket: typeof WebSocket === 'function' },
      checkedAt: new Date().toISOString(),
      voicesHomeExists: existsSync(voicesHome()),
    },
  );
});
