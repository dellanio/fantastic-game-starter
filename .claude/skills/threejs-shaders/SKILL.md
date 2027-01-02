---
name: threejs-shaders
description: Write or convert custom shaders as TSL for Three.js r188 - noise, flow, masks, Fresnel rim, vertex movement, instancing and compute, on WebGPU with WebGL 2. Use when GLSL or ShaderMaterial must become TSL, or no ready material does the effect.
---

# Shaders with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Use `WebGPURenderer`, material classes from `three/webgpu` and graph operations from `three/tsl`. Build nodes once, then change inputs. One graph compiles for either backend. Use a simulation clock uniform for deterministic pause and replay.

## A rim that preserves PBR lighting

Copy [rim.js](assets/rim.js) beside your rendering code. The module computes a view-space Fresnel mask with `Fn` from `three/tsl`. It adds the result to the material's existing emission.

```js
import { makeRim } from './rim.js';

const rim = makeRim({ color: 0x17365f, roughness: 0.42 });
mesh.material = rim.material;
rim.power.value = 1.5;
```

Set `power.value` from the event envelope. Use the deformed surface normal and a view direction in the same space. Keep the scene's original emission. Check the silhouette on both a light and a dark background.

## Port a shader by intent

| Input or operation | TSL equivalent |
| --- | --- |
| Animated float | `const phase = uniform(0)`, update `phase.value` |
| Local displacement | assign `positionLocal.add(offset)` to `material.positionNode` |
| Surface coordinates | `uv()` for a texture, `positionWorld` for a shared field |
| Texture lookup | `texture(map, uv())`, with correct colour space |
| Per-instance data | `attribute('phase', 'float')` on an instanced attribute |
| Vertex to fragment | `varying(expression)` for interpolated data |
| Shared math | `Fn` and node operations such as `.mul()` and `.add()` |
| A lit surface | set `colorNode`, `roughnessNode`, `normalNode` or `emissiveNode` |
| Unlit graphics | `MeshBasicNodeMaterial` with a colour and an opacity node |

For a moving edge, scroll UVs with the phase, sample a mask and use `smoothstep` with a nonzero width. Avoid division by zero, guard zero-length vectors and clamp bases of fractional powers. Recompute normals for large displacements. Expand bounds for moving vertices and inspect the shadow silhouette.

## Compute and portability

After `await renderer.init()`, test `renderer.backend.isWebGPUBackend === true` before selecting storage-buffer compute. Dispatch `renderer.compute(kernel)` before drawing meshes that read the buffer. Keep writable and read-only bindings distinct. Provide a texture-backed or CPU path that preserves the same instance count and timing. See the `realistic-humans` example.

Avoid backend-specific native shader strings in shared code. For migration, translate one operation at a time, first showing its scalar output as greyscale. Check for invalid inputs at zero time and at the center of radial effects. Verify in both modes with `npm run check`.
