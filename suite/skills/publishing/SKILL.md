---
name: publishing
description: Use when preparing a finished video for YouTube, Shorts, TikTok, Reels or LinkedIn, by writing videos/<slug>/publish.md with each platform's title, description, hashtags, chapters, captions, credits and posting checklist, while the upload itself stays the user's decision.
---

# Publishing

Prepare everything a person needs to post the video well, on every platform it's going to, in one
file: `videos/<slug>/publish.md`. You prepare; the user publishes. An upload happens only through a
gated action that waits for the user's click, and TikTok and Instagram are always posted by the user
from the export.

## Who does what

- **You (the packager):** write `publish.md` (and, with titles-thumbnails, `thumbnails.json`).
- **`export`:** writes `exports/<slug>/<platform>/` with the video, thumbnail, captions, title,
  description, tags and the checklist. Free, no gate.
- **YouTube upload:** only through the YouTube MCP server's upload tool, which waits at a `publish`
  gate until the user approves it. Never try to get around the gate, never pick "public" for the user,
  never mark a release `uploaded` or `published` yourself.
- **TikTok, Instagram, LinkedIn:** the user posts from the export, following the checklist.

## Read first

- The video's release rows (which platforms, which dates), `script.md` (`#` headings become
  chapters), `brief.md`, `scenes.json`, the chosen title and thumbnail.
- The `assets` rows for every asset `scenes.json` uses: credit, credit link and licence.
- `voice/segments.json` for real timings, so chapter times come from the voice, not from estimates.

## Platform limits

Limits change. Every number in `references/platform-specs.md` is what a source stated; check it in the
platform at posting time, and where no source gave a limit the table says "check in the platform".
Never present a limit you haven't seen as fact.

## publish.md

One section per platform the video is released to, then the credits and the checklist:

```markdown
# Posting kit: Why my first cold brew tasted bitter

## YouTube Shorts

Title: Cold brew tastes bitter? Start with cold water
Title options: Why my first cold brew tasted bitter | The cold brew mistake I made with my kettle
Description:
My first cold brew was bitter because I started it with boiling water. Here's the fix.
Full guide: [link to the long video, once it's published]
#coldbrew #coffeeathome #homebarista
Thumbnail: the first frame (vertical cover)
Captions: captions.srt for upload; burned in where Export says so
Visibility: private until you've watched it (your choice)

## TikTok

Caption: Cold brew tastes bitter? Start with cold water. #coldbrew #coffeeathome #homebarista
Cover: the first frame

## Credits

Footage: "Kettle pouring water" by [creator] on [Pexels], [licence]
Music: "[title]" by [artist], [licence and link] (CC BY requires this line)

## Before you post

- [ ] ...
```

Rules for each part:

- **Title:** from titles-thumbnails, within the platform's limit.
- **Description (YouTube):** one or two lines on what the video is and who it's for, first; then the
  links (where the video should send people) in the first lines; then chapters; then credits; then two
  or three hashtags on the last line (YouTube shows the first three above the title).
- **Caption (TikTok, Reels, LinkedIn):** the first line works as the title and is complete before the
  platform's "more"; it stands on its own without the other posts.
- **Hashtags:** three to five that name the topic; never more than the platform allows.
- **Tags (YouTube):** five to twelve topical tags, at least one of them in the title.
- **Links:** only links the user gave you or videos that are already published. Leave a clear
  placeholder for a link that doesn't exist yet.
- **Credits:** every stock clip, photo and music track with its credit and licence from the `assets`
  rows. CC BY material must be credited; leaving it out breaks its licence. Each screenshot of a web
  page is credited as "Screenshot: <site>".
- **Visibility:** suggest private or unlisted until the user has watched the render; the user decides.

## Chapters (YouTube long videos)

- The first chapter starts at `00:00`.
- Three or more chapters, each at least 10 seconds long.
- One line each, `MM:SS Title` (`H:MM:SS` past an hour), titles from the script's `#` headings.
- Times come from `voice/segments.json` plus the brand intro if `intro` is true.
- Put them in the description.

```
00:00 Why it tasted bitter
00:42 Water temperature
02:15 Grind size
04:30 The ratio
```

## Captions, end screen, loudness

- **Captions file:** the export includes an SRT made from the voice's timings. Upload it to YouTube
  (long and Shorts). By default Reels, Shorts and the feeds get captions burned in, and TikTok's copy stays clean for its
  own auto captions; the Brand kit changes that.
- **End screen (YouTube long):** the video has an `end-screen` scene of 5 to 20 seconds. After upload,
  the user adds the elements in YouTube Studio (a next video and a subscribe button) over the right two
  thirds. Shorts have no end screens.
- **Loudness:** the target is -14 LUFS integrated, with true peaks no higher than -1 dBTP; the studio's
  render normalises to -14 LUFS. YouTube turns loud videos down but never turns quiet ones up, so a
  quiet master just sounds weak. If the render report shows a different loudness, render again before
  posting.

## Disclosure

YouTube asks creators to disclose realistic synthetic content, for example realistic people who were
generated or animated by AI, or a cloned voice saying new things. If the video uses `ai-image` scenes
with realistic people, or a voice cloned from a real person, say so in the checklist and point the
user to the disclosure setting. Check the platform's current rules at posting time.

## Shorts cut from a long video

- Post the long video first.
- Put the long video's link in the Short's description; it works at once.
- Tell the user to set the long video as the Short's "Related video" in YouTube Studio by hand.

## The posting checklist

End `publish.md` with a checklist per platform, for example:

- [ ] Watched the final render start to finish: sound, captions, no black frames or frozen picture.
- [ ] Title, description and hashtags read through; links work.
- [ ] Thumbnail chosen (YouTube: 1280 × 720, under 2 MB; custom thumbnails need a verified channel).
- [ ] Chapters start at 00:00, three or more, at least 10 seconds each.
- [ ] Captions file uploaded (YouTube).
- [ ] End-screen elements added in YouTube Studio (long videos).
- [ ] Credits for every stock asset and music track are in the description.
- [ ] Synthetic-content disclosure set, if it applies.
- [ ] Visibility and time chosen.
- [ ] Short linked to its long video, if it's a cut.

## Before you finish

- One section per release platform, each within the limits in `references/platform-specs.md`.
- No limit stated that isn't in a source; "check in the platform" where none was given.
- Chapters valid; credits complete; no invented links.
- Nothing uploaded, nothing set public, no release marked published.

## Sources

- Adapted from digitalsamba/claude-code-video-toolkit, `.claude/commands/publish.md` (metadata fields,
  description order, tags, categories, private by default, the dry-run and review before upload,
  synthetic-media disclosure, Shorts and related videos, title and tag limits, thumbnail size),
  `docs/qc.md` (-14 LUFS and -1 dBTP; quiet renders aren't turned up), `docs/youtube-upload.md`
  (chapter rules, what becomes a Short) and `docs/repurposing.md` (Shorts, Reels and TikTok lengths),
  MIT, Copyright (c) 2024 Digital Samba. Changed: upload steps replaced by the studio's export and gated
  upload; chapters written `00:00` first (the source writes `0:00`).
- Adapted from coreyhaines31/marketingskills, `skills/social/references/platform-limits.md` (hashtag,
  title, description and caption limits) and `skills/social/SKILL.md` (standalone captions), MIT,
  Copyright (c) 2025 Corey Haines.
- Adapted from iart-ai/youtube-video-skills, `skills/youtube-intro-outro/references/intro-outro.md`
  (the end-screen window and minimum length; Shorts have no end screens), MIT, Copyright (c) 2026 iart.ai.
