// Choose the voice (quick): says which action should voice a video, so a run uses ElevenLabs whenever it's connected
// and never falls back to this computer's voice without saying so. It never sees a key: the app only tells it whether
// ElevenLabs is connected. `node scripts/choose-voice.mjs <slug> [default|elevenlabs|this computer] [voice] [model]`: the
// last two are an ElevenLabs voice and model for this video alone, by name or ID.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { costOf, resolveModel, resolveVoice, retiring, voiceLabel } from './lib/elevenlabs.mjs';
import { connect } from './lib/services.mjs';
import { spokenText } from './lib/tts.mjs';
import { engines, pickEngine, voiceSettings } from './lib/voices.mjs';
import { arg, done, main, readJson, videoDir } from './lib/studio.mjs';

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
      // This video's own voice and model, when its last take had them; else the Brand kit's.
      const last = readJson(join(videoDir(slug), 'voice', 'segments.json'), {}) ?? {};
      const own = last.engine === 'elevenlabs' && last.own ? last : {};
      const voice = arg(2) || !own.voice ? resolveVoice(arg(2), settings) : { id: own.voice, name: own.voiceName ?? '', picked: true };
      const model = resolveModel(arg(3) || own.model, settings);
      const cost = costOf(characters, model, voice);
      const old = retiring(voice.id);
      const notes = [
        voice.picked ? '' : "No voice is picked in Brand kit, so it's the studio's default.",
        old ? `ElevenLabs is retiring ${old.name} on ${old.on}: tell the person to pick another in Brand kit, such as ${old.instead}.` : '',
      ].filter(Boolean);
      return done(
        `Use the voiceover-cloud action with voice "${voiceLabel(voice)}" and model "${model.name}": ${choice.why}. ${characters.toLocaleString('en-US')} characters, about $${cost < 0.01 ? '0.01' : cost.toFixed(2)}. It waits for the person's yes.${notes.length ? ` ${notes.join(' ')}` : ''}`,
        { ...choice, voice: voiceLabel(voice), model: model.name, characters, cost: +cost.toFixed(3), notes, connected: Boolean(connection) },
      );
    }
    const engine = await pickEngine('auto', settings).catch(() => 'system');
    const title = (await engines(settings)).find((e) => e.id === engine)?.title ?? engine;
    done(`Use the voiceover action: ${choice.why}, so this computer reads it (${title}).`, { ...choice, engine, characters, connected: Boolean(connection) });
  });
}
