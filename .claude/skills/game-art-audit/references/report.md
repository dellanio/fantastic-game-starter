# Offline report

Write UTF-8 audit.json in a fresh evidence folder. Run `node "<absolute skill directory>/scripts/report.mjs" "<folder>/audit.json"` with Node 22.18+, from the folder of a game that has sharp installed. Open Revisao-Qualidade-Visual.html locally. Existing reports are protected from overwrite. Keep secrets and personal information out. Example blocked card:

```json
{
  "game":"Title", "build":"branch, SHA, diff, build, runtime and atlas",
  "summary":"Executive summary, pillars, coverage, missing conditions, priorities and level proposal",
  "gate":"No verdict. Detail missing evidence, scores and checks here.",
  "phases":["Port"],
  "items":[{
    "key":"port-01-night", "id":"01", "name":"Boat", "phase":"Port",
    "category":"Vehicle", "priority":"—", "images":[], "scores":{},
    "gap":"Blocked before boarding", "proof":"",
    "diagnosis":"No evidence", "action":"Recapture at boarding",
    "effort":"Low", "acceptance":"Boat visible at play distance"
  }]
}
```

- List every level in phases. Use a unique key, original id and catalog phase. Include a blocked card for inaccessible levels. Use — for keep or no priority.
- In images use objects like `{"file":"port/play.png","kind":"atual","label":"Camera 1, WebGL, desktop, night, 2 s"}`. Use local relative PNG, JPEG or WebP paths. Place comparison pairs together. Other kinds are antes, proposta and referência. Include temporal evidence for motion. Never label a concept as atual.
- Use exact scores keys modeling, materials, coherence, lighting, animation, readability, finish and integration. Use numbers, N/A or pendente. In proof map each criterion to an image, detail, position and time or justify N/A. Explain missing evidence in gap. No current image means no score. Average numeric criteria per card, scored cards per level and scored levels per game equally. Gaps make results partial. Coverage depends on inventory completeness.
- In diagnosis record symptom, impact, reuse and affected levels. In action specify intervention, technique, skill, reference and model needs and reuse. Choose keep, recapture, retexture, partial or full remodel, reanimate, adjust material, lighting or composition, replace effect or justify another intervention. Include cost, risk and performance in effort. Give an observable acceptance test and retest camera.
- The UI is localized for Brazilian Portuguese. Choices are exclusive. Local storage depends on browser and file path. Export JSON before moving the HTML. Match full hash with the embedded original hash, game, build and keys. The hash identifies the report, not the owner. Confirm authorization in conversation.