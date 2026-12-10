# Decisions

*Made by the Video Studio session without asking, as `SUITE-RULES.md` says. Newest last.*

1. **Our own motion engine, not Revideo or Motion Canvas.** Both are MIT, but rendering needs a Vite project,
   Puppeteer and a downloaded Chromium (hundreds of MB of `node_modules`) that a `.dsuite` (5,000 files, 200 MB, no
   `node_modules`) can't carry and a user shouldn't have to build. Instead: HTML templates with a small seekable
   timeline (easings copied from Motion Canvas), captured frame by frame from the Edge or Chrome already on the machine
   over CDP with Node's built-in WebSocket, piped into ffmpeg. Remotion is never used; GSAP isn't either (its licence
   isn't permissive), so bang-motion's rules are copied, not its starters.
2. **Only motion scenes and overlays go through the browser.** Frame capture costs time per frame. Footage, photos,
   captions and transitions are ffmpeg's, so a 10-minute video renders at ffmpeg speed.
3. **Voices: the best local engine found, the system voice as the fallback.** Kokoro's model is Apache-2.0, but every
   way to run it pulls GPL-3 espeak-ng (misaki's phonemizer, sherpa-onnx, Kokoro-FastAPI); the maintained Piper
   (piper1) is GPL-3. So no TTS engine is a suite dependency: Kokoro (sherpa-onnx CLI or a local Kokoro-FastAPI
   server) and Piper are external programs the user installs, which `SUITE-RULES.md` allows, and the onboarding and
   Setup guide that install. The default is the best engine `check-tools` finds; until one is installed, the system
   voice (Windows SAPI, macOS `say`, Linux `espeak-ng`) works with nothing installed, so the first video works at once.
   Cloud voices (ElevenLabs) are a gated action with a stated price.
4. **Captions come from the voice's own timings.** Each sentence is synthesised on its own, so sentence timings are
   exact; Windows SAPI reports word boundaries, and ElevenLabs returns character timestamps. Where an engine gives no
   word timings, words are spread within the sentence by length. Transcription is only for recorded audio.
5. **Transcription through ffmpeg's `whisper` filter.** ffmpeg 8 builds (Gyan's full build, which winget installs)
   include whisper.cpp (MIT). So transcription needs only a ggml model file (MIT, from the whisper.cpp project), not a
   second program. Builds without the filter get a clear notice.
6. **Heavy media is git-ignored inside the suite folder.** Checkpoints are git commits that honour the folder's
   `.gitignore`, and `pack` refuses files over 5 MB. So `videos/*/media/`, `videos/*/renders/`, `videos/*/voice/*.wav`,
   `videos/*/work/`, `media/` and `exports/` are ignored: they're rebuilt by re-running, and undo covers the
   documents (briefs, scripts, storyboards, captions).
7. **Render progress lives in a file, not in records.** An action's record changes apply only when it ends well, so
   the live queue (queued, rendering, stage, percent, failed) is `renders/jobs/<id>.json`, which the dashboard watches;
   the `renders` collection keeps finished renders. A lock file with PID and heartbeat makes the queue and survives a
   stopped run.
8. **Only ffmpeg is declared in `requirements.tools`.** Edge isn't on PATH and the app's `chrome` check only finds
   Google Chrome, so declaring a browser would show a false blocker on most Windows machines. `check-tools` reports the
   browser instead (Edge is on every Windows).
9. **Every key is optional.** Stock footage (Pexels, Pixabay) needs free keys; without them the studio uses motion
   scenes, the user's own media and Openverse. No key name uses an agent-controlled prefix (`OPENAI_`, `GOOGLE_`…).
   Each paid key has one gated action as its only owner.
10. **YouTube through an optional MCP server, not our own OAuth.** Building an OAuth flow means tokens in logs and a
    Google audit (unaudited API projects can only upload private videos). A YouTube MCP server the user links gets a
    `publish` gate on its upload tool; without it, Export writes the files and a posting checklist for every platform.
    TikTok and Instagram have no open upload API, so they're always export plus checklist.
11. **No bundled fonts, music or images.** OFL fonts aren't on the allowed list, and the clones' fonts and songs have
    unclear or proprietary licences. Text uses system fonts (Segoe UI, Bahnschrift, Arial Black, Georgia…) or the
    user's own fonts in `brand/fonts/`; music comes from Openverse (CC0 and CC BY only, credited) or the user's own.
12. **Deletes are gated actions.** The dashboard never calls `deleteFile` or `deleteRecord` for a video or a render;
    `delete-video` and `delete-render` wait at a `delete` gate.
13. **Phase 1 spikes.** The engine scripts don't depend on the dev kit, so their riskiest parts (frame capture, voice
    timings, the ffmpeg edit) are proven in `spikes/` during Phase 1 and moved into `suite/scripts/` in Phase 2.
14. **Captions burn only where the frame has no words of its own.** A motion scene that shows text (kinetic, stat,
    list, quote…) gets no burned captions unless the storyboard asks; the `.srt` still holds every word, for upload.
    Two text scenes in a row cut instead of dissolving, since each has its own entrance.
15. **The free path is a full video.** Without stock keys, footage and photo scenes become kinetic type of their own
    words, so a video always renders; `find-footage` fills them later when a key is added.
16. **Hardware encoding is tested, not assumed.** `pickEncoder` encodes a 640×360 test with NVENC, QSV and AMF and
    caches the first that works (320×240 failed NVENC here); any ffmpeg failure in a render retries once on libx264,
    and a motion scene renders once more on a fresh page, because this machine runs out of memory under load.
17. **Openverse is queried anonymously,** at most 20 results a request (more needs credentials), CC0, public domain
    and CC BY only; a CC BY-NC track is never taken. Jamendo's `mp32` file type is saved as MP3.
18. **Uploading YouTube is a workflow over the MCP server,** `upload-youtube`, so the upload is the server's own
    `upload_video` call behind the `publish` override; no OAuth code lives in the suite.
19. **No `<form onSubmit>` in the dashboard.** The app's frame doesn't allow form submission (SEO Studio's finding,
    2026-12-02): saves are a button click or Enter.
20. **Review-only hook.** `REVIEW` in `components/studio.tsx` opens a video's workspace on load for screenshots of the
    workspace tabs (the screenshot command can't click). It is `null` in the suite.
21. **M11's setup format (0.2.0).** The app's setup chat replaces the studio's own five-step onboarding.
    - **Features follow the owner's row, mapped to what the studio really does.** Voice is ElevenLabs (`mcp:
      official`, the key as the fallback). Upload stays the linked YouTube MCP server under `mcp:` (its gated
      `upload_video`): the catalog's `youtube` is a public-data key that can't upload, and the studio does no YouTube
      research, so it isn't declared. Images are the suite's own `images` service (any OpenAI-compatible images API,
      OpenAI's key page), plus a recommended free stock feature on Pixabay or Pexels (`needs: [[pixabay, pexels]]`,
      Pixabay first because Pexels has paused new keys). Everything but stock is `recommended: false`: each is paid or
      needs a server the person links.
    - **Studio voiceover needs the ElevenLabs key, even when signed in.** elevenlabs.io/docs doesn't document the
      official MCP server's speech tool (its name, arguments or timings), so the script can't voice sentence by
      sentence with word timings through `call()`. Connected by sign-in only, it stops with one line asking for an
      API key.
    - **Profile: business, voice and audience, not brand.** The look stays in the Brand kit's `brand/brand.json`,
      which the renders read; "About you"'s colours and logo would reach no video. A fresh install (no `brand.json`)
      gets a line on the Studio page pointing to Brand kit.
    - **Agents read "About you" first, and `brand/profile.md` when it exists,** so existing installs keep their pillars
      and platforms. Where the channel posts is a setup question (saved as the `platforms` answer); tone and short
      length are questions that set their parameters. The first win is the free, agent-free sample short.
    - **Stock waits for no one** (`connect(..., { wait: false })`) in `find-footage`, which still renders words;
      Search stock waits for Pixabay when neither is connected. The paid actions list their service in `needs:`.
