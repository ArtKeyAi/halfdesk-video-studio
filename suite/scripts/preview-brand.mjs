// Preview brand: renders the brand's intro and end screen as short clips, and a still of each motion template, in the
// brand kit's colours, font and logo, into brand/previews/. `node scripts/preview-brand.mjs`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/browser.mjs';
import { loadBrand } from './lib/compose.mjs';
import { renderScene, sceneFrame } from './lib/motion.mjs';
import { done, main, rel, ROOT } from './lib/studio.mjs';

const STILLS = [
  ['title', 2.0, { title: 'A title that lands', subtitle: 'And the line under it' }],
  ['kinetic', 1.2, { text: 'Words that land on the beat.', emphasis: ['beat'], duration: 1.6 }],
  ['lower-third', 1.5, { name: 'Your name', role: 'What you do' }],
  ['stat', 2.4, { value: '1:8', label: 'one number that matters', source: 'Where it comes from' }],
  ['list', 4.8, { title: 'Three steps', items: ['First, this', 'Then that', 'Last, the payoff'] }],
  ['quote', 3.5, { quote: 'A real line from a real person.', by: 'Who said it' }],
  ['compare', 3.0, { left: 'Before', right: 'After', leftLabel: 'This', rightLabel: 'That' }],
  ['callout', 1.0, { text: 'One word' }],
  ['end-screen', 2.0, { title: 'Watch this next', cta: 'Subscribe for more', seconds: 4 }],
];

await main(async () => {
  const brand = loadBrand(ROOT);
  const stage = {
    ...brand.colors,
    name: brand.name,
    ...(brand.font ? { font: `'${brand.font}', 'Segoe UI', Arial, sans-serif` } : {}),
    ...(brand.logo ? { logoUrl: pathToFileURL(brand.logo).href } : {}),
  };
  const out = join(ROOT, 'brand', 'previews');
  mkdirSync(out, { recursive: true });
  const browser = await launch();
  const files = [];
  try {
    for (const [template, t, props] of STILLS) {
      const file = join(out, `${template}.png`);
      writeFileSync(file, await sceneFrame({ browser, template, props, width: 1280, height: 720, brand: stage, t }));
      files.push(rel(file));
    }
    const intro = join(out, 'intro.mp4');
    await renderScene({ browser, template: 'intro', props: { name: brand.name || 'Your channel', seconds: brand.intro?.seconds ?? 2.6 }, width: 1280, height: 720, fps: 30, brand: stage, out: intro });
    const outro = join(out, 'end-screen.mp4');
    await renderScene({ browser, template: 'end-screen', props: { title: brand.outro?.title || 'Watch this next', cta: brand.outro?.cta || 'Subscribe for more', seconds: 4 }, width: 1280, height: 720, fps: 30, brand: stage, out: outro });
    files.push(rel(intro), rel(outro));
  } finally {
    await browser.close();
  }
  done(`Previewed the brand: the intro, the end screen and ${STILLS.length} templates.`, { files, version: Date.now() });
});
