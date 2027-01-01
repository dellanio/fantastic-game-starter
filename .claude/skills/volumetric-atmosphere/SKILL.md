---
name: volumetric-atmosphere
description: Add visible light beams, fog, dust and smoke in the air - sun through windows or trees, misty streets, hazy rooms. Use when air looks empty, light shafts are missing, or fog looks like a grey curtain. Not for clouds (cloud-atlas) or brightness of the scene (lighting-final-image).
---

# volumetric atmosphere

## Choose a volume

Map the light path, occluders, near subject and far silhouettes against the reference. Use lighting-final-image for distance haze. Reserve volumetricFog for actual scattering along a view ray. Label painted shafts and range fog as approximations.

## Integrate

Use VolumeNodeMaterial from three/webgpu on a closed volume bounding the affected air. Use the opaque scene depth to end each ray at the nearest surface. Keep the volume outside the opaque depth pass to avoid feedback. Composite the premultiplied result before bloom and tone mapping in the existing pipeline.

Start with uniform low density and a shadow-casting spotlight. Set scatteringNode to vary density with world height, then add subtle world-space noise if the weather calls for it. Increase steps until bands disappear at the target camera. Verify the light type contributes to volume lighting on the installed revision. Track the added passes. Obtain approval for any quality reduction.

## Verify

Capture the same view with scattering disabled and enabled in both modes. Move a blocker through the beam and cross the volume boundary. Check occlusion behind a wall, stable density during camera motion, readable hazards and transitions at the boundary. Reject leaking shafts or visible stepping. Record the moving blocker sequence alongside volumetricFog.

## Sun through a canopy

Trace the sun vector through actual holes in the leaf cards. Match their shadow alpha cutoff to the visible canopy. For each view-ray sample use light visibility from a compatible shadow map, the light colour, scattering density and a phase function. Integrate front to back with transmittance exp(-extinction * stepLength), ending at opaque depth. Keep density independent of step count. Test support for the directional light on the installed renderer before promising sunlight. If unsupported, document a bounded approximation and its limitations.

Sweep a branch across the sun. The shadowed region must interrupt the beam and the beam must fade through mist without painting stripes on the sky or HUD. Compare a clear day and a rainy day from one locked exposure.
