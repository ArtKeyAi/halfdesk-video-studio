// Export: everything to post a video, in a folder per platform: the video (the latest render in the platform's shape,
// final before draft, with captions burned in where the Brand kit says so), the thumbnail, the captions, the post text from publish.md, the credits and a posting
// checklist. Marks those releases exported. Posting stays the user's. `node scripts/export.mjs <slug> [platform|all]`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadBrand } from './lib/compose.mjs';
import { burnCaptions, ffmpeg, pickEncoder } from './lib/edit.mjs';
import { captionStep, PLATFORMS } from './lib/platforms.mjs';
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
  const brand = loadBrand(ROOT);
  // Each render is captioned once, then copied to every platform that wants it.
  const captioned = new Map();
  const withCaptions = async (render) => {
    if (!captioned.has(render.file)) {
      const styled = [join(ROOT, render.file.replace(/\.mp4$/, '.ass')), join(dir, 'captions', `captions-${render.aspect.replace(':', 'x')}.ass`)].find(existsSync);
      const work = join(dir, 'work', 'export');
      const made = join(work, `captioned-${render.aspect.replace(':', 'x')}-${render.quality}.mp4`);
      captioned.set(
        render.file,
        !styled
          ? null
          : await pickEncoder(join(ROOT, 'renders', '.cache', 'encoder.json'))
              .then((encoder) => {
                const burn = (codec) => burnCaptions({ video: join(ROOT, render.file), captions: styled, out: made, work, quality: render.quality, encoder: codec, fontsDir: brand.fontFile ? join(ROOT, 'brand', 'fonts') : null });
                return burn(encoder).catch((error) => (encoder === 'libx264' ? Promise.reject(error) : burn('libx264')));
              })
              .then(() => made, () => null),
      );
    }
    return captioned.get(render.file);
  };
  const results = [];
  for (const platform of platforms) {
    const spec = PLATFORMS[platform];
    const best = [...renders].sort((a, b) => (b.aspect === spec.aspect) - (a.aspect === spec.aspect) || (b.quality === 'final') - (a.quality === 'final') || (b.version ?? 0) - (a.version ?? 0))[0];
    const out = join(ROOT, 'exports', slug, platform);
    mkdirSync(out, { recursive: true });
    const wantsCaptions = brand.captionsOn === 'not-tiktok' && platform !== 'tiktok' && brand.captions !== 'none';
    const copy = wantsCaptions ? await withCaptions(best) : null;
    const burned = Boolean(copy) || brand.captionsOn === 'all';
    copyFileSync(copy ?? join(ROOT, best.file), join(out, `${slug}.mp4`));
    if (thumb) await ffmpeg(['-i', thumb, '-q:v', '3', join(out, platform === 'youtube' ? 'thumbnail.jpg' : 'cover.jpg')]).catch(() => copyFileSync(thumb, join(out, 'thumbnail.png')));
    const srt = [join(ROOT, best.file.replace(/\.mp4$/, '.srt')), join(dir, 'captions', `captions-${best.aspect.replace(':', 'x')}.srt`), join(dir, 'captions', 'captions.srt')].find(existsSync);
    if (srt) copyFileSync(srt, join(out, 'captions.srt'));
    const warnings = [];
    if (best.aspect !== spec.aspect) warnings.push(`This is the ${best.aspect} render; ${spec.name} prefers ${spec.aspect}. Render that shape for the best fit.`);
    if (wantsCaptions && !copy) warnings.push("Captions couldn't be burned into this copy, so it goes out clean: upload captions.srt with it.");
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
        `- [ ] ${captionStep(platform, burned)}`,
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
    results.push({ platform, folder: rel(out), render: best.file, burned, warnings });
  }
  done(`Exported for ${results.map((r) => PLATFORMS[r.platform].name).join(', ')} to exports/${slug}/.${results.some((r) => r.warnings.length) ? ` ${results.find((r) => r.warnings.length).warnings[0]}` : ''}`, { exports: results, folder: `exports/${slug}` });
});
