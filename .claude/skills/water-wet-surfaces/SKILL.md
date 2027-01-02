---
name: water-wet-surfaces
description: Make ground, stone and asphalt look wet - puddles, damp dark patches and floor reflections after rain. Use when a wet street looks dry, like plastic or like a perfect mirror, or floor reflections cost too much. Not for seas and rivers (realistic-water), falling rain (realistic-rain) or wall mirrors (glass).
---

# Water and wet surfaces

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Wet ground is three things at once: **darker, smoother, and mirror-like only where water stands.** A floor that is a mirror from
wall to wall reads as polished marble, not as rain.

A complete answer says all four, also when the ready floor does them: damp areas get darker, roughness drops, **a mask decides where the puddles are**,
and one mirror serves the main surface only.

| Zone | Share of the floor | Colour | Roughness | Reflection |
| --- | --- | --- | --- | --- |
| Dry, under roofs | what the scene says | as in the texture | texture value | sky only |
| Damp | most of it | about 60% of the dry brightness | about 40% of the dry value | blurred, weak |
| Puddle | 20 to 40% | darker again | 0.02 to 0.05 | sharp, strong at low angles, about 2% seen from above |

Reasons: water in the pores traps light, so porous stone darkens. Metal and glass do not darken: leave their colour alone.

## The floor

Copy `${CLAUDE_SKILL_DIR}/assets/wet-floor.js` to `src/render/`. In production supply a flat, single-material mesh from the validated GLB already in the scene. Bake scale and rotation, centre the pivot and map UVs across the floor from (0,0) at minimum X and maximum Z to (1,1) at maximum X and minimum Z. Reserve the generated plane for isolated tests.

```js
import { createWetFloor } from './wet-floor.js';

const surface = level.getObjectByName('Paving');
if (!surface?.isMesh) throw new Error('Missing Paving mesh');
const floor = createWetFloor({
  surface,
  width: 40, depth: 120, // metres
  maps: { map, normalMap, roughnessMap: arm, aoMap: arm, heightMap }, // map in sRGB, the others linear
  tile: 2,               // metres per repeat
  wetness: 0.8,          // damp areas: darker colour, lower roughness
  puddles: 0.3,          // a mask puts 30% of the floor under water; puddleMask: (x, z) => 0..1 places them by hand
  resolutionScale: 1,    // the only mirror in the game, at full resolution
});

if (floor.isPuddle(player.x - floor.mesh.position.x, player.z - floor.mesh.position.z)) playSplash();
```

- `puddles` is the share of the floor under water. The layout is the same in every run.
- Place puddles yourself with `puddleMask: (x, z) => 0..1`: along kerbs, in the middle of worn paths, never under a roof.
- With a `heightMap` the shore follows the joints of the paving. This is what makes it believable; ask for the map.
- `floor.uniforms.wetness.value` and `.puddles.value` can change while the game runs.
- The floor must stay flat and level: the mirror is a plane.

## Two kinds of ground, such as stone and asphalt

Do not edit the module. Make one floor for each, side by side, and leave the mirror only in the one the player looks at most:

```js
const asphalt = level.getObjectByName('Asphalt');
if (!asphalt?.isMesh) throw new Error('Missing Asphalt mesh');
const road = createWetFloor({ surface: asphalt, width: 8, depth: 120, maps: asphaltMaps, wetness: 0.85, puddles: 0.2 });
road.reflection.enabled = false; // its puddles, placed by the same kind of mask, reflect the sky
road.mesh.position.x = 24;       // beside the other floor, never on top of it
```

## What it costs

The mirror draws the whole scene a second time. So:

1. **One mirror in the game**, on the surface the player looks at most. Benches, cars and steps get low roughness and the sky, nothing else.
2. Full resolution. Half draws a quarter of the pixels and blurs the puddle: only with the user's yes.
3. Only with approval, leave small things out: `prop.layers.set(1); camera.layers.enable(1); floor.reflection.hide(camera, 1);`. Lights and shadows are not affected.
4. `floor.reflection.resolutionScale` and `floor.reflection.enabled` exist for a cut the user asks for. Without the mirror the floor keeps the reflection of the sky.

If the sun has cascaded shadows, use `createSun` from `lighting-final-image`:
otherwise three draws all the cascades again for the camera of the mirror.

## Other water

Still ponds, wet car paint, drops and glass, rain in the air: [references/other-surfaces.md](references/other-surfaces.md).

## Check before moving on

- Bright windows and people appear upside down in puddles, feet meeting feet.
- From above the puddle is dark and nearly clear; far away, at a low angle, it is a mirror.
- Squint: the damp area and the puddle are two different tones.
- Compare the mirror off and on at the same camera. Ask before disabling it in the game.
- Open with `?webgl`: same picture, no error.

## Verify a real reflection

Identify a building edge, sky gap and moving plant across the waterline. Use one reflected camera per dominant plane with the receiver excluded, a clip plane and no recursive capture. Map the render target by projected coordinates. Distort those coordinates using the same wave normals and time as realistic-water. Attenuate distortion near invalid borders and foreground discontinuities. Gate intensity by Fresnel, wetness and roughness. Keep the sky contribution single.

Pan past a landmark until it leaves the main camera but stays in the mirror frustum. Confirm it still reflects. Freeze wave phase and check alignment, then restart waves and watch the reflected plant. Reject inverted edges, stale frames and reflections crossing dry banks. Record extra passes and cost.
