// Export: everything to post a video, in a folder per platform: the video (the latest render in the platform's shape,
// final before draft), the thumbnail, the captions, the post text from publish.md, the credits and a posting
// checklist. Marks those releases exported. Posting stays the user's. `node scripts/export.mjs <slug> [platform|all]`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ffmpeg } from './lib/edit.mjs';
import { PLATFORMS } from './lib/platforms.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, upsert, videoDir } from './lib/studio.mjs';

/** The part of publish.md for one platform: the section whose heading names it, else the whole file. */
function postText(publish, platform) {
  if (!publish) return '';
  const name = PLATFORMS[platform].name.toLowerCase();
  const sections = publish.split(/^(?=#{1,3}\s)/m);
  const match = sections.find((s) => s.split('\n')[0].toLowerCase().includes(name) || s.split('\n')[0].toLowerCase().includes(platform));
  return (match ?? publish).trim();
}

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  const video = rowOf('videos', slug);
  if (!video) fail(`There's no video "${slug}".`);
  const wanted = arg(1, 'all');
  const listed = String(video.platforms ?? '').split(/[,\s]+/).map((p) => p.trim().toLowerCase()).filter((p) => PLATFORMS[p]);
  const fromReleases = rowsOf('releases').filter((r) => r.video === slug).map((r) => r.platform);
  const platforms = wanted !== 'all' ? [wanted] : [...new Set([...listed, ...fromReleases])].filter((p) => PLATFORMS[p]);
  if (platforms.length === 0) platforms.push(video.format === 'long' ? 'youtube' : 'shorts');
  const renders = rowsOf('renders').filter((r) => r.video === slug && r.status !== 'failed' && r.file && existsSync(join(ROOT, r.file)));
  if (renders.length === 0) fail(`${slug} has no render yet. Render it first (a final render for posting).`);
  const publish = existsSync(join(dir, 'publish.md')) ? readFileSync(join(dir, 'publish.md'), 'utf8') : '';
  const thumbRow = rowsOf('thumbnails').find((t) => t.video === slug && t.status === 'chosen') ?? rowsOf('thumbnails').filter((t) => t.video === slug).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
  const thumb = thumbRow?.file && existsSync(join(ROOT, thumbRow.file)) ? join(ROOT, thumbRow.file) : video.thumbnail && existsSync(join(ROOT, video.thumbnail)) ? join(ROOT, video.thumbnail) : null;
  const storyboard = readJson(join(dir, 'scenes.json'), {});
  const credits = [
    ...rowsOf('assets').filter((a) => a.video === slug && a.credit && a.source !== 'upload' && a.source !== 'studio').map((a) => `- ${a.credit}${a.creditUrl ? ` (${a.creditUrl})` : ''}`),
    ...(storyboard.music?.credit && !rowsOf('assets').some((a) => a.video === slug && a.credit === storyboard.music.credit) ? [`- ${storyboard.music.credit}${storyboard.music.creditUrl ? ` (${storyboard.music.creditUrl})` : ''}`] : []),
  ];
  const results = [];
  for (const platform of platforms) {
    const spec = PLATFORMS[platform];
    const best = [...renders].sort((a, b) => (b.aspect === spec.aspect) - (a.aspect === spec.aspect) || (b.quality === 'final') - (a.quality === 'final') || (b.version ?? 0) - (a.version ?? 0))[0];
    const out = join(ROOT, 'exports', slug, platform);
    mkdirSync(out, { recursive: true });
    copyFileSync(join(ROOT, best.file), join(out, `${slug}.mp4`));
    if (thumb) await ffmpeg(['-i', thumb, '-q:v', '3', join(out, platform === 'youtube' ? 'thumbnail.jpg' : 'cover.jpg')]).catch(() => copyFileSync(thumb, join(out, 'thumbnail.png')));
    const srt = [join(dir, 'captions', `captions-${best.aspect.replace(':', 'x')}.srt`), join(dir, 'captions', 'captions.srt')].find(existsSync);
    if (srt) copyFileSync(srt, join(out, 'captions.srt'));
    const warnings = [];
    if (best.aspect !== spec.aspect) warnings.push(`This is the ${best.aspect} render; ${spec.name} prefers ${spec.aspect}. Render that shape for the best fit.`);
    if (best.quality !== 'final') warnings.push('This is a draft render. Render final before you post.');
    const post = postText(publish, platform) || `# ${video.title}\n\n(Write the post text, or run Titles and thumbnails.)`;
    writeFileSync(join(out, 'post.md'), `${post}\n${credits.length ? `\n## Credits\n\n${credits.join('\n')}\n` : ''}`);
    writeFileSync(
      join(out, 'CHECKLIST.md'),
      [
        `# Posting ${video.title} on ${spec.name}`,
        '',
        ...warnings.map((w) => `> ${w}`),
        ...(warnings.length ? [''] : []),
        `Files: ${slug}.mp4 (v${best.version}, ${best.aspect}, ${best.quality})${thumb ? `, ${platform === 'youtube' ? 'thumbnail.jpg' : 'cover.jpg'}` : ''}${srt ? ', captions.srt' : ''}, post.md.`,
        '',
        ...spec.checklist.map((item) => `- [ ] ${item}`),
        credits.length ? '- [ ] Keep the credits from post.md in the description.' : null,
        '- [ ] Paste the link back into Video Studio (Calendar → the release → Mark published).',
        '',
        'Platform limits change: confirm them in the upload screen.',
        '',
      ]
        .filter((line) => line !== null)
        .join('\n'),
    );
    upsert('releases', `${slug}-${platform}`, { video: slug, platform, status: 'exported', title: video.title });
    results.push({ platform, folder: rel(out), render: best.file, warnings });
  }
  done(`Exported for ${results.map((r) => PLATFORMS[r.platform].name).join(', ')} to exports/${slug}/.${results.some((r) => r.warnings.length) ? ` ${results.find((r) => r.warnings.length).warnings[0]}` : ''}`, { exports: results, folder: `exports/${slug}` });
});
