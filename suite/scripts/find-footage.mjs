// Find footage: for each footage or photo scene of a video's storyboard that has no media yet, finds free stock
// footage or a photo for its query (Pexels, then Pixabay), downloads it with its credit, and fills the scene.
// Scenes it can't fill stay as they are (the render shows their words). `node scripts/find-footage.mjs <slug>`.
import { existsSync, rmSync } from 'node:fs';
import { probe } from './lib/edit.mjs';
import { join } from 'node:path';
import { startJob } from './lib/jobs.mjs';
import { download, extensionOf, keysSet, searchStock } from './lib/stock.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, upsert, videoDir, writeJson } from './lib/studio.mjs';

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const file = join(dir, 'scenes.json');
  const storyboard = readJson(file, null);
  if (!storyboard?.scenes) fail(`${slug} has no storyboard yet. Make the storyboard first.`);
  const keys = keysSet();
  const wanted = storyboard.scenes.filter((s) => ['footage', 'photo'].includes(s.visual?.kind) && !(s.visual.asset && existsSync(join(ROOT, s.visual.asset))));
  if (wanted.length === 0) return done('Every scene already has its media.', { filled: 0, missing: 0 });
  if (!keys.pexels && !keys.pixabay) {
    return done(`No stock keys set, so ${wanted.length} scene${wanted.length === 1 ? '' : 's'} will show their words. Add a free Pexels or Pixabay key in Connect for footage.`, { filled: 0, missing: wanted.length, keys: false });
  }
  const aspect = storyboard.aspect ?? rowOf('videos', slug)?.aspect ?? '9:16';
  const used = new Set(rowsOf('assets').filter((a) => a.video === slug).map((a) => a.id));
  const job = startJob({ kind: 'footage', video: slug, title: `Finding footage · ${rowOf('videos', slug)?.title ?? slug}` });
  let filled = 0;
  const problems = [];
  try {
    for (const [i, scene] of wanted.entries()) {
      const query = (scene.visual.query ?? scene.say ?? '').split(/\s+/).slice(0, 5).join(' ');
      job.update(i / wanted.length, `Searching "${query}"`);
      if (!query) continue;
      let results;
      try {
        results = await searchStock(query, { kind: scene.visual.kind === 'photo' ? 'photo' : 'footage', aspect });
      } catch (error) {
        problems.push(error.message);
        continue;
      }
      const pick = results.find((r) => !used.has(r.id));
      if (!pick) {
        problems.push(`Nothing found for "${query}".`);
        continue;
      }
      used.add(pick.id);
      const target = join(dir, 'media', `${pick.id}.${extensionOf(pick)}`);
      job.update((i + 0.5) / wanted.length, `Downloading ${pick.credit}`);
      await download(pick.url, target);
      // Keep only files that are real media.
      const facts = await probe(target).catch(() => null);
      if (!facts?.width) {
        rmSync(target, { force: true });
        problems.push(`The file for "${query}" wasn't readable media.`);
        continue;
      }
      let preview = null;
      if (pick.preview) {
        preview = join(ROOT, 'media', 'previews', `${pick.id}.jpg`);
        await download(pick.preview, preview).catch(() => (preview = null));
      }
      scene.visual.asset = rel(target);
      scene.visual.credit = pick.credit;
      scene.visual.creditUrl = pick.creditUrl;
      upsert('assets', pick.id, {
        kind: pick.kind, title: pick.title || query, source: pick.provider, license: pick.license, credit: pick.credit, creditUrl: pick.creditUrl,
        path: rel(target), preview: preview ? rel(preview) : null, length: pick.duration ?? null, width: pick.width, height: pick.height, video: slug, query,
      });
      filled += 1;
      writeJson(file, storyboard);
    }
    job.finish({ filled });
  } catch (error) {
    job.failed(error);
    throw error;
  }
  const missing = wanted.length - filled;
  done(`Found media for ${filled} of ${wanted.length} scene${wanted.length === 1 ? '' : 's'}${missing ? `; ${missing} will show their words` : ''}.${problems.length ? ` ${problems[0]}` : ''}`, { filled, missing, problems });
});
