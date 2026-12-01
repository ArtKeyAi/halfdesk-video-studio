# Not a slideshow

A storyboard can be correct in every field and still fail if the video plays like a slide deck. This
file is why: read it before choosing the first scene.

## Why models fall into slides

Models are trained to arrange information: a title, an explanation, supporting evidence. That shape
is right for a document and wrong for video. A video states things, one beat per shot, and lets the
picture, the movement and the voice carry the feeling. If a scene feels like it has "too little
information", that is usually a sign it is right.

## Laws that carry over to any video

1. **One shot, one statement.** On-screen text of five words or fewer hits harder than a full
   sentence. "Start cold" beats "Cold brew should be started with cold water for the best results".
2. **Attention order:** the sentence first, then the main picture, then supporting detail. Never the
   other way round (a badge or label appearing before the line it belongs to).
3. **Long on-screen text is a bug.** If a line needs more than six words, split it into two scenes or
   turn it into a picture: footage, a number, a `compare`.
4. **Metadata is not content.** Web addresses, version numbers, file and package names, footnotes:
   cut them. Viewers who don't know them don't read them; viewers who do don't need them.
5. **A real screen is the exception.** A recording of an app or a page can be full of small text,
   because it reads as a picture. It must be the real product, not a mock-up.
6. **Movement means something.** A push in emphasises; a pan reveals bit by bit; a pull back
   reveals the whole. Pick a picture whose movement matches the sentence, not a random one.
7. **Transitions like an editor, not a preset.** Cut by default. The same transition on every cut is a
   slideshow template, just a more expensive one. A sudden zoom or spin on every cut reads as an
   editing preset.
8. **One or two special moments.** The strongest effect (a `kinetic` punchline, a `stat`, a `color`
   beat) works once or twice. Everywhere, it stops being special.
9. **When in doubt, a darker field and bigger text.** Contrast is the cheapest production value and
   the one most often forgotten.

## Structural tests you can check in scenes.json

| Pattern | Why it's a slideshow | Instead |
|---|---|---|
| Every scene is a full-frame photo with a fade | Changing scenes like turning pages | Mix `footage`, `file`, `motion` and overlays; cut |
| Every scene is one picture plus one sentence, nothing persists | Nothing for the viewer to carry from scene to scene | Keep a recurring subject, place or object on screen for most of the video |
| Kicker, title and body text in one scene | Three levels of text is a slide layout | One big number or line, plus at most one label |
| Photos with a slow push-in as the only movement | The same move on every scene is a template | Footage with real action; motion templates; overlays |
| The same transition on every cut | A transition template | Cuts, with one kind of transition kept for act changes |
| Three scenes in a row of the same kind and framing | A flat middle | Change kind, framing or template |
| Four steps shown as four identical boxes | A row of tiles | A `list` that reveals in turn, or one scene per step with its own footage |

## Colour and layout across a video

- **Colour follows the story.** Two or three colour fields at most for the whole video, changing only
  when the story turns (a new act, not a new scene). A colour on every scene means nothing; one that
  changes at the turn tells the viewer something turned. In `scenes.json`, `color` scenes and chapter
  `title` cards use the brand kit's colours; place them at the turns.
- Fields meet with a hard cut. Content can fade; the colour of the ground doesn't cross-fade.
- **One dominant thing per scene:** the picture, the number or the line. A number and a chart share a
  scene only when the number is what the chart adds up to.

## A quick taste check

Imagine a still frame from each scene and ask:

- Could this frame be a corporate slide without changes? Then rework it.
- Does the eye know where to look at once? If not, remove something.
- With the text hidden, is the picture still worth looking at without being busy? Both must be yes.
- Does something move because the picture moves (action, a camera move, a reveal), not only because
  text animates on? It should, at every change.

Sources: translated from Indonesian and adapted from bangtutorial/bang-motion `references/anti-ppt.md`
("Prinsip yang bisa dibawa ke proyek mana pun", "Pola gagal yang umum pada explainer", "Kalibrasi
rasa") and `SKILL.md` ("Larangan struktural"), MIT, Copyright (c) 2026 Bang Tutorial; animation-library
code, camera-rig and starter-file instructions removed. Colour and layout rules adapted from
digitalsamba/claude-code-video-toolkit `.claude/skills/video-design/SKILL.md` (MIT, Copyright (c) 2024
Digital Samba), which adapts parts of them from taste-skill by Leonxlnx (MIT).
