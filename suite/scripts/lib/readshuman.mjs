// The reads-human check for spoken scripts: finds the patterns that make writing sound machine-made, and scores it.
// The patterns and their ban/cap split are adapted from "AI Tells: The Copy Blacklist" in coreyhaines31/marketingskills
// (MIT, skills/copywriting/references/ai-tells.md) and blader/humanizer (MIT, SKILL.md), which credits Wikipedia's
// "Signs of AI writing". Adapted for the ear: a question or a contrast may open a hook, and numbers are read aloud.
// See THIRD_PARTY.md.

const BANNED_WORDS = [
  'delve', 'delves', 'delving', 'tapestry', 'testament to', 'realm', 'embark', 'beacon', 'multifaceted', 'paradigm',
  'synergy', 'myriad', 'plethora', 'meticulous', 'meticulously', 'intricate', 'utilize', 'utilise', 'supercharge',
  'turbocharge', 'game-changer', 'game changer', 'ever-evolving landscape', 'plays a crucial role', 'navigate the complexities',
];
const CAPPED_WORDS = [
  'seamless', 'seamlessly', 'robust', 'streamline', 'empower', 'elevate', 'unlock', 'unleash', 'harness', 'foster',
  'enhance', 'optimize', 'cutting-edge', 'innovative', 'revolutionary', 'transformative', 'holistic', 'comprehensive',
  'pivotal', 'crucial', 'vital', 'powerful', 'next-level', 'world-class', 'best-in-class', 'landscape', 'ecosystem',
  'leverage',
];
const INTENSIFIERS = ['truly', 'genuinely', 'incredibly', 'deeply', 'fundamentally', 'significantly', 'simply', 'actually', 'literally', 'quietly'];
const BANNED_PHRASES = [
  [/\bin today'?s (fast-paced|digital|modern|ever-changing) world\b/i, 'Era opener', 'Open with the viewer\'s problem.'],
  [/\bwhether you'?re an? .{1,40} or an? /i, 'False-choice opener', 'Name who this is for.'],
  [/\bwhen it comes to\b/i, '"When it comes to"', 'Start with the subject.'],
  [/\b(here'?s the thing|the truth is|let me be clear|here'?s what nobody tells you)\b/i, 'Throat-clearing', 'Cut it; let the claim stand on its own.'],
  [/\b(in this (video|guide|post),? (we'?ll|i'?ll) (explore|dive|look)|let'?s dive (in|into)|without further ado)\b/i, 'Announcing', 'Start with the content.'],
  [/\b(in conclusion|ultimately|at the end of the day|to sum up)\b/i, 'Recap ending', 'End on the last concrete point or the call to action.'],
  [/\b(it'?s worth noting|moreover|additionally|furthermore|importantly)\b/i, 'Filler transition', 'Delete it; the sentence works without it.'],
  [/\b(say goodbye to|say hello to)\b/i, '"Say goodbye to"', 'Show what happens instead.'],
  [/\b(unlock|unleash) the (power|potential|secret)s? of\b/i, '"Unlock the power of"', 'Name the outcome.'],
  [/\btake (it|your .{1,20}) to the next level\b/i, '"Next level"', 'Name the result.'],
  [/\b(transform the way you|this changes everything|the future of .{1,20} is here)\b/i, 'Hype phrase', 'Say what changes, for whom.'],
  [/\b(experts agree|studies show|research shows|science says)\b/i, 'Weasel source', 'Name the source, or cut the claim.'],
  [/\b(here'?s why this matters|this is where it gets interesting|the takeaway is simple)\b/i, 'Self-narration', 'Delete it; add a detail instead.'],
  [/\b(great question|let'?s be honest|we get it)\b/i, 'Chummy filler', 'Cut it.'],
  [/\b(hey (guys|everyone|y'?all)|welcome back to (my|the) channel|what'?s up (guys|everyone))\b/i, 'Greeting', 'Open on the hook, not hello.'],
  [/\b(smash|hit) (that|the) (like|subscribe)/i, 'Begging for likes', 'Give a reason to subscribe, once, at the end.'],
  [/\b(not just|not only) [^.?!]{1,60}\b(but|it'?s)\b/i, 'Contrast reveal', 'State the point directly.'],
  [/\b(the (result|catch|answer|secret|best part|kicker))\?/i, 'Question-then-answer', 'Delete the question, keep the answer.'],
  [/^(the (best part|secret|truth)|one word|here'?s the (deal|kicker)):/im, 'Colon reveal', 'Write it as a normal sentence.'],
];
const UNCONTRACTED = /\b(do not|does not|did not|is not|are not|was not|were not|can not|cannot|will not|would not|should not|could not|it is|that is|you are|we are|they are|i am|you will|we will|i will|let us|have not|has not)\b/gi;
const CONTRACTED = /\b\w+'(t|s|re|ll|ve|m|d)\b/gi;

const count = (text, re) => (text.match(re) ?? []).length;
const wordsOf = (text) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));

/** The spoken lines of a script, with their line numbers in the file. */
function spokenLines(source) {
  const lines = source.split(/\r?\n/);
  const out = [];
  let inFront = lines[0]?.trim() === '---';
  lines.forEach((raw, i) => {
    if (inFront) {
      if (i > 0 && raw.trim() === '---') inFront = false;
      return;
    }
    const line = raw.trim();
    if (!line || line.startsWith('#') || /^[[(].*[\])]$/.test(line) || line.startsWith('<!--')) return;
    // A line waiting for a source keeps that fact, so the check can flag it.
    out.push({ n: i + 1, text: line.replace(/\[[^\]]*\]/g, '').replace(/[*_`]/g, '').trim(), unsourced: /\[needs source\]/i.test(line) });
  });
  return out.filter((l) => l.text || l.unsourced);
}

const PACE = { relaxed: 135, natural: 155, brisk: 175 };

/**
 * Checks a script. `target` is the length in seconds it should take; `pace` is relaxed, natural or brisk.
 * Returns { score, words, seconds, target, fits, findings: [{ line, rule, text, fix, weight }] }.
 */
export function checkScript(source, { target = null, pace = 'natural', format = 'short' } = {}) {
  const lines = spokenLines(source);
  const findings = [];
  const add = (line, rule, text, fix, weight) => findings.push({ line, rule, text: text.slice(0, 140), fix, weight });
  const all = lines.map((l) => l.text).join(' ');
  const words = wordsOf(all);
  const lower = ` ${all.toLowerCase()} `;

  for (const l of lines) {
    const t = l.text;
    const tl = t.toLowerCase();
    for (const w of BANNED_WORDS) if (new RegExp(`\\b${w.replace(/[-\s]/g, '[-\\s]')}\\b`, 'i').test(tl)) add(l.n, 'Machine-made word', t, `Replace "${w}" with the fact it stands for.`, 8);
    for (const [re, rule, fix] of BANNED_PHRASES) {
      if (!re.test(t)) continue;
      // A hook may open on a contrast or a question: the first spoken line is exempt from those two.
      if (l === lines[0] && (rule === 'Contrast reveal' || rule === 'Question-then-answer')) continue;
      add(l.n, rule, t, fix, 8);
    }
    if (/[—]|\s--\s/.test(t)) add(l.n, 'Em dash', t, 'Use a full stop or a comma: a dash reads as a pause nobody takes.', 3);
    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t)) add(l.n, 'Emoji in a script', t, 'Spoken words have no emoji; cut it.', 5);
    if (count(t, /!/g) > 1) add(l.n, 'Hype punctuation', t, 'One exclamation at most, and only for a real surprise.', 4);
    if (l.unsourced) add(l.n, 'Unsourced fact', t, 'Find the source, or drop the line: it is left out of the voice until then.', 10);
    for (const s of t.split(/(?<=[.!?])\s+/)) {
      const n = wordsOf(s).length;
      if (n > 32) add(l.n, 'Too long to say in one breath', s, 'Split it: spoken sentences work best under 25 words.', 3);
    }
  }
  // Caps: fine once, a tell when repeated.
  const capped = CAPPED_WORDS.filter((w) => lower.includes(` ${w}`));
  if (capped.length >= 2) add(lines[0]?.n ?? 1, 'Buzzwords', capped.join(', '), 'Keep one at most; say the concrete thing instead.', 3 * (capped.length - 1));
  const intens = INTENSIFIERS.reduce((sum, w) => sum + count(lower, new RegExp(`\\b${w}\\b`, 'g')), 0);
  if (intens > Math.max(2, words.length / 120)) add(lines[0]?.n ?? 1, 'Empty intensifiers', `${intens} of truly, really, actually…`, 'Cut most of them; a fact carries more weight.', 4);
  // Rhythm: sentences all the same length read as generated, and as a drone when spoken.
  const sentences = all.split(/(?<=[.!?])\s+/).map((s) => wordsOf(s).length).filter((n) => n > 0);
  if (sentences.length >= 6) {
    const mean = sentences.reduce((a, b) => a + b, 0) / sentences.length;
    const sd = Math.sqrt(sentences.reduce((a, b) => a + (b - mean) ** 2, 0) / sentences.length);
    if (sd < 3.2) add(lines[0]?.n ?? 1, 'Same rhythm throughout', `Sentences average ${mean.toFixed(0)} words, all close to it`, 'Mix a short line with a longer one, the way people talk.', 8);
    if (mean > 21) add(lines[0]?.n ?? 1, 'Written, not spoken', `Sentences average ${mean.toFixed(0)} words`, 'Aim for 8 to 18 words a sentence when it will be heard.', 6);
    const threes = count(all, /\b\w+, \w+,? and \w+\b/g);
    if (threes > Math.max(1, sentences.length / 6)) add(lines[0]?.n ?? 1, 'Reflexive threes', `${threes} lists of three`, 'Use as many items as the facts have: one, two or four.', 4);
  }
  // Contractions: a script without them sounds read, not said.
  const stiff = count(all, UNCONTRACTED);
  const easy = count(all, CONTRACTED);
  if (stiff >= 3 && stiff > easy) add(lines[0]?.n ?? 1, 'No contractions', `${stiff} phrases like "do not" or "it is"`, 'Say it the way you would out loud: don\'t, it\'s, you\'re.', 5);
  // The hook: the first line has to work alone, fast.
  const first = lines[0]?.text ?? '';
  if (first && wordsOf(first.split(/(?<=[.!?])\s+/)[0]).length > (format === 'short' ? 16 : 24)) {
    add(lines[0].n, 'Slow hook', first, format === 'short' ? 'Get the hook under 16 words: it has a second or two.' : 'Land the hook in the first sentence.', 5);
  }

  const penalty = Math.min(85, findings.reduce((sum, f) => sum + f.weight, 0));
  const wpm = PACE[pace] ?? PACE.natural;
  const seconds = Math.round((words.length / wpm) * 60);
  const fits = target ? Math.abs(seconds - target) <= Math.max(4, target * 0.15) : true;
  return {
    score: Math.max(0, 100 - penalty),
    words: words.length,
    seconds,
    target,
    wordsPerMinute: wpm,
    fits,
    findings: findings.sort((a, b) => b.weight - a.weight || a.line - b.line),
  };
}
