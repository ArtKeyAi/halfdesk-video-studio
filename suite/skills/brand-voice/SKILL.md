---
name: brand-voice
description: Use when writing or checking scripts, titles, descriptions or captions against the channel's voice (brand/voice-guide.md, "About you" and brand/profile.md), or when building a voice guide from the user's own samples.
---

# Brand voice

Make every script, title and description sound like this channel, and build the voice guide when
there isn't one. Voice is who the channel is; tone is how it speaks in a given video. Voice stays
constant; tone flexes by context.

## The brand files

- "About you" (the app's shared profile) and `brand/profile.md` (if there is one): the channel's name, what it
  makes, the audience, its voice, platforms and language.
- `brand/voice-guide.md`: the writing voice: who we are and are not, tone by context, words we use and
  avoid, examples.
- `brand/experience.md`: the user's real stories, results and opinions. Facts, not voice: it is where
  first-person material comes from.
- `brand/brand.json`: the look (colours, fonts, logo, caption style). Not this skill's business.

If `brand/voice-guide.md` is missing, use the voice in "About you" (or the tone line in `brand/profile.md`) and offer to build a
guide from samples (below). Never invent a voice the user hasn't shown you.

## Applying the voice

### 1. Read the request

Before writing, name: the kind of text (short script, long script, title, thumbnail text,
description, a LinkedIn post), the viewer it's for, the one message, and any limits (length,
platform, a word the user insisted on).

### 2. Apply the voice constants

- Check each "We are" attribute: does the text show it? Let the two or three most relevant ones lead;
  not every attribute belongs in every line.
- Check each "We are not" boundary: does any line cross it? Rewrite that line.
- Use the words the channel uses, in its spelling. Replace words it avoids. Never-use terms are a hard
  rule.
- Keep the channel's promise and pillars from the profile.

### 3. Set the tone for this context

Tone moves on three dials: **formality** (casual to formal), **energy** (calm, warm, steady, high) and
**technical depth** (outcomes only to full detail). Use the guide's tone-by-context table. If the
guide has none, start from this one and say you did:

| Context | Formality | Energy | Technical depth | Key principle |
|---|---|---|---|---|
| Short script | Low to medium | High | Low | One idea, said fast and plainly |
| Long tutorial | Medium | Steady | Medium to high | Show each step; define terms once |
| Long story or opinion | Low to medium | Medium | Low to medium | The user's real view, in their words |
| Title and thumbnail text | Medium | High | Low | Concrete beats clever |
| Description | Medium | Steady | Medium | What it is, who it's for, the links |
| LinkedIn post and clip | Medium to high | Steady | Medium | Specific and useful to a professional |
| Reply to a comment | Low | Warm | As the question needs | Answer the person |

If the user asks for "more casual" or "more energy", that is a tone change. The voice (the "We are"
table, the words) stays the same.

### 4. Write, then check

Write the text, then run the checks: every "We are not" boundary respected, avoided and never-use words
gone, tone matches the context row. Then hand it to `humanizer`; brand voice comes first, humanizer
last, so the final pass catches what voice rules can't.

### 5. Explain briefly

After the text, say in a line or two which attributes led, what tone you chose, and anything you
adapted. If the guide has an open question the text touches, follow the guide's recommendation and
mention it.

## When the request conflicts with the guide

Say what conflicts, recommend a way, and offer the options: follow the guide, adapt it for this video
(and say what you adapted), or override it. Default to adapting with a stated reason. The no-invention
rules of `video-script` are not part of the voice and never flex.

## Common mistakes

- Every attribute at full strength in every line. Let two or three lead.
- Changing the voice when only the tone was asked to change.
- Following the guide so rigidly that the script stops sounding natural. The guide is principles,
  not a checklist.
- Ignoring the viewer: the same voice sounds different to a beginner and to an expert.

## Building a voice guide from samples

Use when the user asks for a voice guide or when `brand/voice-guide.md` is missing and they agree.

1. **Collect samples the user made:** past scripts, transcripts of their own videos (`transcribe` for
   recordings), posts, newsletters, the site's copy, how they describe themselves. Ask for three or
   more pieces in the voice they want, and ask which pieces they consider most "them".
2. **Read for patterns:** sentence length, words and phrases they repeat, how they open and close,
   humour, how they address the viewer, words they never use, how formal they are in each context.
3. **Write the guide** with the template in `references/voice-guide-template.md`:
   - a "We are / We are not" table with at least four rows (five to seven is better), each backed by
     a quote or pattern from a sample;
   - a tone-by-context table covering at least the short script, the long script and titles;
   - words: must use, prefer, avoid, never use;
   - phrases that work and patterns to avoid, from the samples;
   - examples taken from the samples, never written for the occasion.
4. **Score confidence** per section: high when three or more samples agree or the user stated it,
   medium for one or two samples or a pattern you inferred, low for a single sample or conflicting
   ones.
5. **List open questions**, each with what you found, your recommendation, and what you need from the
   user. Turn every ambiguity into "confirm or change", never a dead end.
6. **Save** to `brand/voice-guide.md`. If one exists, update it rather than starting over, and list what
   changed. Then summarise: the strongest attributes, the confidence spread, the open questions.

Keep private details out of the guide: remove customer names and contact details from examples, and
flag anything sensitive you find in the samples.

## Before you finish

- The text respects every "We are not" boundary and the words list.
- The tone matches the context, and the voice didn't change with it.
- Nothing invented to sound on-brand: examples, claims and stories all come from the user.
- A new guide has evidence for each attribute, confidence per section and recommendations on every
  open question.

## Sources

- Adapted from anthropics/knowledge-work-plugins, `partner-built/brand-voice/skills/brand-voice-enforcement/SKILL.md`
  and `references/voice-constant-tone-flexes.md` (the enforcement workflow, voice constant and tone
  flexes, the three tone dimensions, the tone-by-context matrix, conflict handling, common mistakes),
  MIT, Copyright (c) 2025 Tribe AI. Changed: contexts rewritten for video; connector, plugin-command
  and settings-file steps removed.
- Adapted from anthropics/knowledge-work-plugins, `partner-built/brand-voice/skills/guideline-generation/SKILL.md`
  (the generation workflow, confidence levels, open questions with recommendations, privacy rules),
  MIT, Copyright (c) 2025 Tribe AI. Changed: sources limited to the user's own samples; connector and
  transcript-platform steps removed.
