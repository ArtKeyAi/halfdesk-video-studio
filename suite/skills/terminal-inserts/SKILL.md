---
name: terminal-inserts
description: Use when a video shows a command line, an install, an agent's run or a log, so it reads as a real terminal and is clear in two seconds on a phone.
---

# Terminal inserts

The `terminal` template (props `command`, `output`) draws the simple case. Write one by hand when the run is the story.
Read `remotion` first.

- **The real command and the real answer,** from the user's notes, the docs or a run they did. Never invent a feature, a
  version or a passing test. If the output isn't known, show the command alone.
- **One idea.** The command, one state, one result. Cut the log to the lines that carry it; a wall of code is texture,
  not information.
- **It looks like a terminal:** a dark, flat surface, one monospaced face, a prompt (`$` or a path and `$`), a block
  cursor, text that flows. Rows can start with a mark and end with a tick. No checklists, cards, pills, badges or emoji
  inside it. No window dots needed.
- **Quiet colour:** off-white and grey text, one muted accent. No neon green, no glow, no scan lines.
- **Typing** about one frame a character, slower for a short command; output lines 6 to 12 frames apart; the `typing`
  sound under it, `success` or `chime` on the result.
- **Size:** the command must read on a phone. Break a long one at a space and indent it.
- The page around it stays white: a terminal is the one dark thing in the look.

## Sources

Adapted from liamrjohnston/remotion-motion-graphics-skill, `skills/terminal-inserts/SKILL.md`, MIT, Copyright (c) 2026
Promptible. The intake questions, example clips and perspective styling were removed.
