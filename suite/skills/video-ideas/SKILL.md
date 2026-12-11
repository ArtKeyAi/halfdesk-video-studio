---
name: video-ideas
description: Use when finding, sharpening or ranking video ideas for a channel, so each idea has a pillar, an angle, a format, a hook and a score from the rubric before it goes into the ideas list.
---

# Video ideas

Find ideas this channel can make well, give each one an angle and a first hook, and rank them so the
best get made first. Every idea becomes a row in the `ideas` collection: `title`, `angle`, `hook`,
`format` (`short` or `long`), `series`, `pillar`, `source`, `score`, `status` (`new`).

## Read first

- "About you" and `brand/profile.md` (if there is one): what the channel makes, for whom, on which platforms, in
  which language.
- `brand/voice-guide.md`: tone, and the words the channel uses and avoids.
- `brand/experience.md`: the user's real stories, results, clients and opinions. It is the only place a
  first-person idea ("what I learned when...") can come from.
- The existing `ideas` and `series` rows, so you don't propose a duplicate or a topic already made.

Ask only what those files don't answer, in one message: the goal (audience, leads, sales, a launch),
the formats the user can make, and how many videos a week they can handle.

## Pillars

Pillars are the three to five topics the channel owns. Every idea belongs to one. If the profile has
none, propose three to five and ask the user to confirm them before generating ideas. Find them from
four directions:

1. **Offer-led:** what problems does the business or creator solve?
2. **Audience-led:** what does the viewer need to learn or decide?
3. **Search-led:** what do people type into YouTube or a search box about this subject?
4. **Competitor-led:** what do similar channels cover, and what do they leave out?

A good pillar matches the offer, matches what the audience cares about, has search or social interest,
and is broad enough for many videos. For each pillar ask: what perspective does this channel have
that others don't, what does the audience keep asking, what can be made every week, and what serves
the goal.

## From topic to idea

A topic ("cold brew") is not an idea. An idea is a topic, an angle and a format: "Why my first cold
brew tasted bitter, and the one change that fixed it", a 40-second short.

Angles that work on video:

| Angle | Shape | Note |
|---|---|---|
| How-to | [viewer] + [job]: "Cold brew for people with no grinder" | Searchable; show the result first |
| Answer | The exact question people ask, answered | Use their wording |
| Correction | A common mistake and what to do instead | Must be a mistake people really make |
| Comparison | A vs B, and which to pick | Both options must be real choices; the video picks one |
| Process | How something is made or done, step by step | Good for footage and the list template |
| Story | Before, what happened, after | Only from `brand/experience.md` or the user's notes |
| Opinion | A view someone could disagree with | It has to cost something; "quality matters" doesn't |
| Case study | Challenge, solution, result, lesson | Real clients only, with the user's permission |
| Behind the scenes | The work, unpolished | Personal brands and small businesses |

Ideas by kind of business, as starting points:

- **Software:** a feature shown by its outcome first, before and after, "watch me do X in under a minute".
- **Shop:** unboxing, comparisons, how it's made, real customer reviews (only ones the user supplies).
- **Services:** the process revealed, a client's before and after (with permission), myth-busting.
- **Personal brand:** lessons learned, opinions, a day in the work.

### Short or long

- **Short (9:16):** one idea, one payoff. If you can't say the single takeaway in one sentence, it is
  not a short yet. Split a two-idea short into two videos.
- **Long (16:9):** a question that needs several steps, examples or a comparison to answer well.

### The information-gain gate

Before keeping a searchable idea, write one sentence on what this video adds that the videos already
ranking for it don't: a real example, a clearer answer, the user's own numbers, a working template, a
stronger opinion. If you can't write that sentence, drop the idea. It would be another copy of the
same video.

## Searchable, shareable, experimental

- **Searchable** videos answer something people already look for. The title matches what they type.
- **Shareable** videos create demand: a new insight, a take that goes against the usual advice, a
  story that makes people feel something, something viewers pass on to look smart or help a friend.
- **Experimental** videos test a new format, series or platform.

Across a batch or a month, aim for roughly 60% searchable, 30% shareable and 10% experimental. It is a
starting ratio, not a rule: a new channel may lean further toward searchable, an established brand
chasing a category may push shareable higher. Say which way you leaned and why.

## Score

Score each idea from 1 to 10 on four factors, then weight them:

| Factor | Weight | Ask |
|---|---|---|
| Audience impact | 40% | How often does this come up in the user's notes, comments or customer questions? How strongly is it felt? |
| Channel fit | 30% | Does it match a pillar and the offer? Can the channel say something specific (experience, examples, its own data)? Does it lead naturally to the next video or to what the business sells? |
| Discovery | 20% | Do people search for it or talk about it? Is interest growing or fading? |
| Effort | 10% | Can the studio make it with what exists: the user's knowledge, their footage, stock, motion templates? 10 means easy. |

`score` = (0.4 × impact + 0.3 × fit + 0.2 × discovery + 0.1 × effort) × 10, as a whole number from 10 to
100: the ideas list's scale, so 7.6 out of 10 is saved as 76 (never as 7.6). Rank by score and make the top ones first. Show the four factor scores next to the total so the user can disagree with
one of them.

Judge discovery only from evidence: search data or comments the user gave you, or what a tool you can
use actually returned. Without evidence, score it from the subject and write "discovery unverified" in
your reply. Never state a search volume, trend or view count you were not given.

## Idea sources

- The user's notes, customer questions, comments on their videos, sales and support questions.
- `brand/experience.md`: every story, result and opinion there is a candidate.
- A post, page or document the user points to (`short-from-post`): ideas come from its strongest point,
  and facts only from it.
- A finished long video: its self-contained moments become shorts (below).
- Other channels in the niche: note angles they miss. Take the subject, never their script or footage.
- A quick look on the web (the `web-research` skill): what people ask and what similar videos cover. An
  idea sparked by a page gets that page's address as its `source`.
- The channel's own numbers in YouTube Studio, only when the run asks to read them (in the person's
  browser, reading only): what their viewers search for, and which of their videos kept viewers longest.
  The `source` is the Studio report and its date range.

### One video, many ideas

A flagship video is a source of shorter ones. Mark its self-contained moments:

| Moment | Look for | Best as |
|---|---|---|
| Quotable line | A bold claim or a memorable sentence | Short, LinkedIn clip |
| Story arc | Setup, conflict, resolution in under 90 seconds | Short, Reel, TikTok |
| Tactical tip | One how-to explained clearly | Short, LinkedIn |
| Opinion | A take that sparks debate | Short, LinkedIn |
| Number | A real figure from the user's data or a cited source | Short with the `stat` template |
| Behind the scenes | An unpolished moment | Reel, TikTok |

Each becomes an idea with `source` set to the long video's slug. The `repurpose` workflow cuts them.

## Output

Add each idea to `ideas` with status `new`:

```yaml
title: Why my first cold brew tasted bitter
angle: correction, from the user's own first attempt
hook: My first cold brew tasted like burnt toast. Here's what I got wrong.
format: short
series: brewing-basics
pillar: Brewing at home
source: brand/experience.md
score: 76
status: new
```

Then reply with the ranked table (title, pillar, format, searchable / shareable / experimental, the
four factor scores, the total) and the one-line information gain for each searchable idea. The hook
is a first draft; the `hooks` skill writes the real options.

## Before you finish

- Every idea has a pillar, an angle, a format, a hook and a score.
- No idea duplicates an existing row or a video already made.
- The batch is near 60/30/10, or you said why not.
- No first-person story, client, result or number that isn't in the user's files or notes.
- Discovery marked unverified where you had no evidence.

## Sources

- Adapted from coreyhaines31/marketingskills, `skills/content-strategy/SKILL.md` (pillars and how to
  find them, searchable vs shareable, the information-gain gate, the prioritisation scoring and its
  weights, the 60/30/10 calendar split), MIT, Copyright (c) 2025 Corey Haines.
- Adapted from coreyhaines31/marketingskills, `skills/social/SKILL.md` (pillar questions, content
  atoms and repurposing, video ideas by business type), MIT, Copyright (c) 2025 Corey Haines.
- Adapted from iart-ai/tiktok-video-skills, `skills/short-form-video/SKILL.md` (one idea per short),
  MIT, Copyright (c) 2026 iart.ai.
