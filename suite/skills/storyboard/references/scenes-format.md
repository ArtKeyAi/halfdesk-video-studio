# `scenes.json`: the storyboard format

The director writes `videos/<slug>/scenes.json`. The `render` action reads it, after `voiceover` has written
`voice/segments.json` (one entry per spoken sentence, with exact times) and `find-footage` has filled each scene's
`asset`.

```json
{
  "version": 1,
  "aspect": "9:16",
  "intro": true,
  "outro": true,
  "captions": "pop",
  "music": { "mood": "warm acoustic, unhurried", "asset": null, "volume": 0.15 },
  "scenes": [
    {
      "id": "hook",
      "say": "Most people brew cold brew too hot. That's why it tastes bitter.",
      "visual": { "kind": "motion", "template": "kinetic", "props": { "emphasis": ["hot", "bitter"] } },
      "captions": false,
      "transition": "cut"
    },
    {
      "id": "pour",
      "say": "Use cold, filtered water, and give it 14 hours in the fridge.",
      "visual": { "kind": "footage", "query": "pouring water coffee", "asset": null },
      "overlay": { "template": "lower-third", "props": { "name": "14 hours", "role": "in the fridge, not on the counter" } },
      "transition": "fade"
    },
    {
      "id": "end",
      "seconds": 3,
      "visual": { "kind": "motion", "template": "end-screen", "props": { "title": "Next: the ratio that never fails", "cta": "Follow for part 2" } },
      "transition": "fade"
    }
  ]
}
```

- **`say`**: the exact sentences of `script.md` this scene covers, copied word for word, in order. Every spoken
  sentence belongs to exactly one scene. A scene's length is the time those sentences take in the voiceover.
- **`seconds`**: a scene with no `say` (an end screen, a silent beat) lasts this long.
- **`aspect`**: `9:16` (Shorts, Reels, TikTok), `16:9` (YouTube), `1:1`.
- **`intro` / `outro`**: the brand kit's intro and outro clips play before and after.
- **`captions`**: `pop`, `clean`, `karaoke`, `boxed` or `none`. A scene with `"captions": false` has none (a kinetic
  scene already shows the words).
- **`music`**: `mood` (words for `find-music`), `asset` (filled by `find-music` or chosen by the user), `volume`
  (0.05 to 0.4; it's ducked under the voice anyway).
- **`visual.kind`**:
  - `footage`: a stock video. `query` is 1 to 3 concrete, filmable words ("pouring cold water", never "success" or
    "innovation"); `find-footage` fills `asset` and `credit`.
  - `photo`: a stock photo with a slow push-in. Same `query`.
  - `motion`: a motion template, with `template` and `props` (below).
  - `color`: a plain brand-coloured frame: `{ "kind": "color", "color": "accent" | "ink" | "paper" | "#rrggbb" }`.
  - `file`: the user's own media: `{ "kind": "file", "asset": "media/uploads/clip.mp4", "from": 12.5 }`.
  - `ai-image`: an image made by `generate-image` (paid, gated): `{ "kind": "ai-image", "prompt": "…" }`.
  - `screenshot`: a web page the studio captured (Capture screenshots, or Make video's pages to show):
    `{ "kind": "screenshot", "url": "https://example.com/pricing", "asset": "videos/<slug>/media/shot-example-com-01.png" }`.
    It shows the whole picture over a blurred copy of itself, with a slow push-in. Without an `asset` it shows the
    scene's words; the `add-screenshot` action fills `asset`, `credit` and `creditUrl` for the scenes of its page.
- **`overlay`**: a transparent motion template over the scene (`lower-third`, `callout`, `stat`).
- **`transition`** into this scene: `cut` (default), `fade`, `dissolve`, `slideleft`, `slideup`, `wipeleft`,
  `smoothleft`, `circleopen`, `zoomin`. Use cuts most of the time; a transition is a choice, not decoration.

## Motion templates and their props

| Template | Use for | Props |
|---|---|---|
| `title` | an opening title or a chapter card | `title`, `subtitle?` |
| `kinetic` | the hook, a punchline, a key sentence: the words appear as they're said | `emphasis?` (words to mark); the words and their times come from the voice |
| `lower-third` (overlay) | a name, a place, a key number while footage plays | `name`, `role?` |
| `quote` | a quote, with who said it (only real, sourced quotes) | `quote`, `by` |
| `list` | three to five steps or points, each appearing in turn | `title?`, `items` |
| `stat` | one number that matters, counting up, with its source | `value` (such as `68%` or `$1.2M`), `label`, `source` (required) |
| `callout` (overlay or full) | one or two words that land hard | `text` |
| `compare` | before and after, this vs that | `left`, `right`, `leftLabel?`, `rightLabel?` |
| `end-screen` | the last seconds: what to watch next, a call to action | `title`, `cta?` |

The brand kit (`brand/brand.json`) gives every template its colours, font and logo; templates never take colours.
