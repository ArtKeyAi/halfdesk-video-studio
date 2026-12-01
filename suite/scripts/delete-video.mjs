// Delete video (gated: delete): removes a video's folder (script, voice, media, renders, thumbnails) and its rows in
// videos, renders, thumbnails, releases and media. Shared library media in media/ is kept. `node scripts/delete-video.mjs <slug>`.
import { existsSync, rmSync } from 'node:fs';
import { done, fail, main, remove, rowOf, rowsOf, videoDir } from './lib/studio.mjs';

await main(async () => {
  const slug = process.argv[2];
  const dir = videoDir(slug);
  if (!existsSync(dir) && !rowOf('videos', slug)) fail(`There's no video "${slug}".`);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  let rows = 0;
  if (rowOf('videos', slug)) {
    remove('videos', slug);
    rows += 1;
  }
  for (const name of ['renders', 'thumbnails', 'releases', 'assets']) {
    for (const row of rowsOf(name).filter((r) => r.video === slug && (name !== 'assets' || String(r.path ?? '').startsWith(`videos/${slug}/`)))) {
      remove(name, row.id);
      rows += 1;
    }
  }
  done(`Deleted ${slug}: its folder and ${rows} row${rows === 1 ? '' : 's'}.`, { slug, rows });
});
