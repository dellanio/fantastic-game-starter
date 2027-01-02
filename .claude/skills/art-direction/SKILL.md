---
name: art-direction
description: Turn a photo, painting, film still or mood into a buildable look for a 3D game - element, technique and cost. Use when someone says make it look like this, wants a visual style, palette or target, or the scene has no identity. Not for judging a finished look (visual-gate) or logos and websites.
---

# Art direction

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Adapted from [scottstts/Threejs-Awesome-Graphics-Agent-Skills](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills) (MIT): the order for reading a reference and the element table.

A reference is a list of decisions somebody already made. Read them, price them and obtain approval for visible cuts.
The result is `docs/game/02-art-direction.md`.

## 1. Read the reference before thinking of technique

Look at the full picture, then region by region at high zoom. With no image, ask for one. If the user has none,
make it: `npm run referencia -- main-street "description" --views scene` uses Codex or agy when the machine has them (see `object-modeling`), and the user approves it.
If that fails too, write down the description you were given and treat it as the reference. Never invent a detail and call it reference.

1. What each thing physically is: material, how it was built, what it touches, its real size in metres.
2. The light: where the sun is (from shadow direction and length), sky against sun strength, what is in shade.
3. The ground: how rough, how wet, where it is worn. It is often half of the frame.
4. The two to five signature elements. Take one away and the picture stops being itself.
5. What contradicts itself, common in generated images. Decide the plausible version now.

## 2. Write the table

One row per element, signature elements first. Set applicability for all twelve visual-gate techniques from the GDD and cameras before building. Consult the corresponding local specialists before proposing substitutions.

| Element | Technique | Cost | Verdict |
| --- | --- | --- | --- |
| Wet stone ground (signature) | roughness and puddle mask, one reflection | one extra scene pass | keep |
| 60 people in different poses | baked poses, instanced, compute on WebGPU | two draws per person type and pass, about 0.5 MB per type | keep |
| Volumetric fog through every window | bounded volume from volumetric-atmosphere | extra scattering pass | keep and evaluate with reflections |
| 400 leaves falling | instanced quads, motion in the vertex shader | one draw, overdraw near the camera | keep |
| Cloth that folds against people | baked animation | larger clips | request approval for substitution |

- **Technique** names something that exists and that you can point to: a skill of this plugin, a class in three, a
  known method. "Shader" is not a technique.
- **Cost** is counted in things that can be counted before building: extra scene passes, draws, texture memory,
  megabytes to download.
- **Verdict** is keep, replace (with what) or cut. If no viable technique is known, flag it as pending and show alternatives for approval.

[references/technique-costs.md](references/technique-costs.md) lists usual elements with technique and cost.

Record the user's approval with each change before removing or replacing a row.

## 3. Add up

Total the scene passes, draws and megabytes of the rows marked keep. They are reported, not limited.

## 4. Fix the look in numbers

- Sun: direction, height in degrees, colour temperature. Sky: which HDR.
- Exposure and tone mapping, one value for the whole game.
- Three to five material families, each with a roughness range. Real surfaces are rarely below 0.3 when dry.
- Camera: height in metres, field of view, distance to the player.
- Colours that must never appear.

## 5. Name the captures

List three to five camera positions, each with the part of the reference it is compared with. The `visual-gate`
skill uses exactly these. Put the reference image next to the file.

## Finish

End with `Status: draft` until the user approves. The replaced and cut rows are the ones to show first: they are the
decisions the user may want to change.

## Do not

- Recreate a living artist's style, a film frame or a character that belongs to someone else. Take light, material
  and scale from them and design the rest.
- Pay for generated assets without a quote and a yes. Higgsfield, Meshy and Tripo are optional; every element needs a
  free route in the table.
- Hide a missing technique under fog, darkness or bloom.
