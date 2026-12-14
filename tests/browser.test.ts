// Which browser draws the motion graphics and thumbnails (suite/scripts/lib/browser.mjs). Run with `npm test`.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { findBrowser } from '../suite/scripts/lib/browser.mjs';

test('Brave draws them when it is the only Chromium browser', { skip: process.platform === 'darwin' && 'macOS looks in /Applications' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'studio-brave-'));
  const exe = process.platform === 'win32' ? join(dir, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe') : join(dir, 'brave-browser');
  mkdirSync(dirname(exe), { recursive: true });
  writeFileSync(exe, '');
  assert.equal(findBrowser(process.platform === 'win32' ? { LOCALAPPDATA: dir } : { PATH: dir }), exe);
  assert.equal(findBrowser(process.platform === 'win32' ? { LOCALAPPDATA: join(dir, 'none') } : { PATH: join(dir, 'none') }), null);
});
