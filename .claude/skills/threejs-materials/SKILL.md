---
name: threejs-materials
description: "Create and migrate Three.js r188 PBR materials with WebGPU, TSL and node materials. Use for glTF texture channels, wetness, paint, emissive surfaces, transparency and material debugging on both backends."
---

# Materials with WebGPU and TSL

Use `WebGPURenderer` and the same material graph on both backends. Import classes from `three/webgpu`. Prefer `MeshStandardNodeMaterial` for metal/roughness shading, `MeshPhysicalNodeMaterial` for extra layers, and `MeshBasicNodeMaterial` for intentionally unlit surfaces. Keep a glTF loader's original material when no custom nodes are needed.

## A film on upward-facing stone

Copy [stone.js](assets/stone.js) beside your rendering code. Supply PBR maps and adjust the coverage uniform as rain begins. The graph weights the effect with `normalWorldGeometry.y.clamp(0, 1)` so walls retain their original finish.

```js
import { makeStone } from './stone.js';

const stone = makeStone({ map, normalMap, roughnessMap });
mesh.material = stone.material;
stone.wetness.value = 0.65;
```

Supply the base colour, normal and roughness maps as material parameters. Change `wetness.value` without recreating the graph. For a coated hero surface see `threejs-aaa-graphics-builder`. For puddles use the single planar reflection in `water-wet-surfaces`.

## Texture and shading checks

| Map | Interpretation |
| --- | --- |
| Base colour, emissive | sRGB for ordinary colour images |
| Normal | Linear data, tangent space, inspect the green channel convention |
| ORM | Linear data, occlusion R, roughness G, metalness B |
| Alpha or mask | Linear coverage, check channel and UV transform |
| HDR environment | Linear radiance, correct equirectangular mapping |

The glTF loader sets colour spaces and UV conventions. For replacement maps on glTF meshes match `flipY`, channel, repeat and transform. Avoid changing a shared texture for a single instance. Keep metallic surfaces reflective and check the scene environment before changing the albedo.

- For foliage or hard cutouts use `alphaTest`. For soft translucent layers use `transparent` and consider `depthWrite: false`. Inspect sorting and intersections in motion.
- For glowing paint use `emissive` and `emissiveIntensity` or `emissiveNode`. Preserve values over 1 until the final tone curve.
- For many instances vary parameters using instanced attributes. Clone a shared material only when independent uniforms are required.
- Change uniform values per frame. Mark a material for recompilation only when its graph changes. Dispose replaced materials when no other mesh needs them. Dispose shared maps at the owner's teardown.

Use a fixed camera, sun and exposure to compare roughness, grazing reflection and shadow detail. Inspect both backends with `npm run check` and a paired capture.

## Stop unrelated surfaces reading as plastic

Build a reference strip under the game's environment and a moving grazing light. Treat the following as starting hypotheses, then match approved references at actual world scale.

| Surface | Metalness | Roughness starting range | Evidence |
| --- | --- | --- | --- |
| Bare steel | 1 | 0.2 to 0.55 | Environment details move across scratches |
| Dry stone | 0 | 0.65 to 0.95 | Broad highlight and grain at grazing angles |
| Leather | 0 | 0.35 to 0.7 | Soft creases, polished contact areas |

Use sRGB for base colour and linear data for normal, roughness and metalness. Keep paint, rust and wet films dielectric. Mask exposed metal separately. Place wear at real contacts, avoid uniform edge noise. Match texel density, verify tangent orientation and inspect mip shimmer in motion. Compare dry and wet samples without changing exposure.
