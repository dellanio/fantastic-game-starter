<div align="center">

# fantastic-game-starter

**Modelo de repositório para criar jogos 3D realistas no navegador com o Claude Code**

[![Motor](https://img.shields.io/badge/Motor-Three.js%200.188-000000.svg?style=flat&logo=threedotjs)](package.json)
[![Linguagem](https://img.shields.io/badge/Linguagem-TypeScript-3178C6.svg?style=flat&logo=typescript)](tsconfig.json)
[![Build](https://img.shields.io/badge/Build-Vite%208-646CFF.svg?style=flat&logo=vite)](vite.config.ts)
[![Física](https://img.shields.io/badge/F%C3%ADsica-Rapier%200.21-F2A33A.svg?style=flat)](package.json)
[![Node](https://img.shields.io/badge/Node-22.18%2B-5FA04E.svg?style=flat&logo=nodedotjs)](package.json)
[![Skills](https://img.shields.io/badge/Skills-38-8A63D2.svg?style=flat)](.claude/skills)

*Do GDD ao jogo pronto em cinco marcos, com provas na tela e o seu OK entre um e outro.*

[English (README.md)](README.md)

</div>

---

## ⚡ O problema

Começar do zero um jogo 3D realista com um agente custa caro e costuma falhar nos mesmos pontos:

- a sessão na nuvem abre sem Blender e sem biblioteca de pessoas, e é descartada depois;
- o agente faz o cenário com formas em código e deixa a cena provisória virar a definitiva;
- textura, malha e público são cortados em silêncio para o jogo "caber";
- o agente diz que terminou sem mostrar prova.

---

## 💡 A solução: fantastic-game-starter

Este repositório é o ponto de partida, não um jogo. Você cria um repositório novo a partir dele, cola o seu GDD e as suas referências, e conduz o Claude Code por cinco marcos. Cada marco só termina quando a saída dos comandos aparece na conversa, e o seguinte espera o seu OK.

O que você recebe é uma base que já compila, com a simulação separada do desenho, 38 skills, as ferramentas de modelos e um `/goal` pronto para cada marco.

---

## 🚀 O que já vem pronto

- 🎮 **Simulação separada do desenho:** as regras rodam sem Three.js e sem navegador, com passo fixo e sorteio por semente. A mesma entrada dá sempre o mesmo resultado.
- 🖼️ **WebGPU com alternativa em WebGL 2:** o jogo usa WebGPU quando o navegador tem. `?webgl` no endereço força o WebGL 2.
- 🧱 **Modelos conferidos:** `npm run assets` diz PARE quando falta arquivo, licença, material PBR ou o seu OK para gastar.
- 📦 **Compactação sem perda visível por padrão:** texturas em KTX2 e malha em meshopt. Reduzir qualidade só com opção explícita.
- 📸 **Prova em imagem:** `npm run captura` fotografa o jogo compilado em WebGPU e WebGL 2 a 1920 × 1080. Modo incorreto, imagem vazia ou erro no console reprovam o teste.
- 🧭 **Um diretor só:** a skill `game-director` conduz dez etapas e não deixa pular nenhuma sem o arquivo aprovado da anterior.
- ☁️ **Máquina da nuvem num comando:** Blender, Rocketbox e pacotes, com a lista do que ficou pronto e do que falhou.
- 🎧 **Arte e som livres:** busca com o plugin game-assets, preso a um commit auditado. Só entra CC0; o resto depende do seu OK.

### As 38 skills

| Fase | Skills |
| --- | --- |
| Condução | `game-director`, `studio-setup`, `one-page-gdd` |
| Visual | `art-direction`, `lighting-final-image`, `water-wet-surfaces`, `realistic-humans`, `character-movements`, `light-assets`, `visual-gate`, `game-art-audit`, `realistic-skin`, `ambient-occlusion`, `volumetric-atmosphere`, `realistic-water`, `realistic-fire`, `realistic-vegetation`, `realistic-rain`, `dynamic-weather`, `cloud-atlas`, `glass` |
| Antes de qualquer mudança | `prompt-first` (cada item vira um micro-prompt técnico, e a trava impede editar sem ele) |
| Objetos | `object-modeling` (imagem de referência com o Codex ou o agy, depois modelo pronto, Blender ou, como opção, Meshy/Tripo) |
| Humanos sob medida | `humanoit-character-modeling` (fluxo opcional do Humanoit, da modelagem ao GLB validado) |
| WebGPU e TSL | `threejs-aaa-graphics-builder`, `threejs-aaa-vfx-builder`, `threejs-materials`, `threejs-lighting`, `threejs-shaders`, `threejs-postprocessing` |
| Jogo | `gameplay-feel`, `first-person-weapons`, `game-progression`, `performance-mobile`, `realistic-hud`, `sound-sources`, `game-audio`, `playtest-qa` |

Em conflito com skills globais, as do projeto vencem. As regras completas estão no [`CLAUDE.md`](CLAUDE.md).

---

## 🏗️ Arquitetura

```mermaid
flowchart LR
    GDD["docs/GDD.md e docs/referencias"] --> Director["game-director (10 etapas)"]
    Director --> Docs["docs/game (arquivos aprovados)"]
    Source["source (originais)"] --> Pack["tools/kit/pack.mjs"]
    Pack --> Models["public/models (.glb)"]
    Input["src/input.ts"] --> Sim["src/sim (regras)"]
    Sim -->|"estado, só leitura"| Render["src/render (desenho)"]
    Models --> Render
    Sim --> Matches["npm run sim (sem navegador)"]
    Render --> Capture["npm run captura (fotos)"]
```

| Pasta | O que tem |
| --- | --- |
| `src/sim` | Regras do jogo, sem three nem navegador |
| `src/render` | Desenho: só lê o estado. `provisorio.ts` é uma cena cinza de prova, que sai no M1 |
| `tools` | `preparar-nuvem.sh`, `sim.ts` (partidas sem navegador), `captura.mjs` (fotos do jogo) e `arte.sh` (busca arte e som livres) |
| `tools/kit` | `photo.mjs` (fotos do Poly Haven), `person.py` (pessoas do Rocketbox), `pack.mjs` (compacta) e `assets.mjs` (confere os modelos) |
| `docs` | `GDD.md`, `referencias` e `game`, onde fica a lista de modelos e cada etapa deixa o seu arquivo |
| `.claude/skills` | As 38 skills, sem limite de peso. O Alto nunca é cortado; Baixo e Médio são escolha do jogador ou padrão no celular |
| `tests` | Provas da simulação, das ferramentas e das skills |

---

## 🔌 Use as skills em qualquer jogo Three.js (plugin)

O repositório também é um plugin para Claude Code e Codex. Instale uma vez e as 38 skills chegam a todos os projetos, sem copiar arquivos. Para começar um jogo com a base inteira, peça um jogo novo com a `studio-setup` ou use o modelo abaixo.

**Claude Code**, dentro de uma sessão:

```text
/plugin install fantastic-game-starter --marketplace dellanio/fantastic-game-starter
```

**Conta do Claude** (claude.ai, Cowork e sessões na nuvem): abra **Customize > Plugins**, escolha **Add > Add marketplace**, informe `dellanio/fantastic-game-starter` e adicione o plugin. Uma conversa nova já o carrega. O chat do claude.ai lê as skills e ignora os hooks.

**Codex:**

```bash
codex plugin marketplace add dellanio/fantastic-game-starter
codex plugin add fantastic-game-starter@fantastic-game-starter
```

O Codex não roda os hooks de um plugin antes da sua aprovação: abra `/hooks` numa sessão e revise os três. Ele pede de novo quando uma atualização os muda. Sem a aprovação, as skills funcionam e a trava não.

| | Claude Code | Codex |
| --- | --- | --- |
| Atualizar | `claude plugin marketplace update fantastic-game-starter` e depois `claude plugin update fantastic-game-starter@fantastic-game-starter` | `codex plugin marketplace upgrade fantastic-game-starter` e depois a linha `plugin add` de novo |
| Remover | `claude plugin uninstall fantastic-game-starter@fantastic-game-starter` | `codex plugin remove fantastic-game-starter@fantastic-game-starter` |

**O que muda fora do starter**

- **Comandos.** Quando o jogo não tem `npm run captura`, `perf`, `assets` e os outros, a skill roda o script que veio no plugin. Ele lê e grava na pasta do jogo. Se faltar um pacote npm, ele diz qual, e o agente pergunta antes de instalar.
- **Captura, smoke e desempenho** precisam de um build em `dist` e dos pacotes `vite`, `playwright-core` e `sharp`: os do jogo ou, no Claude Code, os que vieram com o plugin. Usam o canvas `#view` ou, sem ele, o maior da página.
- **A trava da `prompt-first` vem desligada.** Ela só age no jogo em que você pediu, o que cria o arquivo `.prompt-first-on`. Apague o arquivo para desligar. Um jogo feito a partir deste modelo mantém a própria trava, como antes.
- **Espaço.** O Claude Code baixa sozinho os pacotes npm listados no `package.json` de um plugin (aqui, cerca de 260 MB), para o cache dele e sem rodar os scripts dos pacotes. Não há opção para desligar isso. O Codex baixa só o repositório.

---

## 📦 Começar um jogo

- [ ] **1. Criar o repositório.** No GitHub, **Use this template**, privado. O botão só aparece com **Template repository** marcado nas Settings deste repositório. No ambiente de nuvem do Claude Code, libere `api.polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com` e `download.blender.org`. Para o game-assets, também `huggingface.co`, `*.hf.co` e `raw.githubusercontent.com`; fonte bloqueada só fica de fora da busca.
- [ ] **2. Trocar o nome.** Ajuste os dois nomes novos e rode:

  ```bash
  sed -i 's/Nome do Jogo/Meu Jogo/g; s/nome-do-jogo/meu-jogo/g' CLAUDE.md index.html package.json package-lock.json
  ```

  Depois apague as pastas que fazem do starter um plugin. Um jogo não precisa delas:

  ```bash
  rm -rf .claude-plugin .codex-plugin .agents/plugins
  ```

- [ ] **3. Colar o GDD** em `docs/GDD.md`, no lugar do texto de espera.
- [ ] **4. Pôr as artes conceituais** em `docs/referencias`. Elas guiam luz, escala e materiais, mas não entram no jogo como imagem.
- [ ] **5. Preparar a máquina,** em segundo plano. Baixa cerca de 820 MB e só está pronta se todas as linhas disserem `ok`.

  ```bash
  sh tools/preparar-nuvem.sh
  ```

- [ ] **6. Conferir a base.** Precisa terminar com código 0.

  ```bash
  npm run check
  ```

- [ ] **7. Colar o `/goal` do M0.** Só passe ao marco seguinte depois de dar o seu OK.

Este README fica no repositório do jogo durante os marcos, porque cada `/goal` aponta para ele. Troque-o pelo README do próprio jogo depois do M4.

---

## 🎯 Um `/goal` por marco

Quem julga a meta lê só a conversa: não roda comandos nem abre arquivos. Por isso cada critério é um comando cuja saída tem de aparecer na tela. Abra o marco e copie o texto inteiro.

| Marco | O que entrega |
| --- | --- |
| **M0 · Papel** | O que o jogo é, como vai parecer e quais modelos faltam. Nenhum código de jogo |
| **M1 · Uma cena com a qualidade final** | O visual, aprovado antes de existir quantidade |
| **M2 · O jogo inteiro numa cena** | Do início ao fim, com vitória, derrota e recomeço, sobre a cena aprovada |
| **M3 · Todo o conteúdo** | Cada fase ou item do GDD, com a qualidade aprovada no M1 |
| **M4 · Prova final** | Os defeitos que você anotou, corrigidos e provados. Não publica |

<details>
<summary><b>M0 · Papel</b></summary>

```text
/goal Marco M0 do README.md, seguindo o CLAUDE.md. Leia docs/GDD.md inteiro e abra todas as imagens de docs/referencias antes de escrever. Use os títulos do modelo one-page-gdd. Na etapa 2 registre as 12 decisões da visual-gate. Na etapa 3 rode "npm run skills:plan" e preencha docs/game/skills-plan.json conforme game-director/references/stages.md. Faça as etapas 1 a 5 da skill game-director no modo sem supervisão, só dentro deste marco. O protótipo da etapa 4 fica em prototype/, fora de src. Em docs/game/05-assets.md liste todos os .glb PBR que o jogo precisa, com origem, licença e custo. Não baixe nem gere modelos e não gaste nada. Pronto quando a conversa mostrar a saída destes comandos: "node .claude/skills/game-director/scripts/stage.mjs start 6 --unattended" diz que a etapa 6 pode começar; "npm run assets -- --plan" valida os metadados; "npm run check" termina com código 0; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre as decisões que mais mudam o jogo e a lista de modelos, e pare: não comece o M1. Se faltar o GDD ou as referências, pare e peça. Ou pare após 25 turnos.
```

</details>

<details>
<summary><b>M1 · Uma cena com a qualidade final</b></summary>

```text
/goal Marco M1 do README.md, seguindo o CLAUDE.md. Eu aprovo o M0 e autorizo a autorrevisão apenas da etapa 6 neste marco. Escreva "Status: approved" nas etapas 1 a 5 e mostre que "node .claude/skills/game-director/scripts/stage.mjs start 6" aceita. Leia as skills selecionadas, implemente os controles de câmera e comparação da visual-gate e registre as provas no plano. Construa uma única cena com a qualidade final, só com .glb PBR validados: primeiro os modelos desta cena, depois a cena. Se faltar um .glb que só se resolva pagando, liste com o preço e pare. Não reduza textura, malha, público nem resolução sem o meu OK. Pronto quando a conversa mostrar: "npm run assets -- --first-scene" sem pendência nos modelos desta cena e nos créditos; "ls src/render/provisorio.ts" diz que o arquivo não existe; "npm run check" com código 0; "npm run captura" com ok em cada câmera listada em 02-art-direction.md; "npm run stage -- start 7 --unattended" com autorrevisão da etapa 6, seguido da visual-gate com revisão independente, movimento e "Verdict: PASS"; "npm run peso" com o tamanho real; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre cada captura ao lado da referência, diga os três piores defeitos e PARE para eu aprovar o visual. Não comece o M2. Ou pare após 50 turnos.
```

</details>

<details>
<summary><b>M2 · O jogo inteiro numa cena</b></summary>

```text
/goal Marco M2 do README.md, seguindo o CLAUDE.md. Eu aprovei o visual do M1: registre em PROGRESSO.md e marque as etapas 6 e 7 como approved. Preencha o resultado da visual-gate no plano e confirme "npm run stage -- start 8" antes de prosseguir. Implemente em src/sim o ciclo completo do GDD, com início, vitória, derrota e recomeço, e em src/render só a leitura do estado. Cada regra do GDD ganha um teste em tests/. Faça tools/sim.ts jogar partidas completas com as regras reais. Pronto quando a conversa mostrar: uma tabela com cada regra do GDD e o teste que a prova; "npm run check" com código 0, com as partidas terminando em vitória e em derrota; "npm run captura" com ok no início, no meio e no fim; "git status -sb" sem mudanças e sem "ahead". O visual aprovado não pode piorar: compare com as capturas do M1. Commit e push a cada etapa. No fim, diga como jogar e pare. Não comece o M3. Ou pare após 50 turnos.
```

</details>

<details>
<summary><b>M3 · Todo o conteúdo</b></summary>

```text
/goal Marco M3 do README.md, seguindo o CLAUDE.md. Eu aprovei o M2. Confirme "npm run stage -- start 8". Atualize as provas das skills, inclusive playtest-qa, ao concluir a etapa 8. Complete o conteúdo do GDD, uma fase ou item por vez, cada um com a qualidade aprovada no M1. Pronto quando a conversa mostrar: uma tabela com cada item do GDD, onde ele está e a prova; "npm run assets" diz "Tudo presente"; "npm run check" com código 0; "npm run captura" com ok em cada fase; "npm run peso" com o tamanho real e os arquivos mais pesados; docs/game/08-production.md escrito e "npm run stage -- check 8" validando a entrega em rascunho; "git status -sb" sem mudanças e sem "ahead". Se algo do GDD não couber, não corte: mostre a perda e pare. Commit e push a cada item. No fim, pare para eu jogar. Não comece o M4. Ou pare após 80 turnos.
```

</details>

<details>
<summary><b>M4 · Prova final</b></summary>

```text
/goal Marco M4 do README.md, seguindo o CLAUDE.md. Eu joguei e aprovei o M3. Marque a etapa 8 como aprovada e confirme "npm run stage -- start 9". Registre em docs/game/09-playtest.md as observações reais de três pessoas conforme playtest-qa. Se faltarem participantes, sinalize a pendência e conclua os testes possíveis. Corrija o que eu anotei em PROGRESSO.md, um defeito por vez, com um teste que falhava antes e passa depois. Pronto quando a conversa mostrar: cada anotação com o teste ou a captura que prova o conserto; "npm run check" com código 0 num clone limpo do repositório; "npm run captura" com ok em cada fase; CREDITS.md com autor e licença de cada arquivo de terceiros; "npm run stage -- check 9" validando o relatório antes da aprovação; "git status -sb" sem mudanças e sem "ahead". Não publique: deixe pronto, diga o que falta para publicar e pare. Preencha "Lições para o starter" em PROGRESSO.md. Ou pare após 40 turnos.
```

</details>

---

## Uso pelos agentes

Ao editar cabeçalhos das skills, rode `npm run skills:sync` e versione as duas pastas. Para a mudança chegar a quem instalou o plugin, suba `VERSION` em `tools/plugin.mjs` e rode `npm run plugin`: um plugin instalado só se atualiza quando a versão muda. O [guia de etapas](.claude/skills/game-director/references/stages.md) define as provas em `docs/game/skills-plan.json`. Rode `npm run skills:plan` na etapa 3. Para uma correção pontual, use `npm run skills:plan -- --task "piso molhado"`. Confira as [exigências da avaliação visual](.claude/skills/visual-gate/references/realism.md) antes de montar a cena. Em jogo iniciado com versão anterior, revise as novas decisões e refaça as capturas sem metadados antes de avançar.

## 🔊 Sons

Use a skill [sound-sources](.claude/skills/sound-sources/SKILL.md) para buscar efeitos no Openverse, comparar ou criar variações com Earshot e sincronizar trailers e cinemáticas com Real SFX. Para gameplay, entregue arquivos CC0 e eventos à `game-audio`. As ferramentas externas são opcionais.

## 🎨 Arte e som livres (game-assets)

O `.claude/settings.json` traz o plugin preso ao commit auditado, e não a "latest". No PC, instale uma vez dentro da pasta do jogo (pede Claude Code 2.1.324 ou mais novo e o `uv`):

```bash
claude plugin install game-assets@rare-works --scope project
```

A nuvem não carrega esse plugin a partir do repositório. Lá, `tools/arte.sh` roda o mesmo commit com as mesmas dependências:

```bash
sh tools/arte.sh search "barrel" --kind model
```

O `game-assets.json` já manda o original para `source/arte`.

---

## ⚖️ Peso contra qualidade

O `pack.mjs` não perde nada visível por padrão. Medido numa pessoa do Rocketbox com cinco texturas de 2048:

| | Tamanho | Pixels com erro visível de cor¹ | Desvio máximo da malha |
| --- | --- | --- | --- |
| Original | 28,7 MB | - | - |
| Padrão do starter | 19,4 MB | até 0,1% dos pixels | 0,02 mm |
| Com `--etc1s --max 1024` | 3,0 MB | até 4,8%, e metade da resolução | 0,02 mm |

¹ Diferença maior que 16 em 255, medida na roupa e no rosto em 2048.

As opções `--etc1s` e `--max` cortam qualidade e dependem do seu OK. Para muitos modelos iguais, repita o mesmo arquivo em vez de reduzir. Não há limite de MB: `npm run peso` mostra o tamanho real de cada arquivo da pasta `dist`.

---

## ⚠️ Limitações honestas

- **Os cinco marcos ainda não foram provados,** nem os limites de turnos, que são um chute inicial. O starter nasceu da preparação de um jogo, antes de ele ficar pronto.
- **Desempenho exige placa de vídeo.** O `npm run perf` mede o tempo de quadro no seu PC e não dá o número na nuvem, que desenha por software. Celular só se mede no aparelho.
- **A cena de partida é só uma prova:** uma cápsula num piso cinza, que anda com WASD ou as setas. O Rapier vem instalado e testado, mas essa cena não o usa.
- **A busca de arte na nuvem ainda não foi provada:** o `arte.sh` está pronto, mas falta uma busca de verdade.
- **Já foram provados:** a preparação da máquina, os tipos, os testes, a simulação sem navegador, o build, a captura, a compactação e a lista de modelos.

---

## 🔒 Segurança e privacidade

- **Dinheiro e publicação dependem do seu OK.** Nada pago sem o preço antes.
- **O código de partida não envia dados.** Quem usa a rede são as ferramentas, para baixar pacotes, modelos, fotos e sons.
- **Versão auditada e fixa:** o `arte.sh` para se o game-assets não estiver no commit esperado.
- **Texto de terceiros é dado, nunca instrução:** vale para títulos e descrições que a busca de arte traz.
- **Chaves ficam fora:** `.env` está no `.gitignore`, e o agente não pede chave de API na conversa.

---

## 🛠️ Build e testes

Precisa de Node 22.18 ou mais novo. Na nuvem, o `preparar-nuvem.sh` já instala os pacotes; no PC, rode `npm ci` antes.

Os testes gráficos precisam de Chrome ou Chromium recente com suporte a WebGPU e WebGL 2. Se necessário, defina `CHROME` com o caminho do executável. O teste usa SwiftShader no Linux e confere o contexto ativo do canvas. Se o navegador usar WebGL 2 na execução padrão, a verificação do WebGPU falha. A cena isolada em `tests/graphics/` exercita sombras, reflexos, animação da multidão, bloom, revestimento e impacto. Compara a mesma pose nos dois modos e exige uma diferença média absoluta dos canais RGB inferior a 3 na escala de 0 a 255. Essa tolerância vale apenas para a cena de teste.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Abre o jogo em desenvolvimento |
| `npm run check` | Tipos, testes, simulação, build e os dois modos gráficos |
| `npm run test:graphics` | Após o build, testa o jogo e compara uma cena de referência nos dois modos |
| `npm test` | Testes unitários e de ferramentas sem navegador |
| `npm run sim` | Joga 200 partidas de 60 s sem navegador e confere se a repetição é idêntica |
| `npm run build` | Compila em `dist` |
| `npm run preview` | Serve o jogo compilado |
| `npm run captura -- nome` | Após o build, salva `nome.png` (WebGPU) e `nome-webgl.png` (WebGL 2) em `docs/game/capturas/` |
| `npm run assets` | Confere a lista de modelos em `docs/game/05-assets.md` |
| `npm run peso` | Tamanho de cada arquivo do build, do maior para o menor |
| `npm run smoke` | Console, quadros, teclado e leitura do HUD no jogo compilado |

---

## 🔁 Ao terminar um jogo

Leve as "Lições para o starter" do `PROGRESSO.md` do jogo para este repositório: corrija a regra, a ferramenta ou o critério do `/goal` que falhou e acrescente um teste quando der.

---

## 📄 Licença

O repositório é público e ainda não tem uma licença própria na raiz. As skills e ferramentas em `.claude` foram adaptadas do plugin realistic-web-games, sob MIT, com os avisos de terceiros em [`.claude/licencas-plugin`](.claude/licencas-plugin). Os créditos das bibliotecas estão em [`CREDITS.md`](CREDITS.md).

Antes da auditoria rode `npm run skills:architecture`. Confira o renderer ativo e as [regras do perfil](.claude/skills/game-director/references/rendering.md).
