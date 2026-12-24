---
name: story-craft
description: Use before writing any script, hook or storyboard. The four-step story (a moment, its cost, what changed, something to do), the hook as one moment in three forms, and the lines that make a script sound like a person who did the thing.
---

# Story craft

It's rarely the topic that's boring; it's how it's introduced. Every script runs four steps, in this order, on **one
example** the viewer follows from the problem to the fix.

| Step | What the viewer gets |
|---|---|
| **1. A moment, not a topic** | A situation they recognise from their own day, with one real number or detail: "Forty browser tabs open, and you still can't find the invoice." Not "5 ways to manage tabs". This is the hook. |
| **2. What it costs** | Why they should care: minutes, money, or the thing that broke. Explaining the problem isn't enough; most scripts lose people here. |
| **3. What changed** | What was being done wrong, or what was tried instead: "Turns out the real problem was…", "So I tried…". The product, method or result enters here, by name, with one fact of its own. |
| **4. Something to do** | The exact step, command or setting they can use tonight. Then one ask. |

Before a script goes out, ask four questions. Any "no" is a rewrite:
1. Does it start with a moment someone recognises?
2. Does it say why that matters?
3. Does it show what changed?
4. Does it leave something useful to take away?

## The hook: step 1, three ways at once

The spoken line, the headline and the first frame show **the same moment**.

- **Spoken:** the moment, over by about four seconds. A long one splits into two short sentences.
- **Headline:** the moment in one short line, readable on the very first frame.
- **First frame:** what the viewer would see on their own screen at that moment (the error, the pile, the bill), or the
  finished result when that's what stops them. It's big, and something visibly changes within half a second.
- Nothing branded before the hook lands.

| Kind of moment | Shape |
|---|---|
| The pile | "You have [big number] [things], and [the simple job] still fails." |
| The repeat | "[It] was fixed yesterday. Today it [broke the same way] again." |
| The wall | "You're [halfway through a job], and [it stops you]." |
| The bill | "Your [bill] [jumped], and nothing in your work changed." |
| The wait | "[Time] watching [it] do [one small thing]." |
| The run | "I gave [it] [a resource] to [reach a goal]." Only when the user really did. |

Weakest: "N ways to…", "This tool lets you…", "[Company] just launched…", a question, a hype word.

### hooks.json

Write five hooks to `videos/<slug>/hooks.json`, the strongest first. The user picks one.

```json
[
  { "id": "A", "spoken": "…", "headline": "…", "frame0": "what the first frame shows, and what moves", "shape": "the pile", "why": "one line" }
]
```

- `id` is A to E. `shape` is a name from the table, or `none`; at least one hook is `none`.
- The five are different moments, not five wordings of one.
- `frame0` names a picture the video can really show: a captured page, the user's own media, a number.
- Every hook is paid off by the script as written. No number, result or "I" that the sources don't support.
- The first line of `script.md` is hook A's `spoken`, word for word.

## The four steps per kind of video

- **Tutorial:** the moment, its cost, the method instead, then the steps in order. Hold something worth saving on screen.
- **Demo:** one job done start to finish is the change; the way to do it yourself is the takeaway.
- **News:** the moment the news ends, its cost, what shipped, how to turn it on.
- **Comparison:** the choice people face, what picking wrong costs, each one's good and bad, then all of it together.
- **List:** the moment and its cost, then the items as step 4: each with its name, what it does, "so" and what stops
  happening. A strong one first, the best one last.
- **Explainer:** one concrete example is the moment, and it makes the idea click.

## Lines that land

- **Second line:** the cost, with one number or the thing that broke.
- **A benefit as something that stops happening:** "so you never retype it" beats "it remembers it".
- **Plain words first, the label second.** Use the viewer's nouns, not the builder's.
- **One number a sentence,** specific, turned into something to picture. Say "free" early when it's true.
- **Join beats** with "but", "so" or "because".
- **Rhythm:** long, short, long. After a long sentence, a turn of five words or fewer. Never three long ones in a row.
- **The last line answers the first.** One ending: step 4, then the ask, worded for this video ("Save this for the next
  one", "Comment 'desk' and I'll send it"). No recap.

## Writing for the voice

- Pauses come from commas and full stops. No emotion tags or stage words inside a spoken line.
- **A quoted command goes in commas, never quotation marks** ("I told it, make it better, a hundred times."): natural
  voices lean on the last word inside quotes.
- Write numbers the way they're said. A name the voice may get wrong goes in Brand kit's pronunciations, spelled
  normally in the script.

The facts rules in `video-script` come first: a better story never gets a made-up number, result or experience.
