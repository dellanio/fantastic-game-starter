---
name: character-movements
description: Fix how a body moves - walking, running, turning, stairs, gestures, falls and sliding feet, and import motion to a rig (Ajian Motion, BVH, mocap, retargeting). Use when animation is stiff, robotic, missing or the feet skate. Not for how a person looks (realistic-humans) or creating the mesh (humanoit-character-modeling).
---

# Character movements with Ajian Motion

Read the bundled [Ajian workflow](references/ajian.md) and [controller guide](references/controls.md) before selecting a generator. Resolve toolkit paths from the Ajian checkout.

Adapted from [Ajian-Motion/ajian-motion](https://github.com/Ajian-Motion/ajian-motion/tree/f2fcfedcf6abe4a17a82ee0635134a606dac328e) under MIT. Keep the included LICENSE with the portable skeleton. No character or motion library is bundled.

## Discover before animating

Check game-director architecture, actual skeleton, bind pose, coordinate system, world scale, controller speed, collision capsule, gameplay event times, camera distance and who owns root motion. For a new body consult humanoit-character-modeling first. Use realistic-humans to inspect the character and bake validated crowd loops. Keep the original model and animations intact.

## Generate offline

1. Prefer the user's existing Ajian checkout or AJIAN_HOME. On Windows also check %LOCALAPPDATA%/FantasticGameStarter/ajian-motion-6.5. Verify motion.py, skills65 and examples/index.json. Read its AGENTS.md, native skill under .agents/skills/ajian-motion, controls reference and docs/PRESETS.md. Never downgrade an installed engine. If missing, see [setup](references/setup.md).
2. Run from that checkout with its isolated Python. Use UTF-8 for multilingual names. Resolve numbered actions through examples/index.json and examples/expanded/index.json. Distinguish a stored take from a newly generated controller. Use --find and --show to inspect available parameters. For a requested gesture or route preserve side, timing, gaze, weight shift, hand contacts and final pose. Use --route for continuous speed and heading changes and --scene for timed events. Use Node for sparse reconstruction. Never label an approximation as exact.
3. Create fresh output names under local/. Generate dense JSON first. Keep the recipe, seed and engine revision. Replace the example filenames on subsequent runs.

```sh
python -X utf8 motion.py --find stair
python -X utf8 motion.py --show stairFlow/ArmDownFree
python -X utf8 motion.py --preset stairFlow/ArmDownFree --set seed=731 --out local/stairs-731.json
python -X utf8 motion.py --example run --seconds 4 --speed 3.42 --turn 60 --seed 731 --out local/run-731.json
python -X utf8 motion.py --check local/run-731.json
```

4. Check each generated JSON. Review flagged times at normal speed and frame by frame. The flat-floor checker can misjudge stairs and seats. Compare feet with actual tread heights and wrists with props. Open the JSON in index.html using Skeleton only. A full kit may provide Start.html. Never accept character terms for the owner. Ajian AC02 has separate non-commercial terms. Keep private files, character data and previews out of commits. For commercial work use independently licensed characters.

## Three.js integration

Copy [motion.js](assets/motion.js), [rig.js](assets/rig.js) and the licence together. Use a single Three.js installation. The importer accepts dense 51-joint JSON in metres, Y up, Z forward, local XYZW rotations. It returns a source rig, a body AnimationClip, original translation samples and unmodified prop data. Prop tracks require separate sampling on their own timeline.

```js
const take = readAjian(json, { name: 'turn', inPlace: false });
scene.add(take.root, new THREE.SkeletonHelper(take.root));
const mixer = new THREE.AnimationMixer(take.root);
const action = mixer.clipAction(take.clip).setLoop(THREE.LoopOnce, 1);
action.clampWhenFinished = true;
action.play();
// Each simulation step:
mixer.update(dtSeconds);
```

For controller-driven travel use inPlace to strip horizontal pelvis travel only. Preserve vertical movement and heading until explicitly reconciled with the controller. Never apply travel, turn or stair height twice. BVH is body-only in centimetres. Apply the 0.01 conversion once. Experimental VRM transfer outputs numeric data, not a finished GLB.

For a different GLB, map bones by function, compensate rest orientation, scale stride to leg length, then retarget and bake on the destination rig before playback. Matching names alone cannot guarantee compatibility. Reject missing essential joints or twisted limbs. For one-shot actions preserve the final pose and blend out. For loops check the seam and speed before crowd baking.

## Acceptance

Report origin, clip length, frame count, controller, root policy, output paths and unresolved constraints. Inspect front, side and actual gameplay views with game-art-audit. Verify foot contact, joint limits, held-object contact, balance, anticipation, recovery, transition into idle and gameplay synchronization. Distinguish numerical checks from visual acceptance on the final character.
