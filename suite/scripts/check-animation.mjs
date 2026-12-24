// Check the animation: type-checks a video's own scenes (remotion/Video.tsx), draws a frame from each scene without
// rendering the video, and puts them on one sheet to look at. Works on a storyboard with no Video.tsx too.
// `node scripts/check-animation.mjs <slug> [seconds, comma-separated]`. Writes videos/<slug>/work/frames.png.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { startJob } from './lib/jobs.mjs';
import { loadBrand, placeScenes, SIZES } from './lib/compose.mjs';
import { bundleVideo, engineHome, ownVideo, remotionState, renderStills, stageVideo, timeline } from './lib/remotion.mjs';
import { contactSheet } from './lib/sheets.mjs';
import { run } from './lib/tts.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, videoDir } from './lib/studio.mjs';

/** The type errors in a video's own scenes, as "Video.tsx:12 message" lines. */
async function typeErrors(dir) {
  const home = engineHome(ROOT);
  const own = dirname(ownVideo(dir));
  const config = join(dir, 'work', 'remotion', 'tsconfig.json');
  const slash = (path) => path.replace(/\\/g, '/');
  writeFileSync(config, JSON.stringify({
    extends: slash(join(home, 'tsconfig.json')),
    compilerOptions: { typeRoots: [slash(join(home, 'node_modules', '@types'))], paths: { '@studio/kit': [slash(join(home, 'src', 'kit', 'index.ts'))], '@studio/stage3d': [slash(join(home, 'src', 'kit', 'stage3d.tsx'))], '*': [`${slash(join(home, 'node_modules', '@types'))}/*`, `${slash(join(home, 'node_modules'))}/*`] } },
    include: [`${slash(own)}/**/*`, slash(join(home, 'src', 'kit', 'data.d.ts'))],
  }));
  const node = process.execPath;
  const out = await run(node, [join(home, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', config, '--pretty', 'false'], { cwd: own }).then(() => '', (error) => String(error.message));
  if (!out) return [];
  // tsc prints its errors on stdout, so ask again for all of them.
  const { spawnSync } = await import('node:child_process');
  const all = spawnSync(node, [join(home, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', config, '--pretty', 'false'], { cwd: own, encoding: 'utf8', windowsHide: true, env: process.env }).stdout ?? '';
  return all.split('\n').filter((line) => /error TS/.test(line)).map((line) => line.replace(/^.*?([^\\/]+\.tsx?)\((\d+),\d+\): error (TS\d+): /, '$1:$2 ').trim());
}

await main(async () => {
  const slug = arg(0);
  const dir = videoDir(slug);
  if (!remotionState(ROOT).installed) fail("Remotion isn't installed, so there's no animation to check. The storyboard renders without it; Install Remotion is on the Setup page.");
  const storyboard = readJson(join(dir, 'scenes.json'), null);
  if (!storyboard?.scenes) fail(`${slug} has no storyboard yet. Make the storyboard first.`);
  const voice = readJson(join(dir, 'voice', 'segments.json'), null);
  if (!voice) fail(`${slug} has no voiceover yet. The animation is timed to the voice, so make that first.`);
  const job = startJob({ kind: 'check', video: slug, title: `Checking the animation · ${rowOf('videos', slug)?.title ?? slug}` });
  try {
    const words = voice.segments.flatMap((s) => s.words);
    const { scenes } = placeScenes(storyboard.scenes, words, voice.duration);
    const plan = timeline({ scenes, words });
    const [width, height] = SIZES[storyboard.aspect ?? '9:16'] ?? SIZES['9:16'];
    const staged = await stageVideo({ root: ROOT, dir, slug, title: rowOf('videos', slug)?.title ?? slug, brand: loadBrand(ROOT), plan, width, height, assets: rowsOf('assets').filter((a) => a.video === slug) });
    if (ownVideo(dir)) {
      job.update(0.1, 'Checking the code');
      const errors = await typeErrors(dir);
      if (errors.length) {
        job.failed(new Error(`${errors.length} type errors`));
        fail(`Video.tsx has ${errors.length} error${errors.length === 1 ? '' : 's'}: ${errors.slice(0, 12).join(' | ')}`, { errors });
      }
      const code = readFileSync(ownVideo(dir), 'utf8');
      if (/\b(?:Math\.random|Date\.now|performance\.now|setTimeout|setInterval|requestAnimationFrame)\s*\(/.test(code)) {
        job.failed(new Error('It uses the clock or chance'));
        fail('Video.tsx uses Math.random, a timer or the clock. Every frame is drawn on its own, so use the frame (useCurrentFrame) and random(seed) from remotion.');
      }
    }
    job.update(0.2, 'Preparing the scenes');
    const serveUrl = await bundleVideo({ root: ROOT, staged, onProgress: (p) => job.update(0.2 + 0.3 * p, 'Preparing the scenes') });
    const asked = arg(1).split(',').map(Number).filter((n) => Number.isFinite(n) && n >= 0);
    // The cover, then each scene once it has settled; long ones once more near their end.
    const settled = plan.beats.flatMap((b) => [b.from + Math.round(b.frames * 0.7), ...(b.frames > 150 ? [b.from + b.frames - 6] : [])]);
    const frames = [...new Set(asked.length ? asked.map((s) => Math.round(s * 30)) : [0, ...settled])].sort((a, b) => a - b).slice(0, 20);
    const files = await renderStills({ root: ROOT, serveUrl, frames, dir: join(dir, 'work', 'stills'), onProgress: (p) => job.update(0.5 + 0.45 * p, 'Drawing frames') });
    const sheet = join(dir, 'work', 'frames.png');
    const { columns } = await contactSheet(files, sheet, { portrait: height > width });
    const at = (frame) => plan.beats.findLast((b) => b.from <= frame)?.id ?? '';
    job.finish({ file: rel(sheet) });
    done(`${ownVideo(dir) ? 'Video.tsx has no errors and draws' : 'The storyboard draws'}. Look at ${rel(sheet)} (${columns} across, left to right): ${frames.map((f) => `${(f / 30).toFixed(1)} s ${at(f)}`).join(', ')}.`, { sheet: rel(sheet), frames, seconds: plan.frames / 30, own: existsSync(join(dir, 'remotion', 'Video.tsx')) });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
