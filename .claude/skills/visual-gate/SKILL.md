---
name: visual-gate
description: Judges whether a 3D web game looks good enough by comparing captures from the running game with the reference in ten criteria scored 0 to 3, and twelve realism checks, and passes it only with an average of 2.3 or more and no zero. Use when someone asks whether a Three.js game's look passes, wants a visual review, scorecard or comparison with a reference, gives their own scores, or is about to start full production. Not for code review, performance numbers or website design.
---

# Visual gate

**Pass: average of 2.3 or more, and no zero. Every applicable realism check must pass in both modes.** One zero fails the game whatever the average is, because players see the worst
thing on screen first. Scores without captures do not count, including scores given by the user or by whoever built the scene.

## What you need, or stop and ask

1. The reference image from `02-art-direction.md`, saved in `docs/game/`.
2. At least three captures of the running game at 1920 × 1080, from play and not from a menu: the usual view, the most crowded moment, the worst
   angle you can find. Same field of view and same hour as the reference in at least one.
3. Something that shows motion: a short recording, or six frames taken 100 ms apart. A still says nothing about motion.

If the captures do not exist and you can run the game, take them. If neither is possible, say so: there is no verdict.

## Judge

Put the reference and the capture side by side, look at both, then score with [references/rubric.md](references/rubric.md):

`composition, silhouette, materials, lighting, people, ground, depth, colour, motion, readability`

| Score | Meaning |
| --- | --- |
| 0 | placeholder, broken or absent |
| 1 | recognisable, but clearly a cheap 3D game next to the reference |
| 2 | believable: a player would not stop to notice it |
| 3 | holds up next to the reference, side by side |

- Whole numbers. In doubt between two, give the lower.
- Evidence says what differs, where: "puddles in `play.png` reflect the sky but not the people". "Looks good" is not evidence.
- Ten 3s means you did not look. Find the three worst things before you give any 3.
- The person or agent that built the scene does not judge it alone. Give a fresh agent the images and the rubric, without your scores.

## Realism

Complete [references/realism.md](references/realism.md) independently with the same reviewer. Include the twelve checks even when updating an older scorecard.

## Record

Write `docs/game/visual-gate.json`, paths relative to `docs/game/`, all ten criteria and the realism object. Partial score example:

```json
{
  "reference": "reference.jpg",
  "scores": {
    "composition": { "score": 2, "capture": "captures/play.png", "evidence": "Station clock is centred as in the reference, but the left third is empty." }
  }
}
```

```bash
node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs" --dir .
```

It refuses incomplete reviews (exit 2), computes the verdict (0 pass, 1 fail) and writes `docs/game/07-visual-gate.md`. Do not
edit the verdict by hand.

## After a fail

Route skin, AO, shafts and underwater defects to realistic-skin, ambient-occlusion, volumetric-atmosphere and realistic-water respectively. Fix the lowest criterion first, at most three at a time, then take **new** captures from the same places and score again. Usual causes:

| Low in | Go to |
| --- | --- |
| people | `realistic-humans` |
| ground | `water-wet-surfaces` |
| lighting, colour, depth | `lighting-final-image` |
| materials, silhouette | `art-direction`, then `light-assets` |
| composition, readability | the camera and the level, not effects |

Three fails on the same criterion: the technique is wrong or the reference is out of reach. Go back to `art-direction` and change one of them with the user.
Raising a score without a new capture is not a fix. Bloom, fog and darkness that hide a problem score 1.

## Sources

Adapted from [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (MIT): the 0 to 3 scale, ten categories and thresholds.
