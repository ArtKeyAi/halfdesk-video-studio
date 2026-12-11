// Turns a video's storyboard (scenes.json), its voice (voice/segments.json) and the brand kit into an edit, renders
// its motion scenes and overlays, writes its captions, and renders the video.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { groupWords, STYLES, toAss, toSrt } from './captions.mjs';
import { pickEncoder, probe, renderEdit } from './edit.mjs';
import { renderScene, STAGE } from './motion.mjs';

export const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
export const DRAFT_SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [720, 720] };

const norm = (word) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) : fallback);

/** The brand kit, with defaults. `root` is the suite folder. */
export function loadBrand(root) {
  const brand = readJson(join(root, 'brand', 'brand.json'), {});
  const colors = { ink: '#101114', paper: '#f4f1ea', accent: '#ff5a1f', accentInk: '#101114', ...(brand.colors ?? {}) };
  const logo = brand.logo && existsSync(join(root, brand.logo)) ? join(root, brand.logo) : null;
  const font = brand.font ?? null;
  const fontFile = brand.fontFile && existsSync(join(root, brand.fontFile)) ? join(root, brand.fontFile) : null;
  return {
    name: brand.name ?? '',
    colors,
    logo,
    logoPosition: brand.logoPosition ?? 'top-right',
    font,
    fontFile,
    captions: brand.captions ?? 'pop',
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
export async function composeVideo({ root, dir, out, quality = 'draft', aspect: wanted, encoder: forced, onProgress, signal }) {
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
        const props = { ...(visual.props ?? {}), seconds: duration };
        if (template === 'kinetic') {
          props.words = scene.words.map((w) => ({ text: w.text, start: Math.max(0, w.start - scene.start) }));
          props.duration = duration;
          if (!scene.voiced) props.text = props.text ?? visual.props?.text ?? '';
        }
        if (visual.kind !== 'motion' && visual.kind !== undefined) warnings.push(`Scene "${scene.id}" has no ${visual.kind} yet, so it shows its words.`);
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

  // 2. Captions: the voice's words, shifted by the intro, minus scenes that already show their words.
  const offset = introOn ? brand.intro.seconds ?? 2.6 : 0;
  const style = STYLES[storyboard.captions ?? brand.captions] ?? null;
  let captionsFile = null;
  if (style && words.length) {
    const hidden = scenes.filter((s) => s.voiced && s.captions === false).map((s) => [s.start, s.end]);
    const shown = words.filter((w) => !hidden.some(([a, b]) => w.start >= a - 0.01 && w.start < b - 0.01));
    const groups = groupWords(shown.map((w) => ({ ...w, start: w.start + offset, end: w.end + offset })), style);
    captionsFile = join(work, 'captions-final.ass');
    writeFileSync(captionsFile, toAss(groups, { width, height, style, colors: { text: '#FFFFFF', accent: brand.colors.accent, box: brand.colors.ink }, font: brand.font ?? undefined }));
    // The plain captions for platforms, without the intro offset when exported alone.
    mkdirSync(join(dir, 'captions'), { recursive: true });
    writeFileSync(join(dir, 'captions', `captions-${aspect.replace(':', 'x')}.srt`), toSrt(groups, STYLES.clean));
  }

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
      captions: captionsFile,
      fontsDir: brand.fontFile ? join(root, 'brand', 'fonts') : null,
      logo: brand.logo && (brand.logoOnVideo ?? true) ? { file: brand.logo, position: brand.logoPosition, size: 0.1, opacity: 0.85 } : null,
    },
    { work, out, signal, onProgress: progress(0.35, 1) },
  );
  return { ...result, width, height, aspect, warnings, scenes: edit.length, relative: relative(root, out).replace(/\\/g, '/') };
}

