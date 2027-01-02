---
name: threejs-postprocessing
description: Add or fix full-screen effects - blur of the background (depth of field), bloom and glow, colour grading, antialiasing and distortion, in one WebGPU RenderPipeline. Use when edges flicker, glow covers everything, or a cinematic focus is wanted. Not for scene lights (lighting-final-image).
---

# Post-processing with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Start with the existing `WebGPURenderer`. Await initialization, set the tone curve and exposure once, and keep one final `RenderPipeline`. Use the same TSL graph on WebGPU and the WebGL 2 fallback. Where `lighting-final-image` is in use, extend it or pass its `effect` callback. The standalone example below is for a scene without a final graph.

## HDR and bloom

Copy [picture.js](assets/picture.js) beside your rendering code. The module builds a single `RenderPipeline` using `pass` from `three/tsl` and `bloom` from `three/addons/tsl/display/BloomNode.js`. Keep the existing animation loop.

```js
import { makePicture } from './picture.js';

const picture = makePicture(renderer, scene, camera);
renderer.setAnimationLoop(() => {
  update();
  picture.render();
});
```

Call `render()` after simulation and camera updates, once per animation frame. The scene pass tracks the renderer size. Leave the output colour transform enabled. The graph works in linear HDR so surfaces can exceed 1 until the final conversion. Test a white wall beside an emissive sign. Raise the threshold if the wall glows.

## Restrict glow to emission

For true selection, in `makePicture` replace the lines after `const world = pass(scene, camera)` through the pipeline constructor before the first render. Import `mrt, output, emissive` from `three/tsl` and `HalfFloatType` from `three/webgpu`. This adds a second attachment. Check precision, draw-buffer support and memory on both backends.

```js
world.setMRT(mrt({ output, emissive }));
const hdr = world.getTextureNode('output');
const light = world.getTextureNode('emissive');
light.value.type = HalfFloatType;
const glow = bloom(light, 0.2, 0.35, 0.8);
const pipeline = new RenderPipeline(renderer, hdr.rgb.add(glow.rgb));
```

## Additional effects

- For a screen warp, sample `hdr.sample(uv)` with adjusted `screenUV`. Clamp coordinates, correct for aspect ratio, and animate uniform values. See `threejs-aaa-vfx-builder` for a reusable impact.
- Grade linear RGB before tone mapping. Apply contrast around middle grey, clamp before fractional powers, then mix luminance and colour for saturation. Avoid applying a second output transform.
- For ambient occlusion use `ao` from `three/addons/tsl/display/GTAONode.js` with scene depth, view normals and the same camera. Inspect contact edges and motion for noise. Start with baked occlusion when available.
- Depth of field needs view-space depth. Use `world.getViewZNode()` and the `dof` node from `three/addons/tsl/display/DepthOfFieldNode.js`. Keep the HUD outside the blur. Check thin objects and foreground edges.
- Configure MSAA when creating the renderer. For a temporal technique, check the node's jitter and sample requirements before enabling it. Test camera cuts and history resets.

Update uniforms for parameter changes. If replacing the output graph, assign `pipeline.outputNode` and set `pipeline.needsUpdate = true`. Dispose abandoned resources. Verify both backends with `npm run check`.

## Cinematic eye focus

Reserve shallow depth of field for approved portraits, inspections and cinematics. Keep aiming, hazards, reticles and text sharp. For a perspective camera update world matrices, get the eye midpoint in world space and transform it by camera.matrixWorldInverse. The positive focus distance is minus its camera-space Z, not Euclidean range. Hold focus on invalid targets and reset tracking at cuts.

In r188 import dof from three/addons/tsl/display/DepthOfFieldNode.js and uniform from three/tsl. In the existing world pass, before output conversion:

```js
const focus = uniform(3);
const portrait = dof(world.getTextureNode('output'), world.getViewZNode(), focus, 1.5, 0.6);
// After updating camera and eye transforms each frame:
const depth = -eyeWorld.clone().applyMatrix4(camera.matrixWorldInverse).z;
if (depth > camera.near && depth < camera.far) focus.value = depth;
```

Feed portrait into the existing output graph for this shot. The last two inputs control the transition distance in scene units and bokeh scale, not physical lens millimetres or f-stops. Compare eyes, hair edges, foreground hats, glass and rain against the sharp frame. Reject halos and focus hunting. Restore sharp rendering on gameplay return.
