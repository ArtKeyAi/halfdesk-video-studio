// Make thumbnails: renders each thumbnail variant in videos/<slug>/thumbnails.json (or three from the title) over a
// frame of the latest render, a stock photo or the brand colours, and scores how each reads on a phone: the text's
// height at phone size, its contrast with what's behind it, its word count, and whether it clears the timestamp
// corner. Writes thumbnails/<n>.png and a phone-size preview. `node scripts/thumbnail.mjs <slug>`.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/browser.mjs';
import { loadBrand, placeScenes } from './lib/compose.mjs';
import { ffmpeg, probe } from './lib/edit.mjs';
import { STAGE } from './lib/motion.mjs';
import { ffmpegPath } from './lib/tools.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, upsert, videoDir } from './lib/studio.mjs';

/** The average colour of a region of an image, from ffmpeg: [r, g, b]. */
function averageColour(file, { x, y, w, h }) {
  return new Promise((resolve) => {
    const crop = `crop=${Math.max(2, Math.round(w))}:${Math.max(2, Math.round(h))}:${Math.max(0, Math.round(x))}:${Math.max(0, Math.round(y))},scale=1:1:flags=area`;
    const child = spawn(ffmpegPath(), ['-hide_banner', '-loglevel', 'error', '-i', file, '-vf', crop, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { windowsHide: true });
    const chunks = [];
    child.stdout.on('data', (c) => chunks.push(c));
    child.once('close', () => {
      const data = Buffer.concat(chunks);
      resolve(data.length >= 3 ? [data[0], data[1], data[2]] : [0, 0, 0]);
    });
    child.once('error', () => resolve([0, 0, 0]));
  });
}

const luminance = ([r, g, b]) => {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const rgbOf = (css) => (/rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css) ?? [0, 255, 255, 255]).slice(1, 4).map(Number);

/** The part of a picture (w:h = `aspect`) to show around a box, wide enough to say what it is. Pure. */
export function cropAround({ width, height }, box, aspect) {
  const whole = Math.min(width, height * aspect);
  const w = Math.round(Math.min(whole, box ? Math.max(box.w * 2.2, width * 0.55) : whole));
  const h = Math.round(Math.min(height, w / aspect));
  const at = (middle, size, limit) => Math.round(Math.max(0, Math.min(limit - size, middle - size / 2)));
  return { x: at(box ? box.x + box.w / 2 : width / 2, w, width), y: box ? at(box.y + box.h / 2, h, height) : 0, w, h };
}

/** The phone width each shape is usually seen at: a feed card for 16:9, a profile grid tile for 9:16. */
const PHONE = { '16:9': 246, '9:16': 120, '1:1': 160 };

if (process.argv[1]?.endsWith('thumbnail.mjs')) await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const row = rowOf('videos', slug);
  const aspect = readJson(join(dir, 'scenes.json'), {})?.aspect ?? row?.aspect ?? '16:9';
  const [width, height] = aspect === '9:16' ? [1080, 1920] : aspect === '1:1' ? [1080, 1080] : [1280, 720];
  let variants = readJson(join(dir, 'thumbnails.json'), null);
  if (!Array.isArray(variants) || variants.length === 0) {
    const words = (row?.title ?? slug.replace(/-/g, ' ')).split(/\s+/).slice(0, 4).join(' ');
    variants = [
      { text: words, layout: 'left', image: 'frame' },
      { text: words, layout: 'center', image: 'frame' },
      { text: words, layout: 'right', image: 'brand' },
    ];
  }
  variants = variants.slice(0, 8);
  const brand = loadBrand(ROOT);
  const editorial = brand.look !== 'classic';
  const stage = { ...brand.colors, look: brand.look, ...(brand.logo ? { logoUrl: pathToFileURL(brand.logo).href } : {}), ...(brand.font ? { font: `'${brand.font}', 'Segoe UI', Arial, sans-serif` } : {}) };
  const out = join(dir, 'thumbnails');
  mkdirSync(out, { recursive: true });
  // Backgrounds: a frame from the latest render (a third of the way in), or the video's first photo.
  const render = row?.render && existsSync(join(ROOT, row.render)) ? join(ROOT, row.render) : null;
  // A frame from the middle of a footage or photo scene: a frame of a text scene behind the words reads as noise.
  let frame = null;
  const storyboard = readJson(join(dir, 'scenes.json'), null);
  const voice = readJson(join(dir, 'voice', 'segments.json'), null);
  if (render && storyboard?.scenes && voice?.segments) {
    const { scenes } = placeScenes(storyboard.scenes, voice.segments.flatMap((seg) => seg.words), voice.duration);
    const visual = scenes.find((sc) => sc.voiced && ['footage', 'photo', 'ai-image', 'file'].includes(sc.visual?.kind) && sc.visual.asset && existsSync(join(ROOT, sc.visual.asset)));
    if (visual) {
      const brandKit = loadBrand(ROOT);
      const offset = storyboard.intro !== false && brandKit.intro?.enabled ? brandKit.intro.seconds ?? 2.6 : 0;
      frame = join(out, 'frame.jpg');
      const at = offset + (visual.start + visual.end) / 2;
      await ffmpeg(['-ss', at.toFixed(2), '-i', render, '-frames:v', '1', '-q:v', '2', frame]).catch(() => (frame = null));
    }
  }
  // On the white page the picture is the video's own first real one, cropped to what its scene points at.
  let real = null;
  if (editorial) {
    const scene = (storyboard?.scenes ?? []).find((sc) => ['screenshot', 'file', 'photo', 'ai-image'].includes(sc.visual?.kind) && sc.visual.asset && /\.(png|jpe?g|webp)$/i.test(sc.visual.asset) && existsSync(join(ROOT, sc.visual.asset)));
    if (scene) {
      const picture = join(ROOT, scene.visual.asset);
      const facts = await probe(picture).catch(() => null);
      if (facts?.width) {
        const boxes = readJson(picture.replace(/\.\w+$/, '.json'), {})?.boxes ?? [];
        const named = scene.visual.focus ? boxes.find((b) => String(b.text).toLowerCase().includes(String(scene.visual.focus).toLowerCase())) : null;
        const [fx, fy, fw, fh] = scene.visual.focusBox ?? [];
        const box = named ?? (fw ? { x: fx * facts.width, y: fy * facts.height, w: fw * facts.width, h: fh * facts.height } : null);
        const crop = cropAround(facts, box, aspect === '9:16' ? 1.06 : aspect === '1:1' ? 1.5 : 1.0);
        real = join(out, 'picture.png');
        await ffmpeg(['-i', picture, '-vf', `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`, '-frames:v', '1', real]).catch(() => (real = null));
      }
    }
  }
  const photo = rowsOf('assets').find((a) => a.video === slug && a.kind === 'photo' && a.path && existsSync(join(ROOT, a.path)));
  const imageFor = (choice) => (choice === 'frame' && (real ?? frame) ? (real ?? frame) : choice === 'stock' && photo ? join(ROOT, photo.path) : choice === 'brand' ? null : real ?? frame ?? (photo ? join(ROOT, photo.path) : null));
  const browser = await launch();
  const results = [];
  try {
    const page = await browser.newPage(width, height);
    await page.goto(pathToFileURL(STAGE).href);
    for (const [i, variant] of variants.entries()) {
      const image = imageFor(variant.image);
      await page.evaluate(`window.__studio.load(${JSON.stringify({ template: 'thumbnail', props: { text: variant.text, layout: variant.layout, image: image ? pathToFileURL(image).href : null }, width, height, brand: stage })})`);
      await page.evaluate('window.__studio.seek(0)');
      const file = join(out, `${i + 1}.png`);
      writeFileSync(file, await page.capture({ format: 'png' }));
      const m = await page.evaluate('window.__thumb()');
      // What's behind the words: the same frame without them.
      await page.evaluate("document.querySelector('.thumb-text').style.visibility = 'hidden'");
      mkdirSync(join(dir, 'work'), { recursive: true });
      const bare = join(dir, 'work', `thumb-bare-${i + 1}.png`);
      writeFileSync(bare, await page.capture({ format: 'png' }));
      const behind = await averageColour(bare, m.box);
      const ratio = contrast(rgbOf(m.color), behind);
      const scale = PHONE[aspect] / width;
      const capAtPhone = m.fontSize * 0.72 * scale;
      const corner = { x: width * 0.78, y: height * 0.82 };
      const clearsCorner = !(m.box.x + m.box.w > corner.x && m.box.y + m.box.h > corner.y);
      // Size 30, contrast 30, words 25, the timestamp corner 15.
      const sizeScore = Math.max(0, Math.min(30, ((capAtPhone - 4) / 8) * 30));
      const contrastScore = Math.max(0, Math.min(30, ((ratio - 2) / 5) * 30));
      const wordScore = m.words <= 3 ? 25 : m.words === 4 ? 18 : m.words === 5 ? 8 : 0;
      const score = Math.round(sizeScore + contrastScore + wordScore + (clearsCorner ? 15 : 0));
      const preview = join(out, `${i + 1}-phone.png`);
      await ffmpeg(['-i', file, '-vf', `scale=${PHONE[aspect] * 2}:-2:flags=area`, preview]);
      const id = `${slug}-${i + 1}`;
      upsert('thumbnails', id, {
        video: slug, variant: i + 1, text: variant.text.replace(/\*/g, ''), file: rel(file), preview: rel(preview), score,
        contrast: Math.round(ratio * 10) / 10, sizeAtPhone: Math.round(capAtPhone * 10) / 10, words: m.words,
      });
      results.push({ id, file: rel(file), score, contrast: ratio, sizeAtPhone: capAtPhone, words: m.words, clearsCorner });
    }
  } finally {
    await browser.close();
  }
  if (results.length === 0) fail('No thumbnails were made.');
  const best = [...results].sort((a, b) => b.score - a.score)[0];
  const chosen = rowsOf('thumbnails').find((t) => t.video === slug && t.status === 'chosen');
  if (row && !chosen) upsert('videos', slug, { thumbnail: best.file });
  done(`Made ${results.length} thumbnails; the best reads ${best.score}/100 on a phone.`, { thumbnails: results, best: best.id });
});
