---
name: cloud-atlas
description: Create or improve clouds and the sky - volumetric cumulus, cirrus, storm skies, sunset colours and HDR sky export, with Cloud Atlas. Use when the sky is flat, empty, fake or needs a new mood. Live preview is WebGL 2; WebGPU games use the exported HDR. Not for weather that changes during play (dynamic-weather).
---

# Cloud Atlas

Use [Cloud Atlas 2.0.0](https://github.com/Michalogene/cloud-atlas/tree/e0efbc899cf996c4cdf45708d9039d5cec9cf498) with its [MIT license](assets/cloud-atlas/LICENSE). This bundle contains the TypeScript renderer, shaders, weather, recipe and export modules. The upstream React UI, CLI, server and optional fluid volumes are external.

## Choose a sky path

Discover game architecture, actual backend, camera altitude, solar convention, exposure, budget and existing environment. Use dynamic-weather for live weather state. Use one visible sky and one owner of sunlight. Cloud Atlas creates its own WebGL2 context. Run the [preview](assets/cloud-atlas/src/preview.ts) in an isolated Vite authoring page with a dedicated sized canvas. The upstream app targets Three.js 0.174. Keep host dependencies independent.

```ts
import {previewSky} from './cloud-atlas/src/preview';
const sky = previewSky(canvas, {seed:42017, timeOfDay:17, regime:'broken',
  coverage:.62, breaks:.35, cloudType:.8, density:2.1, windSpeed:.8});
await sky.waitForSkyReady();
sky.renderConvergedFrames(16);
// Call sky.dispose() when closing the preview.
```

Start in procedural mode. Select fair, broken, overcast or storm. Keep a [recipe](assets/cloud-atlas/src/sky/SkyRecipe.ts) per shot with seed, time, view, altitude, coverage, density and detail. Change one parameter per comparison. Lower cloudType for sheets and raise it for cumulus. Inspect horizon, zenith and the sun edge. Use the complete upstream distribution for fluid data. Verify the texture status before claiming a fluid simulation.

## Deliver to a game

Use [SkyExporter](assets/cloud-atlas/src/export/SkyExporter.ts) for linear Radiance HDR, PNG and JSON. For batch work use the pinned upstream checkout with its dependencies installed and Chrome available. Run from its root:

```sh
npm run sky -- export "golden hour cumulus" --seed 42017 --out ./skies --name golden --hdr 4096x2048
```

For WebGPU or the starter fallback load the exported equirectangular HDR through the host HDR loader, keep it linear, prefilter for rough reflections and align the key light and environment rotation. Apply display tone mapping once. The HDR includes exposure and omits screen-space shafts. A baked sky has no evolving volume. For live clouds use the compatible AllWeatherJS path or a measured TSL port. Avoid inserting GLSL materials into WebGPURenderer.

Verify a complete panorama seam, cloud motion, silhouette contrast, sun alignment in water, camera cuts and stability after resize. Measure peak memory and GPU time. Report recipe and actual mode, distinguishing a baked environment from real-time rendering.
