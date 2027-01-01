// Preview brand: renders the brand's intro and end screen as short clips, and a still of each motion template, in the
// brand kit's colours, font and logo, into brand/previews/. In the editorial look with Remotion installed, the stills are
// drawn by the same scenes a video uses. `node scripts/preview-brand.mjs`.
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/browser.mjs';
import { loadBrand } from './lib/compose.mjs';
import { bundleVideo, remotionState, renderStills, stageVideo, timeline } from './lib/remotion.mjs';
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

/** The editorial look's scenes, each with a line said over it, so marks and counters land. */
const PAGES = [
  { id: 'title', say: 'A title that lands', visual: { kind: 'motion', template: 'title', props: { title: 'A title that lands', subtitle: 'And the line under it' } } },
  { id: 'kinetic', say: 'Words turn to ink as they are said.', visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['ink'] } } },
  { id: 'colour-field', say: 'The turn', field: 'accent', visual: { kind: 'motion', template: 'callout', props: { text: 'The turn' } } },
  { id: 'stat', say: 'One number that matters', visual: { kind: 'motion', template: 'stat', props: { value: '14 h', label: 'one number that matters', source: 'Where it comes from' } } },
  { id: 'list', say: 'First, this. Then that. Last, the payoff.', visual: { kind: 'motion', template: 'list', props: { title: 'Three steps', items: ['First, this', 'Then that', 'Last, the payoff'] } } },
  { id: 'compare', say: 'Before and after', visual: { kind: 'motion', template: 'compare', props: { left: 'Before', right: 'After', leftLabel: 'This', rightLabel: 'That' } } },
  { id: 'terminal', say: 'A real command', visual: { kind: 'motion', template: 'terminal', props: { command: 'npm run build', output: ['Done in 2.1 s'] } } },
  { id: 'card', say: 'Something to save', visual: { kind: 'motion', template: 'card', props: { title: 'Save this', lines: ['The first step', 'The second step', 'The third step'] } } },
  { id: 'quote', say: 'A real line from a real person.', visual: { kind: 'motion', template: 'quote', props: { quote: 'A real line from a real person.', by: 'Who said it' } } },
  { id: 'end-screen', say: 'Save this for later', visual: { kind: 'motion', template: 'end-screen', props: { title: 'What it was about', cta: 'Save this', line: 'for later' } } },
];

async function editorialPreviews(brand, out) {
  const seconds = 4;
  let start = 0;
  const scenes = PAGES.map((page) => {
    const said = page.say.split(' ');
    const words = said.map((text, i) => ({ text, start: start + 0.2 + (i * 2.2) / said.length, end: start + 0.2 + ((i + 1) * 2.2) / said.length }));
    const scene = { ...page, voiced: true, start, end: start + seconds, words };
    start += seconds;
    return scene;
  });
  const plan = timeline({ scenes, words: scenes.flatMap((s) => s.words) });
  const work = join(ROOT, 'renders', '.cache', 'brand-preview');
  mkdirSync(work, { recursive: true });
  const staged = await stageVideo({ root: ROOT, dir: work, slug: 'brand-preview', title: brand.name, brand, plan, width: 1080, height: 1920, own: null });
  const serveUrl = await bundleVideo({ root: ROOT, staged });
  const frames = plan.beats.map((b) => b.from + Math.round(b.frames * 0.85));
  const stills = await renderStills({ root: ROOT, serveUrl, frames, dir: join(work, 'stills'), scale: 0.4 });
  return stills.map((file, i) => {
    const to = join(out, `${String(i + 1).padStart(2, '0')}-${PAGES[i].id}.png`);
    copyFileSync(file, to);
    return rel(to);
  });
}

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
  // This action's own earlier previews: the other look's would mislead.
  for (const name of readdirSync(out)) if (/\.png$|^(intro|end-screen)\.mp4$/.test(name)) rmSync(join(out, name), { force: true });
  if (brand.look !== 'classic' && remotionState(ROOT).installed) {
    const files = await editorialPreviews(brand, out);
    return done(`Previewed the look: ${files.length} kinds of scene, as your videos draw them.`, { files, version: Date.now() });
  }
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
