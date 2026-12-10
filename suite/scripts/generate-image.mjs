// Make an AI image (gated: money): makes one image with the user's OpenAI-compatible images API and adds it to Media,
// or to a scene of a video's storyboard. Only this action gets IMAGE_API_KEY, after the user approves the cost.
// `node scripts/generate-image.mjs <prompt> [aspect] [slug] [scene]`.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { connect } from './lib/services.mjs';
import { download } from './lib/stock.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, setting, upsert, videoDir, writeJson } from './lib/studio.mjs';

const SIZES = { '9:16': '1024x1536', '16:9': '1536x1024', '1:1': '1024x1024' };

await main(async () => {
  const prompt = arg(0).trim();
  if (!prompt) fail('Say what the image should show.');
  const aspect = SIZES[arg(1)] ? arg(1) : '9:16';
  const slug = arg(2);
  const sceneId = arg(3);
  // The images API, connected in Halfdesk (the run waits while the person connects it); outside it, the environment.
  const images = await connect('images');
  const key = images?.keys?.IMAGE_API_KEY ?? process.env.IMAGE_API_KEY;
  if (!key || key.startsWith('dev-placeholder-')) fail('Connect your images API key first.');
  const base = (setting('IMAGE_API_URL') || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const response = await fetch(`${base}/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.IMAGE_MODEL || 'gpt-image-1', prompt, size: SIZES[aspect], n: 1 }),
    signal: AbortSignal.timeout(240_000),
  });
  if (response.status === 401) fail('The images API refused the key. Check it in Connect.');
  if (!response.ok) fail(`The images API answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const body = await response.json();
  const item = body.data?.[0];
  if (!item) fail('The images API sent no image.');
  const id = `ai-${createHash('sha1').update(`${prompt}${Date.now()}`).digest('hex').slice(0, 10)}`;
  const file = join(ROOT, 'media', 'ai', `${id}.png`);
  mkdirSync(join(ROOT, 'media', 'ai'), { recursive: true });
  if (item.b64_json) writeFileSync(file, Buffer.from(item.b64_json, 'base64'));
  else if (item.url) await download(item.url, file);
  else fail('The images API sent no image.');
  upsert('assets', id, { kind: 'ai-image', title: prompt.slice(0, 80), source: 'ai', license: 'Yours (check your provider\'s terms)', credit: 'AI image', path: rel(file), preview: rel(file), video: slug || null, query: prompt.slice(0, 120) });
  if (slug && sceneId) {
    const scenes = join(videoDir(slug), 'scenes.json');
    const storyboard = readJson(scenes, null);
    const scene = storyboard?.scenes?.find((s) => s.id === sceneId);
    if (scene) {
      scene.visual = { ...(scene.visual ?? {}), kind: 'ai-image', prompt, asset: rel(file) };
      writeJson(scenes, storyboard);
    }
  }
  done(`Made an AI image${slug && sceneId ? ` for scene "${sceneId}"` : ''}.`, { file: rel(file), id });
});
