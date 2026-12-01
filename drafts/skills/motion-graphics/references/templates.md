# Templates in detail

Props are plain text. Templates never take colours, fonts, sizes or positions: the brand kit and the
template decide those. Good props are short and concrete; bad props try to put a paragraph on screen.

## title

An opening title, a chapter card at a turn in the story, or the brand's ident after a hook.

- Props: `title`, `subtitle?`.
- Two lines at most, about 32 characters a line. A subtitle of a few words, or none.
- In a long video, one chapter card per chapter at most, matching the `#` heading in `script.md`.
- Good: `{ "title": "Grind size", "subtitle": "Chapter 2" }`
- Bad: `{ "title": "Chapter 2: Why the size of your grind changes everything about extraction" }`

## kinetic

The words of the voice appear as they are said. For the hook, a punchline, the one sentence the viewer
should remember.

- Props: `emphasis?`, a list of one or two words from the scene's `say` to mark.
- The words and their timing come from the voice, so the scene's `say` should be short: one sentence
  of about five to twelve words reads best.
- Set `"captions": false` on the scene.
- Good: `"say": "Cold brew wants cold water from the very start."`, `{ "emphasis": ["cold"] }`
- Bad: a 30-word `say`, or every word in `emphasis`.

## lower-third (overlay)

A name, place or key number over footage that keeps playing.

- Props: `name`, `role?`.
- Name: a person's name, a place, a product, or a number with its unit. Role: what it is, in a few
  words.
- The scene should last at least 3 seconds (eight or more spoken words) so the lower third can be
  read twice.
- One lower third per scene. Use it the first time a person or place appears, not every time.
- Good: `{ "name": "Ana Ruiz", "role": "Roaster, Lisbon" }` (from the brief's sources)
- Bad: `{ "name": "Ana Ruiz, head roaster and co-founder", "role": "who has been roasting coffee for many years in several countries" }`

## quote

A real quote, with who said it.

- Props: `quote`, `by`.
- Only quotes from the brief's sources, word for word, with the person or document named in `by`.
  Never paraphrase inside quotation marks, never write a quote for someone.
- One or two short sentences. Longer quotes: show the key sentence and let the voice say the rest.
- If the speaker is a person, the "On screen" rule also wants their photo or footage somewhere near.

## list

Three to five steps or points, each appearing in turn.

- Props: `title?`, `items` (a list of strings).
- Items of a few words each, parallel in form ("Cold water", "Coarse grind", "Fourteen hours").
- The script names the items in the same order, so each appears as it is said.
- More than five items: split into two scenes, or keep the list in the voice and show footage.

## stat

One number that matters, counting up, with its source.

- Props: `value`, `label`, `source` (required).
- `value`: the number with its unit or symbol ("14 h", "68%", "$1.2M"). `label`: what it measures, in
  a few words. `source`: who published it and when, short ("[publisher], [year]"), and it must be in
  the brief's sources.
- One stat per scene, and one or two per video. A video full of stats has no stat that matters.
- No source, no stat: say the qualitative claim in the voice instead.

## callout (overlay or full)

One or two words that land hard.

- Props: `text`.
- As an overlay: a word over footage at the moment it's said. Full frame: a beat on its own.
- One or two per video.
- Good: `{ "text": "Start cold" }`. Bad: `{ "text": "Always start your cold brew with cold water" }`

## compare

Before and after, this vs that.

- Props: `left`, `right`, `leftLabel?`, `rightLabel?`.
- Both sides real and fair; short text on each side (a few words, or a number with a unit).
- Good: `{ "left": "Boiling water", "right": "Cold water", "leftLabel": "Bitter", "rightLabel": "Smooth" }`
  (when the script and its sources say so).

## end-screen

The last seconds: what to watch next, a call to action.

- Props: `title`, `cta?`. A scene with `seconds`, no `say` (or the last sentence of the close).
- YouTube long videos: `seconds` 5 to 20, room for YouTube's elements on the right two thirds. The
  template's own text stays in the left third.
- Shorts, TikTok, Reels: `seconds` 2 to 3; the spoken close carries the call to action.
- Good: `{ "title": "Next: the ratio that never fails", "cta": "Follow for part 2" }` when that
  video exists or is planned.

Sources: props from the suite's own `drafts/SCENES-FORMAT.md`; lower-third anatomy and dwell adapted
from iart-ai/tiktok-video-skills `skills/lower-thirds/SKILL.md`; end-screen timing from
iart-ai/youtube-video-skills `skills/youtube-intro-outro/references/intro-outro.md` (both MIT,
Copyright (c) 2026 iart.ai); one-statement and short-text rules translated from bangtutorial/bang-motion
`references/anti-ppt.md` (MIT, Copyright (c) 2026 Bang Tutorial); two-line titles from
digitalsamba/claude-code-video-toolkit `.claude/skills/video-design/SKILL.md` (MIT, Copyright (c) 2024
Digital Samba).
