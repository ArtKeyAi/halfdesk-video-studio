// Renders a motion scene (an HTML template on the stage) to a video file, frame by frame, through ffmpeg.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { ffmpegPath } from './tools.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const STAGE = join(here, '..', 'templates', 'stage.html');

/** Writes to a stream, waiting when it's full. */
function write(stream, chunk) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(chunk, (error) => (error ? reject(error) : undefined));
    if (ok) resolve();
    else stream.once('drain', resolve);
  });
}

/**
 * Renders one scene. `transparent` gives a .mov with alpha (PNG frames), else an H.264 .mp4 (JPEG frames).
 * `onProgress(done, total)` is called as frames go. Returns { duration, frames, msPerFrame }.
 */
/** Renders a scene, once more on a fresh page if the first try fails (a renderer can crash when memory is short). */
export async function renderScene(options) {
  try {
    return await renderSceneOnce(options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    return renderSceneOnce(options);
  }
}

async function renderSceneOnce({ template, props = {}, width, height, fps = 30, brand = {}, transparent = false, out, duration: wanted, onProgress, browser: shared }) {
  const own = shared ? null : await launch();
  const browser = shared ?? own;
  let ffmpeg;
  try {
    const page = await browser.newPage(width, height, { transparent });
    await page.goto(pathToFileURL(STAGE).href);
    const loaded = await page.evaluate(`window.__studio.load(${JSON.stringify({ template, props, width, height, brand, transparent })})`);
    const duration = wanted ?? loaded.duration;
    const total = Math.max(1, Math.round(duration * fps));
    const args = transparent
      ? ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'png', '-pix_fmt', 'rgba', out]
      : ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out];
    ffmpeg = spawn(ffmpegPath(), args, { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    ffmpeg.stderr.on('data', (chunk) => (stderr += chunk));
    const closed = new Promise((resolve) => ffmpeg.once('close', resolve));
    const started = Date.now();
    for (let frame = 0; frame < total; frame++) {
      await page.evaluate(`window.__studio.seek(${frame / fps})`);
      const image = await page.capture({ format: transparent ? 'png' : 'jpeg', quality: 92 });
      await write(ffmpeg.stdin, image);
      onProgress?.(frame + 1, total);
    }
    const msPerFrame = (Date.now() - started) / total;
    ffmpeg.stdin.end();
    const code = await closed;
    if (code !== 0) throw new Error(`ffmpeg failed while writing the scene: ${stderr.trim().split('\n').pop()}`);
    return { duration, frames: total, msPerFrame };
  } finally {
    if (ffmpeg && ffmpeg.exitCode === null) ffmpeg.stdin.destroy();
    await own?.close();
  }
}

/** One frame of a scene as image bytes (for thumbnails and checks). */
export async function sceneFrame({ template, props = {}, width, height, brand = {}, t = 0, format = 'png', browser: shared }) {
  const own = shared ? null : await launch();
  const browser = shared ?? own;
  try {
    const page = await browser.newPage(width, height);
    await page.goto(pathToFileURL(STAGE).href);
    await page.evaluate(`window.__studio.load(${JSON.stringify({ template, props, width, height, brand })})`);
    await page.evaluate(`window.__studio.seek(${t})`);
    return await page.capture({ format });
  } finally {
    await own?.close();
  }
}
