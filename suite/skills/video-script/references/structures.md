# Briefs and structures

## brief.md template

```markdown
---
title: Why my first cold brew tasted bitter
format: short
aspect: "9:16"
seconds: 25
platforms: [shorts, tiktok, reels]
series: brewing-basics
---

# Brief

Viewer: makes coffee at home, tried cold brew once, found it bitter.
Takeaway: start cold brew with cold water.
Hook: My first cold brew tasted like burnt toast. The beans weren't the problem. (hooks.json, pick)
Payoff: the water temperature, then the fix.
Call to action: follow for the ratio episode.
Beats: hook 0-5 s; mistake 5-14 s; fix and payoff 14-25 s.

Sources:
- brand/experience.md, "first cold brew": the boiling-water mistake and the bitter taste.
- User's notes, 2026-11-28: cold filtered water, fourteen hours in the fridge.

Needed: (nothing open)

On screen: (no named people, brands or places)
Not in this video: grind size, ratios (next episode).
```

Every fact in the script must trace to a line under Sources. If a source is a web page or document,
give its address or file path and what it supports, not just its title. A fact from the video's
`research.md` keeps the link the researcher found it at. "Needed" lists what each
`[needs source]` line in the script is waiting for.

## Per platform

| Platform | Aspect | Brief notes |
|---|---|---|
| YouTube (long) | 16:9 | Chapters, a promise in the first 30 seconds, an end screen in the last 5 to 20 seconds |
| YouTube Shorts | 9:16 | One idea; hook text on screen from the first frame; no native end screen, so the close is spoken or a short end card |
| TikTok | 9:16 | As Shorts; captions carry the video for viewers with the sound off |
| Instagram Reels | 9:16 | As Shorts |
| LinkedIn | 9:16 or 16:9 | Professional tone (see brand-voice); captions on; the post text carries the context |

Short-form videos in these feeds usually run from a few seconds to a minute. Platform maximum
lengths change; the `publishing` skill lists what the sources state.

## Short beats

The retention arc for a 20-second short (scale the body for longer ones; never the hook):

| Beat | Job | Of a 20 s short |
|---|---|---|
| Hook | One frame and one line that open a loop | 0 to 1 s |
| Setup | Why watch: the promise, the stakes, the gap | 1 to 4 s |
| Body | Deliver the idea in beats, one point per beat | 4 to 17 s |
| Payoff and loop | Close the loop, or lead back into the first frame | 17 to 20 s |

| Move | Job | If it's missing |
|---|---|---|
| Hook | Open the loop; promise the payoff | Viewers swipe in the first seconds |
| Tension hold | Keep the gap open through the body | A flat middle |
| Payoff | Close the loop: the one idea, delivered | "Wasted my time"; no shares |
| Loop or call to action | Feed back to the first frame, or one clear ask | No rewatch, no action |

**Sentence loops:** write the last line so it runs into the first. If the hook is "This is why I
never boil water for cold brew", the last line can end "...and that's why I never" so the video
restarts on "boil water for cold brew". Shorter shorts loop more naturally.

### Short structures

**Problem and solution:** hook states the problem; agitate (why it matters); the solution; one call
to action.

**List:** hook ("3 ___ that ___"); one item every 5 to 8 seconds; a call to action. The number in the
hook is the number of items.

**Tutorial:** hook shows the end result first; "here's how"; quick, clear steps; the result again and
a call to action.

**Story (experience only):** hook teases the outcome; setup with context and stakes; what happened;
the result; the lesson or call to action. The story comes from `brand/experience.md` or the user's
notes, never from invention.

## Long video structure

```
Hook        first sentence or two: the most interesting true thing
Promise     what the viewer will have by the end
Chapter 1   re-hook, one point, example or sourced fact, small payoff
Chapter 2   ...
Chapter 3   ...
Payoff      answer the opening question in so many words; echo the hook
Close       one call to action, short, before or over the end screen
```

- Three or more chapters for YouTube chapters to work, each at least 10 seconds long. Name each with
  a `#` heading in `script.md`; those names become chapter titles.
- A re-hook is a forward reference to something the script really contains.
- Budget each chapter's words from its target seconds (2.5 words a second).

### The explainer skeleton

Good factual explainers share a skeleton that can be reused (the bones, not someone else's look or
wording):

1. Hook: one picture and one claim that makes people curious.
2. The question, said and shown on screen ("Why now?").
3. Visual context: a map, a photo of the place, an illustration, labelled, one thing circled.
4. One big number, sourced, then compared (before and after).
5. A short timeline: two or three dates, one sentence each.
6. A chart that draws itself.
7. What it means for the viewer.
8. A close that echoes the hook, and a short line naming the sources.

Sources: adapted from iart-ai/tiktok-video-skills `skills/short-form-video/SKILL.md` (retention arc,
story-structure table, loops; MIT, Copyright (c) 2026 iart.ai), coreyhaines31/marketingskills
`skills/social/SKILL.md` and `skills/social/references/short-form-video.md` (video structures,
scripting template; MIT, Copyright (c) 2025 Corey Haines), bangtutorial/bang-motion
`references/explainer.md` ("Struktur yang dipelajari dari referensi", translated from Indonesian;
MIT, Copyright (c) 2026 Bang Tutorial), digitalsamba/claude-code-video-toolkit `docs/youtube-upload.md`
(chapter rules; MIT, Copyright (c) 2024 Digital Samba).
