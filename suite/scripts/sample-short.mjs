// Make a sample short: the onboarding's first win, with no agent. Writes a short script about the studio itself (no
// claims about anything else), voices it with the best local voice, storyboards it with motion scenes in the brand,
// and renders a 720p draft. `node scripts/sample-short.mjs`. Writes videos/sample-short/.
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeVideo } from './lib/compose.mjs';
import { acquire, startJob } from './lib/jobs.mjs';
import { speak, spokenText } from './lib/tts.mjs';
import { engineOptions, pickEngine, voiceSettings } from './lib/voices.mjs';
import { done, main, readJson, rel, ROOT, rowOf, upsert, writeJson } from './lib/studio.mjs';

await main(async () => {
  const slug = 'sample-short';
  const dir = join(ROOT, 'videos', slug);
  mkdirSync(join(dir, 'voice'), { recursive: true });
  const brand = readJson(join(ROOT, 'brand', 'brand.json'), {});
  const name = brand.name?.trim() || 'your channel';
  const lines = [
    `This short was made on your computer, for ${name}.`,
    'You bring the idea. The studio writes the script, voices it, and adds the captions.',
    'Then it edits the video, and makes the thumbnails.',
    'You check it, and you post it.',
  ];
  const script = `---\ntitle: Your first short\nformat: short\nseconds: 15\n---\n# Hook\n${lines[0]}\n\n# Body\n${lines[1]} ${lines[2]}\n\n# Close\n${lines[3]}\n`;
  writeFileSync(join(dir, 'script.md'), script);
  writeFileSync(join(dir, 'brief.md'), `---\ntitle: Your first short\n---\nA 15-second sample that shows the studio's own steps, in the brand kit's colours. No outside facts.\n`);
  const job = startJob({ kind: 'sample', video: slug, title: 'Your first short' });
  const release = await acquire('render', job);
  try {
    const settings = voiceSettings();
    const engine = await pickEngine('auto', settings);
    job.update(0.05, 'Voicing the script');
    const voice = await speak({ text: spokenText(script), engine, ...engineOptions(engine, settings), out: join(dir, 'voice', 'voiceover.wav'), workDir: join(dir, 'work', 'voice'), onProgress: (p) => job.update(0.05 + p * 0.15, 'Voicing the script') });
    writeJson(join(dir, 'voice', 'segments.json'), { engine, duration: voice.duration, createdAt: new Date().toISOString(), segments: voice.segments });
    writeJson(join(dir, 'scenes.json'), {
      version: 1,
      aspect: '9:16',
      intro: false,
      outro: false,
      captions: 'pop',
      music: { mood: 'light, calm', asset: null, volume: 0.12 },
      scenes: [
        { id: 'hook', say: lines[0], visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['your', 'computer'] } } },
        { id: 'steps', say: `${lines[1]} ${lines[2]}`, visual: { kind: 'motion', template: 'list', props: { title: 'The studio', items: ['Writes the script', 'Voices it', 'Adds captions', 'Edits the video'] } }, transition: 'fade' },
        { id: 'close', say: lines[3], visual: { kind: 'color', color: 'accent' }, overlay: { template: 'callout', props: { text: 'You post it' } }, captions: true, transition: 'fade' },
      ],
    });
    const out = join(dir, 'renders', 'sample-short-v1-9x16-draft.mp4');
    mkdirSync(join(dir, 'renders'), { recursive: true });
    const started = Date.now();
    const result = await composeVideo({ root: ROOT, dir, out, quality: 'draft', aspect: '9:16', onProgress: (p, s) => job.update(0.2 + p * 0.8, s) }).catch(async (error) => {
      if (!/ffmpeg failed|nvenc|qsv|amf|allocate memory|device/i.test(String(error?.message))) throw error;
      return composeVideo({ root: ROOT, dir, out, quality: 'draft', aspect: '9:16', encoder: 'libx264', onProgress: (p, s) => job.update(0.2 + p * 0.8, s) });
    });
    const seconds = Math.round((Date.now() - started) / 1000);
    const fields = { title: 'Your first short', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', status: 'ready', length: Math.round(result.duration), version: 1, render: rel(out), notes: 'Made by Make a sample short, with no agent.' };
    upsert('videos', slug, rowOf('videos', slug) ? fields : { slug, ...fields });
    upsert('renders', 'sample-short-v1-9x16-draft', { video: slug, version: 1, aspect: '9:16', quality: 'draft', file: rel(out), size: existsSync(out) ? statSync(out).size : 0, length: Math.round(result.duration * 10) / 10, encoder: result.encoder, seconds, status: 'done' });
    job.finish({ file: rel(out), length: result.duration });
    done(`Your first short is ready: ${result.duration.toFixed(0)} s, rendered in ${seconds} s with ${engine === 'system' ? 'the system voice' : engine}.`, { file: rel(out), length: result.duration, engine });
  } catch (error) {
    job.failed(error);
    throw error;
  } finally {
    release();
  }
});
