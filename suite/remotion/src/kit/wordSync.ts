// Word-level sync: map a spoken word (or phrase) from words.json to a composition frame.
// Pure TypeScript so it can be checked independently of React and Remotion.

export type SyncWord = {w: string; start_ms: number; end_ms: number};
export type WordSync = {fps?: number; words: SyncWord[]};

export const normalizeWord = (value: string): string =>
  value.toLowerCase().trim().replace(/['\u2019]s$/, '').replace(/[^a-z0-9]+/g, '');
const MAX_WORD_JOIN = 6;

export const frameOfWord = (
  source: WordSync | SyncWord[],
  target: string,
  options: {occurrence?: number; fps?: number; from?: number; offset?: number; fallback?: number} = {},
): number => {
  const words = Array.isArray(source) ? source : source.words;
  const fps = options.fps ?? (Array.isArray(source) ? 30 : source.fps ?? 30);
  const wanted = target.split(/\s+/).map(normalizeWord).join('');
  if (!wanted || !words.length) return options.fallback ?? 0;
  // The transcript may split a compound ("modelSettings" heard as "model settings") or the
  // target may be a phrase, so match against 1..MAX_WORD_JOIN consecutive spoken words joined.
  const normalized = words.map((w) => normalizeWord(w.w));
  let seen = 0;
  for (let i = 0; i < words.length; i++) {
    let joined = '';
    for (let j = i; j < Math.min(words.length, i + MAX_WORD_JOIN); j++) {
      joined += normalized[j];
      if (joined.length > wanted.length) break;
      if (joined === wanted) {
        seen += 1;
        if (seen === (options.occurrence ?? 1)) {
          const frame = Math.round((words[i].start_ms * fps) / 1000) - (options.from ?? 0) + (options.offset ?? 0);
          return Math.max(0, frame);
        }
        break;
      }
    }
  }
  return options.fallback ?? 0;
};
