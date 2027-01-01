---
name: ambient-occlusion
description: Fix objects and feet that look like they float - contact shadows and dark corners where things touch, with baked AO or GTAO. Use when props seem glued on, joints and corners look flat, or dark halos appear. Not for the main light or sun shadows (lighting-final-image).
---

# ambient occlusion

## Establish contact

Check geometry, foot placement and shadow bias first. Plug the red channel of a linear ARM map into ambient occlusion using the correct UV set. Inspect the bake on its own. Keep crevices legible under diffuse sky light.

## Add dynamic contact where the bake misses motion

Use the GTAONode example from the installed Three.js version. Insert this before reading the existing scenePass output in createFinalImage. Keep one RenderPipeline. The helpers except ao come from three/tsl.

```js
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { pass, mrt, normalView, builtinAOContext, screenUV } from 'three/tsl';

const prepass = pass(scene, camera);
prepass.transparent = false;
prepass.setMRT(mrt({ output: normalView }));
const contacts = ao(prepass.getTextureNode('depth'), prepass.getTextureNode(), camera);
scenePass.contextNode = builtinAOContext(contacts.getTextureNode().sample(screenUV).r);
```

Merge any prior scene context. Start with a radius comparable to the contact gap in scene units. Check overlap with baked AO, keep direct light and emission intact and dispose of the added pass and AO node with the scene.

## Verify

Move a prop off the floor and pan across its silhouette. Reject a fixed black footprint, dark halos, noisy edges or double-dark corners. Compare the same frame with and without AO in both modes. Record baked, dynamic or combined under ambientOcclusion.
