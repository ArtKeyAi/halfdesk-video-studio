// What the studio knows about ElevenLabs: its models and their prices, the voices that are ready to use, the stock
// voices it's retiring (elevenlabs.json, which the Brand kit page reads too), and the voices loaded from the person's
// own account (brand/elevenlabs-voices.json). Only Studio voiceover, the one gated action with the key, calls the
// functions here that make a request.
import { join } from 'node:path';
import { ROOT, readJson } from './studio.mjs';
import { voiceSettings } from './voices.mjs';

export const CATALOG = readJson(join(import.meta.dirname, 'elevenlabs.json'));
export const VOICES_FILE = join(ROOT, 'brand', 'elevenlabs-voices.json');

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const nameOf = (id, list) => list.find((v) => v.id === id)?.name ?? '';

/** Every voice the studio can name: the person's own, the library's they loaded, then the ready ones. */
export function knownVoices() {
  const loaded = readJson(VOICES_FILE, {}) ?? {};
  return [...(loaded.yours ?? []), ...(loaded.library ?? []), ...CATALOG.voices];
}

/**
 * The voice to read with: a voice ID, a name ("Elara"), or both as the approval card shows them
 * ("Elara - Crisp Pro Narrator (WQP7…)"). Empty is the Brand kit's, else the studio's default.
 */
export function resolveVoice(asked = '', settings = voiceSettings(), voices = knownVoices()) {
  const text = String(asked ?? '').trim();
  if (!text) {
    const id = String(settings.cloudVoice || CATALOG.voice);
    return { id, name: (settings.cloudVoice && settings.cloudVoiceName) || nameOf(id, voices), picked: Boolean(settings.cloudVoice) };
  }
  const both = /^(.*?)\s*\(([A-Za-z0-9]{16,40})\)$/.exec(text);
  if (both) return { id: both[2], name: both[1], picked: true };
  const first = (v) => v.name.split(/\s[-–—]\s/)[0];
  const found = voices.find((v) => v.id === text) ?? voices.find((v) => same(v.name, text)) ?? voices.find((v) => same(first(v), text));
  if (found) return { id: found.id, name: found.name, picked: true };
  if (/^[A-Za-z0-9]{16,40}$/.test(text)) return { id: text, name: '', picked: true };
  throw new Error(`There's no ElevenLabs voice called "${text}" here. Choose one in Brand kit, or give its voice ID.`);
}

/** The model to read with, by ID or name; empty is the Brand kit's, else Eleven v4. An ID the studio doesn't know is used as it is. */
export function resolveModel(asked = '', settings = voiceSettings()) {
  const text = String(asked ?? '').trim() || settings.cloudModel || CATALOG.model;
  return CATALOG.models.find((m) => same(m.id, text) || same(m.name, text)) ?? { id: text, name: text, price: null, characters: 4_500 };
}

/** A voice as the approval card shows it, and as resolveVoice reads it back. */
export const voiceLabel = ({ id, name }) => (name ? `${name} (${id})` : id);

/** What a script costs, in dollars: ElevenLabs' list price, times the voice's own rate when its maker set one. */
export function costOf(characters, model, voice, voices = knownVoices()) {
  const rate = voices.find((v) => v.id === voice.id)?.rate ?? 1;
  return (characters / 1000) * (model.price ?? CATALOG.models[0].price) * rate;
}

/** The stock voice ElevenLabs is retiring, with a lasting one to use instead; null for any other voice. */
export function retiring(id) {
  const old = CATALOG.retiring.voices.find((v) => v.id === id);
  return old ? { name: old.name, on: CATALOG.retiring.on, instead: nameOf(old.use, CATALOG.voices) } : null;
}

export const apiBase = () => (process.env.STUDIO_API_BASE ? `${process.env.STUDIO_API_BASE.replace(/\/+$/, '')}/api.elevenlabs.io` : 'https://api.elevenlabs.io');

/** ElevenLabs' refusal in plain words, with what to do about it. `code` is its own error code. */
export function refusal(status, body, { voice, model, to = 'make speech' } = {}) {
  let detail = body;
  try {
    detail = JSON.parse(body).detail ?? body;
  } catch {
    // Not JSON: kept as it is.
  }
  const code = String(detail?.code ?? detail?.status ?? '');
  const said = (typeof detail === 'string' ? detail : (detail?.message ?? JSON.stringify(detail))).slice(0, 220);
  const all = `${code} ${detail?.status ?? ''} ${said}`;
  const text = (() => {
    if (/missing_permissions|insufficient_permissions/.test(all)) return `Your ElevenLabs API key isn't allowed to ${to}. In ElevenLabs, open Developers, then API keys, and allow it for this key.`;
    if (status === 401) return 'ElevenLabs refused the API key. Check it in Connect.';
    if (/unsupported_model|model_not_found|model_access_denied/.test(all)) return `ElevenLabs can't read a script with ${model?.name ?? 'this model'}. Choose Eleven v4 in Brand kit.`;
    if (/library voice|free (user|tier|plan)|subscription_required|feature_not_available/i.test(all)) return `ElevenLabs needs a paid plan for the voice ${voice?.name || voice?.id}: its library voices don't work with a free plan's API key. Choose a voice of your own in Brand kit, or upgrade there.`;
    if (/quota|credits/i.test(all)) return 'Your ElevenLabs plan has no credits left for this script.';
    if (voice && (status === 404 || /voice_not_found|voice_access_denied/.test(all))) {
      const old = retiring(voice.id);
      if (old) return `ElevenLabs no longer offers its stock voice ${old.name}. Choose another in Brand kit, such as ${old.instead}.`;
      return `ElevenLabs doesn't know the voice ${voice.name ? `${voice.name} (${voice.id})` : voice.id}. Choose another in Brand kit.`;
    }
    return `ElevenLabs answered ${status}: ${said}`;
  })();
  return Object.assign(new Error(text), { code: /unsupported_model/.test(all) ? 'unsupported_model' : code, status });
}

async function get(path, key) {
  const response = await fetch(`${apiBase()}${path}`, { headers: { 'xi-api-key': key } });
  if (!response.ok) throw refusal(response.status, await response.text(), { to: 'list voices (Voices: Read)' });
  return response.json();
}

const short = (text) => {
  const line = String(text ?? '').replace(/\s+/g, ' ').trim();
  return line.length > 160 ? `${line.slice(0, 157).trimEnd()}…` : line;
};
const drop = (fields) => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined && value !== null && value !== ''));

/** A voice of the account's own list (GET /v2/voices), or of the library's (GET /v1/shared-voices), as the picker keeps it. */
export function voiceEntry(v) {
  const labels = v.labels ?? v;
  const rate = v.rate ?? v.sharing?.rate;
  return drop({
    id: v.voice_id,
    name: String(v.name ?? v.voice_id).replace(/\s+/g, ' ').trim(),
    about: short(v.description),
    gender: labels.gender,
    age: labels.age,
    accent: labels.accent,
    language: labels.language,
    use: labels.use_case,
    made: v.category,
    sample: /^https:\/\//.test(v.preview_url ?? '') ? v.preview_url : undefined,
    rate: rate > 1 ? rate : undefined,
  });
}

const USES = ['narrative_story', 'social_media', 'informative_educational', 'advertisement', 'conversational'];

/**
 * The account's own voices, and the library's most used English ones for narration, with their samples. Reading these
 * lists is free. Without the library (a request failed) the person's own still come back.
 */
export async function loadVoices(key, onProgress) {
  const yours = [];
  let token = '';
  for (let page = 0; page < 5; page++) {
    const body = await get(`/v2/voices?page_size=100&voice_type=non-default&include_total_count=false${token ? `&next_page_token=${encodeURIComponent(token)}` : ''}`, key);
    yours.push(...(body.voices ?? []).filter((v) => v.category !== 'premade').map(voiceEntry));
    token = body.has_more ? body.next_page_token : '';
    if (!token) break;
  }
  onProgress?.(0.4, `${yours.length} of your own`);
  const shared = (query) => get(`/v1/shared-voices?${query}`, key).then((body) => body.voices ?? [], () => null);
  const popular = await Promise.all(USES.map((use) => shared(`page_size=60&language=en&sort=trending&include_custom_rates=false&include_live_moderated=false&use_cases=${use}`)));
  onProgress?.(0.7, 'The voice library');
  // The ready voices by name, for their samples, a few at a time.
  const ready = [];
  for (let i = 0; i < CATALOG.voices.length; i += 5) {
    ready.push(...(await Promise.all(CATALOG.voices.slice(i, i + 5).map(async (v) => (await shared(`page_size=20&search=${encodeURIComponent(v.name.split(' - ')[0])}`))?.find((s) => s.voice_id === v.id)))));
  }
  const seen = new Set(yours.map((v) => v.id));
  const library = [...ready, ...popular.flatMap((list) => list ?? [])].filter((v) => v && !seen.has(v.voice_id) && seen.add(v.voice_id)).map(voiceEntry);
  return { yours, library, partial: popular.every((list) => list === null) };
}
