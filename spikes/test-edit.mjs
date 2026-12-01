// Spike: a 9:16 short from the voice spike: a title motion scene, a photo with a push-in, kinetic words synced to the
// voice, a colour card; xfade transitions; voice; a test-tone music bed ducked under it; pop captions; a logo.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './lib/browser.mjs';
import { renderScene, sceneFrame } from './lib/motion.mjs';
import { ffmpeg, pickEncoder, probe, renderEdit } from './lib/edit.mjs';

const out = join(import.meta.dirname, 'out');
const work = join(out, 'edit-work');
mkdirSync(work, { recursive: true });
const voice = JSON.parse(readFileSync(join(out, 'voice.json'), 'utf8'));
const [W, H, fps] = [1080, 1920, 30];
const brand = { ink: '#101114', paper: '#f4f1ea', accent: '#ff5a1f' };

// A stand-in photo and logo, drawn by the motion engine; a stand-in music bed from ffmpeg's tone generator.
const browser = await launch();
try {
  writeFileSync(join(work, 'photo.png'), await sceneFrame({ browser, template: 'title', width: 1600, height: 1600, brand: { ...brand, ink: '#3a4a3f' }, t: 2, props: { title: 'Photo', exit: false } }));
  writeFileSync(join(work, 'logo.png'), await sceneFrame({ browser, template: 'title', width: 400, height: 200, brand, t: 2, props: { title: 'LOGO', exit: false } }));
  const seg = voice.segments;
  const title = await renderScene({ browser, template: 'title', width: W, height: H, fps, brand, props: { title: 'Cold brew, minus the bitter', hold: 0.6 }, out: join(work, 'm-title.mp4') });
  const kineticWords = seg[2].words.concat(seg[3].words).map((w) => ({ text: w.text, start: w.start - seg[2].start }));
  const kinetic = await renderScene({ browser, template: 'kinetic', width: W, height: H, fps, brand, props: { words: kineticWords, emphasis: ['cold', '14', 'twice'], duration: seg[3].end - seg[2].start + 0.3 }, out: join(work, 'm-kinetic.mp4') });
  console.log(`motion: title ${title.duration.toFixed(2)} s, kinetic ${kinetic.duration.toFixed(2)} s`);
} finally {
  await browser.close();
}
await ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=220:duration=20', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=20', '-filter_complex', 'amix=inputs=2,volume=0.6', 'music.wav'], { cwd: work });

const seg = voice.segments;
const intro = 1.2; // the title plays before the voice starts
const edit = {
  width: W,
  height: H,
  fps,
  quality: 'draft',
  encoder: await pickEncoder(join(work, 'encoder.json')),
  scenes: [
    { type: 'motion', file: join(work, 'm-title.mp4'), duration: intro + seg[0].start + 0.2 },
    { type: 'image', file: join(work, 'photo.png'), duration: seg[2].start - seg[0].start - 0.2, transition: { type: 'fade', duration: 0.35 } },
    { type: 'motion', file: join(work, 'm-kinetic.mp4'), duration: seg[3].end - seg[2].start, transition: { type: 'slideup', duration: 0.3 } },
    { type: 'color', color: '#ff5a1f', duration: 1.0, transition: { type: 'fade', duration: 0.3 } },
  ],
  voice: join(out, 'voice.wav'),
  voiceOffset: intro,
  music: { file: join(work, 'music.wav'), volume: 0.25 },
  logo: { file: join(work, 'logo.png'), position: 'top-right', size: 0.18 },
};
// Captions shifted by the intro.
const ass = readFileSync(join(out, 'captions-pop.ass'), 'utf8').replace(/Dialogue: (\d+),([\d:.]+),([\d:.]+),/g, (_, layer, a, b) => {
  const shift = (t) => {
    const [h, m, s] = t.split(':').map(Number);
    const total = h * 3600 + m * 60 + s + intro;
    const cs = Math.round(total * 100);
    return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
  };
  return `Dialogue: ${layer},${shift(a)},${shift(b)},`;
});
writeFileSync(join(work, 'captions-shifted.ass'), ass);
edit.captions = join(work, 'captions-shifted.ass');
const started = Date.now();
let last = -1;
const result = await renderEdit(edit, {
  work,
  out: join(out, 'short.mp4'),
  onProgress: (p, stage) => {
    const pct = Math.floor(p * 10) * 10;
    if (pct !== last) {
      last = pct;
      console.log(`  ${pct}% ${stage}`);
    }
  },
});
const facts = await probe(join(out, 'short.mp4'));
console.log(`rendered ${facts.duration.toFixed(2)} s (planned ${result.duration.toFixed(2)}) ${facts.width}x${facts.height}, audio ${facts.audio}, encoder ${result.encoder}, in ${((Date.now() - started) / 1000).toFixed(1)} s`);
