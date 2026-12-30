# Twelve realism checks

Decide applicability from the art direction and actual camera before scoring. Record every key below in the top-level realism object. For existing sheets keep reference and scores and add realism. A missing required effect is a failure. Use na only for a justified artistic or scene exclusion such as a dry interior without water, or an approved AgX look instead of ACES.

| Key | Inspect |
| --- | --- |
| proceduralNoise | Check world scale, visible repetition and swimming during a pan. |
| normalMapping | Move a grazing light across relief. Check inverted grooves and UV seams. |
| roughnessMap | Compare highlight width on dry, damp and worn areas. |
| ambientOcclusion | Inspect contact in creases and under moving props. Check halos. |
| softShadows | Check penumbra, contact and cascade transitions as the camera moves. |
| subsurfaceScattering | Backlight thin skin or leaves. Check light leaking through thick areas. |
| planarReflection | Compare reflected positions, clipping and stability while moving. |
| waterCaustics | Check animated light on submerged receivers, shadow masking and depth falloff. |
| fresnelRim | Orbit the subject. Check angle dependence and silhouette readability. |
| volumetricFog | Move an occluder across the beam. Check depth and light leaks. |
| emissiveBloom | Compare bright emitters with nearby white surfaces. Preserve detail. |
| acesToneMapping | Compare ACES with the chosen baseline at fixed exposure. Inspect highlights and skin tones. |

For each applicable technique, isolate the effect and keep camera, time, light and exposure fixed. Record relative paths to baseline and final frames for WebGPU and WebGL 2. Compare motion separately using the required sequence. Explain what changed and where, including any backend discrepancy. If an effect is missing, compare the reference crop against actual gameplay and mark fail. Pass only when both modes meet the target. Judge each technique independently of the ten scores.

Example entries inside realism:

```json
{
  "softShadows": {
    "status": "pass",
    "webgpu": ["captures/gpu-hard.png", "captures/gpu-soft.png"],
    "webgl2": ["captures/gl-hard.png", "captures/gl-soft.png"],
    "evidence": "Both views soften the far edge while the heel stays grounded."
  },
  "waterCaustics": {
    "status": "na",
    "evidence": "The reference and playable area are entirely dry."
  }
}
```

The script checks completeness and distinct files. The reviewer judges visual quality and verifies the actual backend. Use fail for a visible defect and na only with a reason. At least one technique must be evaluated.
