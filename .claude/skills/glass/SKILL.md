---
name: glass
description: Fix or create glass - windows, mirrors, bottles, screens and visors, with cracks, bullet holes, reflections that break, flying shards, and shelves of bottles with liquid. Use when cracks look drawn on, bottles look like plastic or solid blocks, or glass must shatter. Not for the surface of water or wet floors.
---

# Glass

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Identify the renderer, active backend, scale, camera, simulation clock and collision owner first. Run `npm run skills:architecture`. Distinguish a damaged viewing surface from a solid prop. Keep damage state and hit detection in gameplay. Use threejs-materials for thickness, transmission and reflection probes, and threejs-aaa-vfx-builder for impact timing.

## Screen or visor

Copy [screen.js](assets/screen.js) and its ThreeJSCrackedScreen folder. The [crack generator](assets/ThreeJSCrackedScreen/cracks.js) comes from [ThreeJSCrackedScreen](https://github.com/SUDARSHANCHAUDHARI/ThreeJSCrackedScreen/blob/01991eb2e294ee710c198fc0081e6b4c84eddf3e/index.html). Retain its [MIT license](assets/ThreeJSCrackedScreen/LICENSE).

```js
import { crackedScreen } from './screen.js';
const paint = crackedScreen(output.width, output.height, [{u:.43, v:.38, spread:.85, seed:13}]);
paint(output.getContext('2d'), sourceCanvas);
```

Use distinct canvases. Read a live renderer immediately after rendering. Supply normalized coordinates from the top left of the visible content, accounting for letterboxing. Rebuild on resize or hit changes only. Keep a bounded list of hits, replay the same seeds and draw essential HUD above the damage. Pass zero as the third paint argument to disable displacement. For a static screen cache the result. For sustained full-screen use bake cell offsets and line intensity into textures on impact and sample the scene in the existing TSL pipeline to avoid per-frame canvas transfers.

## Window or mirror in the scene

A painted line is not a crack. Copy [mirror.js](assets/mirror.js) with the crack generator folder.

```js
import { createBrokenGlass } from './mirror.js';
const glass = createBrokenGlass({ width: 3.2, height: 1.2, mirror: true, dirtMap, hits: [{ u: .48, v: .5, seed: 7, spread: .6 }] });
glass.mesh.position.set(0, 2.1, -4.95); // faces +Z
scene.add(glass.mesh);
glass.setHits([...hits, next]); // on the impact only
```

Each shard tilts the reflection and the highlight, the edge is pale crushed glass that waits for light, and the bullet leaves an uneven
hole. With `mirror: false` it is a window pane, open at the hole. A mirror draws the scene once more: use one in view,
and share the budget with the wet floor of `water-wet-surfaces`. Give it a dirt map, a frame with real depth and something worth reflecting.
Bullet marks differ in seed and spread. Two equal stars read as a decal.

## Shelves of bottles

```js
import { arrangeBottles, createBottleShelf } from './shelf.js';
const shelf = createBottleShelf(arrangeBottles({ width: 3, seed: 4 }), { backlight: .35 });
const { type, color, matrix } = shelf.take(hitIndex);     // hide the one that was hit
const broken = breakableBottle({ type, color, hitY });     // and break it in the same place
broken.group.applyMatrix4(matrix);
```

[shelf.js](assets/shelf.js) costs one draw per bottle shape and no transmission. Liquid level, turn, size and gaps vary by seed. `backlight`
stands for the lamp or mirror behind the row: match it to the scene and set it to 0 in a dark room. Labels are a
separate instanced mesh from the model file, paper with its own roughness. Bottles the player can approach use the section below.

## Breakable bottles

Copy the entire assets directory. Install d3-delaunay 6.0.4 with the host package manager if missing. Use the existing Three.js installation. The [bottle adapter](assets/bottle.js) uses [profiles](assets/glass-break/profiles.js) and a synchronous [Voronoi fracture kernel](assets/glass-break/worker.js) adapted from [glass-break](https://github.com/StarKnightt/glass-break/tree/14a6c3a01c3e869b6aa7eccd34e850e2e975b42a/src). Preserve both MIT notices including [StarKnightt](assets/glass-break/LICENSE).

```js
import { breakableBottle } from './bottle.js';
const bottle = breakableBottle({ type:'soda', seed:17, theta:0, hitY:.12, dir:[0,0,-1] });
scene.add(bottle.group);
bottle.update(hitTime == null ? -1 : simulationSeconds - hitTime);
// On removal call bottle.dispose().
```

Select beer, soda or whiskey. For another shape, get an approved picture with `object-modeling` and trace its profile. Use metres, upright local Y and a support plane at local zero. Precompute during loading for staged impacts. For aimed hits convert the hit point and incoming direction into bottle space, use atan2(x,z) and local y, then prepare the matching fracture in a worker or choose a cached variant. The example computes one pattern at construction. Negative time restores the intact mesh. Disable its collider once on impact and route audio via game-audio.

Light with an environment and a readable background. Check transmission against overlapping glass and reduce it on tight budgets. The adapter batches shards into one mesh, rotates normals and stops pieces at the floor. It approximates ballistic motion without wall or shard collisions. For interactive debris use the host physics system for large pieces. Stop updates after settling, cap simultaneous breaks and recycle or dispose.

## Evidence

For a mirror, move the camera: the reflection must slide and jump between shards. In a dark room the cracks must go dark too. Compare intact, impact, flight, rest and rewind from the gameplay camera on each required backend. Check that cracks originate at the hit, bend the image and leave controls readable. Test edge hits, repeated hits, resize and reset. Verify that shards follow the bottle profile, stay above the support surface and disappear on reset. Record frame time and peak active fragments. Keep the examples separate from production until selected.
