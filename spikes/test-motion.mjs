// Spike: render two scenes at 16:9 and 9:16, time it, and check that a frame renders the same twice.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './lib/browser.mjs';
import { renderScene, sceneFrame } from './lib/motion.mjs';

const out = join(import.meta.dirname, 'out');
mkdirSync(out, { recursive: true });
const brand = { ink: '#101114', paper: '#f4f1ea', accent: '#ff5a1f' };
const browser = await launch();
console.log('browser:', browser.browser);
try {
  const sizes = [
    ['16x9', 1920, 1080],
    ['9x16', 1080, 1920],
  ];
  for (const [name, width, height] of sizes) {
    const title = await renderScene({
      browser, template: 'title', width, height, brand,
      props: { title: 'Cold brew at home, done right', subtitle: 'Three mistakes that make it bitter, and the fix for each' },
      out: join(out, `title-${name}.mp4`),
    });
    console.log(`title ${name}: ${title.frames} frames, ${title.msPerFrame.toFixed(1)} ms/frame`);
    const kinetic = await renderScene({
      browser, template: 'kinetic', width, height, brand,
      props: { text: 'Most people brew it too hot. Cold water pulls the sweet notes, not the bitter ones.', emphasis: ['hot', 'sweet'], duration: 5 },
      out: join(out, `kinetic-${name}.mp4`),
    });
    console.log(`kinetic ${name}: ${kinetic.frames} frames, ${kinetic.msPerFrame.toFixed(1)} ms/frame`);
    const a = await sceneFrame({ browser, template: 'title', width, height, brand, t: 0.4, props: { title: 'Cold brew at home, done right', subtitle: 'x' } });
    const b = await sceneFrame({ browser, template: 'title', width, height, brand, t: 0.4, props: { title: 'Cold brew at home, done right', subtitle: 'x' } });
    console.log(`same frame twice (${name}): ${Buffer.compare(a, b) === 0 ? 'identical' : 'DIFFERENT'}`);
    writeFileSync(join(out, `frame-${name}.png`), a);
  }
  const overlay = await renderScene({
    browser, template: 'title', width: 1920, height: 1080, brand, transparent: true,
    props: { title: 'Alpha overlay', subtitle: 'over footage' },
    out: join(out, 'overlay.mov'),
  });
  console.log(`alpha overlay: ${overlay.frames} frames, ${overlay.msPerFrame.toFixed(1)} ms/frame`);
} finally {
  await browser.close();
}
