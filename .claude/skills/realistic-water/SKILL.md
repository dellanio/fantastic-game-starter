---
name: realistic-water
description: Create rivers, oceans, waterfalls, foam, waves, transparent water, animated underwater caustics, refraction, absorption and surface reflection for Three.js scenes.
---

# realistic water

Discover the active renderer and required modes first. Use the gameplay camera to identify scale, depth cues and the dominant current. Separate calm pools, fast channels, breaking coasts and falls. Preserve the playable shoreline.

## Moving surface

Copy [the two-direction TSL wave field](assets/waves.js) beside the renderer. Call riverWaves(material) once on a new MeshStandardNodeMaterial or MeshPhysicalNodeMaterial before first render. Use a subdivided XZ grid facing up with unit scale in metres. Call the returned update(simulationSeconds) each frame. The shorter wave is about 0.70 m long, so start with spacing below 0.09 m. The sample provides displacement and matching analytic normals only. Compose existing position and normal nodes explicitly when integrating.

Modulate roughness and crest detail across scales. Mask foam by shoreline depth, current and obstacles. Carry foam downstream and let it dissipate. At a waterfall separate the falling sheet, splash at impact, aerated pool and drifting mist. Use a world-space phase across tiles. Keep dry banks clear. Compare shallow and deep colour at equal exposure.

Use [Wobble FX](https://github.com/dxu/wobble-fx) for reference on water interaction and [Web-Ocean](https://github.com/Noniv/web-ocean) for ocean scale. Inspect licenses per asset and avoid importing another renderer. Treat compute-only paths as distinct from portable TSL.

## Separate surface and receivers

Use water-wet-surfaces for the planar reflection. Establish water height, world scale, sun direction, bottom geometry and submerged props. Reuse the wave phase and simulation clock for normals, refraction and light patterns. Keep a separate opaque colour and depth sample free of the water surface.

## Integrate in TSL

Distort the opaque sample along the surface normal. Reject samples crossing a foreground silhouette. Compute the submerged path length from reconstructed positions, clamp it to zero above water and attenuate each channel with exp(-absorption * distance). Blend reflection at grazing angles using Fresnel.

For a caustic approximation project a licensed, seamless intensity sequence along the sun onto underwater receivers in world space. For each receiver trace toward the sun to intersect the water plane. Skip near-horizontal or below-horizon sun directions. Use the intersection XZ as UVs at a scale in metres. Mask outside the water footprint, under shadows and above the surface. Fade with depth and modulate direct diffuse light. Keep the pattern out of self-emission and the HUD.

## Verify

Pause simulation, orbit and confirm the pattern stays on the bottom. Resume and inspect six frames for motion, seams and wall leaks. Compare reflection and caustics independently with matched pairs on every required backend. Record planarReflection and waterCaustics separately. A dry puddle scene can justify skipping underwater lighting.
