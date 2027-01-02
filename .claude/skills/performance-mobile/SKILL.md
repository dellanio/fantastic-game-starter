---
name: performance-mobile
description: Fix a game that is slow, stutters, freezes on the first shot or heats the phone - frame time, draw calls, Low, Medium and High graphics levels, automatic level, and compiling before play. Use for FPS drops, lag, a mobile version, graphics quality settings or a performance budget. Not for shrinking heavy model files (light-assets).
---

# Performance and mobile

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

High is the approved picture and stays untouched. Low and Medium exist for weaker machines. They are chosen by the player, or
by default on a phone. Never lower High to meet a budget: show the user what would be lost and wait.

## Measure first

```bash
npm run build
npm run perf -- street "camera=street" --hold KeyW --budget desktop
```

It opens the production build on the graphics card in each backend, records the gaps between frames, draw calls, triangles and
download, and writes `docs/game/perf/<name>.json`. Draw calls and triangles come from `window.__perf`, which `src/main.ts` exposes.

- **No graphics card, no frame time.** With a software renderer the command withholds the times and exits with 3. Do not
  quote a number from it. Draw calls and download remain valid.
- Three runs on a quiet machine, one browser, one change at a time. Use the median run. Read p95 and the worst frame, not the average.
- The browser waits for the screen: at 60 Hz a good p95 is about 17 ms and says nothing about the spare room.
- The first visit, with everything to download and compile, is a separate measurement from the second.
- An emulator checks layout only. Smoothness, heat and memory need a real phone. Without one write "not tested on a phone".

| Starting budget | Computer | Phone |
| --- | --- | --- |
| frame, p95 | 18 ms (60 Hz plus timer noise) | 34 ms |
| draw calls | 500 | 150 |
| triangles per frame | 7 million | 0.7 million |
| download until play | 95 MB | 30 MB |

Project values go in `docs/game/budgets.json`, for example `{"desktop":{"p95":18,"drawCalls":400}}`. They are alarms to
investigate, not permission to cut. Record who approved an increase.

## Find the cause before cutting

1. Halve the resolution for a test. Faster means the card is filling pixels: look at passes, transparency and post effects.
2. No change means the processor: count objects per pass first, then simulation and new objects created per frame. Lower
   resolution would only blur the picture.
3. Merge what never moves by block, instance what repeats, and count the shadow passes. The sun pass is often the largest.
4. A freeze on the first effect is compilation. A freeze after a light appears is recompilation: keep the number of lights
   constant and use `intensity = 0`.

## Compile before play

Copy [assets/quality.js](assets/quality.js) to `src/render/`. Call `warmUp` behind the loading screen, with every effect already in the scene.

```js
import { createQuality, startLevel, createGovernor, warmUp } from './quality.js';

await warmUp({ renderer, scene, camera, draw: () => picture.render() });
```

`draw` is the real render of the game: post effects and shadows compile in passes that `compileAsync` alone does not see.
Decode sounds here too.

## Levels

```js
const quality = createQuality({ renderer, lights: [sun], apply: flags => {
  reflection.enabled = flags.reflections;
  grass.setDensity(flags.foliage);
} });
quality.set(startLevel({ saved, touch: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight }));
// in the resize handler: renderer.setPixelRatio(quality.pixelRatio(innerWidth, innerHeight, devicePixelRatio))
```

| | Low | Medium | High |
| --- | --- | --- | --- |
| short side, at most | 720 lines | 1080 lines | the whole screen |
| shadow map, at most | 1024 | 2048 | as approved |
| contact shadow | off | on | on |
| planar reflection, volumetric light | off | off | as approved |
| decorative foliage and particles | 35% | 70% | all |

- **A lower level never removes information.** Smoke or grass that hides an enemy hides it on every level. Keep gameplay cover
  out of `foliage`. Rivals, threats, signs and the HUD are identical. The HUD stays at full resolution.
- Level and taste are separate: changing it does not touch brightness, colour, camera or accessibility.
- `createQuality` resizes ordinary shadow maps. `CSMShadowNode` takes its size at creation: pass `quality.flags.shadowMap` there
  and offer to reload.
- Do not download the heavy package and ignore it. On Low, ask for the small textures from the start.
- Distance models dissolve with a fixed dither. Nothing pops.

**Automatic** is a choice in the settings. On a phone it is the default. Never switch a computer on High by yourself.
`createGovernor` lowers after three bad seconds, raises after fifteen good ones and does not retry a level that failed. Feed it
`frameMs` only during play. Save the player's choice with the settings of `realistic-hud`.

## Phone

Ask for the whole round trip: first visit, one full match, lock and unlock, switch apps, rotate, ten minutes of play. Look for
heat, a lost graphics context, sound that does not return, and a page that scrolls or zooms. Buttons follow `realistic-hud`.

## Check before moving on

- `npm run perf` on hardware before and after, same camera and level, on each required backend.
- Captures of all three levels side by side: High equals the approved picture, and the threats read the same on Low.
- First effect of a fresh visit: no long frame.
- The report names device, backend, level and what was not tested.

## Sources

Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): starting budgets, measuring rules and the behaviour of the automatic level. The code is original.
