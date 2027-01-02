# fantastic-game-starter

Use as regras do projeto em [CLAUDE.md](CLAUDE.md). A fonte das skills deste repositório é `.claude/skills/<nome>/SKILL.md`. Leia a versão local antes de usar qualquer referência externa com o mesmo nome.

Antes de editar o jogo, siga [prompt-first](.claude/skills/prompt-first/SKILL.md) em cada item do pedido: leia o código e a imagem de referência, escreva o micro-prompt em `docs/briefs/<item>.md` e abra com `npm run prompt -- open <item>`. A trava recusa arquivo do jogo fora de um micro-prompt aberto. No Codex ela só funciona depois de aprovada em `/hooks`.

Dê prioridade aos arquivos em `.claude/skills`, inclusive para scripts, referências e assets. As entradas de `.agents/skills` são geradas com `npm run skills:sync`. Para o jogo completo, siga a `game-director`, gere o plano na etapa 3 com `npm run skills:plan` e valide as transições com `npm run stage -- start N`. Para uma tarefa pontual, consulte `npm run skills:plan -- --task "descrição"`, leia as skills pertinentes e registre a prova no resumo da tarefa.

Para cenas e efeitos, use `threejs-aaa-graphics-builder` e `threejs-aaa-vfx-builder`. Para materiais, iluminação, shaders e pós-processamento, use `threejs-materials`, `threejs-lighting`, `threejs-shaders` e `threejs-postprocessing`.

Para realismo, consulte `realistic-skin`, `ambient-occlusion`, `volumetric-atmosphere`, `realistic-water` em `.claude/skills`. Aplique a revisão das doze técnicas da `visual-gate`.

Para sons, leia [sound-sources](.claude/skills/sound-sources/SKILL.md) e use `game-audio` para integrar os efeitos ao jogo.

Para criar um objeto ou item, leia [object-modeling](.claude/skills/object-modeling/SKILL.md): imagem de referência aprovada primeiro, modelo depois.

Para criar um personagem humano sob medida, leia [humanoit-character-modeling](.claude/skills/humanoit-character-modeling/SKILL.md). Para avaliar o resultado no jogo ou montar multidões, leia [realistic-humans](.claude/skills/realistic-humans/SKILL.md).

Prefira WebGPU e TSL. Mantenha o mesmo `WebGPURenderer` e o mesmo grafo no modo WebGL 2. Ao consultar outras skills do Three.js, use a seção *WebGPU and TSL*. Valide com `npm run check`. A verificação do WebGPU precisa confirmar que o navegador realmente o usou.

Para auditoria de qualidade visual por fase ou atlas, use `game-art-audit` e entregue o HTML antes de implementar melhorias. Mantenha o parecer da `visual-gate` separado.

Antes de auditar, identificar a arquitetura com `npm run skills:architecture`, ler o perfil e verificar o backend ativo. As recomendações WebGPU/TSL deste starter dependem da arquitetura e das restrições do jogo alvo.

Para fogo e brasas use `realistic-fire`, para rios e ondas use `realistic-water` e para vegetação use `realistic-vegetation`. Confira a câmera de jogo e o movimento em cada backend exigido.

Para chuva use `realistic-rain` e `water-wet-surfaces`. Verifique oclusão por telhados, impactos e leitura do HUD no jogo.

Para nuvens volumétricas e céus HDR use `cloud-atlas`. Para ciclos de clima e sincronização entre chuva, vento, iluminação, superfícies e trovões use `dynamic-weather`.

Para movimentos de corpos humanos, gestos, locomoção e retargeting use `character-movements`. Confira o esqueleto de destino e valide contatos e transições com `realistic-humans`.

Para vidro, tela rachada e quebra de garrafas em 3D use `glass`. Verifique a posição do impacto, os estilhaços e a leitura do HUD.

Para objetivos, fases, medalhas, dificuldade e progresso salvo use `game-progression`. Para tempo de quadro, celular e níveis gráficos use `performance-mobile`. Opções, controle e acessibilidade ficam na `realistic-hud`.

Para arma, mãos, recuo e recarga em primeira pessoa use `first-person-weapons`. Para madeira, rocha, couro, tecido e metal use `threejs-materials`. Para vidraça, espelho, furo de bala e prateleira de garrafas use `glass`.
