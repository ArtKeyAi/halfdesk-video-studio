// Writes the suite's demo data: a made-up channel (Slow Coffee Club) with ideas, series, videos at every stage,
// releases, media, renders and thumbnails, plus the brand kit and the documents of a few videos. Real media (voice,
// renders, thumbnails) are made by the studio's own engine, so the demo plays. Everything here is synthetic.
// Run from the project's top: `node tools/make-demo.mjs` (add --no-media to skip the renders).
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SUITE = join(import.meta.dirname, '..', 'suite');
process.chdir(SUITE);
const { speak, spokenText } = await import('../suite/scripts/lib/tts.mjs');
const { composeVideo } = await import('../suite/scripts/lib/compose.mjs');
const { launch } = await import('../suite/scripts/lib/browser.mjs');
const { sceneFrame } = await import('../suite/scripts/lib/motion.mjs');
const { ffmpeg } = await import('../suite/scripts/lib/edit.mjs');
const media = !process.argv.includes('--no-media');

const DAY = 86_400_000;
const DEMO_PAGE = [
  'x=0:y=0:w=1280:h=72:color=0x2b2622',
  'x=80:y=140:w=520:h=380:color=0x5a3d26',
  'x=660:y=150:w=480:h=40:color=0x2b2622',
  'x=660:y=215:w=400:h=18:color=0x9a8f84',
  'x=660:y=245:w=440:h=18:color=0x9a8f84',
  'x=660:y=275:w=360:h=18:color=0x9a8f84',
  'x=660:y=330:w=180:h=52:color=0xc8742c',
  'x=80:y=580:w=1120:h=160:color=0xe7e1d8',
].map((box) => `drawbox=${box}:t=fill`).join(',');
const NOW = Date.parse('2026-12-01T15:00:00Z');
const by = { kind: 'user', runId: null, stepId: null };
const date = (offsetDays) => new Date(NOW + offsetDays * DAY).toISOString().slice(0, 10);

function writeCollection(name, rows) {
  const dir = join(SUITE, 'data', name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const lines = rows.map((row, i) => JSON.stringify({ v: 1, at: NOW - (rows.length - i) * 3_600_000, op: 'upsert', id: row.slug ?? row.id, fields: row, by }));
  writeFileSync(join(dir, 'edits-2026-12-01.jsonl'), `${lines.join('\n')}\n`);
}
const write = (path, text) => {
  mkdirSync(join(SUITE, path, '..'), { recursive: true });
  writeFileSync(join(SUITE, path), text);
};

// The brand kit.
const brand = {
  name: 'Slow Coffee Club',
  colors: { ink: '#16120f', paper: '#f6efe4', accent: '#e8833a', accentInk: '#16120f' },
  font: null,
  logo: 'brand/logo.png',
  logoPosition: 'top-right',
  logoOnVideo: true,
  captions: 'pop',
  intro: { enabled: false, seconds: 2.4 },
  outro: { enabled: true, title: 'Brew better this week', cta: 'Subscribe for a new method every Friday', seconds: 3 },
  music: { volume: 0.14, mood: 'warm acoustic, unhurried' },
  voice: { engine: 'auto', voice: '', rate: 1 },
  platforms: ['youtube', 'shorts', 'tiktok', 'reels'],
};
write('brand/brand.json', `${JSON.stringify(brand, null, 2)}\n`);
write('brand/profile.md', `---
name: Slow Coffee Club
owner: Maya Torres
language: English
---
# Slow Coffee Club

Home coffee, done patiently. Maya Torres, a former café roaster, shows how to make café-quality coffee at home with
simple gear and no snobbery.

## Who it's for
People who own a grinder and a kettle and want better coffee at home, without buying a machine that costs a month's
rent.

## Pillars
- **Brew basics:** one method or one variable at a time (grind, ratio, water, time).
- **Gear, honestly:** what's worth buying, what isn't, tested at home.
- **Café visits:** what local cafés do, and what you can borrow from them.

## Platforms
YouTube (long videos on Fridays), Shorts, TikTok and Reels (three shorts a week).

## What we never do
Sponsored gear reviews without saying so. Health claims. Numbers we haven't measured ourselves.
`);
write('brand/voice-guide.md', `# How Slow Coffee Club sounds

- **Warm, plain and exact.** Like a friend who used to work behind the bar. Short sentences; one idea at a time.
- **Show the number.** "1 to 16, by weight" beats "the right ratio". Only numbers we measured or a source gave us.
- **No snobbery.** Never "you're doing it wrong". Say what changes the cup, and let people choose.

## Words we use
cup, brew, grind, ratio, bloom, bitter, sweet, by weight, at home

## Words we avoid
artisanal, elevate, game-changer, hack, ultimate, perfect cup, "coffee snobs"
`);
write('brand/experience.md', `# Things only Maya knows (written by the creator)

- Roasted at a café in Lisbon for six years; dialled in espresso every morning before opening.
- Her test kitchen notes: cold brew at 1:8 by weight, coarse grind, 14 hours in the fridge, strained twice, tastes
  sweetest in her blind tastings with five friends (December 2026).
- Uses a hand grinder at home; switched from a blade grinder in 2021 and says the difference was the biggest single
  change she ever made.
`);

const ideas = [
  { slug: 'cold-brew-bitter', title: 'Why your cold brew tastes bitter', hook: 'Your cold brew is bitter because you rushed it.', angle: 'The three causes, from Maya\'s test kitchen notes.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 88, status: 'done' },
  { slug: 'grinder-before-machine', title: 'Buy a grinder before a machine', hook: 'The best upgrade costs less than your machine.', angle: 'Blade vs burr, tasted side by side.', format: 'long', series: 'gear-honestly', pillar: 'Gear, honestly', score: 91, status: 'in production' },
  { slug: 'bloom-30-seconds', title: 'What the 30-second bloom does', hook: 'Those 30 seconds change the whole cup.', angle: 'Show the gas escaping; taste with and without.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 79, status: 'planned' },
  { slug: 'water-matters', title: 'Your water is half your coffee', hook: 'Same beans, two waters, two coffees.', angle: 'Tap vs filtered vs bottled, tasted blind.', format: 'long', series: 'brew-basics', pillar: 'Brew basics', score: 84, status: 'planned' },
  { slug: 'french-press-sludge', title: 'No more French press sludge', hook: 'The sludge is the grind, not the press.', angle: 'Grind coarser, skim the crust, pour slowly.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 82, status: 'in production' },
  { slug: 'espresso-at-home-worth-it', title: 'Is espresso at home worth it?', hook: 'Count the cost before you buy the machine.', angle: 'The real cost of gear, beans and time, from Maya\'s own setup.', format: 'long', series: 'gear-honestly', pillar: 'Gear, honestly', score: 86, status: 'new' },
  { slug: 'lisbon-cafe-tricks', title: 'Three tricks from a Lisbon café', hook: 'What six years behind a café bar taught me.', angle: 'Habits from the café that work at home.', format: 'long', series: 'cafe-visits', pillar: 'Café visits', score: 77, status: 'new' },
  { slug: 'ratio-by-weight', title: 'Weigh your coffee, not your scoops', hook: 'A scoop can hold half as much as the last one.', angle: 'Scoops vs grams, measured on camera.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 81, status: 'new' },
  { slug: 'descale-kettle', title: 'The kettle you forgot to clean', hook: 'Look inside your kettle.', angle: 'Scale, taste, and the citric acid fix.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 64, status: 'new' },
  { slug: 'pour-over-spiral', title: 'Does the pour-over spiral matter?', hook: 'Everyone pours in circles. Does it change anything?', angle: 'Spiral vs centre pour, tasted blind.', format: 'short', series: 'brew-basics', pillar: 'Brew basics', score: 73, status: 'new' },
  { slug: 'cheap-gear-that-works', title: 'Cheap gear that works fine', hook: 'Four things you don\'t need to spend on.', angle: 'Kettle, scale, filter, mug: what\'s fine at the low end.', format: 'long', series: 'gear-honestly', pillar: 'Gear, honestly', score: 80, status: 'new' },
  { slug: 'oat-milk-foam', title: 'Why oat milk won\'t foam', hook: 'It\'s not you. It\'s the carton.', angle: 'Barista blends vs regular; what the label says.', format: 'short', series: '', pillar: 'Brew basics', score: 69, status: 'dropped' },
];
writeCollection('ideas', ideas);

writeCollection('series', [
  { slug: 'brew-basics', title: 'Brew basics', description: 'One variable at a time: grind, ratio, water, time. Short, exact and tasted.', format: 'short', cadence: 'twice a week', platforms: 'shorts, tiktok, reels', episodes: 14, status: 'active' },
  { slug: 'gear-honestly', title: 'Gear, honestly', description: 'What\'s worth buying for coffee at home, tested in Maya\'s kitchen. No sponsored reviews.', format: 'long', cadence: 'every two weeks', platforms: 'youtube', episodes: 6, status: 'active' },
  { slug: 'cafe-visits', title: 'Café visits', description: 'What good local cafés do, and what you can borrow for home.', format: 'long', cadence: 'monthly', platforms: 'youtube', episodes: 2, status: 'paused' },
]);

const videos = [
  { slug: 'cold-brew-bitter', title: 'Why your cold brew tastes bitter', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', idea: 'cold-brew-bitter', status: 'published', length: 27, version: 3, humanScore: 92, publishDate: date(-6), render: 'videos/cold-brew-bitter/renders/cold-brew-bitter-v3-9x16-final.mp4', thumbnail: 'videos/cold-brew-bitter/thumbnails/1.png' },
  { slug: 'grinder-before-machine', title: 'Buy a grinder before a machine', format: 'long', aspect: '16:9', platforms: 'youtube', series: 'gear-honestly', idea: 'grinder-before-machine', status: 'ready', length: 46, version: 2, humanScore: 88, publishDate: date(3), render: 'videos/grinder-before-machine/renders/grinder-before-machine-v2-16x9-draft.mp4', thumbnail: 'videos/grinder-before-machine/thumbnails/2.png' },
  { slug: 'french-press-sludge', title: 'No more French press sludge', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', idea: 'french-press-sludge', status: 'editing', length: 31, version: 0, humanScore: 84, publishDate: date(2) },
  { slug: 'bloom-30-seconds', title: 'What the 30-second bloom does', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', idea: 'bloom-30-seconds', status: 'voicing', length: 0, version: 0, humanScore: 81, publishDate: date(5) },
  { slug: 'water-matters', title: 'Your water is half your coffee', format: 'long', aspect: '16:9', platforms: 'youtube', series: 'brew-basics', idea: 'water-matters', status: 'scripting', version: 0, humanScore: 71, publishDate: date(10) },
  { slug: 'ratio-by-weight', title: 'Weigh your coffee, not your scoops', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', status: 'planned', version: 0, publishDate: date(8) },
  { slug: 'espresso-at-home-worth-it', title: 'Is espresso at home worth it?', format: 'long', aspect: '16:9', platforms: 'youtube', series: 'gear-honestly', status: 'planned', version: 0, publishDate: date(17) },
  { slug: 'grind-size-guide', title: 'Grind size, explained in 40 seconds', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', status: 'published', length: 41, version: 2, humanScore: 90, publishDate: date(-13), render: 'videos/grind-size-guide/renders/grind-size-guide-v2-9x16-final.mp4' },
  { slug: 'kettle-temperature', title: 'Boiling water burns your coffee', format: 'short', aspect: '9:16', platforms: 'shorts, tiktok, reels', series: 'brew-basics', status: 'published', length: 24, version: 1, humanScore: 87, publishDate: date(-20) },
];
writeCollection('videos', videos);

const releases = [];
for (const v of videos) {
  for (const platform of v.platforms.split(', ')) {
    const offset = platform === 'tiktok' ? 0 : platform === 'reels' ? 1 : 0;
    const d = v.publishDate ? new Date(Date.parse(v.publishDate) + offset * DAY).toISOString().slice(0, 10) : '';
    const status = v.status === 'published' ? 'published' : v.status === 'ready' ? 'exported' : 'planned';
    releases.push({ id: `${v.slug}-${platform}`, video: v.slug, platform, date: d, status, title: v.title, ...(status === 'published' ? { url: `https://example.com/${platform}/${v.slug}` } : {}) });
  }
}
writeCollection('releases', releases);

writeCollection('assets', [
  { id: 'pexels-demo-4109743', kind: 'footage', title: 'Pouring cold water over coffee grounds', source: 'pexels', license: 'Pexels License', credit: 'Video by Ana Lima on Pexels (demo)', creditUrl: 'https://www.pexels.com/', path: 'videos/cold-brew-bitter/media/pour.mp4', preview: 'media/previews/pour.jpg', length: 12, width: 1080, height: 1920, video: 'cold-brew-bitter', query: 'pouring cold water' },
  { id: 'pexels-demo-3020919', kind: 'footage', title: 'Hand grinder close-up', source: 'pexels', license: 'Pexels License', credit: 'Video by Tom Reyes on Pexels (demo)', creditUrl: 'https://www.pexels.com/', path: 'videos/grinder-before-machine/media/grinder.mp4', preview: 'media/previews/grinder.jpg', length: 18, width: 1920, height: 1080, video: 'grinder-before-machine', query: 'coffee grinder' },
  { id: 'pixabay-demo-77102', kind: 'footage', title: 'Steam over a pour-over', source: 'pixabay', license: 'Pixabay Content License', credit: 'Video by kai_lumen on Pixabay (demo)', creditUrl: 'https://pixabay.com/', path: 'videos/grinder-before-machine/media/steam.mp4', preview: 'media/previews/steam.jpg', length: 21, width: 1920, height: 1080, video: 'grinder-before-machine', query: 'pour over steam' },
  { id: 'pexels-demo-1695052', kind: 'photo', title: 'Coffee beans on a scale', source: 'pexels', license: 'Pexels License', credit: 'Photo by Ines Ferro on Pexels (demo)', creditUrl: 'https://www.pexels.com/', path: 'media/stock/beans-scale.jpg', preview: 'media/previews/beans.jpg', width: 3000, height: 2000, query: 'coffee scale' },
  { id: 'pixabay-demo-1281880', kind: 'photo', title: 'French press on a wooden table', source: 'pixabay', license: 'Pixabay Content License', credit: 'Photo by morning_cup on Pixabay (demo)', creditUrl: 'https://pixabay.com/', path: 'media/stock/french-press.jpg', preview: 'media/previews/press.jpg', width: 4000, height: 2667, video: 'french-press-sludge', query: 'french press' },
  { id: 'openverse-demo-7c1e', kind: 'music', title: 'Morning Light (acoustic)', source: 'openverse', license: 'CC BY 4.0', credit: '"Morning Light" by Ruth Calder (CC BY 4.0), via Openverse (demo)', creditUrl: 'https://openverse.org/', path: 'media/music/morning-light.mp3', length: 142, video: 'grinder-before-machine', query: 'warm acoustic' },
  { id: 'openverse-demo-91aa', kind: 'music', title: 'Slow Steps', source: 'openverse', license: 'CC0', credit: '"Slow Steps" by Lowfield (CC0), via Openverse (demo)', creditUrl: 'https://openverse.org/', path: 'media/music/slow-steps.mp3', length: 96, video: 'cold-brew-bitter', query: 'calm instrumental' },
  { id: 'upload-logo', kind: 'logo', title: 'logo.png', source: 'upload', license: 'Yours', credit: 'Your own media', path: 'brand/logo.png', preview: 'brand/logo.png', width: 600, height: 200 },
  { id: 'upload-kitchen-broll', kind: 'upload', title: 'kitchen-broll.mp4', source: 'upload', license: 'Yours', credit: 'Your own media', path: 'media/uploads/kitchen-broll.mp4', preview: 'media/previews/kitchen.jpg', length: 64, width: 1920, height: 1080 },
  { id: 'shot-grinder-before-machine-shot-example-com-01', kind: 'screenshot', title: 'A burr grinder on its maker\'s page (demo)', source: 'web', license: 'Screenshot of a web page', credit: 'example.com', creditUrl: 'https://example.com/grinders/burr-one', path: 'videos/grinder-before-machine/media/shot-example-com-01.png', preview: 'videos/grinder-before-machine/media/shot-example-com-01.png', width: 1280, height: 800, video: 'grinder-before-machine', capturedAt: '2026-12-01T14:20:00.000Z' },
]);

writeCollection('renders', [
  { id: 'cold-brew-bitter-v3-9x16-final', video: 'cold-brew-bitter', version: 3, aspect: '9:16', quality: 'final', file: 'videos/cold-brew-bitter/renders/cold-brew-bitter-v3-9x16-final.mp4', size: 5_840_112, length: 27.4, encoder: 'h264_nvenc', seconds: 21, status: 'done' },
  { id: 'cold-brew-bitter-v2-9x16-draft', video: 'cold-brew-bitter', version: 2, aspect: '9:16', quality: 'draft', file: 'videos/cold-brew-bitter/renders/cold-brew-bitter-v2-9x16-draft.mp4', size: 1_904_331, length: 27.1, encoder: 'h264_nvenc', seconds: 9, status: 'done' },
  { id: 'cold-brew-bitter-v1-9x16-draft', video: 'cold-brew-bitter', version: 1, aspect: '9:16', quality: 'draft', file: 'videos/cold-brew-bitter/renders/cold-brew-bitter-v1-9x16-draft.mp4', size: 1_877_002, length: 29.8, encoder: 'libx264', seconds: 34, status: 'done' },
  { id: 'grinder-before-machine-v2-16x9-draft', video: 'grinder-before-machine', version: 2, aspect: '16:9', quality: 'draft', file: 'videos/grinder-before-machine/renders/grinder-before-machine-v2-16x9-draft.mp4', size: 3_120_554, length: 46.2, encoder: 'h264_nvenc', seconds: 14, status: 'done' },
  { id: 'grinder-before-machine-v1-16x9-draft', video: 'grinder-before-machine', version: 1, aspect: '16:9', quality: 'draft', file: 'videos/grinder-before-machine/renders/grinder-before-machine-v1-16x9-draft.mp4', size: 0, length: 0, encoder: 'h264_nvenc', seconds: 6, status: 'failed' },
  { id: 'grind-size-guide-v2-9x16-final', video: 'grind-size-guide', version: 2, aspect: '9:16', quality: 'final', file: 'videos/grind-size-guide/renders/grind-size-guide-v2-9x16-final.mp4', size: 7_402_118, length: 41.3, encoder: 'h264_nvenc', seconds: 26, status: 'done' },
]);

writeCollection('thumbnails', [
  { id: 'cold-brew-bitter-1', video: 'cold-brew-bitter', variant: 1, text: 'Too fast', file: 'videos/cold-brew-bitter/thumbnails/1.png', preview: 'videos/cold-brew-bitter/thumbnails/1-phone.png', score: 91, contrast: 9.8, sizeAtPhone: 11.2, words: 2, status: 'chosen' },
  { id: 'cold-brew-bitter-2', video: 'cold-brew-bitter', variant: 2, text: 'Bitter? Slow down', file: 'videos/cold-brew-bitter/thumbnails/2.png', preview: 'videos/cold-brew-bitter/thumbnails/2-phone.png', score: 78, contrast: 7.1, sizeAtPhone: 8.6, words: 3, status: 'draft' },
  { id: 'grinder-before-machine-1', video: 'grinder-before-machine', variant: 1, text: 'Grinder first', file: 'videos/grinder-before-machine/thumbnails/1.png', preview: 'videos/grinder-before-machine/thumbnails/1-phone.png', score: 84, contrast: 8.4, sizeAtPhone: 9.9, words: 2, status: 'draft' },
  { id: 'grinder-before-machine-2', video: 'grinder-before-machine', variant: 2, text: 'Skip the machine', file: 'videos/grinder-before-machine/thumbnails/2.png', preview: 'videos/grinder-before-machine/thumbnails/2-phone.png', score: 88, contrast: 10.2, sizeAtPhone: 9.1, words: 3, status: 'draft' },
  { id: 'grinder-before-machine-3', video: 'grinder-before-machine', variant: 3, text: 'Buy a grinder before a machine', file: 'videos/grinder-before-machine/thumbnails/3.png', preview: 'videos/grinder-before-machine/thumbnails/3-phone.png', score: 52, contrast: 6.3, sizeAtPhone: 5.2, words: 6, status: 'draft' },
]);

// Documents of a few videos.
const scripts = {
  'cold-brew-bitter': { format: 'short', seconds: 20, text: `# Hook
Your cold brew tastes bitter because you made it too fast.

# Fix
Grind coarse, like sea salt. Use cold, filtered water, one part coffee to eight parts water.
Then leave it in the fridge for 14 hours, and strain it twice.

# Payoff
Sweet, smooth, and it keeps for a week.
` },
  'grinder-before-machine': { format: 'long', seconds: 45, text: `# Hook
If you have money for one coffee upgrade, don't buy the machine. Buy the grinder.

# Why
A blade grinder smashes beans into dust and boulders. The dust turns bitter, and the boulders stay sour.
A burr grinder cuts every piece to the same size, so the whole cup brews at the same speed.

# Proof
I switched from a blade grinder to a hand burr grinder in 2021. It was the biggest change I ever made at home.

# What to buy
You don't need an electric one. A good hand grinder does the job, and it's quiet.

# Close
Next week, I'll show you the three cheap tools that matter after this one.
` },
  'french-press-sludge': { format: 'short', seconds: 20, text: `# Hook
The sludge in your French press is the grind, not the press.

# Fix
Grind coarser than you think. After four minutes, skim the crust off the top with a spoon.
Then press slowly, and pour gently. Leave the last sip in the pot.

# Payoff
Clean cup, same press.
` },
  'bloom-30-seconds': { format: 'short', seconds: 20, text: `# Hook
Those first thirty seconds change the whole cup.

# Body
Fresh coffee is full of gas. Pour a little water first, and watch it rise and bubble.
That's the gas leaving, so the rest of the water can reach the coffee evenly.

# Payoff
Wait thirty seconds. Then pour the rest.
` },
  'water-matters': { format: 'long', seconds: 60, text: `# Hook
Same beans, same grinder, two waters. Two completely different coffees.

# Setup
Coffee is mostly water, so what's in your tap is in your cup. [needs source]
I brewed the same beans with tap water, filtered water and bottled water, and tasted them blind with friends.

# What we found
Hard tap water made it flat and chalky. Filtered water was sweeter.
` },
};
for (const [slug, s] of Object.entries(scripts)) {
  const v = videos.find((x) => x.slug === slug);
  const words = spokenText(s.text).split(/\s+/).length;
  write(`videos/${slug}/script.md`, `---\ntitle: ${v.title}\nformat: ${s.format}\nseconds: ${s.seconds}\nwords: ${words}\n---\n${s.text}`);
  write(`videos/${slug}/brief.md`, `---\ntitle: ${v.title}\nplatform: ${v.platforms}\naudience: Home brewers with a grinder and a kettle\n---\n# Brief\n\n**Promise:** ${ideas.find((i) => i.slug === slug)?.angle ?? 'One clear fix, shown and tasted.'}\n\n**Hook:** ${ideas.find((i) => i.slug === slug)?.hook ?? ''}\n\n**Facts and where they come from:** brand/experience.md (Maya's test kitchen notes).\n\n**Call to action:** Follow for the next Brew basics.\n`);
}
write('videos/grinder-before-machine/research.md', `---
topic: Buy a grinder before a machine
updated: 2026-12-01
---
## Facts

- A burr grinder crushes beans between two burrs; a blade grinder chops them with a spinning blade. [Example Coffee Co. grinder guide](https://example.com/guides/grinders) (read 2026-12-01, demo)
- The maker lists five grind settings, from espresso to cold brew. [Burr One product page](https://example.com/grinders/burr-one) (read 2026-12-01, demo)

## Other videos

- "Blade vs burr in 60 seconds" by Example Brew Channel: tastes both, never shows the grounds up close. https://example.org/videos/blade-vs-burr (demo)

## Not found

- A measurement of how much more even a burr grind is.
`);

write('videos/cold-brew-bitter/hooks.md', `# Hooks

1. **Your cold brew tastes bitter because you made it too fast.** Names the problem and the cause in one breath.
2. Bitter cold brew? It's the clock, not the beans.
3. Fourteen hours. That's the whole secret.
4. Stop making cold brew on the counter.
5. The cold brew mistake almost everyone makes.
`);
write('videos/cold-brew-bitter/publish.md', `# Why your cold brew tastes bitter

## YouTube Shorts
**Title:** Why your cold brew tastes bitter (and the 14-hour fix)
**Description:** Coarse grind, 1:8 by weight, 14 hours in the fridge, strained twice. From Maya's test kitchen.

## TikTok
Bitter cold brew? It's the clock. #coldbrew #coffeeathome #homebarista

## Instagram Reels
Your cold brew isn't bitter because of the beans. Coarse grind, 1:8, 14 hours, strain twice. #coldbrew #coffee
`);
write('videos/cold-brew-bitter/thumbnails.json', `${JSON.stringify([{ text: 'Too *fast*', layout: 'left', image: 'frame' }, { text: 'Bitter? Slow down', layout: 'right', image: 'frame' }], null, 2)}
`);
write('videos/grinder-before-machine/thumbnails.json', `${JSON.stringify([{ text: 'Grinder first', layout: 'left', image: 'frame' }, { text: '*Skip* the machine', layout: 'right', image: 'frame' }, { text: 'Buy a grinder before a machine', layout: 'center', image: 'brand' }], null, 2)}\n`);

const storyboards = {
  'cold-brew-bitter': { aspect: '9:16', intro: false, outro: true, captions: 'pop', music: { mood: 'calm instrumental', asset: null, volume: 0.14 }, scenes: [
    { id: 'hook', say: 'Your cold brew tastes bitter because you made it too fast.', visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['bitter', 'fast'] } }, captions: false },
    { id: 'grind', say: 'Grind coarse, like sea salt.', visual: { kind: 'footage', query: 'coffee grinder', asset: null }, transition: 'fade' },
    { id: 'ratio', say: 'Use cold, filtered water, one part coffee to eight parts water.', visual: { kind: 'motion', template: 'stat', props: { value: '1:8', label: 'coffee to water, by weight', source: 'Slow Coffee Club test kitchen' } } },
    { id: 'steps', say: 'Then leave it in the fridge for 14 hours, and strain it twice.', visual: { kind: 'motion', template: 'list', props: { title: 'Then', items: ['14 hours, in the fridge', 'Strain twice'] } } },
    { id: 'payoff', say: 'Sweet, smooth, and it keeps for a week.', visual: { kind: 'color', color: 'accent' }, overlay: { template: 'callout', props: { text: 'Smooth' } }, transition: 'fade' },
  ] },
  'grinder-before-machine': { aspect: '16:9', intro: false, outro: true, captions: 'clean', music: { mood: 'warm acoustic', asset: null, volume: 0.12 }, scenes: [
    { id: 'hook', say: "If you have money for one coffee upgrade, don't buy the machine. Buy the grinder.", visual: { kind: 'motion', template: 'title', props: { title: 'Buy the grinder first', subtitle: 'The one upgrade that changes the cup' } } },
    { id: 'blade', say: 'A blade grinder smashes beans into dust and boulders. The dust turns bitter, and the boulders stay sour.', visual: { kind: 'motion', template: 'compare', props: { left: 'Dust and boulders', right: 'Even pieces', leftLabel: 'Blade', rightLabel: 'Burr' } }, transition: 'fade' },
    { id: 'burr', say: 'A burr grinder cuts every piece to the same size, so the whole cup brews at the same speed.', visual: { kind: 'footage', query: 'coffee grinder close up', asset: null }, overlay: { template: 'lower-third', props: { name: 'Burr grinder', role: 'every piece the same size' } }, transition: 'fade' },
    { id: 'proof', say: 'I switched from a blade grinder to a hand burr grinder in 2021. It was the biggest change I ever made at home.', visual: { kind: 'motion', template: 'quote', props: { quote: 'The biggest change I ever made at home.', by: 'Maya Torres' } } },
    { id: 'buy', say: "You don't need an electric one. A good hand grinder does the job, and it's quiet.", visual: { kind: 'motion', template: 'list', props: { title: 'What to buy', items: ['A hand burr grinder', 'Not a blade grinder', 'Electric is optional'] } } },
    { id: 'close', say: "Next week, I'll show you the three cheap tools that matter after this one.", visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['three', 'cheap'] } } },
  ] },
  'french-press-sludge': { aspect: '9:16', intro: false, outro: true, captions: 'pop', music: { mood: 'light morning', asset: null, volume: 0.14 }, scenes: [
    { id: 'hook', say: 'The sludge in your French press is the grind, not the press.', visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['grind'] } }, captions: false },
    { id: 'grind', say: 'Grind coarser than you think. After four minutes, skim the crust off the top with a spoon.', visual: { kind: 'photo', query: 'french press', asset: 'media/stock/french-press.jpg' }, transition: 'fade' },
    { id: 'press', say: 'Then press slowly, and pour gently. Leave the last sip in the pot.', visual: { kind: 'motion', template: 'list', props: { items: ['Press slowly', 'Pour gently', 'Leave the last sip'] } } },
    { id: 'payoff', say: 'Clean cup, same press.', visual: { kind: 'motion', template: 'callout', props: { text: 'Clean cup' } } },
  ] },
};
for (const [slug, sb] of Object.entries(storyboards)) write(`videos/${slug}/scenes.json`, `${JSON.stringify({ version: 1, ...sb }, null, 2)}\n`);
write('plans/2026-12-01.md', `---
title: Week of 1 December
date: 2026-12-01
---
# Week of 1 December

| Day | Video | Platforms |
|---|---|---|
| Thu 3 Dec | No more French press sludge | Shorts, TikTok, Reels |
| Fri 4 Dec | Buy a grinder before a machine | YouTube |
| Sun 6 Dec | What the 30-second bloom does | Shorts, TikTok, Reels |

Brew basics stays at two shorts a week; Gear, honestly ships its next episode on Friday.
`);

if (media) {
  // A logo, previews and a few clips, drawn by the studio's own engine (nothing downloaded).
  const browser = await launch();
  const stage = { ...brand.colors, name: brand.name };
  try {
    mkdirSync(join(SUITE, 'media', 'previews'), { recursive: true });
    writeFileSync(join(SUITE, 'brand', 'logo.png'), await sceneFrame({ browser, template: 'intro', props: { name: 'Slow Coffee', seconds: 9 }, width: 600, height: 200, brand: { ...stage, ink: '#16120f' }, t: 1.6 }));
    const swatches = { pour: '#3b2a1f', grinder: '#2b2622', steam: '#4a3a2c', beans: '#5a3d26', press: '#33291f', kitchen: '#3a3630' };
    for (const [name, ink] of Object.entries(swatches)) {
      writeFileSync(join(SUITE, 'media', 'previews', `${name}.jpg`), await sceneFrame({ browser, template: 'title', props: { title: name[0].toUpperCase() + name.slice(1), exit: false }, width: 480, height: 270, brand: { ...stage, ink }, t: 2, format: 'jpeg' }));
    }
  } finally {
    await browser.close();
  }
  mkdirSync(join(SUITE, 'media', 'stock'), { recursive: true });
  await ffmpeg(['-i', join(SUITE, 'media', 'previews', 'press.jpg'), '-vf', 'scale=1600:-2', join(SUITE, 'media', 'stock', 'french-press.jpg')]);
  await ffmpeg(['-i', join(SUITE, 'media', 'previews', 'beans.jpg'), '-vf', 'scale=1600:-2', join(SUITE, 'media', 'stock', 'beans-scale.jpg')]);
  // A made-up product page as the demo screenshot: boxes only, no real site.
  mkdirSync(join(SUITE, 'videos', 'grinder-before-machine', 'media'), { recursive: true });
  await ffmpeg(['-f', 'lavfi', '-i', 'color=c=0xf6f3ee:s=1280x800', '-frames:v', '1', '-vf', DEMO_PAGE, join(SUITE, 'videos', 'grinder-before-machine', 'media', 'shot-example-com-01.png')]);
  for (const slug of ['cold-brew-bitter', 'grinder-before-machine']) {
    const dir = join(SUITE, 'videos', slug);
    const voice = await speak({ text: spokenText(scripts[slug].text), engine: 'system', rate: 1, out: join(dir, 'voice', 'voiceover.wav'), workDir: join(dir, 'work', 'voice') });
    write(`videos/${slug}/voice/segments.json`, `${JSON.stringify({ engine: 'system', duration: voice.duration, createdAt: new Date(NOW).toISOString(), segments: voice.segments }, null, 2)}\n`);
    const v = videos.find((x) => x.slug === slug);
    const out = join(SUITE, v.render);
    mkdirSync(join(dir, 'renders'), { recursive: true });
    const result = await composeVideo({ root: SUITE, dir, out, quality: 'draft', aspect: storyboards[slug].aspect });
    console.log(`${slug}: ${result.duration.toFixed(1)} s`);
  }
  // The other renders the demo lists point at the same takes.
  const { copyFileSync } = await import('node:fs');
  for (const [from, to] of [
    ['videos/cold-brew-bitter/renders/cold-brew-bitter-v3-9x16-final.mp4', 'videos/cold-brew-bitter/renders/cold-brew-bitter-v2-9x16-draft.mp4'],
    ['videos/cold-brew-bitter/renders/cold-brew-bitter-v3-9x16-final.mp4', 'videos/cold-brew-bitter/renders/cold-brew-bitter-v1-9x16-draft.mp4'],
  ]) copyFileSync(join(SUITE, from), join(SUITE, to));
  const { spawnSync } = await import('node:child_process');
  // The brand's previews (intro, end screen, template stills), by the preview-brand action itself.
  spawnSync(process.execPath, ['scripts/preview-brand.mjs'], { cwd: SUITE, stdio: 'inherit' });
  // Thumbnails, by the thumbnail action itself, given the demo rows as the app would.
  const recordsIn = join(SUITE, 'renders', '.cache', 'demo-records.json');
  mkdirSync(join(SUITE, 'renders', '.cache'), { recursive: true });
  writeFileSync(recordsIn, JSON.stringify({ videos: videos.map((v) => ({ id: v.slug, ...v })), assets: [], thumbnails: [] }));
  for (const slug of ['cold-brew-bitter', 'grinder-before-machine']) {
    spawnSync(process.execPath, ['scripts/thumbnail.mjs', slug], { cwd: SUITE, env: { ...process.env, HALFDESK_RECORDS_IN: recordsIn }, stdio: 'inherit' });
  }
}
// A few finished jobs, so the render queue has a history.
const jobs = [
  { id: '20261201091200-render-1', kind: 'render', video: 'grinder-before-machine', title: 'Buy a grinder before a machine · v2 · 16:9 draft', status: 'done', stage: 'Done', progress: 1, startedAt: NOW - 5_400_000, heartbeat: NOW - 5_386_000, finishedAt: NOW - 5_386_000, file: 'videos/grinder-before-machine/renders/grinder-before-machine-v2-16x9-draft.mp4', size: 3_120_554, length: 46.2, encoder: 'h264_nvenc' },
  { id: '20261201083000-voiceover-2', kind: 'voiceover', video: 'french-press-sludge', title: 'Voiceover · No more French press sludge', status: 'done', stage: 'Done', progress: 1, startedAt: NOW - 7_800_000, heartbeat: NOW - 7_797_000, finishedAt: NOW - 7_797_000 },
  { id: '20261130171000-render-3', kind: 'render', video: 'cold-brew-bitter', title: 'Why your cold brew tastes bitter · v3 · 9:16 final', status: 'done', stage: 'Done', progress: 1, startedAt: NOW - 79_200_000, heartbeat: NOW - 79_179_000, finishedAt: NOW - 79_179_000, file: 'videos/cold-brew-bitter/renders/cold-brew-bitter-v3-9x16-final.mp4', size: 5_840_112, length: 27.4, encoder: 'h264_nvenc' },
  { id: '20261130164500-render-4', kind: 'render', video: 'grinder-before-machine', title: 'Buy a grinder before a machine · v1 · 16:9 draft', status: 'failed', stage: 'Failed', progress: 0.4, startedAt: NOW - 80_700_000, heartbeat: NOW - 80_694_000, finishedAt: NOW - 80_694_000, error: 'This video has no voiceover yet. Make the voiceover first.' },
];
rmSync(join(SUITE, 'renders', 'jobs'), { recursive: true, force: true });
mkdirSync(join(SUITE, 'renders', 'jobs'), { recursive: true });
for (const job of jobs) writeFileSync(join(SUITE, 'renders', 'jobs', `${job.id}.json`), `${JSON.stringify(job, null, 2)}
`);
void existsSync;
console.log('Demo data written.');
