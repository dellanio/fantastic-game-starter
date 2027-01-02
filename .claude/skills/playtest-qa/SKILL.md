---
name: playtest-qa
description: Test a 3D browser game before people play or it is published - console errors, controls, screens, HUD at many sizes, bots, and a report with three real players. Use to check that a build works, find bugs or prepare release. Not for judging beauty (visual-gate) or frame time (performance-mobile).
---

# Playtest and QA

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

## First — discover the target architecture

Before scoring, capture, smoke or a stage decision, read the rendering guide (rendering.md under the sibling game-director references directory). Run `npm run skills:architecture` from the **game** root. Inspect the actual entry point, device branches and profile. Record engine/version, build, canvas, requested and observed backend, fallback and evidence per device. Static results are candidates only. Honor project and owner restrictions. If ambiguous, conflicting or unconfirmed, report gaps and withhold the verdict. Never run these checks blindly in another engine.


An agent finds errors. A person finds confusion. Stage 9 needs both, and neither replaces the other.

Check whether the adapter is hardware or software. Frame time comes only from `npm run perf` of `performance-mobile`, on a graphics card. A still picture that never changes is a freeze;
a moving picture is not a speed claim.

## 1. Automated smoke

From the repository root, use a current Chromium or Chrome. Set `CHROME` to its executable if detection fails.

```bash
npm run build
npm run smoke
```

The smoke checks the active canvas for each selected backend. Its dual configuration uses the default URL for WebGPU and `?webgl` for WebGL 2. A silent fallback fails. In the starter, `npm run test:graphics` adds a separate scene that exercises the skill modules, checks that coating and impact change pixels, checks recovery and compares the two backends when requested. The full `npm run check` includes both tests.

The smoke script fails on `pageerror` or `console.error`, checks that animation frames keep coming,
that the picture is not blank, and that the move key is received. If idle frames already differ, it also fails when
the picture does not change after that key. It measures every visible HTML string: under 14 px, contrast under 4.5:1,
text cut or outside the screen, or two HUD boxes that overlap, and the run fails. It repeats this at ten window sizes. Phone sizes also require targets of 44 px. Pass an address parameter to check another screen: `smoke.mjs "screen=settings"`. Exit 0 prints `ok`.

Also run, from the project root:

```bash
npm run sim
npm run captura -- playtest
```

`npm run sim` proves the rules still repeat. `npm run captura -- playtest` saves only selected outputs, `playtest.png` (WebGPU) and `playtest-webgl.png` (WebGL 2) for visual review. Human playtesting remains a separate step.

## 2. Bot pass

After smoke is `ok`, play the built game with the same keys a person would use: start, move, pause, resume, fail or
win, restart. Note only facts: a key that does nothing, a screen with no way out, a console line, a HUD that covers
the path. A bot does not count as one of the three people of stage 9.

For a game with levels also run `npm run bots` of `game-progression`.

If a rule changed, add or keep a test in `tests/` that would have failed before the fix.

## 3. Human report

Three people, each without help. Fill [references/playtest-report.md](references/playtest-report.md) into
`docs/game/09-playtest.md`. Watch. Do not explain. Write what they did, not what you hoped.

Then fix what blocked them, one item at a time, and run smoke again.

## Check before moving on

- Smoke `ok`, `npm run sim` repeats, `npm run captura` prints `ok`.
- `docs/game/09-playtest.md` has three people and what changed after.
- Any frame time in the report names the device and comes from `npm run perf`.

## Do not

- Treat a bot, a capture, or your own play as one of the three people.
- Pass a HUD that smoke failed.
- Edit a capture to hide a freeze or a missing control.
