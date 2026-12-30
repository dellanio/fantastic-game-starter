---
name: realistic-water
description: Author transparent water, animated underwater caustics, refraction, absorption and surface reflection for Three.js scenes.
---

# realistic water

## Separate surface and receivers

Use water-wet-surfaces for the planar reflection. Establish water height, world scale, sun direction, bottom geometry and submerged props. Reuse the wave phase and simulation clock for normals, refraction and light patterns. Keep a separate opaque colour and depth sample free of the water surface.

## Integrate in TSL

Distort the opaque sample along the surface normal. Reject samples crossing a foreground silhouette. Compute the submerged path length from reconstructed positions, clamp it to zero above water and attenuate each channel with exp(-absorption * distance). Blend reflection at grazing angles using Fresnel.

For a caustic approximation project a licensed, seamless intensity sequence along the sun onto underwater receivers in world space. For each receiver trace toward the sun to intersect the water plane. Skip near-horizontal or below-horizon sun directions. Use the intersection XZ as UVs at a scale in metres. Mask outside the water footprint, under shadows and above the surface. Fade with depth and modulate direct diffuse light. Keep the pattern out of self-emission and the HUD.

## Verify

Pause simulation, orbit and confirm the pattern stays on the bottom. Resume and inspect six frames for motion, seams and wall leaks. Compare reflection and caustics independently with matched pairs in both modes. Record planarReflection and waterCaustics separately. A dry puddle scene can justify skipping underwater lighting.
