---
name: glass
description: Create cracked screens, shattered visors, breakable glass bottles and flying 3D shards in Three.js. Use for ThreeJSCrackedScreen, glass-break, bottle impacts, spiderweb cracks, glass transmission and fracture replay.
---

# Glass

Identify the renderer, active backend, scale, camera, simulation clock and collision owner first. Run npm run skills:architecture where available. Distinguish a damaged viewing surface from a solid prop. Keep damage state and hit detection in gameplay. Use threejs-materials for thickness, transmission and reflection probes, and threejs-aaa-vfx-builder for impact timing.

## Screen or visor

Copy [screen.js](assets/screen.js) and its ThreeJSCrackedScreen folder. The [crack generator](assets/ThreeJSCrackedScreen/cracks.js) comes from [ThreeJSCrackedScreen](https://github.com/SUDARSHANCHAUDHARI/ThreeJSCrackedScreen/blob/01991eb2e294ee710c198fc0081e6b4c84eddf3e/index.html). Retain its [MIT license](assets/ThreeJSCrackedScreen/LICENSE).

```js
import { crackedScreen } from './screen.js';
const paint = crackedScreen(output.width, output.height, [{u:.43, v:.38, spread:.85, seed:13}]);
paint(output.getContext('2d'), sourceCanvas);
```

Use distinct canvases. Read a live renderer immediately after rendering. Supply normalized coordinates from the top left of the visible content, accounting for letterboxing. Rebuild on resize or hit changes only. Keep a bounded list of hits, replay the same seeds and draw essential HUD above the damage. Pass zero as the third paint argument to disable displacement. For a static screen cache the result. For sustained full-screen use bake cell offsets and line intensity into textures on impact and sample the scene in the existing TSL pipeline to avoid per-frame canvas transfers.

## Breakable bottles

Copy the entire assets directory. Install d3-delaunay 6.0.4 with the host package manager if missing. Use the existing Three.js installation. The [bottle adapter](assets/bottle.js) uses [profiles](assets/glass-break/profiles.js) and a synchronous [Voronoi fracture kernel](assets/glass-break/worker.js) adapted from [glass-break](https://github.com/StarKnightt/glass-break/tree/14a6c3a01c3e869b6aa7eccd34e850e2e975b42a/src). Preserve both MIT notices including [StarKnightt](assets/glass-break/LICENSE).

```js
import { breakableBottle } from './bottle.js';
const bottle = breakableBottle({ type:'soda', seed:17, theta:0, hitY:.12, dir:[0,0,-1] });
scene.add(bottle.group);
bottle.update(hitTime == null ? -1 : simulationSeconds - hitTime);
// On removal call bottle.dispose().
```

Select beer, soda or whiskey. Use metres, upright local Y and a support plane at local zero. Precompute during loading for staged impacts. For aimed hits convert the hit point and incoming direction into bottle space, use atan2(x,z) and local y, then prepare the matching fracture in a worker or choose a cached variant. The example computes one pattern at construction. Negative time restores the intact mesh. Disable its collider once on impact and route audio via game-audio.

Light with an environment and a readable background. Check transmission against overlapping glass and reduce it on tight budgets. The adapter batches shards into one mesh, rotates normals and stops pieces at the floor. It approximates ballistic motion without wall or shard collisions. For interactive debris use the host physics system for large pieces. Stop updates after settling, cap simultaneous breaks and recycle or dispose.

## Evidence

Compare intact, impact, flight, rest and rewind from the gameplay camera on each required backend. Check that cracks originate at the hit, bend the image and leave controls readable. Test edge hits, repeated hits, resize and reset. Verify that shards follow the bottle profile, stay above the support surface and disappear on reset. Record frame time and peak active fragments. Keep the examples separate from production until selected.
