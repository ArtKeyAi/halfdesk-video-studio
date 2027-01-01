// Which voice engines this computer has, and which one a voiceover uses. Engines are programs the user installs
// (never bundled): Kokoro through sherpa-onnx's offline TTS, Piper, or a local speech server; the system voice
// (Windows SAPI, macOS say, Linux espeak-ng) needs nothing.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { ROOT, readJson, setting } from './studio.mjs';

const exe = process.platform === 'win32' ? '.exe' : '';

export function onPath(name) {
  for (const dir of (process.env.PATH ?? process.env.Path ?? '').split(delimiter)) {
    if (!dir) continue;
    for (const ext of process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : ['']) {
      const file = join(dir, name + ext);
      if (existsSync(file)) return file;
    }
  }
  return null;
}

/** Where the studio keeps voice models, outside the suite folder (they're hundreds of MB). */
export function voicesHome() {
  if (process.platform === 'win32') return join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'VideoStudio', 'voices');
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support', 'VideoStudio', 'voices');
  return join(process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share'), 'video-studio', 'voices');
}

/**
 * The brand kit's voice settings: { engine, voice, rate, kokoroDir, piperModel } for this computer's engines, and
 * { cloudVoice, cloudModel, pronunciations } for ElevenLabs. engine `auto` is ElevenLabs when it's connected, else the
 * best engine on this computer; `elevenlabs` is always ElevenLabs.
 */
export function voiceSettings() {
  const brand = readJson(join(ROOT, 'brand', 'brand.json'), {});
  return { engine: 'auto', voice: '', rate: 0, cloudVoice: '', cloudModel: '', pronunciations: {}, ...(brand.voice ?? {}) };
}

/** A Kokoro model folder: the setting, else the first folder under voicesHome()/kokoro with model.onnx. */
export function kokoroDir(settings = voiceSettings()) {
  const candidates = [];
  if (settings.kokoroDir) candidates.push(settings.kokoroDir);
  const base = join(voicesHome(), 'kokoro');
  candidates.push(base);
  try {
    for (const dir of readdirSync(base)) candidates.push(join(base, dir));
  } catch {
    // No models yet.
  }
  return candidates.find((dir) => existsSync(join(dir, 'model.onnx')) && existsSync(join(dir, 'voices.bin'))) ?? null;
}

/** Piper's voice models (.onnx with a .onnx.json beside it) under voicesHome()/piper, and the setting's. */
export function piperModels(settings = voiceSettings()) {
  const found = [];
  if (settings.piperModel && existsSync(settings.piperModel)) found.push(settings.piperModel);
  const base = join(voicesHome(), 'piper');
  try {
    for (const file of readdirSync(base)) if (file.endsWith('.onnx') && existsSync(join(base, `${file}.json`))) found.push(join(base, file));
  } catch {
    // None.
  }
  return [...new Set(found)];
}

export function sherpaTts() {
  return process.env.SHERPA_TTS_PATH || onPath('sherpa-onnx-offline-tts') || findIn(voicesHome(), `sherpa-onnx-offline-tts${exe}`);
}

export function piperProgram() {
  return process.env.PIPER_PATH || onPath('piper') || findIn(join(voicesHome(), 'piper'), `piper${exe}`);
}

/** A file somewhere up to three folders under `dir`. */
function findIn(dir, name, depth = 3) {
  if (depth < 0 || !existsSync(dir)) return null;
  const direct = join(dir, name);
  if (existsSync(direct)) return direct;
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const found = findIn(join(dir, entry.name), name, depth - 1);
      if (found) return found;
    }
  } catch {
    // Unreadable.
  }
  return null;
}

/** Each engine and whether it's ready here: { id, title, ready, detail }. */
export async function engines(settings = voiceSettings()) {
  const list = [];
  const server = setting('TTS_SERVER_URL');
  let serverReady = false;
  if (server) {
    try {
      const response = await fetch(`${server.replace(/\/+$/, '')}/models`, { signal: AbortSignal.timeout(2500) });
      serverReady = response.ok || response.status === 404;
    } catch {
      serverReady = false;
    }
  }
  list.push({ id: 'server', title: 'Local voice server', ready: serverReady, detail: server ? (serverReady ? server : `${server} doesn't answer`) : 'Not set up' });
  const sherpa = sherpaTts();
  const model = kokoroDir(settings);
  list.push({
    id: 'kokoro',
    title: 'Kokoro',
    ready: Boolean(sherpa && model),
    detail: !sherpa ? 'sherpa-onnx isn\'t installed' : !model ? 'No Kokoro model downloaded' : model,
  });
  const piper = piperProgram();
  const models = piperModels(settings);
  list.push({ id: 'piper', title: 'Piper', ready: Boolean(piper && models.length), detail: !piper ? 'Piper isn\'t installed' : models.length ? `${models.length} voice${models.length === 1 ? '' : 's'}` : 'No Piper voice downloaded' });
  const system = process.platform === 'win32' ? 'Windows voices' : process.platform === 'darwin' ? 'macOS voices' : 'espeak-ng';
  const systemReady = process.platform === 'linux' ? Boolean(onPath('espeak-ng')) : true;
  list.push({ id: 'system', title: system, ready: systemReady, detail: systemReady ? 'Built in' : 'espeak-ng isn\'t installed' });
  return list;
}

/** The engine a voiceover uses: the asked one, else the setting, else the best ready one. */
export async function pickEngine(asked, settings = voiceSettings()) {
  // This picks an engine on this computer. ElevenLabs is its own action (Studio voiceover), which waits for a yes.
  const local = settings.engine && !['auto', 'elevenlabs'].includes(settings.engine) ? settings.engine : null;
  const wanted = asked && asked !== 'auto' ? asked : local;
  const all = await engines(settings);
  if (wanted) {
    const engine = all.find((e) => e.id === wanted);
    if (!engine) throw new Error(`Unknown voice engine "${wanted}".`);
    if (!engine.ready) throw new Error(`${engine.title} isn't ready: ${engine.detail}. Setup shows how to install it, or choose another voice in Brand kit.`);
    return engine.id;
  }
  return (all.find((e) => e.ready) ?? all[all.length - 1]).id;
}

/** The options an engine needs from the settings. */
export function engineOptions(engine, settings = voiceSettings(), voice = '') {
  const chosen = voice || settings.voice || '';
  switch (engine) {
    case 'kokoro':
      return { voice: chosen || '3', modelDir: kokoroDir(settings), program: sherpaTts(), rate: settings.rate ?? 0 };
    case 'piper':
      return { voice: chosen && existsSync(chosen) ? chosen : piperModels(settings)[0], piper: piperProgram() };
    case 'server':
      return { voice: chosen || 'af_heart', rate: settings.rate ?? 0 };
    default:
      return { voice: chosen, rate: settings.rate ?? 0 };
  }
}
