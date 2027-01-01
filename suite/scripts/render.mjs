// Render: edits and renders a video from its storyboard, voice, footage and music, in its turn in the render queue,
// with live progress in renders/jobs/. `node scripts/render.mjs <slug> [draft|final] [storyboard|9:16|16:9|1:1]`.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { composeVideo } from './lib/compose.mjs';
import { acquire, startJob } from './lib/jobs.mjs';
import { arg, done, fail, main, readJson, rel, ROOT, rowOf, rowsOf, upsert, videoDir } from './lib/studio.mjs';

await main(async () => {
  const slug = arg(0);
  const quality = arg(1, 'draft') === 'final' ? 'final' : 'draft';
  const shape = arg(2, 'storyboard');
  const dir = videoDir(slug);
  if (!existsSync(join(dir, 'scenes.json'))) fail(`${slug} has no storyboard yet. Make the storyboard first.`);
  const storyboard = readJson(join(dir, 'scenes.json'), {});
  const aspect = ['9:16', '16:9', '1:1'].includes(shape) ? shape : storyboard.aspect ?? rowOf('videos', slug)?.aspect ?? '9:16';
  const row = rowOf('videos', slug);
  const versions = rowsOf('renders').filter((r) => r.video === slug).map((r) => r.version ?? 0);
  const version = Math.max(row?.version ?? 0, ...versions, 0) + 1;
  const title = `${row?.title ?? slug} · v${version} · ${aspect} ${quality}`;
  const job = startJob({ kind: 'render', video: slug, title, extra: { version, aspect, quality } });
  const release = await acquire('render', job);
  const started = Date.now();
  try {
    mkdirSync(join(dir, 'renders'), { recursive: true });
    const name = `${slug}-v${version}-${aspect.replace(':', 'x')}-${quality}.mp4`;
    const out = join(dir, 'renders', name);
    const progress = (p, stage) => job.update(p, stage);
    const assets = rowsOf('assets').filter((a) => a.video === slug);
    let result;
    try {
      result = await composeVideo({ root: ROOT, dir, out, quality, aspect, title: row?.title ?? slug, assets, onProgress: progress });
    } catch (error) {
      // A hardware encoder can fail under load or with an old driver: try once more on the CPU.
      if (/ffmpeg failed|nvenc|qsv|amf|allocate memory|device/i.test(String(error?.message))) {
        job.update(0.35, 'Retrying on the CPU encoder');
        result = await composeVideo({ root: ROOT, dir, out, quality, aspect, title: row?.title ?? slug, assets, encoder: 'libx264', onProgress: progress });
      } else {
        throw error;
      }
    }
    // The captions that belong to this render stay beside it: Export uses these, whatever is rendered later.
    for (const type of ['srt', 'ass']) {
      const made = join(dir, 'captions', `captions-${aspect.replace(':', 'x')}.${type}`);
      if (existsSync(made)) copyFileSync(made, out.replace(/\.mp4$/, `.${type}`));
    }
    const seconds = Math.round((Date.now() - started) / 1000);
    const size = statSync(out).size;
    const id = `${slug}-v${version}-${aspect.replace(':', 'x')}-${quality}`;
    upsert('renders', id, { video: slug, version, aspect, quality, file: rel(out), size, length: Math.round(result.duration * 10) / 10, encoder: result.encoder, engine: result.engine, notes: result.warnings.join(' ') || null, seconds, status: 'done' });
    if (row) {
      upsert('videos', slug, {
        version,
        render: rel(out),
        length: Math.round(result.duration),
        ...(quality === 'final' && row.status !== 'published' ? { status: 'ready' } : ['planned', 'scripting', 'approval', 'voicing', 'visuals'].includes(row.status) ? { status: 'editing' } : {}),
      });
    }
    job.finish({ file: rel(out), size, length: result.duration, encoder: result.encoder, seconds, warnings: result.warnings });
    const note = result.warnings.length ? ` Tell the person: ${result.warnings.join(' ')}` : '';
    done(`Rendered v${version}: ${result.duration.toFixed(1)} s, ${result.width}×${result.height}, in ${seconds} s, drawn by ${result.engine === 'remotion' ? 'Remotion' : 'the built-in engine'}.${note}`, {
      file: rel(out),
      version,
      length: result.duration,
      size,
      encoder: result.encoder,
      warnings: result.warnings,
    });
  } catch (error) {
    job.failed(error);
    throw error;
  } finally {
    release();
  }
});
