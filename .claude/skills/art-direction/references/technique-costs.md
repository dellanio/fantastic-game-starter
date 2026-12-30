# Usual elements, technique and cost

Costs are structural, so they can be added up before anything is built. "Pass" means drawing the scene, or part of
it, one more time.

| Element | Technique | Structural cost | Weak spot |
| --- | --- | --- | --- |
| Outdoor light | HDR sky as environment, one directional light | about 20 MB for a 4k HDR | sky and sun must agree in direction |
| Shadows over 100 m | `CSMShadowNode`, 3 cascades | up to 3 passes over the casters | each extra cascade repeats every caster |
| Wet ground, puddles | mask, low roughness, `reflector()` | 1 pass of what is reflected | only one surface can afford it |
| Sea or lake seen from afar | normal maps moving, sky reflection only | no extra pass | no local reflections |
| Contact shadows, creases | `GTAONode` | normals plus full-screen passes | halos when too strong |
| Glow of lamps | `bloom()` with threshold above 1 | several small full-screen passes | whitens everything when the threshold is low |
| Crowd | baked poses in a texture, instanced | materials x types draws per pass | needs shared skeletons |
| One hero person | skinned mesh with clips | materials x passes draws, 1 to 7 MB | faces close to the camera |
| Buildings | modular pieces, instanced; trim textures | 1 draw per piece type and material | visible repetition |
| Trees, plants | alpha-tested cards, instanced | overdraw | edges flicker without anti-aliasing |
| Rain | instanced streaks in the vertex shader | 1 draw, overdraw | must agree with the wind and the ground |
| Falling leaves, paper | instanced quads | 1 draw | the same path seen twice |
| Distance haze | fog with a height term | none | grey soup when it replaces detail |
| Light shafts | a few additive cards facing the camera | 1 draw each | wrong when the camera walks through |
| Glass | reflection of the sky plus tint, no refraction | sorted transparency | transmission redraws the scene |
| Mirrors everywhere | none that fits | 1 pass each | cut |
| Real-time global illumination | too heavy beside the rest; bake it | light maps, download size | static light only |
| Simulated cloth, hair strands | none that fits for more than one figure | - | cut, or animate in the clip |
| True volumetric fog | bounded ray march | multiple samples per pixel | check banding and light leaks with volumetric-atmosphere |
