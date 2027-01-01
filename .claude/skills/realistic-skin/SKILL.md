---
name: realistic-skin
description: Fix skin and eyes up close - faces like wax, plastic or clay, dead eyes, light through ears and fingers, pores and sweat. Use for portraits, hands near the camera and close characters. When the whole person looks fake, cloned or like a clay doll, start with realistic-humans.
---

# realistic skin

## Prepare the skin

Use realistic-humans first to check scale, gait and silhouette. Compare a neutral front light with a backlit profile at the actual camera distance. Keep the source rig, morph targets, groups, UVs and material bindings. Clone only the skin material for each distinct set of maps. Preserve sRGB base colour and linear normal, roughness and occlusion data.

## Add subsurface response

Use MeshSSSNodeMaterial from three/webgpu. In three/tsl multiply a warm linear colour by an artist-authored transmission mask for thicknessColorNode. White means more transmitted light here. Invert a physical thickness map if white marks thick areas. Without a reliable mask, request one or document the limitation. Keep eyes, teeth, clothing and hair outside this mask.

Start with thicknessScaleNode at zero for the baseline. Increase it under the same sun until ear rims and fingers pick up light. Adjust thicknessPowerNode for the angular falloff. Preserve pores and highlights on the cheeks. Keep the corneal reflection separate and check the iris under a moving light.

## Verify

Rotate the head through shadow, blink and flex fingers. Reject a glowing skull, waxy skin, leaks through hair or seams around the neck. Save matching baseline and final frames in both render modes for subsurfaceScattering. Record the material and mask used.
