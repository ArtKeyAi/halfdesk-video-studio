---
name: motion-graphics
description: Use when choosing motion templates and their props in scenes.json (title, kinetic, lower-third, quote, list, stat, callout, compare, end-screen), the caption style, the brand intro and outro, or the end screen, and when checking that text fits the platform's safe areas.
---

# Motion graphics

The studio's engine renders motion templates (HTML pages with their own timeline) frame by frame and
cuts them into the edit. You don't write animation code, CSS or colours. You pick a template and its
props in `scenes.json`; the brand kit (`brand/brand.json`) gives every template its colours, font and
logo. Your craft is choosing the right template for the moment and keeping its words few.

## Which template

| Template | Use for | Props | Rules |
|---|---|---|---|
| `title` | An opening title, a chapter card, a brand ident after the hook | `title`, `subtitle?` | Title on two lines at most; a chapter card at a real turn in the story |
| `kinetic` | The hook, a punchline, a key sentence: words appear as they're said | `emphasis?` | Mark one or two words, not every word; set `"captions": false` on the scene |
| `lower-third` (overlay) | A name, a place, a key number while footage plays | `name`, `role?` | Two lines only; name short, role a few words; the scene lasts at least 3 seconds |
| `quote` | A real quote, with who said it | `quote`, `by` | Only quotes from the sources, word for word; short enough to read while it's spoken |
| `list` | Three to five steps or points, each appearing in turn | `title?`, `items` | Items of a few words each; the script says them in the same order |
| `stat` | One number that matters, counting up | `value`, `label`, `source` | `source` is required and the number is in the script's sources; one stat per scene |
| `callout` (overlay or full) | One or two words that land hard | `text` | One or two words; one or two callouts a video, not every scene |
| `compare` | Before and after, this vs that | `left`, `right`, `leftLabel?`, `rightLabel?` | Both sides real; short labels |
| `end-screen` | The last seconds: what to watch next, a call to action | `title`, `cta?` | YouTube long: 5 to 20 seconds; Shorts and Reels: 2 to 3 seconds |

More on each, with good and bad props, in `references/templates.md`.

## The laws

1. **Video, not slides.** One short line and at most one main object per scene. No kicker, subtitle
   and body text stacked together; no rows of badges. A list becomes a `list` that reveals in turn, or
   one scene per item, never three identical tiles. New information gets a new picture.
2. **Same input, same video.** The engine renders deterministically: the same `scenes.json`, voice and
   brand kit give the same frames every time. Everything a template shows comes from its props and
   the voice timings; there is nothing random to ask for.
3. **Style comes from the brand, not from a reference.** Colours, fonts and logo come from
   `brand/brand.json`. When the user shows a reference video, take its rhythm (how long shots last,
   which transitions, the energy), never its palette, fonts, layout or wording.
4. **Text alive, background calm.** Sentence case. No automatic full stop on titles and short phrases;
   use `?` for real questions only. Emphasis on one or two key words. Neighbouring motion scenes differ
   (not two `title` cards in a row). Text over footage needs calm picture behind it: choose footage
   with an open area, or a `color` or motion scene when the picture is busy.
5. **One or two special moments.** The strongest effect (a `kinetic` punchline, a `stat` count-up, a
   `callout`) is used once or twice. Everywhere, it stops being special.

## Text that reads on a phone

Templates set the sizes; your lever is the number of words. Too many words and a template has to
shrink them below what a phone can read.

- A `title` is two lines at most, each about 32 characters or fewer.
- `callout`: one or two words. `lower-third`: a name of a few words, a role of a few more.
- `list` items: a few words each, three to five items.
- `quote`: one or two short sentences; cut the rest or use the voice.
- Anything that needs more than about six words on screen should be said, not shown.

The minimums the templates aim for, at 1080 pixels on the short side: titles 100 px and up, body text
44 px, labels 34 px, credits and sources 30 px, nothing under 28 px. If a render shows smaller text,
cut words first, then report it.

## Safe areas

Platform buttons, titles and captions cover parts of the frame. Keep text and faces out of them.

- **9:16:** keep text out of the top 12% (about 230 px of 1920) and the bottom 20% (about 384 px),
  and away from the right edge (about 120 px), where the like and share buttons sit. This envelope
  covers every per-platform table in the sources (top 108 to 120 px, bottom 300 to 370 px, right 60
  to 120 px). Lower thirds sit above the bottom band, not at the very bottom.
- **16:9:** keep text inside the title-safe area (5% margin on every side). On YouTube end screens,
  keep the bottom 12% and the corners clear.

Per-platform tables are in `references/safe-areas.md`. If a render shows text under platform buttons,
shorten the props first; report it if the template itself is the cause.

## Intro, outro and end screen

- **Brand intro** (`"intro": true`): the brand kit's ident. A good one is 3 to 5 seconds with the
  logo readable within about 2 seconds; if the user's runs longer, suggest trimming it in the Brand
  kit. It plays before the first scene, so use it only on videos that don't open on a hook. Shorts and
  hook-first long videos set `"intro": false`; a long video can show its ident as a short `title`
  scene (3 to 5 seconds) after the hook and promise.
- **Brand outro** (`"outro": true`): plays after the last scene. YouTube long videos with an end
  screen set `"outro": false`, or the outro pushes the end-screen scene out of the final seconds.
- **YouTube end screen:** YouTube lets end-screen elements appear only in the last 5 to 20 seconds of
  a video at least 25 seconds long, up to four elements. Its clickable elements (next video, subscribe)
  sit on the right two thirds; the channel's own text belongs in the left third, clear of the corners
  and the bottom 12%. Give the `end-screen` scene `seconds` between 5 and 20, a short `title` and
  `cta`, and let the voice's close end on it. A simple layout (one video card and the subscribe
  button) is placed in YouTube Studio after upload, not in the video.
- **Shorts, TikTok, Reels:** no native end screens. Use a 2 to 3 second `end-screen` card with a spoken
  call to action, or loop back into the first frame.

## Lower thirds

A name line and a role line over a bar, anchored left, in the lower band.

- **Name:** the largest, heaviest line. **Role:** smaller (about half the size), lighter, in the
  brand's accent. Two lines only.
- A good lower third animates on in a short cascade (bar, then name, then role), holds long enough to
  read twice (3 to 5 seconds), and leaves faster than it came. What you control is the time it gets:
  the scene it sits on should run at least 3 seconds, a sentence of eight or more words.
- For a key number: `name` is the number ("14 hours"), `role` what it means ("in the fridge").

## Captions

The top-level `captions` style is `pop`, `clean`, `karaoke`, `boxed` or `none`; the brand kit sets a
default. Which to choose:

- `pop` (bold words popping in): shorts, where energy matters.
- `karaoke` (the word being said highlighted): shorts and tutorials.
- `clean` or `boxed` (calm lines): long videos and LinkedIn.

What good captions do, and what to report if a render doesn't: a pop style shows one to four words at a
time; a line holds four to seven words at most, no more than two lines at once; the word being said is
highlighted in one accent colour; the text sits in the safe band. Readability beats style: captions
are read on a phone, often in daylight, often with the sound off.
- Captions spell what the script says, so names and terms in `script.md` must be spelled correctly.
- Set `"captions": false` on `kinetic` scenes (they already show the words). `none` only when the
  video carries its own text throughout.
- Burned-in captions are for social feeds; the export also writes a captions file (SRT) for YouTube
  and accessibility.

## Before you finish

- Every motion scene uses a template from the table with its required props (`stat` has `source`).
- No template text longer than the limits above; titles on two lines at most.
- `kinetic` scenes have `"captions": false`.
- Intro off for shorts and hook-first long videos; outro off when a YouTube end screen closes the
  video; end screen sized for the platform.
- No colours, fonts or code in props.

## Sources

- The template list and props are the suite's own (`drafts/SCENES-FORMAT.md`).
- Translated and adapted from bangtutorial/bang-motion, `SKILL.md` (Hukum #1 to #4: video not slides,
  deterministic rendering, style from the theme not the reference, text alive and background calm;
  one special moment; minimum text sizes from `references/explainer.md`), MIT, Copyright (c) 2026
  Bang Tutorial. Translated from Indonesian; animation-library, 3D and editor-bridge material removed.
- Adapted from iart-ai/youtube-video-skills, `skills/youtube-intro-outro/SKILL.md` and
  `references/intro-outro.md` (3 to 5 second intro, the end-screen window and map, Shorts end cards),
  MIT, Copyright (c) 2026 iart.ai. Code removed.
- Adapted from iart-ai/tiktok-video-skills, `skills/lower-thirds/SKILL.md` (anatomy, hierarchy,
  enter, dwell and exit, safe placement), `skills/caption-animation/SKILL.md` (pages of one to four
  words, the active-word highlight, readability first, burned-in vs sidecar captions),
  `skills/short-form-video/SKILL.md` (four to seven words per caption line, 9:16 safe areas) and
  `references/retention-pacing.md` §5, MIT, Copyright (c) 2026 iart.ai. Code removed.
- Adapted from digitalsamba/claude-code-video-toolkit, `.claude/skills/video-design/SKILL.md` (two-line
  titles of about 32 characters, the 28 px phone floor), MIT, Copyright (c) 2024 Digital Samba; it
  credits taste-skill by Leonxlnx (MIT).
