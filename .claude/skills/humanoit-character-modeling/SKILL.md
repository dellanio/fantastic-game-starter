---
name: humanoit-character-modeling
description: Model one custom person - hero, villain or specific NPC with a chosen face, body, hair and clothes - in Humanoit, and export a rigged GLB. Use when a character must be created or reshaped to match a description. Not for crowds or improving existing people (realistic-humans) or animation (character-movements).
---

# Model human characters with Humanoit

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Read the GDD, visual references and game camera. Decide on the silhouette, clothing, camera distance and required motions before editing. Without a picture of this person, make one first: `npm run referencia -- sheriff "description" --views character` gives front, side, back and face (see `object-modeling`). Get a yes before sculpting. Do not use the likeness of a real person without permission. Use `realistic-humans` for in-game review, Rocketbox characters and crowds.

## Author the character

1. Open the [editor](https://humanoit.dev/) in desktop Chrome or Edge. For a local preview, follow the [official setup](https://github.com/azakhary/humanoit#run-locally) in a separate checkout. Read the asset terms before accepting package downloads. Use Companion when a feature requires it, such as native cloth simulation or MCP control.
2. Set the proportions in **Body ? Params**. Shape the face in **Face ? Sculpt** to the level of detail the camera can show. Fit hair and clothing, then check the silhouette at rest and in motion. Use the [official authoring skills](https://github.com/azakhary/humanoit/tree/7be097b523e7ee72f44a9f1845c4f15da371e1f5/skills) for specific controls.
3. Save the editable `.humanoit` under `source/`. Use **Game-ready GLB** for game materials when available. For a neutral rig with clips, open **Pose ? Rigging**, choose **Portable ? 4 weights**, select the clips and export **Animation rig**. Use **Rigged model** for the current pose and visible wardrobe. Keep the source GLB under `source/`.

If the session already has the Humanoit MCP, follow the [pairing guide](https://github.com/azakhary/humanoit/blob/main/docs/browser-and-mcp.md) and confirm the intended editor project is active. The manual workflow uses the editor UI. If the cloud session cannot reach the local editor, use the exported GLB as input.

## Prepare the in-game GLB

1. Check the [terms for each exported input](https://github.com/azakhary/humanoit/blob/main/LICENSES.md), including the body, rig, textures, hair, clothing and clips. The browser downloads the GLB, so verify redistribution rights for embedded components. Keep pending assets under `source/` and identify the input that needs clearance. Record the source, author and license in `CREDITS.md` and list the cleared model in `docs/game/05-assets.md`.
2. Check metre scale, +Z facing, planted feet, rig, clips, PBR materials and which clothing and hair actually exported. Consult the [materials guide](https://github.com/azakhary/humanoit/blob/main/docs/game-engines.md) for skin, eyes and hair. Adjust in Blender if needed. Export without Draco.
3. Pack with `node tools/kit/pack.mjs source/character.glb public/models/character.glb` and run `npm run assets`. Load the packed model with the game loader and check the materials and clips. Run `npm run peso` after the build to report asset size.
4. Review a still pose and movement at game distance in WebGPU and WebGL 2. Check foot contact, joint deformation and hair or clothing intersections. Before using the model in a crowd, verify the mesh and clip requirements in `realistic-humans`.

For body animation, locomotion or hand gestures use character-movements. Validate rest pose and contact on the final rig before baking clips.
