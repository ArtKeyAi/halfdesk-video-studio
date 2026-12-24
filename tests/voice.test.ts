// The one-take ElevenLabs voice: what's sent, how its character times become the script's words, and which action a run
// picks. No service is called.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseVoice } from '../suite/scripts/choose-voice.mjs';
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
