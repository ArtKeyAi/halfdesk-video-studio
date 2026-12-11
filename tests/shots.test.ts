// Screenshots of web pages as a video's pictures: ids, credits, and the storyboard scenes they fill.
// Run with `npm test` (node --test with type stripping; no dependencies).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fillScenes, inVideoMedia, pageUrl, samePage, shotId, shotRow, siteOf } from '../suite/scripts/lib/shots.mjs';

test('a page address is http(s) only, and credits its site without www', () => {
  assert.equal(pageUrl('  https://example.com  '), 'https://example.com/');
  assert.equal(pageUrl('example.com'), null);
  assert.equal(pageUrl('javascript:alert(1)'), null);
  assert.equal(pageUrl(''), null);
  assert.equal(siteOf('https://www.Example.com/pricing'), 'example.com');
  assert.equal(siteOf('not a url'), '');
});

test('the same page matches across case, www, a final slash and the #part, but not another path or query', () => {
  assert.ok(samePage('https://example.com/pricing', 'https://WWW.example.com/pricing/#plans'));
  assert.ok(samePage('https://example.com', 'https://example.com/'));
  assert.ok(!samePage('https://example.com/pricing', 'https://example.com/'));
  assert.ok(!samePage('https://example.com/?a=1', 'https://example.com/?a=2'));
  assert.ok(!samePage(undefined, 'https://example.com/'));
});

test('ids come from the file name, and only pictures in the video\'s own media folder count', () => {
  assert.equal(shotId('cold-brew', 'videos/cold-brew/media/Shot 01 (Home).png'), 'shot-cold-brew-shot-01-home');
  assert.equal(shotId('cold-brew', 'videos\\cold-brew\\media\\---.png'), 'shot-cold-brew-shot');
  assert.ok(inVideoMedia('cold-brew', 'videos/cold-brew/media/shot-01.png'));
  assert.ok(inVideoMedia('cold-brew', 'videos/cold-brew/media/shot-01.JPG'));
  assert.ok(!inVideoMedia('cold-brew', 'videos/other/media/shot-01.png'), 'another video');
  assert.ok(!inVideoMedia('cold-brew', 'videos/cold-brew/media/sub/shot-01.png'), 'a subfolder');
  assert.ok(!inVideoMedia('cold-brew', 'videos/cold-brew/media/clip.mp4'), 'not a picture');
});

test('a screenshot fills the storyboard\'s screenshot scenes of its page that have no picture, and nothing else', () => {
  const storyboard = {
    scenes: [
      { id: 'site', visual: { kind: 'screenshot', url: 'https://example.com/', asset: null } },
      { id: 'again', visual: { kind: 'screenshot', url: 'https://www.example.com', asset: 'videos/v/media/old.png' } },
      { id: 'gone', visual: { kind: 'screenshot', url: 'https://example.com/', asset: 'videos/v/media/deleted.png' } },
      { id: 'other', visual: { kind: 'screenshot', url: 'https://example.org/', asset: null } },
      { id: 'photo', visual: { kind: 'photo', query: 'example', asset: null } },
      { id: 'words' },
    ],
  };
  const shot = { path: 'videos/v/media/shot-01.png', url: 'https://example.com/', credit: 'example.com' };
  const filled = fillScenes(storyboard, shot, (asset) => asset !== 'videos/v/media/deleted.png');
  assert.deepEqual(filled, ['site', 'gone']);
  assert.deepEqual(storyboard.scenes[0].visual, { kind: 'screenshot', url: 'https://example.com/', asset: shot.path, credit: 'example.com', creditUrl: 'https://example.com/' });
  assert.equal(storyboard.scenes[1].visual.asset, 'videos/v/media/old.png', 'a scene that already shows a picture keeps it');
  assert.equal(storyboard.scenes[3].visual.asset, null);
  assert.equal(storyboard.scenes[4].visual.asset, null);
  assert.deepEqual(fillScenes({}, shot), []);
});

test('the Media row says what the page was, where it came from and when it was taken', () => {
  const row = shotRow({ slug: 'v', path: 'videos/v/media/shot-01.png', url: 'https://www.example.com/pricing', title: '', capturedAt: '2026-12-11T10:00:00.000Z', width: 1280, height: 720 });
  assert.equal(row.kind, 'screenshot');
  assert.equal(row.source, 'web');
  assert.equal(row.title, 'example.com', 'no title: the site');
  assert.equal(row.credit, 'example.com');
  assert.equal(row.creditUrl, 'https://www.example.com/pricing');
  assert.equal(row.preview, row.path);
  assert.equal(row.video, 'v');
  assert.equal(row.capturedAt, '2026-12-11T10:00:00.000Z');
});
