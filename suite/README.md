# Video Studio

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
| **Studio** | What's left of the setup, everything in the works with its next step, the render queue, the next seven days, and New video. |
| **Ideas** | The idea bank (scored, with hooks) and your series. Make video turns an idea into a video. |
| **Calendar** | A month of releases by platform; mark what went live. |
| **Videos** | The library, and each video's workspace: research, script (with a reads-human check), storyboard, voice, media and screenshots, renders, thumbnails and publishing. |
| **Media** | Footage, photos, screenshots, music and graphics, each with its source, licence and credit. |
| **Renders** | The live render queue and every version. |
| **Brand kit** | The look (editorial or classic), name, accent, font, logo, captions and where they're burned in, music and sounds, and the voice: an ElevenLabs voice picked by ear from yours and its library, the model (Eleven v4 unless you choose another), and how names are said. With previews. |
| Setup | What this computer has (ffmpeg, the browser, voices, GPU encoding, the whisper model) and how to add what's missing; which services are connected; preferences and schedules. |
| Activity | Approvals and history. |

## Setup

Halfdesk's setup chat sets the studio up when you add it: your business, voice and audience (kept once in "About
you" and shared with your other suites), what you want the studio to do, a connect card for each service those
features need, where you post, how scripts sound and how long a short runs, and a sample short in about a minute.
Skip anything: a video asks for a service when it first needs one, and "Setup · N things left" on the Studio page
continues where you stopped. Your look (name, colours, logo, captions) is in Brand kit.

On this computer:

1. **ffmpeg** (required): on Windows, `winget install --id Gyan.FFmpeg -e`, then restart Halfdesk. On macOS,
   `brew install ffmpeg`. Gyan's full build includes libass (captions) and whisper (transcription).
2. **A browser** for motion graphics and thumbnails: Microsoft Edge (on every Windows), Google Chrome or Brave.
3. **A voice.** The built-in system voice works at once. For natural local voices, install Kokoro through
   sherpa-onnx (the Setup page shows the steps), Piper, or point `TTS_SERVER_URL` at a local Kokoro-FastAPI server.
4. **Remotion** (recommended), for the full editorial look and scenes animated by hand: Setup, Install Remotion. It needs
   Node.js. Remotion is free for people and companies of up to three; larger companies need its
   [licence](https://www.remotion.dev/license). Its own 14 agent skills are installed with it. Without it, a simpler
   built-in engine draws.
5. **Optional:** a whisper model (`ggml-base.en.bin`) for transcribing your own recordings.

## Services (all optional)

| Feature | Service | Cost |
|---|---|---|
| Free stock footage and photos | Pixabay or Pexels, with a free key | Free |
| Studio voices | ElevenLabs, whenever it's connected: the whole script in one take, in the voice you pick in Brand kit, or another for one video. It needs an API key, since a sign-in can't give word timings yet. Its library voices need a paid ElevenLabs plan; your own work on any | $0.08 per 1,000 characters on Eleven v4, Eleven v3 and Multilingual v2, $0.04 on Flash v2.5 (ElevenLabs' list prices, December 2026; check your plan). A few voices cost more, and the list says so |
| AI images | An OpenAI-compatible images API: an OpenAI key, or another provider's with its address as `IMAGE_API_URL` | About $0.04 per image (as declared; check your provider) |
| Upload to YouTube | A YouTube MCP server you link; each upload waits for your approval | – |
| Research and screenshots in your browser | Your own Chrome, Edge or Brave, with Halfdesk's browser extension. Used only when you ask: Research in your browser (your YouTube Studio numbers, read only), Capture screenshots (a site or product page as a picture, with its link), or Make video's "Pages only your browser can open" | – |
| Fast web research | TinyFish, by sign-in. Agents use only its free search and page reading, for your videos' facts and sources | Free (12,000 searches and 1,000 page reads a day, as declared) |

Without an upload server, Export makes the files and a posting checklist for every platform. Without TinyFish or the
browser, research uses your agent's own web search, and nothing waits for a browser. Music comes from
Openverse (CC0, public domain and CC BY only), with no key. Two settings that aren't keys, in Connect:
`TTS_SERVER_URL` (a local speech server such as Kokoro-FastAPI) and `FFMPEG_PATH` (only if ffmpeg isn't on PATH).

## Costs

Everything runs on your computer and your own agent. The only paid steps are the optional cloud voice and AI images,
and each one waits for your approval with its price. Your agent's own usage is billed by its provider as usual.

## Safety

- Uploading (`publish`), paid voices and images (`money`) and deleting videos or renders (`delete`) are gated: each
  waits for your click.
- Scripts never invent facts: numbers, quotes and stories come only from your notes, your sources and
  `brand/experience.md`; a line without a source is marked `[needs source]` and isn't spoken.
- Heavy media (renders, downloads, voice files) stays in git-ignored folders, so undo covers your scripts and plans.
- In your browser the agents only read and capture, in their own tab group: nothing is uploaded, posted, published or
  changed there (uploads go only through the gated upload), signed-in pages are captured only when you name them, and
  cookies, passwords and history are never read.


Licence: Apache-2.0. Third-party code and text: `THIRD_PARTY.md`.
