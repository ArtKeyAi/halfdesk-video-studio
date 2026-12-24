// Turns a video's storyboard (scenes.json), its voice (voice/segments.json) and the brand kit into an edit, renders
// its picture, writes its captions, and renders the video. Two engines draw the picture from the same storyboard:
// Remotion with the studio's editorial kit when it's installed (lib/remotion.mjs), else the built-in one.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { groupWords, STYLES, toAss, toSrt } from './captions.mjs';
import { pickEncoder, probe, renderEdit } from './edit.mjs';
import { renderScene, STAGE } from './motion.mjs';
import { bundleVideo, ownVideo, remotionState, renderPicture, stageVideo, timeline } from './remotion.mjs';

export const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
export const DRAFT_SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720] };

const norm = (word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) : fallback);

/** Black or white, whichever reads better on a colour. */
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#141414' : '#FFFFFF';
}

/** The brand kit, with defaults. `root` is the suite folder. */
export function loadBrand(root) {
  const brand = readJson(join(root, 'brand', 'brand.json'), {});
  // The look: `editorial` is a white page, black type and one accent; `classic` is the dark cards of the first versions,
  // kept for a brand kit saved before there was a choice.
  const look = brand.look ?? (brand.colors ? 'classic' : 'editorial');
  const accent = brand.colors?.accent ?? (look === 'classic' ? '#ff5a1f' : '#FFD000');
  const page = { ground: '#FFFFFF', ink: '#141414', accent };
  const colors =
    look === 'classic'
      ? { ink: '#101114', paper: '#f4f1ea', accentInk: '#101114', ...(brand.colors ?? {}), accent }
      : { ink: page.ground, paper: page.ink, accent, accentInk: inkOn(accent) };
  const logo = brand.logo && existsSync(join(root, brand.logo)) ? join(root, brand.logo) : null;
  const font = brand.font ?? null;
  const fontFile = brand.fontFile && existsSync(join(root, brand.fontFile)) ? join(root, brand.fontFile) : null;
  return {
    name: brand.name ?? '',
    look,
    page,
    sound: brand.sound !== false,
    masthead: brand.masthead !== false,
    logoOnVideo: look === 'classic' ? brand.logoOnVideo !== false : brand.masthead !== false,
    colors,
    logo,
    logoPosition: brand.logoPosition ?? 'top-right',
    font,
    fontFile,
    captions: brand.captions ?? (look === 'classic' ? 'pop' : 'boxed'),
    // Which exports carry burned-in captions: `all` burns them into the render itself; `not-tiktok` keeps the render
    // clean (TikTok makes its own) and Export burns them for the other platforms; `none` never does.
    captionsOn: ['all', 'not-tiktok', 'none'].includes(brand.captionsOn) ? brand.captionsOn : look === 'classic' ? 'all' : 'not-tiktok',
    intro: brand.intro ?? { enabled: false, seconds: 2.6 },
    outro: brand.outro ?? { enabled: false, title: '', cta: '' },
    music: brand.music ?? { volume: 0.15 },
  };
}

/** What a motion template gets from the brand kit. */
function stageBrand(brand) {
  return {
    ...brand.colors,
    name: brand.name,
    ...(brand.font ? { font: `'${brand.font}', 'Segoe UI', Arial, sans-serif` } : {}),
    ...(brand.fontFile ? { fontUrl: pathToFileURL(brand.fontFile).href } : {}),
    ...(brand.logo ? { logoUrl: pathToFileURL(brand.logo).href } : {}),
  };
}

const colorOf = (brand, value) => (value && brand.colors[value]) ?? (/^#[0-9a-f]{6}$/i.test(value ?? '') ? value : brand.colors.ink);

/**
 * Places each scene on the voice: scene i covers the next N words of the voice, N being the words of its `say`.
 * Returns scenes with `start`, `end` (seconds of voice time) and their `words`.
 */
export function placeScenes(scenes, voiceWords, voiceDuration) {
  let cursor = 0;
  const placed = [];
  const spoken = scenes.filter((s) => s.say);
  const sayWords = spoken.reduce((sum, s) => sum + s.say.split(/\s+/).filter((w) => norm(w)).length, 0);
  // Scale when the script changed a little after the voice was made, so every word still lands in a scene.
  const ratio = sayWords > 0 ? voiceWords.length / sayWords : 1;
  let said = 0;
  for (const scene of scenes) {
    if (!scene.say) {
      placed.push({ ...scene, words: [], voiced: false });
      continue;
    }
    said += scene.say.split(/\s+/).filter((w) => norm(w)).length;
    const last = spoken[spoken.length - 1] === scene;
    const end = last ? voiceWords.length : Math.min(voiceWords.length, Math.round(said * ratio));
    const words = voiceWords.slice(cursor, Math.max(cursor, end));
    cursor = Math.max(cursor, end);
    placed.push({ ...scene, words, voiced: true });
  }
  // Times: a voiced scene runs from its first word to the next voiced scene's first word.
  const voiced = placed.filter((s) => s.voiced);
  voiced.forEach((scene, i) => {
    const next = voiced[i + 1];
    scene.start = i === 0 ? 0 : scene.words[0]?.start ?? voiced[i - 1].end;
    scene.end = next ? next.words[0]?.start ?? scene.start + 1 : voiceDuration + 0.35;
    if (scene.end - scene.start < 0.5) scene.end = scene.start + 0.5;
  });
  return { scenes: placed, mismatch: Math.abs(1 - ratio) };
}

const hash = (value) => createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 12);

/** The templates' own code, so a cached clip is redone when a template changes. */
const TEMPLATES_VERSION = hash(['stage.css', 'motion.js', 'scenes.js'].map((file) => readFileSync(join(dirname(STAGE), file), 'utf8')));

/**
 * Renders a video folder to `out`. `root` is the suite folder; `dir` the video's folder (videos/<slug>).
 * options: { quality: 'draft'|'final', aspect?, onProgress(fraction, stage), signal }.
 */
export async function composeVideo({ root, dir, out, quality = 'draft', aspect: wanted, encoder: forced, title = '', assets = [], onProgress, signal }) {
  const storyboard = readJson(join(dir, 'scenes.json'), null);
  if (!storyboard?.scenes?.length) throw new Error('This video has no storyboard yet (scenes.json). Make the storyboard first.');
  const voice = readJson(join(dir, 'voice', 'segments.json'), null);
  const voiceFile = join(dir, 'voice', 'voiceover.wav');
  if (storyboard.scenes.some((s) => s.say) && (!voice || !existsSync(voiceFile))) throw new Error('This video has no voiceover yet. Make the voiceover first.');
  const brand = loadBrand(root);
  const aspect = wanted ?? storyboard.aspect ?? '9:16';
  const [width, height] = (quality === 'final' ? SIZES : DRAFT_SIZES)[aspect] ?? SIZES['9:16'];
  const fps = 30;
  const work = join(dir, 'work', `${aspect.replace(':', 'x')}-${quality}`);
  const cache = join(dir, 'work', 'cache');
  mkdirSync(work, { recursive: true });
  mkdirSync(cache, { recursive: true });
  const stage = stageBrand(brand);
  const progress = (from, to) => (p, label) => onProgress?.(from + (to - from) * p, label);

  const words = voice ? voice.segments.flatMap((s) => s.words) : [];
  const { scenes, mismatch } = placeScenes(storyboard.scenes, words, voice?.duration ?? 0);
  const warnings = [];
  if (mismatch > 0.1) warnings.push('The script changed since the voiceover was made; make the voiceover again for exact timing.');
  const missing = scenes.filter((s) => ['footage', 'photo', 'screenshot', 'ai-image', 'file'].includes(s.visual?.kind) && !(s.visual.asset && existsSync(resolve(root, s.visual.asset))));
  if (missing.length) warnings.push(missingNote(missing));

  if (brand.look !== 'classic' && remotionState(root).installed) {
    return composeWithRemotion({ root, dir, out, quality, aspect, width, height, fps, brand, storyboard, scenes, words, voiceFile: voice ? voiceFile : null, title, assets, encoder: forced, warnings, onProgress, signal, work });
  }

  if (brand.look !== 'classic') warnings.push("The simpler built-in engine drew this. Install Remotion (Setup) for the full editorial look and the animator's own scenes.");

  // 1. Motion scenes, overlays, intro and outro, through the browser (cached by what they show).
  const browser = await launch();
  const motionJobs = [];
  const edit = [];
  const introOn = storyboard.intro !== false && brand.intro?.enabled;
  const outroOn = storyboard.outro !== false && brand.outro?.enabled;
  try {
    const motion = async (template, props, seconds, { transparent = false } = {}) => {
      const key = hash({ template, props, width, height, stage, transparent, seconds, v: TEMPLATES_VERSION });
      const file = join(cache, `${template}-${key}.${transparent ? 'mov' : 'mp4'}`);
      if (!existsSync(file)) motionJobs.push({ template, props, file, transparent, seconds });
      return file;
    };
    if (introOn) edit.push({ type: 'motion', file: await motion('intro', { name: brand.name, seconds: brand.intro.seconds ?? 2.6 }), duration: brand.intro.seconds ?? 2.6 });
    for (const scene of scenes) {
      const duration = scene.voiced ? scene.end - scene.start : scene.seconds ?? 3;
      const visual = scene.visual ?? { kind: 'color' };
      const transition = scene.transition && scene.transition !== 'cut' ? { type: scene.transition, duration: 0.35 } : { type: 'cut' };
      let asset = visual.asset ? resolve(root, visual.asset) : null;
      // A file that isn't readable media (a cut-off download) shows the scene's words instead of failing the render.
      if (asset && existsSync(asset) && ['footage', 'photo', 'ai-image', 'file', 'screenshot'].includes(visual.kind)) {
        const facts = await probe(asset).catch(() => null);
        if (!facts || !facts.width) {
          warnings.push(`Scene "${scene.id}": ${visual.asset} isn't readable media, so it shows its words.`);
          asset = null;
        }
      }
      let clip;
      if ((visual.kind === 'footage' || visual.kind === 'file') && asset && existsSync(asset)) {
        clip = { type: 'footage', file: asset, from: visual.from ?? 0 };
      } else if ((visual.kind === 'photo' || visual.kind === 'ai-image') && asset && existsSync(asset)) {
        clip = { type: 'image', file: asset };
      } else if (visual.kind === 'screenshot' && asset && existsSync(asset)) {
        // A web page is wider than a phone: shown whole over a blurred copy of itself, with a gentler push-in.
        clip = { type: 'image', file: asset, fit: 'contain', zoom: 1.05 };
      } else if (visual.kind === 'color') {
        clip = { type: 'color', color: colorOf(brand, visual.color) };
      } else {
        // A motion template, or the fallback for media not found yet: the scene's own words, as kinetic type.
        const template = visual.kind === 'motion' ? visual.template : 'kinetic';
        // The first frame is the cover, so the opening scene starts with its words already there.
        const props = { ...(visual.props ?? {}), seconds: duration, ...(edit.length === 0 ? { open: true } : {}) };
        if (template === 'kinetic') {
          props.words = scene.words.map((w) => ({ text: w.text, start: Math.max(0, w.start - scene.start) }));
          props.duration = duration;
          if (!scene.voiced) props.text = props.text ?? visual.props?.text ?? '';
        }
        clip = { type: 'motion', file: await motion(template, props, duration), text: true };
        // A scene that shows text has no burned captions unless the storyboard asks (the .srt keeps every word).
        if (scene.captions !== true) scene.captions = false;
      }
      if (scene.overlay?.template) {
        clip.overlay = await motion(scene.overlay.template, { ...(scene.overlay.props ?? {}), seconds: Math.max(1.5, Math.min(duration - 0.4, scene.overlay.seconds ?? 4)) }, 0, { transparent: true });
      }
      // Two text scenes in a row cut: each has its own entrance, and a dissolve between them reads as a smear.
      const previous = edit[edit.length - 1];
      const into = previous?.text && clip.text && !clip.overlay ? { type: 'cut' } : transition;
      edit.push({ ...clip, duration, transition: into, id: scene.id });
    }
    if (outroOn) {
      const seconds = brand.outro.seconds ?? (aspect === '16:9' ? 8 : 3);
      edit.push({ type: 'motion', file: await motion('end-screen', { title: brand.outro.title, cta: brand.outro.cta, seconds }), duration: seconds, transition: { type: 'fade', duration: 0.35 } });
    }
    // Render what isn't cached yet.
    const render = progress(0, 0.35);
    for (const [i, job] of motionJobs.entries()) {
      if (signal?.aborted) throw new Error('Stopped.');
      render(i / Math.max(motionJobs.length, 1), `Animating ${job.template} (${i + 1} of ${motionJobs.length})`);
      await renderScene({
        browser, template: job.template, props: job.props, width, height, fps, brand: stage, transparent: job.transparent,
        out: job.file, duration: job.seconds || undefined,
        onProgress: (done, total) => render((i + done / total) / motionJobs.length, `Animating ${job.template} (${i + 1} of ${motionJobs.length})`),
      });
    }
  } finally {
    await browser.close();
  }

  // 2. Captions: the voice's words, shifted by the intro.
  const offset = introOn ? brand.intro.seconds ?? 2.6 : 0;
  const captionsFile = writeCaptions({ dir, work, aspect, width, height, brand, storyboard, words, offset, hidden: scenes.filter((s) => s.voiced && s.captions === false) });

  // 3. The edit.
  mkdirSync(join(root, 'renders', '.cache'), { recursive: true });
  const encoder = forced ?? (await pickEncoder(join(root, 'renders', '.cache', 'encoder.json')));
  const music = storyboard.music?.asset ? resolve(root, storyboard.music.asset) : null;
  const result = await renderEdit(
    {
      width, height, fps, quality, encoder,
      scenes: edit,
      voice: voice ? voiceFile : null,
      voiceOffset: offset,
      music: music && existsSync(music) ? { file: music, volume: storyboard.music?.volume ?? brand.music.volume ?? 0.15 } : null,
      captions: brand.captionsOn === 'all' ? captionsFile : null,
      fontsDir: brand.fontFile ? join(root, 'brand', 'fonts') : null,
      logo: brand.logo && brand.logoOnVideo ? { file: brand.logo, position: brand.logoPosition, size: 0.1, opacity: 0.85 } : null,
    },
    { work, out, signal, onProgress: progress(0.35, 1) },
  );
  return { ...result, width, height, aspect, warnings, scenes: edit.length, engine: 'built-in', relative: relative(root, out).replace(/\\/g, '/') };
}

/** One line on the scenes whose picture is missing, and what fixes it. */
function missingNote(missing) {
  const of = (kinds) => missing.filter((s) => kinds.includes(s.visual.kind)).length;
  const stock = of(['footage', 'photo']);
  const pages = of(['screenshot']);
  const parts = [];
  if (stock) parts.push(`${stock} need${stock === 1 ? 's' : ''} stock footage (connect Pexels or Pixabay in Setup, both free, then Find footage)`);
  if (pages) parts.push(`${pages} need${pages === 1 ? 's' : ''} a page captured (Capture a page)`);
  const rest = missing.length - stock - pages;
  if (rest) parts.push(`${rest} need${rest === 1 ? 's' : ''} its own file`);
  return `${missing.length} scene${missing.length === 1 ? ' has' : 's have'} no picture, so ${missing.length === 1 ? 'it shows' : 'they show'} words instead: ${parts.join('; ')}.`;
}

/**
 * Writes the captions: a .srt with every word said, for uploading, and a styled .ass for burning in, without the scenes
 * (`hidden`) that already show their own words. Returns the .ass file, or null when there's nothing to burn.
 */
function writeCaptions({ dir, work, aspect, width, height, brand, storyboard, words, offset, hidden = [] }) {
  if (words.length === 0) return null;
  const shape = aspect.replace(':', 'x');
  const shift = (list) => list.map((w) => ({ ...w, start: w.start + offset, end: w.end + offset }));
  mkdirSync(join(dir, 'captions'), { recursive: true });
  writeFileSync(join(dir, 'captions', `captions-${shape}.srt`), toSrt(groupWords(shift(words), STYLES.clean), STYLES.clean));
  const style = STYLES[storyboard.captions] ?? STYLES[brand.captions] ?? null;
  const spans = hidden.map((s) => [s.start, s.end]);
  const shown = words.filter((w) => !spans.some(([a, b]) => w.start >= a - 0.01 && w.start < b - 0.01));
  const file = join(dir, 'captions', `captions-${shape}.ass`);
  if (!style || brand.captionsOn === 'none' || shown.length === 0) {
    rmSync(file, { force: true });
    return null;
  }
  const [fullWidth, fullHeight] = SIZES[aspect] ?? [width, height];
  // On the white page the captions sit under the picture, in ink on white or white on ink, never over the headline.
  const light = brand.look !== 'classic';
  writeFileSync(file, toAss(groupWords(shift(shown), style), { width: fullWidth, height: fullHeight, style: light ? { ...style, position: aspect === '9:16' ? 0.8 : 0.95 } : style, colors: { text: '#FFFFFF', accent: brand.colors.accent, box: light ? brand.page.ink : brand.colors.ink }, font: brand.font ?? undefined }));
  mkdirSync(work, { recursive: true });
  copyFileSync(file, join(work, 'captions-final.ass'));
  return join(work, 'captions-final.ass');
}

/** The scenes that put the whole spoken line on screen, so a caption under them would say it twice. */
const saysItself = (scene) => scene.voiced && !scene.headline && (scene.visual?.kind !== 'motion' ? !scene.visual?.asset : ['kinetic', 'quote'].includes(scene.visual.template));

/** The Remotion path: the storyboard (or the video's own Video.tsx) drawn by the kit, then the voice and music mixed in. */
async function composeWithRemotion({ root, dir, out, quality, aspect, width, height, fps, brand, storyboard, scenes, words, voiceFile, title, assets, encoder: forced, warnings, onProgress, signal, work }) {
  const [fullWidth, fullHeight] = SIZES[aspect] ?? [width, height];
  const plan = timeline({
    scenes, words, fps,
    intro: storyboard.intro === true && brand.intro?.enabled && brand.name ? { title: brand.name, seconds: brand.intro.seconds ?? 2.4 } : null,
    outro: storyboard.outro !== false && brand.outro?.enabled && brand.outro.title && !scenes.some((s) => s.visual?.template === 'end-screen') ? { title: brand.outro.title, cta: brand.outro.cta, seconds: brand.outro.seconds ?? 3 } : null,
  });
  const slug = basename(dir);
  const draw = async (own) => {
    onProgress?.(0.02, own ? 'Preparing the animation' : 'Preparing the scenes');
    const staged = await stageVideo({ root, dir, slug, title, brand, plan, width: fullWidth, height: fullHeight, fps, assets, own });
    const serveUrl = await bundleVideo({ root, staged, onProgress: (p) => onProgress?.(0.02 + 0.13 * p, 'Preparing the scenes') });
    if (signal?.aborted) throw new Error('Stopped.');
    const picture = join(work, 'picture.mp4');
    await renderPicture({ root, serveUrl, out: picture, scale: width / fullWidth, quality, onProgress: (p, frame, total) => onProgress?.(0.15 + 0.7 * p, `Drawing frame ${frame} of ${total}`) });
    return picture;
  };
  let picture;
  const own = ownVideo(dir);
  try {
    picture = await draw(own);
  } catch (error) {
    if (!own || signal?.aborted) throw error;
    // The video's own scenes didn't draw: its storyboard still makes a whole video.
    warnings.unshift(`Its own animation (remotion/Video.tsx) didn't draw, so the storyboard's scenes did: ${String(error.message).split('\n')[0]}`);
    picture = await draw(null);
  }
  const captionsFile = writeCaptions({ dir, work, aspect, width, height, brand, storyboard, words, offset: plan.offset, hidden: scenes.filter(saysItself) });
  const facts = await probe(picture);
  mkdirSync(join(root, 'renders', '.cache'), { recursive: true });
  const encoder = forced ?? (await pickEncoder(join(root, 'renders', '.cache', 'encoder.json')));
  const music = storyboard.music?.asset ? resolve(root, storyboard.music.asset) : null;
  const result = await renderEdit(
    {
      width, height, fps, quality, encoder,
      picture: { file: picture, audio: facts.audio, duration: plan.frames / fps },
      voice: voiceFile,
      voiceOffset: plan.offset,
      music: music && existsSync(music) ? { file: music, volume: storyboard.music?.volume ?? brand.music.volume ?? 0.15 } : null,
      captions: brand.captionsOn === 'all' ? captionsFile : null,
      fontsDir: brand.fontFile ? join(root, 'brand', 'fonts') : null,
    },
    { work, out, signal, onProgress: (p, stage) => onProgress?.(0.85 + 0.15 * p, stage) },
  );
  return { ...result, width, height, aspect, warnings, scenes: plan.beats.length, engine: 'remotion', relative: relative(root, out).replace(/\\/g, '/') };
}
