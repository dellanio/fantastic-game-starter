# Nome do Jogo

Ponto de partida para jogos 3D realistas no navegador, feitos com o Claude Code na nuvem: Three.js, TypeScript, Vite e Rapier, com a simulação separada do desenho.

## Checklist de partida

- [ ] **1. Criar o repositório.** No GitHub, **Use this template**, privado. No ambiente de nuvem do Claude Code, libere `api.polyhaven.com`, `dl.polyhaven.org`, `ambientcg.com` e `download.blender.org`. Para o game-assets, também `huggingface.co`, `*.hf.co` e `raw.githubusercontent.com`; fonte bloqueada só fica de fora da busca.
- [ ] **2. Trocar o nome.** Ajuste os dois nomes novos e rode:

  ```bash
  sed -i 's/Nome do Jogo/Meu Jogo/g; s/nome-do-jogo/meu-jogo/g' README.md CLAUDE.md index.html package.json package-lock.json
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

## Um `/goal` por marco

Quem julga a meta lê só a conversa: não roda comandos nem abre arquivos. Por isso cada critério é um comando cuja saída tem de aparecer na tela. Os limites de turnos são um chute inicial: ajuste depois do primeiro jogo.

### M0 · Papel

O que o jogo é, como vai parecer e quais modelos faltam. Nenhum código de jogo.

```text
/goal Marco M0 do README.md, seguindo o CLAUDE.md. Leia docs/GDD.md inteiro e abra todas as imagens de docs/referencias antes de escrever. Faça as etapas 1 a 5 da skill game-director no modo sem supervisão, só dentro deste marco. O protótipo da etapa 4 fica em prototype/, fora de src. Em docs/game/05-assets.md liste todos os .glb PBR que o jogo precisa, com origem, licença e custo. Não baixe nem gere modelos e não gaste nada. Pronto quando a conversa mostrar a saída destes comandos: "node .claude/skills/game-director/scripts/stage.mjs start 6 --unattended" diz que a etapa 6 pode começar; "npm run assets" lista os modelos (faltar arquivo é esperado aqui); "npm run check" termina com código 0; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre as decisões que mais mudam o jogo e a lista de modelos, e pare: não comece o M1. Se faltar o GDD ou as referências, pare e peça. Ou pare após 25 turnos.
```

### M1 · Uma cena com a qualidade final

O visual é aprovado aqui, antes de existir quantidade.

```text
/goal Marco M1 do README.md, seguindo o CLAUDE.md. Eu aprovei o M0: escreva "Status: approved" nas etapas 1 a 5 e mostre que "node .claude/skills/game-director/scripts/stage.mjs start 6" aceita. Construa uma única cena com a qualidade final, só com .glb PBR validados: primeiro os modelos desta cena, depois a cena. Se faltar um .glb que só se resolva pagando, liste com o preço e pare. Não reduza textura, malha, público nem resolução sem o meu OK. Pronto quando a conversa mostrar: "npm run assets" sem pendência nos modelos desta cena; "ls src/render/provisorio.ts" diz que o arquivo não existe; "npm run check" com código 0; "npm run captura" com ok em cada câmera listada em 02-art-direction.md; o visual-gate com "Verdict: PASS"; "npm run peso" com o tamanho real; "git status -sb" sem mudanças e sem "ahead". Commit e push a cada etapa. No fim, mostre cada captura ao lado da referência, diga os três piores defeitos e PARE para eu aprovar o visual. Não comece o M2. Ou pare após 50 turnos.
```

### M2 · O jogo inteiro numa cena

Do início ao fim, com vitória, derrota e recomeço, sobre a cena aprovada.

```text
/goal Marco M2 do README.md, seguindo o CLAUDE.md. Eu aprovei o visual do M1: registre em PROGRESSO.md e marque as etapas 6 e 7 como approved. Implemente em src/sim o ciclo completo do GDD, com início, vitória, derrota e recomeço, e em src/render só a leitura do estado. Cada regra do GDD ganha um teste em tests/. Faça tools/sim.ts jogar partidas completas com as regras reais. Pronto quando a conversa mostrar: uma tabela com cada regra do GDD e o teste que a prova; "npm run check" com código 0, com as partidas terminando em vitória e em derrota; "npm run captura" com ok no início, no meio e no fim; "git status -sb" sem mudanças e sem "ahead". O visual aprovado não pode piorar: compare com as capturas do M1. Commit e push a cada etapa. No fim, diga como jogar e pare. Não comece o M3. Ou pare após 50 turnos.
```

### M3 · Todo o conteúdo

```text
/goal Marco M3 do README.md, seguindo o CLAUDE.md. Eu aprovei o M2. Complete o conteúdo do GDD, uma fase ou item por vez, cada um com a qualidade aprovada no M1. Pronto quando a conversa mostrar: uma tabela com cada item do GDD, onde ele está e a prova; "npm run assets" diz "Tudo presente"; "npm run check" com código 0; "npm run captura" com ok em cada fase; "npm run peso" com o tamanho real e os arquivos mais pesados; docs/game/08-production.md escrito; "git status -sb" sem mudanças e sem "ahead". Se algo do GDD não couber, não corte: mostre a perda e pare. Commit e push a cada item. No fim, pare para eu jogar. Não comece o M4. Ou pare após 80 turnos.
```

### M4 · Prova final

```text
/goal Marco M4 do README.md, seguindo o CLAUDE.md. Eu joguei e aprovei o M3. Corrija o que eu anotei em PROGRESSO.md, um defeito por vez, com um teste que falhava antes e passa depois. Pronto quando a conversa mostrar: cada anotação com o teste ou a captura que prova o conserto; "npm run check" com código 0 num clone limpo do repositório; "npm run captura" com ok em cada fase; CREDITS.md com autor e licença de cada arquivo de terceiros; "git status -sb" sem mudanças e sem "ahead". Não publique: deixe pronto, diga o que falta para publicar e pare. Preencha "Lições para o starter" em PROGRESSO.md. Ou pare após 40 turnos.
```

## O que já vem pronto

| Pasta | O que tem |
| --- | --- |
| `src/sim` | Regras do jogo, sem three nem navegador, com passo fixo e sorteio por semente |
| `src/render` | Desenho: só lê o estado. `provisorio.ts` é uma cena cinza de prova, que sai no M1 |
| `tools/kit` | `photo.mjs` (fotos), `person.py` (pessoas), `pack.mjs` (compacta) e `assets.mjs` (diz PARE quando falta algo) |
| `tools` | `preparar-nuvem.sh`, `sim.ts` (partidas sem navegador), `captura.mjs` (fotos do jogo) e `arte.sh` (busca arte e som livres) |
| `.claude/skills` | Treze skills, sem limite de peso e sem corte automático |

### Arte e som livres (game-assets)

O `.claude/settings.json` traz o plugin preso ao commit auditado, e não a "latest". No PC, instale uma vez dentro da pasta do jogo (pede Claude Code 2.1.324 ou mais novo e o `uv`):

```bash
claude plugin install game-assets@rare-works --scope project
```

A nuvem não carrega esse plugin a partir do repositório. Lá, `sh tools/arte.sh` roda o mesmo commit com as mesmas dependências. O `game-assets.json` já manda o original para `source/arte`.

### Peso contra qualidade

O `pack.mjs` não perde nada visível por padrão. Medido numa pessoa do Rocketbox com cinco texturas de 2048:

| | Tamanho | Pixels com erro visível de cor¹ | Desvio máximo da malha |
| --- | --- | --- | --- |
| Original | 28,7 MB | - | - |
| Padrão do starter | 19,4 MB | até 0,1% dos pixels | 0,02 mm |
| Com `--etc1s --max 1024` | 3,0 MB | até 4,8%, e metade da resolução | 0,02 mm |

¹ Diferença maior que 16 em 255, medida na roupa e no rosto em 2048.

As opções `--etc1s` e `--max` cortam qualidade e dependem do seu OK. Para muitos modelos iguais, repita o mesmo arquivo em vez de reduzir.

### Provado e ainda não provado

- **Provado:** a preparação da máquina, os tipos, os testes, a simulação sem navegador, o build, a captura, a compactação e a lista de modelos.
- **Ainda não:** os cinco marcos e os limites de turnos. O starter nasceu da preparação de um jogo, antes de ele ficar pronto.

## Ao terminar um jogo

Leve as "Lições para o starter" do `PROGRESSO.md` do jogo para este template: corrija a regra, a ferramenta ou o critério do `/goal` que falhou e acrescente um teste quando der.
