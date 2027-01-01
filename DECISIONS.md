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
22. **The person's browser (M12) and TinyFish, as optional helpers (2026-12-11, still 0.2.0).**
    - **What gains from the browser:** the person's own YouTube Studio numbers (reading only), pages only a real
      browser shows, and screenshots of sites and products as pictures for a video. Public research doesn't need it
      (TinyFish or the agent's own web search read pages without tabs), and uploads never use it: the gated YouTube
      MCP `upload_video` stays the only way up.
    - **Optional, never a step (the owner's word, 2026-12-11).** The `browser` feature is `recommended: false`. No
      existing flow calls the browser by default, because a run that needs it while it isn't connected waits
      ("Waiting for your browser"). Make video uses it only when "Pages to show" lists pages; Find ideas only with
      "Read my YouTube Studio" on; Research in your browser and Capture screenshots start only from the person's
      click. Short from a blog post reads the post with TinyFish or the agent's own reading, and stops rather than
      falling back to the browser.
    - **Can the suite tell the browser is set up? No, so explicit inputs only.** In the app's source, agents are told
      only when the person chose to run without it ("don't try to browse"); `useSetup().left` lists "Connect your
      browser" only when a picked feature needs it and it isn't connected, so its absence can't tell "connected" from
      "not picked". Hints are shown the same way to everyone.
    - **`vision: true`:** scrolling and clicking at a position frame a part of a page for a screenshot (the plain
      tools have no scroll), and reach YouTube Studio's charts and custom controls and video players.
    - **No browser tool names** in the SOP, agents, skills, workflows or dashboard: the driver may change (Playwright
      MCP or another). Steps say "open the page", "read it", "save a screenshot to <absolute path in the suite
      folder>", and, if the screenshot tool can't save to a path, "save what it returns there yourself".
    - **Screenshots' record is the `assets` collection** (the studio's media metadata): kind `screenshot`, source
      `web`, `creditUrl` the page, and a new `capturedAt`. A new ungated action, `add-screenshot`, writes it rather
      than the agent: it checks the file is a picture in that video's own `media/`, takes the time from the file
      itself (agents don't reliably know the time), reads its size, and fills the storyboard's screenshot scenes of
      that page. The media folder stays git-ignored (decision 6); the rows keep the record.
    - **A `screenshot` visual kind, not `photo` with a file:** a web page is wider than a 9:16 frame, so it renders
      whole over a blurred copy of itself with a gentler push-in (1.05) instead of a crop; `find-footage` leaves it
      alone, so a lost picture never becomes a stock search; without a picture it shows its words like any missing
      media. The director uses only pages the studio captured.
    - **Research lands in `videos/<slug>/research.md`** (a new optional bundle part, by a new `researcher` subagent
      with the `web-research` skill), every fact with its link, and the brief's Sources cite it; without a video,
      `reports/research/`. Ideas keep the page that sparked them in their existing `source` field. Make video looks
      facts up by default ("Look up facts on the web", on), never in the browser.
    - **Two research workflows, not one with a switch:** "Research a topic" (never the browser) and "Research in your
      browser" (it says so in its title), so no click opens the browser by surprise.
    - **TinyFish fits:** `services.tinyfish` (official MCP with sign-in), the
      feature `research` (`recommended: false`, an extra account), and `mcp.tinyfish` with `search` and
      `fetch_content` as read (TinyFish doesn't document its hints) and `run_web_automation` behind a money gate
      ($0.016 a step). Agents use only the two free tools.
    - **Hints, never nags:** quiet caption text with a ghost button on the video's Script (research), Storyboard and
      Media (screenshots) tabs, the Media library's Screenshots filter and Ideas; tips at the end of Research a topic
      and Make video. Nothing changes for someone who never connects the browser.
    - **TinyFish by sign-in only, no key.** No script calls TinyFish (agents use only its MCP tools), so the service
      is `tinyfish: { mcp: official }`: a pasted `TINYFISH_API_KEY` would connect nothing (SEO Studio did the same).
    - **App limitation, not worked around:** the app today makes every run and tracked action of a suite that
      declares `browser:` wait for the browser at its start, until it's connected or the person picks "Run without
      it" (`apps/orchestrator/src/suites/requirements.ts` marks the browser requirement `required: true`;
      `runs/loop.ts` and `actions/run.ts` call `connectFirst`). The main session reports it to the app side. The suite
      is designed for the intended behaviour: the browser optional, and no flow calls it unless the person asked.
23. **Remotion draws the editorial look (2026-12-24, asked for by the owner). Replaces decision 1's "never used".** The
    owner's own videos are made with Remotion, and asked for all its skills to be in the suite and used.
    - **Installed, never shipped.** Remotion's licence is free for people, non-profits and companies of up to three;
      larger ones pay. It isn't a permissive licence, so the `.dsuite` holds only our scenes and `engine.json` (pinned
      versions); `setup-remotion`, behind an `approval` gate whose label states the licence, runs `npm ci
      --ignore-scripts` in the studio's folder.
    - **Its 14 official skills are fetched by Remotion's own command** (`skills add remotion-dev/skills`, pinned installer),
      because that repository has no licence file, which means no right to redistribute. Our `remotion` skill routes to
      each of them and says which of our rules win.
    - **`engine.json`, not `package.json`:** the app turns a `package.json` with dependencies into a required install.
    - **The built-in engine stays** as the fallback and for the `classic` look, so the first video still works with
      nothing installed. A render says which engine drew it.
24. **The look is the owner's editorial one: a white page, black type, one accent, real screens.** A brand kit saved
    before 0.3.0 has colours and no `look`, so it keeps its dark cards (`classic`); a new studio is `editorial`.
25. **A video shows real pages by itself.** `capture-page` opens public pages in our own headless browser: no sign-in, no
    clicks, no downloads, and never a private address (checked again after a redirect). The person's browser stays for
    pages behind a sign-in.
26. **ElevenLabs reads the whole script in one take, and is the default when connected.** Make video used to call the local
    voice by name, so a connected key was never used. `choose-voice` now decides, a run may not swap in the local voice
    without saying so, and the cost gate is unchanged. The app tells that action only whether the service is connected.
27. **Make video stops once, for the script and its hook.** Five hooks in `hooks.json`; picking one starts `build-video`. One
    independent review, one round of fixes. "Show me the script first" off goes straight through.
28. **Captions are burned per platform, at export.** The render stays clean, TikTok uses its own captions, and the other
    copies get them. Each render keeps its own caption files beside it, so an export never pairs it with a later draft's.
29. **Eleven v4 is the default model, and the others are a choice, not a text field.** Brand kit lists Eleven v4, Eleven v3,
    Multilingual v2 and Flash v2.5 with what each is for and its price (`scripts/lib/elevenlabs.json`, read by the scripts and
    the dashboard); "Another model" takes an ID. Eleven v4 Turbo isn't listed: ElevenLabs documents it for its real-time
    WebSocket only, and v4 is the better one for a finished video. Speech with timestamps is asked first; if it refuses v3 or
    v4 as unsupported, Text to Dialogue with timestamps reads the same script.
30. **The voice picker loads through Studio voiceover, behind its gate.** ElevenLabs lists voices only to a key, a reserved key
    has one owner, and giving the key to an ungated action would undo the gate. So the one gated action has a second task,
    "load my voices for free", and its label says which part costs. It writes `brand/elevenlabs-voices.json` on that computer.
    Before that, the picker offers 19 of ElevenLabs' lasting ("Infinity") voices without samples, and takes any voice ID.
31. **No stock ("Default") ElevenLabs voice.** They stop on December 31, 2026, and the studio's old fallback, Rachel, was one. The
    fallback is Elara, an Infinity voice. A saved stock voice shows a notice with one to try instead; nothing is swapped silently.
32. **A video can have its own voice and model.** Picked with the hook or on the Storyboard tab, it's kept in the video's
    `segments.json` (`own`), so a later change of its words uses it again. The approval card names the voice and the model.
