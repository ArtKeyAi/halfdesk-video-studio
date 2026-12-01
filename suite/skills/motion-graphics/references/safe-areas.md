# Safe areas

Platform interfaces draw over the video: names, captions, buttons, progress bars. Text and faces under
them are lost. These are the margins the sources give; platforms change their interfaces, so the
studio uses the widest envelope.

## 9:16 (1080 × 1920)

Per-platform clear zones from the sources:

| Platform | Top clear | Bottom clear | Right clear | What sits there |
|---|---|---|---|---|
| TikTok | about 108 px | about 320 px | about 120 px | Caption and button rail at the bottom right |
| Instagram Reels | about 120 px | about 310 px | about 84 px | Audio bar and caption at the bottom |
| YouTube Shorts | about 120 px | about 300 px | about 60 px | Channel and subscribe band at the bottom |
| TikTok ads | about 108 px | about 370 px | about 120 px | Extra room for the call-to-action button |
| Universal box | about 120 px | about 320 px | about 120 px | The centre 900 × 1400 holds on all of them |

Elsewhere the same sources describe these zones in proportions: keep clear of the top 10 to 12% and
the bottom 18 to 20% (the Shorts end-card note, the lower-thirds guide, the caption checks).

**The studio's envelope:** top 12% (about 230 px), bottom 20% (about 384 px), right about 120 px. It
contains every figure above, so one master fits every platform.

Placement inside it:

| Element | Where |
|---|---|
| Hook text, key subject | Inside the envelope, upper-middle |
| Captions | A centre band, roughly 62 to 70% of the way down, above the bottom zone; within the centre 80% of the width |
| Lower thirds | Left-anchored, lifted above the bottom zone, never at the very bottom |
| End card | Within the centre 80% of the height |

## 16:9 (1920 × 1080)

| Zone | Rule |
|---|---|
| Title-safe | Text inside the inner 90% (a 5% margin on every side) |
| End screens | Nothing important within about 10% of any edge, or in the bottom band |
| Lower thirds | Left edge at about 5%; baseline 80 to 85% of the way down |
| Captions | Above the bottom edge, clear of the player's controls |

### YouTube end screen map

YouTube adds end-screen elements only in the last 5 to 20 seconds, only on videos of 25 seconds or
more, and up to four elements.

```
1920 x 1080
+----------------------+---------------------------------+
| LEFT THIRD (0-640)   | RIGHT TWO THIRDS (640-1920)     |
| channel's own title  | next-video card (615 x 345)     |
| and call to action   | subscribe circle (294 x 294)    |
|                      | (placed by YouTube; keep empty) |
+----------------------+---------------------------------+
  bottom ~12% (about 130 px): keep clear for the progress bar and controls
```

Keep the channel's own text and logo in the left third, out of the corners. The right two thirds stay
quiet so the clickable elements have a home.

Shorts have no native end-screen elements: a 2 to 3 second end card inside the 9:16 envelope, plus a
spoken call to action.

Sources: iart-ai/tiktok-video-skills `skills/short-form-video/SKILL.md` and
`references/retention-pacing.md` §5 (per-platform zones, the universal box), `skills/lower-thirds/SKILL.md`
(title-safe and action-safe, lower-third anchors, 9:16 zones), `skills/caption-animation/SKILL.md`
(caption band and side margins); iart-ai/youtube-video-skills `skills/youtube-intro-outro/references/intro-outro.md`
(end-screen window, element sizes, the left-third rule, the Shorts note). All MIT, Copyright (c) 2026
iart.ai. The 12% and 20% envelope is this suite's choice, taken as the widest of those figures.
