// The Remotion engine's own decisions, checked without a browser or Remotion: where the camera looks, how a storyboard
// falls on the voice, which look a brand gets, which pages may be captured, and what an export says about captions.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { findBox, mixRegion, regionFor } from '../suite/remotion/src/kit/frame.ts';
import { landmarks } from '../suite/scripts/capture-page.mjs';
import { loadBrand, placeScenes } from '../suite/scripts/lib/compose.mjs';
import { privateAddress, publicPage } from '../suite/scripts/lib/pages.mjs';
import { captionStep } from '../suite/scripts/lib/platforms.mjs';
import { framesAtOnce, timeline } from '../suite/scripts/lib/remotion.mjs';
import { stills } from '../suite/scripts/review-draft.mjs';
import { cropAround } from '../suite/scripts/thumbnail.mjs';

const box = (text: string, x: number, y: number, w = 100, h = 20) => ({ text, x, y, w, h });

test('a focus finds the exact text first, whatever its case and punctuation', () => {
  const boxes = [box('Install the app today', 0, 0, 300), box('Install', 0, 50), box('Uninstall', 0, 90, 60)];
  assert.equal(findBox(boxes, 'install!')?.y, 50);
  assert.equal(findBox(boxes, 'the app')?.y, 0);
  assert.equal(findBox(boxes, 'nothing here'), null);
  assert.equal(findBox(boxes, ' '), null);
});

test('the crop holds its focus, keeps its shape and stays inside the picture', () => {
  const image = { w: 1600, h: 5000 };
  for (const focus of [box('a', 10, 10), box('b', 1490, 4970), box('c', 700, 2500, 900, 60)]) {
    const r = regionFor(image, 0.9, focus);
    assert.ok(Math.abs(r.w / r.h - 0.9) < 0.001, 'shape');
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= image.w + 0.01 && r.y + r.h <= image.h + 0.01, 'inside');
    assert.ok(focus.x >= r.x - 0.01 && focus.x + focus.w <= r.x + r.w + 0.01 && focus.y >= r.y - 0.01 && focus.y + focus.h <= r.y + r.h + 0.01, 'holds the focus');
  }
  assert.deepEqual(regionFor(image, 1), { x: 0, y: 0, w: 1600, h: 1600 });
  const [a, b] = [regionFor(image, 1), regionFor(image, 1, box('b', 800, 2000))];
  assert.equal(mixRegion(a, b, 0), a);
  assert.equal(mixRegion(a, b, 1), b);
  const half = mixRegion(a, b, 0.5);
  assert.ok(half.w < a.w && half.w > b.w);
});

test('a storyboard falls on the voice with no gap, and its first frame has something to read', () => {
  const words = 'Your bill went up again. Nobody told you why.'.split(' ').map((text, i) => ({ text, start: i * 0.4, end: i * 0.4 + 0.3 }));
  const { scenes } = placeScenes(
    [
      { id: 'hook', say: 'Your bill went up again.', visual: { kind: 'screenshot', asset: 'x.png' } },
      { id: 'cost', say: 'Nobody told you why.', visual: { kind: 'motion', template: 'callout', props: { text: 'Why?' } } },
      { id: 'end', seconds: 2, visual: { kind: 'motion', template: 'end-screen', props: { title: 'T' } } },
    ],
    words,
    4,
  );
  const plan = timeline({ scenes, words });
  assert.deepEqual(plan.beats.map((b) => b.id), ['hook', 'cost', 'end']);
  plan.beats.forEach((b, i) => assert.equal(b.from, i === 0 ? 0 : plan.beats[i - 1]!.from + plan.beats[i - 1]!.frames));
  assert.equal(plan.frames, plan.beats.reduce((sum, b) => sum + b.frames, 0));
  assert.equal(plan.beats[0]!.headline, 'Your bill went up again');
  assert.equal(plan.beats[1]!.words[0]!.at, 0, 'a beat times its words from its own start');
  const later = timeline({ scenes, words, intro: { title: 'Channel', seconds: 2 } });
  assert.equal(later.offset, 2);
  assert.equal(later.words[0]!.at, 60, 'the voice waits for the intro');
});

test('a computer short of memory draws one frame at a time', () => {
  const gb = 1024 ** 3;
  assert.equal(framesAtOnce(1.8 * gb), 1);
  assert.ok(framesAtOnce(6 * gb) > 1);
  assert.equal(framesAtOnce(64 * gb), 6);
});

test('a new studio gets the editorial look, and a brand kit from before keeps its own', () => {
  const root = mkdtempSync(join(tmpdir(), 'studio-brand-'));
  const save = (brand: unknown) => {
    mkdirSync(join(root, 'brand'), { recursive: true });
    writeFileSync(join(root, 'brand', 'brand.json'), JSON.stringify(brand));
    return loadBrand(root);
  };
  try {
    const fresh = loadBrand(root);
    assert.equal(fresh.look, 'editorial');
    assert.equal(fresh.page.ground, '#FFFFFF');
    assert.equal(fresh.captionsOn, 'not-tiktok');
    const old = save({ name: 'Old', colors: { ink: '#000000', paper: '#ffffff', accent: '#ff0000', accentInk: '#ffffff' }, logoOnVideo: false });
    assert.equal(old.look, 'classic');
    assert.equal(old.captionsOn, 'all');
    assert.equal(old.logoOnVideo, false);
    const chosen = save({ look: 'editorial', colors: { ink: '#000000', accent: '#0e9f6e' }, captionsOn: 'none' });
    assert.equal(chosen.page.accent, '#0e9f6e');
    assert.equal(chosen.page.ink, '#141414');
    assert.equal(chosen.captionsOn, 'none');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('only public pages are captured', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:c0a8:101', '64:ff9b::a9fe:a9fe']) assert.ok(privateAddress(ip), ip);
  for (const ip of ['93.184.216.34', '172.32.0.1', '2606:4700::1111', '::ffff:5db8:d822']) assert.ok(!privateAddress(ip), ip);
  for (const address of ['http://localhost:3000', 'http://127.0.0.1/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://2130706433/', 'http://printer.local/']) await assert.rejects(publicPage(address), /Only public pages/, address);
  for (const address of ['file:///c:/x.txt', 'example.com', 'https://user:pw@example.com/', '']) await assert.rejects(publicPage(address), /full address/, address);
  assert.equal((await publicPage('https://93.184.216.34/a')).href, 'https://93.184.216.34/a');
});

test('a page lists its headings and buttons before its body text, in reading order', () => {
  const at = (text: string, tag: string, y: number) => ({ ...box(text, 0, y), tag });
  assert.deepEqual(landmarks([at('Body', 'p', 10), at('Buy', 'button', 90), at('Title', 'h1', 0), at('buy', 'a', 95)], 2), ['Title', 'Buy']);
});

test('stillness counts holds of a second or more, to the end when it never moves again', () => {
  assert.deepEqual(stills('freeze_start: 2.5\nfreeze_end: 5\nfreeze_start: 6\nfreeze_end: 6.4\nfreeze_start: 9', 12), [{ start: 2.5, end: 5 }, { start: 9, end: 12 }]);
});

test('a thumbnail crops to what the scene points at', () => {
  const size = { width: 1600, height: 1000 };
  const crop = cropAround(size, { x: 1500, y: 20, w: 80, h: 30 }, 1);
  assert.ok(crop.x + crop.w <= 1600 && crop.y >= 0 && crop.w === crop.h);
  assert.ok(crop.x <= 1500 && crop.x + crop.w >= 1580);
  assert.deepEqual(cropAround(size, null, 1), { x: 300, y: 0, w: 1000, h: 1000 });
});

test('the posting checklist says what this copy has', () => {
  assert.match(captionStep('tiktok', false), /auto captions/);
  assert.match(captionStep('reels', true), /burned in/);
  assert.match(captionStep('youtube', true), /captions\.srt/);
});
