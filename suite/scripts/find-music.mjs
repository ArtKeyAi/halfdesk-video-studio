// Find music: finds a free music bed for a video (Openverse: CC0, public domain or CC BY, so it's usable with a
// credit), downloads it and sets it on the storyboard. `node scripts/find-music.mjs <slug> [mood]`.
import { join } from 'node:path';
import { download, extensionOf, searchAudio } from './lib/stock.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const file = join(dir, 'scenes.json');
  const storyboard = readJson(file, null);
  if (!storyboard?.scenes) fail(`${slug} has no storyboard yet. Make the storyboard first.`);
  const mood = arg(1) || storyboard.music?.mood || 'calm instrumental';
  const length = readJson(join(dir, 'voice', 'segments.json'), {})?.duration ?? rowOf('videos', slug)?.length ?? 30;
  // Moods are often long phrases; Openverse matches better on two or three plain words.
  const queries = [mood, mood.split(/[,;]/)[0], mood.split(/\s+/).slice(0, 2).join(' '), 'instrumental'].map((q) => q.trim()).filter(Boolean);
  const used = new Set(rowsOf('assets').filter((a) => a.kind === 'music').map((a) => a.id));
  let pick = null;
  for (const query of [...new Set(queries)]) {
    const results = await searchAudio(query, { category: 'music', minSeconds: Math.min(60, length * 0.5) });
    // A track a little longer than the video loops least; any length works (the edit loops and fades it).
    pick = results.find((r) => !used.has(r.id) && (!r.duration || r.duration >= length)) ?? results.find((r) => !used.has(r.id)) ?? null;
    if (pick) break;
  }
  if (!pick) return done(`No free track found for "${mood}". The video renders without music; pick one in Media.`, { found: false });
  const target = join(ROOT, 'media', 'music', `${pick.id}.${extensionOf(pick)}`);
  await download(pick.url, target);
  storyboard.music = { ...(storyboard.music ?? {}), mood, asset: rel(target), credit: pick.credit, creditUrl: pick.creditUrl };
  writeJson(file, storyboard);
  upsert('assets', pick.id, { kind: 'music', title: pick.title, source: 'openverse', license: pick.license, credit: pick.credit, creditUrl: pick.creditUrl, path: rel(target), length: pick.duration ?? null, video: slug, query: mood });
  done(`Music: ${pick.credit}.`, { found: true, file: rel(target), credit: pick.credit });
});
