---
name: game-progression
description: Fix a game that is boring, has no goal or loses progress - levels, missions, medals, unlocks, difficulty from level to level, result and defeat, saved game, and bots that prove each level can be won. Use when players leave early, a level may be impossible, or progress disappears. Not for how a shot or jump feels (gameplay-feel) or menu layout (realistic-hud).
---

# Game progression

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

A beautiful scene without a goal is looked at once. This skill decides why the player goes on, keeps what was earned and
proves the game can be won. Rules and results live in `src/sim`. Saving and menus live outside it.

## The minimum

- A goal the player can name within 30 seconds, and something to do in those 30 seconds.
- A first level that someone new almost always wins.
- The screen always names the next thing within reach.
- What was opened never closes and a medal is never lost, including after an update that changes the costs.
- Defeat says what was missing, by how much, and the next step. Retry takes one button and never a stray key.

## Levels and medals

Four steps per level: finish, do it well, do it very well, master it. Show them before the level starts. They may be earned in
separate attempts. Keep clocks and collectibles out until the first win. Open levels by points with slack, so that one hard
level never blocks the game. Mastery pays with appearance, never with power.

Copy [assets/progress.js](assets/progress.js) to `src/`. It has no three and no browser calls.

```js
import { createProgress, createSave } from './progress.js';

const progress = createProgress([
  { id: 'pier', cost: 0, goals: [
    { id: 'finish', text: 'Reach the pier', met: r => r.won },
    { id: 'dry', text: 'Reach it with the hull above 50%', met: r => r.won && r.hull >= 50 },
  ] },
  { id: 'storm', cost: 1, goals: [{ id: 'finish', text: 'Cross the storm', met: r => r.won }] },
]);
const save = createSave({ storage: localStorage, key: 'my-game', progress });
let data = save.load().data;
const outcome = progress.record(data, 'pier', { won: true, hull: 62 }); // plain result produced by src/sim
data = outcome.data;
if (!save.write(data)) showWarning(); // storage can be full or blocked
```

`outcome` has `earned`, `missing`, `opened` and `next`: exactly what the result screen needs. `progress.audit(2)` lists the
levels that stay shut for someone who only earns two steps per level. Put that in a test. `createSave` keeps a copy of
unreadable data, joins what two open tabs earned, and refuses to overwrite a save from a newer version. Increase `version`
and pass `migrate` when the shape of the data changes.

A browser save is not proof. A public ranking needs a server that replays the match from its inputs and seed.

## Difficulty and pace

- Change quantity, behaviour and the rival's mistakes first. Health and power last. Say in words what each level changes.
- Peak, then rest. Constant tension tires.
- A danger warns at least 0.4 s ahead and can be avoided. Record the number beside those of `gameplay-feel`.
- Pay for risk: the near miss, the drift, stopping at the edge.
- Guide with light and the world before arrows. Every guide that is an aid can be switched off.
- Reasons to return: same seed rematch, ghost of the best run, one challenge equal for everybody.

Leave out pay to win, energy, timed chests, paid draws, daily streaks that reset and invented rivals. Points do not repair a
loop that is not fun: go back to `gameplay-feel`.

## Prove it can be won

Write `tools/bots.ts` for the game and run `npm run bots`.

```ts
import { createState, step as advance, STEP, type Input, type State } from '../src/sim/sim.ts';
export { STEP };
export const levels = ['pier', 'storm'];     // in the order they are played
export const limit = 180;                    // seconds of one attempt
export const actions: Input[] = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 0 }];
export const create = (level: string, seed: number): State => createState(level, seed);
export const step = advance;
export const outcome = (s: State) => s.outcome; // 'win', 'lose' or null
export const expert = (s: State): Input => steerToGoal(s); // knows the way, uses only real inputs
```

| Bot | Question | Fails when |
| --- | --- | --- |
| Expert | can every level be won? | one level or seed is not won |
| Novice: the expert 250 ms late, with random mistakes | is the start winnable? | wins under 70% of the first level |
| Chaos, then the expert | does the game trap the player? | the match can no longer end, or a number stops being finite |

The novice is a model, not a person. Do not weaken a limit to pass: fix the level or explain the change. Random rewards are
simulated for a year of play before release. Then watch people and ask why they won or lost. If they cannot say, the game did
not explain itself. That is stage 9 of `playtest-qa`.

## Check before moving on

- `npm run bots` passes and a test calls `progress.audit`.
- Win, lose, close the browser and open again: medals, open levels and the next goal are the same.
- Block storage or damage the save by hand: the game still starts and says what happened.

## Sources

Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): minimum, four steps, pace and the bot roles. The code is original.
