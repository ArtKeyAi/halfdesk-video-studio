---
name: remotion
description: Use when writing or fixing a video's own animation (videos/<slug>/remotion/Video.tsx), and before any Remotion question. Routes each task to the right one of Remotion's own skills, says what the studio's kit already does, and how to check a scene without rendering the video.
---

# Remotion

Remotion draws the studio's videos when it's installed (Setup, **Install Remotion**). Two ways to use it:

1. **From the storyboard.** `scenes.json` alone draws a whole video with the kit. Nothing to write.
2. **By hand.** `videos/<slug>/remotion/Video.tsx`, when a beat deserves its own picture: the hook, a process, a
   transformation, a number building, two states becoming one another. It replaces the storyboard's drawing, and can
   keep any part of it.

If `remotion/.agents/skills/` isn't there, Remotion isn't installed: don't write a `Video.tsx`, and say so in one line.

## Remotion's own skills

They live in `remotion/.agents/skills/` in the studio folder, put there by Install Remotion. **Before writing code, read
`remotion-best-practices/SKILL.md` and `remotion-markup/SKILL.md` there.** Then only what the scene needs:

| When | Read (under `remotion/.agents/skills/`) |
|---|---|
| Any scene | `remotion-markup/SKILL.md`; `remotion-markup/timing.md`, `sequencing.md` |
| Footage, trimming, speed | `remotion-markup/embedding-videos.md`, `video-editing.md`; `remotion-multimedia/SKILL.md` |
| Marks on text | `remotion-markup/text-highlights.md` (the kit's `Marker`, `Ring` and `HandStroke` usually do) |
| Sizing type | `remotion-markup/measuring-text.md` (the kit's `fitted` and `Headline` do this) |
| 3D | `remotion-markup/3d.md`, and the kit's `stage3d.tsx` |
| Charts, shapes, paths | `remotion-markup/SKILL.md` (shapes, effects); `effects.md` |
| Sound | `remotion-markup/sfx.md`, `audio.md` (the kit's `Cue` has the studio's own sounds) |
| Lottie, GIFs, images, fonts | `remotion-markup/lottie.md`, `gifs.md`, `images.md`, `local-fonts.md` |
| A map | `remotion-maps/SKILL.md` |
| Captions drawn in the picture | `remotion-captions/SKILL.md` (the studio already writes and burns captions; rarely needed) |
| Transitions between scenes | `remotion-markup/transitions.md` (the look slides sheets; use another only with a reason) |
| Editable layers in Remotion Studio | `remotion-interactivity/SKILL.md`, `remotion-studio/SKILL.md` |
| An API you're unsure of | `remotion-docs/SKILL.md`: look it up, don't guess |
| Ready-made elements | `remotion-elements/SKILL.md` |
| Rendering options, transparent video | `remotion-render/SKILL.md` |
| Starting a project, web apps, upgrades | `remotion-create`, `remotion-saas`, `remotion-upgrade`: not for a video here; the studio owns its project and versions |
| Who may use Remotion | `remotion-license/SKILL.md` |

Where those skills and this one differ, this one wins, because the studio runs the project:
- Don't create a project, install packages, start Remotion Studio or run render commands. The studio's actions do that.
- Everything is one composition, already registered: export a default component from `Video.tsx`.
- Pictures come from `shot('…')`, never from a web address. Brand, timings and words come from the kit, never typed in.

The craft skills beside this one: `cinematic-camera` (one world, one camera), `article-highlights` (a real article,
marked up), `terminal-inserts` (a real command line), `motion-design` (timing, easing and staging).

## The kit

`import {…} from '@studio/kit'`: the look, the camera, the marks, the cursor, sounds, and this video's own data. All of
it, with examples: `references/kit.md`. Read it before writing a scene. Use Remotion's own `remotion` and `@remotion/*`
packages freely beside it (media, transitions, captions, effects, shapes, paths, noise, motion-blur, lottie, gif, three,
layout-utils, google-fonts, rough-notation), with `three`, `@react-three/fiber`, `roughjs` and `perfect-freehand`.

## Rules for a scene

1. **Every frame stands alone.** Draw from `useCurrentFrame()`. No CSS animation or transition, no timers, no clock, no
   `Math.random` (use `random(seed)` from `remotion`).
2. **Time comes from the voice.** `beat('hook').from`, `.frames`, `.words`, and `saidAt(beat.words, 'phone', 10)`. Never
   a typed frame number for something said: a new voice take must not break it.
3. **1080 units wide in 9:16.** Use `useLayout()` for where things go in each shape.
4. **Real pictures only.** `shot('page-example-com-01.png')`. No mock interface, no invented figure or logo.
5. **Small components,** one per beat, each in a `<Sequence from={beat.from} durationInFrames={beat.frames}>`.
6. **Follow `editorial-look`.** No colours besides `PALETTE` and `SUBJECT`.

## Check, don't render

- `check-animation` type-checks `Video.tsx`, draws a frame from each scene and puts them on one sheet
  (`videos/<slug>/work/frames.png`). **Open the sheet and look at it.** Pass seconds ("0, 0.4, 0.8") to look closely at
  a move.
- Fix what you see, then check again. Two or three rounds is normal.
- If a frame fails with "Target closed", the code threw on that frame: look for a value that goes negative or missing
  before its time (`repeat(-1)`, an empty list), not for a memory problem.
- When it's right, stop. The `render` action draws the video. If your `Video.tsx` can't draw, the render falls back to
  the storyboard and says so, so never leave a broken one behind: fix it or delete it.
