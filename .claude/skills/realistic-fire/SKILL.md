---
name: realistic-fire
description: Create or fix fire - flames, torches, campfires, candles, embers, burning buildings and their smoke and light, with FireyJS. Use when fire looks flat, repetitive, like a sticker or hides dangers. Not for explosions and gunshots (threejs-aaa-vfx-builder).
---

# FireyJS for games

Run architecture discovery with game-director. Inspect the actual renderer, output transform, world scale, camera and approved style. Keep gameplay damage, timing and hitboxes separate from animated fire.

## Integrate a fire bank

Copy the entire directory containing [the emitter](assets/fireyjs/fire.js) including LICENSE beside the target rendering code. Import from that local directory. No additional npm package, textures, audio, viewer or second renderer are needed for this entry point. Use the project's single Three.js installation.

```js
import { createFire } from './fireyjs/fire.js';

// After initialization of the existing renderer
const fire = await createFire({ renderer, preset: 'campfire', seed: 43, quality: 'balanced' });
fire.object.position.copy(fuelOrigin);
scene.add(fire.object);

// Before each render, use absolute seconds
fire.set({ wind: [windX, windZ] });
fire.update(simulationSeconds);

// On teardown
fire.object.removeFromParent();
fire.dispose();
```

Select candle or lamp for a wick, torch for a handheld source, campfire for logs, barrel or brazier for a contained fire, embers for residual heat. The emitter provides no bowl or fuel geometry. Keep dimensions in metres, Y up. Put a torch under its animated socket. Avoid double lighting when a scene already manages local fire lights by setting light to false at creation.

## Burning streets and brush

Use a single bank with explicit fuel locations. For example, pass these options to createFire alongside the renderer:

```js
const street = {
  preset: 'wall', capacity: 12, seed: 17,
  ports: [
    { position: [-0.63, 0, 0], width: 0.62, height: 0.83, gain: 0.84 },
    { position: [0, 0, -0.14], width: 0.88, height: 1.34 },
    { position: [0.71, 0, 0.08], width: 0.46, height: 0.58, gain: 0.66 }
  ]
};
```

Align roots to the burning surface. Vary fuel spacing, height, gain and depth. Leave visible gaps near safe routes. For changing fuel use setPorts within capacity. Group sources by local wind and lifetime. For dynamic-weather convert the world wind to local XZ, call extinguish or ignite on state transitions only, and continue updates for lingering particles. Reproduce wind and ignition history after seeking. Never replace damage rules with the visual state.

## Acceptance

Review a fixed seed at gameplay distance, near the flame and against a bright background. Check moving smoke, drifting sparks, light spill, intersections, disappearing sources, relighting and disposal. Compare at least six frames and inspect motion in every required backend. Reject repeating triangles, synchronized flames, clipped highlights, floating bases and obscured HUD. Measure overdraw and local light cost on target hardware. Use one final display transform. Verify camera and depth behavior before adding scene-specific clipping.

## Provenance and compatibility

Adapted from [maxliebscher/FireyJS](https://github.com/maxliebscher/FireyJS) under MIT. The bundled modules are the fire entry point and its dependencies from the [0.2.0 runtime](https://maxliebscher.github.io/FireyJS/fireyjs-0.2.0.tgz), archive SHA-256 ab7426a85764887bd1b8cf6dab51d0514e47405e04dbb9c0693a9f19e6812eff. Retain the included copyright notice in distributions. This subset excludes the lab, fluid studies, fixtures, audio and separate smoke systems.

Upstream declares Three.js >=0.185.1 and <0.188. This starter tests campfire with r188 on WebGPU and WebGL 2 via WebGPURenderer. Recheck both targets when upgrading. Do not force a second copy of Three.js or assume all presets and hardware have been tested.
