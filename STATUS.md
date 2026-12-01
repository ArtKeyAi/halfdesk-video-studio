# Status

**Phase 1 (research and plan), 2026-12-01 21:55.** Rules, AUTHORING, DESIGN, the manifest and examples read; 17
permissive sources cloned to `..\_sources\video-studio\` and surveyed; `PLAN.md` (product, pages, data, workflows,
actions, gates, keys, onboarding, engines, sources, tasks) and `DECISIONS.md` written. Now: spikes of the riskiest
engine parts (browser frame capture, Windows voice timings, the ffmpeg edit) in `spikes/`. Next: Phase 2 once the dev
kit is READY. Blockers: none.

## App issues

- The `chrome` requirement only finds Google Chrome, not Edge (which every Windows has), so a suite that renders with
  "a Chromium browser" can't declare it without a false blocker. Worked around: not declared; `check-tools` reports it.
