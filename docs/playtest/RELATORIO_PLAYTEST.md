# Relatório de Playtest Cego Multiagente & Auditoria de UX / Game Design — Crônicas D20

- **Data da sessão:** 2027-01-01
- **Ambiente testado:** `http://127.0.0.1:3000/` (Desktop `1440x900` + Mobile `390x844`)
- **Metodologia:** Etapa 1 **100% cega** (subagente `browser` + sonda Playwright somente-leitura, sem abrir `src/`), seguida pela Etapa 2 (auditoria de causa raiz em `src/`, modo estritamente somente-leitura).
- **Integridade do repositório:** Nenhum arquivo de `src/`, `public/`, `index.html`, `package.json` ou configuração foi alterado.

---

## 1. Diagnóstico Executivo (Visão Geral da Experiência)

### Notas de 0 a 10

| Critério | Nota | Veredito Direto |
| :--- | :---: | :--- |
| **Clareza do Passo a Passo** | **4,5 / 10** | Dois criadores de personagem concorrentes e divergentes na Home, abas do wizard com rótulos trocados (`2. Espécie & Classe` contém Point Buy; `3. Atributos` contém Antecedente/Perícias/Equipamento) e `Tour Guiado` fora de contexto. |
| **Imersão** | **6,0 / 10** | Estética de couro, latão, pergaminho e mesa de madeira é muito forte na Home e no Cofre de Dados, mas é quebrada por emojis de OS (`🔥`, `🤝`, `🍺`, `🛒`, `🔊`, `🗺`), eco robótico no Mestre Local (*"O vento de Tarde"*), textos em inglês no Compêndio SRD 5.2 e `Lobo Cinzento Alfa` com retrato e fala de bandido humano. |
| **Progressão** | **4,0 / 10** | A Árvore de Habilidades visual existe e é atraente, mas apresenta rótulos sobrepostos (`MAESTRIAS 5.5E` em cima de `TIER 1`), talentos que não aplicam seus bônus numéricos na ficha, perda de alocação no `F5` e `Primeiros Passos (0/5)` travado. |
| **Combate** | **5,0 / 10** | A arena top-down 2.5D e o fluxo `Preparar → Mirar → LANÇAR AGORA` funcionam bem em Desktop `Mapa`, mas há combate duplicado (arena + bloco narrativo), grid cortado em `Split + Log`, inimigos homônimos (`BATEDOR` / `BATEDOR`) e ausência total do botão `Batalha` no Mobile. |
| **Organização da UI (Desktop / Mobile)** | **4,0 / 10** | **Desktop:** `76–118` botões visíveis simultaneamente em jogo; barras duplicadas entre `CompactHeader`, `StoryPane` e `ActionDock`. **Mobile (`390x844`):** banner `ATO I` cobre o `HeroMiniHud`, 5 linhas de botões comprimem o pergaminho a ~1 linha visível, `Abrir Mapa`/`Mercador` cortam à direita e `46` alvos de toque ficam `< 36px`. |
| **Estabilidade** | **5,5 / 10** | Zero `pageerror` e zero HTTP `4xx/5xx`, mas há `1` erro real de React no console (`setState` durante render de `RichNarration`), `4` warnings de `AudioContext`, perda de rascunho/sessão ativa no `F5`, `Mochila Cheia` empilhando toasts repetidos e sobrescrevendo itens pendentes. |

### Os 5 Maiores Gargalos Atuais
1. **Fragmentação e duplicidade de fluxos centrais:** Dois criadores de personagem inconsistentes (`Dnd55eCreatorWizard` vs. `CharacterSheetCreator`), botões repetidos de `Acampamento`, `Cidade`, `Investigar`, `Mercador` e `Mapa` em 2–4 lugares simultâneos, e até **118 botões visíveis** durante combate no Desktop.
2. **Desconexão real entre UI, Ficha e Motor SRD 5.2:** Todo o motor recém-criado em `src/engine/srd52/` (`EffectBus`, `spellRunner`, `weaponMasteries`, `attunement`, `conditions`, `characterBuilder`) ainda não está conectado ao `TacticalArena`, `LevelUpModal`, `HeroPanel` nem `useCampaignReducer`; além disso, perícias na ficha mostram `+profBonus` fixo sem modificador de atributo e talentos confirmados não alteram `Mana` nem `Arcanismo`.
3. **Experiência Mobile (`390x844`) comprometida:** O modo `Batalha` desaparece em telas `< 768px`, o banner `ATO I` tapa o `HeroMiniHud`, botões do `StoryPane` vazam lateralmente (`461px`–`542px`), e tocar em `Cidade`/`Acampamento` no dock enquanto se está em `Mapa` não troca a tela.
4. **Falta de persistência e proteção de estado no `F5` / Criação:** Nome vazio avança até o passo 4 sem bloqueio e cai silenciosamente em `"Elyndra o Viajante"`; `F5` na criação apaga todo o rascunho; `F5` no meio do combate joga de volta para a Home; talento confirmado se perde no reload.
5. **Ruído de imersão e bugs visuais evidentes:** Emojis coloridos do sistema operacional vivos em 5 componentes (`CampView`, `CityHubView`, `NarrativePanelExtras`, `WorldAndDungeonMap`, `StoryPane`), erro React em `RichNarration`, sobreposição de placas na `ClassTreePanel`, e `SrdCompendiumModal` com descrições em inglês e botão `Conjurar` desconectado dos slots de magia.

---

## 2. Diário de Bordo dos 5 Agentes-Jogadores

### Agente 1 — Lucas (Iniciante Absoluto, nunca jogou D&D)
> *"Entrei em `http://127.0.0.1:3000/` e achei o visual de livro medieval muito bonito, mas nos primeiros 5 segundos fiquei perdido: tinha `Salão da Mesa & Criação D&D 5.5e`, `Forja de Ficha de Personagem`, `Criar Herói & Jogar`, `Prólogo (3 min)`, `Arena de Treino`, `Conquistas (0)`, `Cofre de Dados (1/10)`, `Oráculo IA` e `Carregar Tomo`. Cliquei em `? Guia` esperando ajuda para a tela inicial, mas abriu um tutorial falando para 'alternar no topo entre Exploração, Batalha Tática, Acampamento e Cidade' — coisas que nem existiam nessa tela! Depois, na criação, eu não sabia o que era Point Buy nem por que os atributos ficavam em `2. Espécie & Classe` enquanto a aba `3. Atributos` falava de Antecedente e Perícias. No jogo, fiquei olhando uma barrinha `H:50 A:50 C:50 T:20` sem legenda nenhuma e 6 quadradinhos cinzas (`1` a `6`) vazios embaixo. A câmara 3D do D20 foi a melhor parte: ver `I. D20 Puro (2) + II. Modificadores (+2) = III. Total Final (4)` finalmente me fez entender como um RPG funciona. Só senti falta de o `Primeiros Passos (0/5)` ir riscando conforme eu jogava — fiz tudo e continuou `0/5`."*

### Agente 2 — Marina (Veterana de D&D 5.5 / Otimizadora)
> *"Primeiro choque: a `Forja de Ficha` diz '8 classes prontas', oferece `Meio-Elfo` (não existe no SRD 5.2), omite `Orc` e `Golias`, mostra `Kaelen` com `gasto: 30 / 27 pts` e `Classe: Humano Arqueiro` (raça duplicada dentro da classe). Já no Wizard de `Salão da Mesa`, finalmente achei as 12 classes e 9 espécies — mas `Tiefling` fica sozinho numa terceira linha e `Druida`/`Monge` quebram a simetria do grid. Montei um Tiefling Mago, e no resumo dizia `PV 10 / CA 12`; entrei no jogo e apareceu `PV 16 / CA 18` com `Cajado de Carvalho` no slot `Espada`, `Funda Rúnica Simples` no slot `Arco` e 4 tipos de flechas na mochila de um Mago! Na ficha, todas as perícias mostravam `+2` puro (`Arcanismo +2`, `Atletismo +2`), ignorando completamente `FOR -1` e `INT +2`. Confirmei `Afinidade Rúnica` na Árvore (`+2 Mana máx, +1 Arcanismo`) e nada mudou (`8/8` Mana, `Arcanismo +2`). E minha Árvore de Mago ainda tinha Maestrias marciais `Cutucar (Nick)` e `Derrubar (Topple)` e um `Golpe Ágil` + `Chuva de Flechas` na barra de combate. O Compêndio SRD 5.2 tem todo o catálogo real (339 magias, 329 monstros, 242 itens), mas está em inglês e isolado da ficha — `Conjurar` lá dentro só mostra um toast."*

### Agente 3 — Rafael (Jogador Narrativo / Casual, foco em imersão)
> *"A primeira impressão da mesa de madeira iluminada por velas e o pergaminho de abertura com capitular dourada me puxaram muito para o clima. Mas bastou começar a jogar para a imersão quebrar em vários pontos: digitei `Ataco o goblin com minha arma!` e o Mestre Local respondeu algo robótico repetindo meu texto: `Você avança em Estrada Real de Valedor (Ataco o goblin com minha arma!). O vento de Tarde traz ecos distantes...` — com erro gramatical (`de Tarde`) e sem nem entrar em combate. Quando finalmente enfrentei um `Lobo Cinzento Alfa`, o token mostrava o rosto de um bandido humano e o texto dizia `'Dê meia-volta, viajante, ou deixe seu ouro aqui!'`. Além disso, há uma avalanche de botões competindo com a leitura (3 fileiras de ações + seletor de tom + dock inferior + emojis de sistema operacional como `🍺`, `🔥`, `🔊`, `🛒`, `⛪`). No celular (`390x844`), sobrou literalmente **1 linha de texto** da história para ler porque o banner `ATO I` e as barras ocuparam quase tudo."*

### Agente 4 — Clara (Analista de UX & Game Design)
> *"O produto sofre de 'excesso de camadas empilhadas sem poda': em vez de substituir um sistema antigo ao evoluir, os novos ficaram coexistindo com os antigos. Contei **84 botões na Home** (`30` acima da dobra), **76 na Exploração** e **118 na Batalha Tática**. Há 2 criadores de personagem divergentes; 4 caminhos para descansar/acampar; 3 para Cidade/Loja; 3 para Mapa; ações repetidas (`Olhar ao redor` + `Investigar` no `StoryPane` vs. `Observar` + `Investigar` no `ActionDock`); e durante o combate aparece o grid tático **acima** E um bloco `COMBATE ATIVO` narrativo **abaixo** pedindo as mesmas decisões. Na tela `Cidade`, sobra metade da tela vazia abaixo dos cards. No `Cofre de Dados`, os 9 dados bloqueados mostram exatamente o mesmo ícone de cadeado sem prévia da skin. A boa notícia é que o núcleo visual e o loop `Exploração ↔ Arena ↔ Árvore ↔ Cidade` têm alto potencial se podarmos ~40% dos controles redundantes."*

### Agente 5 — Diego (QA / Caçador de Bugs & Stress Tester)
> *"Fui direto quebrar o app e encontrei problemas concretos:*
> - **Console Error real:** `Cannot update a component (App) while rendering a different component (RichNarration)` (React `setState` disparado durante atualização de render).
> - **Console Warnings (`4x`):** `The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page.`
> - **Validação furada na Criação:** Limpei o campo de nome, cliquei direto por todos os passos até o `4. Resumo` e iniciei a aventura sem nenhum alerta — o jogo caiu silenciosamente no fallback `"Elyndra o Viajante"`.
> - **`F5` na Criação:** Digitar `TesteDiego` e recarregar apaga todo o rascunho.
> - **`F5` no meio do Combate / após Árvore:** Recarregar joga de volta para a Home (`view = 'home'`), perdendo a posição imediata na batalha; além disso, a alocação de `Afinidade Rúnica` voltou bloqueada em `0/3` após reload (e `"Elyndra o Viajante"` encurtou para `"Elyndra"`).
> - **Mochila Cheia (12/12):** Ao forjar rapidamente `Pedra Teste 13, 14 e 15`, o app empilhou 3 toasts iguais no canto inferior direito e o modal `Mochila Cheia` sobrescreveu silenciosamente os itens 13 e 14 mantendo apenas `Pedra Teste 15`, travando cliques nas abas até ser fechado manualmente.
> - **Exploit de Combate:** Com `Descansar` e `Mercador` bloqueados durante luta na aba Exploração, ainda consigo clicar em `Acampamento` ou `Cidade` no topo/dock e dar `Descanso Longo (PV Total)` no meio do combate!
> - **Modais e `ESC`:** `Tour Guiado` e `Demonstração do Dado 3D` não fecham com `ESC`; `Prólogo` e `Arena de Treino` tiveram atraso de visibilidade no primeiro frame; `Ctrl+K` abriu um diálogo com texto vazio na leitura do DOM; `Carregar Tomo` na Home não abre modal (aciona `<input type="file">` invisível).
> - **Mobile (`390x844`):** `Batalha` some do cabeçalho; `Abrir Mapa` e `Mercador` vazam para fora da tela (`right: 461px` e `542px`); tocar em `Cidade` estando na aba `Mapa` destaca o botão em verde mas **não troca a tela**.
> - **Erro de digitação:** Conquista `'Terror dos Tiramos'` em vez de `'Terror dos Tiranos'`."*

---

## 3. Mapa de Melhorias por Severidade (Checkboxes de Aprovação)

### 🔴 CRÍTICO (Quebra o jogo, impede avanço ou gera bug grave)

- `[ ] [CRIT-01]` **Erro React `setState` durante render em `RichNarration`**
  - **Sintoma:** Erro vermelho no console toda vez que novas narrações terminam de digitar.
  - **Causa raiz no código:** `src/components/RichNarration.tsx` (linhas 97–108) — `onFinishTyping?.()` é invocado dentro do updater `setVisibleLen((prev) => ...)`, disparando atualização de estado em `App` durante a renderização de `RichNarration`.
  - **Solução proposta:** Mover a chamada `onFinishTyping?.()` para fora do updater (em `useEffect` que observa `visibleLen >= text.length` ou via `window.setTimeout(..., 0)` / callback fora do `setState`).

- `[ ] [CRIT-02]` **Perda de talento confirmado após `F5` e bônus não aplicado na ficha**
  - **Sintoma:** Confirmar `Afinidade Rúnica` (`+2 Mana`, `+1 Arcanismo`) exibe sucesso, mas não aumenta Mana (`8/8`) nem Arcanismo (`+2`), e após `F5` o nó volta bloqueado em `0/3`.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` + `src/App.tsx` (persistência de `talentRanks`/`unlockedTalents` e cálculo derivado em `HeroPanel.tsx` / `useCampaignReducer.ts` não aplicam bônus passivos dos nós confirmados).
  - **Solução proposta:** Sincronizar imediatamente `unlockedTalents` e `talentRanks` no reducer + `saveCampaignToSlot` no momento da confirmação, e derivar `maxClassResource`, `ac`, `atkBonus` e bônus de perícias a partir dos talentos confirmados.

- `[ ] [CRIT-03]` **Perícias na ficha ignoram modificador de atributo (`+2` fixo)**
  - **Sintoma:** Um Mago com `FOR -1` e `INT +2` exibe `Arcanismo +2` e `Atletismo +2`.
  - **Causa raiz no código:** `src/components/HeroPanel.tsx` (linha 422) renderiza literalmente `{skill} +{profBonus}` sem somar `statMod(hero.stats[statForSkill])`.
  - **Solução proposta:** Mapear cada perícia ao atributo correspondente (usando `src/engine/srd52/math.ts`) e exibir `statMod + profBonus` (e indicar Expertise quando aplicável).

- `[ ] [CRIT-04]` **Fila de `Mochila Cheia (12/12)` sobrescreve itens pendentes e bloqueia navegação**
  - **Sintoma:** Forjar vários itens rápido com mochila cheia empilha 3 toasts iguais e substitui silenciosamente os itens 13 e 14 por `Pedra Teste 15`, travando cliques até fechar o modal.
  - **Causa raiz no código:** `src/App.tsx` (estado único `pendingOverflow` em vez de fila FIFO) + `src/components/BackpackFullModal.tsx`.
  - **Solução proposta:** Converter `pendingOverflow` em fila ou impedir novo disparo enquanto o modal estiver aberto, deduplicar toasts de `Mochila Cheia` e garantir fechamento limpo via `ESC`/botão `Cancelar`.

- `[ ] [CRIT-05]` **`F5` no meio da criação apaga rascunho; `F5` em combate volta para a Home**
  - **Sintoma:** Recarregar a página durante a criação perde nome/atributos/escolhas; recarregar em combate redireciona para a Home (`view = 'home'`).
  - **Causa raiz no código:** `src/App.tsx` (linha 102: `useState<ViewMode>('home')` sem restaurar última sessão ativa/combate) e `src/components/character/Dnd55eCreatorWizard.tsx` (estado puramente em memória, sem rascunho em `sessionStorage`).
  - **Solução proposta:** Persistir rascunho do wizard em `sessionStorage` (`cronicas_d20_draft_v1`) e oferecer restauração automática opcional (ou botão único em destaque) para retomar diretamente em `gameMode: 'tactical'` quando `activeTacticalBattle?.active` for verdadeiro.

- `[ ] [CRIT-06]` **Exploit: `Acampamento` e `Cidade` acessíveis durante combate ativo**
  - **Sintoma:** Mesmo com `Descansar` e `Mercador` bloqueados na aba Exploração, o jogador pode clicar em `Acampamento` ou `Cidade` no header/dock e usar `Descanso Longo (PV Total)` no meio da luta.
  - **Causa raiz no código:** `src/components/layout/CompactHeader.tsx` e `src/components/layout/ActionDock.tsx` não desabilitam `camp`/`city` quando `inCombat` é verdadeiro (nem `App.tsx` bloqueia `setGameMode`).
  - **Solução proposta:** Desabilitar com tooltip `"Indisponível em combate"` os modos `Acampamento` e `Cidade` enquanto houver `activeEnemy` ou `tacticalBattle?.active`.

- `[ ] [CRIT-07]` **Criação permite nome vazio e cai silenciosamente em `"Elyndra o Viajante"`**
  - **Sintoma:** Apagar o nome e avançar até o Passo 4 cria o herói sem aviso com nome errado de outro preset.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` (linha 270: `name: name.trim() || preset.name`, sem validação de bloqueio nos botões `Avançar`/`Iniciar Aventura`).
  - **Solução proposta:** Exigir nome não vazio (mín. 2 caracteres) com feedback visual inline em vermelho no Passo 1 e botão de dado aleatório para gerar nome medieval em 1 clique.

- `[ ] [CRIT-08]` **Motor SRD 5.2 (`src/engine/srd52/`) desconectado do loop real de combate e progressão**
  - **Sintoma:** Regras recém-implementadas (Maestrias de Arma, Concentração automática, 15 Condições/Exaustão 2024, Sintonia 0/3–4, `spellRunner` com slots reais, `EffectBus` de turnos) só aparecem como referência/testes unitários.
  - **Causa raiz no código:** Apenas `App.tsx` importa `SrdCompendiumModal`, `getSpellDisplayNamePt` e `srdMonsterToActiveEnemy`; `TacticalArena.tsx`, `tacticalEngine.ts`, `LevelUpModal.tsx` e `useCampaignReducer.ts` não têm nenhum import de `src/engine/srd52/`.
  - **Solução proposta:** Conectar progressivamente `EffectBus`, `weaponMasteries`, `spellRunner`, `conditions` (Exaustão 2024), `attunement` e `characterBuilder` (subclasse nv. 3 + multiclasse) ao loop real de `useCampaignReducer` e `TacticalArena`.

---

### 🟠 ATRITO ALTO (Confunde o jogador, fluxo mal guiado ou progressão obscura)

- `[ ] [UX-01]` **Abas do Wizard com rótulos trocados em relação ao conteúdo**
  - **Sintoma:** O jogador clica em `2. Espécie & Classe` e encontra o Point Buy inteiro; clica em `3. Atributos` e encontra Antecedente, Perícias e Equipamento.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` (`STEP_LABELS` vs. renderização condicional das etapas 2 e 3).
  - **Solução proposta:** Mover o bloco `Compra de Atributos (Point Buy)` para a etapa `3. Atributos` e alinhar os rótulos reais (`1. Aparência`, `2. Origem & Classe`, `3. Atributos & Perícias`, `4. Equipamento & Resumo`).

- `[ ] [UX-02]` **Salto silencioso de valores (`PV 10 / CA 12` → `PV 16 / CA 18`) ao entrar no jogo**
  - **Sintoma:** O resumo do herói no Wizard não bate com os números da ficha após iniciar.
  - **Causa raiz no código:** `Dnd55eCreatorWizard.tsx` calcula via `computeStartingHp55e`/`computeStartingAc55e`, mas `presets.ts`/`useCampaignReducer.ts` auto-equipam 8/8 itens (`Elmo +1`, `Luvas +1`, `Botas +1`, `Relíquia +1`) somando CA/PV extras não refletidos na criação.
  - **Solução proposta:** Unificar o cálculo inicial entre o resumo do Wizard e o estado inicial gerado em `createCampaignState` (e parar de equipar itens genéricos incompatíveis com a classe, como `Funda` no slot `Arco` e flechas para Mago).

- `[ ] [UX-03]` **`? Guia` / `Tour Guiado` fora de contexto na Home e sem fechamento por `ESC`**
  - **Sintoma:** Clicar em `? Guia` na Home explica botões que só existem dentro da partida, e `ESC` não fecha o tour nem o demo 3D.
  - **Causa raiz no código:** `src/components/help/SpotlightTour.tsx` (passos fixos de gameplay usados na Home) e `HomeView.tsx`.
  - **Solução proposta:** Separar tour curto de Home vs. tour contextual in-game (ou só exibir `Tour Guiado` após iniciar partida) e adicionar listener global de `Escape`.

- `[ ] [UX-04]` **Grid tático cortado em `Split + Log` e inimigos homônimos/incoerentes**
  - **Sintoma:** Com o log aberto no modo `Split`, só ~1,5 linha do tabuleiro aparece; `BATEDOR` aparece duplicado sem numeração; `Lobo Cinzento Alfa` usa retrato e fala de bandido humano; `Mago` recebe `Golpe Ágil` e `Chuva de Flechas`.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx`, `src/engine/tacticalEngine.ts` (nomes sem sufixo `#1`/`#2`, retrato fallback humano, skills da Action Dock não filtradas pela classe).
  - **Solução proposta:** Numerar inimigos iguais (`Batedor #1`, `Batedor #2`), usar arte/retrato coerente por tipo de criatura (fera/morto-vivo/goblin/humano), reservar altura mínima ao grid em `Split` e renderizar apenas habilidades pertencentes à classe ativa.

- `[ ] [UX-05]` **Sobreposição de rótulos na Árvore de Habilidades + falta de nome visível nos nós**
  - **Sintoma:** `MAESTRIAS 5.5E` sobrepõe `TIER 1 • NV.1`; `FRANCO-ATIRADOR`/`ELEMENTALISTA` sobrepõem `TIER 2 • NV.3`; coluna `ULTIMATE • NV.10` está vazia; nós não exibem nome até hover/clique; árvore de Mago mostra maestrias marciais (`Cutucar`, `Derrubar`).
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (linhas 56–61 e 398+) e `src/data/classTrees.ts`.
  - **Solução proposta:** Reposicionar cabeçalhos de `TIER` em linha fixa acima dos rótulos de ramo (com `gap` vertical dedicado), exibir título curto abaixo de cada nó, filtrar maestrias marciais para classes marciais e popular o nó `Ultimate • Nv.10`.

- `[ ] [UX-06]` **Checklist `Primeiros Passos (0/5)` nunca progride e sofre sobreposição de toasts**
  - **Sintoma:** Mesmo após criar herói, rolar D20 e confirmar talento, continua `0/5`, e toasts no canto inferior direito cobrem o bloco.
  - **Causa raiz no código:** `src/App.tsx` (linha 1655) lê `meta.tutorialChecklist` sem disparar atualização nos eventos correspondentes; `ToastContainer.tsx` compartilha o mesmo canto inferior direito.
  - **Solução proposta:** Ligar cada ação real aos flags de `meta.tutorialChecklist` e mover os toasts para o canto superior direito (ou abaixo do `CompactHeader`), deixando o checklist desobstruído.

- `[ ] [UX-07]` **Mestre Local com eco robótico e erro gramatical (`"O vento de Tarde"`)**
  - **Sintoma:** Ação de ataque livre não entra em combate e apenas ecoa o texto do usuário entre parênteses.
  - **Causa raiz no código:** `src/engine/localDm.ts` (linha 280: `Você avança em **${state.title}** (*${userText}*). O vento de **${state.worldTime}**...`).
  - **Solução proposta:** Corrigir concordância (`ao Entardecer` / `pela Tarde` / `ao Amanhecer` / `à Noite`), detectar intenções de ataque/investigação/diálogo no Mestre Local para disparar combate ou `SkillCheck` contextual e remover o eco literal entre parênteses.

- `[ ] [UX-08]` **4 warnings de `AudioContext` bloqueado antes de gesto do usuário**
  - **Sintoma:** Console acumula 4 warnings de autoplay logo no carregamento.
  - **Causa raiz no código:** `src/engine/audio.ts` / `src/engine/adaptiveAudio.ts` criam/retomam `AudioContext` antes do primeiro clique/tecla do jogador.
  - **Solução proposta:** Adiar `new AudioContext()` e `resume()` estritamente até o primeiro evento `pointerdown` ou `keydown`.

- `[ ] [UX-09]` **Compêndio SRD 5.2 com textos em inglês e botão `Conjurar` desconectado**
  - **Sintoma:** Magias como `Alter Self` e `Animal Friendship` aparecem em inglês dentro de um jogo PT-BR, e `Conjurar` apenas dispara um toast sem consumir slot nem afetar o combate.
  - **Causa raiz no código:** `src/components/srd52/SrdCompendiumModal.tsx` e `src/data/srd52/generated/spells.json` (extraído em inglês do PDF oficial); `onCastSpell` em `src/App.tsx` só chama `pushToast`.
  - **Solução proposta:** Traduzir progressivamente nomes/resumos das magias mais usadas em `src/data/srd52/spells.ts`, adicionar selo claro `Texto original SRD (EN)` nas descrições completas e conectar `Conjurar` ao `spellRunner` + slots de magia do herói.

- `[ ] [UX-10]` **Termos sem legenda e rótulos técnicos (`H:50 A:50 C:50 T:20`, `Inline/Log/Foto`, `Carregar Tomo`)**
  - **Sintoma:** Iniciantes não entendem o indicador de reputação `H:50 A:50 C:50 T:20`, os botões `Inline/Log/Foto` da Arena, nem por que `Carregar Tomo` na Home não abre uma janela.
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx` (linha 79), `src/components/tactical/TacticalArena.tsx` (linhas 204–206) e `src/components/HomeView.tsx` (linhas 297–303).
  - **Solução proposta:** Adicionar tooltips/rótulos curtos legíveis (`Honra 50`, `Astúcia 50`, etc.), renomear controles da Arena para português claro (`Dado Rápido`, `Histórico`, `Foco`), e renomear `Carregar Tomo` para `Importar Save (.json)` (ou abrir seletor unificado com os slots).

---

### 🟡 REDUNDÂNCIAS, INCONGRUÊNCIAS & COISAS INÚTEIS (Para cortar, fundir ou simplificar)

- `[ ] [CLEAN-01]` **Dois criadores de personagem concorrentes e divergentes (`Dnd55eCreatorWizard` vs. `CharacterSheetCreator`)**
  - **Onde:** `src/components/HomeView.tsx` (aba `Salão da Mesa` vs. aba `Forja de Ficha`).
  - **Incongruência:** `Forja` tem `8` presets e `Meio-Elfo` (ausente no SRD 5.2) e omite `Orc`/`Golias`; `Kaelen` aparece com **`30/27 pts`**.
  - **Solução proposta:** **Fundir em um único fluxo oficial** (`Dnd55eCreatorWizard`), mantendo a `Biblioteca de Fichas Salvas` e `Importar/Exportar Ficha (.json)` integradas dentro dele.

- `[ ] [CLEAN-02]` **Combate duplicado na mesma tela (Arena Tática + Card `COMBATE ATIVO` narrativo)**
  - **Onde:** `src/components/tactical/TacticalArena.tsx` e `src/components/StoryPane.tsx` / `CombatBanner.tsx`.
  - **Solução proposta:** Quando o modo `Batalha Tática` estiver ativo, ocultar os botões duplicados de ataque/fuga no `StoryPane` e manter o pergaminho apenas como narrativa/log da luta.

- `[ ] [CLEAN-03]` **Botões de navegação repetidos em 2 a 4 lugares simultâneos**
  - **Lista exata:**
    - `Acampamento`: `CompactHeader` + `ActionDock` + `Descansar` (`StoryPane`) + `Descanso Curto/Longo` (`HeroPanel`) (**4 pontos**).
    - `Cidade / Mercador`: `CompactHeader` + `ActionDock` + `Mercador` (`StoryPane` e `InventoryPanel`) (**3–4 pontos**).
    - `Observar / Investigar`: `StoryPane` (`Olhar ao redor`, `Investigar`) + `ActionDock` (`Observar`, `Investigar`).
    - `Mapa`: aba direita `Mapa` + `Abrir Mapa` (`StoryPane`) + `Mapa` (Arena).
    - `SRD 5.2`: `HomeView` rodapé + `PauseGrimoireModal` + `CodexPanel`.
  - **Solução proposta:** Manter **1 único ponto de acesso primário por função** (modos apenas no `CompactHeader`; ações de turno apenas no `ActionDock`; remover `Acampamento`/`Cidade`/`Observar`/`Investigar` duplicados do `ActionDock` e `StoryPane`).

- `[ ] [CLEAN-04]` **Emojis de sistema operacional remanescentes**
  - **Onde:** `CampView.tsx` (linhas 63, 85, 114, 115, 176), `CityHubView.tsx` (102, 164–169, 215, 377, 419, 553), `NarrativePanelExtras.tsx` (16–19, 79, 90, 97, 115), `WorldAndDungeonMap.tsx` (76, 97–99, 121, 287), `StoryPane.tsx` (454, 523).
  - **Solução proposta:** Substituir 100% por emblemas vetoriais de latão de `src/components/icons/UiEmblems.tsx`, cumprindo a skill `rpg-art-director`.

- `[ ] [CLEAN-05]` **Contagem e nomes inconsistentes na Home e no Cofre de Dados**
  - **Onde:** `HomeView.tsx` (linha 400 diz `7 cenários`, mas exibe 8 cards contando `Reino Autoral`; widget mostra 6 chips de dado mas diz `Cofre de Dados (1/10)`); `achievements.ts` (linha 8: typo `'Terror dos Tiramos'`).
  - **Solução proposta:** Padronizar para `7 cenários oficiais + 1 Reino Autoral`, exibir `1/6` ou mostrar os 10 chips/prévias corretamente no widget, e corrigir `'Terror dos Tiranos'`.

- `[ ] [CLEAN-06]` **Slots `1–6` vazios e seção `Munição` desnecessária**
  - **Onde:** `ActionDock.tsx` (slots `1–6` sempre desabilitados na exploração) e `InventoryPanel.tsx` (mostra seletor de flechas para um Mago sem arco).
  - **Solução proposta:** Na exploração, ocultar os slots vazios `1–6` (mostrando apenas talentos ativos desbloqueados); exibir `Munição` apenas quando uma arma de projétil estiver equipada.

- `[ ] [CLEAN-07]` **Espaço morto na aba `Árvore` lateral e na `Cidade`**
  - **Onde:** `App.tsx` / `ClassTreePanel` (aba lateral `Árvore` só tem 1 botão grande e enorme vazio de madeira abaixo) e `CityHubView.tsx` (metade inferior vazia).
  - **Solução proposta:** Fazer o botão `Árvore` na lateral abrir diretamente o modal da Árvore (com badge de pontos) e adicionar conteúdo útil na base da `Cidade` (NPCs locais, rumores da semana ou painel de resumo do equipamento atual).

---

### 📱 MOBILE & RESPONSIVIDADE (`390x844`)

- `[ ] [MOB-01]` **Modo `Batalha` desaparece completamente no Mobile**
  - **Sintoma:** Não existe nenhum botão para entrar no grid tático em telas `< 768px`, mesmo com combate ativo.
  - **Causa raiz no código:** `src/components/layout/CompactHeader.tsx` (linha 86: `<nav className="hidden ... md:flex">`).
  - **Solução proposta:** Exibir um seletor compacto de modo (`Exploração / Batalha / Acampamento / Cidade`) no topo ou integrar `Batalha` à barra inferior fixa mobile quando houver combate.

- `[ ] [MOB-02]` **Banner `ATO I` sobrepõe o `HeroMiniHud` e comprime o pergaminho**
  - **Sintoma:** Ao iniciar no celular, o aviso `ATO I — ESTRADA REAL DE VALEDOR` cobre o retrato/PV do herói e quase não sobra espaço de leitura abaixo.
  - **Causa raiz no código:** `src/components/vfx/AtmosphericOverlay.tsx` / overlay de capítulo em `App.tsx` + empilhamento de 5 barras de ação em `StoryPane.tsx` + `ActionDock.tsx`.
  - **Solução proposta:** Posicionar o toast de capítulo abaixo do header ou como fade breve no topo sem bloquear cliques; no mobile, recolher chips de tom/atalhos em um menu `Ações ▾` deixando **>= 50% da viewport** para leitura da narrativa.

- `[ ] [MOB-03]` **Scroll horizontal cortando `Abrir Mapa` / `Mercador` e placeholder truncado**
  - **Sintoma:** Botões chegam a `right: 461px` e `542px` numa tela de `390px`.
  - **Causa raiz no código:** `src/components/StoryPane.tsx` (linha de atalhos sem `flex-wrap` e placeholder longo demais no `<input>`).
  - **Solução proposta:** Usar `flex-wrap` (ou mover para o menu `Ações ▾`) e encurtar placeholder no mobile para `"Sua ação..."`.

- `[ ] [MOB-04]` **Trocar para `Cidade`/`Acampamento` estando na aba `Mapa` não muda a tela**
  - **Sintoma:** O botão `Cidade` no dock inferior fica verde, mas o usuário continua preso vendo o `Mapa`.
  - **Causa raiz no código:** `src/App.tsx` (linhas 1671–1672): `onOpenCamp`/`onOpenCity` chamam `setGameMode(...)` mas não chamam `setMobileTab('story')`.
  - **Solução proposta:** Sempre chamar `setMobileTab('story')` ao alternar `gameMode` (`exploration`, `tactical`, `camp`, `city`).

- `[ ] [MOB-05]` **37 a 46 alvos de toque `< 36px` e rótulo divergente (`Mochila` vs. `Bolsa`)**
  - **Sintoma:** Botões de `20–26px` de altura dificultam toque no celular (`Obsidiana`, `Aço`, `☆`, `🔊 Ouvir`, `Investigar`, etc.); aba se chama `Mochila` no Desktop e `Bolsa` no Mobile.
  - **Causa raiz no código:** Classes `py-0.5`/`py-1` em `HomeView.tsx`, `StoryPane.tsx`, `CompactHeader.tsx` e `App.tsx`.
  - **Solução proposta:** Padronizar `min-h-[36px]` (ideal `40px`) em controles interativos abaixo de `md:` e unificar o rótulo `Mochila` em todos os viewports.

- `[ ] [MOB-06]` **Imagens abaixo da dobra reportam `naturalWidth === 0` no Mobile (lazy loading)**
  - **Sintoma:** Na auditoria inicial de `390x844`, 6 imagens de cenários ainda não haviam carregado até o scroll (por estarem com lazy/fora da viewport), embora existam normalmente no servidor (`0` HTTP `404`).
  - **Causa raiz no código:** `src/components/HomeView.tsx` (cards de cenário fora da dobra) + verificar carregamento progressivo no primeiro acesso.
  - **Solução proposta:** Definir `aspect-[16/9]` + placeholder de fundo texturizado e `decoding="async"` para evitar saltos visuais ao rolar.

---

### 💡 IDEIAS DE GAME DESIGN & EVOLUÇÃO (Visão de Analista de Design)

- `[ ] [GD-01]` **Fluxo "Primeira Sessão em 30 Segundos" (Home Limpa + Hero CTA Único)**
  - **Proposta:** Reduzir a primeira dobra da Home para **1 CTA principal (`Começar Nova Aventura`)** + `Continuar Jornada` (quando houver save) + menu secundário compacto (`Prólogo`, `Arena de Treino`, `Compêndio SRD 5.2`, `Cofre de Dados`, `Conquistas`). O Wizard de criação abre em tela limpa própria, sem competir visualmente com os slots e cenários.

- `[ ] [GD-02]` **Prévia Visual Real das Skins no Cofre de Dados**
  - **Proposta:** Em vez de 9 cartões com o mesmo ícone de cadeado, exibir a arte/cor real de cada D20 esmaecida sob correntes translúcidas com selo da missão/estrela que desbloqueia — cria desejo real de progressão.

- `[ ] [GD-03]` **Ações Sugeridas com Prévia de Risco/Benefício (Estilo *Disco Elysium* / *BG3*)**
  - **Proposta:** Toda escolha narrativa deveria exibir discretamente o tipo de teste e chance estimada (ex.: `[Furtividade • DES CD 12 • 65%]`, `[Persuasão • CAR CD 14 • 50%]`, `[Sem teste]`), dando ao jogador estratégia real antes de clicar.

- `[ ] [GD-04]` **Integração Real do Motor SRD 5.2 na Barra de Combate**
  - **Proposta:** Mostrar diretamente na `ActionDock` tática: slots de magia restantes (`● ● ○`), concentração ativa com ícone clicável para encerrar, maestria da arma equipada (`Push`, `Topple`, `Vex`...) e opção de gastar `Inspiração Heroica` no momento da rolagem.

- `[ ] [GD-05]` **Bestiário Vivo com Retratos por Tipo de Criatura**
  - **Proposta:** Criar/atribuir artes distintas para feras (`Lobo`), mortos-vivos (`Esqueleto`, `Zumbi`), goblins, construtos e dragões, além de falas contextuais no `localDm.ts` (uma fera rosna e avança; um bandido ameaça e pede ouro).

- `[ ] [GD-06]` **Diário de Escolhas & Consequências no Fim de Cada Ato**
  - **Proposta:** Transformar o indicador `H/A/C/T` (Honra/Astúcia/Compaixão/Temor) em um traço narrativo visível que desbloqueia descontos, opções de diálogo únicas e títulos automáticos ao final de cada ato.

---

## 4. Proposta de Roadmap de Execução (Pós-Aprovação)

Aguardando sua aprovação nos checkboxes acima antes de alterar qualquer arquivo do jogo:

- **Onda 1 — Estabilização, Bugs & Limpeza (Alto impacto, risco baixo):**
  - `[CRIT-01]` (erro React `RichNarration`), `[CRIT-03]` (perícias somando atributo), `[CRIT-04]` (fila `Mochila Cheia`), `[CRIT-05]` (`F5` rascunho/combate), `[CRIT-06]` (travar `Acampamento`/`Cidade` em combate), `[CRIT-07]` (validação de nome vazio), `[UX-08]` (`AudioContext` após gesto), `[CLEAN-04]` (remover emojis de OS), `[CLEAN-05]` (typo `Tiramos` + contagens Home/Cofre).
- **Onda 2 — Guiamento, Progressão & Mobile:**
  - `[CRIT-02]` (persistência/efeito real da Árvore), `[UX-01]` (alinhar passos do Wizard), `[UX-02]` (unificar PV/CA criação ↔ jogo), `[UX-03]` (Tour contextual + `ESC`), `[UX-04]` (grid Split/nomes/retratos), `[UX-05]` (sobreposição Árvore), `[UX-06]` (`Primeiros Passos` real), `[UX-07]` (`localDm` inteligente), `[CLEAN-01]` (unificar criadores), `[CLEAN-02]` (fim do combate duplicado), `[CLEAN-03]` (podar botões repetidos), `[MOB-01]` a `[MOB-05]` (`Batalha` no mobile, banner `ATO I`, overflow, `setMobileTab`, alvos >= 36px).
- **Onda 3 — Integração Profunda SRD 5.2 & Game Design:**
  - `[CRIT-08]` (conectar `EffectBus`, `weaponMasteries`, `spellRunner`, `conditions`/Exaustão 2024 e `attunement` na UI e na Arena), `[UX-09]` (PT-BR + conjuração real no Compêndio), `[UX-10]` (clareza de termos), `[CLEAN-06]`/`[CLEAN-07]` (slots contextuais e espaços mortos), `[GD-01]` a `[GD-06]` (Home enxuta, prévias no Cofre, chance nas escolhas, retratos de feras e consequências por Ato).
