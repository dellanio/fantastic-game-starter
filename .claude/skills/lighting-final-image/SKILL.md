---
name: lighting-final-image
description: Fix the light and mood of a scene - too dark, washed out, flat, all one colour, blocky or missing shadows, exposure, sun, sky light and final colour. Use first for any complaint about lighting, outdoors or indoors. Ships a tested sun and final image. For writing light code in TSL use threejs-lighting.
---

# Lighting and the final image

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Whatever the question, a complete answer names all of these: the HDR sky, one sun **with cascaded shadows**, the tone curve, the exposure number that
stays locked and the bloom threshold. Leave none out because the code already does it.

Do the steps in this order. Each one hides the mistakes of the next, so never fix step 2 with step 5.

1. **Sky.** One HDR sky, both background and environment. It is the fill light: no `AmbientLight`, no second and third lamp "to help".
2. **Sun.** One directional light, from the brightest point of that sky, with cascaded shadows.
3. **Exposure.** Pick one number with a grey card, write it down, never touch it again.
4. **Tone curve.** AgX by default: bright colours fade to white like film. ACES when the art direction wants hard contrast and accepts colours that shift.
5. **Bloom.** Only what is brighter than white paper in the sun: lamps, the sun's glint. If a face or a wall glows, raise the threshold (2 by default: a white wall in a sun of intensity 5 reaches about 1.5).

## Code

Copy `${CLAUDE_SKILL_DIR}/assets/final-image.js` to `src/render/`. For a screen impulse, pass `effect: impact.distort` from the local `threejs-aaa-vfx-builder` skill into `createFinalImage`.

```js
import * as THREE from 'three/webgpu';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createFinalImage, createSun, sunDirectionFromSky } from './final-image.js';

const sky = await new HDRLoader().loadAsync('./sky/late-afternoon-4k.hdr');
sky.mapping = THREE.EquirectangularReflectionMapping;
scene.background = scene.environment = sky;
scene.environmentIntensity = 0.5; // see "Balance"

const sun = createSun({ camera, scene, direction: sunDirectionFromSky(sky), color: 0xffd2a1, intensity: 5 });
const image = createFinalImage({ renderer, scene, camera, sun }); // add floor when using createWetFloor()

renderer.setAnimationLoop(() => { update(); image.render(); }); // instead of renderer.render()
```

Set `castShadow` and `receiveShadow` on the meshes and `renderer.shadowMap.enabled = true`. Under cloud, or when the sun is outside
the picture, give `elevation` and `azimuth` instead of `direction`.

## Balance

Look at one person standing in the sun, without bloom:

- Sunny side against shaded side: 3 to 1 up to 6 to 1 in late afternoon. Flat means too much sky: lower `environmentIntensity`. Black shade means too little.
- Shadows are bluish, light is warm. The difference comes from the sky and the sun, not from tinting the picture.
- A shadow must touch the feet. If it is detached, lower `sun.light.shadow.normalBias`; stripes on lit walls mean raise it.
- A grey card (`0x777777`, roughness 1) facing the sun lands at 45 to 60% on screen: that is your exposure.

## Shadows

Three cascades over 80 m with 2048 maps. Each cascade draws every caster again. Shorten
`shadowDistance` before lowering `mapSize`; distance is what makes shadows blocky. Small props far away: `castShadow = false`.

## Cuts, only with the user's yes

The picture starts complete and nothing here runs by itself. `image.cut()` applies the next step and returns its name: say what is lost and
wait for a yes before writing a call to it.

| Step | Loses |
| --- | --- |
| 1. mirror at quarter resolution | sharpness in puddles |
| 2. far shadows every other frame | nothing, unless far things move fast |
| 3. no bloom | halo of lamps |
| 4. scene at 85% | fine edges |
| 5. no mirror | people in puddles, the sky stays |
| 6. scene at 70% | visibly softer: the last resort |

Never cut the sun's shadow, the sky or the tone curve: without them the picture is no longer realistic. If step 6 is not enough, the
scene is too heavy; go back to assets.

## Names that changed

`PostProcessing` is now `RenderPipeline`; `resolveTimestampsAsync()` no longer exists, use `GPUTimer`; `PCFSoftShadowMap` is gone, use
`PCFShadowMap`. Old tutorials still use the old names.

## Check before moving on

- Screenshot in black and white: does the subject still separate from the ground?
- Turn from the sun to the shade: brightness of the same wall must not drift.
- Walk 30 m: no visible line where one cascade ends, no crawling shadow edges.
- Same view with `?webgl`: same picture, no error.

More: [references/skies-and-extras.md](references/skies-and-extras.md): choosing a sky, evenings, ambient occlusion, fog, antialiasing.

## Atmospheric perspective

Choose near, middle and distant landmarks. Match horizon radiance to the sky and weather. Cool blue-grey is a daylight option, not a universal tint. In linear HDR use positive view distance d, clear foreground distance d0 and transmittance T = exp(-density * max(d - d0, 0)). Mix horizon radiance toward scene colour with weight T. Contrast and chroma should naturally approach the horizon. Calibrate density with -log(targetT)/(d - d0) at a distant landmark.

Use the existing fog or scattering pass once. Keep UI outside it. Compare the same composition with and without haze. Check that near enemies remain readable and the skyline separates from mid-ground buildings. Distance haze alone cannot pass volumetricFog.
