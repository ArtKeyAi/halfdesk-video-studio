// The Remotion engine: draws a video's picture from its storyboard, or from the video's own Video.tsx, with the studio's
// editorial kit (remotion/src/kit). Remotion itself isn't part of the suite: "Install Remotion" puts it in
// remotion/node_modules under Remotion's own licence (free for people and companies of up to three; others need theirs).
// Without it, the studio's built-in engine draws the same storyboard.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { freemem } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { probe } from './edit.mjs';

const readJson = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch {
    return fallback;
  }
};

export const engineHome = (root) => join(root, 'remotion');

/** Whether Remotion is installed for this studio: { installed, version, skills }. */
export function remotionState(root) {
  const home = engineHome(root);
  const version = readJson(join(home, 'node_modules', 'remotion', 'package.json'), null)?.version ?? null;
  const installed = Boolean(version) && ['bundler', 'renderer', 'media'].every((name) => existsSync(join(home, 'node_modules', '@remotion', name, 'package.json')));
  let skills = [];
  try {
    skills = readdirSync(join(home, '.agents', 'skills')).filter((name) => existsSync(join(home, '.agents', 'skills', name, 'SKILL.md')));
  } catch {
    // Not installed.
  }
  return { installed, version, skills };
}

function load(root) {
  const require = createRequire(join(engineHome(root), 'package.json'));
  return { ...require('@remotion/bundler'), renderer: require('@remotion/renderer') };
}

/**
 * How many frames to draw at once: as many as free memory allows. A render costs about 2.5 GB and each frame at once
 * about 0.55 GB more, with 1 GB left for everything else; a computer that runs out crashes the browser.
 */
export function framesAtOnce(freeBytes = freemem(), most = 6) {
  const free = freeBytes / 1024 ** 2;
  return Math.max(1, Math.min(most, 1 + Math.floor((free - 3500) / 550)));
}

const PICTURES = ['footage', 'photo', 'ai-image', 'file', 'screenshot'];
/** Templates that put their own words on screen, so their scene needs no headline. */
const WORDY = new Set(['title', 'kinetic', 'callout', 'list', 'stat', 'quote', 'card', 'end-screen']);

/**
 * The storyboard on the voice, in frames: what the video draws from. Pure. `scenes` come from placeScenes; `intro` and
 * `outro` are the Brand kit's, as scenes of their own. Returns { beats, words, frames, offset } (offset: seconds before
 * the voice starts).
 */
export function timeline({ scenes, words, fps = 30, intro = null, outro = null }) {
  const beats = [];
  const f = (seconds) => Math.round(seconds * fps);
  let at = 0;
  const add = (scene, seconds, role) => {
    const from = f(at);
    at += seconds;
    beats.push({
      id: scene.id ?? `scene-${beats.length + 1}`,
      index: beats.length,
      from,
      frames: Math.max(1, f(at) - from),
      say: scene.say ?? '',
      words: (scene.words ?? []).map((w) => ({ text: w.text, at: Math.max(0, f(w.start - (scene.start ?? 0))) })),
      headline: scene.headline ?? '',
      visual: scene.visual ?? { kind: 'color' },
      overlay: scene.overlay ?? null,
      field: scene.field ?? null,
      role,
    });
  };
  if (intro) add({ id: 'intro', visual: { kind: 'motion', template: 'title', props: { title: intro.title } } }, intro.seconds, 'intro');
  const offset = at;
  for (const scene of scenes) add(scene, scene.voiced ? scene.end - scene.start : scene.seconds ?? 3, 'scene');
  if (outro) add({ id: 'outro', visual: { kind: 'motion', template: 'end-screen', props: { title: outro.title, cta: outro.cta } } }, outro.seconds, 'outro');
  // The first frame is the cover: it never opens on a picture with nothing said about it.
  const first = beats[0];
  if (first && !first.headline && !(first.visual.kind === 'motion' && WORDY.has(first.visual.template)) && first.say.split(/\s+/).length <= 10) first.headline = first.say.replace(/[.]$/, '');
  return { beats, words: words.map((w) => ({ text: w.text, at: f(w.start + offset) })), frames: f(at), offset };
}

/** A captured page's words and where they sit (written beside the picture by Capture a page). */
const boxesOf = (file) => readJson(file.replace(/\.[^.]+$/, '.json'), null);

/** Every picture a video can use, by its path in the suite: the storyboard's, and all in its media folder. */
async function picturesOf({ root, dir, beats, assets }) {
  const rel = (file) => file.slice(root.length + 1).replace(/\\/g, '/');
  const paths = new Set();
  for (const beat of beats) {
    if (beat.visual.asset) paths.add(beat.visual.asset);
    for (const key of ['leftAsset', 'rightAsset']) if (typeof beat.visual.props?.[key] === 'string') paths.add(beat.visual.props[key]);
  }
  try {
    for (const name of readdirSync(join(dir, 'media'))) if (/\.(png|jpe?g|webp|mp4|mov|webm)$/i.test(name)) paths.add(rel(join(dir, 'media', name)));
  } catch {
    // No media folder.
  }
  const pictures = [];
  for (const path of paths) {
    const file = resolve(root, path);
    if (!file.startsWith(resolve(root)) || !existsSync(file)) continue;
    const facts = await probe(file).catch(() => null);
    if (!facts?.width) continue;
    const sidecar = boxesOf(file);
    const row = assets.find((a) => a.path === path);
    const video = /\.(mp4|mov|webm)$/i.test(path);
    pictures.push({ path, file, shot: { w: facts.width, h: facts.height, seconds: video ? facts.duration : null, url: sidecar?.url ?? row?.creditUrl ?? null, kind: sidecar ? 'screenshot' : row?.kind ?? (video ? 'footage' : 'photo'), title: row?.title ?? sidecar?.title ?? '', boxes: sidecar?.boxes ?? [] } });
  }
  return pictures;
}

const copyNew = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  if (existsSync(to) && statSync(to).size === statSync(from).size && statSync(to).mtimeMs >= statSync(from).mtimeMs) return;
  copyFileSync(from, to);
};

/** The files that decide what the bundle holds, as one hash. */
function sourceHash(files) {
  const hash = createHash('sha1');
  for (const file of files) hash.update(file).update(readFileSync(file));
  return hash.digest('hex').slice(0, 16);
}
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** The video's own animation, or null when the storyboard draws it. */
export const ownVideo = (dir) => (existsSync(join(dir, 'remotion', 'Video.tsx')) ? join(dir, 'remotion', 'Video.tsx') : null);

/**
 * Puts everything a video's picture needs in its work folder: the data its scenes read, and a public folder with its
 * pictures, the sounds and the brand's logo and font. Returns { work, publicDir, data, entry }.
 */
export async function stageVideo({ root, dir, slug, title, brand, plan, width, height, fps = 30, assets = [], own = ownVideo(dir) }) {
  const home = engineHome(root);
  const work = join(dir, 'work', 'remotion');
  const publicDir = join(work, 'public');
  mkdirSync(publicDir, { recursive: true });
  const shots = {};
  const used = new Set();
  for (const { path, file, shot } of await picturesOf({ root, dir, beats: plan.beats, assets })) {
    const name = `media/${createHash('sha1').update(path).digest('hex').slice(0, 8)}-${basename(path).replace(/[^\w.-]/g, '_')}`;
    copyNew(file, join(publicDir, name));
    used.add(basename(name));
    shots[path] = { src: name, ...shot };
  }
  // Pictures that left the storyboard don't pile up in the bundle.
  try {
    for (const name of readdirSync(join(publicDir, 'media'))) if (!used.has(name)) rmSync(join(publicDir, 'media', name), { force: true });
  } catch {
    // None.
  }
  for (const name of readdirSync(join(home, 'public', 'sfx'))) copyNew(join(home, 'public', 'sfx', name), join(publicDir, 'sfx', name));
  const brandFile = (file) => {
    if (!file) return null;
    copyNew(file, join(publicDir, 'brand', basename(file)));
    return `brand/${basename(file)}`;
  };
  const data = {
    slug, title, width, height, fps, frames: plan.frames,
    brand: {
      name: brand.name ?? '', logo: brandFile(brand.logo), font: brand.font ?? null, fontFile: brandFile(brand.fontFile),
      colors: brand.page, sound: brand.sound !== false, masthead: brand.masthead !== false,
    },
    beats: plan.beats, words: plan.words, shots,
  };
  const dataFile = join(work, 'data.json');
  writeFileSync(dataFile, JSON.stringify(data));
  return { work, publicDir, dataFile, data, video: own ?? join(home, 'src', 'kit', 'StoryboardVideo.tsx') };
}

/** Bundles the video for Remotion, or reuses the last bundle when nothing it's made of changed. */
export async function bundleVideo({ root, staged, onProgress }) {
  const home = engineHome(root);
  const { bundle } = load(root);
  const modules = join(home, 'node_modules');
  const own = staged.video.startsWith(join(home, 'src')) ? [] : walk(dirname(staged.video)).filter((f) => /\.(tsx?|jsx?|json|css)$/.test(f));
  const key = sourceHash([...walk(join(home, 'src')), ...own, staged.dataFile]);
  const out = join(staged.work, 'bundle');
  const stamp = join(staged.work, 'bundle.key');
  const pictures = walk(staged.publicDir).map((f) => `${f}:${statSync(f).size}:${Math.round(statSync(f).mtimeMs)}`).join('|');
  const full = `${key}:${createHash('sha1').update(pictures).digest('hex').slice(0, 12)}:${remotionState(root).version}`;
  if (existsSync(join(out, 'index.html')) && existsSync(stamp) && readFileSync(stamp, 'utf8') === full) return out;
  rmSync(out, { recursive: true, force: true });
  await bundle({
    entryPoint: join(home, 'src', 'index.tsx'),
    rootDir: home,
    outDir: out,
    publicDir: staged.publicDir,
    onProgress: (p) => onProgress?.(p / 100),
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        // Scenes live in the video's folder and the packages in the engine's.
        modules: [modules, 'node_modules'],
        alias: { ...(config.resolve?.alias ?? {}), '@studio/data$': staged.dataFile, '@studio/video$': staged.video, '@studio/kit$': join(home, 'src', 'kit', 'index.ts'), '@studio/stage3d$': join(home, 'src', 'kit', 'stage3d.tsx') },
      },
    }),
  });
  writeFileSync(stamp, full);
  return out;
}

/** What went wrong in a scene, without Remotion's stack frames. */
function plainError(error) {
  const text = String(error?.message ?? error).replace(/\u001b\[[0-9;]*m/g, '').trim();
  return new Error(text.split('\n').slice(0, 6).join('\n').slice(0, 700));
}

/** Renders the picture (with its sound effects) to `out`. `scale` below 1 gives a smaller draft. */
export async function renderPicture({ root, serveUrl, out, scale = 1, quality = 'draft', onProgress }) {
  const { renderer } = load(root);
  const options = { serveUrl, id: 'video', logLevel: 'error', chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 60_000 };
  let atOnce = framesAtOnce();
  for (;;) {
    try {
      const composition = await renderer.selectComposition(options);
      await renderer.renderMedia({
        ...options, composition, codec: 'h264', outputLocation: out, scale, concurrency: atOnce, crf: quality === 'final' ? 16 : 22, x264Preset: quality === 'final' ? 'medium' : 'veryfast',
        jpegQuality: quality === 'final' ? 95 : 85, pixelFormat: 'yuv420p', overwrite: true, audioCodec: 'aac',
        onProgress: ({ progress, renderedFrames }) => onProgress?.(progress, renderedFrames, composition.durationInFrames),
      });
      return { frames: composition.durationInFrames, fps: composition.fps, atOnce };
    } catch (error) {
      // Out of memory shows as a closed target or a dead browser: once more, one frame at a time.
      if (atOnce > 1 && /target closed|crash|memory|disconnected|ECONNRESET|timed? ?out/i.test(String(error?.message))) {
        atOnce = 1;
        continue;
      }
      throw plainError(error);
    }
  }
}

/** Single frames as PNG files, in one browser. Returns the files, in order. */
export async function renderStills({ root, serveUrl, frames, dir, scale = 0.4, onProgress }) {
  const { renderer } = load(root);
  mkdirSync(dir, { recursive: true });
  const browser = await renderer.openBrowser('chrome', { chromiumOptions: { gl: 'angle' }, logLevel: 'error' });
  const files = [];
  try {
    const base = { serveUrl, id: 'video', logLevel: 'error', puppeteerInstance: browser, chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 60_000 };
    const composition = await renderer.selectComposition(base);
    for (const [i, frame] of frames.entries()) {
      const output = join(dir, `frame-${String(frame).padStart(5, '0')}.png`);
      await renderer.renderStill({ ...base, composition, frame: Math.max(0, Math.min(composition.durationInFrames - 1, frame)), output, scale, overwrite: true });
      files.push(output);
      onProgress?.((i + 1) / frames.length);
    }
  } catch (error) {
    throw plainError(error);
  } finally {
    await browser.close({ silent: true }).catch(() => {});
  }
  return files;
}

export { extname, PICTURES };
