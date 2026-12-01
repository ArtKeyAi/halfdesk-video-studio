// Spike: a contact sheet of every motion template at 16:9 and 9:16, from frames at a moment where each is complete.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './lib/browser.mjs';
import { sceneFrame } from './lib/motion.mjs';
import { ffmpeg } from './lib/edit.mjs';

const out = join(import.meta.dirname, 'out', 'templates');
mkdirSync(out, { recursive: true });
const brand = { ink: '#101114', paper: '#f4f1ea', accent: '#ff5a1f', name: 'Slow Coffee Club' };
const cases = [
  ['title', 2.0, { title: 'Cold brew at home, done right', subtitle: 'Three mistakes that make it bitter' }],
  ['kinetic', 1.6, { text: 'Most people brew it too hot.', emphasis: ['hot'], duration: 2 }],
  ['lower-third', 2.0, { name: 'Maya Torres', role: 'Head roaster, Slow Coffee Club' }],
  ['quote', 3.5, { quote: 'Good coffee is mostly patience and clean water.', by: 'Maya Torres' }],
  ['list', 6.5, { title: 'The fix', items: ['Coarse grind', 'Cold, filtered water', '14 hours in the fridge', 'Strain twice'] }],
  ['stat', 2.5, { value: '1:8', label: 'coffee to water, by weight', source: 'Our test kitchen, 2026' }],
  ['callout', 1.0, { text: 'Too hot' }],
  ['compare', 3.0, { left: 'Hot water, 4 hours', right: 'Cold water, 14 hours', leftLabel: 'Bitter', rightLabel: 'Sweet' }],
  ['end-screen', 2.0, { title: 'Next: the ratio that never fails', cta: 'Subscribe for part 2' }],
  ['intro', 1.4, {}],
];
const browser = await launch();
try {
  for (const [w, h, tag] of [[1920, 1080, '16x9'], [1080, 1920, '9x16']]) {
    const files = [];
    for (const [template, t, props] of cases) {
      const file = join(out, `${tag}-${template}.png`);
      const transparent = template === 'lower-third';
      writeFileSync(file, await sceneFrame({ browser, template, width: w, height: h, brand, t, props: transparent ? props : props }));
      files.push(file);
    }
    // A contact sheet, 5 across.
    const scale = tag === '16x9' ? 'scale=384:216' : 'scale=216:384';
    const inputs = files.flatMap((f) => ['-i', f]);
    const parts = files.map((_, i) => `[${i}:v]${scale}[s${i}]`).join(';');
    const row1 = files.slice(0, 5).map((_, i) => `[s${i}]`).join('') + 'hstack=5[r1]';
    const row2 = files.slice(5).map((_, i) => `[s${i + 5}]`).join('') + 'hstack=5[r2]';
    await ffmpeg([...inputs, '-filter_complex', `${parts};${row1};${row2};[r1][r2]vstack`, '-frames:v', '1', join(out, `sheet-${tag}.png`)]);
  }
} finally {
  await browser.close();
}
console.log('sheets written');
