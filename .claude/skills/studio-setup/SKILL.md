---
name: studio-setup
description: Check what must be installed before building a 3D browser game, and explain the base project - Node, browser, Blender, TypeScript, WebGPU. Use when starting on a new computer, when a tool or command is missing, or to scaffold the project. Not for Phaser, Unity, Godot or websites.
---

# Studio setup

> Commands: `npm run <name>` and `tools/<file>` are those of the starter. In a game that does not have one, run it from the folder of the game with
> `node "${CLAUDE_SKILL_DIR}/../../tools/run.mjs" <name or tools/file> <arguments>`. It works on that game and names any missing npm package: install it only after
> the user's yes. `build`, `check` and `sim` belong to each game. `${CLAUDE_SKILL_DIR}` is the folder of this file. `src/sim` and `src/render` mean the rules
> and the picture, wherever the game keeps them.

Get to a project that builds, and opens on both backends, before any game code.

## 1. Check the machine

```bash
node "${CLAUDE_SKILL_DIR}/scripts/doctor.mjs"
```

It prints one line per tool: `ok`, `MISSING` (required, with the command that fixes it) or `note`.
Before `npm install` the packages show as missing; that is expected. Tell the user what is missing in
plain words. Install project packages yourself; ask before installing anything on the system.

`npm run referencia -- --check` lists the optional tools that make objects: Codex or agy for the reference picture, Blender, Meshy or Tripo for the model.

When commands cannot run in this session, give the user the commands below and say what each tells them:

| Command | What it answers |
| --- | --- |
| `node --version` | Must be 22.18 or newer |
| Open `chrome://gpu` | "WebGPU: Hardware accelerated", and which card Chrome is using |

## 2. The base project

- **The folder already has `src/render/renderer.ts` and `tools/kit/`:** it is a copy of the starter. Nothing has to be generated.
- **A new game:** copy the starter into an empty folder, then install its packages with the user's yes:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/new-game.mjs" ../my-game
```

  It brings the code, tests, tools, docs, settings and these skills, so that the game builds without the plugin. It stops, without writing, when the
  folder has anything but `.git`. Then follow the checklist in the `README.md` of the new game.
- **A game that already exists:** copy nothing over it. Keep its structure, and use the modules below and the commands one at a time.

What the base has:

| File | Job |
| --- | --- |
| `src/sim/` | the rules of the game: no three, no browser, always the same step |
| `src/render/renderer.ts` | `WebGPURenderer`, falls back to WebGL 2 by itself; `?webgl` in the address forces it |
| `src/render/loaders.ts` | `GLTFLoader` with meshopt and KTX2, ready for what `tools/kit/pack.mjs` writes |
| `src/render/provisorio.ts` | grey stand-in scene, deleted in the first milestone with a picture |
| `tools/sim.ts` | plays whole matches in Node: `npm run sim` |
| `docs/game/` | one file per stage, read by the `game-director` skill |

Copy a tested module only when the art direction asks for it:

| Module | Copy | Brings |
| --- | --- | --- |
| final image | `cp "${CLAUDE_SKILL_DIR}/../lighting-final-image/assets/final-image.js" src/render/` | sun with cascaded shadows, tone mapping, bloom |
| wet floor | `cp "${CLAUDE_SKILL_DIR}/../water-wet-surfaces/assets/wet-floor.js" src/render/` | wet ground with puddles and one reflection |
| crowd | `cp "${CLAUDE_SKILL_DIR}/../realistic-humans/assets/crowd.js" src/render/` | many people in different poses with few draw calls |
| coating | `cp "${CLAUDE_SKILL_DIR}/../threejs-aaa-graphics-builder/assets/coating.js" src/render/` | PBR film with adjustable coverage |
| impact | `cp "${CLAUDE_SKILL_DIR}/../threejs-aaa-vfx-builder/assets/impact.js" src/render/` | TSL screen distortion for the final image |

A throwaway prototype lives in `prototype/`, outside `src/`: `mkdir prototype && cp -r index.html src prototype/ && npx vite prototype`.

## 3. Prove it before moving on

Use a recent Chrome or Chromium. Set `CHROME` to the executable if needed. Run `npm run check` to build and exercise WebGPU and WebGL 2. Run `npm run captura` for paired pictures. A silent fallback on the WebGPU run fails the check.

## Rules that save hours

- Import everything from `three/webgpu` and `three/tsl` in game code. Do not mix in a second copy of three.
- `await renderer.init()` comes before the first frame and before `KTX2Loader.detectSupport()`.
- Several names changed by three 0.188. Read [references/three-0.188.md](references/three-0.188.md) before
  writing renderer, post-processing or timing code from memory.
- On a laptop with two cards, set Chrome to the high-performance card in the system graphics settings.
