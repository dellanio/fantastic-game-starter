---
name: realistic-vegetation
description: Create or fix plants - trees, grass, bushes, leaves, cacti, crops and forests that move in the wind. Use when vegetation looks repeated, plastic, like solid balls, pops with distance, floats above the ground or sways mechanically.
---

# Vegetation in context

Discover the renderer, target devices, scale, biome, season and camera first. Preserve approved paths, hitboxes, enemy visibility and landmark silhouettes. Coordinate wind with water and fire.

1. Build a habitat mask from soil, moisture, slope, exposure, paths and waterline. Place clusters with open negative space. Seed each world tile independently. Keep roots projected onto terrain. Test boundaries between tiles.
2. For low grass copy [the seedable patch](assets/meadow.js) beside the renderer. Add createMeadow({ seed: 7, size: 4, height, habitat }).mesh to the scene, retaining the returned object for update(simulationSeconds) and dispose(). Both callbacks receive local x and z in metres. Count is the candidate count before rejection. Supply a ground mesh underneath. Check the density at play distance.
3. Use authored assets for hero plants. When one must be modelled, follow `object-modeling`: approved picture of the whole plant first, with the leaf described. Show trunk taper, branching and gaps through the crown. Distribute cutout leaf clusters with varied normals and matching shadow alpha. Inspect backlighting, roughness and root contact. Avoid solid green balls. Keep cacti rigid except for light flowers and nearby grass.
4. Share a traveling gust across patches. Anchor roots and vary bend by height, species and stiffness. Keep a common phase at LOD transitions. Cull per tile, reuse buffers and crossfade only when needed. Profile alpha overdraw and shadow costs before adjusting density.
5. Compare near, middle and far views, low sun and motion. Reject floating roots, repetition, shimmer, popping, clipping and blocked targets. Record six frames, camera path, seed and backend. Verify deterministic pause and replay.

[WeedsJS](https://github.com/maxliebscher/WeedsJS) is an optional reference for procedural habitats, plant geometry and LOD. Check engine compatibility, license and external assets before adopting it. The sample has no external plant dependency.
