---
name: first-person-weapons
description: Fix a gun, pistol, rifle, bow or tool that looks fake in the player's hands - weapon model, blued metal and worn grip, fingers that really hold it, recoil, reload, aim, sway, muzzle flash and clipping into walls. Use for first-person or FPS view, viewmodels, revolvers, hands and arms on screen. Not for enemies holding guns (realistic-humans) or generic explosions (threejs-aaa-vfx-builder).
---

# First-person weapons

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

The weapon is the object the player sees longest and closest. Judge it at full size in the game camera, hip and aimed, in
the darkest and the brightest place of the level.

Fix in this order. A later step does not hide an earlier one.

| Step | Pass when | Usual failure |
| --- | --- | --- |
| 1. Shape | the black silhouette names the weapon; hammer, trigger, sights and screws are geometry | a toy outline, edges without bevel |
| 2. Metal | reflections slide along the barrel and show its roundness | almost black metal with nothing to reflect |
| 3. Hands | each finger touches, the index rests on the frame or the trigger, the thumb closes | a mitten around a handle, fingers through the grip |
| 4. Movement | weight, a fast kick and a slower return | the whole image shakes, or a linear slide |
| 5. Shot | flash, sound, kick and hit on the same step | flash like a sticker, light that recompiles the scene |

## Model

Look for a licensed model first with `light-assets` and the free sources in `object-modeling`. Invented maker, no real brand or engraving.
Nothing fits? Start with a picture: `object-modeling` makes the four-view reference, with the moving parts described, then the model is built and compared with it.
Start from 20 to 45 thousand triangles and 2048 textures for what fills the screen, then measure. Keep hammer, cylinder,
trigger, slide or lever, magazine and each loose cartridge as named parts with the pivot in the right place, plus an empty
called `muzzle`. Real size in metres. Model bevels: a sharp edge catches no light. Hands and sleeves come as one rigged mesh with
five fingers and a pose for each weapon. Code never builds the weapon out of cylinders.

## Metal, wood and skin

Use `makeSurface` of `threejs-materials`: `bluedSteel` for frame and barrel, `steel` where the finish has gone, `wood` or
`leather` for the grip. Metal shows only what surrounds it. In a dark room give it the real environment of the
room, captured near the player, and check that lamps draw a line along the barrel. Do not lighten the base colour to
compensate. Wear goes where hands and holster rub: muzzle, cylinder edge, hammer spur, grip edges. Skin follows
`realistic-skin`: knuckles and nails change roughness.

## Movement

Copy [assets/viewmodel.js](assets/viewmodel.js) to `src/render/`. It has no clock and no random of its own: the same inputs give the
same pose at any frame rate.

```js
import { createViewmodel, fitWeapon } from './viewmodel.js';

const view = createViewmodel({ hip: [0.16, -0.17, -0.42], aim: [0, -0.075, -0.3] });
camera.add(weaponRoot); scene.add(camera);
// on the event of the simulation
view.fire();
// each frame
const pose = view.update({ dt, distance, speed, turn: [yawSpeed, pitchSpeed], aiming, motion: settings.get('cameraShake') });
arms.position.fromArray(pose.position);
arms.rotation.set(...pose.rotation);
fitWeapon(weaponRoot, camera, 50);
recoilPivot.rotation.set(...pose.camera); // parent of the camera, after the aim of the player
```

- `distance` is the ground covered. Steps follow it, so the gun does not bob against a wall. `pose.step` changes on each
  footfall: play the sound there.
- The bullet follows the aim of `src/sim`. Bob, sway and `pose.camera` are picture only and never move the shot.
- `fitWeapon` keeps the weapon out of walls by drawing it small and very near, with the same projection, and gives it its
  own field of view. Tracers and smoke start at `muzzleWorld`, not at the shrunken mesh.
- Reload, inspect, draw and holster are clips made from capture or from a measured video. Put the gameplay moment of each in
  the simulation, for example `ammo` at 0.9 s, and let the clip match it. Blend 0.1 to 0.2 s. An interrupted reload
  ends in a valid state.
- Honour reduced motion. Offer left hand, hold or toggle to aim, and sensitivity while aiming.

## The shot

Flash of one or two frames with a different turn each time, from `threejs-aaa-vfx-builder`. One light that always exists: change its
intensity, never add one. Smoke takes the light of the place. Layer sound through `game-audio`: mechanism, blast, tail of
the room. Two weapons never share the same frame: offset the second.

## Check before moving on

- Capture hip, aim, shot, reload and a wall at 30 cm, on each required backend.
- Six motion frames of a shot: the peak comes within 50 ms, the return has no jump, and aim comes back to its place.
- Zoom on fingers and grip from the game camera: no gap and nothing through.
- Shots land on the crosshair while walking, aiming and turning.
- The weapon covers less than a third of the width and never the next threat. Two pistols count together.

## Sources

Adapted from [roqueribeiro/criar-jogos](https://github.com/roqueribeiro/criar-jogos) (MIT): measured size and phase of the running camera. The module is original.
