// Public web pages as pictures: one tall, sharp picture of a page and where its words sit, so a scene can point at
// "Install" by its words and the camera can travel down the page. It opens the page in a fresh, headless browser with
// no logins, never clicks anything, and only takes public addresses.
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { launch } from './browser.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether an IP address is this computer, a home or office network, or another place no public page lives. */
export function privateAddress(ip) {
  if (isIP(ip) === 6) {
    const six = ip.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(six);
    if (mapped) return privateAddress(mapped[1]);
    // An IPv4 address in IPv6 clothes, the way URLs spell it (::ffff:7f00:1), and its other two disguises.
    const hex = /^(?:::ffff:|64:ff9b::|::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(six);
    if (hex) {
      const [high, low] = [parseInt(hex[1], 16), parseInt(hex[2], 16)];
      return privateAddress([high >> 8, high & 255, low >> 8, low & 255].join('.'));
    }
    return six === '::1' || six === '::' || /^(fc|fd|fe[89ab])/.test(six);
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** The address of a public page, or an error that says what to do instead. */
export async function publicPage(text) {
  let url;
  try {
    url = new URL(String(text ?? '').trim());
  } catch {
    throw new Error("Give the page's full address, starting with https://.");
  }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error("Give the page's full address, starting with https://.");
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const elsewhere = 'Only public pages can be captured this way. For a page on this computer or behind a sign-in, use Capture screenshots, or put a picture in media/uploads.';
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) throw new Error(elsewhere);
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (addresses.length === 0) throw new Error(`${host} can't be found. Check the address.`);
  if (addresses.some(privateAddress)) throw new Error(elsewhere);
  return url;
}

/** The page's width for a video's shape: narrow for a phone frame, so its own text is big; wide for a wide one. */
export const VIEW = { '9:16': { width: 680, height: 900, scale: 2.4 }, '1:1': { width: 860, height: 860, scale: 2 }, '16:9': { width: 1360, height: 800, scale: 1.5 } };
/** The tallest picture taken, in the page's own pixels (browsers can't draw past 16,384 real ones). */
const TALLEST = 6200;

// Runs in the page: every short text a person would read, with the box of the text itself, in page pixels.
const READ = `(() => {
  const out = [];
  const seen = new Set();
  const add = (el, text) => {
    const clean = text.replace(/\\s+/g, ' ').trim();
    if (clean.length < 2 || clean.length > 180) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    let r = range.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.right < 4 || r.left > innerWidth - 4) return;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || Number(style.opacity) < 0.05) return;
    const key = clean + Math.round(r.left) + Math.round(r.top + scrollY);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ text: clean, tag: el.tagName.toLowerCase(), x: r.left, y: r.top + scrollY, w: r.width, h: r.height });
  };
  for (const el of document.querySelectorAll('h1,h2,h3,h4,a,button,summary,label,li,p,td,th,code,pre,figcaption,dt,dd,strong,span,div,[role=button]')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (/^(SPAN|DIV)$/.test(el.tagName) && !own) continue;
    add(el, el.innerText || '');
    if (out.length >= 500) break;
  }
  for (const img of document.images) {
    const r = img.getBoundingClientRect();
    if (img.alt && r.width > 40 && r.height > 20 && out.length < 560) out.push({ text: img.alt.slice(0, 180), tag: 'img', x: r.left, y: r.top + scrollY, w: r.width, h: r.height });
  }
  return { title: document.title, height: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0), boxes: out };
})()`;

// Runs in the page: its big pictures (a product's own screenshots, mostly), each with its caption or alt text.
const PICTURES = `(() => {
  const found = [];
  const seen = new Set();
  for (const img of document.images) {
    const r = img.getBoundingClientRect();
    if (r.width < 160 || r.height < 90) continue;
    const candidates = (img.srcset || '').split(',').map((c) => c.trim().split(/\\s+/)).filter((c) => c[0]).map(([src, size]) => ({ src, size: parseFloat(size) || 0 })).sort((a, b) => b.size - a.size);
    const src = candidates[0] ? new URL(candidates[0].src, location.href).href : img.currentSrc || img.src;
    if (!/^https?:/.test(src) || seen.has(src)) continue;
    seen.add(src);
    let caption = img.closest('figure')?.querySelector('figcaption')?.innerText || img.alt || '';
    for (let el = img.parentElement, i = 0; el && !caption && i < 4; el = el.parentElement, i += 1) {
      const text = (el.innerText || '').trim();
      if (text.length > 240) break;
      caption = text;
    }
    found.push({ src, alt: caption.replace(/\\s+/g, ' ').trim().slice(0, 200) });
  }
  return found.slice(0, 8);
})()`;

const KINDS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
/** A picture from a public address, or null when it's missing, too big or not a still picture. */
async function fetchPicture({ src, alt }) {
  try {
    await publicPage(src);
    const response = await fetch(src, { signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'VideoStudio/0.3 (Halfdesk suite)' } });
    await publicPage(response.url);
    const type = KINDS[(response.headers.get('content-type') ?? '').split(';')[0].trim()];
    if (!response.ok || !type || Number(response.headers.get('content-length') ?? 0) > 8e6) return null;
    const data = Buffer.from(await response.arrayBuffer());
    return data.length > 8e6 ? null : { type, alt, data };
  } catch {
    return null;
  }
}

/**
 * Takes the picture. Returns { image (PNG bytes), url (where it ended up), title, w, h, boxes, pictures } with every
 * box in the picture's own pixels, and the page's own big pictures.
 */
export async function capturePage(address, { aspect = '9:16', dark = false } = {}) {
  const url = await publicPage(address);
  const view = VIEW[aspect] ?? VIEW['9:16'];
  const browser = await launch();
  try {
    const page = await browser.newPage(view.width, view.height);
    await page.send('Emulation.setDeviceMetricsOverride', { width: view.width, height: view.height, deviceScaleFactor: view.scale, mobile: false });
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    await page.send('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
    await page.goto(url.href);
    // A redirect can land anywhere: the page it ended on has to be public too.
    const landed = await publicPage(await page.evaluate('location.href'));
    await sleep(1200);
    // Scroll through once, so pictures that load on the way are in, then back to the top.
    await page.evaluate(`(async () => { const end = Math.min(document.documentElement.scrollHeight, ${TALLEST}); for (let y = 0; y < end; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]); })()`);
    // Banners that float over the page (cookie notices, chat bubbles) are left out of the picture; nothing is accepted.
    await page.evaluate(`(() => { for (const el of document.querySelectorAll('body *')) { const s = getComputedStyle(el); if (s.position !== 'fixed' && s.position !== 'sticky') continue; const r = el.getBoundingClientRect(); const words = (el.innerText || '').toLowerCase(); if (s.position === 'fixed' && (r.top > innerHeight * 0.35 || /cookie|consent|subscribe to|newsletter/.test(words))) el.style.setProperty('display', 'none', 'important'); else el.style.setProperty('position', s.position === 'fixed' ? 'absolute' : 'relative', 'important'); } })()`);
    await sleep(500);
    const read = await page.evaluate(READ);
    const height = Math.max(view.height, Math.min(read.height, TALLEST));
    const shot = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: view.width, height, scale: 1 } });
    const s = view.scale;
    const boxes = read.boxes.filter((b) => b.y + b.h <= height && b.y >= 0).map((b) => ({ text: b.text, tag: b.tag, x: Math.round(b.x * s), y: Math.round(b.y * s), w: Math.round(b.w * s), h: Math.round(b.h * s) }));
    const pictures = (await Promise.all((await page.evaluate(PICTURES).catch(() => [])).map(fetchPicture))).filter(Boolean);
    return { pictures, image: Buffer.from(shot.data, 'base64'), url: landed.href, title: read.title, w: Math.round(view.width * s), h: Math.round(height * s), boxes, cut: read.height > TALLEST };
  } finally {
    await browser.close();
  }
}
