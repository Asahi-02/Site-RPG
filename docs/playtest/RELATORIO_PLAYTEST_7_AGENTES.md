# Relatório de Playtest Cego Implacável (7 Agentes) — Crônicas D20

> **Escopo:** Modo somente leitura após conclusão e commit da **Parte 1 (`403ae3f` — 10 skins recortadas do Cofre de Dados)**.
> **Ambiente auditado:** `http://127.0.0.1:4185/` (navegador interno do Antigravity) em **Desktop (`1440×900`)** e **Mobile (`390×844`)**.
> **Telemetria de rede/console:** `0` erros HTTP `>= 400` e `0` erros de console em ambos os viewports — porém **dezenas de bugs silenciosos de estado, regras D&D 5.5e, narrativa, layout e mobile** foram capturados em uso real.
> **Como aprovar:** Marque os checkboxes `[ ]` (ou informe IDs/ondas) antes de autorizar qualquer alteração de código.

---

### 👤 AGENTE 1 — LUCAS (O Iniciante Absoluto — Nunca jogou D&D)
**Resumo da Experiência:** Lucas se perde rapidamente nos termos de D&D 5.5e (`Point Buy`, `Save DES`, `nick`, `sap`, `CD`, `CA`), acha que o botão `✦ [Elfo] Abordagem Exclusiva` vai executar a ação e fica travado vendo o texto apenas preencher a caixa de entrada. No combate, os percentuais de acerto contradizem a rolagem de resistência, as moedas de prata somem do topo e o dado 3D vira um polígono aramado coberto por `BLOQUEADO`, quebrando o encantamento das 10 skins novas.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [LUCAS-01]` **[Severidade: Alto]** — **Chip `✦ [Raça] Abordagem Exclusiva` apenas preenche o input sem agir**
  - **Onde ocorre:** `Exploração → StoryPane` (Desktop e Mobile).
  - **O que está errado:** O iniciante clica no botão brilhante azul esperando disparar uma ação especial da raça, mas nada acontece além de preencher a frase genérica `"Usar minha experiência de Elfo Ladino para resolver a situação"` no campo de texto, obrigando um segundo clique em `Agir`.
  - **Causa raiz no código:** `src/components/StoryPane.tsx:685,700-702` (usa `setActionInput(...)` em vez de feedback claro de "editar" ou opção de envio direto).
  - **Sugestão de correção/melhoria:** Tornar chips de ação claros (`Enviar` direto com clique simples ou ícone de lápis para editar no input) e gerar texto narrativo específico por raça/classe.
- `[x] [LUCAS-02]` **[Severidade: Médio]** — **Submeter ação vazia não dá nenhum feedback ao jogador**
  - **Onde ocorre:** `Exploração → StoryPane` (botão `Agir`).
  - **O que está errado:** Ao clicar em `Agir` com a caixa vazia, nada acontece — sem aviso, tremor ou dica dizendo "Escreva ou escolha uma ação primeiro".
  - **Causa raiz no código:** `src/components/StoryPane.tsx` (submit silencioso sem estado de validação inline).
  - **Sugestão de correção/melhoria:** Exibir dica discreta inline abaixo do campo quando o jogador tenta enviar vazio.
- `[x] [LUCAS-03]` **[Severidade: Alto]** — **Previsão `64% Acerto` contradiz magias de resistência (`Save DES`)**
  - **Onde ocorre:** `Batalha → Arena Tática` ao mirar `Mãos Flamejantes` ou `Chuva de Flechas`.
  - **O que está errado:** O balão exibe `64% Acerto` como se fosse um ataque comum, mas ao lançar aparece `Save DES` e o inimigo sofre metade do dano mesmo "passando" no teste (`14+1 vs CD 13`). Para quem nunca jogou D&D, parece que o jogo errou a conta.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:973-976` (renderiza sempre `${preview.hitChancePct}% Acerto` mesmo quando `activeSkill.isSaveSpell` é verdadeiro).
  - **Sugestão de correção/melhoria:** Para magias de resistência, mostrar `CD 13 DES (½ dano se passar)` em vez de `% Acerto`.
- `[x] [LUCAS-04]` **[Severidade: Médio]** — **Moedas de Prata (`PP`) e Cobre (`PC`) ficam escondidas fora do topo**
  - **Onde ocorre:** `Header` (`211 PO`) vs `Mochila` (`5 PP / 0 PC`).
  - **O que está errado:** O jogador ganha `+5 PP` em testes, mas o saldo principal no cabeçalho nunca muda, gerando a impressão de que a recompensa sumiu.
  - **Causa raiz no código:** `src/components/layout/CompactHeader.tsx` (exibe apenas `gold`, omitindo `silver`/`copper`).
  - **Sugestão de correção/melhoria:** Exibir tooltip no ouro com `PO / PP / PC` e destaque animado quando receber prata ou cobre.
- `[x] [LUCAS-05]` **[Severidade: Médio]** — **`Pechinchar (CAR) -20%` não atualiza preços exibidos nos botões**
  - **Onde ocorre:** `Cidade → Mercado / Alquimista / Templo`.
  - **O que está errado:** O jogador comemora ao tirar `20` em `Pechinchar`, vê `-20%` no topo, mas todos os botões continuam listando `Poção 15 PO`, `Anel 75 PO` e `Curar 15 PO`.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx:147,597` (textos estáticos de preço em vez de mostrar `preçoBase → preçoComDesconto`).
  - **Sugestão de correção/melhoria:** Mostrar preço riscado e valor final com desconto em cada item/serviço quando `discountPct > 0`.
- `[x] [LUCAS-06]` **[Severidade: Alto]** — **Skin equipada em estúdio vira polígono aramado no teste D20**
  - **Onde ocorre:** `Cofre de Dados → Girar em 3D` e modal `Decreto do Mestre (D20)`.
  - **O que está errado:** O iniciante vê 10 dados lindíssimos em arte de estúdio na Home/Cofre, mas ao rolar no jogo (ou ativar `Girar em 3D`) encontra um dado poligonal simples/aramado, parecendo outro jogo.
  - **Causa raiz no código:** `src/components/meta/DiceVaultModal.tsx` e `src/components/D20Canvas.tsx` (malha plana sem textura de superfície compatível com os sprites `.webp`).
  - **Sugestão de correção/melhoria:** Usar a arte `.webp` como textura/emblema de transição ou melhorar sombreamento/brilho metálico e numeral do `D20Canvas` para aproximar da arte de estúdio.
- `[x] [LUCAS-07]` **[Severidade: Médio]** — **Selo `BLOQUEADO` gigante cobre a face do dado em `Girar em 3D`**
  - **Onde ocorre:** `Cofre de Dados` ao selecionar skin trancada e clicar `Girar em 3D`.
  - **O que está errado:** A etiqueta central tampa justamente o número `20` e a textura da prévia 3D.
  - **Causa raiz no código:** `src/components/meta/DiceVaultModal.tsx` (overlay central fixo `bg-black/45` no pedestal).
  - **Sugestão de correção/melhoria:** Mover o selo `BLOQUEADO` para uma badge discreta no canto superior ou na placa inferior, mantendo o dado 100% visível.
- `[x] [LUCAS-08]` **[Severidade: Médio]** — **Card `Abismo do Eclipse` repete `★★★★★+` duas vezes**
  - **Onde ocorre:** `Home → Cenários e Dificuldade`.
  - **O que está errado:** A dificuldade `★★★★★+` aparece no badge do canto direito e logo abaixo no texto, poluindo a leitura e confundindo com o nível recomendado.
  - **Causa raiz no código:** `src/components/HomeView.tsx` e `src/data/scenariosMeta.ts`.
  - **Sugestão de correção/melhoria:** Remover a repetição e usar apenas `★★★★★ (Endgame)` no badge superior.
- `[x] [LUCAS-09]` **[Severidade: Médio]** — **Mistura de inglês e termos técnicos sem glossário na ficha (`nick`, `sap`, `SRD 5.2`)**
  - **Onde ocorre:** `HeroPanel` (`Maestria SRD 5.2: Adaga • nick` / `Espada Longa • sap`).
  - **O que está errado:** Um iniciante não sabe o que significa `nick` ou `sap`, nem o efeito real em combate.
  - **Causa raiz no código:** `src/components/HeroPanel.tsx` (imprime a chave bruta em inglês sem mapa de tradução/tooltip).
  - **Sugestão de correção/melhoria:** Traduzir todas as maestrias para PT-BR (`Cutucar (Nick)`, `Atordoar/Suprimir (Sap)`) com tooltip curto de efeito.
- `[x] [LUCAS-10]` **[Severidade: Alto]** — **Sufixo fixo `o Viajante` e classe no feminino para personagem masculino**
  - **Onde ocorre:** `HeroPanel` (`Sylas Sombrafio o Viajante`) e `Árvore de Classe` (`LADINA`, `ASSASSINA DAS SOMBRAS`).
  - **O que está errado:** Mesmo criando um homem chamado `Sylas`, o jogo força `"o Viajante"` e abre uma árvore feminina, gerando estranheza imediata na identidade do herói.
  - **Causa raiz no código:** `src/data/presets.ts:1326` e `src/data/classTrees.ts:268,401,405`.
  - **Sugestão de correção/melhoria:** Usar rótulos neutros (`Ladino / Ladina`, `Mago Rúnico / Maga Rúnica` ou seletor de pronome/título no Passo 1 do Wizard).
- `[x] [LUCAS-11]` **[Severidade: Médio]** — **Textos crus de Markdown `**Elmo de Ferro Simples**` aparecem na narração**
  - **Onde ocorre:** `Exploração → StoryPane` após vencer um teste do Mestre Local.
  - **O que está errado:** Os asteriscos duplos `**` aparecem literalmente no meio da frase em vez de virarem negrito.
  - **Causa raiz no código:** `src/engine/localDm.ts:80` e renderizador de mensagens do sistema/resultado em `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Passar toda saída do Mestre Local (incluindo resultados de teste e chefes) pelo componente seguro de Markdown já existente.
- `[x] [LUCAS-12]` **[Severidade: Médio]** — **Compêndio SRD 5.2 exibe regras em inglês e mistura metros com pés (`feet`)**
  - **Onde ocorre:** `Compêndio Oficial D&D 5.5 (SRD 5.2)` e toast do botão `Conjurar`.
  - **O que está errado:** O card mostra `27 m`, mas clicar em `Conjurar` dispara toast com `Flecha Ácida · Círculo 2 • Evocation (90 feet)` e o texto completo fica em inglês (`ALTER SELF (Alter Self)` / `Concentration, up to 1 hour`).
  - **Causa raiz no código:** `src/components/srd52/SrdCompendiumModal.tsx` e `src/App.tsx:2187-2192`.
  - **Sugestão de correção/melhoria:** Aplicar `convertImperialToMetric` e tradução de escola/concentração também no toast de `Conjurar` e remover duplicação `EN (EN)` no título.

---

### 👤 AGENTE 2 — MARINA (A Veterana de D&D 5.5 / Otimizadora)
**Resumo da Experiência:** Marina encontra quebras severas de fidelidade ao D&D 5.5e (SRD 5.2): CA divergente entre Criação e jogo, Ladino Nível 1 conjurando `Mãos Flamejantes Nível 3` de graça, `Escudo Arcano` infinito curando dano já tomado, Bárbaro herdando `Foco (Arqueiro)` e `Tiro Preciso`, `XP 220/100` travado no Nível 1 e Árvore de Habilidades desconectada da matemática real da ficha e dos testes.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [MARINA-01]` **[Severidade: Crítico]** — **CA diverge entre o Wizard e o jogo real (`18 → 15` Guerreiro, `13 → 14` Ladino)**
  - **Onde ocorre:** `Wizard Step 4 (Resumo)` vs `HeroPanel` / `Mochila` em jogo.
  - **O que está errado:** Guerreiro com Espada Longa + Escudo mostra `CA 18` na criação e entra no jogo com `CA 15`; Ladino mostra `CA 13` em todos os passos do Wizard e entra com `CA 14`.
  - **Causa raiz no código:** `src/data/dnd55e.ts` (`computeStartingAc55e` no Wizard) vs `src/data/items.ts` (`computeEquipmentTotals` usando bônus fixos `Cota de Malha +3`, `Escudo +1`, `Gibão +2`).
  - **Sugestão de correção/melhoria:** Unificar o cálculo de CA em uma única função SRD 5.2 (`base` da armadura + `DES` limitada por categoria + `+2` escudo).
- `[x] [MARINA-02]` **[Severidade: Crítico]** — **Ladino Nível 1 ganha `Mãos Flamejantes`, `Chuva de Flechas` e `Onda de Choque` com Upcast Nível 3 gratuito**
  - **Onde ocorre:** `Batalha → Arena Tática` (hotbar `1–6` e dropdown de `Nível da magia`).
  - **O que está errado:** Qualquer não-conjurador (incluindo Ladino Nível 1) pode selecionar `Nível 3 (+8)` e causar `19` de dano em área gastando `0` Energia e `0` Spell Slots.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:100-104,1049-1059` (fallback da hotbar entrega magias AoE e seletor de upcast livre sem checar classe ou `spellSlots`).
  - **Sugestão de correção/melhoria:** Criar kit tático próprio para Ladino (`Golpe Furtivo`, `Adaga Arremessada`, `Desengajar`, `Furtividade`, `Empurrar`, `Vigília`) e travar upcast ao nível máximo de slot disponível consumindo o slot.
- `[x] [MARINA-03]` **[Severidade: Crítico]** — **Reação `Escudo Arcano (+5 CA)` infinita, universal e que "cura" hit confirmado**
  - **Onde ocorre:** `Batalha → Arena Tática` quando o jogador sofre dano de inimigo.
  - **O que está errado:** Até um Ladino ou Bárbaro recebe o prompt `"Usar Escudo Arcano (+5 CA)?"`, clica e anula 100% do dano (`4/10 → 10/10`) sem checar se `CA + 5` realmente superou o ataque, sem consumir slot e sem respeitar 1 Reação por rodada.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:1085-1099` (aplica cura total do dano recebido sem validar classe, slot de Nível 1, limite de reação ou comparação `ataque < CA + 5`).
  - **Sugestão de correção/melhoria:** Oferecer `Escudo Arcano` somente a quem possui a magia + slot livre, validando `ataqueTotal < caComEscudo` e consumindo reação + slot.
- `[x] [MARINA-04]` **[Severidade: Crítico]** — **Subida de nível bloqueada mesmo com `XP 220 / 100` (`XP 100%`)**
  - **Onde ocorre:** `HeroPanel` após vencer batalhas táticas (inclusive 2 chefes).
  - **O que está errado:** O herói acumula `220/100 XP` e continua `Nível 1` sem abrir modal de Level Up nem incrementar `pendingLevelUps`.
  - **Causa raiz no código:** `src/App.tsx:813-821` (`handleBattleEnd` soma `xp: prev.hero.xp + xpGain` direto via `mutateCampaign`, **contornando** `applyXpGain()` em `src/hooks/useCampaignReducer.ts:151-163`).
  - **Sugestão de correção/melhoria:** Passar toda concessão de XP de batalha por `applyXpGain()` (ou action `GAIN_XP` no reducer) para disparar `pendingLevelUps` e o modal de Subida de Nível.
- `[x] [MARINA-05]` **[Severidade: Crítico]** — **Bárbaro (`Anão + Bárbaro`) recebe `Foco (Arqueiro)` e `Tiro Preciso` na ficha**
  - **Onde ocorre:** `HeroPanel` ao criar `Anão + Bárbaro + Soldado` no Wizard.
  - **O que está errado:** A ficha exibe `Foco (Arqueiro) 6/6` e `✦ Tiro Preciso (ataque à distância/DES)` em vez de `Fúria (Rage)` e resistência física.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` / `src/data/presets.ts` (o `preset` base `HERO_PRESETS[0]` Kaelen é passado ao `createCampaignState` sem sobrescrever `classAbility` e `classResource` pela classe escolhida).
  - **Sugestão de correção/melhoria:** Mapear `classAbility` e `resourceType` diretamente de `CLASSES_55E` / `CLASS_TREES[cls.treePresetId]`.
- `[x] [MARINA-06]` **[Severidade: Alto]** — **Matemática quebrada no `Golpe Ágil` do Ladino (sem Proficiência, Vantagem ou `1d6` Furtivo)**
  - **Onde ocorre:** `Batalha → Arena Tática` (`1 Golpe`).
  - **O que está errado:** Com `Furtivo (2t)` e `Ataque Furtivo` ativos, o golpe rolou `d20(18)+2=20` causando apenas `3` de dano — ignorando proficiência (`+2`), Vantagem, `+2` prometido, `1d6` Sneak Attack e maestria `nick`, além de não consumir `Furtivo`.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` e `src/engine/tacticalEngine.ts`.
  - **Sugestão de correção/melhoria:** Conectar `computeCombatPreview` e resolução de ataque aos bônus reais da ficha (`prof + mod + maestria + Sneak Attack 1d6`), consumindo condições de 1 uso.
- `[x] [MARINA-07]` **[Severidade: Alto]** — **Habilidade `Ataque Furtivo` tem custo zero e `Furtivo (2t)` vaza fora de combate**
  - **Onde ocorre:** `HeroPanel` durante e após combate.
  - **O que está errado:** Ativar `Ataque Furtivo` não gasta Ação, Ação Bônus nem Energia; ao terminar a batalha, `Furtivo (2t)` fica preso permanentemente na ficha enquanto a carga segue `0/1`.
  - **Causa raiz no código:** `src/hooks/useCampaignReducer.ts` (`USE_CLASS_ABILITY`) e `src/App.tsx:813-821` (`handleBattleEnd` não limpa condições curtas nem recarrega `classAbility.charges`).
  - **Sugestão de correção/melhoria:** Consumir Ação Bônus/Energia em combate e expirar/limpar buffers efêmeros ao finalizar o encontro.
- `[x] [MARINA-08]` **[Severidade: Alto]** — **Economia de Ação trava `Bônus: ✓` sem opções e perde `↶ Mov.`**
  - **Onde ocorre:** `Batalha → Arena Tática` após gastar a Ação principal.
  - **O que está errado:** A barra mostra `Bônus: ✓` disponível, mas nenhum botão da hotbar (`1–6`, nem `Vigília`) pode ser usado como Ação Bônus; `↶ Mov.` some após o ataque.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:78-105` (todos os 6 slots estão hardcoded como `costType: 'action'`).
  - **Sugestão de correção/melhoria:** Incluir ao menos 1–2 ações bônus reais por classe (ex.: `Ação Ardilosa` Ladino, `Fúria` Bárbaro, `Retomar Fôlego` Guerreiro, `Passo Nebuloso` Mago).
- `[x] [MARINA-09]` **[Severidade: Alto]** — **Criação D&D 5.5e incompleta para `Ladino`, `Bárbaro`, `Sábio` e `Soldado`**
  - **Onde ocorre:** `Wizard Steps 2–3`.
  - **O que está errado:** `Ladino` escolhe apenas `3/3` perícias (deveria ser `4` dentre `11`) e não tem `Especialização (Expertise)`; `Bárbaro` não vê `Intimidação`, `Natureza` ou `Lidar com Animais`; `Sábio` promete `2 truques e 1 magia de nível 1` sem seletor; `Soldado` injeta `Percepção` em vez de `Atletismo` + `Intimidação`.
  - **Causa raiz no código:** `src/data/dnd55e.ts` e `src/components/character/Dnd55eCreatorWizard.tsx`.
  - **Sugestão de correção/melhoria:** Alinhar listas/limites de perícias, adicionar seletor de `Expertise` (Ladino) e de `Iniciado em Magia` (Sábio) conforme SRD 5.2.
- `[x] [MARINA-10]` **[Severidade: Médio]** — **Bônus de Antecedente (`Forasteiro / Vigoroso +2 PV`) aplicados antes da escolha no Passo 3**
  - **Onde ocorre:** `Wizard Step 2`.
  - **O que está errado:** O jogador vê `+1/+2` e `+2 PV` sem ter chegado ao Passo 3 (`Origem & Perícias`), além de confusão visual no rótulo `+1 (+2 Bônus) [+2]`.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:228-235,667-669` (inicializa `bgKey = 'forasteiro'` e mostra `totalStats` antes do Passo 3).
  - **Sugestão de correção/melhoria:** Exibir apenas o valor base e modificador no Passo 2, aplicando/exibindo os bônus de Antecedente claramente a partir do Passo 3.
- `[x] [MARINA-11]` **[Severidade: Médio]** — **Árvore de Habilidades é cosmética: `Mãos Leves (+2 Furtividade)` não afeta a ficha nem rolagens**
  - **Onde ocorre:** `Árvore de Classe` vs `HeroPanel` / `Decreto do Mestre`.
  - **O que está errado:** Desbloquear `Mãos Leves (+2 em Furtividade e Arrombamento)` mantém `Furtividade +4` na ficha e `+4` no teste de fuga; além disso, `Cutucar (Nick)` e `Ataque Furtivo` seguem trancados mesmo já estando ativos no herói.
  - **Causa raiz no código:** `src/data/classTrees.ts:411` e `src/App.tsx` (bônus passivos de `talentRanks` não são somados em `computeEquipmentTotals` / rolagem de perícias).
  - **Sugestão de correção/melhoria:** Integrar um agregador `getTalentPassiveBonuses(talentRanks)` ao cálculo de perícias, CA, ataque e crítico.
- `[x] [MARINA-12]` **[Severidade: Médio]** — **Descanso Curto usa `1d6+CON` fixo para Ladino (`d8`) e é anulado por cura automática grátis**
  - **Onde ocorre:** `Acampamento → Fogueira & Descanso` e fim de combate.
  - **O que está errado:** Ladino deveria rolar `1d8+CON` (e Bárbaro `1d12+CON`), não `1d6+CON`; além disso, vencer o combate já curou `5/10 → 10/10` magicamente sem gastar dado de vida.
  - **Causa raiz no código:** `src/components/camp/CampView.tsx:147` e `src/engine/localDm.ts` / `handleBattleEnd`.
  - **Sugestão de correção/melhoria:** Parametrizar o dado de vida por classe (`hitDie`) e remover curas automáticas não justificadas.
- `[x] [MARINA-13]` **[Severidade: Médio]** — **Botão `Conjurar` no Compêndio SRD libera magias Nível 2–9 para Ladino Nível 1**
  - **Onde ocorre:** `Compêndio Oficial D&D 5.5 (SRD 5.2)`.
  - **O que está errado:** Mesmo sem ser conjurador, o jogador vê e clica em `CONJURAR` para `Flecha Ácida` ou `Astral Projection`, disparando apenas um toast falso em inglês.
  - **Causa raiz no código:** `src/components/srd52/SrdCompendiumModal.tsx` e `src/App.tsx:2187-2192`.
  - **Sugestão de correção/melhoria:** Exibir `CONJURAR` apenas para magias aprendidas/compatíveis com a classe e nível, com consumo real de slot.

---

### 👤 AGENTE 3 — RAFAEL (O Jogador Narrativo / Casual)
**Resumo da Experiência:** Rafael começa empolgado com o clima de pergaminho e velas, mas logo quebra a imersão: o Mestre Local repete o mesmo texto palavra por palavra, ignora perguntas, transforma um lobo em bandido cobrando pedágio, vira tempestade→neve→sol sem explicação e o trava em `0/10 PV` sem nenhuma cena dramática de queda ou derrota.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [RAFAEL-01]` **[Severidade: Crítico]** — **Lobo fala diálogo de assaltante de estrada e usa retrato humano barbudo**
  - **Onde ocorre:** Turno 3 em `Estrada Real de Valedor` (Pergaminho + Arena Tática).
  - **O que está errado:** `"Lobo Cinzento Alfa bloqueia a passagem com olhar hostil: 'Dê meia-volta, viajante, ou deixe seu ouro aqui!'"` — quebra total de imersão e riso involuntário.
  - **Causa raiz no código:** `src/engine/localDm.ts:245` (frase de bandido hardcoded para qualquer inimigo fora de `tavern/port/catacombs`) + ausência de `enemy-beast.jpg` em `src/utils/assets.ts`.
  - **Sugestão de correção/melhoria:** Classificar inimigos como `beast` (rosnado/instinto animal), `undead` (silêncio/sussurro sepulcral) ou `humanoid` (provocação coerente).
- `[x] [RAFAEL-02]` **[Severidade: Crítico]** — **Softlock em `0/10 PV` no lugar de cena dramática de Testes de Morte / Queda**
  - **Onde ocorre:** `Exploração → StoryPane` após cair a `0 PV` contra `Capitão Malakor #2`.
  - **O que está errado:** Em vez de entrar em *Morrendo* com 3 Testes de Morte ou sofrer captura/derrota narrativa (*Fail Forward*), o jogo desabilita `Sua ação...`, `Agir`, `Acampar` e `Cidade` e deixa a aba `Batalha` como um quadrado vazio em branco.
  - **Causa raiz no código:** `src/App.tsx:1940` (`heroFallen` não é ativado corretamente ao cair na Arena Tática e `Batalha` não renderiza fallback nem modal de Death Saves).
  - **Sugestão de correção/melhoria:** Ao chegar a `0 PV` na Arena, sincronizar imediatamente `hero.hp = 0`, ativar **Testes de Resistência contra a Morte** e, em 3 falhas, disparar tela dramática de Herói Caído.
- `[x] [RAFAEL-03]` **[Severidade: Alto]** — **Perguntar sobre o elmo ou negociar recebe texto genérico e repete o mesmo `Decreto CD 12`**
  - **Onde ocorre:** `Exploração → StoryPane` (Turnos 1 e 2).
  - **O que está errado:** Digitar uma pergunta específica sobre a história resulta em `"Você avança por Estrada Real de Valedor..."` seguido do exato mesmo desafio `Furtividade & Prontidão CD 12` e do mesmo parágrafo de vitória.
  - **Causa raiz no código:** `src/engine/localDm.ts:80,327-333` (pool de fallback curto e ausência de ramificação para perguntas sobre o cenário/pistas/itens).
  - **Sugestão de correção/melhoria:** Adicionar detectores semânticos (`elmo/torre/rastro/quem/história`) e variar descrições com memória do que o jogador já examinou.
- `[x] [RAFAEL-04]` **[Severidade: Alto]** — **Prosa com alucinação de cenário (`"entre as colunas"` numa estrada de floresta)**
  - **Onde ocorre:** `Exploração → StoryPane` (Turno 1 na `Estrada Real de Valedor`).
  - **O que está errado:** A narração menciona `"colunas"` e `"tábuas rangendo"` ao ar livre numa ponte de pedra/estrada rural.
  - **Causa raiz no código:** `src/engine/localDm.ts:329-330` (textos universais reciclados sem filtro por `scenarioKey`/`biome`).
  - **Sugestão de correção/melhoria:** Criar pools de atmosfera específicos por bioma (`road`, `tavern`, `port`, `citadel`, `catacombs`, `dragon`, `eclipse`).
- `[x] [RAFAEL-05]` **[Severidade: Alto]** — **Chicote climático aleatório (`Ensolarado → Tempestade → Neve → Ensolarado`) em 3 turnos**
  - **Onde ocorre:** `Header` e `StoryPane` durante Turnos 4, 5 e 6.
  - **O que está errado:** Uma nevasca repentina aparece e some instantaneamente no meio do Crepúsculo sem justificativa mágica ou narrativa.
  - **Causa raiz no código:** `src/engine/localDm.ts:198,298` (`weatherChange: WEATHER_OPTIONS[(state.turnCount + 2) % WEATHER_OPTIONS.length]`).
  - **Sugestão de correção/melhoria:** Mudar clima apenas em descansos longos, mudança de região/ato ou eventos dramáticos de história.
- `[x] [RAFAEL-06]` **[Severidade: Alto]** — **Contradição dia/noite na Cidade (`"Mercado Negro aberto durante a noite"` ao `Crepúsculo • Ensolarado`)**
  - **Onde ocorre:** `Cidade → Taverna & Dados`.
  - **O que está errado:** O aviso afirma que é noite e o Mercado Negro abriu enquanto o cabeçalho mostra `Crepúsculo • Ensolarado`.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx:243-245` (`isNight` inclui `'Crepúsculo'` em desacordo com o texto `"durante a noite"`).
  - **Sugestão de correção/melhoria:** Restringir `isNight` a `worldTime === 'Noite'` ou ajustar o texto para `"ao anoitecer"`.
- `[x] [RAFAEL-07]` **[Severidade: Médio]** — **Fugir do combate não muda a cena e te puxa de volta no próximo turno**
  - **Onde ocorre:** `Exploração` após vencer teste de fuga (`DES CD 12`).
  - **O que está errado:** O texto celebra `"Você escapa ileso!"`, mas digitar a próxima ação reabre a mesma luta com o chefe em `21/26 PV`.
  - **Causa raiz no código:** `src/App.tsx:686-689` + `src/hooks/useCampaignReducer.ts` (`FLEE_COMBAT` não limpa `activeTacticalBattle` nem `localStage`).
  - **Sugestão de correção/melhoria:** Limpar `activeTacticalBattle`, `activeEnemy` e avançar `localStage` para cena de fuga/despistamento.
- `[x] [RAFAEL-08]` **[Severidade: Médio]** — **Banners carmesim (`ATO I — ESTRADA REAL DE VALEDOR`) com blur interrompem a leitura**
  - **Onde ocorre:** Transições para Exploração/Acampamento/Cidade.
  - **O que está errado:** Um medalhão gigante embaça toda a tela toda vez que o jogador entra nos modos principais.
  - **Causa raiz no código:** `src/App.tsx` (`chapterBanner` / toast central com backdrop blur).
  - **Sugestão de correção/melhoria:** Mostrar cartão de capítulo apenas uma vez na entrada de um novo Ato/Região e sem bloquear cliques.
- `[x] [RAFAEL-09]` **[Severidade: Médio]** — **Medidores de `Honra / Astúcia / Compaixão / Temor` nunca reagem às escolhas**
  - **Onde ocorre:** Rodapé do `StoryPane` (`Honra 50 • Astúcia 50 • Compaixão 50 • Temor 20`).
  - **O que está errado:** Mesmo após mentir, ameaçar (`Tom: Ameaçador`), negociar ou incinerar inimigos, os quatro valores permanecem congelados.
  - **Causa raiz no código:** `src/engine/localDm.ts` (não emite deltas de reputação) e `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Atualizar os 4 eixos a partir de `selectedTone`, ações resolvidas e decisões de cena, refletindo em reações/preços.
- `[x] [RAFAEL-10]` **[Severidade: Médio]** — **Atmosfera quebrada por chips residuais de combate durante exploração**
  - **Onde ocorre:** `Exploração → StoryPane` após encerrar batalha.
  - **O que está errado:** Os chips `Atacar com minha arma` e `Tentar fugir` continuam visíveis mesmo com a estrada tranquila e vazia.
  - **Causa raiz no código:** `src/App.tsx:813-825` (`handleBattleEnd` não substitui `prev.suggestions` por sugestões de exploração pós-batalha).
  - **Sugestão de correção/melhoria:** Resetar `suggestions` em toda vitória/fuga com opções coerentes de investigação/saque/viagem.
- `[x] [RAFAEL-11]` **[Severidade: Médio]** — **Capitular `A` desloca a primeira linha e card de leitura fica escondido atrás do decreto**
  - **Onde ocorre:** `Exploração → StoryPane` (Desktop `1440×900`).
  - **O que está errado:** O texto `"exige atenção redobrada..."` fica cortado atrás da barra do `Decreto do Mestre D20` e a letra `A` cria um buraco irregular na abertura do parágrafo.
  - **Causa raiz no código:** `src/index.css` (`.dropcap` / `line-height`) e `src/components/StoryPane.tsx` (spacing inferior antes do decreto fixo).
  - **Sugestão de correção/melhoria:** Ajustar `padding-bottom` da área rolável e reduzir/alinhar o `float`/`padding` da capitular.
- `[x] [RAFAEL-12]` **[Severidade: Médio]** — **Ativar `Tom: Ameaçador` não muda nenhuma reação na cena**
  - **Onde ocorre:** `Exploração → NarrativePanelExtras`.
  - **O que está errado:** Mesmo selecionando postura `Ameaçador` antes de gritar para a torre, o Mestre não oferece teste de Intimidação nem altera a resposta.
  - **Causa raiz no código:** `src/engine/localDm.ts` (não consome o tom selecionado na geração local).
  - **Sugestão de correção/melhoria:** Enviar o `selectedTone` para `generateLocalDMResponse` e priorizar testes/respostas sociais coerentes (`Intimidação`, `Persuasão`, `Enganação`).

---

### 👤 AGENTE 4 — CLARA (A Analista de UX, Fluxo & Game Design)
**Resumo da Experiência:** Clara detecta duplicação de controles em 3 zonas simultâneas, o loop principal quebrado por sistemas desconectados (Masmorra, Cidade, Coleta no meio do mercado, Cozinha sem ingredientes), modais que falham em atualizar a HUD ao vivo, mensagens falsas de sucesso no inventário e cliques perdidos na Arena Tática.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [CLARA-01]` **[Severidade: Crítico]** — **Botões `D20`, `Árvore` e `Descanso` duplicados em múltiplos lugares simultâneos**
  - **Onde ocorre:** Tela de jogo Desktop (`1440×900`).
  - **O que está errado:** Há 4 botões diferentes para rolar `D20` (`HeroPanel`, dock inferior, `TacticalArena`, card de Decreto), 2 acessos à `Árvore` (aba direita + botão na dock) e 3 lugares para `Descanso` (chip, `HeroPanel`, modo `Acampar`).
  - **Causa raiz no código:** `src/components/HeroPanel.tsx`, `src/components/layout/ActionDock.tsx`, `src/components/tactical/TacticalArena.tsx` e `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Definir uma fonte única por contexto (ex.: `D20` e `Habilidades` na Action Dock; `Árvore` apenas no menu/aba lateral; `Descanso` concentrado em `Acampar` + botão rápido discreto).
- `[x] [CLARA-02]` **[Severidade: Crítico]** — **Sistemas isolados: `Coletar / Rastrear` funciona dentro da Cidade e `Cozinhar` não exige ingredientes**
  - **Onde ocorre:** `Mapa` lateral (durante `Cidade`) e `Acampamento → Fogueira`.
  - **O que está errado:** O jogador coleta `+2x Óleo Mineral!` dentro da Praça do Mercado e cozinha pratos dando `+2 PV máx` com `0` ingredientes.
  - **Causa raiz no código:** `src/components/exploration/WorldAndDungeonMap.tsx` (não bloqueia em modo `city`) e `src/components/camp/CampView.tsx:203` (não verifica `state.materials`).
  - **Sugestão de correção/melhoria:** Desabilitar coleta urbana/em combate e exigir materiais reais (`Ervas`, `Provisões`, `Carne`) ou ouro nas receitas do Acampamento.
- `[x] [CLARA-03]` **[Severidade: Alto]** — **Mensagens falsas de sucesso no inventário mesmo antes/após cancelar overflow `12/12`**
  - **Onde ocorre:** `Mochila → Modo Mestre (+ Criar)` e `Guardar na Mochila`.
  - **O que está errado:** O painel imprime `"Anel Extra Overflow forjado!"` e `"Item movido para a Mochila."` mesmo quando o modal de `Mochila Cheia (12/12)` bloqueia e o usuário cancela com `ESC`.
  - **Causa raiz no código:** `src/components/InventoryPanel.tsx:115,239` (chama `setHint(...)` de forma otimista antes do reducer confirmar sucesso).
  - **Sugestão de correção/melhoria:** Disparar mensagem de confirmação apenas através da fila de `effects` do reducer após a operação realmente concluir.
- `[x] [CLARA-04]` **[Severidade: Alto]** — **Barra de iniciativa, PV do painel direito e rodapé de alvo dessincronizam ao vivo**
  - **Onde ocorre:** `Batalha → Arena Tática` e `HeroPanel`.
  - **O que está errado:** O indicador `▸` permanece em `Lobo`/`Atirador` no turno do jogador; o PV no `HeroPanel` fica congelado em `10/10` após o herói cair para `4/10` na arena; o rodapé segue travado em `Lobo PV 0/14` morto.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` (não sincroniza `hero.hp` de volta ao `CampaignState` em cada hit inimigo e não limpa `inspectedId` quando o token morre).
  - **Sugestão de correção/melhoria:** Sincronizar `hero.hp` bidirecionalmente a cada atualização de turno e selecionar o próximo inimigo vivo automaticamente.
- `[x] [CLARA-05]` **[Severidade: Alto]** — **Clicar em um inimigo com AoE preparada não lança nem seleciona alvo intuitively**
  - **Onde ocorre:** `Batalha → Arena Tática` ao selecionar `2 Chamas` ou `3 Flechas`.
  - **O que está errado:** Clicar diretamente no token do inimigo apenas reposiciona/inspeciona — o jogador precisa descobrir o botão separado `LANÇAR AGORA`.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:700-718` (`handleCellClick` só entra em `confirming`).
  - **Sugestão de correção/melhoria:** Permitir clique duplo no alvo (ou clique único no botão `LANÇAR AGORA` com pulso dourado) e destacar claramente a dica `"Clique em LANÇAR AGORA ou pressione Enter"`.
- `[x] [CLARA-06]` **[Severidade: Alto]** — **Criar nova aventura sem escolher slot sobrescreve `Slot 1` em silêncio**
  - **Onde ocorre:** `Home → Wizard` (Desktop).
  - **O que está errado:** Mesmo havendo slots livres, o Wizard aponta para `Slot 1` se o jogador não clicar manualmente num slot vazio (e vaza `Tom: Sarcástico` e `Primeiros Passos 4/5` da campanha anterior).
  - **Causa raiz no código:** `src/components/HomeView.tsx` e `src/App.tsx` (reset de estado global incompleto ao iniciar nova campanha).
  - **Sugestão de correção/melhoria:** Selecionar sempre o primeiro slot livre por padrão e resetar `selectedTone` e flags de onboarding por campanha (ou escopo global explícito).
- `[x] [CLARA-07]` **[Severidade: Alto]** — **Contrato `Limpar a Ponte Velha` vira `Entregar` instantaneamente ao aceitar**
  - **Onde ocorre:** `Cidade → Contratos & Facções`.
  - **O que está errado:** O jogador nem precisou sair da cidade — abates anteriores já concluíram retroativamente contratos novos antes de aceitá-los.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx` (compara com `state.enemiesDefeated` total em vez de abates desde o aceite).
  - **Sugestão de correção/melhoria:** Registrar `startCount` de inimigos no momento em que o contrato é aceito.
- `[x] [CLARA-08]` **[Severidade: Alto]** — **No modo `Dividido` em `1440×900`, a dock de combate e a linha 8 do mapa ficam cortadas**
  - **Onde ocorre:** `Batalha → Dividido` e `Mapa` (`1440×900`).
  - **O que está errado:** Em `Dividido`, `Encerrar Turno` é cortado verticalmente e o log abre no topo (mensagem mais antiga); em `Mapa`, a linha 8 (`Atirador Hostil`) desaparece abaixo da borda do canvas.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:837` e `src/App.tsx` (container flex sem altura responsiva `TILE_PX` adaptativo).
  - **Sugestão de correção/melhoria:** Auto-escalar `TILE_PX` para caber 10×9 linhas sem scroll no Desktop e rolar o log automaticamente para o final.
- `[x] [CLARA-09]` **[Severidade: Médio]** — **Wizard não rola para o topo ao clicar `Avançar` e Stepper permite pular Steps 2–3**
  - **Onde ocorre:** `Home → Wizard` (`Step 1 → 4`).
  - **O que está errado:** Após preencher só o Nome no Step 1, clicar direto no Step 4 pula revisão de classe/atributos/perícias; ao clicar `Avançar` do Step 2 ao 3, a página permanece rolada lá embaixo.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` (ausência de `scrollIntoView` no topo do Wizard e checagem de passo sequencial no Stepper).
  - **Sugestão de correção/melhoria:** Forçar scroll suave ao topo do card em cada troca de passo e exigir confirmação/validação sequencial até visitar Steps 2 e 3.
- `[x] [CLARA-10]` **[Severidade: Médio]** — **Toasts empilhados (`Primeiros Passos`, `Crônica Concluída`, `Skin Desbloqueada`) se sobrepõem**
  - **Onde ocorre:** Topo direito durante jogo e vitória de chefe.
  - **O que está errado:** Conquistas tapam as abas `Herói` / `Mochila`, e dois banners de vitória/skin aparecem sobrepostos um ao outro.
  - **Causa raiz no código:** `src/components/ToastContainer.tsx` e modais de celebração em `src/App.tsx`.
  - **Sugestão de correção/melhoria:** Enfileirar celebrações (1 modal de cada vez: primeiro `Crônica Concluída`, depois `Nova Skin`) e limitar toasts a pilha vertical com offset abaixo das abas.
- `[x] [CLARA-11]` **[Severidade: Médio]** — **Controles do `Paper-Doll` sem labels acessíveis**
  - **Onde ocorre:** `Wizard → Rosto / Personalizar` e `Acampamento → Espelho`.
  - **O que está errado:** Swatches e seletores carecem de rótulos claros/tooltip, dificultando uso por teclado e leitura de tela.
  - **Causa raiz no código:** `src/components/character/CharacterAvatarRenderer.tsx` / `Dnd55eCreatorWizard.tsx`.
  - **Sugestão de correção/melhoria:** Adicionar `aria-label` e `title` descritivos em todos os seletores e paletas.
- `[x] [CLARA-12]` **[Severidade: Médio]** — **Aba `Masmorra` e `Gazua` ficam escondidas dentro do `Mapa` sem ligação com a história**
  - **Onde ocorre:** `Painel Lateral → Mapa`.
  - **O que está errado:** Há uma masmorra completa com salas e arrombamento que nenhum evento narrativo anuncia ou sincroniza.
  - **Causa raiz no código:** `src/components/exploration/WorldAndDungeonMap.tsx`.
  - **Sugestão de correção/melhoria:** Vincular o gatilho da masmorra a um arco da missão principal (ex.: entrar na `Torre do Vigia` ou `Catacumbas` abre o mapa de masmorra).
- `[x] [CLARA-13]` **[Severidade: Médio]** — **Módulos redundantes: `Limpar`, `Regenerar` e `Opções` poluem a barra superior de leitura**
  - **Onde ocorre:** `StoryPane` (header) e `Home`.
  - **O que está errado:** Ações destrutivas/raras competem visualmente com o botão de ajuda e com o título do cenário.
  - **Causa raiz no código:** `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Centralizar utilitários raros exclusivamente dentro do dropdown `Opções ▾` e manter apenas `?` e `Opções ▾` visíveis.

---

### 👤 AGENTE 5 — HELENA (A Diretora de Arte & Crítica de Design Visual — Foco Estético Puro)
**Resumo da Experiência:** Os 10 novos dados recortados ficaram nítidos e fiéis, mas os quadrados pretos/bordô opacos contrastam mal contra os cards marrons do Cofre de Dados, o kerning de `CRISTALARCANO` cola palavras, a Home não centraliza em `1440×900`, o Paper-Doll SVG flat agride a pintura a óleo, `Orc + Mago` exibe uma mulher elfa borrada e a Arena mistura rio caminhável com emojis comuns e retratos reciclados.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [HELENA-01]` **[Severidade: Estético/Design — Alto]** — **Home desalinhada à esquerda em `1440×900` (`~187px` de margem vazia à direita)**
  - **Onde ocorre:** `Home` (`1440×900`).
  - **O que está errado:** O container principal (`1236–1269px`) inicia próximo a `x=16.8px` em vez de centralizar no viewport `1440px`, quebrando o equilíbrio de composição.
  - **Causa raiz no código:** `src/components/HomeView.tsx` / `src/index.css` (conflito de `overflow-x-clip`/`max-w-7xl` ou margem no wrapper pai `#root`).
  - **Sugestão de correção/melhoria:** Garantir `mx-auto w-full max-w-7xl` no wrapper raiz centralizado com padding simétrico em `1440×900`.
- `[x] [HELENA-02]` **[Severidade: Estético/Design — Médio]** — **Cofre de Dados: sprites em quadrado escuro opaco, kerning `CRISTALARCANO` e cards desalinhados**
  - **Onde ocorre:** `Cofre de Dados` (Desktop `1440×900`).
  - **O que está errado:** Os 10 recortes `.webp` preservam fundo bordô-escuro retangular visível sobre o card marrom-quente; `CRISTAL ARCANO` sofre perda de espaçamento entre palavras na placa clara; os nomes de 2 linhas nos dados 9 e 10 desnivelam a segunda fileira; o plaque claro de pergaminho destoa do veludo bordô.
  - **Causa raiz no código:** `public/assets/dice/*.webp` (fundo opaco) e `src/components/meta/DiceVaultModal.tsx` (tracking/altura de título e cor do plaque).
  - **Sugestão de correção/melhoria:** Recortar máscara radial/poligonal transparente (RGBA/WebP alpha) para flutuar os 10 D20 diretamente sobre o veludo, igualar `min-h` de todos os cards e adicionar `word-spacing`/tracking limpo na placa escura em latão.
- `[x] [HELENA-03]` **[Severidade: Estético/Design — Crítico]** — **Retratos incorretos/borrados para `Orc + Mago` (elfa loira) e `Orc + Guerreiro` (humano pixelado)**
  - **Onde ocorre:** `Wizard Step 2` e `HeroPanel`.
  - **O que está errado:** Selecionar `Orc` com `Mago` carrega mulher elfa loira borrada; `Orc` com `Guerreiro` exibe humano recortado em baixa resolução de token circular.
  - **Causa raiz no código:** `src/utils/assets.ts:74-81` (regex `/meio-orc|\borc\b/` falha se `raceVisual` for `'meio-orc'` com acento/casing diferente ou sobrescrito por `portraitId`).
  - **Sugestão de correção/melhoria:** Tratar explicitamente `'meio-orc'`/`'orc'` antes de `portraitId` e garantir `hero-orc-barbarian.jpg` (ou nova pintura Orc Mago) em alta resolução.
- `[x] [HELENA-04]` **[Severidade: Estético/Design — Crítico]** — **Choque estético severo: Paper-Doll SVG flat + grandes vazios mortos (`170–240px`)**
  - **Onde ocorre:** `Wizard Steps 1 e 4` e `Acampamento → Espelho`.
  - **O que está errado:** O boneco vetorial liso (`Orc + Mago` ainda segurando espada e com pele humana!) destoa das pinturas a óleo e sobra espaço morto enorme à esquerda/rodapé nos Passos 1 e 4.
  - **Causa raiz no código:** `src/components/character/CharacterAvatarRenderer.tsx` e `src/components/character/Dnd55eCreatorWizard.tsx`.
  - **Sugestão de correção/melhoria:** Tornar a pintura a óleo o visual principal com molduras/acessórios sobrepostos em alta qualidade e equilibrar o preenchimento vertical do fólio nos Passos 1 e 4.
- `[x] [HELENA-05]` **[Severidade: Estético/Design — Alto]** — **Checkboxes nativos brancos no `Oráculo IA` e bloco legal CC-BY-4.0 fora de contexto**
  - **Onde ocorre:** Modal `Oráculo IA` e `Grimório Central (Pausa)`.
  - **O que está errado:** Caixas de seleção brancas padrão quebram o clima sombrio medieval; o texto jurídico longo da licença SRD 5.2 polui o rodapé do menu de Pausa e das Configurações.
  - **Causa raiz no código:** `src/components/SettingsModal.tsx` e `src/components/layout/PauseGrimoireModal.tsx`.
  - **Sugestão de correção/melhoria:** Estilizar checkboxes em couro/latão customizados e mover a atribuição CC-BY-4.0 (exigida pela licença) apenas para o rodapé da Home e a aba `Créditos/Sobre` do Compêndio.
- `[x] [HELENA-06]` **[Severidade: Estético/Design — Alto]** — **Borda azul neon na `Mochila` e slot de Adaga rotulado como `ESPADA`**
  - **Onde ocorre:** `Painel Lateral → Mochila`.
  - **O que está errado:** O slot equipado de arma brilha com azul neon elétrico que briga com toda a paleta ouro/couro/âmbar; `Adaga de Guarda` exibe rótulo `ESPADA`.
  - **Causa raiz no código:** `src/components/inventory/EquipmentGrid.tsx` (`ring-sky/blue` e label estático do slot `melee`).
  - **Sugestão de correção/melhoria:** Trocar a borda ativa para ouro antigo/latão quente e nomear o slot como `ARMA PRINCIPAL` (em vez de `ESPADA`).
- `[x] [HELENA-07]` **[Severidade: Estético/Design — Alto]** — **Rio visual caminhável no grid tático e retratos inimigos reciclados (`Lobo = bandido`)**
  - **Onde ocorre:** `Batalha → Arena Tática` (mapa `A Ponte Velha de Valedor`).
  - **O que está errado:** Casas sobre o rio abaixo da ponte estão marcadas como `floor` caminhável; `Atirador`, `Batedor da Estrada` e `Lobo Cinzento Alfa` usam retratos humanos semelhantes/repetidos.
  - **Causa raiz no código:** `src/engine/tacticalEngine.ts` (geração do grid `road` não casa com o rio da imagem `map-road.jpg`) e `src/utils/assets.ts` (cota anterior deixou sem `enemy-beast.jpg` e `enemy-cultist.jpg`).
  - **Sugestão de correção/melhoria:** Alinhar coordenadas `water`/`wall` com a ponte pintada de `map-road.jpg` e gerar arte de fera (`enemy-beast.jpg`) e cultista (`enemy-cultist.jpg`) após reset da cota.
- `[x] [HELENA-08]` **[Severidade: Estético/Design — Médio]** — **Vazamento de emojis coloridos do SO em banners, botões e skills (`💡`, `🔥`, `⚡`, `💨`)**
  - **Onde ocorre:** `Batalha`, banners `Acampamento` / `Cidade & Economia`, `StoryPane` e `Home`.
  - **O que está errado:** Emojis flat do Windows contrastam mal com os emblemas vetoriais dourados/metálicos do resto da UI (violando a skill `rpg-art-director`).
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:80-104`, `src/components/camp/CampView.tsx`, `src/components/city/CityHubView.tsx` e `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Substituir 100% dos emojis de UI por `UiEmblems` / ícones SVG monocromáticos em latão antigo.
- `[x] [HELENA-09]` **[Severidade: Estético/Design — Alto]** — **`Árvore de Habilidades`: coluna `ULTIMATE • NV.10` vazia (`30%`), ícones repetidos e colisão no mobile**
  - **Onde ocorre:** `Modal Árvore de Habilidades` (Desktop e Mobile `390×844`).
  - **O que está errado:** A coluna direita `ULTIMATE • NV.10` é um vazio fantasma; 5 nós diferentes (incluindo `Muralha de Escudo`) repetem o ícone de espadas cruzadas; no Mobile, `← ARRASTE PARA EXPLORAR →` sobrepõe o header do Tier 1 e nós do Tier 3 cortam na borda.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (`TIER_LABELS` e mapeamento de glifos `NodeGlyph`).
  - **Sugestão de correção/melhoria:** Posicionar os Ultimates na coluna correta ou ocultar coluna sem nós, criar ícones distintos para escudo/arco/sombra/runa e dar `padding-top` à faixa do canvas no mobile.
- `[x] [HELENA-10]` **[Severidade: Estético/Design — Médio]** — **`Mapa-Múndi` simplório demais (4 círculos num retângulo preto)**
  - **Onde ocorre:** `Painel Lateral → Mapa → Mapa-Múndi`.
  - **O que está errado:** Após ver mapas pintados belíssimos na Home e na Arena, o Mapa-Múndi parece um diagrama de fluxograma preto sem textura cartográfica.
  - **Causa raiz no código:** `src/components/exploration/WorldAndDungeonMap.tsx`.
  - **Sugestão de correção/melhoria:** Usar fundo de pergaminho cartográfico (`parchment-aged.jpg`), rosa dos ventos, relevo estilizado e pinos em selo de cera.
- `[x] [HELENA-11]` **[Severidade: Estético/Design — Médio]** — **`Cidade` quebra `Templo & Banco` para 2ª linha no Desktop e empilha 3 linhas no Mobile**
  - **Onde ocorre:** `Cidade` (`1440×900` e `390×844`) e `Taverna & Dados` (vazio inferior).
  - **O que está errado:** Um único botão órfão cai para a 2ª linha no Desktop; no Mobile, header + `Pechinchar` + `Voltar` + 6 sub-abas tomam toda a primeira dobra.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx`.
  - **Sugestão de correção/melhoria:** Usar grade compacta `grid-cols-6` no Desktop (ou rótulos curtos: `Taverna`, `Ferreiro`, `Alquimia`, `Mercado`, `Contratos`, `Templo`) e carrossel horizontal limpo no Mobile.
- `[x] [HELENA-12]` **[Severidade: Estético/Design — Médio]** — **Card 1 e Card 8 reciclam exatamente a mesma recompensa (`Aço Forjado`) e artes escuras**
  - **Onde ocorre:** `Home → Cenários` (`Cards 1, 4, 5 e 8`).
  - **O que está errado:** `Cidadela Sem Estrelas` e `Catacumbas` parecem quase pretos na miniatura; `Card 1` e `Card 8` (Reino Autoral) exibem o mesmo prêmio `Aço Forjado`, e no load inicial Cards 1–2 piscam escuros.
  - **Causa raiz no código:** `src/data/scenariosMeta.ts` e `src/components/HomeView.tsx`.
  - **Sugestão de correção/melhoria:** Dar recompensa única ao Reino Autoral (ex.: moldura/skin exclusiva ou `"Escolha livre"`), adicionar `loading="eager"` aos primeiros cards e clarear gradiente sobre `Cidadela`/`Catacumbas`.
- `[x] [HELENA-13]` **[Severidade: Estético/Design — Médio]** — **`Modo Foco` na Batalha mantém header e sidebar inteiros e `COMBATE INICIADO` cobre `RECOLHER PAINEL`**
  - **Onde ocorre:** `Batalha → Foco` (`1440×900`).
  - **O que está errado:** Em vez de expandir a arena, o modo Foco apenas oculta as barras internas e deixa vazios enormes; o banner de início de combate tampa o botão de recolher painel lateral.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` (`photoMode`) e posicionamento `fixed top-[76px]` do banner.
  - **Sugestão de correção/melhoria:** Fazer `Foco` expandir o mapa ocupando a altura/largura da tela e deslocar o banner de início para o centro-superior do próprio grid.

---

### 👤 AGENTE 6 — DIEGO (O Caçador de Bugs & QA Implacável)
**Resumo da Experiência:** Zero erros de console/HTTP, mas Diego expõe bugs críticos de estado e responsividade: `F5` trocou de herói no 1º reload e congelou textos flutuantes `-3`/`-6` no 2º, dropdowns `+2/+1` ficam pretos ilegíveis no Step 3, `Fugir` não libera modos nem limpa a arena, e no Mobile `390×844` há **32 células vazando (`maxRight=616.4px`)**, **Árvore cortando 2 nós (`461.5px`)** e **52–67 alvos de toque `< 44px`** em praticamente todas as telas.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [DIEGO-01]` **[Severidade: Crítico]** — **Mobile `390×844` `Batalha`: 32 células vazam horizontalmente (`maxRight = 616.4px`) e dock inferior é cortada**
  - **Onde ocorre:** `Batalha → Arena Tática` (`390×844`).
  - **O que está errado:** `Casa 7,1` até `Casa 10,8` vazam até `x=616.4px` gerando barras X/Y pesadas; a dock (`D20`, `Bônus: ✓`, `Encerrar Turno`) é cortada ao meio pela barra `Navegação mobile`, que ainda destaca `TEXTO` em amarelo durante `Batalha`.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` (`TILE_PX = 58` fixo no mobile + ausência de `pb-14` / ocultar `Navegação mobile` em `Batalha`).
  - **Sugestão de correção/melhoria:** Reduzir `TILE_PX` no mobile (`38–42px`) com container de scroll limpo, dar espaço inferior acima da tab bar e refletir o modo ativo na tab bar.
- `[x] [DIEGO-02]` **[Severidade: Crítico]** — **Mobile `390×844` `Árvore`: modal abre vazando `461.5px` e corta 2 nós inteiros**
  - **Onde ocorre:** `Mobile → Árvore` (`390×844`).
  - **O que está errado:** `Chuva de Flechas 0/1` e `Companheiro Falcão 0/1` ficam cortados em `x=424..462px`, além de `36/42` alvos abaixo de `44px`.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (`canvasW` e `zoom = 0.62` ainda maiores que `390px`).
  - **Sugestão de correção/melhoria:** Reduzir zoom inicial mobile para `0.48` (ou `fitToWidth()` via `ResizeObserver`) e garantir `overflow-x: auto` interno sem vazar o dialog.
- `[x] [DIEGO-03]` **[Severidade: Crítico]** — **`F5` em batalha carregou save antigo no 1º reload e congelou danos flutuantes `-3`/`-6`**
  - **Onde ocorre:** `Batalha → F5` (`1440×900`).
  - **O que está errado:** No 1º `F5` com *Kaelen*, o jogo abriu *Sylas* (T2); no 2º `F5`, posições e HP persistiram, mas textos flutuantes (`-3`, `-6`, `Esquiva!`) ficaram congelados sobre o mapa e o banner do StoryPane exibiu `Lobo 14/14` desatualizado (`8/14` na arena).
  - **Causa raiz no código:** `src/App.tsx` (corrida entre `activeSlot`, `saveCampaignToSlot` em efeito assíncrono vs `reload`) e `src/components/tactical/TacticalArena.tsx` (`floatingTexts` persistidos dentro de `activeTacticalBattle` sem limpeza ao carregar/fim de turno).
  - **Sugestão de correção/melhoria:** Gravar `activeSlotIndex` e `saveCampaignToSlot` de forma síncrona ao iniciar aventura/trocar slot e limpar `floatingTexts` ao encerrar turno e ao hidratar do `localStorage`.
- `[x] [DIEGO-04]` **[Severidade: Crítico]** — **Textos flutuantes (`-3`, `-16`, `CRIT -4!`) nunca expiram entre turnos**
  - **Onde ocorre:** `Batalha → Arena Tática`.
  - **O que está errado:** Os números de dano antigos se acumulam permanentemente por cima dos tokens ao longo dos turnos.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:1020` (renderiza `battle.floatingTexts` sem timeout de remoção no estado).
  - **Sugestão de correção/melhoria:** Mover `floatingTexts` para estado efêmero local com `setTimeout` de `1200ms` para fade-out e remoção.
- `[x] [DIEGO-05]` **[Severidade: Alto]** — **Wizard Step 3: dropdowns `+2:` / `+1:` renderizam texto preto sobre fundo escuro (ilegíveis)**
  - **Onde ocorre:** `Wizard Step 3 → Origem & Perícias` (`1440×900` e `390×844`).
  - **O que está errado:** As caixas `<select>` de escolha do bônus `+2/+1` ficam visualmente pretas sobre pergaminho, escondendo os atributos selecionados.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:768-785` e `src/index.css:161` (regra global de `select`/`option` conflita com cores herdadas no pergaminho claro).
  - **Sugestão de correção/melhoria:** Definir explicitamente `bg-[#1c120a] text-[#f4e8ce] border-[#8e6d36]` nos `<select>` e `option` do Wizard (ou tema claro consistente).
- `[x] [DIEGO-06]` **[Severidade: Alto]** — **Wizard Step 1→3 perde modo `Paper-Doll` após `F5`**
  - **Onde ocorre:** `Home → Wizard`.
  - **O que está errado:** Selecionar `Paper-Doll`, avançar ao Step 3 e dar `F5` preserva nome/espécie/classe/perícias/Point Buy, mas reseta silenciosamente o retrato de volta para `Retrato Pintado`.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` (`portraitMode` não incluído no rascunho de `sessionStorage`).
  - **Sugestão de correção/melhoria:** Salvar e restaurar `portraitMode` dentro de `cronicas_d20_wizard_draft_v1`.
- `[x] [DIEGO-07]` **[Severidade: Alto]** — **Frame fantasma ao abrir `Cofre de Dados` (11 imagens `boundingBox: null` no 1º tick)**
  - **Onde ocorre:** `Home → Cofre de Dados (1/10)`.
  - **O que está errado:** No primeiro instante após o clique, `[role="dialog"]` já bloqueia a tela enquanto seu conteúdo/imagens ainda estão sem layout/visibilidade.
  - **Causa raiz no código:** `src/components/meta/DiceVaultModal.tsx` / `src/components/ui/Modal.tsx` (transição ou atraso de renderização/decode dos 10 `.webp`).
  - **Sugestão de correção/melhoria:** Pré-carregar (`new Image()` / `<link rel="preload">`) ou garantir render imediato sem frame vazio na abertura do modal.
- `[x] [DIEGO-08]` **[Severidade: Alto]** — **Mobile `390×844` tem `52–67` alvos de toque `< 44px` em TODAS as telas**
  - **Onde ocorre:** Home (`52/62`), Wizard 1 (`52/62`), Wizard 2 (`67/97`), Wizard 3 (`63/80`), Wizard 4 (`51/60`), Árvore (`36/42`), Códice (`22/28`), Mapa (`22/28`), Acampar (`24/32`), Cidade (`25/31`), Cofre (`Girar em 3D` `19.1px`, fechar `28×24px`).
  - **O que está errado:** Quase todos os botões, pills e seletores móveis ficam entre `19px` e `38px`, causando toques errados frequentes.
  - **Causa raiz no código:** Classes compactas (`py-0.5`, `py-1`, `text-[9px]`) em `HomeView.tsx`, `Dnd55eCreatorWizard.tsx`, `DiceVaultModal.tsx`, `ClassTreePanel.tsx`, `CampView.tsx`, `CityHubView.tsx` e `Modal.tsx`.
  - **Sugestão de correção/melhoria:** Aplicar baseline global `min-h-[44px] md:min-h-0` (e botão fechar `40–44px`) nos elementos interativos móveis.
- `[x] [DIEGO-09]` **[Severidade: Alto]** — **Wizard Step 2 Mobile (`390×844`): badges de bônus do Point Buy cortados na borda direita**
  - **Onde ocorre:** `Wizard Step 2` (`390×844`).
  - **O que está errado:** `+1 (+1...)` e `+2 (+2...)` transbordam a borda direita interna do card de pergaminho mesmo sem overflow global do `body`.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:666` (`min-w-[125px]` rígido na coluna de modificador).
  - **Sugestão de correção/melhoria:** Trocar para `flex-wrap` e `min-w-0 text-xs sm:min-w-[125px]` no mobile.
- `[x] [DIEGO-10]` **[Severidade: Médio]** — **Reset responsivo transitório ao trocar `Batalha → Exploração` em `390×844`**
  - **Onde ocorre:** `Mobile 390×844` ao voltar de `Batalha` para `Exploração`.
  - **O que está errado:** A tela pisca temporariamente o layout Desktop de 2 colunas dentro do viewport de `390px`.
  - **Causa raiz no código:** `src/App.tsx` (troca de classes grid condicionada ao modo de jogo).
  - **Sugestão de correção/melhoria:** Unificar o breakpoint responsivo (`lg:grid-cols-[...]`) independente de `gameMode`.
- `[x] [DIEGO-11]` **[Severidade: Médio]** — **Clique na aba `Códice` mobile falha por `ELEMENT_OCCLUDED`**
  - **Onde ocorre:** `Mobile 390×844 → Exploração` logo após alternar abas.
  - **O que está errado:** Um container `div.surface-leather.flex` (banner/overlay transitório) intercepta o clique na aba `Códice`.
  - **Causa raiz no código:** `src/App.tsx` (toasts/banners com `z-index` alto e sem `pointer-events-none` nos overlays não interativos).
  - **Sugestão de correção/melhoria:** Aplicar `pointer-events-none` nos banners decorativos e manter `z-40` na barra inferior mobile.
- `[x] [DIEGO-12]` **[Severidade: Médio]** — **Trunca nomes longos no cabeçalho e no Step 4 mobile (`THORIN MARTELO-DE-PED...`)**
  - **Onde ocorre:** `HeroPanel` (Desktop) e `Wizard Step 4` (`390×844`).
  - **O que está errado:** `THORIN MARTELO-DE-PED...`, `AELAR VALENOR O VI...`, `ELFO • PATRULHEIRO (ARQU...` ficam decepados sem tooltip nem quebra de linha.
  - **Causa raiz no código:** `src/components/HeroPanel.tsx` e `src/components/character/Dnd55eCreatorWizard.tsx` (`truncate` em títulos únicos sem `title` nem `line-clamp-2`).
  - **Sugestão de correção/melhoria:** Permitir quebra natural de 2 linhas em nomes de herói/classe e adicionar `title` completo.

---

### 👤 AGENTE 7 — ARTHUR (O Diretor Narrativo & Designer de Campanha — Padrão *Baldur's Gate 3*)
**Resumo da Experiência:** Comparado ao padrão *Baldur's Gate 3*, a história hoje **é apenas um esqueleto de contador de turnos**: `Elfo Ladino Sábio` e `Anão Bárbaro Soldado` têm a abertura **100% idêntica palavra por palavra**, o Mestre Local ignora diálogo/furtividade/intimidação/magia, a campanha termina no Turno 4 e **ressuscita o chefe Malakor infinitamente** nos Turnos 5 e 6, companheiros no Acampamento são botões mudos sem aprovação nem cutscenes, e o Códice é estático e contraditório.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [ARTHUR-01]` **[Severidade: Narrativo/BG3 — Crítico]** — **Zero reatividade de Espécie, Classe e Antecedente na abertura**
  - **Onde ocorre:** Turno 0 de `Estrada Real de Valedor` (`Elfo Ladino Sábio` vs `Anão Bárbaro Soldado`).
  - **O que está errado:** Ambos recebem exatamente o mesmo parágrafo inicial e as mesmas 3 escolhas; em *Baldur's Gate 3*, um Ladino repara em bolsos/rotas de fuga, um Sábio reconhece runas no marco antigo e um Bárbaro sente o cheiro de sangue/aço fresco. Aqui, até a 4ª opção é um placeholder preguiçoso (`"Usar minha experiência de <Raça> <Classe> para resolver a situação"`).
  - **Causa raiz no código:** `src/data/presets.ts` (texto `opening` único por cenário) e `src/components/StoryPane.tsx:700-702`.
  - **Sugestão de correção/melhoria:** Escrever um bloco de `reactiveHooks` por cenário (ganchos reais de `Espécie`, `Classe` e `Antecedente` com texto autoral e bônus mecânico/narrativo próprio).
- `[x] [ARTHUR-02]` **[Severidade: Narrativo/BG3 — Crítico]** — **Campanha acaba no Turno 4 e entra em loop infinito de chefe (`Malakor #1, #2, #3`)**
  - **Onde ocorre:** `Estrada Real de Valedor` (Turnos 4, 5 e 6).
  - **O que está errado:** Matar `Capitão Malakor da Torre` exibe `Crônica Concluída — Vitória Lendária`, mas digitar a próxima ação ressuscita Malakor **com o exato mesmo texto** e re-premia a skin `Aço Forjado` de novo e de novo!
  - **Causa raiz no código:** `src/engine/localDm.ts:48-50,191-203` (`getNextStage` mantém `stage: 'boss'` para sempre e nunca verifica `state.bossesDefeatedCount > 0`).
  - **Sugestão de correção/melhoria:** Adicionar estágio `epilogue` pós-chefe (com gancho para viajar ao próximo cenário) e arco mínimo de 3 atos/cenas antes do clímax (`Prólogo → Investigação → Encontro → Clímax → Epílogo`).
- `[x] [ARTHUR-03]` **[Severidade: Narrativo/BG3 — Crítico]** — **Mestre Local ignora a intenção livre do jogador e força sempre o mesmo trilho linear**
  - **Onde ocorre:** Turnos 1–5 (`StoryPane`).
  - **O que está errado:** Perguntar quem deixou o elmo, tentar arrombar/esgueirar por baixo da ponte, intimidar ou conjurar `Detectar Magia` foram todos atropelados por templates sequenciais (`Furtividade CD 12 → Furtividade CD 12 → Emboscada → Malakor`).
  - **Causa raiz no código:** `src/engine/localDm.ts:190-333` (ordem rígida de `if` baseada em `localStage` antes de analisar o verbo/abordagem do jogador).
  - **Sugestão de correção/melhoria:** Implementar um **Roteador de Intenções & Encontros** (Diplomacia, Furtividade, Intimidação, Investigação/Magia, Enganação e Combate), permitindo resolver cada cena sem luta quando apropriado.
- `[x] [ARTHUR-04]` **[Severidade: Narrativo/BG3 — Crítico]** — **Ausência total de *"Fail Forward"* (falha interessante em vez de bloqueio ou repetição)**
  - **Onde ocorre:** Testes D20 no `StoryPane` e queda a `0 PV` no combate.
  - **O que está errado:** Em *Baldur's Gate 3*, falhar num teste cria histórias melhores (você derruba uma lanterna e alerta o vigia, perde uma pista mas encontra um prisioneiro, ou acorda capturado nas celas ao cair a `0 PV`). Aqui, falhar apenas tira HP ou trava o herói em `0/10 PV` com input desativado.
  - **Causa raiz no código:** `src/engine/localDm.ts:80-120` e `src/App.tsx:1940`.
  - **Sugestão de correção/melhoria:** Para cada cena-chave, definir 3 desfechos reais: `Sucesso` (atalho/recompensa), `Falha com Custo` (avança a trama com complicação/emboscada/perda de item) e `Derrota Narrativa` (acordar capturado ou resgatado no acampamento com dívida/cicatriz).
- `[x] [ARTHUR-05]` **[Severidade: Narrativo/BG3 — Crítico]** — **Acampamento sem vida: companheiros são apenas botões de toggle sem diálogo, aprovação ou eventos**
  - **Onde ocorre:** `Acampamento → Grupo, Pets & Montaria` e `Fogueira`.
  - **O que está errado:** Recrutar `Lira Voz-de-Prata` apenas muda o rótulo para `✓ No Grupo (Dispensar)` — zero fala de boas-vindas, zero reação à sua raça/classe, zero sistema de Aprovação e zero eventos noturnos interativos como em BG3. `Visitante Aleatório` solta 1 frase sem escolhas.
  - **Causa raiz no código:** `src/components/camp/CampView.tsx:250-290` e `src/data/worldContent.ts`.
  - **Sugestão de correção/melhoria:** Criar diálogos ramificados de acampamento por companheiro (com medidor de `Aprovação`, história pessoal, reações ao último chefe/decisão) e eventos de Descanso Longo com 2–3 escolhas reais.
- `[x] [ARTHUR-06]` **[Severidade: Narrativo/BG3 — Alto]** — **NPCs da Cidade sem rosto, voz, memória nem personalidade**
  - **Onde ocorre:** `Cidade` (`Taverna`, `Ferreiro`, `Alquimista`, `Mercado`, `Templo`).
  - **O que está errado:** Não há nenhum diálogo de ferreiro anão ranzinza, taverneira desconfiada ou sacerdote corrupto; `Ouvir Rumor do Bardo` apenas repete os 3 rumores estáticos já impressos na tela.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx:241`.
  - **Sugestão de correção/melhoria:** Dar nome, retrato e 2–3 falas reativas a cada comerciante (que lembram sua `Honra`/`Temor`, seu último chefe morto e descontam/recusam negócio conforme reputação).
- `[x] [ARTHUR-07]` **[Severidade: Narrativo/BG3 — Alto]** — **Códice desconectado da campanha: `Bram` pré-conhecido, quest eterna `Ativa` e `Bestiário` com `Vitórias: 0`**
  - **Onde ocorre:** `Códice` (`NPCs`, `Missões`, `Lore`, `Bestiário`).
  - **O que está errado:** `Bram, o Mercador` já aparece como `aliado` antes de você vê-lo; `Segredos da Torre do Vigia` nunca conclui mesmo após matar Malakor; `Lore` duplica `"Marco Conquistado"` duas vezes; e o `Bestiário` mostra `Vitórias: 0` após abater Lobo e Malakor repetidamente (além de omitir `Atirador Hostil`).
  - **Causa raiz no código:** `src/data/presets.ts:277` (pré-seed de NPC), `src/components/CodexPanel.tsx:364` e `src/App.tsx:813-825` (`handleBattleEnd` não atualiza `bestiary` nem `quests`).
  - **Sugestão de correção/melhoria:** Iniciar `NPCs` apenas com quem o jogador de fato encontrou, atualizar `bestiary.victories` e concluir/ramificar `quests` automaticamente no fim da batalha e nos marcos narrativos.
- `[x] [ARTHUR-08]` **[Severidade: Narrativo/BG3 — Alto]** — **Falta um gancho central com urgência dramática logo na primeira cena**
  - **Onde ocorre:** Abertura de `Estrada Real de Valedor`.
  - **O que está errado:** A abertura descreve `"brisa da tarde... um elmo abandonado... rastros"` — não há perigo iminente, voz chamando por socorro, dilema moral ou mistério que puxe o jogador para o próximo turno (como o parasita/náutiloide em BG3).
  - **Causa raiz no código:** `src/data/presets.ts` (texto `opening` de `general`).
  - **Sugestão de correção/melhoria:** Reescrever aberturas com **gancho ativo + dilema imediato** (ex.: um mensageiro ferido pede que você destrua ou entregue o selo ensanguentado antes que os cavaleiros cheguem à ponte).
- `[x] [ARTHUR-09]` **[Severidade: Narrativo/BG3 — Alto]** — **Zero múltiplas soluções em encontros hostis (não dá para intimidar, blefar ou subornar)**
  - **Onde ocorre:** Encontro do Turno 3 (`Lobo` / emboscada) e Turno 4 (`Malakor`).
  - **O que está errado:** Assim que o inimigo aparece, não existe diálogo de pré-combate oferecendo `Persuasão`, `Intimidação`, `Enganação`, `Lidar com Animais` ou `Suborno` para evitar/enfraquecer a luta.
  - **Causa raiz no código:** `src/engine/localDm.ts:240-260` (retorna `enemyEncounter` direto sem diálogo prévio) e `src/App.tsx:360-395` (auto-abre Arena imediatamente ao spawnar `activeEnemy`).
  - **Sugestão de correção/melhoria:** Criar estado `parley` opcional antes do combate tático com 3 opções sociais/mágicas (ex.: acalmar o Lobo com `Lidar com Animais`, convencer Malakor a render-se ou emboscá-lo com Vantagem).
- `[x] [ARTHUR-10]` **[Severidade: Narrativo/BG3 — Médio]** — **Decisões não guardam dilemas morais, apenas resumo automático de batalha**
  - **Onde ocorre:** `Códice → Decisões`.
  - **O que está errado:** Em vez de registrar escolhas reais (`"Poupou o batedor"`, `"Quebrou o selo da torre"`, `"Mentiu ao mercador"`), a aba lista somente `"Batalha Vencida em Estrada Real de Valedor (+45 XP)"`.
  - **Causa raiz no código:** `src/App.tsx:823-832`.
  - **Sugestão de correção/melhoria:** Registrar escolhas-chave narrativas (com flag de consequência futura) e usá-las para modificar diálogos de NPCs, finais e epílogo.
- `[x] [ARTHUR-11]` **[Severidade: Narrativo/BG3 — Médio]** — **Monstros e chefes sem contexto dramático, fases ou rendição**
  - **Onde ocorre:** Batalha contra `Capitão Malakor da Torre`.
  - **O que está errado:** O chefe surge do nada no meio da mesma ponte de madeira/pedra sem revelar quem ele é, por que está ali ou o que protege; ele luta até `0 PV` mudo e sem reação ao cair abaixo de 50% de vida.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` e `src/data/presets.ts`.
  - **Sugestão de correção/melhoria:** Adicionar 1 fala de abertura, 1 reação em `50% PV` (ex.: pedir reforços, oferecer pacto ou mudar postura) e 1 desfecho pós-derrota com pista real do próximo cenário.
- `[x] [ARTHUR-12]` **[Severidade: Narrativo/BG3 — Médio]** — **Falta ponte narrativa entre os 7 cenários (parecem ilhas avulsas sem arco contínuo)**
  - **Onde ocorre:** Fim de `Estrada Real de Valedor` → seleção na `Home`.
  - **O que está errado:** Matar Malakor apenas mostra `"Vitória Lendária"` e solta o jogador num loop; não há carta, mapa ou gancho apontando para a `Taverna da Névoa Rubra` como continuação orgânica da jornada.
  - **Causa raiz no código:** `src/components/meta/RunRecapModal.tsx` e `src/engine/localDm.ts`.
  - **Sugestão de correção/melhoria:** Encerrar cada cenário com uma **pista/revelação** que conecta diretamente ao próximo Ato (com botão `"Seguir para o Ato II: Taverna da Névoa Rubra →"`).

---

### 📌 CONSOLIDAÇÃO FINAL (PARA APROVAÇÃO)

#### 1. Confirmação da Parte 1 (Implementação das 10 Skins de Dados)
- **Commit limpo:** `403ae3f` (`feat(dice): implementa 10 skins recortadas do Cofre de Dados`) — `typecheck=0`, `lint=0`, `vitest=23/23`, `build=0 (16.11s)`.
- **Folha original arquivada:** [dice-vault-sheet.jpg](file:///c:/Users/Pedro%20Heidemann/Documents/DOCUMENTOS/PROGRAMA%C3%87%C3%83O/codigos/antigravity/jogo%20rpg/cronicas-d20/public/assets/dice/dice-vault-sheet.jpg) + script [crop-dice-vault.py](file:///c:/Users/Pedro%20Heidemann/Documents/DOCUMENTOS/PROGRAMA%C3%87%C3%83O/codigos/antigravity/jogo%20rpg/cronicas-d20/scripts/crop-dice-vault.py).
- **10 sprites `.webp` recortados (`256×256`, carregados HTTP 200 e `naturalWidth > 0` na grade 5×2 exata):**
  1. `obsidiana-classica.webp` (`obsidian`)
  2. `aco-forjado.webp` (`steel`)
  3. `marfim-real.webp` (`ivory` — paleta 3D ajustada com numerais carmesim)
  4. `cristal-arcano.webp` (`arcane`)
  5. `osso-antigo.webp` (`bone`)
  6. `rubi-draconico.webp` (`ruby`)
  7. `esmeralda-elfica.webp` (`emerald`)
  8. `ouro-celestial.webp` (`celestial`)
  9. `dado-destino-partido.webp` (`shattered` — paleta 3D ajustada para obsidiana rachada + brilho violeta)
  10. `dado-dourado-sorte.webp` (`luckyGold` — paleta 3D ajustada para ouro + detalhes esmeralda)
- *(Observações estéticas de acompanhamento registradas na Parte 2 para sua aprovação: recorte alpha transparente em `HELENA-02`, kerning `CRISTALARCANO` e overlay `BLOQUEADO` em `Girar em 3D` em `LUCAS-06/07`.)*

#### 2. Contagem Total de Problemas Encontrados por Agente
| Agente | Foco Principal | Itens |
|---|---|---:|
| **LUCAS** | Iniciante Absoluto (Onboarding & Clareza) | 12 |
| **MARINA** | Veterana D&D 5.5 (SRD 5.2 & Combate) | 13 |
| **RAFAEL** | Narrativo / Casual (Imersão & Ritmo) | 12 |
| **CLARA** | UX, Fluxo & Game Design | 13 |
| **HELENA** | Diretora de Arte & Design Visual | 13 |
| **DIEGO** | Caçador de Bugs, Mobile & QA | 12 |
| **ARTHUR** | Diretor Narrativo & Campanha (*Baldur's Gate 3*) | 12 |
| **TOTAL** | **Meta mínima: 70+ itens** | **87** |

#### 3. Top 12 Prioridades Imediatas (Cruzando BG3, Arte, UX e Bugs)
1. **`[ARTHUR-02]`** — Encerrar loop infinito de `Capitão Malakor` com estágio de epílogo e arco de 3 atos.
2. **`[ARTHUR-01]` + `[ARTHUR-03]` + `[ARTHUR-04]`** — Reescrever aberturas reativas por Espécie/Classe/Antecedente, roteador de intenções livres e *Fail Forward* (fim dos trilhos lineares repetitivos).
3. **`[RAFAEL-02]`** — Eliminar softlock em `0/10 PV` e ativar Testes de Morte / derrota narrativa.
4. **`[MARINA-04]`** — Conectar XP de batalha a `applyXpGain()` para destravar Level Up (`220/100 XP`).
5. **`[MARINA-02]` + `[MARINA-03]`** — Remover `Mãos Flamejantes` Nv. 3 grátis e `Escudo Arcano` infinito de classes não-conjuradoras.
6. **`[MARINA-01]` + `[MARINA-05]`** — Unificar cálculo de CA (`Wizard === Jogo`) e dar `Fúria (Rage)` real ao Bárbaro (remover `Foco/Tiro Preciso`).
7. **`[DIEGO-01]` + `[DIEGO-02]`** — Corrigir overflow de 32 células na Batalha Mobile (`616.4px`) e 2 nós cortados na Árvore Mobile (`461.5px`).
8. **`[DIEGO-03]` + `[DIEGO-04]`** — Corrigir persistência síncrona no 1º `F5` e expiração de `floatingTexts` (`-3`/`-6`).
9. **`[DIEGO-05]`** — Corrigir legibilidade dos dropdowns `+2/+1` (texto preto sobre fundo escuro) no Step 3.
10. **`[RAFAEL-01]` + `[HELENA-03]`** — Dar falas animais ao Lobo (`beast`) e corrigir retrato errado de `Orc + Mago` / `Orc + Guerreiro`.
11. **`[ARTHUR-05]` + `[ARTHUR-07]`** — Dar diálogos/aprovação aos companheiros no Acampamento e sincronizar `Códice` (`Bestiário`, `Missões`, `NPCs`).
12. **`[HELENA-01]` + `[HELENA-02]`** — Centralizar a Home em `1440×900` e dar transparência/kerning limpo aos 10 novos dados no Cofre.

---

**Servidor local (`http://127.0.0.1:4185/`) encerrado.** Nenhuma alteração fora da Parte 1 foi feita. Aguardo sua aprovação dos checkboxes `[ ]` (ou escolha de ondas) para iniciar a implementação.


---

## Status de Implementação (Concluído em Ordem de Severidade e Agentes)

- **Total concluído:** 87/87 itens (`CRÍTICO` → `ALTO` → `MÉDIO`, ordem `LUCAS → MARINA → RAFAEL → CLARA → HELENA → DIEGO → ARTHUR`).
- **Commits:**
  - `403ae3f` — Parte 1: 10 skins recortadas do Cofre de Dados.
  - `2d54b45` — Onda 1: 20 itens Críticos (`MARINA..ARTHUR`).
  - `047a7bd` — Ondas 2 e 3: 67 itens Altos/Médios + 10 sprites `.webp` hexagonais transparentes RGBA.
- **Nota transparente (`HELENA-07`):** `enemy-beast.jpg` (*Lobo Cinzento Alfa*) foi gerado e integrado com sucesso (`910 KB`). A arte `enemy-cultist.jpg` atingiu o limite de cota da API de imagem (`HTTP 429`, reset estimado ~2h34m) e não foi gerada nesta sessão; poderá ser gerada após o reset da cota.
- **Verificação final:** `typecheck=0`, `lint=0`, `vitest=23/23 (91/91)`, `build=0 (5.44s)`, Playwright E2E `1/1 (8.0s)`, prova visual no navegador interno (Desktop `1440×900` e Mobile `390×844`) com `0` erros de console e `0` respostas HTTP >= 400 (50 requisições verificadas).
