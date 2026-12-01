---
name: hooks
description: Use when writing or fixing the opening of a video, the first 1 to 3 seconds of a short or the first 15 to 30 seconds of a long video, and when writing a video's hooks.md, so every hook opens one loop the video actually closes.
---

# Hooks

The hook decides whether anyone sees the rest. It is not a line of copy: it is what the viewer sees,
hears and reads in the same first moment, and a promise the video keeps. Write hooks after the idea
has an angle and before the script; the script's first line is the chosen hook.

## A hook is three parts at once

| Part | What it is | Job |
|---|---|---|
| Visual | What is on screen in the first frame | Stop the thumb |
| Spoken line | The first words of the voiceover | Open the loop |
| On-screen text | The words shown over the first scene | Carry the hook for viewers with the sound off |

The three must add to each other, not repeat each other. If the voice says "I stopped paying for my
gym" and the text reads the same words over a still picture, two parts are wasted. Better: the
picture shows the cancellation email, the voice says the line, the text names the alternative.
Write all three for every hook.

## Shorts: the first 1 to 3 seconds

- Hook text is on screen from the first frame. Assume the viewer has the sound off. In the studio
  that is either a `callout` of one or two words over the first shot, adding to what the voice says,
  or a `kinetic` first scene, where the spoken words are the picture and the one or two marked words
  carry the hook.
- The strongest picture is the first frame. Never fade up from black, never start on a logo.
- One gap only. Two hooks stacked close neither.
- The loop opens in the first three seconds and closes at the end. Never answer it early, never bury
  the payoff under setup.
- The next few seconds (the on-ramp) continue the hook's premise. If the hook promises "what actually
  causes this", the next sentence starts on the cause, not on who you are.
- No warm-up: "hey guys", "in this video", "so today". Those seconds are where people leave.
- Shorts set `"intro": false` in `scenes.json`, so the brand intro never plays before the hook.

## Long videos: the first 15 to 30 seconds

The same rules, stretched over a cold open:

1. **Hook** (the first sentence or two): the most interesting true thing in the video, as a question,
   a contrast, a result or a scene. Show it, don't announce it.
2. **Promise** (the next few sentences): what the viewer will have by the end, in concrete terms. "By
   the end you'll know which grind size to use and why" beats "today we're talking about grind".
3. **On-ramp** (by about 30 seconds): start delivering. The first chapter begins here, not after a
   recap of the channel.

The brand intro, if any, comes after the hook, never before. The `intro` flag in `scenes.json` plays
the brand intro before scene one, so for hook-first long videos set `"intro": false` and, if the brand
wants its ident, add a short `title` scene of 3 to 5 seconds after the promise (see motion-graphics).

### Re-hooks

The end of a chapter is a natural place for a viewer to leave. Open a small new loop just before each chapter
("the third one is the one most people skip") and close it inside the chapter. A re-hook is a real
forward reference to something in the script, never a teaser for something the video doesn't contain.

## Hook types

Pick one type per hook and commit. Across the five hooks in `hooks.md`, use different types and
different viewer motivations, not five rewordings of one line.

| Type | Shape | Best for |
|---|---|---|
| Open loop | "The real reason your ___ keeps ___..." (answer held back) | Most content |
| Direct promise | "___ in 30 seconds, no ___ needed" | Tutorials, lists |
| Negation | "Stop ___. Do this instead." | Strong opinions |
| Question | The exact question the viewer types into search | Searchable videos |
| Contrast | Two real options, two states, or two groups: "Should you ___ or ___?" | Decisions, education |
| Proof first | The result on screen before anything else | Demos, transformations |
| Relatable moment | A very specific situation the viewer recognises | Lifestyle, work |
| Stakes | "This cost me ___. Don't repeat it." | Stories, only from `brand/experience.md` |
| Pattern interrupt | A sudden visual change or mismatch in the first frame | Entertainment |

More templates for each type are in `references/hook-library.md`.

## Pattern interrupts

A pattern interrupt is any change that resets attention: a cut, a punch-in, an inserted shot, a
caption that pops, a sound, a new angle. In shorts the first one comes within the first few seconds,
and then a visual change every 2 to 4 seconds. Vary the gaps: even spacing reads as a metronome. The
`storyboard` skill turns this into scenes.

## Rules against hooks that lie

A hook that the video doesn't pay off wins the first second and loses the viewer, the comments and
the channel's trust.

- **Write the payoff first.** Name the line or scene in the script that closes the loop. No payoff in
  the script, no hook.
- **Say only what the video delivers.** "3 ways" means three. "The real reason" means the video gives
  a reason it can support.
- **Numbers in a hook are real.** A figure, price, time or result comes from the brief's sources, the
  user's notes or `brand/experience.md`. Otherwise write the hook without a number.
- **First person needs a real experience.** "I tried", "I lost", "3 months ago I..." only when that
  experience is in `brand/experience.md` or the user's notes. Never invent one to fit a template.
- **Contrast must be real.** Both sides are options the viewer actually weighs, and the video picks
  one. Don't deny a claim nobody made ("it's not about X, it's about Y"): that is an AI tell, not a hook.
- **No fake urgency, fake secrets or fake outrage.** "Nobody talks about this" only if that is true.
- **Quotes and named people** in a hook are real, sourced and shown on screen (see video-script).

## Hooks and the humanizer

The `humanizer` skill flags questions and contrasts as AI patterns. A hook pattern from this skill (a
question in the viewer's voice, a real contrast, a direct promise) is allowed in the first line of a
script. The rest of the script follows the humanizer.

## hooks.md

The `write-hooks` workflow writes `videos/<slug>/hooks.md`: five hooks, the pick first, each with its
three parts, its payoff, and a source line for any number, name, quote or first-person story.

```markdown
# Hooks: Why my first cold brew tasted bitter

## 1. Open loop (pick)
- Say: My first cold brew tasted like burnt toast. The beans weren't the problem.
- On screen: Bitter? (a callout over the first shot)
- First frame: a full glass of iced cold brew
- Pays off: scene "Mistake" (boiling water), then "Fix"
- Source: brand/experience.md (the user's first batch)
- Why it's the pick: opens one clear gap and the script closes it within ten seconds

## 2. Question
- Say: Why does cold brew taste bitter when it's never been hot?
- On screen: Never hot, still bitter
- First frame: close-up of a jar in the fridge
- Pays off: scene "fix"
```

Keep the on-screen text to a few words; it must fit inside the platform safe area (top 12% and bottom
20% of a 9:16 frame stay clear, see motion-graphics).

## Before you finish

- Five hooks of different types, the pick first with a reason.
- Each has a spoken line, on-screen text and a first frame, and they don't repeat each other.
- Each names where the script pays it off.
- No number, quote, name or first-person story without a source.
- Shorts: hook text on screen from the first frame, `"intro": false`.
- Long videos: hook, promise and on-ramp inside the first 30 seconds; brand ident after the hook.

## Sources

- Adapted from iart-ai/tiktok-video-skills, `skills/short-form-video/SKILL.md` (the retention contract,
  hook grammar, pattern interrupts and cut rhythm, loops) and `references/retention-pacing.md` §3 (hook
  pattern library) and §5 (per-platform safe zones), MIT, Copyright (c) 2026 iart.ai. Unsourced
  statistics removed; code removed.
- Adapted from coreyhaines31/marketingskills, `skills/social/references/short-form-video.md` (video hook
  library, contrast hooks) and `skills/ad-creative/references/hook-system.md` (the three-part hook and
  the no-duplication rule, opening moves, the on-ramp rule, grounding rules), MIT, Copyright (c) 2025
  Corey Haines.
- Adapted from iart-ai/youtube-video-skills, `skills/youtube-intro-outro/SKILL.md` (a short brand intro
  that gets out of the way), MIT, Copyright (c) 2026 iart.ai.
