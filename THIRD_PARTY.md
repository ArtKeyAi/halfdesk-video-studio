# Third-party code and text

Video Studio (Apache-2.0) copies and adapts code and text from the permissively licensed projects below. Each one's
original licence text is in `third_party/<repo>/LICENSE` (the suite carries the same files in `suite/third_party/`).
Clones were taken on 2026-12-01 with `--depth 1`; the commits are listed below and in `SOURCES.md`.

| Repo | Commit | Licence | Copyright line | Licence text |
|---|---|---|---|---|
| https://github.com/motion-canvas/motion-canvas | `7b91435c301d530351dcf5ebb91dd139c002e405` | MIT | Copyright (c) 2022 motion-canvas | `third_party/motion-canvas/LICENSE` |
| https://github.com/jianfch/stable-ts | `e312072cc024ae9fceb25b057d7d18524873a02b` | MIT | Copyright (c) 2022 jian | `third_party/stable-ts/LICENSE` |
| https://github.com/unconv/captacity | `b2f2916d2c0991a2ae8253182009d3322eacaefa` | MIT | Copyright 2024 Unconventional Coding | `third_party/captacity/LICENSE` |
| https://github.com/harry0703/MoneyPrinterTurbo | `7248b48f4ce89b1601f5aedc07b629792e0d5087` | MIT | Copyright (c) 2024 Harry | `third_party/MoneyPrinterTurbo/LICENSE` |
| https://github.com/mifi/editly | `dc46674052eacd15ef6e0f563a58eb378b3804ad` | MIT | Copyright (c) 2020 Mikael Finstad | `third_party/editly/LICENSE` |
| https://github.com/coreyhaines31/marketingskills | `68882ca594fc09dccb6385118df4b06ded66a26e` | MIT | Copyright (c) 2025 Corey Haines | `third_party/marketingskills/LICENSE` |
| https://github.com/blader/humanizer | `a32f24407364c74c812b43c15926d638bee1e072` | MIT | Copyright (c) 2025 Siqi Chen | `third_party/humanizer/LICENSE` |
| https://github.com/bangtutorial/bang-motion | `c1aa65e921c970d858705fcb4a53a8294d1a4131` | MIT | Copyright (c) 2026 Bang Tutorial | `third_party/bang-motion/LICENSE` |
| https://github.com/iart-ai/tiktok-video-skills | `88e7152fc2710fa16852d013959cfd988a8adc8b` | MIT | Copyright (c) 2026 iart.ai | `third_party/tiktok-video-skills/LICENSE` |
| https://github.com/iart-ai/youtube-video-skills | `7838388571a3a6301bf5633e91941f9dfed0abfd` | MIT | Copyright (c) 2026 iart.ai | `third_party/youtube-video-skills/LICENSE` |
| https://github.com/digitalsamba/claude-code-video-toolkit | `93aa0d08b150b9e271da66d66ea7f294898c7201` | MIT | Copyright (c) 2024 Digital Samba | `third_party/claude-code-video-toolkit/LICENSE` |
| https://github.com/RayVentura/ShortGPT | `3df4e0f7a422bf7386565d498bf4521a2544c614` | MIT | Copyright (c) 2024 Ray Ventura | `third_party/ShortGPT/LICENSE` |
| https://github.com/anthropics/knowledge-work-plugins (`marketing/`) | `0f9465302d18cc503f46846404d270678dc2e971` | Apache-2.0 | (none named; no NOTICE file) | `third_party/knowledge-work-plugins-marketing/LICENSE` |
| https://github.com/anthropics/knowledge-work-plugins (`partner-built/brand-voice/`) | `0f9465302d18cc503f46846404d270678dc2e971` | MIT | Copyright (c) 2025 Tribe AI | `third_party/knowledge-work-plugins-brand-voice/LICENSE` |
| https://github.com/liamrjohnston/remotion-motion-graphics-skill | `b860c7921f2220b9e2a84e815ba0ae7b10858f08` | MIT | Copyright (c) 2026 Promptible | `third_party/remotion-motion-graphics-skill/LICENSE` |
| https://github.com/LottieFiles/motion-design-skill | copied 2026-09-28 | MIT | Copyright (c) 2025 LottieFiles | `skills/motion-design/LICENSE` |

## What was copied, and what changed

### Code (`suite/scripts/`)

| Repo | From | Into | What changed |
|---|---|---|---|
| motion-canvas | `packages/core/src/tweening/timingFunctions.ts` (the easing functions, from easings.net) | `scripts/templates/motion.js` | Ported from TypeScript to plain functions of one value (0..1); the `from`/`to` mapping dropped; bounce, back and elastic defaults kept |
| stable-ts | `stable_whisper/text_output.py` (`sec2srt`, `sec2ass`, the ASS header and style, `to_ass_word_level_segments` with `\k`/`\kf` and the per-word colour tag) | `scripts/lib/captions.mjs` | Ported from Python to JavaScript; styles sized to the frame; four caption looks (pop, clean, karaoke, boxed); line breaking added |
| captacity | `captacity/segment_parser.py` (`parse`, `has_partial_sentence`) | `scripts/lib/captions.mjs` (`groupWords`) | Ported to JavaScript; the fit function is words and characters per style; captions hold until the next one when the gap is short |
| MoneyPrinterTurbo | `app/services/material.py` (`search_videos_pexels`, `search_videos_pixabay`, `_matches_video_aspect`, the rendition choice, the 401/429 handling) | `scripts/lib/stock.mjs` | Ported to JavaScript with `fetch`; photos and Openverse audio added; no spoofed browser User-Agent; credits kept per item |
| editly | `src/audio.ts` (amix with weights, then normalisation) | `scripts/lib/edit.mjs` | The approach only: voice and a music bed mixed with `amix`, with sidechain ducking and `loudnorm` to -14 LUFS instead of `dynaudnorm` |
| marketingskills | `skills/copywriting/references/ai-tells.md` (the bans and caps) | `scripts/lib/readshuman.mjs` | The phrase and word lists and their ban/cap split, turned into checks with weights; adapted for spoken scripts |
| humanizer | `SKILL.md` (the pattern list) | `scripts/lib/readshuman.mjs` | The patterns that a script can show, as checks; the hook exception added |
| bang-motion | `SKILL.md` (the laws: one continuous scene, deterministic or dead) | `scripts/templates/scenes.js` (rules in the header) | Translated from Indonesian; applied to HTML templates with a seekable timeline; no GSAP |

### Skills (`suite/skills/`)

| Repo | Path | Licence | Copyright | Went into | What changed |
|---|---|---|---|---|---|
| github.com/coreyhaines31/marketingskills | `skills/content-strategy/SKILL.md` | MIT | Copyright (c) 2025 Corey Haines | video-ideas, content-calendar, titles-thumbnails | Adapted from blog and SEO content to a video channel: pillars, searchable vs shareable, information-gain gate, scoring weights (factors renamed), 60/30/10, "write ten titles", create once distribute twice. Trimmed; backlink multiples, Facebook reach and effort-share figures removed |
| github.com/coreyhaines31/marketingskills | `skills/social/SKILL.md` | MIT | Copyright (c) 2025 Corey Haines | video-ideas, content-calendar, hooks (library), publishing | Trimmed: pillar questions, content atoms, repurposing workflow, weekly planning, batching, hook formulas, standalone captions. Posting frequencies, the caption watch-time figure and tool names removed |
| github.com/coreyhaines31/marketingskills | `skills/social/references/short-form-video.md` | MIT | Copyright (c) 2025 Corey Haines | hooks (library), video-script (structures), content-calendar | Trimmed; hook library marked "experience only" where first person; posting times, view floors and completion thresholds removed |
| github.com/coreyhaines31/marketingskills | `skills/ad-creative/references/hook-system.md` | MIT | Copyright (c) 2025 Corey Haines | hooks | Adapted from paid ads to organic video: three-part hook, no-duplication rule, opening moves, on-ramp rule, grounding rules; ad funnel metrics rewritten as a retention reading |
| github.com/coreyhaines31/marketingskills | `skills/copywriting/SKILL.md` | MIT | Copyright (c) 2025 Corey Haines | video-script | "Claims must be supportable" and its unlock path adapted to spoken scripts; `[NEED: ...]` renamed `[needs source]` and moved to its own line |
| github.com/coreyhaines31/marketingskills | `skills/copywriting/references/ai-tells.md` | MIT | Copyright (c) 2025 Corey Haines | humanizer (section G), video-script | Structural tells, openers and closers, second-generation tells, rewrite rules, "never invent experience"; adapted to spoken scripts; examples rewritten. The file credits Wikipedia's "Signs of AI writing" and Profound's skills-marketing-library (MIT) |
| github.com/coreyhaines31/marketingskills | `skills/social/references/platform-limits.md` | MIT | Copyright (c) 2025 Corey Haines | publishing, titles-thumbnails | Title, description, caption and hashtag limits for YouTube, TikTok, Reels, LinkedIn and X, each marked "check at posting time"; other platforms dropped; the "fewer hashtags outperform" claim removed |
| github.com/iart-ai/tiktok-video-skills | `skills/short-form-video/SKILL.md` | MIT | Copyright (c) 2026 iart.ai | hooks, video-script, storyboard, motion-graphics, video-ideas, publishing | Retention contract, arc, hook grammar, pattern interrupts, loops, safe areas, four to seven words per caption line. Unsourced statistics removed (87%, the view-through figures, 85% muted, 58% vs 41%, 300%); Remotion code removed |
| github.com/iart-ai/tiktok-video-skills | `skills/short-form-video/references/retention-pacing.md` | MIT | Copyright (c) 2026 iart.ai | hooks (§3 library, §4 drop-off reading), motion-graphics (§5 safe zones) | Remotion code and batch scripts removed; the view-through target removed; promotional footer dropped |
| github.com/iart-ai/tiktok-video-skills | `skills/lower-thirds/SKILL.md` | MIT | Copyright (c) 2026 iart.ai | motion-graphics | Anatomy, hierarchy, enter, dwell and exit, safe placement; CSS and Remotion code removed; adapted to the template's `name` and `role` props |
| github.com/iart-ai/tiktok-video-skills | `skills/caption-animation/SKILL.md` | MIT | Copyright (c) 2026 iart.ai | motion-graphics, publishing | Pages of one to four words, active-word highlight, readability first, burn-in vs sidecar; transcription pipeline and code removed (the engine times captions) |
| github.com/iart-ai/youtube-video-skills | `skills/youtube-intro-outro/SKILL.md` | MIT | Copyright (c) 2026 iart.ai | motion-graphics, hooks | Intro of 3 to 5 seconds, end-screen rules; Remotion code removed; "measurable drop-off" and "highest-CTR layout" claims removed |
| github.com/iart-ai/youtube-video-skills | `skills/youtube-intro-outro/references/intro-outro.md` | MIT | Copyright (c) 2026 iart.ai | motion-graphics (safe areas, end-screen map), storyboard, publishing | Timing table, end-screen map, Shorts note; removed GSAP code and Remotion code |
| github.com/anthropics/knowledge-work-plugins | `marketing/skills/campaign-plan/SKILL.md` | Apache-2.0 | None named (placeholder only); no NOTICE | content-calendar | Adapted (stated in the skill): calendar planning process, 20% open slots, week table with dependencies; budget, paid channels, metrics and connector placeholders not used |
| github.com/anthropics/knowledge-work-plugins | `partner-built/brand-voice/skills/brand-voice-enforcement/SKILL.md` | MIT | Copyright (c) 2025 Tribe AI | brand-voice | Enforcement workflow and conflict handling; plugin commands, settings file and connector steps removed |
| github.com/anthropics/knowledge-work-plugins | `partner-built/brand-voice/skills/brand-voice-enforcement/references/voice-constant-tone-flexes.md` | MIT | Copyright (c) 2025 Tribe AI | brand-voice | Voice constant and tone flexes, three tone dials, common mistakes; the tone-by-context matrix rewritten for video contexts |
| github.com/anthropics/knowledge-work-plugins | `partner-built/brand-voice/skills/guideline-generation/SKILL.md` | MIT | Copyright (c) 2025 Tribe AI | brand-voice | Generation workflow, confidence levels, open questions with recommendations, privacy; Notion, Gong, Granola and other connector steps removed; sources limited to the user's samples |
| github.com/anthropics/knowledge-work-plugins | `partner-built/brand-voice/skills/guideline-generation/references/guideline-template.md` | MIT | Copyright (c) 2025 Tribe AI | brand-voice (`references/voice-guide-template.md`) | Trimmed; sales contexts replaced with video contexts; competitive positioning, objection handling and transcript metadata removed |
| github.com/digitalsamba/claude-code-video-toolkit | `docs/timing.md` | MIT | Copyright (c) 2024 Digital Samba | video-script | Speaking-rate tiers, word budgets, counting words as spoken, pause cost, TTS drift; tool commands removed; "a fifth longer" made qualitative |
| github.com/digitalsamba/claude-code-video-toolkit | `docs/series.md` | MIT | Copyright (c) 2024 Digital Samba | content-calendar | Series bible, reusable library, approvals stay with people, pilot the first episode; hub-folder and script mechanics removed |
| github.com/digitalsamba/claude-code-video-toolkit | `.claude/skills/video-design/SKILL.md` | MIT | Copyright (c) 2024 Digital Samba | storyboard, motion-graphics | Colour follows the story, one dominant thing, cuts between acts, two-line titles, phone text floor; Remotion component names removed. It credits taste-skill by Leonxlnx (MIT) for parts of these rules |
| github.com/digitalsamba/claude-code-video-toolkit | `.claude/commands/thumbnail.md` | MIT | Copyright (c) 2024 Digital Samba | titles-thumbnails, publishing | Thumbnail text rules and layout; one to three words adapted to one to four; image-generation steps removed |
| github.com/digitalsamba/claude-code-video-toolkit | `.claude/commands/publish.md` | MIT | Copyright (c) 2024 Digital Samba | publishing, titles-thumbnails | Metadata fields, description order, tags, private by default, disclosure, Shorts and related videos; OAuth and upload-tool steps replaced by the studio's export and gated upload; chapters written `00:00` (source `0:00`) |
| github.com/digitalsamba/claude-code-video-toolkit | `docs/qc.md` | MIT | Copyright (c) 2024 Digital Samba | publishing, titles-thumbnails | -14 LUFS and -1 dBTP, quiet renders not turned up, frame 0 as the vertical cover; QC tool commands removed |
| github.com/digitalsamba/claude-code-video-toolkit | `docs/youtube-upload.md` | MIT | Copyright (c) 2024 Digital Samba | publishing, video-script | Chapter rules (first at 0:00, three or more, 10 seconds each), what becomes a Short, caption files |
| github.com/digitalsamba/claude-code-video-toolkit | `docs/repurposing.md` | MIT | Copyright (c) 2024 Digital Samba | publishing | Shorts and Reels up to 3 minutes, TikTok up to 10 |
| github.com/blader/humanizer | `SKILL.md` | MIT | Copyright (c) 2025 Siqi Chen | humanizer | Patterns §1 to §18 and §22 to §26 kept with their numbers, process, voice, "when not to act"; section D (bold, headings, curly quotes) dropped; adapted to spoken scripts (read-aloud pass, breath, contractions, spoken numbers, hook exception); "add a detail you know" limited to the user's sources; examples shortened. Keeps its credit to Wikipedia's "Signs of AI writing" (WikiProject AI Cleanup) and the arXiv paper it cites |
| github.com/bangtutorial/bang-motion | `references/explainer.md` | MIT | Copyright (c) 2026 Bang Tutorial | video-script, storyboard, motion-graphics | Translated from Indonesian: "Fakta" (no unverified numbers), "Entitas yang disebut WAJIB tampil" (named entities on screen), the explainer skeleton, numbers written as words, minimum text sizes; GSAP code, starter files and image-service steps removed |
| github.com/bangtutorial/bang-motion | `references/anti-ppt.md` | MIT | Copyright (c) 2026 Bang Tutorial | storyboard (`references/anti-slideshow.md`), motion-graphics | Translated from Indonesian; the portable principles, explainer failure table and taste check kept; removed GSAP code, camera-rig and starter instructions |
| github.com/bangtutorial/bang-motion | `SKILL.md` | MIT | Copyright (c) 2026 Bang Tutorial | motion-graphics, storyboard | Translated from Indonesian: laws #1 to #4 and the structural bans, adapted to picking templates; removed GSAP, Three.js and After Effects bridge material |
| github.com/RayVentura/ShortGPT | `shortGPT/prompt_templates/editing_generate_videos.yaml` | MIT | Copyright (c) 2024 Ray Ventura | storyboard | Query rules and good and bad examples; three alternatives per 4 to 5 second segment changed to one query of one to three words per scene |
| github.com/RayVentura/ShortGPT | `shortGPT/prompt_templates/yt_title_description.yaml` | MIT | Copyright (c) 2024 Ray Ventura | titles-thumbnails (reference) | Shorts title under 80 characters, about ten words; emoji allowance not kept |
| github.com/harry0703/MoneyPrinterTurbo | `app/services/llm.py` (`generate_terms`, about lines 1112 to 1205) | MIT | Copyright (c) 2024 Harry | storyboard | Search-term rules (one to three words, main subject, English, script order, no abstract or repeated scenes, cover beginning, middle and end); the Chinese-language rule translated; no code copied |
| github.com/liamrjohnston/remotion-motion-graphics-skill | `skills/cinematic-camera/`, `article-highlights/`, `terminal-inserts/` (`SKILL.md`) | MIT | Copyright (c) 2026 Promptible | cinematic-camera, article-highlights, terminal-inserts | Intake questions, reference galleries, example clips and card styling removed; rewritten for the studio's kit and look |
| github.com/LottieFiles/motion-design-skill | `director/`, `patterns/`, `reference/` | MIT | Copyright (c) 2025 LottieFiles | motion-design | Reference files copied unchanged; `SKILL.md` is the studio's guide to them |

The suite's own `drafts/SCENES-FORMAT.md` is copied unchanged into `storyboard/references/scenes-format.md`.

### Notes on the skills

- **Apache-2.0 (campaign-plan):** redistribution needs the licence text and a statement that the file
  was changed; content-calendar says "adapted" and names the file. The LICENSE names no copyright
  holder and there is no NOTICE file, so there is no notice line to carry. The repo's root `LICENSE`
  has about ten lines of unrelated text appended after the Apache terms; `marketing/LICENSE` is clean.
- **Wikipedia:** the humanizer's and ai-tells' patterns credit Wikipedia's "Signs of AI writing"
  (Wikipedia text is CC BY-SA). Both sources say they describe the patterns in their own words, and the
  skills here paraphrase those MIT files, not Wikipedia; the credit is kept.
- **Nested credits kept:** taste-skill (MIT, via video-design) and Profound's skills-marketing-library
  (MIT, via ai-tells).
- **Not copied:** the brand-voice before-and-after examples (their figures are invented),
  `confidence-scoring.md`, all code (Remotion, GSAP, Three.js, CSS), promotional footers.

## Used as external programs, never bundled

ffmpeg (LGPL/GPL builds, installed by the user, for example with `winget install Gyan.FFmpeg`), Microsoft Edge or
Google Chrome (already installed), and, when the user installs them, Kokoro through sherpa-onnx (Apache-2.0; its
espeak-ng parts are GPL-3), Kokoro-FastAPI (Apache-2.0), Piper, whisper.cpp through ffmpeg's `whisper` filter (MIT)
with its ggml models (MIT). The optional YouTube upload is any MCP server the user links (for example
anwerj/youtube-uploader-mcp, MIT); nothing of it is copied.

Remotion (its own licence: free for individuals, non-profits and companies of up to three people, paid above that) and its
packages, React, three.js, Rough.js and the Archivo and JetBrains Mono fonts (OFL) are installed by the user with Install
Remotion, on their computer only; `suite/remotion/engine.json` lists them. Remotion's agent skills
(github.com/remotion-dev/skills, no licence file) are fetched by Remotion's own command in the same step. Neither is in the
suite. `suite/remotion/src/` and `public/sfx/` are ArtKey AI's own.

## Referenced, not copied

tungs/timesnap (BSD-3-Clause): the idea of seeking each frame before capturing it. redotvideo/revideo and
motion-canvas's runtime (MIT): considered and not used (see `DECISIONS.md`). francozanardi/pycaps (MIT): caption looks,
for reference.
