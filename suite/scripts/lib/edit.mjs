// The edit: scene clips normalised to the canvas, joined with transitions, then voice, a music bed ducked under the
// voice, burned captions, a logo, and loudness to -14 LUFS, in ffmpeg (an external program the user installs).
// The audio mix follows editly's approach (MIT, https://github.com/mifi/editly, src/audio.ts): amix with weights,
// then normalisation. ffmpeg runs in the work folder with relative paths, so Windows drive colons never need escaping
// inside filter arguments.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { ffmpegPath, ffprobePath } from './tools.mjs';

/** Runs ffmpeg in `cwd`, reporting progress (0..1) from `-progress` against `total` seconds. */
export function ffmpeg(args, { cwd, total, onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath(), ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error', '-progress', 'pipe:1', '-nostats', ...args], { cwd, windowsHide: true });
    let stderr = '';
    let buffer = '';
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const m = /^out_time_us=(\d+)/.exec(line);
        if (m && total) onProgress?.(Math.min(1, Number(m[1]) / 1e6 / total));
      }
    });
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const stop = () => child.kill();
    signal?.addEventListener('abort', stop, { once: true });
    child.once('error', (error) => reject(new Error(`Couldn't start ffmpeg: ${error.message}`)));
    child.once('close', (code) => {
      signal?.removeEventListener('abort', stop);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg failed: ${stderr.trim().split('\n').slice(-3).join(' ') || `code ${code}`}`));
    });
  });
}

/** Media facts from ffprobe: duration, width, height, whether it has audio. */
export function probe(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffprobePath(), ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', file], { windowsHide: true });
    let out = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    child.once('error', reject);
    child.once('close', (code) => {
      if (code !== 0) return reject(new Error(`ffprobe couldn't read ${basename(file)}.`));
      const json = JSON.parse(out);
      const video = json.streams?.find((s) => s.codec_type === 'video');
      resolve({ duration: Number(json.format?.duration ?? 0), width: video?.width ?? 0, height: video?.height ?? 0, audio: !!json.streams?.some((s) => s.codec_type === 'audio') });
    });
  });
}

/** The first hardware H.264 encoder that really encodes here (a tiny test), else libx264. */
export async function pickEncoder(cacheFile) {
  if (cacheFile && existsSync(cacheFile)) {
    try {
      return JSON.parse(readFileSync(cacheFile, 'utf8')).encoder;
    } catch {
      // Test again.
    }
  }
  let encoder = 'libx264';
  const tried = [];
  for (const candidate of ['h264_nvenc', 'h264_qsv', 'h264_amf']) {
    try {
      await ffmpeg(['-f', 'lavfi', '-i', 'color=black:s=640x360:d=0.2', '-c:v', candidate, '-f', 'null', '-']);
      encoder = candidate;
      break;
    } catch (error) {
      tried.push({ encoder: candidate, error: String(error.message).slice(0, 300) });
    }
  }
  if (cacheFile) {
    mkdirSync(dirname(cacheFile), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify({ encoder, tried, checkedAt: new Date().toISOString() }));
  }
  return encoder;
}

function videoCodec(encoder, quality) {
  const final = quality === 'final';
  switch (encoder) {
    case 'h264_nvenc':
      return ['-c:v', 'h264_nvenc', '-preset', final ? 'p6' : 'p3', '-rc', 'vbr', '-cq', final ? '21' : '26', '-b:v', '0'];
    case 'h264_qsv':
      return ['-c:v', 'h264_qsv', '-global_quality', final ? '21' : '27'];
    case 'h264_amf':
      return ['-c:v', 'h264_amf', '-quality', final ? 'quality' : 'speed', '-rc', 'cqp', '-qp_i', final ? '20' : '26', '-qp_p', final ? '22' : '28'];
    default:
      return ['-c:v', 'libx264', '-preset', final ? 'medium' : 'veryfast', '-crf', final ? '19' : '24'];
  }
}

/** Burns a styled captions file into a finished video, keeping its sound as it is. For Export's copies. */
export async function burnCaptions({ video, captions, out, work, quality = 'final', encoder = 'libx264', fontsDir = null }) {
  mkdirSync(work, { recursive: true });
  // Plain names inside the working folder: a drive letter or an apostrophe in a filter's path needs escaping.
  copyFileSync(captions, join(work, 'export.ass'));
  let fonts = '';
  if (fontsDir && existsSync(fontsDir)) {
    mkdirSync(join(work, 'fonts'), { recursive: true });
    for (const file of readdirSync(fontsDir)) if (/\.(ttf|otf|ttc)$/i.test(file)) copyFileSync(join(fontsDir, file), join(work, 'fonts', file));
    fonts = ':fontsdir=fonts';
  }
  await ffmpeg(['-i', video, '-vf', `subtitles=export.ass${fonts}`, ...videoCodec(encoder, quality), '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out], { cwd: work });
}

const even = (n) => Math.round(n / 2) * 2;

/** One scene as a silent clip of exactly `length` seconds at the canvas size. */
export async function sceneClip(scene, { width, height, fps, length, work, index }) {
  const out = `scene-${String(index).padStart(3, '0')}.mp4`;
  const canvas = `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1`;
  const tail = ['-an', '-r', String(fps), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-t', length.toFixed(3), out];
  const frames = Math.max(1, Math.round(length * fps));
  if (scene.type === 'color') {
    await ffmpeg(['-f', 'lavfi', '-i', `color=c=${scene.color ?? '#101114'}:s=${width}x${height}:r=${fps}`, ...tail], { cwd: work });
  } else if (scene.type === 'image') {
    // A slow push-in (Ken Burns) on a still, drawn at twice the size so the move stays smooth.
    const zoomTo = scene.zoom ?? 1.12;
    const step = ((zoomTo - 1) / frames).toFixed(6);
    const [w2, h2] = [even(width * 2), even(height * 2)];
    // `contain` (a screenshot): the whole picture over a blurred, darker copy that fills the frame; else cropped to fill.
    const fill =
      scene.fit === 'contain'
        ? `split[bg][fg];[bg]scale=${w2}:${h2}:force_original_aspect_ratio=increase,crop=${w2}:${h2},boxblur=40:2,eq=brightness=-0.12[blur];[fg]scale=${w2}:${h2}:force_original_aspect_ratio=decrease[pic];[blur][pic]overlay=(W-w)/2:(H-h)/2`
        : `scale=${w2}:${h2}:force_original_aspect_ratio=increase,crop=${w2}:${h2}`;
    const vf = `${fill},zoompan=z='min(zoom+${step},${zoomTo})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${width}x${height}:fps=${fps},setsar=1`;
    await ffmpeg(['-loop', '1', '-i', scene.file, '-vf', vf, '-frames:v', String(frames), ...tail], { cwd: work });
  } else {
    // Footage or a rendered motion clip: cropped to fill, looped if short, held on its last frame if needed.
    const facts = await probe(join(work, scene.file));
    const from = scene.from ?? 0;
    const loop = facts.duration > 0 && facts.duration - from < length && scene.type === 'footage' ? ['-stream_loop', '-1'] : [];
    const hold = scene.type === 'motion' && facts.duration < length ? `,tpad=stop_mode=clone:stop_duration=${(length - facts.duration + 0.1).toFixed(3)}` : '';
    await ffmpeg([...loop, '-ss', String(from), '-i', scene.file, '-vf', `${canvas},fps=${fps}${hold}`, ...tail], { cwd: work });
  }
  if (scene.overlay) {
    // A transparent motion clip (a lower third, a callout) over the scene, from `overlayAt` seconds in.
    const base = `base-${String(index).padStart(3, '0')}.mp4`;
    copyFileSync(join(work, out), join(work, base));
    const at = (scene.overlayAt ?? 0.3).toFixed(3);
    await ffmpeg(['-i', base, '-itsoffset', at, '-i', scene.overlay, '-filter_complex', '[1:v]format=rgba[o];[0:v][o]overlay=0:0:eof_action=pass:format=auto,format=yuv420p', ...tail], { cwd: work });
  }
  return out;
}

const POSITIONS = {
  'top-right': (m) => `x=W-w-${m}:y=${m}`,
  'top-left': (m) => `x=${m}:y=${m}`,
  'bottom-right': (m) => `x=W-w-${m}:y=H-h-${m}`,
  'bottom-left': (m) => `x=${m}:y=H-h-${m}`,
};

/**
 * Renders the edit to `out`. `edit`:
 * { width, height, fps, scenes: [{ type, file?, color?, duration, transition?: { type, duration } }],
 *   picture?: { file, audio, duration } (the whole picture, already drawn, instead of scenes; its sounds are mixed in),
 *   voice?, voiceOffset?, music?: { file, volume }, captions?, fontsDir?, logo?: { file, position, size }, quality, encoder }
 * Files are paths; they're copied into `work` and used by name. Progress goes to onProgress(fraction, stage).
 */
export async function renderEdit(edit, { work, out, onProgress, signal }) {
  const { width, height, fps = 30, scenes = [], picture = null } = edit;
  mkdirSync(work, { recursive: true });
  const local = (file, name) => {
    const target = name ?? `${basename(file, extname(file)).replace(/[^\w.-]/g, '_')}${extname(file)}`;
    const into = join(work, target);
    // Copied again whenever the source changed since (a new take of the voice, a re-rendered scene).
    const fresh = existsSync(into) && statSync(into).size === statSync(file).size && statSync(into).mtimeMs >= statSync(file).mtimeMs;
    if (!fresh) copyFileSync(file, into);
    return target;
  };
  // 1. Scene clips. Each but the last runs on under the next scene's transition.
  const clips = [];
  for (const [i, scene] of scenes.entries()) {
    const next = scenes[i + 1];
    const overlap = next ? Math.max(1 / fps, next.transition?.duration ?? 0) : 0;
    // Half a second more than needed: xfade drops the extra, and a first input that ends exactly where a
    // one-frame cut ends would end the whole chain there.
    const length = scene.duration + overlap + 0.5;
    const prepared = scene.file ? { ...scene, file: local(scene.file, `src-${String(i).padStart(3, '0')}${extname(scene.file)}`) } : scene;
    clips.push({ file: await sceneClip(prepared, { width, height, fps, length, work, index: i }), length, scene });
    onProgress?.(0.4 * ((i + 1) / scenes.length), `Preparing scene ${i + 1} of ${scenes.length}`);
  }
  const total = picture ? picture.duration : scenes.reduce((sum, s) => sum + s.duration, 0);

  // 2. The join, captions, logo and audio, in one pass.
  const inputs = picture ? ['-i', local(picture.file, 'picture.mp4')] : clips.flatMap((clip) => ['-i', clip.file]);
  const filters = [];
  let label = '[0:v]';
  let offset = 0;
  for (let i = 1; i < clips.length; i++) {
    offset += scenes[i - 1].duration;
    const t = scenes[i].transition ?? { type: 'cut' };
    const type = t.type === 'cut' || !t.type ? 'fade' : t.type;
    const duration = t.type === 'cut' || !t.type ? 1 / fps : t.duration ?? 0.4;
    // Each clip runs on by the next transition's length, so every transition starts where its scene starts.
    filters.push(`${label}[${i}:v]xfade=transition=${type}:duration=${duration.toFixed(3)}:offset=${offset.toFixed(3)}[v${i}]`);
    label = `[v${i}]`;
  }
  let videoLabel = label;
  let next = picture ? 1 : clips.length;
  if (edit.captions) {
    const ass = local(edit.captions, 'captions.ass');
    const fonts = edit.fontsDir && existsSync(edit.fontsDir) ? ':fontsdir=fonts' : '';
    if (fonts) mkdirSync(join(work, 'fonts'), { recursive: true });
    filters.push(`${videoLabel}subtitles=${ass}${fonts}[vc]`);
    videoLabel = '[vc]';
  }
  if (edit.logo?.file) {
    inputs.push('-i', local(edit.logo.file, `logo${extname(edit.logo.file)}`));
    const size = Math.round(Math.min(width, height) * (edit.logo.size ?? 0.12));
    const margin = Math.round(Math.min(width, height) * 0.04);
    filters.push(`[${next}:v]scale=${size}:-1,format=rgba,colorchannelmixer=aa=${edit.logo.opacity ?? 0.9}[logo]`);
    filters.push(`${videoLabel}[logo]overlay=${(POSITIONS[edit.logo.position] ?? POSITIONS['top-right'])(margin)}[vl]`);
    videoLabel = '[vl]';
    next++;
  }
  let audioLabel = null;
  if (edit.voice) {
    inputs.push('-i', local(edit.voice, 'voice.wav'));
    const delay = Math.round((edit.voiceOffset ?? 0) * 1000);
    filters.push(`[${next}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delay}|${delay},apad[voice]`);
    audioLabel = '[voice]';
    next++;
  }
  if (edit.music?.file) {
    inputs.push('-stream_loop', '-1', '-i', local(edit.music.file, `music${extname(edit.music.file)}`));
    const volume = edit.music.volume ?? 0.18;
    const fadeOut = Math.max(0, total - 1.5);
    filters.push(`[${next}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${volume},afade=t=in:d=1,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.5[music]`);
    if (edit.voice) {
      // Duck the music under the voice: the voice drives a compressor on the music.
      filters.push(`${audioLabel}asplit=2[vmix][vkey]`);
      filters.push('[music][vkey]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=400:makeup=1[ducked]');
      filters.push('[vmix][ducked]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mixed]');
      audioLabel = '[mixed]';
    } else {
      audioLabel = '[music]';
    }
    next++;
  }
  if (picture?.audio) {
    // Clicks, typing and pops from the picture, already set to sit under the voice.
    filters.push('[0:a]aresample=48000,aformat=channel_layouts=stereo,apad[sounds]');
    if (audioLabel) {
      filters.push(`${audioLabel}[sounds]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[withsounds]`);
      audioLabel = '[withsounds]';
    } else {
      audioLabel = '[sounds]';
    }
  }
  if (audioLabel) {
    filters.push(`${audioLabel}loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);
    audioLabel = '[aout]';
  }
  const encoder = edit.encoder ?? 'libx264';
  const args = [
    ...inputs,
    ...(filters.length ? ['-filter_complex', filters.join(';')] : []),
    '-map', videoLabel === '[0:v]' ? '0:v' : videoLabel,
    ...(audioLabel ? ['-map', audioLabel, '-c:a', 'aac', '-b:a', '192k'] : []),
    // A drawn picture with nothing burned over it is copied as it is: no second encode, so no lost sharpness.
    ...(picture && videoLabel === '[0:v]' ? ['-c:v', 'copy'] : [...videoCodec(encoder, edit.quality), '-pix_fmt', 'yuv420p', '-r', String(fps)]),
    '-t', total.toFixed(3),
    '-movflags', '+faststart',
    'final.mp4',
  ];
  const from = picture ? 0 : 0.4;
  await ffmpeg(args, { cwd: work, total, signal, onProgress: (p) => onProgress?.(from + (1 - from) * p, picture ? 'Mixing the sound' : 'Rendering the video') });
  copyFileSync(join(work, 'final.mp4'), out);
  onProgress?.(1, 'Done');
  return { duration: total, encoder: picture && videoLabel === '[0:v]' ? 'remotion' : encoder };
}
