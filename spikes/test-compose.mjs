// Spike: a whole video from a folder: script → voice → storyboard → draft render (no stock keys: media scenes fall
// back to kinetic type), with intro and outro from the brand kit.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { speak, spokenText } from './lib/tts.mjs';
import { composeVideo } from './lib/compose.mjs';
import { probe } from './lib/edit.mjs';

const root = join(import.meta.dirname, 'out', 'suite');
const dir = join(root, 'videos', 'cold-brew-bitter');
mkdirSync(join(root, 'brand'), { recursive: true });
mkdirSync(join(dir, 'voice'), { recursive: true });
writeFileSync(join(root, 'brand', 'brand.json'), JSON.stringify({
  name: 'Slow Coffee Club',
  colors: { ink: '#14110f', paper: '#f6f0e6', accent: '#e8833a', accentInk: '#14110f' },
  captions: 'pop',
  intro: { enabled: true, seconds: 2.2 },
  outro: { enabled: true, title: 'Next: the ratio that never fails', cta: 'Follow for part 2', seconds: 2.5 },
}, null, 2));
const script = `---
title: Why your cold brew tastes bitter
format: short
seconds: 30
---
# Hook
Your cold brew tastes bitter because you made it too fast.

# Fix
Grind coarse, like sea salt. Use cold, filtered water, one part coffee to eight parts water.
Then leave it in the fridge for 14 hours, and strain it twice.

# Payoff
Sweet, smooth, and it keeps for a week.
`;
writeFileSync(join(dir, 'script.md'), script);
let t = Date.now();
const voice = await speak({ text: spokenText(script), engine: 'system', rate: 1, out: join(dir, 'voice', 'voiceover.wav'), workDir: join(dir, 'work', 'voice') });
writeFileSync(join(dir, 'voice', 'segments.json'), JSON.stringify({ engine: 'system', duration: voice.duration, segments: voice.segments }, null, 2));
console.log(`voice ${voice.duration.toFixed(1)} s in ${((Date.now() - t) / 1000).toFixed(1)} s`);
writeFileSync(join(dir, 'scenes.json'), JSON.stringify({
  version: 1,
  aspect: '9:16',
  captions: 'pop',
  music: { mood: 'warm acoustic', asset: null, volume: 0.15 },
  scenes: [
    { id: 'hook', say: 'Your cold brew tastes bitter because you made it too fast.', visual: { kind: 'motion', template: 'kinetic', props: { emphasis: ['bitter', 'fast'] } }, captions: false },
    { id: 'grind', say: 'Grind coarse, like sea salt.', visual: { kind: 'footage', query: 'coffee grinder', asset: null }, transition: 'fade' },
    { id: 'ratio', say: 'Use cold, filtered water, one part coffee to eight parts water.', visual: { kind: 'motion', template: 'stat', props: { value: '1:8', label: 'coffee to water', source: 'Slow Coffee Club test kitchen' } }, transition: 'slideleft' },
    { id: 'steps', say: 'Then leave it in the fridge for 14 hours, and strain it twice.', visual: { kind: 'motion', template: 'list', props: { title: 'Then', items: ['14 hours, in the fridge', 'Strain twice'] } }, transition: 'fade' },
    { id: 'payoff', say: 'Sweet, smooth, and it keeps for a week.', visual: { kind: 'color', color: 'accent' }, overlay: { template: 'callout', props: { text: 'Smooth' } }, transition: 'fade' },
  ],
}, null, 2));
t = Date.now();
let last = '';
const result = await composeVideo({
  root, dir, out: join(dir, 'draft.mp4'), quality: 'draft',
  onProgress: (p, stage) => {
    const line = `${Math.round(p * 100)}% ${stage}`;
    if (stage !== last) console.log('  ' + line);
    last = stage;
  },
});
const facts = await probe(join(dir, 'draft.mp4'));
console.log(`video ${facts.duration.toFixed(1)} s ${facts.width}x${facts.height} in ${((Date.now() - t) / 1000).toFixed(1)} s; ${result.encoder}; warnings: ${result.warnings.join(' | ') || 'none'}`);
void readFileSync;
