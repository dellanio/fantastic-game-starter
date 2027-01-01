---
name: realistic-rain
description: Fix or add falling rain - drops, drizzle, downpour, wind, splashes, puddle rings and roofs that stop it. Use when rain looks like white lines, follows the camera or falls indoors. For the wet ground use water-wet-surfaces; for a storm that comes and goes use dynamic-weather.
---

# Rain in a playable scene

Discover the target architecture with game-director. Establish the approved weather, units, main camera, safe routes, dry interiors, prevailing wind and sun or lamp direction. Capture the same encounter dry and wet. Preserve visibility of threats and input cues.

## Portable prototype

Copy [rain.js](assets/rain.js) into the game. Use the existing Three.js renderer. The sample shares CPU transforms across WebGPU and WebGL 2. It needs no compute pipeline, image download or second canvas.

```js
const rain = createRain({
  seed: 12, top: 9, wind: 1.1,
  surfaceAt: (x,z) => roofOrGroundHeight(x,z),
  puddleAt: (x,z) => exposedPuddle(x,z)
});
scene.add(rain.group);
rain.update(simulationSeconds, 0.8);
```

- Supply a fast cached local height lookup and exposed-water mask. Refresh the patch when static geometry changes. Call update with absolute simulation time and intensity from zero to one. Dispose on level exit. Seeded thinning preserves surviving trajectories.
- The example faces local negative Z. Each band is [near, far, candidate count, streak metres, speed, opacity]. Use relatively few long near streaks, medium streaks in action space and denser, shorter distant rain. Avoid additive white bars. Tune against actual field of view and exposure.
- This is a fixed patch for a constrained camera. For roaming cameras use stable world tiles, frustum culling, camera-facing streak width and edge fades. Do not parent all drops to the camera. Rotate the wind into tile coordinates. Use the same wind for leaves, smoke and rain.
- The highest sampled surface stops vertical drops. Thin roofs, sideways wind, moving blockers and multiple stacked floors need swept intersections or a directional collision map. Never declare shelter coverage from a flat-ground test. Pool splashes at contact, reserve rings for exposed water and align rings to the receiver normal on slopes.

## Integrate and verify

Use water-wet-surfaces for pooling and reflections, threejs-materials for delayed darkening and drying, realistic-water for waves, lighting-final-image for distant haze and volumetric-atmosphere for actual scattering. Keep rain out of opaque normals, shadows and HUD. Avoid fogging twice. Let lamps reveal nearby droplets without washing out silhouettes.

Walk outdoors, under an awning and back. Inspect the same route twice including a camera pan, pauses and six motion frames. Reject indoor streaks, dry-ground rings, sliding puddles, synchronized resets and lost HUD contrast. Compare all selected backends and profile draw calls, CPU upload, overdraw and frame time on target hardware.

## Further reading

[Three.js compute rain](https://threejs.org/examples/webgpu_compute_particles_rain) demonstrates GPU particle updates. [Three.js Conference](https://github.com/ektogamat/threejs-conference) demonstrates a top-down collision height field and layered wet streets. Check licenses before importing code or models. The example here is original and does not require either project.
