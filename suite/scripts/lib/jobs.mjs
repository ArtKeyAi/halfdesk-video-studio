// Live progress for long actions, and the render queue. An action's record changes apply only when it ends, so what
// a job is doing right now is a small JSON file under renders/jobs/ that the dashboard watches. A lock file with the
// holder's PID and a heartbeat makes renders wait their turn, and a stopped run never blocks the queue.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, writeJson } from './studio.mjs';

const JOBS = join(ROOT, 'renders', 'jobs');
const STALE_MS = 30_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

/** Keeps only the newest 60 job files. */
function prune() {
  try {
    const files = readdirSync(JOBS)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ f, t: statSync(join(JOBS, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t);
    for (const { f } of files.slice(60)) rmSync(join(JOBS, f), { force: true });
  } catch {
    // Nothing to prune.
  }
}

/**
 * Starts a job: `kind` (render, voiceover, footage, transcribe, sample), the video it's for, and a title.
 * Returns { id, update(progress 0..1, stage), finish(extra), failed(error) }.
 */
export function startJob({ kind, video = null, title, extra = {} }) {
  mkdirSync(JOBS, { recursive: true });
  prune();
  const id = `${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)}-${kind}-${process.pid}`;
  const file = join(JOBS, `${id}.json`);
  const state = { id, kind, video, title, status: 'running', stage: 'Starting', progress: 0, pid: process.pid, startedAt: Date.now(), heartbeat: Date.now(), ...extra };
  let last = 0;
  const save = (force = false) => {
    const now = Date.now();
    if (!force && now - last < 400) return;
    last = now;
    state.heartbeat = now;
    try {
      writeJson(file, state);
    } catch {
      // A busy file on Windows: the next update writes it.
    }
  };
  save(true);
  const beat = setInterval(() => save(true), 5000);
  beat.unref();
  return {
    id,
    state,
    update(progress, stage) {
      if (typeof progress === 'number') state.progress = Math.max(state.progress, Math.min(1, progress));
      if (stage) state.stage = stage;
      state.status = 'running';
      save();
    },
    waiting(stage) {
      state.status = 'queued';
      state.stage = stage;
      save(true);
    },
    finish(more = {}) {
      clearInterval(beat);
      Object.assign(state, { status: 'done', progress: 1, stage: 'Done', finishedAt: Date.now() }, more);
      save(true);
    },
    failed(error) {
      clearInterval(beat);
      Object.assign(state, { status: 'failed', stage: 'Failed', error: String(error?.message ?? error), finishedAt: Date.now() });
      save(true);
    },
  };
}

/** Waits for the named lock (one render at a time), showing the job as queued meanwhile. Returns release(). */
export async function acquire(name, job, { pollMs = 1500 } = {}) {
  mkdirSync(JOBS, { recursive: true });
  const lock = join(JOBS, `${name}.lock`);
  for (;;) {
    let holder = null;
    if (existsSync(lock)) {
      try {
        holder = JSON.parse(readFileSync(lock, 'utf8'));
      } catch {
        holder = null;
      }
    }
    const held = holder && holder.pid !== process.pid && alive(holder.pid) && Date.now() - holder.heartbeat < STALE_MS;
    if (!held) {
      writeFileSync(lock, JSON.stringify({ pid: process.pid, job: job?.id ?? null, heartbeat: Date.now() }));
      // Two waiters may take a free lock at once: the last writer wins, the other waits again.
      await sleep(150);
      const now = JSON.parse(readFileSync(lock, 'utf8'));
      if (now.pid === process.pid) {
        const beat = setInterval(() => {
          try {
            writeFileSync(lock, JSON.stringify({ pid: process.pid, job: job?.id ?? null, heartbeat: Date.now() }));
          } catch {
            // Retried on the next beat.
          }
        }, 5000);
        beat.unref();
        return () => {
          clearInterval(beat);
          try {
            const current = JSON.parse(readFileSync(lock, 'utf8'));
            if (current.pid === process.pid) rmSync(lock, { force: true });
          } catch {
            // Already gone.
          }
        };
      }
    }
    job?.waiting(`Waiting for the render before it`);
    await sleep(pollMs);
  }
}
