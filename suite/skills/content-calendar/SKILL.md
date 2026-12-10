---
name: content-calendar
description: Use when planning series, cadence, the weekly plan, batch production or per-platform releases, so scored ideas become dated videos and releases the user can actually keep up with.
---

# Content calendar

Turn scored ideas into a schedule: series with a cadence, videos with publish dates, one release per
platform, and a weekly plan in `plans/<week>.md`. The calendar is a promise to the audience, so plan
what the user can keep making for months, not what looks impressive this week.

What this skill writes:

- `series` rows: `title`, `description`, `format`, `cadence` (`daily`, `weekly`, `biweekly`,
  `monthly`), `platforms`, `episodes`, `status`.
- Ideas moved into production as `videos` with a `publishDate`.
- `releases` rows: one per video per platform (`youtube`, `shorts`, `tiktok`, `reels`, `linkedin`,
  `x`), with `date` and `status: planned`. Only the user moves a release to uploaded or published.
- `plans/<week>.md`: the week's plan (format below).

## Read first

- "About you" and `brand/profile.md` (if there is one): audience, language, what the channel makes. The platforms:
  the setup's "Where do you post?", else the profile's Platforms.
- The `ideas` list with scores, the active `series`, the `videos` already in production, and the
  `releases` already dated.
- How many videos the user can make and review in a week. Ask if you don't know; it is the number
  everything else depends on.

## Series

A series is a repeatable format with a name, a promise and a fixed shape, so each episode costs less
to make than the one before and viewers know what they'll get.

Write the series `description` as a short series bible, and get the user's approval before planning
episodes, because every episode inherits it:

- **Promise:** what each episode gives the viewer, in one sentence.
- **Structure:** format and length, how an episode opens and closes, the title pattern, captions,
  chapters for long episodes.
- **Look and sound:** what comes from the brand kit (`brand/brand.json`), which motion templates
  recur, the music mood.
- **Words:** the tone of narration, titles and descriptions, from `brand/voice-guide.md`.
- **Reused parts:** recurring segments, a recurring end screen, the same intro. Make each once.

Plan episodes as ideas in the series (`plan-series`). Make the first episode, and let the user watch
it, before batch-producing the rest. Approvals stay with people: the series bible, the first episode
and every publish are the user's decisions; record an approval only when the user has said it.

## Cadence

- Pick a cadence the user can keep for months. A steady weekly video beats a daily burst that stops.
- Scale up only when each video is already good enough to be shown widely. More posts of a format
  that isn't working don't help it.
- Long and short can run on different rhythms: for example, one long video a week whose best moments
  become the week's shorts through `repurpose`.

## Planning process

1. **Start with fixed dates:** launches, events, seasonal moments, series episodes already promised.
2. **Work backward:** each video passes brief, script, voice, visuals, render, package, publish. Leave
   time for the user to review the script and the draft render before the publish date.
3. **Balance the mix:** keep searchable, shareable and experimental ideas near 60/30/10 (see
   video-ideas), and cover viewers who are discovering the channel, viewers who trust it, and
   viewers ready for the offer.
4. **Batch by theme:** group related videos into the same week so research, footage and scripts are
   shared.
5. **Balance platforms:** don't put everything on one platform; give each release its own day.
6. **Leave about 20% of slots open** for reactive videos: news in the niche, a viewer question, a
   reply to a comment.

## Make once, release everywhere

One strong video, adapted to each platform, beats a weak new video per platform.

| Made | Released as |
|---|---|
| Long video (16:9) | YouTube; chapters; a captions file |
| Its self-contained moments | Shorts, TikTok, Reels as 9:16 cuts (`repurpose`) |
| Its best tip or opinion | A LinkedIn clip with a short text post |
| A native short (9:16) | Shorts, TikTok and Reels, each with its own title or caption |

- Each release gets its own platform text (title, caption, hashtags); the `publishing` skill writes
  them. Every caption works without the other posts: don't assume the viewer saw the long video.
- Spread one video's releases over the week instead of posting everything at once.
- A short cut from a long video goes out after the long video, so its description can link to it.
- Evergreen videos can be released again months later on a platform where they haven't run.

Two patterns to avoid: posting everywhere with no flagship video and no repurposing plan, so nothing
compounds; and building only on platforms the user doesn't control, with nothing that brings viewers
to something they own (a site, a newsletter, a community).

## Batching

Production goes faster in batches than one video at a time:

1. **Ideas:** run `find-ideas` once for the batch; pick by score.
2. **Hooks and scripts:** write them in one sitting so the series voice stays consistent; the user
   reviews them together.
3. **Voice:** voice all approved scripts together.
4. **Visuals and render:** storyboard and draft-render the batch.
5. **Package:** titles, thumbnails and posting kits for the batch.
6. **Schedule:** date the releases, then leave room for replies and reactive videos.

## The weekly plan

`plan-calendar` writes `plans/<week>.md`, named by ISO week (for example `plans/2026-W49.md`) unless
existing plans use another name.

```markdown
# Week 2026-W49

Goal: two brewing-basics episodes and three shorts from last week's long video.
Capacity: 2 long, 4 short (from the user).

| Day | Video | Format | Platforms | Due this day | Status |
|---|---|---|---|---|---|
| Mon | grind-size-explained | long | youtube | publish | ready |
| Tue | grind-size-short-1 | short | shorts, tiktok | publish | rendering |
| Wed | cold-brew-ratio | long | youtube | script review | scripting |
| Thu | grind-size-short-2 | short | reels, linkedin | publish | planned |
| Fri | (open) | | | reactive slot | |

Batches: Wed scripts for cold-brew-ratio and two shorts; Thu voice and storyboards.
Depends on: grind-size shorts go out after grind-size-explained is published.
Needs the user: approve the cold-brew-ratio script by Wed; watch the Mon render before it goes out.
```

## Before you finish

- Every dated video has a release row per platform, with `status: planned`.
- The plan fits the capacity the user gave, with about a fifth of slots open.
- Series have an approved description before episodes are planned.
- Repurposed releases are dated after the video they come from.
- Nothing is marked uploaded or published; publishing is the user's decision.

## Sources

- Adapted from anthropics/knowledge-work-plugins, `marketing/skills/campaign-plan/SKILL.md` (calendar
  planning process: milestones, working backward, funnel coverage, batching by theme, balancing
  channels, leaving 20% of slots open; the week-by-week table with dependencies), Apache-2.0. Changed:
  adapted from campaign planning to a video channel's weekly plan; budget, paid channels and
  metrics sections not used. The LICENSE carries no named copyright holder.
- Adapted from digitalsamba/claude-code-video-toolkit, `docs/series.md` (the series bible, building a
  reusable library, approvals stay with people, pilot the first episode), MIT, Copyright (c) 2024
  Digital Samba.
- Adapted from coreyhaines31/marketingskills, `skills/social/SKILL.md` (weekly planning, batching,
  repurposing workflow, standalone captions, spreading distribution, resharing evergreen content),
  `skills/social/references/short-form-video.md` (batch creation, earning volume before scaling) and
  `skills/content-strategy/SKILL.md` (create once, distribute twice; failure modes), MIT, Copyright
  (c) 2025 Corey Haines.
