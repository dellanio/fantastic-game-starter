---
name: threejs-materials
description: "Fix surfaces that look fake or like plastic - wood, rock, brick, metal, leather, fabric, paint and dirt: texture, grain, shine, wear and edges. Use when a wall, floor, railing, prop or clothing looks weak, flat, blurry or repeated. WebGPU PBR and TSL. Not for glass (glass) or skin (realistic-skin)."
---

# Materials with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Use `WebGPURenderer` and the same material graph on both backends. Import classes from `three/webgpu`. Prefer `MeshStandardNodeMaterial` for metal/roughness shading, `MeshPhysicalNodeMaterial` for extra layers, and `MeshBasicNodeMaterial` for intentionally unlit surfaces. Keep a glTF loader's original material when no custom nodes are needed.

## Wood, rock, leather, fabric and metal

When a surface looks weak, look at it in this order: shape, photo, scale, variation, shine, wear. A better shader does
not rescue a box without bevels or a blurry texture.

1. **Shape.** Bevel the edges in Blender. Rock needs uneven geometry in the silhouette, and planks need gaps.
2. **Photo.** Real scanned maps, never drawn by code: `node tools/kit/photo.mjs find textures "wood planks worn"`, then `get`. Colour, normal and `arm`.
3. **Scale.** Count a known thing: a plank is 12 to 20 cm wide, a brick 24 cm long. Give near surfaces about 1000 pixels per metre.
4. **Variation, shine and wear.** Copy [surfaces.js](assets/surfaces.js).

```js
import { makeSurface } from './surfaces.js';

const rail = makeSurface('wood', { map, normalMap, roughnessMap: arm, aoMap: arm, wearMap }, { repeat: 2, wear: 0.6, dirt: 0.5 });
mesh.material = rail.material;
rail.wear.value = 0.8; // no recompilation
```

| Kind | What sells it | Where wear goes |
| --- | --- | --- |
| `wood` | grain along each piece, dark gaps, dull with polished touch areas | top of a handrail, edge of a step, near handles |
| `rock` | large light and dark areas, fractured silhouette, dust on ledges | protruding edges, a path of hands or boots |
| `leather` | creases at joints, shine only where rubbed | edges of belt, holster and boots |
| `fabric` | no sharp highlight, soft edge light, folds in the model | knees, elbows, hems |
| `steel`, `bluedSteel` | reflections of the room that move, fine scratches | muzzle, corners, moving parts |

`wearMap` is baked from the model, white at exposed edges. Without it, nothing is worn: even noise on all edges is a cliche.
Instances of the same railing post change tone by themselves. Also alternate three or four different posts and turn them. People need
at least three of these kinds at once: cloth, leather, metal and skin with the same shine are what makes a clay doll.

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
