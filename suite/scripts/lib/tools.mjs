// Finds the external programs the studio uses: ffmpeg and ffprobe (installed by the user, never bundled).
import { existsSync, readdirSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';

const exe = process.platform === 'win32' ? '.exe' : '';

function onPath(name, env = process.env) {
  const path = env.PATH ?? env.Path ?? '';
  for (const dir of path.split(delimiter)) {
    if (!dir) continue;
    const file = join(dir, name + exe);
    if (existsSync(file)) return file;
  }
  return null;
}

/** Places a Windows install may have put ffmpeg without PATH being updated in this process yet. */
function windowsGuesses(name, env = process.env) {
  const guesses = [];
  const local = env.LOCALAPPDATA;
  if (local) {
    guesses.push(join(local, 'Microsoft', 'WinGet', 'Links', name + exe));
    const packages = join(local, 'Microsoft', 'WinGet', 'Packages');
    try {
      for (const pkg of readdirSync(packages).filter((dir) => /ffmpeg/i.test(dir))) {
        for (const inner of readdirSync(join(packages, pkg))) guesses.push(join(packages, pkg, inner, 'bin', name + exe));
      }
    } catch {
      // No winget packages folder.
    }
  }
  if (env.USERPROFILE) guesses.push(join(env.USERPROFILE, 'scoop', 'shims', name + exe));
  if (env.PROGRAMDATA) guesses.push(join(env.PROGRAMDATA, 'chocolatey', 'bin', name + exe));
  guesses.push(join('C:\\', 'ffmpeg', 'bin', name + exe));
  return guesses;
}

function find(name, env = process.env) {
  const override = env.FFMPEG_PATH && !env.FFMPEG_PATH.startsWith('dev-placeholder-') ? env.FFMPEG_PATH : null;
  if (override) {
    // FFMPEG_PATH may name ffmpeg itself or its folder; ffprobe sits beside it.
    const dir = /ffmpeg(\.exe)?$/i.test(override) ? dirname(override) : override;
    const file = join(dir, name + exe);
    if (existsSync(file)) return file;
  }
  return onPath(name, env) ?? (process.platform === 'win32' ? windowsGuesses(name, env).find((file) => existsSync(file)) : null) ?? null;
}

export function findFfmpeg(env) {
  return find('ffmpeg', env);
}

export function findFfprobe(env) {
  return find('ffprobe', env);
}

export function ffmpegPath() {
  const found = findFfmpeg();
  if (!found) throw new Error('ffmpeg isn\'t installed. Install it (on Windows: winget install Gyan.FFmpeg), then try again.');
  return found;
}

export function ffprobePath() {
  const found = findFfprobe();
  if (!found) throw new Error('ffprobe isn\'t installed. It comes with ffmpeg (on Windows: winget install Gyan.FFmpeg).');
  return found;
}
