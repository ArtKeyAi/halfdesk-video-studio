// The one-take ElevenLabs voice: what's sent, how its character times become the script's words, and which action a run
// picks; the voice and model by name, what they cost, and what a refusal says. No service is called.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseVoice } from '../suite/scripts/choose-voice.mjs';
import { CATALOG, costOf, refusal, resolveModel, resolveVoice, retiring, voiceLabel } from '../suite/scripts/lib/elevenlabs.mjs';
import { splitSentences, takeText, timeWords } from '../suite/scripts/lib/tts.mjs';

const script = "Halfdesk turned this into a desk. It's free.\n\nHalfdesk's page, then one click.";

/** An alignment like ElevenLabs': one entry a character, each a tenth of a second. */
const align = (text: string) => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => i / 10),
  character_end_times_seconds: [...text].map((_, i) => (i + 1) / 10),
});

test('the whole script is one text, with a longer breath between paragraphs', () => {
  const { text } = takeText(splitSentences(script));
  assert.equal(text, script);
});

test('a pronunciation is spoken, and the captions keep the written word', () => {
  const sentences = splitSentences(script);
  const { text, marks } = takeText(sentences, { Halfdesk: 'half desk' });
  assert.equal(text, "half desk turned this into a desk. It's free.\n\nhalf desk's page, then one click.");
  const words = timeWords(marks, align(text));
  assert.deepEqual(words?.map((list) => list.map((w) => w.text)), sentences.map((s) => s.text.split(' ')));
  // "Halfdesk" covers both spoken words: 9 characters.
  assert.deepEqual(words?.[0]?.[0], { text: 'Halfdesk', start: 0, end: 0.9 });
  assert.equal(words?.[0]?.[1]?.start, 1);
});

test('no alignment gives no times, so the words are spread instead', () => {
  assert.equal(timeWords(takeText(splitSentences(script)).marks, null), null);
});

test('a run uses ElevenLabs whenever it is connected', () => {
  assert.equal(chooseVoice({ connected: true }).action, 'voiceover-cloud');
  assert.equal(chooseVoice({ connected: false }).action, 'voiceover');
  assert.equal(chooseVoice({ connected: true, engine: 'system' }).action, 'voiceover');
  assert.equal(chooseVoice({ connected: true, engine: 'system', asked: 'elevenlabs' }).action, 'voiceover-cloud');
  assert.equal(chooseVoice({ connected: true, asked: 'this computer' }).action, 'voiceover');
  assert.equal(chooseVoice({ connected: false, engine: 'elevenlabs' }).action, 'voiceover-cloud');
});

const loaded = [
  { id: 'sinkOwnVoice00000001', name: 'Studio Sam' },
  { id: 'dearVoice00000000009', name: 'Mara - Calm Explainer', rate: 2 },
  ...CATALOG.voices,
];

test('Eleven v4 is the model unless another is chosen, by name or ID', () => {
  assert.equal(resolveModel('', {}).id, 'eleven_v4');
  assert.equal(resolveModel('', { cloudModel: 'eleven_v3' }).id, 'eleven_v3');
  assert.equal(resolveModel('eleven V4', { cloudModel: 'eleven_v3' }).id, 'eleven_v4');
  assert.equal(resolveModel('Flash v2.5', {}).id, 'eleven_flash_v2_5');
  // A model newer than this suite goes through as it is.
  assert.equal(resolveModel('eleven_v5', {}).id, 'eleven_v5');
});

test('a voice is found by its name, its ID, or both as the approval card shows them', () => {
  const settings = { cloudVoice: 'sinkOwnVoice00000001', cloudVoiceName: 'Studio Sam' };
  assert.deepEqual(resolveVoice('', settings, loaded), { id: 'sinkOwnVoice00000001', name: 'Studio Sam', picked: true });
  assert.deepEqual(resolveVoice('', {}, loaded), { id: CATALOG.voice, name: 'Elara - Crisp Pro Narrator', picked: false });
  assert.equal(resolveVoice('mara', settings, loaded).id, 'dearVoice00000000009');
  assert.equal(resolveVoice('STUDIO sam', {}, loaded).id, 'sinkOwnVoice00000001');
  for (const voice of loaded) assert.equal(resolveVoice(voiceLabel(voice), settings, loaded).id, voice.id);
  assert.equal(resolveVoice('AbCdEfGhIjKlMnOpQrSt', {}, loaded).id, 'AbCdEfGhIjKlMnOpQrSt');
  assert.throws(() => resolveVoice('Nobody Here', {}, loaded), /no ElevenLabs voice called "Nobody Here"/);
});

test('the cost follows the model, and a voice with its own rate', () => {
  const plain = { id: 'sinkOwnVoice00000001' };
  assert.equal(costOf(1000, resolveModel('', {}), plain, loaded), 0.08);
  assert.equal(costOf(1000, resolveModel('Flash v2.5', {}), plain, loaded), 0.04);
  assert.equal(costOf(1000, resolveModel('', {}), { id: 'dearVoice00000000009' }, loaded), 0.16);
});

test('no voice the studio offers is one ElevenLabs is retiring, and each retiring one has a lasting stand-in', () => {
  const lasting = new Set(CATALOG.voices.map((v: { id: string }) => v.id));
  assert.equal(lasting.size, CATALOG.voices.length);
  assert.ok(lasting.has(CATALOG.voice));
  assert.equal(CATALOG.model, CATALOG.models[0].id);
  for (const old of CATALOG.retiring.voices) {
    assert.ok(!lasting.has(old.id), old.name);
    assert.ok(retiring(old.id)?.instead, old.name);
  }
  assert.equal(retiring(CATALOG.voice), null);
});

test("a refusal says what to do, not ElevenLabs' code", () => {
  const body = (code: string, message = 'x') => JSON.stringify({ detail: { code, message } });
  const voice = { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel' };
  assert.match(refusal(401, body('invalid_api_key')).message, /refused the API key/);
  assert.match(refusal(401, JSON.stringify({ detail: { status: 'missing_permissions', message: 'x' } }), { to: 'list voices' }).message, /isn't allowed to list voices/);
  assert.match(refusal(404, body('voice_not_found'), { voice }).message, /no longer offers its stock voice Rachel.*Elara/);
  assert.match(refusal(402, body('payment_required', 'Free users cannot use library voices via the API.'), { voice }).message, /paid plan/);
  assert.match(refusal(402, body('insufficient_credits')).message, /no credits left/);
  assert.equal(refusal(400, body('unsupported_model')).code, 'unsupported_model');
  assert.match(refusal(500, 'down').message, /answered 500: down/);
});
