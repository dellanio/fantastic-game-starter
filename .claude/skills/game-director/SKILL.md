---
name: game-director
description: Runs a realistic 3D web game project from idea to release in ten gated stages - design page, art direction, scene contents, throwaway prototype, asset list, vertical slice, visual gate, production, playtest, release - where each stage needs the approved file of the one before in docs/game/. Has an unattended mode with written self-review. Use when someone wants to make, plan or run a whole Three.js or WebGPU browser game, continue one, or asks what comes next. Not for a single fix in an existing game, 2D engines, Unity, Unreal or ordinary websites.
---

# Game director

## First — discover the target architecture

Before scoring, capture, smoke or a stage decision, read [the rendering guide](references/rendering.md). Run `npm run skills:architecture` in this starter or invoke `node <skill-dir>/scripts/rendering.mjs` with the absolute **game** root. Inspect the actual entry point, device branches and profile. Record engine/version, build, canvas, requested and observed backend, fallback and evidence per device. Static results are candidates only. Honor project and owner restrictions. If ambiguous, conflicting or unconfirmed, report gaps and withhold the verdict. Never run the starter suite blindly in another engine.


Ten stages, one at a time. **A stage does not start without the approved file of every stage before it.** Files in `docs/game/` are the
memory of the project: a new session reads them and continues.

| # | Stage | Leaves | Uses | Done when |
| --- | --- | --- | --- | --- |
| 1 | Design page | `01-gdd.md` | `one-page-gdd` | 60 lines or fewer, five exclusions |
| 2 | Art direction | `02-art-direction.md` | `art-direction` | every element has a technique and a cost |
| 3 | Scene contents | `03-scenes.md` | - | what enters each scene is listed |
| 4 | Throwaway prototype | `04-prototype.md` | `studio-setup`, `gameplay-feel` | an observed yes, otherwise return to stage 1 |
| 5 | Asset list | `05-assets.md` | `light-assets`, `realistic-humans`, `humanoit-character-modeling` (custom humans), `sound-sources`, `game-audio` | source, author, licence and weight for each file |
| 6 | Vertical slice | `06-vertical-slice.md` | `realistic-skin`, `ambient-occlusion`, `volumetric-atmosphere`, `realistic-water`, `water-wet-surfaces`, `lighting-final-image`, `gameplay-feel`, `realistic-hud`, `game-audio` | one minute of play at final quality using the six local Three.js specialists listed in the stage reference |
| 7 | Visual gate | `07-visual-gate.md` | `visual-gate` | ten scores and twelve realism checks, `Verdict: PASS` |
| 8 | Production | `08-production.md` | all, including `game-progression`, `performance-mobile`, `gameplay-feel`, `realistic-hud`, `game-audio`, `playtest-qa` | complete from start to end |
| 9 | Playtest | `09-playtest.md` | `playtest-qa` | three people played without help; what blocked them is fixed |
| 10 | Release | `10-release.md` | `playtest-qa` | the public address works on a clean browser |

What goes in each file: [references/stages.md](references/stages.md).

## Select project skills

Use the project copies under `.claude/skills` even when user profiles have older skills. Check `studio-setup` before stage 1. Read [references/stages.md](references/stages.md) for the exact evidence due at each stage. During stage 3 run `npm run skills:plan` after writing the scene list. Read each selected skill from its local directory before doing that work. Use the stage 5 specialists for asset planning even when their final proof is due at stage 6.

For a scoped change in an existing game, run `npm run skills:plan -- --task "describe the change"` instead of creating a new design or requiring the starter placeholder to be filled. Check the recommendations against the actual code, read relevant local guides and record the change and test result in the handoff. A text correction can require no specialist.

## At the start of every session and of every stage

```bash
node "${CLAUDE_SKILL_DIR}/scripts/stage.mjs" status            # where the project is
node "${CLAUDE_SKILL_DIR}/scripts/stage.mjs" start 4           # may stage 4 start? exit 0 yes, 1 no
```

If it says no, do what it names. Do not write a missing file after the fact to get past it, and do not start "only the code"
of a later stage. When the user asks to skip ahead, say which decision is still open and what it would cost to discover it later. If they
still want it, write the shortest honest version of the missing file and have them approve that.

First answer to a new idea: show the ten stages in a few lines, then begin stage 1 only. Do not write the game.

## Approval

Each file ends with one line, `Status: draft`. Show the user the file and the one or two decisions worth their attention, and stop. When they say yes,
write `Status: approved`. Only their yes counts, not silence and not your own opinion.

### Unattended mode

Only when the user asks for it in their own words ("do it all without asking me"). Then, instead of stopping:

1. Read the file again as a critic and write `## Self-review`: the weakest point, what could be wrong, what was checked and how.
2. Fix what the review found. If it finds nothing, it was not a review.
3. Write `Status: self-approved` and run `stage.mjs start <n> --unattended`.

Still stop for: anything paid, publishing or making something public, deleting work of the user, and a visual gate that failed three times. At the end
list every decision that was self-approved, so that the user can reverse it.

## Two rules people try to bend

- **The prototype is thrown away.** Grey boxes, one or two days of human work at most, in `prototype/`. It answers the question of the design page. Production starts clean;
  nothing is copied from it but numbers such as speeds and times. A "no" sends the project back to stage 1: that is the prototype working.
- **Look before quantity.** One finished minute goes through the visual gate before a second level exists.

## Paid tools

Higgsfield, Meshy and Tripo are optional and the game must be possible without them. Before any paid generation: what for, how many, the quoted price, and wait for a yes. Free sources first.

## Small games and small asks

A weekend game has the same ten stages with files of ten lines. A fix in an existing game needs no stages: use the skill of that
subject. A project that already has code but no files: write 1 to 3 from what exists, have them approved, then continue from where it really is.

## Sources

Adapted from [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills) (MIT): order of phases and evidence before claims.
Adapted from [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache-2.0): the throwaway prototype.
