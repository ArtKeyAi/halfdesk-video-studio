// Delete render (gated: delete): removes one render's file and its row. When it was the video's latest render, the
// video points at the newest one left. `node scripts/delete-render.mjs <render id>`.
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { done, fail, inside, main, remove, ROOT, rowOf, rowsOf, upsert } from './lib/studio.mjs';

await main(async () => {
  const id = process.argv[2];
  const render = rowOf('renders', id);
  if (!render) fail(`There's no render "${id}".`);
  if (render.file) {
    const file = inside(render.file);
    if (existsSync(file)) rmSync(file, { force: true, maxRetries: 5, retryDelay: 200 });
  }
  remove('renders', id);
  const video = rowOf('videos', render.video);
  if (video && video.render === render.file) {
    const next = rowsOf('renders')
      .filter((r) => r.video === render.video && r.id !== id && r.file && existsSync(join(ROOT, r.file)))
      .sort((a, b) => (b.version ?? 0) - (a.version ?? 0))[0];
    upsert('videos', render.video, { render: next?.file ?? '' });
  }
  done(`Deleted render ${id}.`, { id });
});
