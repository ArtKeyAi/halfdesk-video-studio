---
name: video-script
description: Use when writing or revising a video's brief.md or script.md, for a 9:16 short or a 16:9 long video, so the script is written to be spoken, fits its length, and contains no invented facts.
---

# Video script

Write the brief, then a script that a voice will read aloud. A script here is not an article: it is
heard once, at the speaker's pace, often with the sound off and captions on. Short sentences, one idea
at a time, and nothing in it that the user can't stand behind.

## Hard rules

1. **Never invent** facts, numbers, dates, prices, quotes, studies, statistics, testimonials, customer
   stories, results or personal experiences. Not to fill a template, not to make a hook stronger, not
   to make the script sound specific.
2. **Facts come only from** the sources listed in the brief, the user's notes, the video's
   `research.md` (each fact with its link), and `brand/experience.md`. First-person stories ("I tried", "my client") come only from
   `brand/experience.md` or the user's notes.
3. **Mark what needs a source.** If a sentence needs a fact you don't have, either cut it or keep the
   sentence and put the marker `[needs source]` on its own line right after it:

   ```
   Cold brew is gentler on the stomach than hot coffee.
   [needs source]
   ```

   Write what is needed (here: a study or measurement comparing the two) under "Needed" in the brief's
   Sources, and tell the user. Never put the marker inside a spoken paragraph, and never replace it
   with a guess. A script that still contains `[needs source]` is not ready for voiceover.
4. **Claims must be supportable.** When the user asks for a claim the sources don't support, don't
   write it and don't drop it silently: name the claim, say why it falls short, offer the closest
   claim you can support, and say what evidence would unlock the original (a dataset, a written
   policy, a customer quote they can share).
5. **Numbers you can't verify are not said or shown.** Say the qualitative claim instead ("much
   longer", "most of the day") and only if the sources support that much. A factual or news video
   lists its sources in the brief and may end on a short line naming them.
6. **A named thing must appear on screen.** Every person, company, product, place or event the script
   names is something the storyboard has to show: their photo, footage, logo, product shot, or at
   least a lower third with the name. List them in the brief under "On screen". If something can't be
   shown, consider not naming it.

## The brief

Write `videos/<slug>/brief.md` before the script, or read it if it exists. The template, with what
changes per platform, is in `references/structures.md`. A brief names the viewer, the one takeaway,
the hook (the pick from `hooks.json`), the payoff, one call to action, the beats with their seconds,
the sources and what each supports, the "On screen" list, and what is left out.

## Length: speaking rate and word budget

Voice drives timing: the scene lengths come from the voiceover, so the script's length is the video's.

| Pace | Words per minute | Use for |
|---|---|---|
| Slow | 120 to 130 | Technical explanations, complex ideas |
| Standard | 140 to 160 | Most narration |
| Fast | 160 to 180 | Energetic openings, recaps, calls to action |

Budget at the standard 150 words a minute, which is 2.5 words a second:

| Target | Word budget |
|---|---|
| 20 s | about 50 |
| 30 s | about 75 |
| 45 s | about 110 |
| 60 s | about 150 |
| 8 min | about 1,200 |
| 12 min | about 1,800 |

- `seconds × 2.5 = words`. A deliberate pause costs about two or three words per second.
- Count words as they are spoken, not as written. "2,920" is four spoken words, an abbreviation read
  letter by letter is one word per letter. A script full of numbers and abbreviations runs noticeably
  longer than its written count; write the spoken form and count that.
- Voices don't speak at exactly 150 words a minute, and short scenes drift most. `check-script`
  compares the spoken length with the target before voicing; after `voiceover`, the real timings in
  `voice/segments.json` are what count.

## Structure

**Every script runs the four steps in `story-craft`**: a moment, what it costs, what changed, something to do, on one
example. Read that skill first; this one covers the brief, the facts, the length and the format.

**Short (9:16), one idea:** the four steps once, then one call to action. Scale the body, never the hook: a
60-second short has more beats than a 20-second one, and the same quick hook.

**Long (16:9):** hook, promise, chapters, payoff, call to action. Each chapter opens with a re-hook,
makes one point, backs it with an example or a sourced fact, and closes its own small loop. The payoff
answers the opening question in so many words and echoes the hook. The call to action is one ask; on
YouTube the last 5 to 20 seconds sit under the end screen, so keep the spoken close short.

Beat timings, short structures (problem and solution, list, tutorial, story) and the explainer
skeleton are in `references/structures.md`. Hooks come from `story-craft`, with more shapes in `hooks`.

## Written to be spoken

- One idea per sentence. Most sentences can be said in one breath; vary their length so the voice
  doesn't fall into a rhythm.
- In a short, a sentence is the smallest possible scene (the storyboard never splits one), and shorts
  change picture every 2 to 4 seconds. Keep most sentences in a short to about ten words.
- Contractions and plain words. Talk to one viewer: "you".
- Write numbers the way they should be said where a voice could misread them: years, ranges,
  decimals, ratios, prices, times ("fourteen hours", "one part coffee to eight parts water", "nineteen
  ninety-nine dollars"). Write symbols and abbreviations as words: "percent", "and", "for example".
- No markdown emphasis, bullet lists, links, hashtags or emoji in spoken lines.
- If a name may be mispronounced, tell the user before voicing.

## script.md format

```markdown
---
title: Why my first cold brew tasted bitter
format: short
seconds: 25
words: 62
---

# Hook

My first cold brew tasted like burnt toast.
The beans weren't the problem.

# Mistake

[close-up: kettle pouring straight onto the grounds]

I poured the water straight off the boil.
That's how I make tea.
Cold brew wants cold water from the very start.

# Fix

[the jar going into the fridge]

Now I start it with cold filtered water.
Then the jar sits in the fridge for fourteen hours.
My second batch was the first one I finished.
```

- Frontmatter: `title`, `format` (`short` or `long`), `seconds` (the target), `words` (the spoken
  word count of the paragraphs, updated after every edit).
- `#` headings name scenes or chapters. They are not spoken; the storyboard uses them.
- Spoken text is plain paragraphs. The storyboard copies its sentences word for word into
  `scenes.json`, so every sentence must be final, clean and complete.
- Stage directions only on their own line, in square brackets. They are not spoken. Never put
  brackets inside a spoken sentence.
- `[needs source]` lines are the only other bracket lines allowed, and they block voicing.

## Process

1. Read `brief.md` (write it if missing), `hooks.json`, "About you", `brand/profile.md` (if there is one), `brand/voice-guide.md`,
   `brand/experience.md`, and every source the brief lists.
2. Budget words per beat from the target length.
3. Draft the spoken text, starting with the chosen hook as the first line.
4. Fact pass: every number, name, date, quote and claim traces to a source in the brief, the user's
   notes or `brand/experience.md`. Otherwise cut it or mark it.
5. Apply `brand-voice`, then `humanizer` (its spoken-script pass).
6. Count the spoken words, update `words`, run `check-script` (reads-human score, spoken length against
   the target, hook in the first two lines) and fix what it finds. Repeat until it passes.
7. Read it aloud once more, start to finish.

## Before you finish

- The hook is the first line and the payoff closes it.
- Spoken word count within the budget for `seconds`; frontmatter `words` is current.
- No invented fact, number, quote, study, testimonial or experience; every fact traces to a source.
- Every named person, company, product or place is in the brief's "On screen" list.
- No `[needs source]` left, or the user has been told what is needed and voicing waits.
- In a short, most sentences are about ten words or fewer.
- Stage directions only on their own lines.

## Sources

- Adapted from digitalsamba/claude-code-video-toolkit, `docs/timing.md` (speaking-rate tiers, word
  budgets, counting words as spoken, pause cost, TTS drift), MIT, Copyright (c) 2024 Digital Samba.
- Translated and adapted from bangtutorial/bang-motion, `references/explainer.md` ("Fakta": unverified
  numbers are not shown, only the qualitative claim; "Entitas yang disebut WAJIB tampil": every named
  entity appears on screen; the explainer skeleton; voiceover scripts with numbers written as words),
  MIT, Copyright (c) 2026 Bang Tutorial. Translated from Indonesian.
- Adapted from coreyhaines31/marketingskills, `skills/copywriting/SKILL.md` ("Claims must be
  supportable, and declines must name their unlock"; no invented stats, customers or results; the
  `[NEED: ...]` marker, renamed `[needs source]`) and `skills/copywriting/references/ai-tells.md`
  ("never invent experience"), MIT, Copyright (c) 2025 Corey Haines.
- Adapted from iart-ai/tiktok-video-skills, `skills/short-form-video/SKILL.md` (the retention arc, one
  idea per short, scale the body not the hook, sentence loops), MIT, Copyright (c) 2026 iart.ai.
