---
name: realistic-fire
description: Build or critique campfires, spreading flames, burning streets, brush fires, smoke and embers with volumetric Three.js TSL or baked alternatives. Use for repeated triangular flames, flat orange walls and fire that obscures gameplay.
---

# Fire driven by fuel and wind

Run architecture discovery from game-director. Check the live backend and approved style. Capture the original from the gameplay camera, including HUD, enemies and hazard limits. Preserve art direction, collision, damage timing and safe routes.

## Build

- Start with a fuel mask along the actual burning material. Cluster varied roots with quiet gaps. Avoid rows of equally spaced cones. Keep roots fixed while hot plumes rise and bend. Use one wind field for flames, smoke and sparks. Never assign new random values every frame.
- In this Three.js starter copy [the original TSL volume](assets/fire.js) beside the renderer. Create it once, add its mesh, place the base on the fuel and scale to metres. Use a perspective camera outside the box. Call update after camera movement with absolute simulation seconds, including pause and replay. Dispose on scene exit.

```js
const flame = createFire({ seed: 12.3, wind: 0.13, steps: 24 });
flame.mesh.position.copy(fuelPoint);
flame.mesh.scale.set(0.9, 1.35, 0.8);
scene.add(flame.mesh);
flame.update(camera, simulationSeconds);
```

- The shader integrates density front to back. Two moving noise scales vary structure and detail. Keep a bright core and translucent broken tips. Use a separate, limited warm light on nearby surfaces and selective bloom before the HUD. Add sparse rising embers, cooler drifting smoke and contact darkening. Pool instances. Respect reduced motion and avoid rapid full-screen flicker.
- Budget by projected area, overlap and samples. This example needs depth-aware termination for intersecting geometry and a separate approach for cameras entering the box. Test from behind and through occluders. For distant groups use licensed, premultiplied flipbooks with staggered phases and soft depth fades. Never silently reduce fidelity.

## Review

Inspect six frames and a paused orbit. Reject repeated silhouettes, visible box edges, floating roots, synchronized resets, white clipping and lost enemy outlines. Compare before/after from identical camera, wind, exposure and seed on every required backend. Record cost on target hardware. Use game-art-audit and visual-gate for independent review.

## References

- [THREE.Fire TSL](https://github.com/typeWolffo/THREE.Fire/tree/1b574e87418430ca0e4a85e3883de811140f7a40/src/tsl) for bounded volume sampling and turbulence. No source or texture bundled.
- [OpenEmber](https://github.com/opencodepers/openember) for optional offline smoke and flame baking. Verify exporter, rights and atlas alpha before import. No install required.
