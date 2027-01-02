---
name: threejs-aaa-vfx-builder
description: Create short effects - explosions, sparks, muzzle flash, gun smoke, hits, trails, magic, shields and shockwaves - in WebGPU and TSL. Use when a shot or impact has no visible effect or looks like a sticker. Not for lasting fire (realistic-fire), glass shards (glass) or hit timing (gameplay-feel).
---

# Effects with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Use the existing `WebGPURenderer` and `RenderPipeline`. Build materials with `three/webgpu` and effect nodes with `three/tsl`. Keep the graph portable to the WebGL 2 backend. Run setup once after `await renderer.init()`.

## Define the cue

Write the event, world anchor, lifetime, silhouette, palette and the part of the screen that must stay clear. Keep hit detection in the simulation. Trigger sound, lighting and camera response from the same event time.

| Beat | Visible signal |
| --- | --- |
| Anticipation | Gather light at the hand, socket or moving source |
| Warning | Trace the true direction or reach before contact |
| Impact | Emphasize the contact for 50–110 ms |
| Sustain | Keep the active volume readable as the source moves |
| Recovery | Fade debris, glow and distortion to zero |

Match shape to motion. Use a tapered ribbon for a blade, shards along the collision normal for stone, a curved shell for a shield. Check the silhouette with bloom disabled. Reserve the hottest values for the core.

## Distort the scene

Copy [the TSL impulse](assets/impact.js) and the updated `final-image.js` from the `lighting-final-image` skill beside the rendering code. The center is a top-left screen UV. Project the world hit using the current camera, reject points behind the camera, and convert NDC with `u = x * 0.5 + 0.5` and `v = 0.5 - y * 0.5`. Use the actual viewport for split-screen play.

```js
import { createImpact } from './impact.js';
import { createFinalImage } from './final-image.js';

function makeEffects(renderer, scene, camera, sun, floor) {
  const impact = createImpact();
  const image = createFinalImage({
    renderer, scene, camera, sun, floor, effect: impact.distort,
  });
  return {
    hit(seconds, u, v) { impact.trigger(seconds, u, v); },
    draw(seconds, reducedMotion) {
      impact.update(seconds, reducedMotion);
      image.render();
    },
    reset() { impact.reset(); },
    dispose() { image.dispose(); },
  };
}
```

This replaces the original final image construction. In another project pass the output texture of `pass(scene, camera)` to `impact.distort` and feed the returned color node to the existing output graph. Sample the original texture before bloom. Keep one output transform. When an effect needs its own glow, use an emissive MRT attachment as described in `threejs-postprocessing`.

The latest hit restarts a single pulse. Reuse uniforms between frames. The clock is simulation time in seconds, so a pause holds the pulse and a replay can seek within it. Call `reset()` on restart. Reduced motion suppresses distortion while the world-space cue stays visible.

## Contacts and trails

For soft particles, sample a separate opaque depth pass from the same camera. Keep translucent effects out of that pass with layers or a separate scene. Store depth at a matching viewport and update it before the effect draw. For a perspective camera using ordinary depth, convert both depths to the same linear range.

```js
import { cameraFar, cameraNear, linearDepth, smoothstep } from 'three/tsl';

function contactFade(opaqueDepth, widthMetres = 0.15) {
  const gap = linearDepth(opaqueDepth.r).sub(linearDepth())
    .mul(cameraFar.sub(cameraNear));
  return smoothstep(0, Math.max(widthMetres, 0.001), gap);
}
```

Multiply the particle's opacity node by this factor. Set `transparent: true`, `depthTest: true` and `depthWrite: false`. Never sample an attachment being written by the current draw. Check the effect at a wall and at the near plane.

- Sample weapon tip and base after world matrices update. Store history in a ring buffer, break strips across teleports, and use distance along the strip for texture coordinates.
- Pool sparks with instancing. Bake seeded directions on spawn. Animate with TSL attributes and a shared elapsed-time uniform. For flow maps, blend two UV phases half a cycle apart to hide reset seams.
- Clamp fractional powers to nonnegative inputs and guard zero lengths. Keep HDR values finite. Bound transparent coverage and inspect the cost of the opaque depth pass.
- Run `npm run check`. Capture before, during and after impact on both backends. Check pause, restart, reduced motion, repeated hits and screen edges. Release geometry, textures, materials and pass resources owned by the effect.
