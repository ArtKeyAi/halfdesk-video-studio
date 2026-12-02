// The dashboard's pure logic: idea scores, the profile onboarding updates, scheduling and the posting kit.
// Run with `npm test` (node --test with type stripping; no dependencies).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { humanize, ideaScore, PLATFORMS, uniqueSlug } from '../suite/dashboard/components/format.ts';
import { parsePostKit, scheduleChanges } from '../suite/dashboard/components/plans.ts';
import { mergeProfile, parseProfile, profileText, type ProfileDraft } from '../suite/dashboard/components/profile.ts';

const sample = readFileSync(new URL('../suite/brand/profile.md', import.meta.url), 'utf8');

test('idea scores read out of 100, whichever scale the row was written on', () => {
  assert.equal(ideaScore(88), 88);
  assert.equal(ideaScore(8.3), 83);
  assert.equal(ideaScore(7.6), 76);
  assert.equal(ideaScore(7.7), 77);
  assert.equal(ideaScore(64.4), 64);
  assert.equal(ideaScore(10), 10, 'the lowest score on the 100 scale stays itself');
  assert.equal(ideaScore(140), 100);
  assert.equal(ideaScore(-1), null);
  assert.equal(ideaScore('8'), null);
  assert.equal(ideaScore(undefined), null);
});

test('slugs read as words, and new ones never reuse a taken one', () => {
  assert.equal(humanize('why-things-dont-break'), 'Why things dont break');
  assert.equal(uniqueSlug('bloom', ['water']), 'bloom');
  assert.equal(uniqueSlug('bloom', ['bloom', 'bloom-2']), 'bloom-3');
});

test('the profile reads back what onboarding asks', () => {
  const p = parseProfile(sample, PLATFORMS);
  assert.equal(p.name, 'Slow Coffee Club');
  assert.match(p.topic, /^Home coffee, done patiently\./);
  assert.match(p.topic, /coffee at home with simple gear and no snobbery\.$/, 'wrapped lines read as one paragraph');
  assert.match(p.audience, /^People who own a grinder/);
  assert.deepEqual(p.platforms, ['youtube', 'shorts', 'tiktok', 'reels']);
  assert.equal(p.tone, null);
  const fresh = parseProfile(profileText({ name: 'Lab', topic: '', audience: 'Kids', platforms: ['shorts'], tone: 'playful' }, PLATFORMS), PLATFORMS);
  assert.equal(fresh.topic, '', 'the template placeholder is not an answer');
  assert.equal(fresh.audience, 'Kids');
  assert.equal(fresh.tone, 'playful');
  assert.deepEqual(fresh.platforms, ['shorts']);
});

test('saving the same answers changes nothing but the tone line', () => {
  const p = parseProfile(sample, PLATFORMS);
  const draft: ProfileDraft = { name: p.name, topic: p.topic, audience: p.audience, platforms: p.platforms ?? [], tone: 'conversational' };
  const merged = mergeProfile(sample, draft, PLATFORMS);
  assert.equal(merged.replace('tone: conversational\n', ''), sample.replace(/\r\n/g, '\n'));
});

test('onboarding changes its own lines and keeps the pillars and the rest', () => {
  const draft: ProfileDraft = { name: 'Slow Coffee Lab', topic: 'Coffee science in a minute.', audience: '', platforms: ['youtube', 'shorts'], tone: 'calm' };
  const merged = mergeProfile(sample, draft, PLATFORMS);
  assert.match(merged, /^---\nname: Slow Coffee Lab\nowner: Maya Torres\nlanguage: English\ntone: calm\n---\n# Slow Coffee Lab\n\nCoffee science in a minute\.\n\n## Who it's for\nPeople who own a grinder/);
  assert.match(merged, /## Pillars\n- \*\*Brew basics:\*\*/);
  assert.match(merged, /## Platforms\nYouTube, Shorts\n/);
  assert.match(merged, /## What we never do\nSponsored gear reviews/);
  const again = parseProfile(merged, PLATFORMS);
  assert.equal(again.tone, 'calm');
  assert.deepEqual(again.platforms, ['youtube', 'shorts']);
});

test('a profile without the sections gets them added after its own', () => {
  const merged = mergeProfile('# Lab\nWe test things.', { name: 'Lab', topic: 'We test things.', audience: 'Curious people', platforms: ['tiktok'], tone: 'energetic' }, PLATFORMS);
  assert.equal(merged, "---\nname: Lab\ntone: energetic\n---\n# Lab\nWe test things.\n\n## Who it's for\nCurious people\n\n## Platforms\nTikTok\n");
  assert.equal(mergeProfile('', { name: 'Lab', topic: '', audience: '', platforms: [], tone: 'calm' }, PLATFORMS), profileText({ name: 'Lab', topic: '', audience: '', platforms: [], tone: 'calm' }, PLATFORMS));
});

test('scheduling moves the video and its open releases, and adds the missing platforms', () => {
  const releases = [
    { id: 'bloom-shorts', video: 'bloom', platform: 'shorts', status: 'exported' },
    { id: 'bloom-youtube', video: 'bloom', platform: 'youtube', status: 'published' },
    { id: 'water-shorts', video: 'water', platform: 'shorts', status: 'planned' },
  ];
  const plan = scheduleChanges('bloom', '2026-12-10', ['shorts', 'tiktok'], 'short', releases);
  assert.deepEqual(plan.video, { publishDate: '2026-12-10' });
  assert.deepEqual(plan.releases, [
    { id: 'bloom-shorts', fields: { date: '2026-12-10' } },
    { id: 'bloom-tiktok', fields: { video: 'bloom', platform: 'tiktok', date: '2026-12-10', status: 'planned' } },
  ]);
  assert.deepEqual(scheduleChanges('new', '2026-12-11', [], 'long', []).releases, [
    { id: 'new-youtube', fields: { video: 'new', platform: 'youtube', date: '2026-12-11', status: 'planned' } },
  ]);
  assert.throws(() => scheduleChanges('bloom', '10/12/2026', ['shorts'], 'short', []), /Pick a day/);
});

test('the posting kit reads as fields to copy', () => {
  const kit = parsePostKit(`# Posting kit: Why my first cold brew tasted bitter

## YouTube Shorts

Title: Cold brew tastes bitter? Start with cold water
Title options: Why my first cold brew tasted bitter | The cold brew mistake
Description:
My first cold brew was bitter because I started it with boiling water.
Full guide: [link to the long video]
#coldbrew #coffeeathome #homebarista
Thumbnail: the first frame (vertical cover)
Visibility: private until you've watched it (your choice)

## TikTok

Caption: Cold brew tastes bitter? Start with cold water. #coldbrew #coffeeathome
Cover: the first frame

## Credits

Music: "Morning" by Someone, CC BY 4.0
`);
  assert.equal(kit.title, 'Posting kit: Why my first cold brew tasted bitter');
  const [shorts, tiktok, credits] = kit.sections;
  assert.equal(shorts?.heading, 'YouTube Shorts');
  assert.deepEqual(
    shorts?.fields.map((f) => [f.label, f.copy]),
    [['Title', true], ['Title options', true], ['Description', true], ['Thumbnail', false], ['Visibility', false], ['Hashtags', true]],
  );
  assert.equal(shorts?.fields[2]?.value, 'My first cold brew was bitter because I started it with boiling water.\nFull guide: [link to the long video]\n#coldbrew #coffeeathome #homebarista');
  assert.equal(shorts?.fields[5]?.value, '#coldbrew #coffeeathome #homebarista');
  assert.deepEqual(tiktok?.fields.map((f) => f.label), ['Caption', 'Cover', 'Hashtags']);
  assert.equal(credits?.fields.length, 0);
  assert.equal(credits?.text, 'Music: "Morning" by Someone, CC BY 4.0');
});

test('bold labels and a platform section with no labels read as fields too', () => {
  const kit = parsePostKit(readFileSync(new URL('../suite/videos/cold-brew-bitter/publish.md', import.meta.url), 'utf8'));
  const [shorts, tiktok] = kit.sections;
  assert.deepEqual(
    shorts?.fields.map((f) => [f.label, f.value]),
    [
      ['Title', 'Why your cold brew tastes bitter (and the 14-hour fix)'],
      ['Description', "Coarse grind, 1:8 by weight, 14 hours in the fridge, strained twice. From Maya's test kitchen."],
    ],
  );
  assert.deepEqual(
    tiktok?.fields.map((f) => [f.label, f.value]),
    [
      ['Post text', "Bitter cold brew? It's the clock. #coldbrew #coffeeathome #homebarista"],
      ['Hashtags', '#coldbrew #coffeeathome #homebarista'],
    ],
  );
});
