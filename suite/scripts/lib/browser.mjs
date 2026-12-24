// A headless Edge, Chrome or Brave, driven over the DevTools protocol with Node's built-in WebSocket (no Puppeteer).
// The browser is the one already on the computer: Edge on every Windows, Chrome, Chromium or Brave elsewhere.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Where a Chromium browser is on this computer, or null. `STUDIO_BROWSER` wins when set. */
export function findBrowser(env = process.env) {
  const candidates = [];
  if (env.STUDIO_BROWSER) candidates.push(env.STUDIO_BROWSER);
  if (process.platform === 'win32') {
    const roots = [env['PROGRAMFILES(X86)'], env['ProgramFiles(x86)'], env.PROGRAMFILES, env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);
    for (const root of roots) {
      candidates.push(join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      candidates.push(join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    }
    for (const root of roots) candidates.push(join(root, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
  } else if (process.platform === 'darwin') {
    for (const app of ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser']) candidates.push(`/Applications/${app}.app/Contents/MacOS/${app}`);
  } else {
    const dirs = (env.PATH ?? '').split(delimiter);
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser', 'brave']) {
      for (const dir of dirs) candidates.push(join(dir, name));
    }
  }
  return candidates.find((path) => existsSync(path)) ?? null;
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Set();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data).toString('utf8'));
      if (message.id !== undefined) {
        const waiter = this.pending.get(message.id);
        if (!waiter) return;
        this.pending.delete(message.id);
        if (message.error) waiter.reject(new Error(`${waiter.method}: ${message.error.message}`));
        else waiter.resolve(message.result);
      } else {
        for (const listener of this.listeners) listener(message);
      }
    });
    socket.addEventListener('close', () => {
      for (const waiter of this.pending.values()) waiter.reject(new Error('The browser closed.'));
      this.pending.clear();
    });
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  waitFor(method, sessionId, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(listener);
        reject(new Error(`Timed out waiting for ${method}.`));
      }, timeoutMs);
      const listener = (message) => {
        if (message.method !== method || (sessionId && message.sessionId !== sessionId)) return;
        clearTimeout(timer);
        this.listeners.delete(listener);
        resolve(message.params);
      };
      this.listeners.add(listener);
    });
  }
}

/** A page in a headless browser, sized to the frame. */
export class Page {
  constructor(cdp, sessionId) {
    this.cdp = cdp;
    this.sessionId = sessionId;
  }

  send(method, params) {
    return this.cdp.send(method, params, this.sessionId);
  }

  async setSize(width, height, transparent = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    if (transparent) await this.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  }

  async goto(url) {
    const loaded = this.cdp.waitFor('Page.loadEventFired', this.sessionId);
    const result = await this.send('Page.navigate', { url });
    if (result.errorText) throw new Error(`Couldn't open ${url}: ${result.errorText}`);
    await loaded;
  }

  /** Evaluates an expression in the page; promises are awaited. Throws the page's own error. */
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      const detail = result.exceptionDetails.exception?.description ?? result.exceptionDetails.text;
      throw new Error(`The page failed: ${detail}`);
    }
    return result.result?.value;
  }

  /** One frame as image bytes. */
  async capture({ format = 'jpeg', quality = 92, clip } = {}) {
    const result = await this.send('Page.captureScreenshot', {
      format,
      ...(format === 'jpeg' ? { quality } : {}),
      ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
      optimizeForSpeed: true,
      fromSurface: true,
    });
    return Buffer.from(result.data, 'base64');
  }
}

/** Starts a headless browser. Call `close()` when done, in a finally. */
export async function launch({ browser = findBrowser(), timeoutMs = 20_000 } = {}) {
  if (!browser) throw new Error('No Chromium browser found. Install Microsoft Edge, Google Chrome or Brave, or set STUDIO_BROWSER to its path.');
  const profile = mkdtempSync(join(tmpdir(), 'studio-browser-'));
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-default-apps',
    '--disable-features=Translate,MediaRouter,OptimizationHints',
    '--hide-scrollbars',
    '--mute-audio',
    '--allow-file-access-from-files',
    '--force-color-profile=srgb',
    '--font-render-hinting=none',
    'about:blank',
  ];
  const child = spawn(browser, args, { stdio: 'ignore', windowsHide: true });
  const exited = new Promise((resolve) => child.once('exit', resolve));
  const portFile = join(profile, 'DevToolsActivePort');
  const started = Date.now();
  while (!existsSync(portFile) || readFileSync(portFile, 'utf8').split('\n').length < 2) {
    // Edge's starter often hands over to the real browser and exits with 0 at once, so only an error code is a crash.
    if (child.exitCode) throw new Error(`The browser exited at start (code ${child.exitCode}).`);
    if (Date.now() - started > timeoutMs) {
      child.kill();
      throw new Error('The browser did not start in time.');
    }
    await sleep(50);
  }
  const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
  const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error('Could not connect to the browser.')), { once: true });
  });
  const cdp = new Cdp(socket);

  return {
    browser,
    async newPage(width = 1280, height = 720, { transparent = false } = {}) {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const page = new Page(cdp, sessionId);
      await page.send('Page.enable');
      await page.send('Runtime.enable');
      await page.setSize(width, height, transparent);
      return page;
    },
    async close() {
      try {
        await Promise.race([cdp.send('Browser.close'), sleep(3000)]);
      } catch {
        // Already gone.
      }
      socket.close();
      if (child.exitCode === null) {
        await Promise.race([exited, sleep(5000)]);
        if (child.exitCode === null) child.kill();
      }
      // Edge's helper processes hold the profile for a moment after the browser exits.
      for (let tries = 0; tries < 40; tries++) {
        try {
          rmSync(profile, { recursive: true, force: true });
          return;
        } catch {
          await sleep(250);
        }
      }
    },
  };
}
