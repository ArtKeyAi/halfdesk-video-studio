---
name: cinematic-camera
description: Use when a Remotion scene should be one world with a camera travelling through it, instead of panels appearing in a void. Camera keys, choreography and the checks before a scene is done.
---

# Cinematic camera

Build one connected world larger than the frame and move one camera through it. Panels may exist, but they share the
world and sit where they do for a reason. Read `remotion` first; the look is `editorial-look`'s.

## The camera

One timeline drives the focal point and the zoom. The kit has it: `CameraPath` with `CameraKey`s, or `OneTake` with a
station per beat; `Screen` does the same inside one picture.

- The world is usually two to two and a half frames wide.
- Two neighbouring keys with the same values are a hold. Moves take 14 to 34 frames, longer for longer distances.
- End on two nearly identical keys, for a steady last frame.
- The camera, the cursor, the marks and the objects live in one coordinate system.

## Choreography

1. Open tight on something already moving.
2. Hold while the action completes.
3. Reveal the larger thing it belongs to.
4. Travel to the contrast or the payoff.
5. Pull out while the supporting parts finish, unevenly.
6. Settle.

- The camera moves **to** the next action; the action completes **during** the hold.
- One main action a beat. Small motion only shows state: typing, ticking, progress, a cursor.
- Change a thing into the next thing, rather than swapping scenes. Smooth travel over whips.
- Motion explains cause. It never makes up for a weak idea.

## Before it's done (any yes is a no)

1. Is it a set of unrelated cards in a void?
2. Does the camera decorate instead of leading the eye?
3. Is an action hidden while the camera travels?
4. Is a real picture missing where one exists?
5. Is anything that matters unreadable at phone size?
6. Is there glow, a gradient, glass or neon anywhere?

Check stills at the opening, each destination, one mid-move, and the last frame.

## Sources

Adapted from liamrjohnston/remotion-motion-graphics-skill, `skills/cinematic-camera/SKILL.md`, MIT, Copyright (c) 2026
Promptible. The intake questions, reference gallery and file paths were removed; the camera is the studio kit's.
