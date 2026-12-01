# Status

**Phase 2 (build) nearly done, Phase 3 starting, 2026-12-01 23:30.** The project is on the dev-kit template (suite in
`suite/`), and `dashagent validate` is green. Built: `suite.yaml` (7 collections, the `videos` bundle, 11 workflows,
17 actions with `money`, `publish` (YouTube MCP) and `delete` gates), the SOP, 4 agents, 10 skills (copied and
adapted, logged in `THIRD_PARTY.md`), the engine (Edge frame capture, motion templates, local voices with word
timings, captions, the ffmpeg edit with GPU encoding, stock, music, thumbnails with a phone-readability score, export),
the demo channel (`tools/make-demo.mjs`), the fake outside services (`tools/test-sink.mjs`), and the dashboard (Studio
with onboarding, Ideas, Videos with the video workspace, Renders, Activity; Calendar, Media, Brand kit and Setup by a
subagent, in progress). Proven headless: sample short, voiceover, render (with footage and music from the fake),
stock and music search, cloud voice, thumbnails, preview brand. Next: finish the screenshot matrix, the test-instance
import (the shared app's lock is held by SEO Studio), one real agent run, pack. Blockers: none.

## App issues

- The `chrome` requirement only finds Google Chrome, not Edge (which every Windows has), so a suite that renders with
  "a Chromium browser" can't declare it without a false blocker. Worked around: not declared; `check-tools` reports it.
- `dashagent screenshot` can't reach a state behind a click (a row's detail view) and skips hidden pages. Worked
  around for review only with a constant (`REVIEW` in `components/studio.tsx`, always null in the suite).
- Dev kit under memory pressure: `screenshot` sometimes says "The dashboard never got ready", and the type check once
  failed with "cannot allocate memory" while many sessions ran Edge at once. Retrying one at a time works.
