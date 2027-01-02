---
name: dynamic-weather
description: Make the weather change during play - storm arriving, lightning, thunder, snow, wind, fog, wetness and drying in one synchronized cycle, with AllWeatherJS. Use for a full weather system, snow, storms or day conditions that evolve. For rain that only looks wrong use realistic-rain; for wet ground alone use water-wet-surfaces.
---

# AllWeatherJS

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Use the bundled [0.3.0 source](assets/allweatherjs/src/index.js) from [AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS/tree/bca2e117d276cdf463dfffa5fab5d84a6aaf4c1d). Keep [LICENSE](assets/allweatherjs/LICENSE) and [NOTICE](assets/allweatherjs/NOTICE). Copy the entire allweatherjs directory with its module workers and binary cloud forms. Use one Three.js installation from 0.185.1 up to but excluding 0.189. For simulation alone import [weather.js](assets/allweatherjs/src/weather.js).

## Choose the renderer first

Run `npm run skills:architecture`. Inspect the initialized backend, colour buffers, clock, ground sampler, camera parent and audio owner. Follow the [native setup](https://github.com/maxliebscher/AllWeatherJS/blob/bca2e117d276cdf463dfffa5fab5d84a6aaf4c1d/docs/webgpu.md).

- Native WebGPU supports the AllWeatherJS sky. An existing WebGLRenderer needs WebGL2 and EXT_color_buffer_float.
- WebGPURenderer running on its WebGL2 backend cannot compile the native sky stages. Keep the host graph, drive its lighting, portable rain and materials from the same simulation, and use cloud-atlas for an offline environment if needed. Never silently replace the renderer.

## One simulation per world

After renderer initialization, create the following once. Pass a reusable world-space eye vector and simulation seconds per step. The state and nested vectors are mutated in place. Copy scalar values for replay snapshots.

```js
import {createWeather, createWeatherSky} from './allweatherjs/src/index.js';
const weather = createWeather({preset:'fair', seed:2885, hour:16, transition:3});
const native = renderer.backend?.isWebGPUBackend ||
  (renderer.isWebGLRenderer && renderer.extensions.has('EXT_color_buffer_float'));
const sky = native ? await createWeatherSky({renderer, scene, camera, quality:'medium'}) : null;
function step(dt, eye) {
  const state = weather.update(dt, camera.getWorldPosition(eye));
  sky?.update(state);
  return state;
}
// On a weather cue:
weather.set('storm');
```

Choose clear, fair, cloudy, fog, drizzle, rain, storm or snow. Use a fixed simulation step for repeatable forecasts. Set localRain for spatial showers. Feed windX and windZ to vegetation, water and fire in local coordinates. Use speed for metres per second. Sample wetness, leafWater, fabric and snowCover separately. Apply shelter masks before wetting surfaces. Keep runoff and puddles local to terrain.

Use createPrecipitation on a compatible path or realistic-rain in the host graph. Avoid double precipitation. For camera cuts invalidate sky history. Drive lightning and game-audio from the same event. Delay thunder by source distance divided by 343 metres per second exactly once. Unlock audio by user gesture, suppress flashes for reduced motion and avoid replaying queued sounds on seek. Dispose the sky before renderer shutdown.

Test dry to storm to dry, pause, seek, shelter and snow. Confirm actual backend, wind alignment, cloud shadows, ground contacts, exposure, HUD and frame cost. Record simulation, native sky and audio coverage separately.
