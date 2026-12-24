# Pipeline details

## Look before cutting

```bash
npx gltf-transform inspect source/train.glb
```

It lists meshes, materials, textures with their size in video memory, and animations. A 4096 x 4096 PNG of 3 MB takes
about 85 MB of video memory uncompressed with mipmaps; as KTX2 it takes 11 to 22 MB. Download size and video memory are
two different problems.

## Which tool writes which texture

| Tool | KTX2 | WebP | Note |
| --- | --- | --- | --- |
| `npx gltfpack` (npm) | no | no | geometry and animation only |
| `tools/bin/gltfpack` (official build) | yes | yes | what this skill uses |
| `npx gltf-transform etc1s`, `uastc` | only with the `ktx` program installed | - | fails with `command -v ktx` otherwise |
| `npx gltf-transform webp`, `resize` | - | yes | works as installed |

WebP is small to download but expands fully in video memory, and it loses detail. Use it only when neither `tools/kit/pack.mjs` nor the
official gltfpack build runs:

```bash
npx gltf-transform webp source/train.glb work/b.glb
npx gltfpack -i work/b.glb -o public/models/train.glb -cc -kn
```

## What breaks, and why

| Symptom | Cause | Fix |
| --- | --- | --- |
| `setMeshoptDecoder must be called before loading compressed files` | loader without the decoder | set it once where the loader is created |
| `getObjectByName` returns undefined | packed without `-kn` | repack with `-kn` and add the check |
| Part moves around the wrong point | the pivot was merged into the mesh | give the part its own node with the pivot in place, then `-kn` |
| `setKTX2Loader must be called before loading KTX2 textures` | no KTX2 loader | see the loader in the skill |
| `Missing initialization with .detectSupport( renderer )` | called too early or not at all | after `await renderer.init()` |
| 404 on `basis_transcoder.wasm` | transcoder not in `public/` | copy the basis folder |
| Blocks on smooth metal | ETC1S on the normal map | `-tu normal` |
| Cracks between pieces | each piece quantised on its own | `-vp 16`, or join the pieces before packing |
| Bounding boxes look wrong in code | positions are quantised and scaled by the node | use `Box3.setFromObject`, not raw attribute values |

## Animation

`-af 30` resamples to 30 keys per second, which is enough for walking. `-ac` keeps tracks that never change, needed when
two clips are blended and one of them must hold a bone still.

## What `-kn` costs

Every named node stays a separate draw. A train with 60 named bolts becomes 60 draws. Name only what moves, and rename
or clear the rest in the 3D program before exporting.
