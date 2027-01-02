---
name: gameplay-feel
description: Fix controls and impact that feel late, heavy, floaty or weak - input, camera, jump, hit, hitstop, and rules in a fixed-step simulation. Use when playing feels wrong, hits have no weight, or controls must be wired. For boring levels, goals and difficulty use game-progression; for the gun on screen use first-person-weapons.
---

# Gameplay feel

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

The loop lives in `src/sim`. Feel that changes the outcome lives there too. `src/render` only reads the state. A throwaway
prototype stays in `prototype/` and is not copied into `src/`.

## Architecture

- Rules, collision that decides a hit, timers, score, win and lose: `src/sim`. No `three`, no DOM, no `Math.random`, no
  `Date.now` or `performance`. Chance goes through `createRandom(seed)`.
- `STEP` is `1 / 60` and never follows the screen. `src/main.ts` already runs a fixed-step loop and interpolates the picture.
- Input is sampled once per step and passed in. Keyboard, pointer and touch become the same `Input` the simulation already
  understands. A press that happens between steps is kept until the next step, then cleared.
- Hitstop, camera kick, rumble of the picture and particles are presentation. They may freeze or delay the picture. They
  must not skip simulation steps, invent a second clock, or write back into the state.
- Rapier, if used, steps with `STEP` inside `src/sim`. The same seed and the same inputs must replay in `npm run sim`.

Do not scaffold a second project, a `WebGLRenderer`, or game rules inside `src/render`.

## The loop

One turn is the verbs of `docs/game/01-gdd.md`, with a length in seconds. The player can start, act, fail or win, and try
again without reloading the page. If standing still wins, or one verb wins alone, the loop is not done.

Write the numbers in `docs/game/04-prototype.md` or `06-vertical-slice.md`: speeds, distances, times, hitstop frames.

## Feel, with numbers

| Lever | Pass when | Usual failure |
| --- | --- | --- |
| Input | a press in this frame moves the sim on the next `STEP` | waiting for keyup, or reading keys inside render |
| Camera | follows with a named lag in seconds; never hides the next threat | glued to the head, or so slow the player leaves the frame |
| Hitstop | 2 to 6 steps of frozen picture on a connecting hit, then play resumes | freeze so long the next input is eaten |
| Impact | flash, camera kick or a one-shot pose on the same step as the hit | the hit is only a number in a corner |
| Difficulty | one named number that rises (speed, spawn interval, time) | "harder later" with no value |

Tune one lever at a time. Keep the old number in the stage file so a worse feel can be undone.

## Genre

Pick the row that matches the design page. Do not import a second genre's camera.

| Genre | Feel that matters first |
| --- | --- |
| Action / melee | hitstop, hit confirm, short recovery, camera kick on the blow |
| Shooter | aim lag under 50 ms of picture, recoil that returns, hit marker on the same step |
| Driving / chase | steering that settles, camera that looks into the turn, readable speed |
| Stealth / walk | quiet camera, readable sight lines, fail that names what was seen |
| Puzzle / timing | the window in milliseconds, a clear miss, instant retry |

## Check before moving on

- `npm run sim` still repeats with the same seed after the new rules.
- A test in `tests/` covers each new rule of the GDD.
- Play one minute: start, one success, one fail, retry. The picture never writes the state.
- Open with `?webgl`: same rules, no error.

## Do not

- Put `three`, the canvas, or audio inside `src/sim`.
- Use hitstop to hide a late input.
- Change `STEP` to match a monitor.
- Measure or announce frames per second on a machine with no GPU. Use `performance-mobile` on one that has it.

For levels, medals, difficulty across the game and saved progress use `game-progression`.
