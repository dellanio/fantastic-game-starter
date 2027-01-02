---
name: threejs-lighting
description: Write or migrate light code in Three.js r188 - WebGPU environments, directional, spot and point lights, cascaded shadows, fixed exposure, TSL fog and WebGL 2 parity. Use when implementing or debugging lights in code. For a complaint about how the scene looks start with lighting-final-image.
---

# Lighting with WebGPU and TSL

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Start with `WebGPURenderer` from `three/webgpu`. Keep one renderer for the WebGL 2 fallback. Read a representative gameplay camera before choosing light direction, shadow range and the brightest permitted surface.

## Environment and atmosphere

Copy [environment.js](assets/environment.js) beside your rendering code. The module uses `fog(color(0xbacbd9), rangeFogFactor(50, 240))` from `three/tsl` together with AgX and PCF shadows.

```js
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { lightEnvironment } from './environment.js';

const sky = await new HDRLoader().loadAsync('./sky/late-afternoon-4k.hdr');
lightEnvironment(renderer, scene, sky);
```

Choose an unclipped linear HDR panorama. Match fog colour to its horizon and edit the example distances to fit the scene in metres. Keep both sky rotations in sync. Use the environment as fill and a single directional sun for the hard light.

## Direct light and shadows

With a `WebGPURenderer` use `createSun` from `lighting-final-image`. Supply `sunDirectionFromSky(sky)` for a sky with a clear sun. Under a diffuse sky use a chosen elevation and azimuth. Start with three cascades over 80 metres and 2048 maps. For a standalone scene, attach `CSMShadowNode` from `three/addons/csm/CSMShadowNode.js` to `light.shadow.shadowNode`. Add the light and its target to the scene. Update frustums when the camera projection changes.

- Enable `castShadow` on important casters and `receiveShadow` on receivers. Check foot contact from the closest and farthest cameras.
- Inspect stripes, floating shadows and cascade boundaries. Tune camera coverage, bias and normal bias in that order. Compare motion across a split.
- For interiors, use a local environment and baked bounce. Spend shadowed local lights where they anchor a visible source. Avoid a bright outdoor environment leaking through solid walls.
- Start with exposure 1, then calibrate a matte grey reference and hold the chosen value through transitions. Check bright colour detail before adjusting bloom. The `RenderPipeline` of `lighting-final-image` applies the output transform once.

Capture the same view with the sun ahead and behind. Inspect faces in shade, thin objects, shadow edges and ground contact in both modes. Verify with `npm run check` and `npm run captura -- light`. Get approval before reducing visible quality.
