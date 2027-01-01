---
name: titles-thumbnails
description: Use when writing a video's title options and thumbnail variants (videos/<slug>/thumbnails.json), so the title is findable and within each platform's length, and the thumbnail text adds to the title in a few words that read at phone size.
---

# Titles and thumbnails

The title and the thumbnail are read together, in under a second, in a feed full of others. They are
a pair: the title says what the video is, the thumbnail adds the reason to click. The packager writes
the title options into `videos/<slug>/publish.md` (format in the publishing skill) and the thumbnail
variants into `videos/<slug>/thumbnails.json`. Nothing else.

## Read first

- `script.md` (the hook and the payoff), `brief.md` (viewer, takeaway, sources), `hooks.json`.
- `brand/voice-guide.md` for words and casing; "About you" (or `brand/profile.md`) for the audience.
- The release rows for this video: which platforms it goes to.

## Titles

1. **Write ten options first**, then keep the best two or three. The first option you think of is
   rarely the best.
2. **Name the subject in the words people type.** "Cold brew tastes bitter? Start with cold water"
   beats "The cold truth". A clever name alone is not something anyone searches for.
3. **Promise only what the video delivers.** The hooks skill's honesty rules apply: the number in a
   title is the number in the video; a "why" title gets an answer.
4. **Front-load.** The words that matter go first, before the platform cuts the title off.
5. **Read, not spoken.** Unlike the script, titles use digits ("3 mistakes", "14 hours").
6. **Voice:** the channel's casing and words from the voice guide; sentence case if it says nothing.
   No emoji unless the voice guide uses them. Run each option through brand-voice and humanizer (no
   dashes, no stock phrases).

### Length

Platform limits change; check them in the platform at posting time. What the sources state:

| Where | Limit | Shown before cut-off |
|---|---|---|
| YouTube title (long and Shorts) | 100 characters | about 70 characters |
| Shorts title, as a working target | under about 80 characters, about ten words | |
| TikTok caption (its first line acts as the title) | 4,000 characters | about 150 characters |
| Instagram Reels caption | 2,200 characters | about 125 characters |
| LinkedIn post (the text above the video) | 3,000 characters | about 210 characters |

For TikTok, Reels and LinkedIn, write the first line as the title: complete on its own inside the
visible part.

## Thumbnail text

- **One to four words.** A main phrase of one to three words, and at most a word or two more as a
  second line. Fewer words means bigger letters.
- **Adds to the title, never repeats it.** Title: "Why my first cold brew tasted bitter". Thumbnail:
  "Start cold". The title names the topic; the thumbnail gives the result, the number, the twist or the
  feeling.
- **Concrete beats clever:** the outcome, the thing, a real number ("14 hours", "3 mistakes"). Numbers
  only from the sources.
- Write it in normal case; the template styles it.
- No dashes, no stock phrases, no claims the video doesn't make.

## Layout

- **Text on one side, one subject on the other.** Text on the left is the convention viewers scan for;
  `right` when the subject's best side is on the left.
- **One clear subject.** A face, a hand with the thing, the finished result. Busy pictures don't read
  small.
- **Keep the bottom-right corner empty.** YouTube puts the video's length there.
- **High contrast** between the text and what's behind it. The brand ground gives the most.

## thumbnails.json

Three variants, the pick first, each different in text, layout or image, so the scores compare real
alternatives:

```json
[
  { "text": "Start cold", "layout": "left", "image": "frame" },
  { "text": "14 hours, not boiling", "layout": "left", "image": "stock" },
  { "text": "Start cold", "layout": "center", "image": "brand" }
]
```

- `text`: the thumbnail words, one to four. `*Starred*` marks the word that gets the highlighter.
- In the editorial look the words sit on the white page and the picture on a card beside or under them, so `left` and
  `right` choose the side in 16:9 and a 9:16 cover stacks them.
- `layout`: `left` (text on the left, picture on the right), `right` (the reverse), `center` (text
  over the middle; only for one or two words over a calm picture or the brand ground).
- `image`: `frame` (the video's first real picture, cropped to what its scene points at; a frame of the footage when
  there's none), `stock` (a
  stock photo, needs a stock key), `brand` (the brand kit's colours behind the text, no picture).

## The mobile readability check

The `thumbnail` action renders each variant (1280 × 720 for YouTube, a 9:16 cover for vertical videos)
and scores how it reads on a phone: the height of the text at phone size, the contrast between the text
and the pixels behind it, the word count, and whether anything sits in the bottom-right corner where the
timestamp goes. To write variants that score well:

- Cut words before anything else. One word fewer makes every letter bigger.
- Use `left` or `right` layouts when the picture is busy; they keep text away from the corner.
- If contrast is weak, try `brand` or a calmer picture rather than a longer phrase.
- Never chase the score with tricks. A variant that scores well but says nothing true about the video
  is the wrong pick.

The user chooses the final thumbnail. For a vertical video, the first frame of the video often serves
as the cover, so the hook scene's first frame matters as much as the thumbnail.

## Before you finish

- Two or three title options, the pick first, within the platform limits, subject named in searched
  words, nothing the video doesn't deliver.
- Three thumbnail variants of one to four words that don't repeat the title.
- No numbers or claims without a source; no emoji unless the voice guide uses them.
- `thumbnails.json` parses and uses only `text`, `layout` and `image`.

## Sources

- Adapted from digitalsamba/claude-code-video-toolkit, `.claude/commands/thumbnail.md` (thumbnail text
  is not the title; one to three words; concrete over clever; text on the left; one subject; the
  bottom-right corner; high contrast; check the result) and `.claude/commands/publish.md` (name the
  subject in the words people type; 100-character title), MIT, Copyright (c) 2024 Digital Samba.
  Changed: one to four words; image-generation steps removed; written for the studio's thumbnail
  templates and score.
- Reference: RayVentura/ShortGPT, `shortGPT/prompt_templates/yt_title_description.yaml` (a Shorts title
  under 80 characters, about ten words), MIT, Copyright (c) 2024 Ray Ventura.
- Adapted from coreyhaines31/marketingskills, `skills/social/references/platform-limits.md` (title and
  caption limits, visible length) and `skills/content-strategy/SKILL.md` (write ten title options),
  MIT, Copyright (c) 2025 Corey Haines.
- Adapted from digitalsamba/claude-code-video-toolkit, `docs/qc.md` (the first frame of a vertical
  video is its cover), MIT, Copyright (c) 2024 Digital Samba.
