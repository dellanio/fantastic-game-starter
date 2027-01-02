# Rocketbox files and clips

Contents: files, clips, joining both, traps.

## From the catalogue to the game

Use the original Rocketbox checkout and the Blender that `tools/kit/setup.sh` prepares (about 820 MB: ask first). Keep the uncompressed export under `source/`. For example:

```bash
~/blender/bin/python tools/kit/person.py Female_Adult_01 f_walk_neutral_04,f_idle_neutral_01 source/Female_Adult_01.glb
node tools/kit/pack.mjs source/Female_Adult_01.glb public/models/Female_Adult_01.glb
```

Confirm the exported clip names after packing before setting `walkClipName`. Use matching names across variants. The third-party conversion below documents conventions only. Keep its WebP files out of the game.

## Standalone conversion reference

Releases of [ch-bas/rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs/releases) carry one zip per level. Each GLB
is named `<Name>.<level>.glb`. In v0.2.1 the `low` level has roughly 5,000 triangles and 0.5 MB per person.

| Level | For |
| --- | --- |
| `low` | crowds, anyone more than about 4 m away |
| `mid` | people the camera passes close to |
| `high`, `full` | a main character with face shapes |

Conventions: metres, feet on y = 0, facing +Z, original Biped bone names (`Bip01 L Foot`). The files need
`setMeshoptDecoder(MeshoptDecoder)` and use WebP textures. They are already compressed: do not run gltfpack on them again.

Six to ten bodies at `low` weigh 3 to 5 MB. There is no megabyte limit: pick the level by distance to the camera. Clips weigh about 1.4 MB per skeleton.

## Clips

One GLB per skeleton, `rocketbox-anims-female.glb` and `rocketbox-anims-male.glb`, animation only.

| Use | Clips that loop |
| --- | --- |
| walking | `walk` (about 1.2 m/s female, 1.0 male), `stroll` (0.9 and 0.7) |
| waiting | `idle_breathe`, `idle_look_around`, `phone_text`, `phone_talk`, `newspaper`, `drink` |
| together | `talk`, `listen` |
| seated | `sit_chair_idle`, needs a seat at the right height |

`yawn`, `wave`, `walk_start`, `turn_left_90` and the sit-down clips play once and are not for `bakeClips`.

## Joining both

Bake each body with the clips of its own skeleton. Long idles cost memory: a texture of `bones × 3` by `seconds × fps`
texels, 16 bytes each. `bakeClips` stops above 8192 rows, about 270 s at 30 fps for all clips of one body. For
idles, `fps: 15` is enough if they are baked in a body that does not walk.

## Traps

- A walk that travels, played as it comes, returns to the start on every loop. `bakeClips` removes the travel.
- Speed above 1.8 times the clip looks like fast-forward. Use a jog clip or lower the speed.
- A body with two skins has its bones counted twice. It is correct, only a little heavier.
- Keep `LICENSE-ROCKETBOX.md` next to the files and credit Microsoft and the converter in the game's credits.
