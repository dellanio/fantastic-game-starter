# Twelve realism checks

Decide applicability from the art direction and actual camera before scoring. In `docs/game/02-art-direction.md` include one table row per key with a specific reason of at least 15 characters. Use `required` or `na`. Explain each exclusion separately. For example:

| Technique | Decision | Reason |
| --- | --- | --- |
| softShadows | required | The low sun casts long shadows over the station platform. |
| waterCaustics | na | The reference and playable area are entirely dry. |

Record every key below in the top-level realism object. For na, copy the reason verbatim into evidence. A missing required effect is a failure. Resolve changes in the plan before scoring.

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

For each applicable technique, isolate the effect and keep camera, time, light and exposure fixed. Implement the URL parameters in the game, using a deterministic scene. Capture the two variants with identical parameters except for variant. Each starter command captures the selected modes. For other games use verified project capture controls:

```bash
npm run captura -- hard "camera=play&technique=softShadows&variant=before"
npm run captura -- soft "camera=play&technique=softShadows&variant=after"
```

Record relative paths to baseline and final frames for each required mode using its exact key. Omit excluded modes. The example below is dual-mode. Compare motion separately using the required sequence. Explain what changed and where, including any backend discrepancy. If the controls show no change for a required effect, mark fail. Pass only when all required modes meet the target. Judge each technique independently of the ten scores.

Example entries inside realism:

```json
{
  "softShadows": {
    "status": "pass",
    "webgpu": ["capturas/hard.png", "capturas/soft.png"],
    "webgl2": ["capturas/hard-webgl.png", "capturas/soft-webgl.png"],
    "evidence": "Both views soften the far edge while the heel stays grounded."
  },
  "waterCaustics": {
    "status": "na",
    "evidence": "The reference and playable area are entirely dry."
  }
}
```

The script checks decoded pixels, parameters, recorded backend and file integrity. The reviewer confirms that each switch actually changed the intended effect and that the captures represent gameplay. Author and reviewer names are declarations. At least one technique must be evaluated.
