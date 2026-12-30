---
name: volumetric-atmosphere
description: Build bounded light scattering, volumetric fog and visible light shafts through dusty air or mist in Three.js.
---

# volumetric atmosphere

## Choose a volume

Map the light path, occluders, near subject and far silhouettes against the reference. Use lighting-final-image for distance haze. Reserve volumetricFog for actual scattering along a view ray. Label painted shafts and range fog as approximations.

## Integrate

Use VolumeNodeMaterial from three/webgpu on a closed volume bounding the affected air. Use the opaque scene depth to end each ray at the nearest surface. Keep the volume outside the opaque depth pass to avoid feedback. Composite the premultiplied result before bloom and tone mapping in the existing pipeline.

Start with uniform low density and a shadow-casting spotlight. Set scatteringNode to vary density with world height, then add subtle world-space noise if the weather calls for it. Increase steps until bands disappear at the target camera. Verify the light type contributes to volume lighting on the installed revision. Track the added passes. Obtain approval for any quality reduction.

## Verify

Capture the same view with scattering disabled and enabled in both modes. Move a blocker through the beam and cross the volume boundary. Check occlusion behind a wall, stable density during camera motion, readable hazards and transitions at the boundary. Reject leaking shafts or visible stepping. Record the moving blocker sequence alongside volumetricFog.
