---
name: realistic-humans
description: "Fix people who look like clay dolls, mannequins, clones or robots - enemies, civilians, NPCs and crowds: body shape, clothes, different materials, variety, walk and contact. Use first when a character looks fake, or to add pedestrians and crowds. Not for close-up skin (realistic-skin) or sculpting one person (humanoit-character-modeling)."
---

# Realistic humans

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Players judge a person by the outline first, then by how the clothes sit, then by the walk. The face matters only when
it fills more than about a sixth of the screen height. Work in that order and stop when the camera cannot see the next step.

| Step | Pass when | Usual failure |
| --- | --- | --- |
| 1. Silhouette | filled in black at game distance, it reads as a person with a job and an age | same height and shoulders for everyone, arms away from the body |
| 2. Clothing | folds, seams and three different roughness values: fabric, leather, skin | one plastic roughness, flat colour, clothes painted on |
| 3. Walk | planted foot does not slide, hips shift, steps are out of phase between people | ground speed does not match the clip |
| 4. Contact | shadow touches the soles, feet at floor height | floating by a few centimetres, shadow detached by bias |
| 5. Face | only for close shots: eyes with a highlight, skin less shiny than plastic | starting here |

Show steps 1 to 4 in the game camera before anyone works on step 5.

## When they look like clay dolls

The usual cause is one colour and one roughness over skin, hat, coat, belt and gun. Separate the materials before touching
the face: open the character in grey light and point at each kind. Use `makeSurface` of `threejs-materials` for cloth, leather and metal,
and `realistic-skin` for the skin. Then add folds and seams to the normal map, contact shadows with `ambient-occlusion`, and a light that
separates the outline from the background. Enemies and civilians must differ in silhouette and posture, not only in a written label. A hit flash
tints for a moment and does not replace the material.

## Where the people come from

| Source | Licence | Use |
| --- | --- | --- |
| Microsoft Rocketbox via `tools/kit/person.py` | MIT | default for catalog people and crowds, metres, facing +Z |
| Humanoit via `humanoit-character-modeling` | check embedded components | custom hero or NPC |
| Your own model | yours | the hero, when the project has one |
| Meshy, Tripo or Higgsfield | paid service terms | optional. Never needed. Quote the price and wait for a yes before each generation |
| MetaHuman | unclear for this use | do not ship. Its terms were written around Unreal Engine; whether a web page that sends the model to every visitor is allowed is a question for a lawyer, not for you |

Record author, licence and address of each file. Details, file levels and clips: [references/sources-and-clips.md](references/sources-and-clips.md).

## A crowd

Do not create one `SkinnedMesh` and one `AnimationMixer` per person: draws grow with the crowd. Copy `${CLAUDE_SKILL_DIR}/assets/crowd.js` to `src/render/`.

```js
import { bakeClips, createCrowd } from './crowd.js';

await renderer.init();
const walkClipName = 'f_walk_neutral_04'; // verify against the actual exports
const variants = [];
for (const name of ['Female_Adult_01', 'Business_Female_01' /* 6 to 10 different people */]) {
  const { scene: person, animations: clips } = await loader.loadAsync(`./models/${name}.glb`);
  // Export looping clips only and verify the name of the walk in each model.
  variants.push(bakeClips(person, clips)); // read only: do not add `person` to the scene
}
const crowd = createCrowd({ renderer, variants, count: 64 }); // the same number on WebGPU and WebGL 2
scene.add(crowd.group);

// each frame, before the render
for (let i = 0; i < crowd.count; i++) crowd.setAgent(i, { x, z, yaw, clip: walkClipName, speed: 1.2 });
crowd.update(dt);
```

- `speed` is metres per second on the ground. The module knows how fast each walk travels and plays it at the matching rate, so feet do not slide. Pass `metresPerSecond: { walk: 1.3 }` to `bakeClips` for clips authored in place.
- `yaw` 0 faces +Z: `yaw = Math.atan2(vx, vz)`. Turn by steps of at most 3 rad/s, people do not snap.
- Phase and height already differ per person. Changing `clip` blends for 0.3 s.
- Draws per pass = meshes and materials of all variants, whatever the count. Every shadow cascade repeats them: 8 bodies with 3 materials cost 24 draws, plus 24 per cascade.
- Hair and lashes are cut out instead of blended, because instances cannot be sorted.
- Only looping clips. A fall or a hug belongs to the few people near the player, with a normal `SkinnedMesh`.

## Why a crowd still looks like clones

Fix in this order: different clips at the same time (a third standing: phone, waiting, talking), different speeds from 0.8 to 1.6 m/s,
headings that follow a goal rather than a grid, 6 or more bodies with distinct colours, groups of two or three walking together,
props such as bags. More triangles or better faces do not fix clones.

Behaviour that sells it: people slow down before they turn, keep about 0.6 m from each other, and look toward what matters (the train).

## Check before moving on

- Screenshot at game distance, turned to black silhouettes: can you tell five people apart?
- Slow the game to a quarter speed and watch one foot from contact to lift.
- Raise the count from 8 to 64: `drawCalls` must not move. If it does, the crowd is not instanced.
- Open the game with `?webgl`: the same people, no error.

## Sources

Adapted from [MengTo/Skills](https://github.com/MengTo/Skills) (MIT): what carries realism in a character, contact checks.
Adapted from [ch-bas/rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs) (MIT): file levels, skeleton and clip conventions. `crowd.js` is original.

For body animation, locomotion or hand gestures use character-movements. Validate rest pose and contact on the final rig before baking clips.
