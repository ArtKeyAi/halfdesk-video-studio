# Video Studio: plan

*Phase 1 plan, 2026-12-01, by the Video Studio session. Rules: `..\SUITE-RULES.md`. Decisions: `DECISIONS.md`.*

## The product

**A video production studio on your own computer.** A creator or a business plans, writes, voices, illustrates,
captions, edits, renders, packages and publishes videos from one place: YouTube long-form (16:9) and Shorts, Reels and
TikTok (9:16). Agents do the thinking (ideas, scripts, storyboards, titles), and typed actions do the heavy, exact
work (voice, captions, motion graphics, renders, thumbnails, exports) with ffmpeg and the browser already on the
machine. Agents stay invisible: the pages are a studio's, and the verbs are a studio's.

What the user asked for, mapped:

| Asked | Where it lives |
|---|---|
| Ideas and planning: idea bank, hooks, series, calendar, briefs per platform | Ideas (with Series), Calendar, each video's Brief; `find-ideas`, `plan-series`, `plan-calendar`, `write-hooks`, `write-brief` |
| Scripts that read human, no invented facts | Video → Script, `write-script` with the `humanizer` skill, `check-script` (reads-human score and spoken-length check) |
| Local voiceover by default, cloud optional behind `money` | `voiceover` (Kokoro or Piper when installed, else the system voice); `voiceover-cloud` (ElevenLabs, `money` gate) |
| Stock footage and images, free keys | `find-footage` (Pexels, Pixabay; keys optional and free), Media page |
| Code-driven motion graphics and kinetic text, permissive engines | `render-motion`: our own HTML scene engine (templates + a seekable timeline) captured frame by frame from Edge or Chrome over CDP, into ffmpeg. No GSAP. Since 0.3.0 Remotion draws the editorial look when the user installs it (see `DECISIONS.md`) |
| Optional AI images through the user's provider | `generate-image` (OpenAI-compatible images API, `money` gate) |
| Captions, timed and styled | From the voice's own timings (no transcription needed); `transcribe` for recorded audio with ffmpeg's built-in whisper filter (whisper.cpp, MIT). ASS styles with word highlight, plus SRT |
| Editing: scenes, music beds, transitions, brand kit | `render`: ffmpeg (external, declared) assembles scenes, xfade transitions, music ducked under the voice, logo, intro and outro, loudness to -14 LUFS |
| Render queue with progress | Renders page; `render` takes a queue lock, writes a live progress file, GPU encoder when it works |
| Thumbnails and titles, variants, readable on mobile | Video → Thumbnails; `package-video` writes title and text variants; `thumbnail` renders variants and scores mobile readability (size at phone scale, contrast, word count, timestamp corner) |
| Library | Videos: every video with its brief, script, voice, scenes, media, versions, renders, thumbnails and status |
| Publishing | `export` (files and a posting checklist per platform, always free); YouTube upload through an optional MCP server whose upload tool waits at a `publish` gate |
| A home page | Studio: in production, the render queue, this week's calendar, quick actions ("Short from a blog post") |

### Pages

Sidebar (`layout="sidebar"`), every page with loading, error, empty and demo states, at most one primary button.

| Page | Icon | What it shows | Primary |
|---|---|---|---|
| **Studio** (home) | Home | Onboarding on first run. Then KPIs (In production, Ready to publish, Rendering, Published this month, Waiting for you); quick actions (New video, Short from a blog post, Find ideas, Plan the week); In production (videos by stage, parts done, the next verb); Render queue (live progress); This week (the next 7 days of releases) | New video |
| **Ideas** | Lightbulb | Segmented: Ideas / Series. Ideas: title, hook, format, series, score, status; row verbs Make video, Write hooks; filters. Series: name, format, cadence, episodes; row verb Plan episodes | Find ideas |
| **Calendar** | Calendar | Month grid (7 columns, inline grid style) of releases by date and platform, with previous / next; an unscheduled list; a day's item opens its video | Plan the week |
| **Videos** | Layers | The library: title, format, platforms, status, length, version, reads-human score, publish date. A row opens the video workspace in place: a stage bar (Brief, Script, Voice, Visuals, Captions, Render, Thumbnail, Publish) and tabs Overview, Script, Storyboard, Media, Renders, Thumbnails, Publish. "Ready to publish" gate cards | New video |
| **Media** | Folder | The asset library as a grid and a table: footage, images, music, sound, logos, AI images; source, licence and credit on each; previews (`fileUrl`); filters by kind and source | Find footage |
| **Renders** | Play | The queue: video, version, format, quality, stage, live progress, size, length, time; a finished render plays in a sheet with its versions; failed and stopped said plainly | – |
| **Brand kit** | Pen | Channel profile and voice guide (DocumentView + edit), colours, fonts, logo, caption style (live preview), intro and outro, voice (engine, voice, speed, Preview voice), music style | Save |
| Setup (secondary) | Settings | Tools on this computer (ffmpeg, browser, voice engines, whisper model, GPU encoder) with install steps; connections (which keys are set); schedules; `Parameters` | Check tools |
| Activity (secondary) | Activity | `Approvals`, `History` | – |

### Onboarding (first run, on Studio)

Shown while `brand/profile.md` is missing, as one calm stepper panel (Back, Continue, Skip):
1. **Welcome:** what the studio does in three lines.
2. **Your channel:** name, what you make, audience, platforms, language, tone. It writes `brand/profile.md` and
   `brand/brand.json`.
3. **Your look:** two colours (with presets), a font from the system's safe list (or yours in `brand/fonts/`), the logo
   (`brand/logo.png`: Open brand folder, then Check again), and a caption style picked from live previews.
4. **Tools:** runs `check-tools`: ffmpeg (Install with winget), browser, voices (system voice works now; Kokoro for
   natural voices, with steps), the whisper model (optional), stock-footage keys (optional, in Connect).
5. **First win:** "Make a sample short": `sample-short` (no agent, about a minute) voices a short script, renders
   kinetic-text scenes and captions, and plays the result inline. Or "Find 10 video ideas" (the agent).

### Data

**Collections** (`suite.yaml`):

| Collection | Key | Fields |
|---|---|---|
| `ideas` | `slug` | title, angle, hook, format (short, long), series, pillar, source, score, status (new, planned, in production, done, dropped) |
| `series` | `slug` | title, description, format, cadence (daily, weekly, biweekly, monthly), platforms, episodes, status (active, paused, ended) |
| `videos` | `slug` | title, format (short, long), aspect (9:16, 16:9, 1:1), platforms, series, idea, status (planned, scripting, voicing, visuals, editing, rendering, ready, published), length (s), version, humanScore, publishDate, render, thumbnail |
| `releases` | `id` | video, platform (youtube, shorts, tiktok, reels, linkedin, x), date, status (planned, exported, uploaded, published), url, title |
| `assets` | `id` | kind (footage, image, music, sound, logo, ai-image, motion), title, source (pexels, pixabay, openverse, upload, ai, generated), license, credit, creditUrl, path, length, width, height, video, tags |
| `renders` | `id` | video, version, aspect, quality (draft, final), file, size, length, encoder, seconds (render time), status (done, failed, stopped) |
| `thumbnails` | `id` | video, variant, text, file, score, contrast, sizeAtPhone, words, status (draft, chosen) |

**Bundle** `videos/{slug}` (collection `videos`), primary `script.md`, parts: `brief.md` (Brief), `hooks.md`
(Hooks, optional), `script.md` (Script), `scenes.json` (Storyboard), `voice/segments.json` (Voiceover),
`captions/captions.ass` (Captions), `renders/*.mp4` (Render), `thumbnails/*.png` (Thumbnails, optional),
`publish.md` (Posting kit, optional). `media/`, `renders/`, `voice/*.wav` and `work/` are git-ignored (checkpoints
skip them; they're rebuilt by re-running).

**Outputs:** `plans/**` (weekly plans), `reports/**`, `brand/**`, `exports/**` (git-ignored), `media/**` (shared
library, git-ignored), `renders/jobs/**` (progress files).

**Files the dashboard writes:** `brand/brand.json` (look, voice, captions, music), `brand/profile.md` (channel),
`brand/voice-guide.md` (writing voice).

### Agents (`agents/*.md`), each a short brief that points at skills

| Agent | Does | Skills |
|---|---|---|
| `strategist` | ideas, hooks, series, the calendar and the weekly plan | video-ideas, hooks, content-calendar |
| `scriptwriter` | briefs per platform, scripts that read human and fit their length, never invented facts | video-script, humanizer, brand-voice |
| `director` | the storyboard: scenes, stock queries, motion templates, pacing, music mood | storyboard, motion-graphics |
| `packager` | titles, descriptions, tags, chapters, thumbnail text, the posting kit | titles-thumbnails, publishing |

### Skills (`skills/<name>/SKILL.md`, copied and adapted; see Sources)

video-ideas, hooks, content-calendar, video-script, humanizer, brand-voice, storyboard, motion-graphics,
titles-thumbnails, publishing.

### Workflows

| Workflow | Inputs | What it does |
|---|---|---|
| `find-ideas` | topic?, count | strategist adds ideas (status new) with a hook and score |
| `plan-series` | series | strategist plans episodes as ideas in the series |
| `plan-calendar` | weeks | strategist turns ideas into videos with dates and releases per platform; writes `plans/<week>.md` |
| `write-hooks` | slug | strategist writes `hooks.md` (5 hooks, the pick first) for an idea or a video |
| `make-video` | title, format, seconds, notes?, source? | the whole pipeline: brief, script (humanized until `check-script` passes), storyboard, `voiceover`, `find-footage` (if keys), `render` (draft), `package-video`, `thumbnail`; status ready |
| `short-from-post` | url, seconds (30) | reads the post, writes a 9:16 short from its strongest point (facts only from the post), then as make-video |
| `write-script` | slug | scriptwriter: brief if missing, then script; `check-script` until it passes |
| `storyboard` | slug | director writes `scenes.json` |
| `package-video` | slug | packager: title and thumbnail variants, description, tags, chapters, `publish.md` |
| `repurpose` | slug | long video → 3 shorts: `transcribe` if needed, director picks moments, renders 9:16 cuts |
| `upload-youtube` | slug, privacy | uploads the latest final render with the YouTube MCP server's `upload_video` (a `publish` gate); sets the release uploaded |

### Actions (Node scripts, zero npm dependencies, run with the app's own Node)

| Action | Gate | Keys | Does |
|---|---|---|---|
| `check-tools` (quick) | – | – | ffmpeg (version, libass, whisper filter, GPU encoders that pass a test encode), Edge or Chrome, voice engines and voices, whisper model, which keys are set (names only) |
| `voice-sample` (quick) | – | – | a 4 s sample of a voice, for Brand kit |
| `check-script` (quick) | – | – | reads-human score, findings, spoken length vs target, hook in the first two lines |
| `voiceover` | – | – | per-sentence local TTS → `voice/voiceover.wav`, `voice/segments.json` (exact sentence timings, word timings where the engine gives them), captions (`.ass`, `.srt`, `words.json`) |
| `voiceover-cloud` | **money** "Make the voiceover with ElevenLabs" (cost per 1,000 characters) | `ELEVENLABS_API_KEY` (reserved) | same outputs from ElevenLabs, with its word timestamps |
| `transcribe` | – | – | ffmpeg's whisper filter on a file → timed captions; needs a ggml model the user downloads |
| `find-footage` | – | `PEXELS_API_KEY`, `PIXABAY_API_KEY` | per scene query: best clip or photo for the aspect, downloaded with credit and licence, `assets` rows, `scenes.json` filled |
| `find-music` | – | – | Openverse audio, CC0 and CC BY only (commercial use), downloaded with credit |
| `generate-image` | **money** "Make an AI image with your provider" ($0.04 per image) | `IMAGE_API_KEY` (reserved) | OpenAI-compatible images API |
| `search-media` | – | `PEXELS_API_KEY`, `PIXABAY_API_KEY` | library search: footage, photos (Pexels, Pixabay) or music (Openverse), with credits |
| `scan-media` | – | – | adds the user's own files in `media/uploads/` to Media |
| `preview-brand` | – | – | renders the intro, end screen and a still of each motion template in the brand |
| `render` | – | – | the edit: scenes → clips (footage cropped, photos with Ken Burns, motion scenes), xfade, voice, ducked music, captions burned, logo, intro and outro, loudnorm; queue lock; progress file; GPU encoder when it works |
| `thumbnail` | – | – | thumbnail variants from HTML templates (a frame grab or a stock photo behind), mobile readability score, phone-size preview |
| `sample-short` | – | – | the onboarding's first win, without an agent |
| `export` | – | – | `exports/<slug>/<platform>/`: the video, thumbnail, captions, title, description, tags, the posting checklist |
| `delete-video` | **delete** "Delete the video and its files" | – | removes the video folder, its rows and renders |
| `delete-render` | **delete** "Delete the render" | – | removes one render file and its row |

**MCP (optional):** `youtube`: a YouTube MCP server the user links; `tools: { upload_video: { gate: { kind: publish,
label: "Upload the video to YouTube" } } }`, and the read tools are `read`. Without it: export and the posting checklist.

### Keys (all optional)

`PEXELS_API_KEY`, `PIXABAY_API_KEY` (free), `ELEVENLABS_API_KEY` (reserved by `voiceover-cloud`), `IMAGE_API_KEY`
(reserved by `generate-image`), `IMAGE_API_URL` (not secret, default OpenAI's), `TTS_SERVER_URL` (not secret: a local
OpenAI-compatible TTS server such as Kokoro-FastAPI), `FFMPEG_PATH` (not secret, when ffmpeg isn't on PATH),
Tests point the scripts at the fake services with the environment variable `STUDIO_API_BASE` (not a declared key).

**Requirements:** `tools: [ffmpeg]`, `gpu: helps`, notes on the browser and voices. Edge isn't on PATH and the app's
`chrome` check doesn't count Edge, so the browser isn't declared: `check-tools` reports it.

**Parameters (taste, in `preferences.md`):** tone, pace, caption style, music level, default format, script length
for shorts.

### Dashboard layout notes

- Videos opens a workspace in place (state kept in App), not a route: the page's Back returns to the library.
- Calendar uses inline `style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}` (the kit's classes stop at 6).
- Previews use `fileUrl(path)` in `<video>`, `<img>` and `<audio>`.
- Deletes only go through the gated actions, never `deleteFile` or `deleteRecord`.
- Render progress: `useFiles('renders/jobs/*.json')` lists jobs, each row reads its file with `useJsonFile`; runs
  from `useActiveRuns()` say what's running; a stale heartbeat with no run means it stopped.

## Engines (technical design)

- **Browser (`lib/browser.mjs`):** finds Edge or Chrome (Program Files, LocalAppData, PATH; `chrome` on macOS and
  Linux), starts it headless with a temp profile and `--remote-debugging-port=0`, reads `DevToolsActivePort`, talks
  CDP over Node's global `WebSocket`. Cleans the profile with retries (Edge holds files a moment).
- **Motion (`lib/motion.mjs` + `templates/*.html` + `templates/motion.js`):** templates are HTML with a timeline
  runtime (`motion.js`: tweens with Motion Canvas's easings, spring, stagger, typewriter, word pops) exposing
  `window.__studio.seek(t)` and `duration`; CSS animations are seeked too (`getAnimations()`, pause, `currentTime`).
  Per frame: seek, `Page.captureScreenshot` (JPEG for opaque, PNG for alpha), pipe to ffmpeg `image2pipe`. Only
  motion scenes and overlays are browser-rendered; footage, captions and transitions are ffmpeg's.
- **Voice (`lib/tts.mjs`):** engines `kokoro` (sherpa-onnx's offline TTS CLI + a Kokoro model folder, or a local
  OpenAI-compatible server at `TTS_SERVER_URL`), `piper` (CLI + voice), `system` (Windows SAPI through PowerShell with
  word-boundary events; `say` on macOS; `espeak-ng` on Linux), `elevenlabs` (cloud, gated). Per sentence, so timings
  are exact; WAV durations read from headers.
- **Captions (`lib/captions.mjs`):** words → caption groups (fit by characters and lines, never across a sentence end:
  captacity's parser), SRT and ASS with styles (bold pop, clean, karaoke highlight, boxed) and `\k` / colour tags
  (stable-ts's ASS writer), safe areas per aspect.
- **Edit (`lib/edit.mjs`):** scene clips normalised to the canvas (scale + crop, fps, `yuv420p`), photos with
  zoompan, motion clips, then xfade chain, then audio: voice + music (`sidechaincompress` ducking, fades) + loudnorm
  -14 LUFS, captions burned with `subtitles` (cwd-relative paths, so no drive-colon escaping), logo `overlay`.
  `-progress pipe:1` → progress file. Encoder: `h264_nvenc`/`qsv`/`amf` only after a 1-frame test encode, else
  `libx264` (`veryfast` draft, `medium` final).
- **Queue (`lib/queue.mjs`):** `renders/.lock` with PID and heartbeat; stale when the PID is gone or the heartbeat is
  older than 30 s; jobs wait as `queued`.
- **Thumbnails (`lib/thumbnail.mjs`):** HTML templates at 1280×720 (or 1080×1920 covers); readability measured in the
  page (text box height at 320 px wide, contrast of text vs the pixels behind it, words, the timestamp corner).
- **Fake path:** `tools/test-sink.mjs` on 127.0.0.1:9621 fakes Pexels, Pixabay, Openverse and ElevenLabs with fixtures;
  `STUDIO_API_BASE` points the scripts at it.

## Sources (what we copy from where)

Clones are in `..\_sources\video-studio\<repo>\` (commits in `THIRD_PARTY.md`).

| Source (licence) | Copied into | What |
|---|---|---|
| blader/humanizer (MIT) | skills/humanizer | the 26 patterns, process, "when not to act"; adapted for spoken scripts (read-aloud pass, spoken numbers) |
| coreyhaines31/marketingskills (MIT) | skills/humanizer, hooks, video-script, content-calendar, video-ideas | `copywriting/references/ai-tells.md`, `social/references/short-form-video.md`, `ad-creative/references/hook-system.md`, `content-strategy` pillars and scoring, "claims must be supportable" |
| iart-ai/tiktok-video-skills (MIT) | skills/hooks, video-script, storyboard, motion-graphics | retention arc, hook grammar, safe areas; lower-third CSS; caption pop rules (unsourced stats removed) |
| iart-ai/youtube-video-skills (MIT) | skills/motion-graphics, publishing | intro and outro timing, end-screen map |
| digitalsamba/claude-code-video-toolkit (MIT) | skills/video-script, titles-thumbnails, publishing, content-calendar | `docs/timing.md` speaking rates and word budgets, `commands/thumbnail.md`, `commands/publish.md` chapters, `docs/qc.md` loudness, `docs/series.md` |
| bangtutorial/bang-motion (MIT) | skills/motion-graphics, storyboard | the anti-slide laws, "deterministic or dead", the checklist, `anti-ppt.md` (translated; no GSAP) |
| anthropics/knowledge-work-plugins (Apache-2.0; brand-voice is MIT) | skills/content-calendar, brand-voice | `marketing/skills/campaign-plan` calendar; `partner-built/brand-voice` enforcement and guideline template |
| ShortGPT (MIT) | skills/storyboard | visual search query rules (`editing_generate_videos.yaml`) |
| harry0703/MoneyPrinterTurbo (MIT) | lib/stock.mjs, skills/storyboard | Pexels / Pixabay search and rendition choice; search-term prompt rules |
| motion-canvas/motion-canvas (MIT) | templates/motion.js | easing (timing) functions and spring |
| jianfch/stable-ts (MIT) | lib/captions.mjs | ASS writer, word-level `\k` and colour highlight tags |
| unconv/captacity (MIT) | lib/captions.mjs | caption grouping (fit function, no partial sentences) |
| mifi/editly (MIT) | lib/edit.mjs | audio mixing approach (amix weights, normalisation) |
| tungs/timesnap (BSD-3) | – (reference) | the seek-per-frame capture idea; our seek is our own timeline |
| francozanardi/pycaps (MIT) | – (reference) | caption looks; not copied |

**Used as external programs only (never bundled):** ffmpeg (LGPL/GPL builds), Edge or Chrome, Kokoro through
sherpa-onnx (Apache-2.0, but its espeak-ng parts are GPL-3) or Kokoro-FastAPI (Apache-2.0, espeak inside), Piper
(MIT binaries archived; the maintained piper1 is GPL-3), whisper.cpp through ffmpeg's filter (MIT) and its ggml
models (MIT).

**Not bundled:** Remotion (its own licence; installed by the user since 0.3.0). **Not used:** GSAP (its own licence; bang-motion's starters need it), Revideo and Motion
Canvas runtimes (MIT, but they need a Vite + Puppeteer toolchain that can't ship in a .dsuite; their easing code is
copied instead), edge-tts (LGPL, and an unofficial online service), MoneyPrinterTurbo's and ShortGPT's bundled fonts,
songs and images (unclear or proprietary).

## Tasks

Phase 1 (research and plan)
- [x] Read the rules, AUTHORING, DESIGN, manifest, examples
- [x] Clone sources, check licences, survey skills and code
- [x] PLAN.md, DECISIONS.md, STATUS.md, sources table
- [x] Spikes: CDP frame capture (ms per frame at 16:9 and 9:16, same frame twice → same pixels), Windows voice with
  word timings, ffmpeg edit with xfade, ducking, captions and progress

Phase 2 (build, once the kit is READY)
- [x] `halfdesk new`; move spike code into `suite/scripts/lib/`
- [x] `suite.yaml`: collections, bundle, workflows, actions, gates, keys, requirements, parameters, outputs
- [x] AGENTS.md (SOP), 4 agents, 10 skills (copied and adapted, with attribution)
- [x] Scripts: check-tools, voice-sample, check-script, voiceover, voiceover-cloud, transcribe, find-footage,
  find-music, search-media, scan-media, generate-image, preview-brand, render, thumbnail, sample-short, export,
  delete-video, delete-render
- [x] Motion templates: title card, kinetic words, lower third, quote, list, stat callout, intro, outro, end screen,
  caption overlay
- [x] Test sink with fixtures; `.gitignore` for media
- [x] Demo data: a realistic channel with ideas, series, videos at every stage, releases, assets, renders and
  thumbnails (small media made by our own pipeline)
- [x] Dashboard: App, Studio (+ onboarding), Ideas, Calendar, Videos (+ workspace), Media, Renders, Brand kit,
  Setup, Activity; components (Status, Waiting, StageBar, VideoPlayer, CalendarGrid, ProgressRow)
- [x] `halfdesk validate` green

Phase 3 (prove it)
- [x] Screenshots of every page and the onboarding, light and dark, 1024 / 1280 / 1920, demo and empty; review against
  DESIGN.md
- [x] Test instance import: Setup and Connect show only real blockers; onboarding works
- [x] A real end-to-end run on the free path with Codex or OpenCode (short prompt), gates held (partial: see STATUS.md)
- [x] THIRD_PARTY.md, README.md, `.dsuite` packed; final report to the orchestrator
