# Status

**Phase 1 (research and plan), 2026-12-01 22:10.** Rules, AUTHORING, DESIGN, the manifest and examples read; 17
permissive sources cloned to `..\_sources\video-studio\` and surveyed; `PLAN.md`, `DECISIONS.md` and `SOURCES.md`
written. Spikes in `spikes/` pass: Edge frame capture over CDP (about 45 ms per 1080p frame, the same frame twice is
byte-identical), the Windows voice with word timings that match the audio's pauses, and the ffmpeg edit (xfade,
ducked music, libass captions, logo, loudnorm; 14 s of 1080×1920 in 4 s with NVENC). Now: drafting skills, agents
and motion templates in `drafts/` (structure-free). Next: Phase 2 once the dev kit is READY. Blockers: none.

## App issues

- The `chrome` requirement only finds Google Chrome, not Edge (which every Windows has), so a suite that renders with
  "a Chromium browser" can't declare it without a false blocker. Worked around: not declared; `check-tools` reports it.
