---
name: object-modeling
description: Make one object or item for the game from a picture - furniture, barrel, cart, tool, sign, vehicle, machine, pickup. Use when a prop must be created, looks like grey boxes, or has no ready model. Generates the reference picture first, then finds or models it. Not for people (humanoit-character-modeling).
---

# Model an object from a picture

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

The picture comes first, the model second. A picture settles shape, parts, proportion, material and wear before anybody spends hours on a mesh,
and it is what the finished model is compared with. Other skills that create things send you here for steps 1 to 3.

Skip the picture when a generic piece is enough: a plain crate, a loose stone, anything ready in the catalogue that nobody will look at twice.

## 1. What this machine has

```bash
npm run referencia -- --check
```

It lists Codex and agy for the picture, and Blender, Meshy and Tripo for the model. Also look at the tools, skills and plugins of this session: Meshy
and Tripo are often connected there and the script cannot see them. Use what exists. Never ask for a key in the conversation.

## 2. The picture

The user already has one? It wins and nothing is generated: `npm run referencia -- water-barrel --use photo.jpg`. Otherwise:

```bash
npm run referencia -- water-barrel "old oak water barrel, two rusty iron hoops, tin ladle on a hook at the front" --size "0.9 m tall, 0.65 m wide"
```

- Write what a picture cannot decide by itself: real size in metres, where each part is, which parts move.
- Put the look of the game in the description (period, palette, wear), in the same words for every object, so that they belong together.
- It tries Codex, then agy, and uses the plan the user already pays for: one picture per object, not a batch of variations.
- `--views character` gives front, side, back and face. `--views scene` gives one place from eye height.
- If neither works the script stops. Ask the user for a picture. Do not model from the text alone and do not draw the reference with code.

Show the picture, with what is wrong in it. Generated views contradict each other: a part at the front corner is drawn
dead centre in the side view, a hoop changes height, the front shows a little of the top. Say which version you will follow. After the yes: `npm run referencia -- water-barrel --approve`.

The picture is a reference. It does not enter the game as a texture, label or background without a separate yes.

## 3. The model, in this order

1. **Ready and free.** Search Poly Haven (`node tools/kit/photo.mjs find models "barrel"`), then `sh tools/arte.sh search "barrel" --kind model` or the `asset_*`
   tools of game-assets, with the picture open. Only CC0 enters: credit-only licences and AI art need the user's yes. Accept a model that matches silhouette and parts. Changing material or adding one part is cheaper than modelling everything.
2. **Blender.** No match: model it, with the picture as the guide. Steps below.
3. **Meshy or Tripo, optional.** Only after Blender, when the result is not good enough or the shape is organic (carving, statue, animal, torn cloth), and
   only if this machine has one. Without Blender, offer this or a ready model. Both available? Show the two prices and let the user choose.

A game must be possible without step 3. If neither service exists here, say what is still missing in the Blender model and go on.

### In Blender

Write a script, keep it in `source/`, and run it: `blender -b --factory-startup --python-exit-code 1 -P source/water-barrel.py`. The result can be repeated and changed.

- Metres. Blender is Z up with the front towards -Y; the exported file is Y up with the front towards +Z. Origin on the floor, in the centre.
- Block the silhouette first, compare, and only then add parts. Real parts are separate pieces that touch: staves, hoops, rivets.
- Bevel every edge that catches light. Break symmetry: one stave lower, one rivet missing. Nothing floats and nothing crosses.
- Surfaces are photos (`tools/kit/photo.mjs`) with real scale in the UVs, not colours drawn by code. Turn the grain along each piece.
  Choose them by looking at the thumbnails, not by name, and correct the colour gently: pushing blacks turns rust red.
- Take the size the object needs: 1k is enough for a barrel, 2k for what fills the screen. The same barrel was 33 MB with 2k photos and 9.5 MB with 1k.
- Clean is the usual failure. Add dirt at the foot, the rim and along the metal, and one tone per board, with vertex colour or a mask.
- Detail smaller than a few millimetres goes in the normal map. Bake it from a dense copy when the mesh becomes heavy.
- Name every part the game will move and put its pivot where it turns. Export `.glb` with normals and tangents, without Draco.

### With Meshy or Tripo

- Before: what for, how many, the price shown by the service today, and a yes. Each new attempt is another charge.
- Send the approved picture, cut into single views when the service accepts several. Ask for separate parts when something moves.
- Use the plugin, skill or MCP server already connected. With only a key in the environment, read the current official API page before calling.
- The file that comes back is raw material. In Blender: real size, origin, facing, loose shells, holes, triangle count, UVs, material names. Light painted into the colour must go.
- Write the service, the date and its licence terms in `CREDITS.md`. AI art needs the user's yes to enter the game.

## 4. Compare

```bash
npm run modelo -- source/water-barrel.glb water-barrel
```

It reopens the exported file, renders the same four views and puts them under the reference, with size, triangles, parts and how much of each outline
agrees. Under 85% it says where to look. The number does not approve anything: open the sheet and list the differences in shape, parts, material and wear.
Fix and repeat. After three rounds without getting closer, change the route and say so.

## 5. Into the game

1. Where the game has its own packer or asset list, those win. Otherwise `node tools/kit/pack.mjs source/water-barrel.glb public/models/water-barrel.glb`
2. One row in `docs/game/05-assets.md` and one in `CREDITS.md`, then `npm run assets`.
3. `npm run captura` at the distance of play, in WebGPU and WebGL 2. Check contact with the floor and size beside a person.
4. Get one object approved in the game before making the others. Then repeat with the same words for the look.
