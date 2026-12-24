# Video Studio

> An AI Suite for [Halfdesk](https://halfdesk.io), the free, open-source desktop app that turns your AI workflows into real
> apps for your business. [Suite page](https://halfdesk.io/suites/video-studio) · [Download Halfdesk](https://halfdesk.io/download) ·
> [Halfdesk on GitHub](https://github.com/ArtKeyAi/halfdesk)

A video production studio for Halfdesk: plan, write, voice, illustrate, caption, edit, render, package and export
videos, from an idea to a file that's ready to post, on your own computer. For creators and businesses on YouTube
(long-form, 16:9) and Shorts, Reels and TikTok (9:16).

Your agent (Claude Code, Codex, OpenCode or Antigravity) does the thinking: ideas, hooks, scripts that sound like you
and never invent facts, storyboards, titles and thumbnail text. The studio's actions do the exact work on your computer: the voice, timed
captions, pictures of the pages you talk about, the animation and render, thumbnails checked for phones, and exports with a
posting checklist. Nothing is published without your approval.

**How a video is made.** You give a topic. The agents look up the facts and write a script in four steps (a moment, what
it costs, what changed, something to do) with five hooks. You pick a hook. Then the voice reads it, the pages it talks
about are captured, the scenes are drawn on a white page with real screens and marks, a reviewer looks at the draft
once, and it's fixed and packaged. Ask for any change in your own words.

## What's in it

| Page | What you do there |
|---|---|
| **Studio** | Everything in the works with its next step, the render queue, the next seven days, and New video. The first run is a five-step setup ending in a sample short made in about a minute. |
| **Ideas** | The idea bank (scored out of 100, with hooks) and your series. Make video turns an idea into a video; New idea, New series and Edit change them by hand. |
| **Calendar** | A month of releases by platform; schedule a video on a day yourself, and mark what went live. |
| **Videos** | The library, and each video's workspace: script (with a reads-human check), storyboard, voice, media, renders, thumbnails and publishing. Edit the script, brief, scenes and post text by hand, and copy each platform's title, description and hashtags. |
| **Media** | Footage, photos, music and graphics, each with its source, licence and credit. |
| **Renders** | The live render queue and every version. |
| **Brand kit** | The look (editorial or classic), name, accent, font, logo, captions and where they're burned in, music and sounds, and the voice: an ElevenLabs voice picked by ear from yours and its library, the model (Eleven v4 unless you choose another), and how names are said. With previews. |
| Setup | What this computer has (ffmpeg, the browser, voices, GPU encoding, the whisper model) and how to add what's missing; preferences and schedules. |
| Activity | Approvals and history. |

## Setup

1. **ffmpeg** (required): on Windows, `winget install --id Gyan.FFmpeg -e`, then restart Halfdesk. On macOS,
   `brew install ffmpeg`. Gyan's full build includes libass (captions) and whisper (transcription).
2. **A browser** for motion graphics and thumbnails: Microsoft Edge (on every Windows) or Google Chrome.
3. **A voice.** The built-in system voice works at once. For natural local voices, install Kokoro through
   sherpa-onnx (Setup shows the steps), Piper, or point `TTS_SERVER_URL` at a local Kokoro-FastAPI server.
4. **Remotion** (recommended), for the full editorial look and scenes animated by hand: Setup, Install Remotion. It needs
   Node.js. Remotion is free for people and companies of up to three; larger companies need its
   [licence](https://www.remotion.dev/license). Its own 14 agent skills are installed with it. Without it, a simpler
   built-in engine draws.
5. **Optional:** a whisper model (`ggml-base.en.bin`) for transcribing your own recordings.

## Keys (all optional)

| Key | For | Cost |
|---|---|---|
| `PEXELS_API_KEY` | Free stock footage and photos (pexels.com/api) | Free |
| `PIXABAY_API_KEY` | More free stock footage and photos (pixabay.com/api/docs) | Free |
| `ELEVENLABS_API_KEY` | Reads your scripts in one take whenever it's connected; reserved to Studio voiceover, behind a money gate. The same action loads your voices for the Brand kit's picker, free | $0.08 per 1,000 characters on Eleven v4, Eleven v3 and Multilingual v2, $0.04 on Flash v2.5 (ElevenLabs' list prices, December 2026; check your plan). A few voices cost more, and the list says so |
| `IMAGE_API_KEY`, `IMAGE_API_URL` | AI images from an OpenAI-compatible images API, behind a money gate | About $0.04 per image (as declared; check your provider) |
| `TTS_SERVER_URL` | A local speech server such as Kokoro-FastAPI | Free |
| `FFMPEG_PATH` | Only if ffmpeg isn't on PATH | – |

Music comes from Openverse (CC0, public domain and CC BY only), with no key. YouTube upload is optional, through a
YouTube MCP server you link (its upload waits for your approval); without it, Export makes the files and a checklist
for every platform.

## Costs

Everything runs on your computer and your own agent. The only paid steps are the optional cloud voice and AI images,
and each one waits for your approval with its price. Your agent's own usage is billed by its provider as usual.

## Safety

- Uploading (`publish`), paid voices and images (`money`) and deleting videos or renders (`delete`) are gated: each
  waits for your click.
- Scripts never invent facts: numbers, quotes and stories come only from your notes, your sources and
  `brand/experience.md`; a line without a source is marked `[needs source]` and isn't spoken.
- Heavy media (renders, downloads, voice files) stays in git-ignored folders, so undo covers your scripts and plans.

## For developers

The suite is in `suite/`; this folder is a Halfdesk dev-kit project (`npx halfdesk validate`, `dev`, `screenshot`,
`npm run pack`, which packs what's committed). `tools/make-demo.mjs` writes the synthetic demo channel. `PLAN.md`, `DECISIONS.md`, `THIRD_PARTY.md` and
`SOURCES.md` say what was built, why, and what was copied from where.

Licence: Apache-2.0. Third-party code and text: `THIRD_PARTY.md`.
