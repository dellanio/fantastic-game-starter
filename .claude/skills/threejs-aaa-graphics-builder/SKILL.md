---
name: threejs-aaa-graphics-builder
description: "Assemble or rebuild a whole realistic scene in Three.js r188 WebGPU - composition, models, light, shadows, reflections and final image together. Use when the complete scene looks poor or must be built from zero. For one defect use its specialist: materials, lighting, people, glass or vegetation."
---

# Scene graphics with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Use the project's `WebGPURenderer` from `three/webgpu` and nodes from `three/tsl`. Await `renderer.init()` before loading compressed textures or querying the backend. Share one node graph with the WebGL 2 fallback. Use `?webgl` only to test that path.

In a WebGPU game ignore recipes, from other skills too, with `WebGLRenderer`, `EffectComposer`, `ShaderMaterial`, `onBeforeCompile`, `AmbientLight` or `HemisphereLight`, and never run a `create_threejs_game.py`. A game that already runs on `WebGLRenderer` keeps it: changing the renderer is a decision of the user.

## Choose a representative view

1. Match one reference at the gameplay camera's height, lens, aspect and distance. Pick a second angle where grazing light reveals surface flaws.
2. Check silhouettes at a small size, then inspect the full image for contact, scale, repetitive detail, seams and readable paths. List the three differences that most affect play.
3. Fix scale and camera before lighting. Set a one-metre reference, consistent pivots, a clear foreground, subject and horizon. Use licensed GLB assets with PBR maps. Keep sources, credits and the asset manifest up to date.
4. Build one example of a repeated asset first. Instance repeated static meshes with shared geometry and material. For animated groups use the project's `realistic-humans` module, with compute on WebGPU and texture lookup on WebGL 2. Keep the same population.

## Material pass

Use `MeshStandardNodeMaterial` for common opaque surfaces. Reserve `MeshPhysicalNodeMaterial` for visible layers such as paint, glass or clearcoat. Keep imported skinning, UV channels, texture transforms, material groups and transparency intact. Check normal handedness at seams. For glTF maps keep base and emissive colour in sRGB and data maps linear.

Copy [the coating module](assets/coating.js) beside the rendering code for an opaque painted surface. It uses TSL to vary roughness, colour and clearcoat without rebuilding shaders. Supply textures already configured by the asset loader. Keep the original material alive while other meshes use it.

```js
import { createCoating } from './coating.js';

function coatPaint(mesh) {
  const old = mesh.material;
  const coat = createCoating({
    color: old.color, map: old.map, normalMap: old.normalMap,
    normalScale: old.normalScale, roughness: old.roughness,
    roughnessMap: old.roughnessMap, metalness: old.metalness,
    metalnessMap: old.metalnessMap, aoMap: old.aoMap,
  }, 0.75);
  mesh.material = coat.material;
  return {
    setCoverage(value) { coat.amount.value = value; },
    dispose() { mesh.material = old; coat.material.dispose(); },
  };
}
```

This example expects a single opaque material with no existing extension layers. For a complex imported material modify its node slots in place after checking which slots are already driven. For standing water use one planar reflector and the puddle mask in `water-wet-surfaces`.

## Light and finish

Copy `final-image.js` from the project's `lighting-final-image` skill beside the rendering code. Use this module for the HDR sky, a single sun and cascaded shadows. Align light direction and reflections with the same sky rotation. Start with AgX, fixed exposure 1 and bloom threshold 2. Calibrate with a neutral grey reference, then lock exposure. Keep light sources brighter than 1 in linear space until the final output transform.

```js
import { EquirectangularReflectionMapping } from 'three/webgpu';
import { createSun, createFinalImage, sunDirectionFromSky } from './final-image.js';

function finish(renderer, scene, camera, sky) {
  sky.mapping = EquirectangularReflectionMapping;
  scene.background = scene.environment = sky;
  renderer.shadowMap.enabled = true;
  const sun = createSun({ camera, scene, direction: sunDirectionFromSky(sky) });
  const image = createFinalImage({ renderer, scene, camera, sun,
    tone: 'agx', exposure: 1, bloomThreshold: 2 });
  return {
    render() { image.render(); },
    dispose() { image.dispose(); sun.dispose(); },
  };
}
```

Use the returned render method once per animation frame. The module owns the `RenderPipeline`, `pass` and TSL bloom. Add event effects through its `effect` argument, as in `threejs-aaa-vfx-builder`. Standalone projects can build the same graph from `threejs-postprocessing`.

## Review

- Check composition, silhouette, materials, lighting, people, ground contact, depth, colour, motion and readability against the same camera reference. Use the project's `visual-gate` for scoring.
- Inspect near/far shadow transitions and specular highlights in motion. Watch edges of reflective surfaces and the underside of feet. Check narrow and wide viewports.
- Run `npm run check` and `npm run captura -- graphics`. Compare both images. Record the active backend and any difference, including missing reflections or altered exposure.
- Inspect `renderer.info.render.drawCalls` after rendering. Account for shadows, reflection and post passes separately. Get approval before any visible reduction in detail, resolution, lighting or population. Dispose owned nodes and materials on unload.
