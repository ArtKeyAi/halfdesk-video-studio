// Free stock media: footage and photos from Pexels and Pixabay (free keys), music and sound from Openverse (no key;
// CC0, public domain and CC BY only, so it can be used commercially with a credit). Every item keeps its credit.
// The search and the choice of rendition (the smallest file that still fills the frame, in the frame's orientation)
// are ported from MoneyPrinterTurbo (MIT, https://github.com/harry0703/MoneyPrinterTurbo, app/services/material.py).
// See THIRD_PARTY.md.
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { connect } from './services.mjs';
import { apiBase } from './studio.mjs';

export const SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
const orientation = (aspect) => (aspect === '9:16' ? 'portrait' : aspect === '16:9' ? 'landscape' : 'square');
const real = (value) => typeof value === 'string' && value && !value.startsWith('dev-placeholder-');

let stock = null;

/**
 * The stock keys, `{ pexels, pixabay }` (null when not connected), through Halfdesk's connection helper without
 * waiting (stock is optional), or from the environment outside Halfdesk. `ask` names one to wait for when neither is
 * connected: the run pauses and Halfdesk asks the person to connect it.
 */
export async function stockKeys({ ask = null } = {}) {
  const keyOf = async (service, name, wait = false) => {
    const connection = await connect(service, { wait }).catch(() => null);
    const value = connection?.keys?.[name] ?? process.env[name];
    return real(value) ? value : null;
  };
  stock ??= { pexels: await keyOf('pexels', 'PEXELS_API_KEY'), pixabay: await keyOf('pixabay', 'PIXABAY_API_KEY') };
  if (ask && !stock.pexels && !stock.pixabay) stock[ask] = await keyOf(ask, ask === 'pexels' ? 'PEXELS_API_KEY' : 'PIXABAY_API_KEY', true);
  return stock;
}

/** A failed search says why in words, never with the key in it. */
async function getJson(url, init, provider) {
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  } catch (error) {
    throw new Error(`${provider} didn't answer (${error.cause?.code ?? error.name}).`);
  }
  if (response.status === 401 || response.status === 403) throw new Error(`${provider} refused the API key. Check it in Connect.`);
  if (response.status === 429) throw new Error(`${provider}'s free limit is used up for now. Try again in an hour.`);
  if (!response.ok) throw new Error(`${provider} answered ${response.status}.`);
  try {
    return await response.json();
  } catch {
    throw new Error(`${provider} sent something that isn't JSON.`);
  }
}

const matches = (w, h, aspect) => (aspect === '9:16' ? h > w : aspect === '16:9' ? w > h : true);

/** Pexels videos: [{ id, provider, kind, url, preview, width, height, duration, credit, creditUrl, page, license }]. */
async function pexelsVideos(query, aspect, minSeconds, key) {
  const [W, H] = SIZES[aspect];
  const params = new URLSearchParams({ query, per_page: '20', ...(aspect === '1:1' ? {} : { orientation: orientation(aspect) }) });
  const body = await getJson(`${apiBase('https://api.pexels.com/videos/search')}?${params}`, { headers: { Authorization: key } }, 'Pexels');
  const items = [];
  for (const v of body.videos ?? []) {
    if (typeof v.duration !== 'number' || v.duration < minSeconds) continue;
    const files = (v.video_files ?? []).filter((f) => f.link && f.width && f.height && (aspect === '1:1' || matches(f.width, f.height, aspect)));
    const fills = files.filter((f) => f.width >= W * 0.66 && f.height >= H * 0.66).sort((a, b) => a.width * a.height - b.width * b.height);
    const pick = fills[0] ?? files.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!pick) continue;
    items.push({
      id: `pexels-${v.id}`, provider: 'pexels', kind: 'footage', url: pick.link, preview: v.image, width: pick.width, height: pick.height,
      duration: v.duration, credit: `Video by ${v.user?.name ?? 'a Pexels creator'} on Pexels`, creditUrl: v.url, license: 'Pexels License',
    });
  }
  return items;
}

async function pexelsPhotos(query, aspect, key) {
  const params = new URLSearchParams({ query, per_page: '20', ...(aspect === '1:1' ? { orientation: 'square' } : { orientation: orientation(aspect) }) });
  const body = await getJson(`${apiBase('https://api.pexels.com/v1/search')}?${params}`, { headers: { Authorization: key } }, 'Pexels');
  return (body.photos ?? []).map((p) => ({
    id: `pexels-${p.id}`, provider: 'pexels', kind: 'photo', url: p.src?.large2x ?? p.src?.original, preview: p.src?.medium, width: p.width, height: p.height,
    credit: `Photo by ${p.photographer ?? 'a Pexels photographer'} on Pexels`, creditUrl: p.url, license: 'Pexels License', title: p.alt,
  }));
}

async function pixabayVideos(query, aspect, minSeconds, key) {
  const [W, H] = SIZES[aspect];
  const params = new URLSearchParams({ key, q: query, per_page: '30', safesearch: 'true', video_type: 'film' });
  const body = await getJson(`${apiBase('https://pixabay.com/api/videos/')}?${params}`, {}, 'Pixabay');
  const items = [];
  for (const hit of body.hits ?? []) {
    if (typeof hit.duration !== 'number' || hit.duration < minSeconds) continue;
    const files = Object.values(hit.videos ?? {}).filter((f) => f?.url && f.width && f.height && matches(f.width, f.height, aspect));
    const fills = files.filter((f) => f.width >= W * 0.66 && f.height >= H * 0.66).sort((a, b) => a.width * a.height - b.width * b.height);
    const pick = fills[0] ?? files.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (!pick) continue;
    items.push({
      id: `pixabay-${hit.id}`, provider: 'pixabay', kind: 'footage', url: pick.url, preview: pick.thumbnail ?? null, width: pick.width, height: pick.height,
      duration: hit.duration, credit: `Video by ${hit.user ?? 'a Pixabay creator'} on Pixabay`, creditUrl: hit.pageURL, license: 'Pixabay Content License', title: hit.tags,
    });
  }
  return items;
}

async function pixabayPhotos(query, aspect, key) {
  const params = new URLSearchParams({ key, q: query, per_page: '30', safesearch: 'true', image_type: 'photo', ...(aspect === '1:1' ? {} : { orientation: aspect === '9:16' ? 'vertical' : 'horizontal' }) });
  const body = await getJson(`${apiBase('https://pixabay.com/api/')}?${params}`, {}, 'Pixabay');
  return (body.hits ?? []).map((hit) => ({
    id: `pixabay-${hit.id}`, provider: 'pixabay', kind: 'photo', url: hit.largeImageURL, preview: hit.webformatURL, width: hit.imageWidth, height: hit.imageHeight,
    credit: `Photo by ${hit.user ?? 'a Pixabay photographer'} on Pixabay`, creditUrl: hit.pageURL, license: 'Pixabay Content License', title: hit.tags,
  }));
}

/** Footage or photos for a query, from the providers whose keys are set, Pexels first. */
export async function searchStock(query, { kind = 'footage', aspect = '9:16', minSeconds = 4 } = {}) {
  const keys = await stockKeys();
  const results = [];
  const errors = [];
  const tries = [];
  if (keys.pexels) tries.push(kind === 'photo' ? () => pexelsPhotos(query, aspect, keys.pexels) : () => pexelsVideos(query, aspect, minSeconds, keys.pexels));
  if (keys.pixabay) tries.push(kind === 'photo' ? () => pixabayPhotos(query, aspect, keys.pixabay) : () => pixabayVideos(query, aspect, minSeconds, keys.pixabay));
  for (const attempt of tries) {
    try {
      results.push(...(await attempt()));
    } catch (error) {
      errors.push(error.message);
    }
  }
  if (results.length === 0 && errors.length) throw new Error(errors.join(' '));
  return results;
}

const OPENVERSE_LICENSES = { cc0: 'CC0', pdm: 'Public domain', by: 'CC BY' };

/** Music or sound from Openverse, CC0 / public domain / CC BY only: [{ id, title, url, duration, credit, creditUrl, license }]. */
export async function searchAudio(query, { category = 'music', minSeconds = 20 } = {}) {
  // Anonymous requests may ask for at most 20 results (more needs Openverse credentials).
  const params = new URLSearchParams({ q: query, license: 'cc0,pdm,by', page_size: '20', ...(category ? { category } : {}) });
  const body = await getJson(`${apiBase('https://api.openverse.org/v1/audio/')}?${params}`, { headers: { 'User-Agent': 'VideoStudio/0.1 (Halfdesk suite)' } }, 'Openverse');
  return (body.results ?? [])
    .filter((r) => r.url && OPENVERSE_LICENSES[r.license] && (!r.duration || r.duration / 1000 >= minSeconds) && !/\.(mid|midi)$/i.test(r.url))
    .map((r) => ({
      id: `openverse-${r.id}`, provider: 'openverse', kind: category === 'sound_effect' ? 'sound' : 'music', url: r.url, title: r.title ?? query,
      duration: r.duration ? r.duration / 1000 : null, filetype: r.filetype ?? (r.url.split('.').pop() || 'mp3'),
      credit: `"${r.title ?? 'Untitled'}" by ${r.creator ?? 'unknown'} (${OPENVERSE_LICENSES[r.license]}${r.license_version ? ` ${r.license_version}` : ''}), via Openverse`,
      creditUrl: r.foreign_landing_url ?? r.license_url ?? null,
      license: `${OPENVERSE_LICENSES[r.license]}${r.license_version && r.license !== 'cc0' ? ` ${r.license_version}` : ''}`,
    }));
}

/** Downloads a file (through a temp name, so a stopped download never leaves half a file). Max 400 MB. */
export async function download(url, file) {
  if (existsSync(file) && statSync(file).size > 0) return file;
  mkdirSync(dirname(file), { recursive: true });
  const response = await fetch(url, { signal: AbortSignal.timeout(300_000), headers: { 'User-Agent': 'VideoStudio/0.1 (Halfdesk suite)' } });
  if (!response.ok || !response.body) throw new Error(`The download failed (${response.status}).`);
  const length = Number(response.headers.get('content-length') ?? 0);
  if (length > 400 * 1024 * 1024) throw new Error('That file is over 400 MB; pick a smaller one.');
  const temp = `${file}.part`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
  return file;
}

/** The file extension for a stock item's URL. */
export function extensionOf(item) {
  const fromUrl = /\.(mp4|mov|webm|jpe?g|png|webp|mp3|ogg|wav|flac|m4a)(\?|$)/i.exec(item.url)?.[1]?.toLowerCase();
  if (fromUrl) return fromUrl === 'jpeg' ? 'jpg' : fromUrl;
  if (item.kind === 'footage') return 'mp4';
  if (item.kind === 'photo') return 'jpg';
  // Openverse names Jamendo's MP3s "mp32"; anything unknown is treated as MP3 (ffmpeg reads it by content anyway).
  const type = String(item.filetype ?? '').toLowerCase();
  return ['ogg', 'wav', 'flac', 'm4a', 'opus'].find((t) => type.startsWith(t)) ?? 'mp3';
}
