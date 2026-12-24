# `scenes.json`: the storyboard format

The director writes `videos/<slug>/scenes.json`. The `render` action reads it, after a voiceover has written
`voice/segments.json` (one entry per spoken sentence, with exact times).

```json
{
  "version": 1,
  "aspect": "9:16",
  "music": { "mood": "light, curious", "asset": null, "volume": 0.12 },
  "scenes": [
    {
      "id": "hook",
      "say": "The exact sentences of script.md this scene covers.",
      "headline": "Six words, one *starred*",
      "visual": { "kind": "screenshot", "asset": "videos/<slug>/media/page-example-com-01.png", "focus": "Total due", "mark": "ring" }
    },
    { "id": "end", "seconds": 3, "visual": { "kind": "motion", "template": "end-screen", "props": { "title": "…", "cta": "…" } } }
  ]
}
```

## The video

- **`aspect`**: `9:16` (Shorts, Reels, TikTok), `16:9` (YouTube), `1:1`.
- **`music`**: `mood` (words for `find-music`), `asset` (filled by `find-music` or chosen by the user), `volume` (0.05 to
  0.3; it's ducked under the voice anyway).
- **`captions`**: leave it out. The Brand kit decides the style and which platforms get them burned in. Only when the user
  asks for this video: `pop`, `clean`, `karaoke`, `boxed`.
- **`intro`**: leave it out; a video opens on its hook. `true` plays the Brand kit's intro first.
- **`outro`**: `false` when the video has its own `end-screen` scene.

## A scene

- **`say`**: the exact sentences this scene covers, word for word, in order. Its length is the time they take.
- **`seconds`**: how long a scene with no `say` lasts.
- **`headline`**: a few words over the picture. `*Starred*` words get the highlighter as they're said. The same headline on
  neighbouring scenes of one picture stays put.
- **`field`**: a full colour page: `accent`, `yellow`, `vermilion`, `emerald`, `cobalt`, `raspberry`, `neutral`. Once a video.
- **`overlay`**: `{ "template": "lower-third", "props": { "name", "role" } }`, a small label under the picture.

## `visual`

| `kind` | Fields | What it draws |
|---|---|---|
| `screenshot` | `asset`, `focus` or `focusBox`, `mark`, `click`, `url` | A captured page or a product's own screenshot on paper. The camera pushes to the focus and marks it as it's said. Neighbouring scenes with the same `asset` are one shot: the camera travels |
| `file` | `asset`, `from` (seconds), `fill` | The user's own footage or photo |
| `footage`, `photo` | `query` (1 to 3 filmable words), `asset` (filled by `find-footage`), `fill` | Stock. Needs a Pexels or Pixabay key; without one the scene shows words |
| `motion` | `template`, `props` | Type and figures, below |
| `ai-image` | `prompt`, `asset` | An image from `generate-image` (paid, the user approves). Never a real person |
| `color` | `color` | A plain page in a colour, with the headline or the words on it |

- **`focus`**: a text on the page, exactly as in the `.json` beside the picture.
- **`focusBox`**: `[x, y, width, height]` as fractions of the picture (0 to 1), for a spot with no text.
- **`mark`**: `ring`, `marker`, `underline` or `none`. Left out: `ring` with `click`, else `marker`.
- **`click`**: `true` brings a cursor in and presses the focus, with its sound.
- **`fill`**: `true` fills the whole frame with the footage instead of putting it on a card under the headline.
- **`url`** on a `screenshot` without an `asset`: the page still to capture; capturing it fills the scene.

## `motion` templates

| Template | Use for | Props |
|---|---|---|
| `terminal` | a real command and what it answers | `command`, `output?` (lines) |
| `compare` | two real states; with a picture for each, a slider wipes one into the other | `leftAsset`, `rightAsset`, or `left`, `right` as text; `leftLabel?`, `rightLabel?` |
| `stat` | one number that matters, counting up, with its source | `value`, `label`, `source` (required) |
| `list` | three to five steps, each landing as it's said | `title?`, `items` |
| `card` | something to save: a title and numbered lines, all at once | `title`, `lines`, `note?` |
| `callout` | one or two words that land | `text` |
| `kinetic` | a line worth reading: its words turn to ink as they're said | `emphasis?`, `text?` |
| `title` | a name and a line about it | `title`, `subtitle?` |
| `quote` | a real quote, marked up as it's read | `quote`, `by` |
| `end-screen` | the last seconds, over the picture the video was about | `title`, `cta`, `line?`; `asset` on the visual for the picture |

The Brand kit gives colours, type and the mark; props never carry colours.

Without Remotion the built-in engine draws the same file more simply: pictures don't travel, a headline shows as a label,
`terminal` and `card` show as type.
