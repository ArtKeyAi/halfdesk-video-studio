# Status

**0.4.0, choosing the ElevenLabs voice and model, 2026-12-24 (same branch, not pushed or published).** Eleven v4 is the default;
Brand kit offers Eleven v3, Multilingual v2 and Flash v2.5 too, each with its price. A voice picker lists the person's own voices
and the library's popular ones, with samples to play, search, and a voice ID to paste. A video can have its own voice and
model, picked with its hook or on the Storyboard tab. The fallback voice changed from Rachel, which ElevenLabs stops on
December 31, 2026, to Elara. The price shown was $0.30 per 1,000 characters; it's $0.08. Refusals (no permission, free plan,
unknown or retired voice, no credits) say what to do.

Checked: `validate` 0 errors, 0 warnings; 30 tests pass. Against the local fake: loading voices, the default voice, one by name on
v3, a video keeping its own voice, the Text to Dialogue route, and each refusal. In the dev page: the picker before and after
loading, playing real public samples, search, picking and saving, the two per-video places, and the approval card (not approved).
Not tested: a real ElevenLabs request with a key, for speech or for the voice list.

**0.3.0, voice, look and Remotion, 2026-12-24 (branch `remotion-editorial-voice`, not pushed or published).** ElevenLabs reads
every script in one take whenever it's connected (`choose-voice`), with the Brand kit's voice ID, model and pronunciations.
Remotion draws a white editorial look with real pages and screens; Install Remotion puts it and its 14 official skills on the
computer, and an `animator` writes a video's own scenes with them. Public pages are captured without the person's browser.
Make video stops once for the script and five hooks; picking one runs `build-video` with one review and one round of fixes;
`revise-video` makes a change asked for in plain words. Captions are burned per platform at export. Fixed: Edge "exited at
start (code 0)", a captions file missing most sentences, an empty first frame, missing footage that nobody mentioned, and the
logo switch that did nothing.

Checked: `validate` (dev kit 0.1.3) 0 errors, 0 warnings; 25 tests pass; the kit type-checks. A clean Remotion install in an
empty studio took 19 s with a warm npm cache. A 48 s Blender Anything short rendered in 48 s with a hand-written hook, nothing
standing still. 16:9 and 1:1 stills, and the same short at 1080×1920, drawn inside Electron 45, as the app runs actions. Sample short with and without Remotion. Exports for Shorts,
TikTok and Reels, with captions on all but TikTok. Studio, Videos, Brand kit, Setup and New video looked at in the dev page, on
demo data; empty and extreme data open without errors.

Not tested: ElevenLabs for real (only against the local fake; it costs credits); the new workflows run by real agents end to
end; the installed app; macOS and Linux.

**0.2.1, Brave, 2026-12-14.** Halfdesk's browser extension now works in Brave too, so the browser text says
Chrome, Edge or Brave. The renderer (`scripts/lib/browser.mjs`) finds Brave on Windows and Linux as well as macOS,
after Edge and Chrome, and Setup names it; the Setup page offers Brave's download too. Checked: a headless Brave on
this PC drew a test page through `launch()` (its own throwaway profile). New `tests/browser.test.ts`. `validate`
(app kit) clean, typecheck clean, 11 tests pass.

**0.2.0, the browser and TinyFish as helpers, 2026-12-11.** Optional `browser:` (`vision`) and TinyFish
(`services` by sign-in, `mcp` with read and gated tools), each a `recommended: false` feature. New: the `researcher` subagent and
`web-research` skill, `research.md` per video, workflows Research a topic, Research in your browser and Capture
screenshots, the `add-screenshot` action (Media row with the page's link and capture time, fills storyboard scenes),
and a `screenshot` scene kind rendered whole over a blur. Make video researches without the browser and uses it only
for "Pages to show"; Find ideas only with "Read my YouTube Studio". Dashboard: research on the Script tab, screenshots
on the Media tab and in the library, quiet tips. `validate` (today's CLI) 0 errors, 0 warnings; type check and 10
tests pass; `add-screenshot` ran on dev data; screenshots of the Media, Script and Storyboard tabs and Ideas look
right. Not tried: a real browser or TinyFish run (the main session's live check).

**0.2.0, M11's setup format, 2026-12-10.** The app's setup chat sets the studio up: `profile`, four features
(ElevenLabs voices, YouTube upload, AI images, free stock), the services in the catalog's key names, three questions
and the sample short as the first win. The studio's onboarding is gone; the Studio page shows `<SetupChecklist/>`,
and the Setup page's services open the app's setup. Scripts reach services through `scripts/lib/services.mjs`.
`halfdesk validate` (M11 kit) has 0 errors and 0 warnings, the type check and tests pass, and screenshots of Studio
and Setup look right. Not tried in the app: MCP sign-in, the just-in-time waits, or any real key.

**Phase 3 done, 2026-12-02 03:45.** `halfdesk validate` is green (0 errors, 0 warnings) on the restaged CLI
(`31d2…`), and `video-studio-0.1.0.dsuite` is packed (105 files, 260 KB, no data). Screenshots: `screenshots/matrix/`
(every page, light and dark, at 1024, 1280 and 1920: 54 shots, no dashboard errors), `screenshots/` (worst and empty
data), `screenshots/instance/` (the test app). Test app: the `.dsuite` imported with no agent (all 105 hashes match),
Setup showed no blockers, and the five-step onboarding worked end to end. `check-tools` and `sample-short` ran inside the
app's own runtime (Electron-as-Node, with NVENC): a 20 s short in about 30 s. Real agent run: Codex started Make video
from the dashboard, planned the video and wrote its row, then waited at Manual mode's permission prompt to run a
read-only command; I'm not allowed to approve an agent's permission request, so I stopped the run there. The `money`
gate held: Studio voice waited, with its price on the studio's cost card, and was never approved. Blockers: none.

## Not tested, and why

- A full agent-made video: Manual mode asks before each command Codex runs, and only a person may allow it (or choose
  Auto mode). Everything after the agent (voice, footage, render, thumbnails, export) is tested as actions.
- Kokoro (sherpa-onnx), Piper and a local voice server: not installed here; the system voice is tested.
- Transcription (ffmpeg's whisper filter): no ggml model downloaded; the Windows model-path escaping is untested.
- ElevenLabs, the images API, Pexels and Pixabay: only against the fake sink (no real keys may be used); Openverse is
  tested for real.
- The YouTube MCP upload: no server linked; its gate is declared, not exercised.
- macOS and Linux paths (say, espeak-ng, Chrome discovery).

## App issues

- Every run and tracked action of a suite with `browser:` waits for the browser at its start until it's connected
  or the person picks "Run without it" (the requirement is marked required), though the studio uses the browser only
  when asked. Reported by the main session; not worked around (decision 22).
- The `chrome` requirement only finds Google Chrome, not Edge (which every Windows has), so a suite that renders with
  "a Chromium browser" can't declare it without a false blocker. Worked around: not declared; `check-tools` reports it.
- The import review counts library modules a suite's actions import (`scripts/lib/*.mjs`) as "scripts without an
  action" and "found, not declared" (16 here), which reads as a risk.
- In the test app, files created after a dashboard page mounted (progress files, a new render) weren't pushed to
  `useFiles`/`useJsonFile` until the page remounted; `dev` pushes them. Worked around: lists refresh when a run starts
  or ends and every 1.5 s while one runs.
- `halfdesk screenshot` can't reach a state behind a click and skips hidden pages. Worked around for review with
  `REVIEW` in `components/studio.tsx` (null in the suite).
- Under memory pressure, `screenshot` sometimes says "The dashboard never got ready", and the type check once failed
  with "cannot allocate memory". Retrying one at a time works.
- `halfdesk screenshot` (0.1.3) fails with "The browser stopped as it started (exit code 0)": Edge's starter hands over to the
  real browser and exits 0. The studio's own launcher now treats only a non-zero code as a crash; the CLI needs the same.
