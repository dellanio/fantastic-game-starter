# fantastic-game-starter

Use as regras do projeto em [CLAUDE.md](CLAUDE.md). A fonte das skills deste repositório é `.claude/skills/<nome>/SKILL.md`. Leia a versão local antes de usar qualquer referência externa com o mesmo nome.

Para cenas e efeitos, use `threejs-aaa-graphics-builder` e `threejs-aaa-vfx-builder`. Para materiais, iluminação, shaders e pós-processamento, use `threejs-materials`, `threejs-lighting`, `threejs-shaders` e `threejs-postprocessing`.

Prefira WebGPU e TSL. Mantenha o mesmo `WebGPURenderer` e o mesmo grafo no modo WebGL 2. Ao consultar outras skills do Three.js, use a seção *WebGPU and TSL*. Valide com `npm run check`. A verificação do WebGPU precisa confirmar que o navegador realmente o usou.
