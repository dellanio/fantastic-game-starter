# Other wet surfaces

## Objects standing in the rain

No mirror. Multiply the colour by 0.6 to 0.75 when the material is porous (stone, wood, cloth), leave it alone when it is not, and
multiply roughness by 0.4 on faces that look up, less on vertical ones:

```js
import { materialRoughness, mix, normalWorldGeometry, uniform } from 'three/tsl';
const wet = uniform(0.8), up = normalWorldGeometry.y.clamp(0, 1);
material.roughnessNode = materialRoughness.mul(mix(1, 0.4, wet.mul(up.mul(0.7).add(0.3))));
```

`materialRoughness` comes from `three/tsl`. The reflection comes from `scene.environment`.

## Car paint and lacquer

`MeshPhysicalNodeMaterial` with `clearcoat: 1`, `clearcoatRoughness: 0.03`. Expensive on large areas: only on the hero.

## Shallow still pond

Use the wet floor with `puddles: 1` over a dark bottom. For moving ripples add a slow normal map with two layers moving in
different directions, with strength under 0.05. Refraction needs a copy of the frame (`transmission`): one object at most.

## Rain in the air

Instanced thin quads, 0.5 to 1 m long, falling at 8 to 9 m/s in a box that follows the camera, additive, opacity under 0.15. One
draw. Rings in puddles are a flipbook or two animated circles in the normal, only within 15 m.

## After the rain, late afternoon

Low sun, long shadows, a sky brighter near the horizon, wet ground carrying the warm tone toward the camera. Put the camera
facing the light, 20° to 60° off the sun: the ground reflects the most from there. Air slightly hazy, no falling drops.
