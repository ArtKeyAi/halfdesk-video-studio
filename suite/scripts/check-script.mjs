// Check script (quick): how human a video's script reads aloud, and whether it fits its length. Saves the score on
// the video. `node scripts/check-script.mjs <slug>`.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkScript } from './lib/readshuman.mjs';
import { arg, done, fail, frontmatter, main, ROOT, rowOf, upsert, videoDir } from './lib/studio.mjs';

/** The preferences' pace, from preferences.md (the app writes the parameters there). */
function pace() {
  const file = join(ROOT, 'preferences.md');
  if (!existsSync(file)) return 'natural';
  const m = /pace[^\n]*?\b(relaxed|natural|brisk)\b/i.exec(readFileSync(file, 'utf8'));
  return m ? m[1].toLowerCase() : 'natural';
}

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const file = join(dir, 'script.md');
  if (!existsSync(file)) fail(`${slug} has no script yet. Write the script first.`);
  const source = readFileSync(file, 'utf8');
  const { fields } = frontmatter(source);
  const row = rowOf('videos', slug);
  const format = fields.format ?? row?.format ?? 'short';
  const target = Number(fields.seconds) || row?.length || (format === 'short' ? 30 : null);
  const result = checkScript(source, { target, pace: pace(), format });
  if (row) upsert('videos', slug, { humanScore: result.score });
  const fit = result.target ? (result.fits ? `fits ${result.target} s` : `about ${result.seconds} s for a ${result.target} s target`) : `about ${result.seconds} s`;
  const top = result.findings.slice(0, 2).map((f) => `line ${f.line}: ${f.rule}`).join('; ');
  done(`Reads human: ${result.score}/100, ${result.words} words, ${fit}.${top ? ` Fix first: ${top}.` : ''}`, result);
});
