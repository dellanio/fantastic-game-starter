---
name: light-assets
description: Shrinks 3D models and textures for realistic web games with gltfpack and KTX2, keeps named parts the code moves, sets up the Three.js loaders with setMeshoptDecoder, and weighs every asset and says where the megabytes are. Use when a GLB, glTF or texture is too heavy, a Three.js game loads slowly, a compressed model fails to load or loses its named parts, or someone asks for a gltfpack, meshopt, KTX2 or Basis command. Not for images on ordinary websites.
---

# Light assets

A complete answer has four things: the project packing command, named node preservation, textures to KTX2, and loader code with
`setMeshoptDecoder` and `KTX2Loader.detectSupport(renderer)`.

## First question: does the code touch a part by name?

Search before compressing: `getObjectByName`, `.children[`, `nodes.`, `scene.traverse` with a name test, animation
that targets a node. **If yes, use `-kn`.** Without it gltfpack merges meshes that share a material and drops their names, the game loads
with no error, and `getObjectByName` returns `undefined` in play. If the code looks up materials by name, add `-km`.

## The command

In this project use `node tools/kit/pack.mjs in.glb out.glb`: it keeps names, texture size and precision, and says on screen when an option cuts
something. Keep the `gltfpack` examples below for standalone projects. If the project tool fails, report the cause before changing compression.

The `gltfpack` package from npm packs geometry only: it stops with "built without BasisU support" when asked for
KTX2. Fetch the official build once per project (MIT, fingerprint checked, about 3 MB):

```bash
node "${CLAUDE_SKILL_DIR}/scripts/get-gltfpack.mjs"
```

Then, from the project folder (`tools\bin\gltfpack` on Windows):

```bash
tools/bin/gltfpack -i source/train.glb -o public/models/train.glb -cc -tu -kn -vp 16 -vn 16 -vt 16
```

| Option | Meaning | When |
| --- | --- | --- |
| `-cc` | meshopt compression, stronger ratio | always |
| `-tc` | textures to KTX2 (ETC1S): small, but colour gets visibly rougher | only with the user's yes; `-tu` instead |
| `-tu` | UASTC for every texture: larger, no visible loss | always |
| `-tl 1024` | no texture above 1024 px | only with the user's yes |
| `-kn` | keep named nodes | the code moves a part by name |
| `-si 0.5` | about half of the triangles | extra copies for things seen from afar, never the only copy |
| `-noq` | no quantisation | only to find out whether quantisation caused a defect |

Without textures, `npx gltfpack -i in.glb -o out.glb -cc -kn` is enough. Keep the original in `source/`, out of the
build. Never compress a file that is already compressed. More in [references/pipeline.md](references/pipeline.md).

## The loader

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

await renderer.init();
const ktx2 = new KTX2Loader().setTranscoderPath('./basis/').detectSupport(renderer);
const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);

const { scene: train } = await loader.loadAsync('./models/train.glb');
const door = train.getObjectByName('door_L');
if (!door) throw new Error('door_L is gone: repack train.glb with -kn');
```

`./basis/` must contain `basis_transcoder.js` and `basis_transcoder.wasm`, copied from
`node_modules/three/examples/jsm/libs/basis`. The base project does it in `vite.config.ts`. Create one loader and reuse it.

The check for the missing part is deliberate. Write one for every name the code uses.

## Weigh everything

```bash
node "${CLAUDE_SKILL_DIR}/scripts/weigh.mjs" dist
```

It lists every file with its size and share, heaviest first. There is no megabyte limit: when the weight grows, tell the user the real
size and which files hold it, and do not lower visible quality to make it smaller. Files loaded later can be left
out of the count: `--later models/level2,music`. The list of models lives in
`docs/game/05-assets.md`. Run `npm run assets -- --plan` for metadata at M0, `npm run assets -- --first-scene` for the M1 scene and `npm run assets` for all models at M3. Match each shipped model to its credits row.

## Where the weight usually is

1. Textures too large for the size on screen. A bin does not need 4096 px.
2. Separate occlusion, roughness and metalness images. One image holds the three channels.
3. Animation clips nobody plays.
4. The same model exported five times with different colours.

## Check with your eyes

Open before and after side by side at the game's camera distance. Look at normal maps on smooth surfaces, seams,
text, and moving parts. Then run the game with an empty console on both backends.

## Sources

Only assets whose licence allows it, and write down author and licence the day you download them. Poly Haven (CC0) and
Microsoft Rocketbox (MIT) are free. Meshy, Tripo and Higgsfield are paid and optional: quote the price, wait for a yes,
and always offer the free route.
