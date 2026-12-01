// Add my media: adds the files in media/uploads/ (your own footage, photos, music and logos) to the media library,
// with their size and length, and a preview frame for videos. `node scripts/scan-media.mjs`.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { ffmpeg, probe } from './lib/edit.mjs';
import { done, main, rel, ROOT, rowsOf, upsert } from './lib/studio.mjs';

const KINDS = { footage: ['.mp4', '.mov', '.m4v', '.webm', '.mkv'], photo: ['.jpg', '.jpeg', '.png', '.webp'], music: ['.mp3', '.wav', '.m4a', '.ogg', '.flac'] };
const kindOf = (file) => Object.entries(KINDS).find(([, exts]) => exts.includes(extname(file).toLowerCase()))?.[0] ?? null;

function walk(dir, out = []) {
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (kindOf(entry.name)) out.push(path);
  }
  return out;
}

await main(async () => {
  const uploads = join(ROOT, 'media', 'uploads');
  mkdirSync(uploads, { recursive: true });
  const files = walk(uploads);
  const known = new Set(rowsOf('assets').map((a) => a.path));
  let added = 0;
  for (const file of files) {
    const path = rel(file);
    if (known.has(path)) continue;
    const kind = /logo/i.test(path) && kindOf(file) === 'photo' ? 'logo' : kindOf(file);
    const id = `upload-${createHash('sha1').update(path).digest('hex').slice(0, 10)}`;
    let facts = { duration: 0, width: 0, height: 0 };
    try {
      facts = await probe(file);
    } catch {
      // Unreadable media is still listed.
    }
    let preview = null;
    if (kind === 'footage') {
      preview = join(ROOT, 'media', 'previews', `${id}.jpg`);
      await ffmpeg(['-ss', String(Math.min(1, facts.duration / 3)), '-i', file, '-frames:v', '1', '-vf', 'scale=480:-2', preview]).catch(() => (preview = null));
    }
    upsert('assets', id, {
      kind, title: file.split(/[\\/]/).pop(), source: 'upload', license: 'Yours', credit: 'Your own media', path,
      preview: preview ? rel(preview) : kind === 'photo' || kind === 'logo' ? path : null,
      length: facts.duration ? Math.round(facts.duration * 10) / 10 : null, width: facts.width || null, height: facts.height || null,
    });
    added += 1;
  }
  done(added ? `Added ${added} file${added === 1 ? '' : 's'} from media/uploads.` : files.length ? 'Everything in media/uploads is already in Media.' : 'media/uploads is empty: put your footage, photos and music there, then add them.', { added, folder: rel(uploads) });
});
