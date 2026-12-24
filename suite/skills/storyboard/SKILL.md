---
name: storyboard
description: Use when turning a finished script.md into videos/<slug>/scenes.json. What each sentence shows (a real page or product first), the point the camera goes to, the headline, holds and slides, so the video shows the thing instead of describing it.
---

# Storyboard

Turn `videos/<slug>/script.md` into `videos/<slug>/scenes.json`, the file the `render` action draws the video from. The
format is in `references/scenes-format.md`: use only the fields it defines. You choose what is seen; the engine handles
timing, type, movement, captions and the edit. The look and its reasons are in `editorial-look`: read it first.

## Read first

- `script.md`: the sentences, the `#` headings and the `[...]` stage directions (hints for you, not spoken).
- `brief.md`: the shape, the platforms, and the "On screen" list of everything the script names.
- `hooks.json`: the chosen hook's headline and first frame.
- **The video's pictures:** `videos/<slug>/media/` and the `assets` rows with this video. A captured page has a `.json`
  beside it listing every text on it (`boxes[].text`): those are the words you can point at. **Open the pictures and
  look at them** before you choose.
- The user's own media under `media/uploads/`.

If the script still has a `[needs source]` line, stop and say what's needed.

## The `say` rules

- `say` holds the exact sentences of `script.md`, copied word for word, in order.
- Every spoken sentence belongs to exactly one scene: none split, skipped or repeated.
- Never reword in `scenes.json`. Change `script.md` first (and check it again), then copy.
- A scene without `say` (an end screen, a silent beat) has `seconds`.

## What each scene shows

Ask of every sentence: **what is the real thing here, and which exact spot on it?** Take the first that exists.

| First to last | Scene |
|---|---|
| The user's own footage or picture | `file` |
| The page, product or document being talked about | `screenshot`, with `focus` on the exact words (or `focusBox` on a picture) |
| A command, an install, a log | `motion` / `terminal` |
| Two real states, before and after | `motion` / `compare` with `leftAsset` and `rightAsset` |
| One number that matters, with its source | `motion` / `stat` |
| Steps said one after another | `motion` / `list` |
| A person, place or object nobody captured | `footage` or `photo` (needs a stock key; without one the scene shows words) |
| A line worth reading, once or twice a video | `motion` / `kinetic` or `callout` |

- **At least half of a video about a site, an app or a product is `screenshot` scenes.** If its pages aren't captured
  yet, say which address to capture instead of planning words.
- `focus` is a text that is on the page, copied exactly from its `boxes`. Not there: use `focusBox`, or pick another
  spot. Check the point is the one the sentence is about.
- `mark`: `ring` for a button or a small thing, `marker` for words in a sentence, `underline` for a whole line, `none`
  when the picture speaks. `click: true` when the sentence says to press it.
- `footage` queries are what a camera can film, one to three English words ("pouring cold water"), never abstract.

## Headlines

`headline` is the scene's point in six words or fewer, over the picture. It adds to the voice or names the thing; it
never transcribes the sentence. *Star* the one or two words that matter: they get the highlighter as they're said.
Hold the same headline over two or three scenes while their picture moves. Skip it when the picture says enough.

**The first scene** is the hook: its `headline` is the hook's, its picture is the hook's first frame, and both are there on
frame 0, because that frame is the cover.

## Rhythm

- **Hold and travel:** two or three sentences on one picture, each with its own `focus`. The camera moves from point to
  point and nothing cuts. This is the video's backbone.
- **Then a new sheet.** Scenes with a different picture slide over the last one by themselves; there's no transition to
  choose.
- Shorts: something changes every 2 to 4 seconds (a move, a mark, a new sheet). Long videos: every 4 to 8.
- Never three scenes of type in a row. Never two `callout`s or two `kinetic`s next to each other.
- **One** scene has `"field": "accent"` (or a product's colour): the turn, or the number.
- Something worth saving (`card`, a command, a setting) stays up for two seconds or more in a tutorial.

## Ending

`end-screen` over the picture the video was about: `title` (what it was), `cta` (the ask, as spoken, short enough for one
line) and `line` (a few more words). In 16:9 for YouTube it lasts 5 to 20 seconds with `"outro": false`.

## Example

```json
{
  "version": 1,
  "aspect": "9:16",
  "music": { "mood": "light, curious, unhurried", "asset": null, "volume": 0.12 },
  "scenes": [
    { "id": "hook", "say": "Your invoice went up again, and nobody told you why.",
      "headline": "Up again. *Why?*",
      "visual": { "kind": "screenshot", "asset": "videos/invoice-check/media/page-example-com-01.png", "focus": "Total due", "mark": "ring" } },
    { "id": "cost", "say": "That's forty dollars a month for seats nobody uses.",
      "headline": "Up again. *Why?*",
      "visual": { "kind": "screenshot", "asset": "videos/invoice-check/media/page-example-com-01.png", "focus": "8 inactive seats", "mark": "marker" } },
    { "id": "turn", "say": "Turns out the plan counts everyone you ever invited.",
      "headline": "It counts *everyone*", "field": "accent",
      "visual": { "kind": "screenshot", "asset": "videos/invoice-check/media/page-example-com-02.png", "focus": "Billed per invited member", "mark": "underline" } },
    { "id": "fix", "say": "So open Members, and press Remove inactive.",
      "headline": "Members › *Remove inactive*",
      "visual": { "kind": "screenshot", "asset": "videos/invoice-check/media/page-example-com-03.png", "focus": "Remove inactive", "click": true } },
    { "id": "end", "say": "Save this for the next invoice.",
      "visual": { "kind": "motion", "template": "end-screen", "props": { "title": "Check your seats", "cta": "Save this", "line": "for the next invoice" } } }
  ]
}
```

## Before you finish

- `scenes.json` parses and uses only the format's fields; ids are unique and short.
- Every sentence is in exactly one `say`, word for word, in order.
- Every `asset` exists, every `focus` is a text on its picture, and you looked at the picture.
- The first scene has a headline and a picture. Real pictures carry at least half of a video about a real thing.
- Every named thing on the brief's "On screen" list is seen where it's said.
- Every `stat` has a `source`; every `quote` is real and attributed.
- Watch it in your head with the sound off: can a stranger name the moment, its cost, what changed and what to do?

## Sources

- `references/scenes-format.md` is the suite's own format.
- Adapted from RayVentura/ShortGPT, `shortGPT/prompt_templates/editing_generate_videos.yaml` (concrete,
  visual English queries; good and bad examples; family-friendly), MIT, Copyright (c) 2024 Ray Ventura.
  Changed: one query of one to three words per scene instead of three alternatives per time segment.
- Adapted from harry0703/MoneyPrinterTurbo, `app/services/llm.py`, `generate_terms` (one to three words
  per term, include the main subject, English only, follow the script's order, avoid abstract and
  repeated scenes, cover beginning, middle and end), MIT, Copyright (c) 2024 Harry.
- Translated and adapted from bangtutorial/bang-motion, `references/anti-ppt.md` and
  `references/explainer.md` (anti-slideshow laws, named entities on screen), MIT, Copyright (c) 2026
  Bang Tutorial. Translated from Indonesian; animation-library code removed.
- Adapted from digitalsamba/claude-code-video-toolkit, `.claude/skills/video-design/SKILL.md` (one
  dominant thing per scene, colour follows the story, cuts between acts), MIT, Copyright (c) 2024
  Digital Samba; parts of those rules credit taste-skill by Leonxlnx (MIT).
- Adapted from iart-ai/tiktok-video-skills, `skills/short-form-video/SKILL.md` (a visual change every 2
  to 4 seconds, uneven cuts, no flat middle) and iart-ai/youtube-video-skills,
  `skills/youtube-intro-outro/references/intro-outro.md` (end-screen window, Shorts end cards), MIT,
  Copyright (c) 2026 iart.ai.
