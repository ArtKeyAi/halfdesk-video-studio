// Look at a draft: a frame about every second and the first three seconds on two sheets, with what a viewer would
// notice measured: how long the picture stands still, when the first line ends, hard cuts, and what's missing.
// `node scripts/review-draft.mjs <slug>`. Writes videos/<slug>/work/review.png and opening.png.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { probe } from './lib/edit.mjs';
import { videoSheet } from './lib/sheets.mjs';
import { ffmpegPath } from './lib/tools.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, videoDir } from './lib/studio.mjs';

/** What ffmpeg's detectors print about a video. */
function detect(video, filter) {
  return new Promise((resolve) => {
    const child = spawn(ffmpegPath(), ['-hide_banner', '-nostats', '-i', video, '-an', '-vf', filter, '-f', 'null', '-'], { windowsHide: true });
    let said = '';
    child.stderr.on('data', (chunk) => (said += chunk));
    child.once('error', () => resolve(''));
    child.once('close', () => resolve(said));
  });
}

/** Stretches of a second or more where nothing moves, from freezedetect's output. Pure. */
export function stills(said, length) {
  const starts = [...said.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...said.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((start, i) => ({ start, end: ends[i] ?? length })).filter((s) => s.end - s.start >= 1);
}

if (process.argv[1]?.endsWith('review-draft.mjs')) {
  await main(async () => {
    const slug = arg(0);
    const dir = videoDir(slug);
    const latest = rowsOf('renders').filter((r) => r.video === slug && r.status !== 'failed').sort((a, b) => (b.version ?? 0) - (a.version ?? 0))[0];
    const file = latest?.file ?? rowOf('videos', slug)?.render;
    if (!file || !existsSync(join(ROOT, file))) fail(`${slug} has no render to look at yet. Render a draft first.`);
    const video = join(ROOT, file);
    const facts = await probe(video);
    const portrait = facts.height > facts.width;
    const sheet = join(dir, 'work', 'review.png');
    const opening = join(dir, 'work', 'opening.png');
    const [frozen, whole] = await Promise.all([
      detect(video, 'scale=320:-2,freezedetect=n=0.0006:d=1'),
      videoSheet(video, sheet, { seconds: facts.duration, portrait }),
    ]);
    const { ffmpeg } = await import('./lib/edit.mjs');
    await ffmpeg(['-t', '3', '-i', video, '-vf', `fps=2,scale=${portrait ? 300 : 460}:-2,tile=6x1:padding=8:color=gray`, '-frames:v', '1', opening]);
    const held = stills(frozen, facts.duration);
    const share = Math.round((held.reduce((sum, s) => sum + s.end - s.start, 0) / facts.duration) * 100);
    const first = readJson(join(dir, 'voice', 'segments.json'), null)?.segments?.[0];
    const notes = [
      `${facts.duration.toFixed(1)} s, ${facts.width}×${facts.height}`,
      `nothing moves for ${share}% of it${held.length ? ` (${held.slice(0, 6).map((s) => `${s.start.toFixed(1)}–${s.end.toFixed(1)} s`).join(', ')})` : ''}`,
      first ? `the first line ends at ${first.end.toFixed(1)} s` : null,
      latest?.notes ? latest.notes : null,
    ].filter(Boolean);
    done(`Look at ${rel(sheet)} (${whole.count} frames, ${whole.columns} across, one every ${whole.every.toFixed(1)} s) and ${rel(opening)} (the first 3 s). ${notes.join('; ')}.`, { sheet: rel(sheet), opening: rel(opening), still: share, held, notes });
  });
}
