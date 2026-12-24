// Choose the voice (quick): says which action should voice a video, so a run uses ElevenLabs whenever it's connected
// and never falls back to this computer's voice without saying so. It never sees a key: the app only tells it whether
// ElevenLabs is connected. `node scripts/choose-voice.mjs <slug> [default|elevenlabs|this computer]`.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { connect } from './lib/services.mjs';
import { CLOUD_MODEL, CLOUD_VOICE, spokenText } from './lib/tts.mjs';
import { engines, pickEngine, voiceSettings } from './lib/voices.mjs';
import { arg, done, main, videoDir } from './lib/studio.mjs';

/** Which action voices the script. Pure, so the tests can check it. */
export function chooseVoice({ asked = 'default', engine = 'auto', connected = false }) {
  const wanted = asked !== 'default' ? asked : engine === 'elevenlabs' ? 'elevenlabs' : engine === 'auto' ? 'auto' : 'this computer';
  if (wanted === 'elevenlabs') return { action: 'voiceover-cloud', why: connected ? 'you chose ElevenLabs' : "you chose ElevenLabs (it isn't connected yet, so the app will ask for it)" };
  if (wanted === 'auto' && connected) return { action: 'voiceover-cloud', why: 'ElevenLabs is connected' };
  return { action: 'voiceover', why: wanted === 'auto' ? "ElevenLabs isn't connected" : "you chose this computer's voice" };
}

if (process.argv[1]?.endsWith('choose-voice.mjs')) {
  await main(async () => {
    const slug = arg(0);
    const settings = voiceSettings();
    // Without waiting: this only asks whether it's connected. Null outside Halfdesk.
    const connection = await connect('elevenlabs', { wait: false }).catch(() => null);
    const choice = chooseVoice({ asked: arg(1, 'default'), engine: settings.engine, connected: Boolean(connection) });
    const file = join(videoDir(slug), 'script.md');
    const characters = existsSync(file) ? spokenText(readFileSync(file, 'utf8')).length : 0;
    if (choice.action === 'voiceover-cloud') {
      const voice = settings.cloudVoice || CLOUD_VOICE;
      const model = settings.cloudModel || CLOUD_MODEL;
      const cost = ((characters / 1000) * 0.3).toFixed(2);
      return done(`Use the voiceover-cloud action: ${choice.why}. ${characters.toLocaleString('en-US')} characters, about $${cost}, with voice ${voice}${settings.cloudVoice ? '' : ' (no voice picked in Brand kit, so the studio default)'} on ${model}. It waits for the person's yes.`, { ...choice, voice, model, characters, connected: Boolean(connection) });
    }
    const engine = await pickEngine('auto', settings).catch(() => 'system');
    const title = (await engines(settings)).find((e) => e.id === engine)?.title ?? engine;
    done(`Use the voiceover action: ${choice.why}, so ${title} on this computer reads it.`, { ...choice, engine, characters, connected: Boolean(connection) });
  });
}
