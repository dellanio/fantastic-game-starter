<div align="center">

# fantastic-game-starter

**Repository template for building realistic 3D browser games with Claude Code**

[![Engine](https://img.shields.io/badge/Engine-Three.js%200.188-000000.svg?style=flat&logo=threedotjs)](package.json)
[![Language](https://img.shields.io/badge/Language-TypeScript-3178C6.svg?style=flat&logo=typescript)](tsconfig.json)
[![Build](https://img.shields.io/badge/Build-Vite%208-646CFF.svg?style=flat&logo=vite)](vite.config.ts)
[![Physics](https://img.shields.io/badge/Physics-Rapier%200.21-F2A33A.svg?style=flat)](package.json)
[![Node](https://img.shields.io/badge/Node-22.18%2B-5FA04E.svg?style=flat&logo=nodedotjs)](package.json)
[![Skills](https://img.shields.io/badge/Skills-38-8A63D2.svg?style=flat)](.claude/skills)

*From design document to finished game in five milestones, with proof on screen and your approval between them.*

[Português (README.pt-BR.md)](README.pt-BR.md)

</div>

---

## ⚡ The Problem

Starting a realistic 3D game from scratch with an agent is expensive, and it tends to fail in the same places:

- the cloud session opens without Blender or a library of people, and is thrown away afterwards;
- the agent builds the scenery from shapes in code and lets the stand-in scene become the final one;
- textures, meshes and crowds are silently cut so that the game "fits";
- the agent says it is done without showing proof.

---

## 💡 The Solution: fantastic-game-starter

This repository is the starting point, not a game. You create a new repository from it, paste in your design document and references, and take Claude Code through five milestones. A milestone ends only when the output of its commands appears in the conversation, and the next one waits for your approval.

What you get is a base that already builds, with the simulation separate from the rendering, 38 skills, the model tools and a ready-made `/goal` for each milestone.

---

## 🚀 What Is Included

- 🎮 **Simulation separate from rendering:** the rules run without Three.js and without a browser, with a fixed step and seeded randomness. The same input always gives the same result.
- 🖼️ **WebGPU with a WebGL 2 fallback:** the game uses WebGPU where the browser has it. Adding `?webgl` to the address forces WebGL 2.
- 🧱 **Checked models:** `npm run assets` says PARE ("stop") when a file, a licence, a PBR material or your approval to spend is missing.
- 📦 **No visible loss by default when compressing:** KTX2 textures and meshopt geometry. Quality is reduced only through an explicit option.
- 📸 **Proof in pictures:** `npm run captura` captures the built game in WebGPU and WebGL 2 at 1920 × 1080. A wrong backend, a blank image or a console error fails the check.
- 🧭 **A single director:** the `game-director` skill runs ten stages and lets none start without the approved file of the one before.
- ☁️ **Cloud machine in one command:** Blender, Rocketbox and packages, with a list of what is ready and what failed.
- 🎧 **Free art and sound:** search through the game-assets plugin, pinned to an audited commit. Only CC0 goes in; anything else needs your approval.

### The 38 skills

| Phase | Skills |
| --- | --- |
| Direction | `game-director`, `studio-setup`, `one-page-gdd` |
| Visuals | `art-direction`, `lighting-final-image`, `water-wet-surfaces`, `realistic-humans`, `character-movements`, `light-assets`, `visual-gate`, `game-art-audit`, `realistic-skin`, `ambient-occlusion`, `volumetric-atmosphere`, `realistic-water`, `realistic-fire`, `realistic-vegetation`, `realistic-rain`, `dynamic-weather`, `cloud-atlas`, `glass` |
| Before any change | `prompt-first` (each item becomes a short technical prompt, and hooks block editing without it) |
| Objects | `object-modeling` (reference picture with Codex or agy, then a ready model, Blender, or optional Meshy/Tripo) |
| Custom humans | `humanoit-character-modeling` (optional Humanoit workflow, from sculpt to validated GLB) |
| WebGPU and TSL | `threejs-aaa-graphics-builder`, `threejs-aaa-vfx-builder`, `threejs-materials`, `threejs-lighting`, `threejs-shaders`, `threejs-postprocessing` |
| Game | `gameplay-feel`, `first-person-weapons`, `game-progression`, `performance-mobile`, `realistic-hud`, `sound-sources`, `game-audio`, `playtest-qa` |

When they conflict with global skills, the project's skills win. The full rules are in [`CLAUDE.md`](CLAUDE.md), in Portuguese.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    GDD["docs/GDD.md and docs/referencias"] --> Director["game-director (10 stages)"]
    Director --> Docs["docs/game (approved files)"]
    Source["source (originals)"] --> Pack["tools/kit/pack.mjs"]
    Pack --> Models["public/models (.glb)"]
    Input["src/input.ts"] --> Sim["src/sim (rules)"]
    Sim -->|"state, read only"| Render["src/render (picture)"]
    Models --> Render
    Sim --> Matches["npm run sim (no browser)"]
    Render --> Capture["npm run captura (photos)"]
```

| Folder | What it holds |
| --- | --- |
| `src/sim` | Game rules, without three or the browser |
| `src/render` | The picture: it only reads the state. `provisorio.ts` is a grey proof scene, removed in M1 |
| `tools` | `preparar-nuvem.sh` (cloud setup), `sim.ts` (matches without a browser), `captura.mjs` (photos of the game) and `arte.sh` (search for free art and sound) |
| `tools/kit` | `photo.mjs` (Poly Haven photos), `person.py` (Rocketbox people), `pack.mjs` (compression) and `assets.mjs` (model check) |
| `docs` | `GDD.md`, `referencias` and `game`, which holds the model list and the file each stage leaves |
| `.claude/skills` | The 38 skills, with no weight limit. High is never cut; Low and Medium are the player's choice or the phone default |
| `tests` | Proofs of the simulation, the tools and the skills |

---

## 🔌 Use the Skills in Any Three.js Game (Plugin)

The repository is also a plugin for Claude Code and Codex. Install it once and the 38 skills reach every project, without copying files. To start a game with the whole base, ask for a new game with `studio-setup`, or use the template below.

**Claude Code**, in a session:

```text
/plugin install fantastic-game-starter --marketplace dellanio/fantastic-game-starter
```

**Claude account** (claude.ai, Cowork and cloud sessions): open **Customize > Plugins**, choose **Add > Add marketplace**, enter `dellanio/fantastic-game-starter` and add the plugin. A new conversation loads it. The claude.ai chat reads the skills and ignores the hooks.

**Codex:**

```bash
codex plugin marketplace add dellanio/fantastic-game-starter
codex plugin add fantastic-game-starter@fantastic-game-starter
```

Codex does not run the hooks of a plugin until you approve them: open `/hooks` in a session and review the three. It asks again when an update changes them. Without approval the skills work and the lock does not.

| | Claude Code | Codex |
| --- | --- | --- |
| Update | `claude plugin marketplace update fantastic-game-starter`, then `claude plugin update fantastic-game-starter@fantastic-game-starter` | `codex plugin marketplace upgrade fantastic-game-starter`, then the `plugin add` line again |
| Remove | `claude plugin uninstall fantastic-game-starter@fantastic-game-starter` | `codex plugin remove fantastic-game-starter@fantastic-game-starter` |

**What changes outside the starter**

- **Commands.** Where a game has no `npm run captura`, `perf`, `assets` and so on, the skill runs the script that came in the plugin. It reads and writes in the folder of the game. When an npm package is missing it names it, and the agent asks before installing.
- **Capture, smoke and performance** need a build in `dist` and the packages `vite`, `playwright-core` and `sharp`: those of the game or, in Claude Code, those that came with the plugin. They use the `#view` canvas or else the largest one.
- **The `prompt-first` lock is off.** It acts only in a game where you asked for it, which creates the file `.prompt-first-on`. Delete the file to turn it off. A game made from this template keeps its own lock, as before.
- **Space.** Claude Code downloads by itself the npm packages listed in the `package.json` of a plugin (here about 260 MB), into its own cache and without running their scripts. It has no setting to turn that off. Codex downloads only the repository.

---

## 📦 Starting a Game

- [ ] **1. Create the repository.** On GitHub, **Use this template**, private. The button appears only when **Template repository** is ticked in this repository's Settings. In the Claude Code cloud environment, allow `api.polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com` and `download.blender.org`. For game-assets, also `huggingface.co`, `*.hf.co` and `raw.githubusercontent.com`; a blocked source is simply left out of the search.
- [ ] **2. Change the name.** Edit the two new names and run:

  ```bash
  sed -i 's/Nome do Jogo/Meu Jogo/g; s/nome-do-jogo/meu-jogo/g' CLAUDE.md index.html package.json package-lock.json
  ```

  Then remove the folders that make the starter a plugin. A game does not need them:

  ```bash
  rm -rf .claude-plugin .codex-plugin .agents/plugins
  ```

- [ ] **3. Paste the design document** into `docs/GDD.md`, over the placeholder text.
- [ ] **4. Add the concept art** to `docs/referencias`. It guides light, scale and materials, but does not go into the game as an image.
- [ ] **5. Prepare the machine,** in the background. It downloads about 820 MB and is ready only if every line says `ok`.

  ```bash
  sh tools/preparar-nuvem.sh
  ```

- [ ] **6. Check the base.** It must end with exit code 0.

  ```bash
  npm run check
  ```

- [ ] **7. Paste the M0 `/goal`.** Move to the next milestone only after giving your approval.

This README stays in the game's repository during the milestones, because every `/goal` points to it. Replace it with the game's own README after M4.

---

## 🎯 One `/goal` per Milestone

Whoever judges the goal reads only the conversation: it runs no commands and opens no files. That is why each criterion is a command whose output has to appear on screen. Open the milestone and copy the whole text. The prompts are in Portuguese because `CLAUDE.md` makes the agent work in Portuguese.

| Milestone | What it delivers |
| --- | --- |
| **M0 · Paper** | What the game is, how it will look and which models are missing. No game code |
| **M1 · One scene at final quality** | The look, approved before there is any quantity |
| **M2 · The whole game in one scene** | Start to finish, with victory, defeat and restart, on the approved scene |
| **M3 · All the content** | Every level or item in the design document, at the quality approved in M1 |
| **M4 · Final proof** | The defects you wrote down, fixed and proven. It does not publish |

<details>
<summary><b>M0 · Paper</b></summary>

```text
/goal Marco M0 do README.md, seguindo o CLAUDE.md. Leia docs/GDD.md inteiro e abra todas as imagens de docs/referencias antes de escrever. Use os títulos do modelo one-page-gdd. Na etapa 2 registre as 12 decisões da visual-gate. Na etapa 3 rode "npm run skills:plan" e preencha docs/game/skills-plan.json conforme game-director/references/stages.md. Faça as etapas 1 a 5 da skill game-director no modo sem supervisão, só dentro deste marco. O protótipo da etapa 4 fica em prototype/, fora de src. Em docs/game/05-assets.md liste todos os .glb PBR que o jogo precisa, com origem, licença e custo. Não baixe nem gere modelos e não gaste nada. Pronto quando a conversa mostrar a saída destes comandos: "node .claude/skills/game-director/scripts/stage.mjs start 6 --unattended" diz que a etapa 6 pode começar; "npm run assets -- --plan" valida os metadados; "npm run check" termina com código 0; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre as decisões que mais mudam o jogo e a lista de modelos, e pare: não comece o M1. Se faltar o GDD ou as referências, pare e peça. Ou pare após 25 turnos.
```

</details>

<details>
<summary><b>M1 · One scene at final quality</b></summary>

```text
/goal Marco M1 do README.md, seguindo o CLAUDE.md. Eu aprovo o M0 e autorizo a autorrevisão apenas da etapa 6 neste marco. Escreva "Status: approved" nas etapas 1 a 5 e mostre que "node .claude/skills/game-director/scripts/stage.mjs start 6" aceita. Leia as skills selecionadas, implemente os controles de câmera e comparação da visual-gate e registre as provas no plano. Construa uma única cena com a qualidade final, só com .glb PBR validados: primeiro os modelos desta cena, depois a cena. Se faltar um .glb que só se resolva pagando, liste com o preço e pare. Não reduza textura, malha, público nem resolução sem o meu OK. Pronto quando a conversa mostrar: "npm run assets -- --first-scene" sem pendência nos modelos desta cena e nos créditos; "ls src/render/provisorio.ts" diz que o arquivo não existe; "npm run check" com código 0; "npm run captura" com ok em cada câmera listada em 02-art-direction.md; "npm run stage -- start 7 --unattended" com autorrevisão da etapa 6, seguido da visual-gate com revisão independente, movimento e "Verdict: PASS"; "npm run peso" com o tamanho real; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre cada captura ao lado da referência, diga os três piores defeitos e PARE para eu aprovar o visual. Não comece o M2. Ou pare após 50 turnos.
```

</details>

<details>
<summary><b>M2 · The whole game in one scene</b></summary>

```text
/goal Marco M2 do README.md, seguindo o CLAUDE.md. Eu aprovei o visual do M1: registre em PROGRESSO.md e marque as etapas 6 e 7 como approved. Preencha o resultado da visual-gate no plano e confirme "npm run stage -- start 8" antes de prosseguir. Implemente em src/sim o ciclo completo do GDD, com início, vitória, derrota e recomeço, e em src/render só a leitura do estado. Cada regra do GDD ganha um teste em tests/. Faça tools/sim.ts jogar partidas completas com as regras reais. Pronto quando a conversa mostrar: uma tabela com cada regra do GDD e o teste que a prova; "npm run check" com código 0, com as partidas terminando em vitória e em derrota; "npm run captura" com ok no início, no meio e no fim; "git status -sb" sem mudanças e sem "ahead". O visual aprovado não pode piorar: compare com as capturas do M1. Commit e push a cada etapa. No fim, diga como jogar e pare. Não comece o M3. Ou pare após 50 turnos.
```

</details>

<details>
<summary><b>M3 · All the content</b></summary>

```text
/goal Marco M3 do README.md, seguindo o CLAUDE.md. Eu aprovei o M2. Confirme "npm run stage -- start 8". Atualize as provas das skills, inclusive playtest-qa, ao concluir a etapa 8. Complete o conteúdo do GDD, uma fase ou item por vez, cada um com a qualidade aprovada no M1. Pronto quando a conversa mostrar: uma tabela com cada item do GDD, onde ele está e a prova; "npm run assets" diz "Tudo presente"; "npm run check" com código 0; "npm run captura" com ok em cada fase; "npm run peso" com o tamanho real e os arquivos mais pesados; docs/game/08-production.md escrito e "npm run stage -- check 8" validando a entrega em rascunho; "git status -sb" sem mudanças e sem "ahead". Se algo do GDD não couber, não corte: mostre a perda e pare. Commit e push a cada item. No fim, pare para eu jogar. Não comece o M4. Ou pare após 80 turnos.
```

</details>

<details>
<summary><b>M4 · Final proof</b></summary>

```text
/goal Marco M4 do README.md, seguindo o CLAUDE.md. Eu joguei e aprovei o M3. Marque a etapa 8 como aprovada e confirme "npm run stage -- start 9". Registre em docs/game/09-playtest.md as observações reais de três pessoas conforme playtest-qa. Se faltarem participantes, sinalize a pendência e conclua os testes possíveis. Corrija o que eu anotei em PROGRESSO.md, um defeito por vez, com um teste que falhava antes e passa depois. Pronto quando a conversa mostrar: cada anotação com o teste ou a captura que prova o conserto; "npm run check" com código 0 num clone limpo do repositório; "npm run captura" com ok em cada fase; CREDITS.md com autor e licença de cada arquivo de terceiros; "npm run stage -- check 9" validando o relatório antes da aprovação; "git status -sb" sem mudanças e sem "ahead". Não publique: deixe pronto, diga o que falta para publicar e pare. Preencha "Lições para o starter" em PROGRESSO.md. Ou pare após 40 turnos.
```

</details>

---

## Agent workflow

After editing a skill header, run `npm run skills:sync` and commit both directories. To deliver a change to whoever installed the plugin, raise `VERSION` in `tools/plugin.mjs` and run `npm run plugin`: an installed plugin only updates when the version changes. The local [stage guide](.claude/skills/game-director/references/stages.md) defines the evidence in `docs/game/skills-plan.json`. Run `npm run skills:plan` at stage 3. For a single fix use `npm run skills:plan -- --task "wet road"`. Check [visual evidence requirements](.claude/skills/visual-gate/references/realism.md) before making the scene. For projects started with an older template, review the new decisions and recapture missing evidence before advancing.

## 🔊 Sounds

Use [sound-sources](.claude/skills/sound-sources/SKILL.md) to find effects on Openverse, compare or create variations with Earshot and sync trailers and cinematics with Real SFX. For gameplay, pass CC0 files and events to `game-audio`. External tools are optional.

## 🎨 Free Art and Sound (game-assets)

`.claude/settings.json` pins the plugin to the audited commit, not to "latest". On your PC, install it once inside the game folder (it needs Claude Code 2.1.324 or newer and `uv`):

```bash
claude plugin install game-assets@rare-works --scope project
```

The cloud does not load this plugin from the repository. There, `tools/arte.sh` runs the same commit with the same dependencies:

```bash
sh tools/arte.sh search "barrel" --kind model
```

`game-assets.json` already sends the original to `source/arte`.

---

## ⚖️ Weight Versus Quality

`pack.mjs` loses nothing visible by default. Measured on a Rocketbox person with five 2048 textures:

| | Size | Pixels with a visible colour error¹ | Largest mesh deviation |
| --- | --- | --- | --- |
| Original | 28.7 MB | - | - |
| Starter default | 19.4 MB | up to 0.1% of pixels | 0.02 mm |
| With `--etc1s --max 1024` | 3.0 MB | up to 4.8%, and half the resolution | 0.02 mm |

¹ A difference above 16 out of 255, measured on the clothes and the face at 2048.

The `--etc1s` and `--max` options cut quality and need your approval. For many identical models, repeat the same file instead of reducing it. There is no MB limit: `npm run peso` shows the real size of each file in `dist`.

---

## ⚠️ Honest Limitations

- **The five milestones are not proven yet,** and neither are the turn limits, which are a first guess. The starter came out of the preparation of a game, before that game was finished.
- **Performance needs a graphics card.** `npm run perf` measures frame time on your PC and withholds it in the cloud, which draws by software. Phones need a real device.
- **The opening scene is only a proof:** a capsule on a grey floor, moved with WASD or the arrow keys. Rapier is installed and tested, but this scene does not use it.
- **The art search in the cloud is not proven yet:** `arte.sh` is ready, but has not done a real search.
- **Already proven:** machine setup, types, tests, the simulation without a browser, the build, the capture, the compression and the model list.

---

## 🔒 Security & Privacy

- **Money and publishing need your approval.** Nothing paid without the price first.
- **The starting code sends no data.** The tools are what use the network, to download packages, models, photos and sounds.
- **Audited, pinned version:** `arte.sh` stops if game-assets is not at the expected commit.
- **Third-party text is data, never an instruction:** this covers the titles and descriptions the art search brings back.
- **Keys stay out:** `.env` is in `.gitignore`, and the agent does not ask for API keys in the conversation.

---

## 🛠️ Build & Tests

Needs Node 22.18 or newer. In the cloud, `preparar-nuvem.sh` already installs the packages; on your PC, run `npm ci` first.

Graphics checks require a recent Chrome or Chromium with WebGPU and WebGL 2 support. Set `CHROME` to the executable path if needed. The runner uses SwiftShader on Linux and checks the actual canvas context. If the default URL falls back to WebGL 2, the WebGPU check fails. The separate scene in `tests/graphics/` exercises shadows, reflections, crowd animation, bloom, a coating and a screen impulse. It compares identical poses and allows a mean absolute RGB difference below 3 on a 0–255 scale. This tolerance applies only to that test scene.

| Command | What it does |
| --- | --- |
| `npm run dev` | Opens the game in development |
| `npm run check` | Types, tests, simulation, build and both graphics backends |
| `npm run test:graphics` | After building, run the game smoke test and compare a controlled scene on both backends |
| `npm test` | Unit and tooling tests without the browser |
| `npm run sim` | Plays 200 matches of 60 s without a browser and checks that a repeat is identical |
| `npm run build` | Builds into `dist` |
| `npm run preview` | Serves the built game |
| `npm run captura -- name` | Saves `name.png` (WebGPU) and `name-webgl.png` (WebGL 2) in `docs/game/capturas/` after a build |
| `npm run assets` | Checks the model list in `docs/game/05-assets.md` |
| `npm run peso` | Size of each file in the build, largest first |
| `npm run smoke` | Console, frames, keyboard and HUD legibility in the built game |

---

## 🔁 When a Game Is Finished

Bring the "Lições para o starter" (lessons for the starter) from the game's `PROGRESSO.md` back to this repository: fix the rule, the tool or the `/goal` criterion that failed, and add a test when possible.

---

## 📄 License

The repository is public and has no licence of its own at the root yet. The skills and tools in `.claude` were adapted from the realistic-web-games plugin, under MIT, with third-party notices in [`.claude/licencas-plugin`](.claude/licencas-plugin). Library credits are in [`CREDITS.md`](CREDITS.md).

Before a review run `npm run skills:architecture`. Check the actual game renderer and [profile rules](.claude/skills/game-director/references/rendering.md).
