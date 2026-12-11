---
name: storyboard
description: Use when turning a finished script.md into videos/<slug>/scenes.json, choosing for each scene the sentences it covers, a filmable stock query or a motion template, overlays, transitions, captions and the music mood, paced so the video never plays like a slideshow.
---

# Storyboard

Turn `videos/<slug>/script.md` into `videos/<slug>/scenes.json`, the file the `render` action builds
the video from. The format is in `references/scenes-format.md`: follow it exactly and use only the
fields it defines. You choose what is seen; the engine handles timing, captions and the edit.

## Read first

- `script.md`: the sentences, the `#` scene headings and the stage directions (`[...]` lines are hints
  for you, not spoken).
- `brief.md`: aspect, platforms, and the "On screen" list of everything named in the script.
- `hooks.md`: the chosen hook's first frame and on-screen text.
- `brand/brand.json`: the caption style, colours and intro and outro the brand kit provides.
- The user's own media under `media/uploads/` (or the Media page's assets), which beats stock every
  time it fits.
- The video's screenshots: the `assets` rows of kind `screenshot` with this video, each with the
  page's address (`creditUrl`).

If the script still has a `[needs source]` line, stop: it isn't ready. Tell the user what's needed.

## The `say` rules

- `say` holds the exact sentences of `script.md`, copied word for word, in order.
- Every spoken sentence belongs to exactly one scene. Never split a sentence across scenes, never
  skip one, never repeat one.
- Never reword in `scenes.json`. If a sentence needs to change, change `script.md` first (and run
  `check-script` again), then copy it.
- Headings, stage directions and `[needs source]` lines are never in `say`.
- A scene without `say` (an end screen, a silent beat) has `seconds`.

## Pacing

A scene lasts as long as its sentences take to say. So pacing is decided by how many sentences each
scene holds, and by overlays.

- **Shorts (9:16):** a visual change every 2 to 4 seconds. At 2.5 words a second that is a sentence of
  about five to ten words per scene. A longer sentence makes a long scene: give it an overlay, or ask
  for the sentence to be split in `script.md`.
- **Long videos (16:9):** a change every 4 to 8 seconds, about one to three sentences per scene. Hold
  longer only when the picture is itself doing something (a process, a demo, a chart drawing).
- Vary the lengths. Even spacing reads as a metronome; uneven spacing reads as momentum.
- The first scene is the hook: the strongest picture or a `kinetic` scene with the hook's words,
  never a logo or a slow opening. Shorts set `"intro": false`. Long videos that open on the hook set
  `"intro": false` too, and put any brand ident in a short `title` scene after the promise (see
  motion-graphics).
- No flat middle: if three scenes in a row are the same kind of picture, change one.

## Choosing each visual

| Kind | Use when |
|---|---|
| `file` | The user's own footage or photo shows it. Always the first choice. |
| `footage` | A concrete thing or action can be filmed: hands, objects, places, people doing something. |
| `photo` | A still subject is enough, or no footage exists. It gets a slow push-in; never build a video from photos alone. |
| `screenshot` | A site, app or product page the script names, captured by the studio (the video's `assets` rows of kind `screenshot`). Shown whole over a blurred copy, with a slow push-in. |
| `motion` | Words, numbers, lists, comparisons, quotes, titles and the end screen. Template guide in motion-graphics. |
| `color` | A deliberate beat: a pause before a reveal, a chapter turn. Rare. |
| `ai-image` | Only when the user asked for it. It is paid and waits for the user's approval. Never a real person's face. |

### Stock queries

`query` is what `find-footage` searches for, so write what a camera can film:

- One to three concrete English words: an object, an action or a place. "pouring cold water",
  "coffee beans grinder", "city traffic night".
- Never abstract: not "success", "innovation", "confusion", "feeling sad", "growth mindset". Ask what
  the viewer would literally see, and search for that.
- Include the video's main subject where it helps ("cold brew jar", not just "jar").
- Follow the script's order: early scenes show early moments. Don't repeat the same query; cover the
  beginning, middle and end with different pictures.
- Family-friendly and safe for monetisation.
- Write queries in English even when the video is in another language: the stock libraries search in
  English.

### Named things must be shown

Every person, company, product, place or event in the brief's "On screen" list appears in the scene
where it's named. Stock can't show a specific brand or person, so in order: the user's own media
(`file`), a real photo the user supplies, a captured screenshot of its site or product page
(`screenshot`, only one the studio already captured), a `lower-third` overlay with the name over related
footage, then a `title` or `callout` with the name. Never an AI image of a real person. If none fits, ask the
user before using a stand-in.

### Templates and overlays

- `stat` needs a `source`, and the number must be in the script's sources. `quote` is for real,
  sourced quotes only, with who said them.
- An `overlay` (`lower-third`, `callout`, `stat`) puts a second layer over footage: a name, a key
  number, one or two words that land. Use it to add information without cutting away.
- On-screen text stays short: about five words. If an on-screen line needs more than six, split it
  into two scenes or show it as a picture instead.
- Kinetic scenes already show their words: set `"captions": false` on them.

### Transitions, captions, music

- `cut` most of the time. A transition is a choice: `fade` into the end screen or at a real change of
  act, not on every scene. Never the same effect on every cut.
- Top-level `captions`: the brand kit's style unless the brief says otherwise; `none` only when the
  video carries its own text throughout.
- `music.mood`: a few plain words for `find-music` ("warm acoustic, unhurried", "light piano, curious");
  `asset` null; `volume` 0.05 to 0.4, around 0.15 under speech.

## Not a slideshow

The most common failure is a video that plays like slides: one picture, one sentence, fade, repeat.
Read `references/anti-slideshow.md` before the first scene. In short:

- One scene, one statement. The sentence first, the main picture next, details last.
- A visual thread that persists: a recurring subject, place or object across most of the video.
- Neighbouring scenes differ in kind, framing or template; never three alike in a row.
- Save the strongest effect for one or two moments.
- Metadata (addresses, version numbers, file names) is not content.

## Endings

- **YouTube long videos:** end on an `end-screen` scene with `seconds` between 5 and 20, so YouTube's
  end-screen elements have room; the video must be at least 25 seconds long. Set `"outro": false`:
  the brand outro plays after the last scene and would push the end screen out of the final seconds.
- **Shorts, TikTok, Reels:** no native end screens; a 2 to 3 second `end-screen` card with a spoken
  call to action, or a loop back into the first frame instead.

## Example

A short from the cold brew script in video-script:

```json
{
  "version": 1,
  "aspect": "9:16",
  "intro": false,
  "outro": false,
  "captions": "pop",
  "music": { "mood": "warm acoustic, unhurried", "asset": null, "volume": 0.15 },
  "scenes": [
    { "id": "hook", "say": "My first cold brew tasted like burnt toast.",
      "visual": { "kind": "footage", "query": "iced coffee glass", "asset": null },
      "overlay": { "template": "callout", "props": { "text": "Bitter?" } }, "transition": "cut" },
    { "id": "beans", "say": "The beans weren't the problem.",
      "visual": { "kind": "photo", "query": "coffee beans", "asset": null },
      "transition": "cut" },
    { "id": "kettle", "say": "I poured the water straight off the boil.",
      "visual": { "kind": "footage", "query": "kettle pouring water", "asset": null },
      "transition": "cut" },
    { "id": "tea", "say": "That's how I make tea.",
      "visual": { "kind": "footage", "query": "tea mug steam", "asset": null },
      "transition": "cut" },
    { "id": "cold-water", "say": "Cold brew wants cold water from the very start.",
      "visual": { "kind": "motion", "template": "compare", "props": { "left": "Boiling water", "right": "Cold water" } },
      "transition": "cut" },
    { "id": "filtered", "say": "Now I start it with cold filtered water.",
      "visual": { "kind": "footage", "query": "filtered water pitcher", "asset": null },
      "transition": "cut" },
    { "id": "fridge", "say": "Then the jar sits in the fridge for fourteen hours.",
      "visual": { "kind": "footage", "query": "jar in fridge", "asset": null },
      "overlay": { "template": "lower-third", "props": { "name": "14 hours", "role": "in the fridge" } }, "transition": "cut" },
    { "id": "payoff", "say": "My second batch was the first one I finished.",
      "visual": { "kind": "motion", "template": "kinetic", "props": { "emphasis": ["finished"] } },
      "captions": false, "transition": "cut" },
    { "id": "end", "seconds": 3,
      "visual": { "kind": "motion", "template": "end-screen", "props": { "title": "Next: the ratio", "cta": "Follow for part 2" } },
      "transition": "fade" }
  ]
}
```

## Before you finish

- `scenes.json` parses and uses only the fields in `references/scenes-format.md`.
- Every sentence of the script is in exactly one `say`, word for word, in order.
- Scene ids are unique, short and readable.
- Every query is one to three concrete, filmable words, and they don't repeat.
- Every `screenshot` scene uses a picture the studio captured, with its page's `url`.
- Every named thing in "On screen" is shown where it's said.
- Every `stat` has a `source`; every `quote` is real and attributed.
- Pacing fits the format; no three similar scenes in a row; cuts by default.
- The ending suits the platform.

## Sources

- `references/scenes-format.md` is the suite's own format (`drafts/SCENES-FORMAT.md`), copied unchanged.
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
