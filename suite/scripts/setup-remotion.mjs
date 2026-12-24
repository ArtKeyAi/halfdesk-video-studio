// Install Remotion (gated: approval): puts Remotion, its browser and Remotion's own agent skills in the studio's
// remotion/ folder, on this computer only. Remotion has its own licence (free for people and companies of up to three,
// paid above that), so it's never part of the suite, and a person says yes first. Safe to run again: it updates.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startJob } from './lib/jobs.mjs';
import { engineHome, remotionState } from './lib/remotion.mjs';
import { done, fail, main, readJson, ROOT, writeJson } from './lib/studio.mjs';

/** The skills installer Remotion's own docs use (remotion.dev/docs/cli/create-video), pinned. */
const SKILLS = ['-y', '--loglevel=error', 'skills@1.7.0', 'add', 'remotion-dev/skills', '--agent', 'universal', '--skill', '*', '--yes'];

/** Runs npm or npx in the engine's folder. On Windows they're .cmd files, which only a shell starts. */
function npm(program, args, { cwd, env = {}, timeoutMs = 900_000 } = {}) {
  return new Promise((resolve, reject) => {
    const windows = process.platform === 'win32';
    const child = windows
      ? spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', `${program}.cmd ${args.join(' ')}`], { cwd, windowsHide: true, env: { ...process.env, ...env, ELECTRON_RUN_AS_NODE: undefined } })
      : spawn(program, args, { cwd, env: { ...process.env, ...env } });
    let said = '';
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.stdout?.on('data', (chunk) => (said += chunk));
    child.stderr?.on('data', (chunk) => (said += chunk));
    child.once('error', (error) => reject(error));
    child.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(said);
      else reject(new Error(said.trim().split('\n').slice(-4).join(' ').slice(0, 400) || `${program} stopped with ${code}`));
    });
  });
}

await main(async () => {
  const home = engineHome(ROOT);
  const wanted = readJson(join(home, 'engine.json'), null);
  if (!wanted) fail("The studio's remotion folder is missing. Update Video Studio and try again.");
  const version = wanted.dependencies.remotion;
  const job = startJob({ kind: 'setup', title: 'Installing Remotion' });
  try {
    job.update(0.05, 'Checking Node.js');
    await npm('npm', ['--version'], { cwd: home }).catch(() => {
      throw new Error('Node.js is needed to install Remotion. Get it from https://nodejs.org (the LTS version), restart Halfdesk and try again.');
    });
    if (remotionState(ROOT).version !== version) {
      job.update(0.1, `Installing Remotion ${version}`);
      copyFileSync(join(home, 'engine.json'), join(home, 'package.json'));
      copyFileSync(join(home, 'engine-lock.json'), join(home, 'package-lock.json'));
      try {
        // No package's own install script runs.
        await npm('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: home });
      } catch (error) {
        // Half an install reads as a broken one: leave none.
        rmSync(join(home, 'package.json'), { force: true });
        rmSync(join(home, 'package-lock.json'), { force: true });
        throw new Error(`Remotion didn't install: ${error.message}`);
      }
    }
    job.update(0.6, "Getting Remotion's browser");
    const { ensureBrowser } = createRequire(join(home, 'package.json'))('@remotion/renderer');
    await ensureBrowser({ logLevel: 'error' });
    job.update(0.8, "Getting Remotion's skills");
    let skills = [];
    let skillsNote = '';
    try {
      await npm('npx', SKILLS, { cwd: home, env: { DISABLE_TELEMETRY: '1', DO_NOT_TRACK: '1' }, timeoutMs: 240_000 });
    } catch (error) {
      skillsNote = ` Its skills didn't download (${error.message.slice(0, 120)}); run this again to get them.`;
    }
    const folder = join(home, '.agents', 'skills');
    if (existsSync(folder)) skills = readdirSync(folder).filter((name) => existsSync(join(folder, name, 'SKILL.md')));
    const state = remotionState(ROOT);
    if (!state.installed) throw new Error("Remotion's files aren't complete. Run Install Remotion again.");
    // Only npm needs these. Left behind, they'd travel in an export of this studio and make the app ask for an install.
    for (const name of ['package.json', 'package-lock.json']) rmSync(join(home, name), { force: true });
    // The app hides node_modules from the dashboard, so this says it's here.
    writeJson(join(home, 'installed.json'), { version: state.version, skills, installedAt: new Date().toISOString() });
    job.finish({ version: state.version, skills: skills.length });
    done(`Remotion ${state.version} is ready, with ${skills.length} of Remotion's own skills. Videos use the editorial look from now on.${skillsNote}`, { version: state.version, skills });
  } catch (error) {
    job.failed(error);
    throw error;
  }
});
