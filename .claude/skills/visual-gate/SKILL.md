---
name: visual-gate
description: Judges whether a 3D web game looks good enough by comparing captures from the running game with the reference in ten criteria scored 0 to 3, and twelve realism checks, and passes it only with an average of 2.3 or more and no zero. Use when someone asks whether a Three.js game's look passes, wants a visual review, scorecard or comparison with a reference, gives their own scores, or is about to start full production. Not for code review, performance numbers or website design.
---

# Visual gate

## First — discover the target architecture

Before scoring, capture, smoke or a stage decision, read the rendering guide (rendering.md under the sibling game-director references directory). Run `npm run skills:architecture` in this starter or invoke rendering.mjs from the installed game-director scripts directory via Node with the absolute **game** root. Inspect the actual entry point, device branches and profile. Record engine/version, build, canvas, requested and observed backend, fallback and evidence per device. Static results are candidates only. Honor project and owner restrictions. If ambiguous, conflicting or unconfirmed, report gaps and withhold the verdict. Never run the starter suite blindly in another engine.


**Pass: average of 2.3 or more, and no zero. Every applicable realism check must pass on every required backend.** One zero fails the game whatever the average is, because players see the worst
thing on screen first. Scores without captures do not count, including scores given by the user or by whoever built the scene.

## What you need, or stop and ask

1. The reference image from `02-art-direction.md`, saved in `docs/game/`.
2. At least three captures of the running game at 1920 × 1080, from play and not from a menu: the usual view, the most crowded moment, the worst
   angle you can find. Same field of view and same hour as the reference in at least one.
3. Six ordered gameplay frames from one capture, at least 100 ms apart. A still says nothing about motion.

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

## Compare light in numbers

Before scoring lighting and colour, compare captures with the reference from the same camera:

```bash
npm run luz -- docs/game/reference.jpg docs/game/capturas/play.png --sheet docs/game/capturas/light.jpg
```

It reports shadows, midtones, highlights, contrast, saturation and warmth, says what is far off, and joins each pair in one
image. Use it to name a difference and to see whether a change helped. Close numbers are not a pass: the layout may
be wrong. A different framing or a HUD in one image makes the numbers meaningless. Open the sheet and look.

## Record

Build the game. Implement named cameras and the variant controls described in [references/realism.md](references/realism.md) in the game before capturing. Verify the images actually respond to the controls. Run these from the repository root:

```bash
npm run captura -- play "camera=play" --motion
npm run captura -- crowded "camera=crowded"
npm run captura -- side "camera=side"
```

Keep every PNG and its adjacent `.png.json` metadata together. The motion command records six frames in each mode. A capture can serve as a view and as evidence for several criteria. Use three distinct camera IDs. Store a separate reference image.

Write `docs/game/visual-gate.json`, paths relative to `docs/game/`, with the builder and independent reviewer's identifiers, all ten criteria and the realism object. Partial example:

```json
{
  "reference": "reference.jpg",
  "author": "scene-builder",
  "reviewer": "independent-reviewer",
  "views": ["capturas/play-0.png", "capturas/crowded.png", "capturas/side.png"],
  "motion": ["capturas/play-0.png", "capturas/play-1.png", "capturas/play-2.png", "capturas/play-3.png", "capturas/play-4.png", "capturas/play-5.png"],
  "scores": {
    "composition": { "score": 2, "capture": "capturas/play-0.png", "evidence": "Station clock is centred as in the reference, but the left third is empty." }
  }
}
```

```bash
node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs" --dir .
```

It refuses incomplete reviews (exit 2), computes the verdict (0 pass, 1 fail) and writes `docs/game/07-visual-gate.md`. Do not
edit the verdict by hand. The director rechecks the review, plan and evidence digest on stage advancement. Regenerate the report and renew approval after changes. When upgrading older scorecards, retain the scores only where the new captures support them. Recapture any missing metadata.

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
Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): the light measures and their tolerances.

## Weather and lens review

When applicable, replay the same route from open street to shelter and back. Compare foreground threats, intermediate facades and skyline. Check moving canopy occlusion, distinct stone/leather/steel, mirrored landmarks under waves, dry interiors and eye focus across cuts. Inspect rain against bright and dark backgrounds. Record atmospheric perspective and DOF as supplementary observations. Do not change the twelve keys, require cinematic blur in gameplay or count distance haze as volumetric scattering.
