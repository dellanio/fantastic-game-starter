---
name: realistic-water
description: Create or fix bodies of water - sea, rivers, lakes, waterfalls, waves, foam, underwater view and caustics, with Ultra-Water. Use when water looks like plastic, glass or a still blue plane. Not for puddles and wet streets (water-wet-surfaces) or rain (realistic-rain).
---

# Ultra-Water

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Identify the game architecture first. Run `npm run skills:architecture`, inspect the renderer constructor, active backend, Three.js version, render passes, depth convention, world scale and target frame budget. Record camera distance, water level, shore and submerged receivers. Preserve gameplay collisions and the existing renderer.

Use [IanCadle/Ultra-Water at 30ea65e](https://github.com/IanCadle/Ultra-Water/tree/30ea65ecb0a66b137aa200d099965634bdd84d51) under the bundled [MIT license](assets/ultra-water/LICENSE). Keep the notice with distributions. The bundled src subset contains water modules and their direct support files. The host scene, sky and renderer setup live in [the original application](https://github.com/IanCadle/Ultra-Water/blob/30ea65ecb0a66b137aa200d099965634bdd84d51/src/main.js).

## WebGPURenderer on either backend

Use [the TSL adapter](assets/ultra-water.js) and keep its adjacent ultra-water directory. Use one horizontal, unscaled, upward-facing XZ grid in metres. Start with spacing at most 0.2 m. Set the mean surface to world Y zero. Supply a terrain height function relative to that level, centred at the world origin. Bake once per terrain change. Omit shore for open water.

```js
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { reflector } from 'three/tsl';
import { lakeShore, ultraWater } from './ultra-water.js';

const mirror = reflector({ resolutionScale: 0.5, bounces: false });
mirror.target.rotateX(-Math.PI / 2);
scene.add(mirror.target);
const shore = lakeShore(terrainHeight, 64, 256);
const material = new MeshStandardNodeMaterial({ roughness: 0.21 });
const waves = ultraWater(material, { shore, mirror, spacing: 0.2 });
waterMesh.material = material;
// Each frame, use absolute simulation time and a smoothed amplitude multiplier.
waves.update(simulationSeconds, windGain);
```

Start with fresh material and reflector nodes. Dispose the shore map, reflector and owned scene resources on teardown. The adapter uses the original [shore solver](assets/ultra-water/src/water/shoreMap.js), signed distance for shallow colour and foam, twelve deterministic JONSWAP bands, analytic slopes and Fresnel reflection. Set the spectrum once with lakeSpectrum(windMetresPerSecond, fetchKm). Gain changes amplitude only. Use dynamic-weather for synchronized wind and rain. Local phases require a common origin for tiled meshes. Use water-wet-surfaces for mirror clipping and wet banks.

This reduced lake has no FFT, buoyancy queries, underwater pass or physical transmission. For ocean parity port the following passes to TSL and validate each one. Never attach raw GLSL passes to WebGPURenderer, including its WebGL2 fallback.

## Native WebGLRenderer ocean

For existing WebGL2 games follow the pinned application order. Check floating point render targets, filtering and multiple attachments. Budget the four 256-square cascades and reflection separately.

1. Instantiate [OceanSim](assets/ultra-water/src/water/OceanSim.js) with defaultOceanParams(). Tune wind, fetch and swell in metres per second, kilometres and degrees. Mark the simulation dirty after spectrum edits. Bake shore and foam with bakeShoreMap and bakeWaterTextures.
2. Create WaveCaustics(renderer, ocean) and [OceanSurface](assets/ultra-water/src/water/OceanSurface.js) with ocean, shore, sky and floater shadow uniforms. Bind foam, reflection matrix, shadows, opaque colour, depth and resolution. Resize targets together. Keep water out of its own reflection and opaque inputs.
3. Advance ocean.update(deltaSeconds) once per simulation step. Follow with caustics.update(sky.sunDir) and surface.update(camera, elapsedSeconds). Refresh ping-pong texture bindings. Use WaterQuery for floaters. Preserve simulation history for replay, including foam recovery.
4. Render opaque receivers and clipped planar reflection before water. Reject refraction across foreground silhouettes. Attenuate by submerged path length. Use [caustics](assets/ultra-water/src/water/Caustics.js) on lit submerged receivers only. Integrate UnderwaterPass, MarineSnow and Spray only when the camera or breaking waves justify them. Restore render targets after passes.

For rivers advect detail with the channel and mask foam around obstacles. For waterfalls author a separate falling sheet, impact spray and downstream foam. Neither path solves river hydraulics.

## Acceptance

Capture calm and windy water from gameplay and grazing angles. Inspect six moving frames for shimmer, repeated crests, seams, floating banks and foam on dry land. Pause and orbit to check reflection alignment and bottom-locked light. Compare planarReflection and waterCaustics independently in visual-gate. Record unimplemented effects explicitly. Verify actual backend, frame cost, resize, pause and replay on every required mode. Report which path ran and which effects were observed.
