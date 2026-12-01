// What every action shares: the suite folder, the collections' rows in and their changes out, the result line, the
// brand kit, and safe paths. The app runs each script with the suite folder as its working directory.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export const ROOT = process.cwd();

/** The rows of every collection, by collection name: `[{ id, ...fields }]`. */
export function records() {
  const file = process.env.DASHAGENT_RECORDS_IN;
  if (!file || !existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

export function rowsOf(name) {
  return records()[name] ?? [];
}

export function rowOf(name, id) {
  return rowsOf(name).find((row) => row.id === id) ?? null;
}

/** Records a change to a row; the app applies the changes when the action ends well. */
/** Each collection's key field (suite.yaml): a new row must carry it. */
const KEYS = { ideas: 'slug', series: 'slug', videos: 'slug', releases: 'id', assets: 'id', renders: 'id', thumbnails: 'id' };

export function upsert(collection, id, fields) {
  const out = process.env.DASHAGENT_RECORDS_OUT;
  if (!out) return;
  const key = KEYS[collection];
  appendFileSync(out, `${JSON.stringify({ collection, op: 'upsert', id, fields: clean({ ...(key ? { [key]: id } : {}), ...fields }) })}\n`);
}

export function remove(collection, id) {
  const out = process.env.DASHAGENT_RECORDS_OUT;
  if (!out) return;
  appendFileSync(out, `${JSON.stringify({ collection, op: 'delete', id })}\n`);
}

/** Leaves out undefined and null, and rounds numbers to sensible precision. */
function clean(fields) {
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    result[key] = typeof value === 'number' && !Number.isInteger(value) ? Math.round(value * 100) / 100 : value;
  }
  return result;
}

/** The action's answer: a JSON output for the dashboard and a `RESULT: ok` line for people. */
export function done(summary, output = {}) {
  const file = process.env.DASHAGENT_OUTPUT;
  const payload = { ok: true, summary, ...output };
  if (file) writeFileSync(file, JSON.stringify(payload));
  console.log(`RESULT: ok - ${summary}`);
}

/** Ends the action as failed, with the reason said plainly. */
export function fail(reason, output = {}) {
  const file = process.env.DASHAGENT_OUTPUT;
  if (file) writeFileSync(file, JSON.stringify({ ok: false, summary: reason, ...output }));
  console.log(`RESULT: failed - ${reason}`);
  process.exit(1);
}

/** Runs an action's main function, turning any thrown error into a plain failure line. */
export async function main(fn) {
  try {
    await fn();
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}

/** A path inside the suite folder, or an error. Accepts forward or back slashes. */
export function inside(path) {
  if (!path) throw new Error('No file given.');
  const full = isAbsolute(path) ? resolve(path) : resolve(ROOT, path);
  const rel = relative(ROOT, full);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`${path} is outside the studio folder.`);
  return full;
}

/** Forward-slash path relative to the suite folder, as rows and the dashboard use. */
export function rel(path) {
  return relative(ROOT, path).split(sep).join('/');
}

export const slugOk = (slug) => typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug);

/** A video's folder, checked. */
export function videoDir(slug) {
  if (!slugOk(slug)) throw new Error(`"${slug ?? ''}" isn't a video slug (lowercase letters, digits and hyphens).`);
  return join(ROOT, 'videos', slug);
}

export function readJson(file, fallback = null) {
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch {
    return fallback;
  }
}

/** Writes JSON through a temp file, so a reader never sees half a file. */
export function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  const temp = `${file}.tmp-${process.pid}`;
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(temp, file);
}

/** An argument that the app filled from an empty input arrives as '' (or the template text if unfilled). */
export function arg(index, fallback = '') {
  const value = process.argv[2 + index];
  if (value === undefined || value === '' || /^\{\{.*\}\}$/.test(value)) return fallback;
  return value;
}

/** Frontmatter and body of a Markdown file. */
export function frontmatter(text) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { fields: {}, body: text };
  const fields = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim().replace(/^["']|["']$/g, '');
    if (/^-?\d+(\.\d+)?$/.test(value)) value = Number(value);
    fields[kv[1]] = value;
  }
  return { fields, body: text.slice(m[0].length) };
}

/** A key's value, or null when it's unset or a dev placeholder (dashagent dev gives every key one). */
export function setting(name) {
  const value = process.env[name];
  return value && !value.startsWith('dev-placeholder-') ? value : null;
}

export const today = () => new Date().toISOString().slice(0, 10);

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 6)
    .join('-') || 'video';
}

/** Where third-party services are, so tests can point them at a local fake (STUDIO_API_BASE, never set in the app). */
export function apiBase(real) {
  const fake = process.env.STUDIO_API_BASE;
  if (!fake) return real;
  const url = new URL(real);
  return `${fake.replace(/\/+$/, '')}/${url.host}${url.pathname.replace(/\/+$/, '')}`;
}
