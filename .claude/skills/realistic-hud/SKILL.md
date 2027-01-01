---
name: realistic-hud
description: Builds a HUD, start, pause, game-over and settings screens, accessibility options, key remapping, and desktop, touch or gamepad controls that sit on a realistic 3D picture without looking like a different product. Use when adding menus, a HUD, pause, retry, volume, graphics options, gamepad, reduced motion, subtitles, fullscreen, on-screen sticks or buttons, or when text is small, low-contrast, overlapping, or covering the play. Not for art direction of the 3D scene, audio files, or website chrome.
---

# Realistic HUD

The 3D picture is the game. The HUD is only the information needed for the next decision, plus the few controls that
cannot live in the world. Menus use the same type, colour and quiet as the scene: no neon arcade frame on a wet street.

Put the overlay in HTML on top of `#view`, not drawn into the WebGPU canvas, so size, contrast and overlap can be measured.

## What may stay on screen during play

Only what changes the next action: the goal if it is not already in the world, the threat that can end the run, and the
resource that runs out. Score, lore, key lists and logos wait on the pause or the start screen.

## Objective rules

| Rule | Pass |
| --- | --- |
| Type size | every visible string is at least 14 px |
| Contrast | text against what is behind it is at least 4.5:1 |
| Overlap | no two HUD boxes share pixels; nothing covers the player or the path |
| Safe area | 16 px from each edge, more on a phone with a notch |
| Words | one line per fact; no paragraph during play |

`playtest-qa` measures size, contrast and overlap on the built game. A capture that fails those checks is not a HUD.

## Screens

| Screen | Must offer | Must not |
| --- | --- | --- |
| Start | the fantasy in one line, Play, Settings | a wall of keys |
| Pause | Resume, Restart, Settings, and the keys or touch map | a frozen picture with no way out |
| Game over | why it ended, Restart, and the time until retry from the GDD | a dead end that needs a reload |
| Settings | volume, mute, graphics level, controls, accessibility, each with its effect and a reset | change the approved look of High, or offer `?webgl`, which belongs to the address |
| Result | what was reached, what was missing, the next step | restart on a stray key |

For the full flow, settings, gamepad, accessibility and screen sizes read [references/menus.md](references/menus.md).

Pause stops the simulation and the picture together. Resume continues from the same state. Restart builds a new state
from the same seed rules as a first run. Escape or a named pause control opens pause; the same control resumes.

## Desktop and touch

Desktop: the keys already in `src/input.ts`, plus Escape for pause. Pointer lock only if the genre needs it, and Escape
must leave it.

Touch: a stick or a pad of at least 44 px, on the side the thumbs rest, never over the player. The same `Input` reaches
`src/sim`. A phone in portrait and in landscape both reach Play, Pause and Restart.

## Look

- Type: one family, two sizes at most during play.
- Colour: sampled from the scene, not a second palette. Danger may use one warm accent.
- Panels: dark, slightly transparent, no heavy chrome, no drop shadow that fights the sun.
- Motion: 120 to 200 ms fades. No bounce.

## Check before moving on

- Start, play, pause, resume, fail, restart, without reloading.
- `playtest-qa` smoke: type size, contrast, overlap, and the picture still changes under the HUD.
- Every screen at the sizes of [references/menus.md](references/menus.md): nothing clipped, nothing overlapping.
- Start, pause and settings with only the keyboard, only touch and only a gamepad.
- Each setting changes something, survives a reload and returns to its default.

## Do not

- Draw the HUD with a second renderer or with `WebGLRenderer`.
- Put tutorial text over the first threat.
- Use type under 14 px "because the scene is busy".
- Hide a missing 3D read with arrows that never leave.

## Sources

Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): menu flow, anatomy of a setting and the list of screen sizes. The modules are original.
