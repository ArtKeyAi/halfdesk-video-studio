// Capture a page: takes a sharp picture of a public web page for a video, with where its words sit, so the storyboard
// can point at them. No sign-in, no clicks, a fresh browser each time. It also saves the page's own big pictures (a product's
// screenshots), and fills the storyboard's screenshot scenes of that page. `node scripts/capture-page.mjs <slug> <url> [title]`.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { probe } from './lib/edit.mjs';
import { capturePage } from './lib/pages.mjs';
import { fillScenes, shotId, shotRow, siteOf } from './lib/shots.mjs';
import { arg, done, main, readJson, rel, rowOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

/** The texts worth pointing at, for the run to choose from: headings, buttons and links first, no repeats. */
export function landmarks(boxes, most = 40) {
  const rank = (tag) => (/^h[1-3]$/.test(tag) ? 0 : /^(button|summary)$/.test(tag) ? 1 : tag === 'a' ? 2 : /^(li|code|strong|th|dt)$/.test(tag) ? 3 : 4);
  const seen = new Set();
  return [...boxes]
    .filter((b) => b.text.length <= 90 && !seen.has(b.text.toLowerCase()) && seen.add(b.text.toLowerCase()))
    .sort((a, b) => rank(a.tag) - rank(b.tag) || a.y - b.y)
    .slice(0, most)
    .sort((a, b) => a.y - b.y)
    .map((b) => b.text);
}

if (process.argv[1]?.endsWith('capture-page.mjs')) {
  await main(async () => {
    const slug = arg(0);
    const dir = videoDir(slug);
    const storyboard = readJson(join(dir, 'scenes.json'), null);
    const aspect = storyboard?.aspect ?? rowOf('videos', slug)?.aspect ?? '9:16';
    const page = await capturePage(arg(1), { aspect });
    const media = join(dir, 'media');
    mkdirSync(media, { recursive: true });
    const site = siteOf(page.url).replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    const taken = new Set(readdirSync(media));
    let n = 1;
    while (taken.has(`page-${site}-${String(n).padStart(2, '0')}.png`)) n += 1;
    const file = join(media, `page-${site}-${String(n).padStart(2, '0')}.png`);
    writeFileSync(file, page.image);
    const capturedAt = new Date().toISOString();
    const title = arg(2) || page.title;
    writeJson(file.replace(/\.png$/, '.json'), { url: page.url, title, w: page.w, h: page.h, capturedAt, boxes: page.boxes });
    const path = rel(file);
    const id = shotId(slug, path);
    upsert('assets', id, shotRow({ slug, path, url: page.url, title, capturedAt, width: page.w, height: page.h }));
    // The page's own big pictures, such as a product's screenshots, at full size: usually the best thing to show.
    const pictures = [];
    for (const picture of page.pictures) {
      const own = file.replace(/\.png$/, `-picture-${pictures.length + 1}.${picture.type}`);
      writeFileSync(own, picture.data);
      const facts = await probe(own).catch(() => null);
      if (!facts || facts.width < 800) {
        rmSync(own, { force: true });
        continue;
      }
      const at = rel(own);
      const alt = picture.alt || `Picture ${pictures.length + 1} on ${siteOf(page.url)}`;
      upsert('assets', shotId(slug, at), shotRow({ slug, path: at, url: page.url, title: alt, capturedAt, width: facts.width, height: facts.height }));
      pictures.push({ path: at, title: alt, w: facts.width, h: facts.height });
    }
    const filled = storyboard ? fillScenes(storyboard, { path, url: page.url, credit: siteOf(page.url) }) : [];
    if (filled.length) writeJson(join(dir, 'scenes.json'), storyboard);
    const words = landmarks(page.boxes);
    done(`Captured ${siteOf(page.url)} as ${path}. On it: ${words.slice(0, 24).join(' · ')}${pictures.length ? `. Its own pictures: ${pictures.map((p) => `${p.path} (${p.title.slice(0, 90)})`).join('; ')}` : ''}`, { pictures, id, path, url: page.url, title, width: page.w, height: page.h, landmarks: words, filled, cut: page.cut });
  });
}
