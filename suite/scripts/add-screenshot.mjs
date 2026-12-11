// Add a screenshot: records a screenshot an agent saved in a video's media folder (videos/<slug>/media/) as a Media
// row, with the page's address and when it was taken (the file's own time), and puts it into the storyboard's
// screenshot scenes of the same page that have no picture yet.
// `node scripts/add-screenshot.mjs <slug> <file> <url> [title]`.
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { probe } from './lib/edit.mjs';
import { fillScenes, inVideoMedia, pageUrl, shotId, shotRow, siteOf } from './lib/shots.mjs';
import { arg, done, fail, inside, main, readJson, rel, rowOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const full = inside(arg(1));
  const path = rel(full);
  if (!inVideoMedia(slug, path)) fail(`${path} isn't a picture in videos/${slug}/media/. Save the screenshot there as a .png or .jpg first.`);
  if (!existsSync(full)) fail(`${path} isn't there. Save the screenshot to that path first.`);
  const url = pageUrl(arg(2));
  if (!url) fail('Give the page\'s address, starting with https://.');

  // ffprobe gives the size; a missing ffmpeg only leaves the size out.
  const facts = await probe(full).catch((error) => (/isn't installed/.test(error.message) ? null : { width: 0 }));
  if (facts && !facts.width) fail(`${path} isn't a readable picture. Take the screenshot again.`);
  const capturedAt = statSync(full).mtime.toISOString();
  const id = shotId(slug, path);
  upsert('assets', id, shotRow({ slug, path, url, title: arg(3), capturedAt, width: facts?.width, height: facts?.height }));

  const file = join(dir, 'scenes.json');
  const storyboard = readJson(file, null);
  const filled = storyboard ? fillScenes(storyboard, { path, url, credit: siteOf(url) }, (asset) => existsSync(inside(asset))) : [];
  if (filled.length > 0) writeJson(file, storyboard);

  const video = rowOf('videos', slug)?.title ?? slug;
  const scenes = filled.length === 0 ? '' : ` and ${filled.length === 1 ? `scene "${filled[0]}"` : `${filled.length} storyboard scenes`}`;
  done(`Added the screenshot of ${siteOf(url)} to ${video}'s media${scenes}.`, { id, path, url, capturedAt, filled });
});
