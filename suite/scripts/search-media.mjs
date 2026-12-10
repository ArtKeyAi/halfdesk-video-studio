// Search stock: searches free footage, photos (Pexels, Pixabay) or music (Openverse, CC0 and CC BY only) and adds the
// best few to the media library with their credits. `node scripts/search-media.mjs <query> [kind] [aspect] [count]`.
import { join } from 'node:path';
import { startJob } from './lib/jobs.mjs';
import { download, extensionOf, searchAudio, searchStock, stockKeys } from './lib/stock.mjs';
import { arg, done, fail, main, rel, ROOT, rowsOf, slugify, upsert } from './lib/studio.mjs';

await main(async () => {
  const query = arg(0).trim();
  if (!query) fail('Say what to search for.');
  const kind = ['footage', 'photo', 'music'].includes(arg(1)) ? arg(1) : 'footage';
  const aspect = ['9:16', '16:9', '1:1'].includes(arg(2)) ? arg(2) : '9:16';
  const count = Math.max(1, Math.min(12, Number(arg(3, '6')) || 6));
  if (kind !== 'music') {
    // Neither connected: the run waits while Halfdesk asks for Pixabay (Pexels has paused new keys).
    const keys = await stockKeys({ ask: 'pixabay' });
    if (!keys.pexels && !keys.pixabay) fail('Stock footage and photos need Pixabay or Pexels: connect one (both are free).');
  }
  const job = startJob({ kind: 'footage', title: `Searching "${query}"` });
  try {
    const results = kind === 'music' ? await searchAudio(query, { category: 'music' }) : await searchStock(query, { kind, aspect });
    const have = new Set(rowsOf('assets').map((a) => a.id));
    const picks = results.filter((r) => !have.has(r.id)).slice(0, count);
    const folder = kind === 'music' ? 'music' : 'stock';
    for (const [i, item] of picks.entries()) {
      job.update(i / Math.max(picks.length, 1), `Downloading ${i + 1} of ${picks.length}`);
      const target = join(ROOT, 'media', folder, `${slugify(query)}-${item.id}.${extensionOf(item)}`);
      await download(item.url, target);
      let preview = null;
      if (item.preview) {
        preview = join(ROOT, 'media', 'previews', `${item.id}.jpg`);
        await download(item.preview, preview).catch(() => (preview = null));
      }
      upsert('assets', item.id, {
        kind: item.kind, title: item.title || query, source: item.provider, license: item.license, credit: item.credit, creditUrl: item.creditUrl,
        path: rel(target), preview: preview ? rel(preview) : null, length: item.duration ?? null, width: item.width ?? null, height: item.height ?? null, query,
      });
    }
    job.finish({ added: picks.length });
    const noun = { music: ['track', 'tracks'], photo: ['photo', 'photos'], footage: ['clip', 'clips'] }[kind];
    done(picks.length ? `Added ${picks.length} ${picks.length === 1 ? noun[0] : noun[1]} for "${query}".` : `Nothing new found for "${query}".`, { added: picks.length });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
