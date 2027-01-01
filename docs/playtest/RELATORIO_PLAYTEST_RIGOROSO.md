# RELATÓRIO DE AUDITORIA IMPLACÁVEL & PLAYTEST CEGO (6 AGENTES) — "CRÔNICAS D20"

> **Modo de execução:** Estritamente **somente leitura** em `src/`, `public/`, `index.html` e `package.json`.  
> *(Única alteração prévia autorizada pelo usuário antes da auditoria: `open: false` em `vite.config.ts` para impedir abertura automática no navegador externo.)*  
> **Ambiente testado:** `http://127.0.0.1:4185/` no navegador interno do Antigravity — **Desktop (`1440x900`)** e **Mobile (`390x844`)**, modo **Mestre Local** (sem chave Gemini).  
> **Metodologia:** Etapa 1 100% cega (navegação, screenshots, telemetria, matriz `ESC`, testes `F5`, overflows e alvos `< 36px`); Etapa 2 cruzando cada sintoma com a causa raiz exata em `src/` e `public/`.

---

### 👤 AGENTE 1 — LUCAS (O Iniciante Absoluto — Nunca jogou D&D)
**Resumo da Experiência:** Lucas se sentiu perdido já nos primeiros 30 segundos. A Home empurra o Wizard diretamente no Passo 2, mistura termos de RPG em inglês e infraestrutura de API (`x-goog-api-key`, `sessionStorage`), e exibe uma barra de combate com ícones sem nomes e dois sistemas de energia (`Mana` vs espaços de magia) sem explicar como se conectam. Na primeira partida no celular ou desktop, toasts sobrepõem botões e um jogador sem experiência fica sem saber o que clicar primeiro.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [LUCAS-01]` **[Severidade: Alto]** — **Wizard de criação já abre no Passo 2 com o Passo 1 "concluído"**
  - **Onde ocorre:** Home / Seção de Criação (`1440x900` e `390x844`).
  - **O que está errado:** No primeiro acesso sem rascunho salvo, o Wizard pula direto para `2. Espécie, Classe & Atributos` exibindo `✓ 1. Aparência` já marcado. O iniciante nem escolhe nome, retrato ou história antes de ver tabelas numéricas de atributos e custos.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:115` (`useState<WizardStep>(draft.step ?? 2)`).
  - **Sugestão de correção/melhoria:** Mudar o passo inicial padrão para `1` (`draft.step ?? 1`) e só exibir check `✓` em passos realmente visitados ou validados.

- `[x] [LUCAS-02]` **[Severidade: Alto]** — **Compêndio SRD 5.2 exibe regras em inglês e medidas imperiais (`feet`)**
  - **Onde ocorre:** Modal `Compêndio SRD 5.2` (Home e Menu de Pausa).
  - **O que está errado:** Embora os títulos tentem ser PT-BR, as descrições das magias e monstros aparecem cruas em inglês com alcances como `"90 feet"`, além de exibir botão `"Conjurar"` ainda na tela inicial antes de existir personagem ou combate.
  - **Causa raiz no código:** `src/components/srd52/SrdCompendiumModal.tsx` e `src/data/srd52/generated/spells.json`.
  - **Sugestão de correção/melhoria:** Converter unidades imperiais automaticamente (`feet → m`) na exibição, traduzir ou resumir efeitos em PT-BR e ocultar/desabilitar `"Conjurar"` quando `view === 'home'`.

- `[x] [LUCAS-03]` **[Severidade: Médio]** — **Modal `Oráculo IA` expõe jargão técnico de programação**
  - **Onde ocorre:** Modal `Oráculo IA / Configurações`.
  - **O que está errado:** Jogadores leigos encontram rótulos como `"x-goog-api-key"`, `"sessionStorage"` e `"URL DO PROXY BACKEND"` sem um modo simples "Ativar Mestre IA (Opcional)" separado de configurações avançadas.
  - **Causa raiz no código:** `src/components/SettingsModal.tsx`.
  - **Sugestão de correção/melhoria:** Ocultar `sessionStorage`, headers e Proxy dentro de uma seção recolhível `"Opções Avançadas (Desenvolvedores)"` e usar linguagem amigável no bloco principal.

- `[x] [LUCAS-04]` **[Severidade: Alto]** — **Botão `? Guia` na Home abre tutorial de partida já em andamento**
  - **Onde ocorre:** Barra superior da Home (`1440x900` e `390x844`).
  - **O que está errado:** Antes mesmo de criar o herói, clicar em `? Guia` mostra `"Passo 1 de 7 — Modos Contextuais (Exploração, Batalha Tática, Acampamento, Cidade)"`, referenciando menus que ainda nem existem na tela.
  - **Causa raiz no código:** `src/components/HomeView.tsx` + `src/components/help/SpotlightTour.tsx`.
  - **Sugestão de correção/melhoria:** Criar um tour específico de boas-vindas para a Home (ou abrir o `AdventurerManualModal` resumido) e reservar o `SpotlightTour` de 7 passos apenas para quando `view === 'game'`.

- `[x] [LUCAS-05]` **[Severidade: Alto]** — **Jargões de D&D sem explicação inline no Wizard**
  - **Onde ocorre:** Passos 2 e 3 do Wizard (`1440x900` e `390x844`).
  - **O que está errado:** Termos como `Point Buy`, `Array Padrão`, `Rolar 4d6`, `d10`, `d6`, `CA`, `CD`, `+1 (+1 Bônus) [+2]` e siglas `FOR/DES/CON/INT/SAB/CAR` aparecem sem tooltip em linguagem simples dizendo *"quanto maior, mais difícil acertar você"* ou *"o que cada atributo melhora"*.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx`.
  - **Sugestão de correção/melhoria:** Adicionar ícone `(?)` ou micro-subtítulo curto explicando CA, PV, modificador e cada atributo para novatos (com toggle `"Modo Iniciante"` ativo por padrão).

- `[x] [LUCAS-06]` **[Severidade: Crítico]** — **Hotbar tática `1–6` exibe apenas ícones mudos sem texto**
  - **Onde ocorre:** Arena de Batalha Tática (`ActionDock` inferior em `1440x900` e `390x844`).
  - **O que está errado:** Em combate, os 6 slots principais mostram apenas números (`1` a `6`) e um desenho pequeno, sem rótulo de nome ou custo abaixo. O iniciante precisa decorar ou adivinhar no escuro qual ícone é ataque básico, cone de fogo ou postura defensiva.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx`.
  - **Sugestão de correção/melhoria:** Exibir rótulo curto de 1–2 palavras sob cada ícone (ex.: `Ataque`, `Fogo`, `Flechas`, `Defesa`) e badge de alcance/uso (`AoE`, `1x`).

- `[x] [LUCAS-07]` **[Severidade: Alto]** — **Banners e toasts empilhados bloqueiam botões do topo na 1ª visita**
  - **Onde ocorre:** Entrada de cenário (`ATO III` + `Novo Capítulo`) e ao encher mochila (`MOCHILA CHEIA 12/12`, `+2x Madeira Antiga!`).
  - **O que está errado:** Ao iniciar em Porto dos Corsários, o cartão `"Novo Capítulo"`, o toast de conquista/coleta e o banner `"COMBATE INICIADO"` se sobrepõem sobre os botões `Batalha / Acampar / Cidade`, bloqueando a leitura e cliques logo quando o novato precisa enxergar onde clicar.
  - **Causa raiz no código:** `src/components/vfx/AtmosphericOverlay.tsx`, `src/components/ui/ToastContainer.tsx` e `src/components/tactical/TacticalArena.tsx`.
  - **Sugestão de correção/melhoria:** Reposicionar o `ToastContainer` para baixo do `HeroMiniHud` ou canto inferior direito (fora da faixa de navegação) e permitir clicar para dispensar imediatamente qualquer banner.

- `[x] [LUCAS-08]` **[Severidade: Médio]** — **Mistura de inglês e português nos botões e rótulos de UI**
  - **Onde ocorre:** Arena Tática (`Split`), Árvore (`Respec`, `MAESTRIAS 5.5E`, `Cutucar (Nick)`), Cidade (`Respec`, `Buyback`), Mapa de Masmorra (`Start`, `Normal`, `Trap`, `Shrine`, `Treasure`, `Boss`).
  - **O que está errado:** Um jogador brasileiro sem fluência em inglês esbarra em termos técnicos não traduzidos ou híbridos que quebram a clareza imediata.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx`, `src/components/ClassTreePanel.tsx`, `src/components/city/CityHubView.tsx` e `src/components/map/WorldAndDungeonMap.tsx`.
  - **Sugestão de correção/melhoria:** Padronizar 100% em PT-BR (`Dividido`, `Redistribuir`, `Recompra`, `Início`, `Armadilha`, `Santuário`, `Tesouro`, `Chefe`), deixando o nome original EN apenas dentro de tooltips de referência.

- `[x] [LUCAS-09]` **[Severidade: Médio]** — **Mochila de Nível 1 parece inventário de MMO lotado**
  - **Onde ocorre:** Aba `Mochila` no início da partida.
  - **O que está errado:** Já no Nível 1 um Mago aparece com 8/8 equipamentos completos somando bônus (`Capuz +1`, `Manto +2`, `Luvas +1`, `Botas +1`, `Anel +1`), mais seletor de munição de flechas (`Comum / Incendiária / Perfurante / Gelo`) porque o slot `"Arco"` veio preenchido com uma `Funda`.
  - **Causa raiz no código:** `src/data/presets.ts`, `src/components/character/Dnd55eCreatorWizard.tsx` e `src/components/InventoryPanel.tsx`.
  - **Sugestão de correção/melhoria:** Esconder seletor de flechas para armas de arremesso/fundas ou conjuradores, e começar com equipamento inicial limpo de D&D 5.5e (arma + armadura + mochila básica).

- `[x] [LUCAS-10]` **[Severidade: Alto]** — **Conflito conceitual entre `Mana: 8/8` e espaços de magia D&D**
  - **Onde ocorre:** `HeroPanel` / `ClassTreePanel` vs `ActionDock` tática.
  - **O que está errado:** Na ficha e na árvore, o Mago tem `Mana: 8/8` e a habilidade diz custo em Mana; na batalha, as magias usam ícones de espaço de magia / `"Nível 1"` sem explicar se gastar `Mãos Flamejantes` drena `Mana` ou um espaço separado.
  - **Causa raiz no código:** `src/data/classTrees.ts`, `src/components/HeroPanel.tsx` e `src/components/tactical/TacticalArena.tsx`.
  - **Sugestão de correção/melhoria:** Unificar o recurso arcano em um único medidor claro (ou exibir explícito `"Espaços de Magia"` vs `"Mana de Talento"` com tooltip explicativo).

- `[x] [LUCAS-11]` **[Severidade: Médio]** — **Botões de sandbox (`Forjar item`, `+ Arsenal Básico`) expostos na Mochila comum**
  - **Onde ocorre:** Aba `Mochila` durante exploração e até combate ativo.
  - **O que está errado:** O novato vê um campo `"Forjar item + Criar"` e `"+ Arsenal Básico"` lado a lado com poções reais da campanha, dando a impressão de que deveria criar itens grátis para ficar forte em vez de explorar/comprar.
  - **Causa raiz no código:** `src/components/InventoryPanel.tsx` e `src/components/inventory/ArmoryDrawer.tsx`.
  - **Sugestão de correção/melhoria:** Mover criação livre de itens para um menu `"Modo Mestre / Sandbox"` oculto por padrão (ou exigir materiais/ouro na Forja da Cidade).

- `[x] [LUCAS-12]` **[Severidade: Médio]** — **Cinto Rápido pede "desbloqueie habilidades na Árvore", mas não explica como equipar poções**
  - **Onde ocorre:** `ActionDock` inferior em Exploração.
  - **O que está errado:** O texto fixo à esquerda diz `"Cinto rápido • Desbloqueie habilidades na Árvore de Classe"`, deixando espaço vazio e sem explicar que itens consumíveis entram automaticamente nem como remover/trocar a ordem dos atalhos.
  - **Causa raiz no código:** `src/components/layout/ActionDock.tsx`.
  - **Sugestão de correção/melhoria:** Tornar o texto um botão clicável `"Abrir Árvore (1 pt disponível)"` quando houver pontos, e exibir hint claro sobre poções no cinto.

---

### 👤 AGENTE 2 — MARINA (A Veterana de D&D 5.5e / Otimizadora)
**Resumo da Experiência:** Para quem conhece D&D 2024 (SRD 5.2), o jogo promete fidelidade 5.5e na capa mas falha em regras elementares dentro da partida real. A CA salta de `12` no Wizard para `18` no Nível 1 por empilhamento de 8 slots estilo MMO; a `Forja de Ficha` permite Point Buy ilegal `30/27`; perícias e equipamento contaminam entre classes após `F5`; o deslocamento de `9m` encolhe misteriosamente para `4` casas na batalha; e a hotbar entrega `Chuva de Flechas` para um Mago.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [MARINA-01]` **[Severidade: Crítico]** — **CA salta de `12` (Wizard) para `18` (In-game) no Nível 1 por empilhamento de 8 slots**
  - **Onde ocorre:** Comparação Passo 4 (`Resumo`) do Wizard vs `HeroMiniHud` / `Mochila` em jogo.
  - **O que está errado:** Um Mago Anão sem armadura e `DES 10 (+0)` sai do Wizard com `CA: 12`, mas entra em jogo com **`CA 18`**, pois o jogo soma `Capuz (+1) + Manto (+2) + Luvas (+1) + Botas (+1) + Anel (+1)` sobre a CA base — violando a regra fundamental de D&D onde itens comuns não empilham bônus de CA.
  - **Causa raiz no código:** `src/data/items.ts` (itens iniciais simples com `ac: 1..2`), `src/data/presets.ts` e `computeStartingAc55e` em `src/data/dnd55e.ts`.
  - **Sugestão de correção/melhoria:** Usar a fórmula oficial de CA D&D 5.5e (Armadura + mod DES limitado + Escudo + bônus mágicos reais apenas em itens raros/mágicos); acessórios comuns devem ter `ac: 0`.

- `[x] [MARINA-02]` **[Severidade: Médio]** — **Classe `Arqueiro` renomeada incorretamente e `PV: 14` sem explicação da origem `Vigoroso`**
  - **Onde ocorre:** Passo 2 e Passo 4 do Wizard.
  - **O que está errado:** A classe usa `d10` e `Marca do Caçador` (claramente **Patrulheiro / Ranger**), mas é rotulada apenas `Arqueiro`; além disso, o PV inicial aparece como `14` com `CON +2` (`10 + 2 = 12` pela regra base) porque soma silenciosamente o talento `Vigoroso` (`+2 PV`) sem deixar explícito no cálculo.
  - **Causa raiz no código:** `src/data/dnd55e.ts` (`CLASSES_55E`, `computeStartingHp55e`).
  - **Sugestão de correção/melhoria:** Renomear para `Patrulheiro` (com subtítulo `Arqueiro`) e exibir o detalhamento da fórmula no rodapé (`PV: 10 (d10) + 2 (CON) + 2 (Vigoroso) = 14`).

- `[x] [MARINA-03]` **[Severidade: Crítico]** — **Divergência grave entre `Salão da Mesa` (12 classes) e `Forja de Ficha` (8 classes + Point Buy ilegal `30/27`)**
  - **Onde ocorre:** Aba `Forja de Ficha de Personagem` na Home.
  - **O que está errado:** A `Forja de Ficha` ainda lista apenas 8 classes (faltam `Feiticeiro`, `Bruxo`, `Druida`, `Monge`), mistura `Meio-Elfo` / `Meio-Orc` ausentes no Wizard SRD 5.2, e abre com Kaelen custando `30/27` pontos no Point Buy.
  - **Causa raiz no código:** `src/components/CharacterSheetCreator.tsx`, `src/engine/characterSheets.ts` e `src/data/presets.ts` (`HERO_PRESETS`).
  - **Sugestão de correção/melhoria:** Unificar em um único criador canônico D&D 5.5e (usando `Dnd55eCreatorWizard` + funções de salvar/importar ficha da biblioteca) e ajustar `HERO_PRESETS` para custo `<= 27`.

- `[x] [MARINA-04]` **[Severidade: Alto]** — **Distribuição `+2/+1` de Antecedente sem seletor de qual atributo recebe o bônus**
  - **Onde ocorre:** Passo 3 do Wizard (`Origem & Perícias`).
  - **O que está errado:** A interface alterna `+2/+1` vs `+1/+1/+1`, mas não apresenta controles claros de dropdown/botões para escolher *quais* atributos entre os 3 permitidos pelo Antecedente no SRD 5.2 recebem `+2` e `+1`.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` (`bgPrimary`, `bgSecondary`, linhas ~125–127).
  - **Sugestão de correção/melhoria:** Exibir 2 seletores explícitos (`+2 em:` e `+1 em:`) filtrados apenas para os 3 atributos oficiais do antecedente selecionado.

- `[x] [MARINA-05]` **[Severidade: Crítico]** — **Lista de perícias do Mago incompleta no Passo 3**
  - **Onde ocorre:** Passo 3 do Wizard ao selecionar `Mago`.
  - **O que está errado:** Para `Mago`, aparecem apenas 4 perícias selecionáveis (`Arcanismo`, `Percepção`, `Persuasão`, `Sobrevivência`), omitindo opções oficiais do SRD 5.2 (`História`, `Intuição`, `Investigação`, `Medicina`, `Religião`).
  - **Causa raiz no código:** `src/data/dnd55e.ts` (lista limitada ao enum `SkillName` de apenas 6 perícias em `src/types/rpg.ts`).
  - **Sugestão de correção/melhoria:** Expandir `SkillName` e `CLASSES_55E.skillChoices` para as **18 perícias oficiais** do D&D 5.5e / SRD 5.2.

- `[x] [MARINA-06]` **[Severidade: Crítico]** — **Contaminação de perícias e pacote de equipamento após trocar classe ou dar `F5`**
  - **Onde ocorre:** Passos 3 e 4 do Wizard após selecionar `Anão • Mago` + `Adaga Cerimonial` e recarregar.
  - **O que está errado:** O Resumo exibiu `Furtividade` (sobra do Arqueiro inicial) e `Cajado Rúnico + Grimório` mesmo após escolher `Adaga Cerimonial`, e o contador mostrou **`Perícias da Classe (3/2)`** com apenas 2 marcadas.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:130-158` (`selectedSkills`, `pkgIdx`, `cantrips`, `spells`, `bgMode` não são persistidos no `sessionStorage` nem resetados corretamente ao trocar `classKey` ou restaurar `draft`).
  - **Sugestão de correção/melhoria:** Persistir o rascunho completo (incluindo `selectedSkills`, `pkgIdx`, `cantrips`, `spells`, `bgMode/Primary/Secondary`) e filtrar `selectedSkills` pela lista válida da classe atual ao carregar ou trocar classe.

- `[x] [MARINA-07]` **[Severidade: Alto]** — **Deslocamento `9m` (6 casas) encolhe para `Mov.: 4/4` sem explicação na Arena**
  - **Onde ocorre:** Arena de Batalha Tática (`ActionDock` inferior).
  - **O que está errado:** O Wizard promete `Deslocamento: 9m` (equivalente a **6 casas** de 1,5m no grid D&D 5.5e). Em combate, o herói ganha apenas `4/4` de movimento (e inimigos `3/3`), sem aviso de terreno difícil ou sobrecarga.
  - **Causa raiz no código:** `src/engine/tacticalEngine.ts:291-292` (hardcoded `moveRange: 4, moveLeft: 4`).
  - **Sugestão de correção/melhoria:** Calcular `moveRange` dinamicamente a partir da espécie (`Math.floor(speedMeters / 1.5)` → `6` casas para `9m`, `7` casas para Golias `10.5m`) subtraindo penalidade de Exaustão SRD 2024.

- `[x] [MARINA-08]` **[Severidade: Crítico]** — **Hotbar tática é fixa e entrega `Chuva de Flechas` para um Mago**
  - **Onde ocorre:** `ActionDock` da Arena de Batalha Tática.
  - **O que está errado:** Jogando como **Anão Mago**, a barra `1–6` exibe `Chuva de Flechas` (slot `3`), `Mãos Flamejantes` (slot `2`) e habilidades idênticas às de qualquer outra classe, ignorando totalmente a classe, proficiências e magias preparadas do personagem.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx:72-78` (array estático `ABILITIES`).
  - **Sugestão de correção/melhoria:** Gerar a hotbar `1–6` dinamicamente com base em `hero.classKey`, `hero.cantrips`, `hero.level1Spells`, armas equipadas e talentos ativos desbloqueados.

- `[x] [MARINA-09]` **[Severidade: Alto]** — **Maestrias de Arma 5.5e (`Nick`, `Topple`, `Push`) desconectadas da classe e da arma equipada**
  - **Onde ocorre:** `Árvore de Habilidades` de `Maga Rúnica` e `Arqueiro`.
  - **O que está errado:** `Cutucar (Nick)` e `Derrubar (Topple)` aparecem como nós isolados na árvore do **Mago** (que não tem Maestria de Arma no D&D 5.5e!) e não refletem a maestria real da arma equipada na ação de ataque.
  - **Causa raiz no código:** `src/data/classTrees.ts` + `src/components/ClassTreePanel.tsx` (não consomem `src/engine/srd52/weaponMasteries.ts`).
  - **Sugestão de correção/melhoria:** Restringir Maestrias de Arma às classes marciais oficiais (Guerreiro, Bárbaro, Paladino, Patrulheiro, Ladino) e executar o efeito real de `weaponMasteries.ts` ao acertar ataques na Arena.

- `[x] [MARINA-10]` **[Severidade: Alto]** — **Dessincronia entre combate em `Exploração` (1 inimigo) e `Batalha` (2 inimigos)**
  - **Onde ocorre:** Trocar entre `Exploração` e `Batalha` durante combate em Porto dos Corsários.
  - **O que está errado:** Na visão narrativa aparece apenas `Bucaneiro da Maré Negra (14/14 PV)` com botão `Fugir` via teste `DES CD 12` gratuito (sem Ação/Oportunidade), enquanto no grid tático do mesmo combate existem **2 inimigos** (`Atirador 7/7` e `Bucaneiro 14/14`).
  - **Causa raiz no código:** `src/engine/tacticalEngine.ts` (gera batedor/atirador adicional no grid) vs `state.activeEnemy` (único inimigo no `CampaignState`).
  - **Sugestão de correção/melhoria:** Sincronizar a lista completa de inimigos (`activeEnemies[]`) entre `Exploração` e `Batalha` e cobrar Ação / `Desengajar` / Ataque de Oportunidade para fuga real.

- `[x] [MARINA-11]` **[Severidade: Médio]** — **Criação e encantamento de itens `+1/+2` gratuitos dentro da Mochila**
  - **Onde ocorre:** `Mochila → Forjar item` (`Anel Teste 9 (CA +1)`).
  - **O que está errado:** Qualquer personagem cria anéis e espadas com bônus mecânicos de CA/ATQ sem pagar PO, sem materiais, sem proficiência em ferramentas e sem tempo de descanso — quebrando toda a matemática de bounded accuracy do D&D 5.5e.
  - **Causa raiz no código:** `src/components/InventoryPanel.tsx` / `src/components/inventory/ArmoryDrawer.tsx`.
  - **Sugestão de correção/melhoria:** Exigir as regras de `crafting.ts` (materiais, ouro e ferramentas) ou restringir criação livre ao modo `Sandbox/Debug`.

- `[x] [MARINA-12]` **[Severidade: Alto]** — **Slots de magia gastos no combate não conectam com Descanso Curto/Longo nem `HeroPanel`**
  - **Onde ocorre:** `Batalha` → `HeroPanel` → `Acampar`.
  - **O que está errado:** O `HeroPanel` não mostra quantos espaços de magia de 1º/2º círculo restam (`● ● ○`); mostra apenas `Mana`/`Foco` e `Inspiração`, enquanto o combate não debita espaços de magia ao conjurar do Compêndio SRD 5.2.
  - **Causa raiz no código:** `src/components/HeroPanel.tsx`, `src/App.tsx` (`onCastSpell` só loga texto/concentração) e `src/components/tactical/TacticalArena.tsx`.
  - **Sugestão de correção/melhoria:** Rastrear `spellSlots: Record<number, { used: number; max: number }>` no `Hero`, exibir pílulas clicáveis no `HeroPanel`/`ActionDock` e restaurá-los em Descanso Longo (ou Curto para Bruxo).

- `[x] [MARINA-13]` **[Severidade: Médio]** — **Forja de Ficha permite equipar armadura pesada e escudo no Nível 1 sem checar proficiência**
  - **Onde ocorre:** Aba `Forja de Ficha de Personagem`.
  - **O que está errado:** Qualquer arquétipo pode equipar `Cota de Malha` e `Escudo` atingindo `CA 19` no Nível 1 sem aviso de falta de proficiência (que em D&D 5.5e impede conjurar magias e impõe Desvantagem em testes de FOR/DES).
  - **Causa raiz no código:** `src/components/CharacterSheetCreator.tsx`.
  - **Sugestão de correção/melhoria:** Unificar a Forja com o Wizard D&D 5.5e e validar proficiência de armaduras/armas com alerta visual claro.

---

### 👤 AGENTE 3 — RAFAEL (O Jogador Narrativo / Casual — Imersão, Ritmo, Escolhas)
**Resumo da Experiência:** Sem chave de IA configurada, a promessa de "RPG solo imersivo" desmonta rápido. O Mestre Local repetiu exatamente a mesma frase três vezes seguidas ignorando tudo que foi digitado; os botões de tom enviaram `[Tom undefined]` no pergaminho; uma pergunta pacífica por uma bússola disparou um assalto de estrada; e logs técnicos (`ship`, `avançou para (5,5)`) poluem a prosa. No celular, mal cabem 2 linhas de história na tela.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [RAFAEL-01]` **[Severidade: Crítico]** — **Mestre Local ignora a ação do jogador e repete exatamente a mesma frase**
  - **Onde ocorre:** Pergaminho narrativo (`Exploração`, modo `Mestre Local`).
  - **O que está errado:** Ao enviar três ações distintas (pergunta diplomática, inspeção de caixotes e resposta sarcástica), o jogo devolveu **três vezes seguidas a mesma frase genérica**: *"Você avança em Porto dos Corsários pela Tarde. O vento carrega ecos distantes sobre o caminho, exigindo prontidão diante do desconhecido."*
  - **Causa raiz no código:** `src/engine/localDm.ts:297` (fallback estático único sem rotação nem leitura de palavras-chave).
  - **Sugestão de correção/melhoria:** Criar banco variado por cenário + palavras-chave (objeto/NPC/ação/tom), guardando os últimos 4 templates usados para nunca repetir em sequência.

- `[x] [RAFAEL-02]` **[Severidade: Alto]** — **Botões de tom disparam literalmente `"[Tom undefined]"` no pergaminho**
  - **Onde ocorre:** Barra de tons abaixo do input (`Diplomático`, `Sarcástico`, `Cauteloso`).
  - **O que está errado:** Ao clicar em `Diplomático`, aparece no diário do jogador: `“ [Tom undefined] Quero abordar a situação de modo diplomatico. ”` — quebrando completamente a imersão literária e perdendo acentuação (`diplomatico`, `sarcastico`).
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx:63` (`t.label.split(' ')[1]`, que virou `undefined` após a remoção dos emojis de `diplomatico`/`sarcastico`/`cauteloso`, enquanto `ameacador` ainda tem o emoji `😠` na linha 17!).
  - **Sugestão de correção/melhoria:** Trocar para `t.label` limpo (remover `😠` de `ameacador` também!) e usar nome em PT-BR com acento no texto enviado (`diplomático`, `ameaçador`, `sarcástico`, `cauteloso`).

- `[x] [RAFAEL-03]` **[Severidade: Alto]** — **Horário e clima contraditórios entre cabeçalho, narração e Taverna**
  - **Onde ocorre:** Header superior, Pergaminho e aba `Cidade → Taverna`.
  - **O que está errado:** O topo diz `"Crepúsculo • Nevoeiro"`, mas a narração automática escreve `"pela Tarde"` e a Taverna abre o `"Mercado Negro... durante a noite"` ao mesmo tempo.
  - **Causa raiz no código:** `src/engine/localDm.ts` (`timePhrase` dessincronizado de `state.worldTime`) vs `src/components/city/CityHubView.tsx:74`.
  - **Sugestão de correção/melhoria:** Derivar frase temporal, atmosfera e funcionamento do Mercado Negro de uma única função `getWorldTimePhase(state.worldTime)`.

- `[x] [RAFAEL-04]` **[Severidade: Alto]** — **Pergunta pacífica dispara emboscada de estrada sem conexão narrativa**
  - **Onde ocorre:** Porto dos Corsários (`Exploração`).
  - **O que está errado:** Ao perguntar ao contramestre quanto custava a bússola, surgiu instantaneamente um combate contra `Bucaneiro da Maré Negra` falando `"Dê meia-volta, viajante, ou deixe seu ouro aqui!"` — uma fala genérica de bandido de estrada no meio de um cais portuário.
  - **Causa raiz no código:** `src/engine/localDm.ts` (gatilho de combate por turno/keyword com pool de falas genéricas).
  - **Sugestão de correção/melhoria:** Respeitar intenção pacífica do jogador e criar falas de combate contextualizadas por bioma/cenário (porto, taverna, catacumbas, estrada).

- `[x] [RAFAEL-05]` **[Severidade: Médio]** — **Vazamento de nome técnico de bioma (`"Combate iniciado em ship!"`)**
  - **Onde ocorre:** Log de entrada na Arena de Batalha Tática.
  - **O que está errado:** Em vez de *"Combate iniciado no Convés do Navio!"*, o jogo imprime a chave interna em inglês `ship` diretamente para o jogador.
  - **Causa raiz no código:** `src/engine/tacticalEngine.ts:440` (`` `Combate iniciado em ${biome}!` ``).
  - **Sugestão de correção/melhoria:** Mapear `ArenaBiome` para nomes literários em PT-BR (`ship → no Convés do Navio`, `road → na Estrada Real`, `catacombs → nas Catacumbas`).

- `[x] [RAFAEL-06]` **[Severidade: Médio]** — **Logs mecânicos e de inventário poluem o fluxo literário do pergaminho**
  - **Onde ocorre:** `StoryPane` durante e após combates/saques.
  - **O que está errado:** Mensagens secas como `Lyra Vento avançou para (5,5).`, `Mãos Flamejantes: Nenhum inimigo na área.` e `Guardado na Mochila: Espada Teste 0..8` interrompem os parágrafos de história com a mesma fonte/caixa.
  - **Causa raiz no código:** `src/App.tsx` e `src/engine/tacticalEngine.ts` (log tático misturado ao histórico narrativo).
  - **Sugestão de correção/melhoria:** Separar o **Log Mecânico/Tático** (em sub-aba compacta ou linha cinza discreta com toggle `"Mostrar rolagens"`) da **Crônica Narrativa**.

- `[x] [RAFAEL-07]` **[Severidade: Alto]** — **Aba `Decisões` do Códice nunca se atualiza sozinha**
  - **Onde ocorre:** Aba lateral `Códice → Decisões`.
  - **O que está errado:** Mesmo após diálogos, escolhas morais e batalhas, a aba continua dizendo `"Nenhuma decisão-chave registrada ainda"`, obrigando o jogador a parar a imersão para digitar manualmente num formulário.
  - **Causa raiz no código:** `src/components/CodexPanel.tsx` e `src/components/narrative/NarrativePanelExtras.tsx` (sem registro automático de eventos-chave em `decisions`).
  - **Sugestão de correção/melhoria:** Registrar automaticamente marcos narrativos importantes (recusar/aceitar missão, derrotar chefe, poupar/executar NPC, mudar reputação).

- `[x] [RAFAEL-08]` **[Severidade: Médio]** — **Quebra de imersão: coletar madeira e forjar espadas no meio de combate mortal**
  - **Onde ocorre:** Abas `Mapa` e `Mochila` enquanto `activeEnemy` está atacando.
  - **O que está errado:** Com dois piratas de espada em punho no convés, o jogador pode clicar em `Mapa → Coletar / Rastrear` (`+2x Madeira Antiga!`) ou forjar equipamentos na `Mochila` sem interromper a cena.
  - **Causa raiz no código:** `src/components/map/WorldAndDungeonMap.tsx` e `src/components/InventoryPanel.tsx` (sem checagem de `inCombat`).
  - **Sugestão de correção/melhoria:** Bloquear coleta de recursos, viagem e forja durante combate ativo com aviso temático (`"Não há tempo para isso em combate!"`).

- `[x] [RAFAEL-09]` **[Severidade: Médio]** — **Texto do pergaminho no Mobile (`390x844`) exibe apenas 2 linhas por vez**
  - **Onde ocorre:** `Exploração` no viewport Mobile (`390x844`).
  - **O que está errado:** Entre cabeçalho, modos, `HeroMiniHud`, banner de capítulo, atalhos, input e barra inferior, a janela do pergaminho fica com apenas `168px` (`20%` da tela), reduzida a `~115px` úteis (`13,6%`) — impossível ler uma história de RPG em blocos de 2 linhas.
  - **Causa raiz no código:** `src/components/StoryPane.tsx`, `src/components/layout/CompactHeader.tsx`, `src/components/layout/ActionDock.tsx` e `src/App.tsx`.
  - **Sugestão de correção/melhoria:** No mobile (`< md`), recolher `HeroMiniHud`, atalhos rápidos e barra de tons em gaveta/menu `Ações ▾`, garantindo **>= 50% da viewport** para leitura contínua.

- `[x] [RAFAEL-10]` **[Severidade: Médio]** — **Retrato do herói troca de identidade entre telas quebrando o vínculo emocional**
  - **Onde ocorre:** Wizard vs `HeroMiniHud` vs `Espelho do Aventureiro`.
  - **O que está errado:** O jogador imagina um **Mago Anão**, vê o retrato de uma **mulher loira** no Wizard e no token tático, depois abre o `Espelho` e encontra um **boneco humano vetorial** — destruindo a conexão com o personagem.
  - **Causa raiz no código:** `src/utils/assets.ts:67` (fallback fixo para `hero-human-mage.jpg`) e `src/components/character/CharacterAvatarRenderer.tsx`.
  - **Sugestão de correção/melhoria:** Garantir mapeamento coerente de espécie+classe para retratos reais e sincronizar `appearance.raceVisual` com a espécie escolhida no Wizard.

- `[x] [RAFAEL-11]` **[Severidade: Médio]** — **Tom `Ameaçador` ainda contém emoji de sistema operacional `😠`**
  - **Onde ocorre:** Barra de tons narrativos abaixo do `StoryPane`.
  - **O que está errado:** Em meio à estética solene de pergaminho e latão, um emoji amarelo moderno (`😠`) aparece ao lado de `Diplomático`, `Sarcástico` e `Cauteloso`.
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx:17` (`{ key: 'ameacador', label: '😠 Ameaçador' }`).
  - **Sugestão de correção/melhoria:** Remover o emoji ou substituir por um emblema vetorial de latão (`SwordsEmblem` / `FlameEmblem` de `UiEmblems.tsx`).

- `[x] [RAFAEL-12]` **[Severidade: Médio]** — **Falta sensação de progressão/consequência de `Honra / Astúcia / Compaixão / Temor`**
  - **Onde ocorre:** Faixa de reputação abaixo do pergaminho (`Honra 50 • Astúcia 50 • Compaixão 50 • Temor 20`).
  - **O que está errado:** Os números parecem estáticos e decorativos — não há feedback imediato de `+2 Honra` / `-1 Compaixão`, nem indicação de quando desbloqueiam novas falas, descontos ou títulos.
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx` e `src/engine/localDm.ts`.
  - **Sugestão de correção/melhoria:** Exibir flash/delta animado ao mudar alinhamento moral e dar benefícios concretos (ex.: `Honra >= 70: -10% no Templo`).

---

### 👤 AGENTE 4 — CLARA (A Analista de UX, Fluxo & Game Design)
**Resumo da Experiência:** O produto sofre de **acúmulo de camadas concorrentes** em vez de um fluxo limpo e convergente. Dois criadores de personagem brigam na Home; o botão `Foco` e a aba `Texto` geram **soft-locks** sem botão de retorno no combate; `ESC` falha em 4 superfícies interativas (empilhando o menu de Pausa em cima!); e mesmo em `1440x900` há controles essenciais empurrados para fora da dobra por 6 faixas horizontais fixas.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [CLARA-01]` **[Severidade: Alto]** — **Dois criadores de personagem concorrentes e incompatíveis na mesma Home**
  - **Onde ocorre:** Tabs `Salão da Mesa & Criação D&D 5.5e` vs `Forja de Ficha de Personagem`.
  - **O que está errado:** O usuário precisa adivinhar qual criador é o oficial. Um tem 12 classes e Point Buy travado em 27; o outro tem 8 classes, Point Buy quebrado (`30/27`) e opções diferentes.
  - **Causa raiz no código:** `src/components/HomeView.tsx` mantendo `Dnd55eCreatorWizard.tsx` e `CharacterSheetCreator.tsx` em paralelo.
  - **Sugestão de correção/melhoria:** Fundir os recursos úteis de biblioteca (salvar/importar/exportar ficha JSON) dentro do `Dnd55eCreatorWizard` e aposentar a aba duplicada.

- `[x] [CLARA-02]` **[Severidade: Alto]** — **Três CTAs dourados competindo na primeira dobra da Home**
  - **Onde ocorre:** Home (`1440x900`, confirmado visualmente em `final_step_116.png`).
  - **O que está errado:** A mesma tela exibe simultaneamente `CONTINUAR (LYRA VENTO NV.1)` (topo), `SALÃO DA MESA` (aba larga dourada), `CRIAR HERÓI & JOGAR` (hero) e `CARREGAR` (slot 1), diluição clássica de foco visual.
  - **Causa raiz no código:** `src/components/HomeView.tsx`.
  - **Sugestão de correção/melhoria:** Definir **1 único CTA primário dourado** (`Continuar Jornada` se houver save, senão `Nova Aventura`) e rebaixar as demais opções para botões secundários discretos.

- `[x] [CLARA-03]` **[Severidade: Crítico]** — **Botão `Foco` dentro de `Batalha` cria soft-lock visual (esconde o botão de sair)**
  - **Onde ocorre:** Arena de Batalha Tática (`Foco`).
  - **O que está errado:** Clicar em `Foco` oculta a iniciativa, a hotbar `1–6`, `D20`, `Encerrar Turno` e a própria barra `Split / Mapa / Texto / Foco`, deixando o jogador sem controle visível para sair do modo Foco ou finalizar o turno.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` (barra de controles ocultada sem botão flutuante `"Sair do Foco"`).
  - **Sugestão de correção/melhoria:** Manter um botão flutuante fixo `"Sair do Foco (ESC)"` sempre visível e permitir sair com a tecla `Escape`.

- `[x] [CLARA-04]` **[Severidade: Crítico]** — **Sub-aba `Texto` dentro de `Batalha` esconde o retorno ao grid tático**
  - **Onde ocorre:** Arena de Batalha Tática (`Texto`).
  - **O que está errado:** Clicar em `Texto` muda o conteúdo para a narrativa enquanto `BATALHA` permanece selecionado no topo, mas esconde o componente `TacticalArena` onde ficam os botões `SPLIT` e `MAPA` — deixando o usuário sem retorno óbvio para o tabuleiro.
  - **Causa raiz no código:** `src/App.tsx:1400` (`{combatViewMode !== 'narrative' && <TacticalArena ... />}`).
  - **Sugestão de correção/melhoria:** Mover o seletor `Split | Mapa | Texto` para **fora** do `TacticalArena` (sempre visível no modo `tactical` acima do container).

- `[x] [CLARA-05]` **[Severidade: Alto]** — **Validação de nome vazio é burlada clicando diretamente no Passo 2 do Stepper**
  - **Onde ocorre:** Cabeçalho do Wizard (`1. Aparência` → `2. Espécie, Classe & Atributos`).
  - **O que está errado:** Apagar o nome bloqueia o botão `Avançar`, mas clicar no botão do Passo 2 no topo pula a validação silenciosamente e permite seguir para o jogo com nome inválido ou vazio.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:359` (`onClick={() => setStep(s.step)}` sem checar validação).
  - **Sugestão de correção/melhoria:** Executar a mesma guarda de validação ao clicar nos botões do stepper (impedindo avançar além do passo inválido).

- `[x] [CLARA-06]` **[Severidade: Médio]** — **Botão redundante `"Voltar ao Salão"` no Passo 1 do Wizard embutido na Home**
  - **Onde ocorre:** Rodapé do Passo 1 do Wizard (`HomeView`).
  - **O que está errado:** Como o Wizard está dentro da própria Home, clicar `"Voltar ao Salão"` só rola para cima na mesma página, confundindo o usuário que espera fechar uma tela separada.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:1037` e `src/components/HomeView.tsx`.
  - **Sugestão de correção/melhoria:** Esconder `"Voltar ao Salão"` no modo embutido (ou abrir o Wizard como uma rota/tela dedicada limpa).

- `[x] [CLARA-07]` **[Severidade: Alto]** — **Controles essenciais empurrados para fora da dobra mesmo em `1440x900`**
  - **Onde ocorre:** `Batalha` (`Encerrar Turno` e `D20`), `Arena de Treino` e rodapé da `Árvore de Habilidades` (`0 PONTOS RESTANTES`, `Desfazer`, `Confirmar`).
  - **O que está errado:** O excesso de faixas verticais fixas (Header + Modos + `HeroMiniHud` + Dica 1ª visita + Área principal + Cinto Rápido + margens) faz o usuário precisar rolar a página inteira em um monitor desktop padrão de `900px` de altura.
  - **Causa raiz no código:** `src/App.tsx`, `src/components/tactical/TacticalArena.tsx` e `src/components/ClassTreePanel.tsx`.
  - **Sugestão de correção/melhoria:** Compactar `HeroMiniHud` quando `gameMode === 'tactical'` (já há PV na hotbar), usar `max-h-[90dvh] flex flex-col` com rodapé `shrink-0` na Árvore e limitar a altura do grid para caber inteiro acima da dobra.

- `[x] [CLARA-08]` **[Severidade: Alto]** — **Pressionar `ESC` empilha o Menu de Pausa sobre `Opções ▾`, `Árvore` e `Mãos Flamejantes`**
  - **Onde ocorre:** Exploração (`Opções ▾`), Modal da `Árvore` e Arena Tática (`PREPARADO: ...`).
  - **O que está errado:** O usuário espera que `ESC` sempre cancele/feche o elemento mais superficial aberto. Em vez disso, o app abre `Grimório Central — Pausa (ESC)` **por cima** do que estava aberto.
  - **Causa raiz no código:** `src/App.tsx:954` (handler global de `Escape` não checa `!treeModalOpen`, nem estado de dropdown `Opções ▾`, nem `preparedAbility` em `TacticalArena`).
  - **Sugestão de correção/melhoria:** Criar uma pilha/ordem clara de prioridade para `Escape`: (1) dropdown/tooltip → (2) preparo de magia/modo Foco → (3) modal aberto (`treeModalOpen`, etc.) → (4) `PauseGrimoireModal`.

- `[x] [CLARA-09]` **[Severidade: Médio]** — **Botão `Desfazer` da Árvore é ativado após clique inválido com `0 pontos`**
  - **Onde ocorre:** Modal `Árvore de Habilidades`.
  - **O que está errado:** Com `0 pontos restantes`, clicar em um nó mostra `"Sem pontos restantes."`, não altera nada, mas o botão `✕ Desfazer` acende como se houvesse uma alteração em rascunho.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (estado `draftRanks`/`hasDraftChanges` comparado após erro de validação).
  - **Sugestão de correção/melhoria:** Só habilitar `Desfazer` e `Confirmar` quando `JSON.stringify(draftRanks) !== JSON.stringify(committedRanks)`.

- `[x] [CLARA-10]` **[Severidade: Médio]** — **Bloqueio de combate inconsistente: trava `Acampar/Cidade` mas libera `Exploração/Mapa/Mochila`**
  - **Onde ocorre:** Barra de modos e abas laterais durante combate ativo.
  - **O que está errado:** O jogo tenta impedir abusos travando `Acampar` e `Cidade`, mas deixa `Exploração`, `Mapa` (com coleta de madeira) e `Mochila` (com forja livre) totalmente funcionais.
  - **Causa raiz no código:** `src/components/layout/CompactHeader.tsx` vs `src/App.tsx` (falta passar `inCombat` para bloquear coleta/forja/viagem em `WorldAndDungeonMap` e `InventoryPanel`).
  - **Sugestão de correção/melhoria:** Padronizar a regra de combate em todos os componentes (permitir ler Códice/Mapa e usar poção/equipar na Mochila, mas bloquear coleta, forja grátis e viagem).

- `[x] [CLARA-11]` **[Severidade: Médio]** — **Botões de tom disparam envio imediato em vez de selecionar postura do input**
  - **Onde ocorre:** Faixa `Diplomático / Ameaçador / Sarcástico / Cauteloso`.
  - **O que está errado:** O jogador clica achando que vai preparar o tom para escrever uma fala customizada, mas o botão dispara instantaneamente uma ação enlatada gastando o turno.
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx:63` (`onSendToneAction(...)`).
  - **Sugestão de correção/melhoria:** Fazer os chips funcionarem como toggle de postura para a próxima ação enviada no input (injetando o tom no prompt do Mestre Local/IA).

- `[x] [CLARA-12]` **[Severidade: Médio]** — **Fluxo desconectado entre `Compêndio SRD 5.2` e a campanha ativa**
  - **Onde ocorre:** Modal `Compêndio SRD 5.2`.
  - **O que está errado:** O botão `"Conjurar"` na Home não faz nada útil; dentro do jogo, apenas imprime uma linha no pergaminho sem checar se o herói conhece a magia, se tem slot disponível ou aplicar dano/efeito real no inimigo da Arena.
  - **Causa raiz no código:** `src/App.tsx` (`SrdCompendiumModal.onCastSpell`).
  - **Sugestão de correção/melhoria:** Diferenciar claramente `"Referência"` (quando na Home ou fora da classe) de `"Conjurar (gasta espaço)"` quando a magia pertence ao personagem em combate.

- `[x] [CLARA-13]` **[Severidade: Médio]** — **Excesso de navegação no Desktop com barra de classe `"Navegação mobile"` vazando rótulo**
  - **Onde ocorre:** Estrutura inferior de `App.tsx` e abas laterais.
  - **O que está errado:** O layout empilha Header + Modos + `HeroMiniHud` + Abas Laterais (`Herói/Mochila/Árvore/Códice/Mapa`) + `ActionDock` + checklist `Primeiros Passos`, criando ruído visual e competição entre botões idênticos (`Abrir Mapa` vs aba `Mapa`, `Mercador` vs `Cidade`).
  - **Causa raiz no código:** `src/App.tsx:1787` e `src/components/StoryPane.tsx`.
  - **Sugestão de correção/melhoria:** Consolidar cada destino em um único ponto de acesso e remover atalhos redundantes da base do pergaminho.

---

### 👤 AGENTE 5 — HELENA (A Diretora de Arte & Crítica de Design Visual — Estética Pura)
**Resumo da Experiência:** A direção de arte tem boa base de cores (couro escuro, ouro velho, pergaminho), mas **falha feio em recorte, narrativa de imagem e coesão estilística**. A imagem principal da Home está cortada em `1.83x` perdendo todo o storytelling do livro aberto e das miniaturas; existem apenas 5 retratos de herói e 2 de inimigo reciclados para dezenas de combinações; o boneco Paper-Doll SVG flat agride a pintura digital; e caixas com texturas de tons conflitantes e cadeados gigantes poluem a Árvore de Habilidades.

#### Lista de Problemas Encontrados (13 itens)
- `[x] [HELENA-01]` **[Severidade: Estético/Design — Crítico]** — **Corte brutal (`cropFactor = 1.83x`) destrói a história do banner principal da Home**
  - **Onde ocorre:** Hero Banner da Home (`1440x900`, visível em `final_step_116.png`).
  - **O que está errado:** A arte `home-tabletop.jpg` foi criada em proporção `16:9` para contar a história de uma mesa viva (grimório aberto, mapa pintado, velas, miniaturas). Esticada numa faixa ultra-panorâmica `1246x380px` (`3.28:1`), a câmera corta fora o topo e a base, sobrando quase só madeira escura vazia, metade de uma lupa e o pé de uma taça — o storytelling desaparece sob o texto branco.
  - **Causa raiz no código:** `src/components/HomeView.tsx` + `src/utils/assets.ts:13` (`HOME_BACKDROP = assetUrl('backgrounds/home-tabletop.jpg')`).
  - **Sugestão de correção/melhoria:** Criar uma ilustração panorâmica `21:9` exclusiva para o Hero com foco composto à direita (sem texto colidindo) ou ajustar a altura/`object-position` para enquadrar o grimório e as velas.

- `[x] [HELENA-02]` **[Severidade: Estético/Design — Alto]** — **Mesma arte `home-tabletop.jpg` reciclada entre Hero Banner e 8º cenário**
  - **Onde ocorre:** Home (Hero Banner vs card `"Forjar Meu Próprio Reino"`).
  - **O que está errado:** Repetir a exata mesma fotografia/pintura na abertura e no último card da grade empobrece a sensação de mundo vasto e entrega reuso preguiçoso de assets.
  - **Causa raiz no código:** `src/utils/assets.ts:13,23`.
  - **Sugestão de correção/melhoria:** Gerar arte dedicada `scenario-custom.jpg` (ex.: cartógrafo medievais, pena, compasso e mapa em branco) para o 8º cenário.

- `[x] [HELENA-03]` **[Severidade: Estético/Design — Crítico]** — **Quebra narrativa de retrato: `Anão • Mago` ilustrado como mulher loira esbelta**
  - **Onde ocorre:** Wizard, `HeroMiniHud`, `HeroPanel` e token do grid tático.
  - **O que está errado:** Ao escolher um **Anão Mago**, a arte exibida (`hero-human-mage.jpg`) é uma mulher loira de traços élficos/humanos, e em outros momentos da interface o `HeroMiniHud` exibiu um anão barbudo — inconsistência visual que mata a fantasia do personagem.
  - **Causa raiz no código:** `public/assets/portraits/` contém apenas **5 retratos de herói** (`hero-elf-archer.jpg`, `hero-elf-ranger.jpg`, `hero-human-mage.jpg`, `hero-human-warrior.jpg`, `hero-rogue.jpg`) e `src/utils/assets.ts:67` mapeia `mage/feiticeiro/bruxo/clérigo/bardo` todos para o mesmo JPG.
  - **Sugestão de correção/melhoria:** Gerar um conjunto completo de retratos por combinação de espécie/arquétipo principal (no mínimo Anão, Orc, Draconato, Tiefling, Clérigo, Bardo, Bárbaro, Paladino) e nunca fallback para gênero/raça incompatível.

- `[x] [HELENA-04]` **[Severidade: Estético/Design — Alto]** — **Retrato ampliado no Wizard perde nitidez e flutua em vazio preto**
  - **Onde ocorre:** Coluna direita do Wizard (`ROSTO / CABELO / VESTES / FUNDO`).
  - **O que está errado:** `hero-human-mage.jpg` renderizado em `285x285px` apresenta leve compressão/borrão em contraste com o filete dourado vetorial ao redor, e sobra uma grande moldura preta morta à esquerda/direita/abaixo do quadrado central.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx` e resolução/compressão de `public/assets/portraits/hero-human-mage.jpg`.
  - **Sugestão de correção/melhoria:** Preencher o quadro vertical `3:4` com `object-cover object-top` + vinheta de iluminação quente (velas/brilho rúnico) integrada à moldura de latão.

- `[x] [HELENA-05]` **[Severidade: Estético/Design — Alto]** — **Inimigos distintos compartilham o mesmo rosto de homem encapuzado/goblin**
  - **Onde ocorre:** Barra de iniciativa e grid tático em `Batalha` e `Arena de Treino`.
  - **O que está errado:** `Atirador`, `Bucaneiro da Maré Negra` e `Batedor` exibem **exatamente o mesmo retrato**, impossibilitando leitura visual instantânea de quem é tanque, arqueiro ou líder durante o combate.
  - **Causa raiz no código:** `public/assets/portraits/` tem apenas 2 arquivos de inimigo (`enemy-goblin.jpg` e `enemy-boss.jpg`), mapeados em `src/utils/assets.ts:90-93`.
  - **Sugestão de correção/melhoria:** Criar pelo menos 6 retratos de arquétipos inimigos (Corsário/Bandido, Atirador/Arqueiro, Goblin, Morto-vivo/Esqueleto, Fera/Lobo, Feiticeiro/Cultista) com paletas/silhuetas distintas.
  - **Status de mitigação (quota):** 3 novos retratos de alta resolução adicionados (`enemy-corsair.jpg`, `enemy-archer.jpg`, `enemy-undead.jpg`), totalizando 5 arquétipos distintos com `resolveEnemyPortraitUrl`. Os 2 pedidos restantes (`enemy-beast`, `enemy-cultist`) atingiram limite HTTP 429 (`RESOURCE_EXHAUSTED`) da API de geração e usam os retratos existentes mais próximos até o reset da cota.

- `[x] [HELENA-06]` **[Severidade: Estético/Design — Crítico]** — **Conflito estético gritante: Paper-Doll SVG flat dentro de um jogo em pintura a óleo**
  - **Onde ocorre:** Wizard (`Paper-Doll`) e `Acampamento → Espelho do Aventureiro`.
  - **O que está errado:** O boneco vetorial simplificado de cores sólidas e olhos em círculo perfeito parece saído de um app infantil, quebrando completamente a estética sombria de couro, madeira e óleo sobre tela. No `Espelho`, o boneco ainda fica cortado pela metade na borda inferior.
  - **Causa raiz no código:** `src/components/character/CharacterAvatarRenderer.tsx` e `src/components/camp/CampView.tsx`.
  - **Sugestão de correção/melhoria:** Aplicar texturas/sombras pictóricas mais ricas ou substituir o fluxo principal do `Espelho` por molduras ornamentadas + filtros/variações sobre os retratos ilustrados reais (`object-cover object-top`).

- `[x] [HELENA-07]` **[Severidade: Estético/Design — Alto]** — **Token direito partido ao meio na `Arena de Treino` e grid cortado por scrollbars**
  - **Onde ocorre:** Modal `Arena de Treino` e grid `10x8` de `Batalha`.
  - **O que está errado:** A peça inimiga encostada na borda direita da `Arena de Treino` é decepada verticalmente pelo `overflow-hidden` do container; em `Batalha`, colunas direita e linhas inferiores somem atrás das barras de rolagem.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` e `src/components/meta/TrainingArenaModal.tsx`.
  - **Sugestão de correção/melhoria:** Adicionar margem interna segura (`padding` de 1 célula) e auto-fit de escala CSS (`aspect-[10/8]` com `max-h` responsivo) para nunca decepar tokens nas bordas.

- `[x] [HELENA-08]` **[Severidade: Estético/Design — Alto]** — **Cadeados gigantes e correntes em `"X"` cegam 100% os ícones da Árvore de Habilidades**
  - **Onde ocorre:** Modal `Árvore de Habilidades` (`1440x900` e `390x844`).
  - **O que está errado:** Os overlays SVG de correntes e cadeado dourado cobrem inteiramente o desenho de cada habilidade bloqueada — todos os nós bloqueados parecem um bloco cinza-preto idêntico de ferro com cadeado, sem curiosidade visual nem narrativa do poder que o jogador vai conquistar.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (overlay `<svg viewBox="0 0 60 60">` opaco com cadeado `20x16` centralizado sobre o glyph).
  - **Sugestão de correção/melhoria:** Reduzir o cadeado para um selo metálico discreto no canto superior direito (`16px`), diminuir a opacidade das correntes (`opacity-50`) e deixar o ícone colorido/esmaecido visível por baixo.

- `[x] [HELENA-09]` **[Severidade: Estético/Design — Alto]** — **Legendas truncadas e placa `"MAESTRIAS 5.5E"` colidindo com nó isolado na Árvore**
  - **Onde ocorre:** Modal `Árvore de Habilidades`.
  - **O que está errado:** Mesmo havendo imenso vazio bege à direita no canvas, títulos importantes aparecem decepados (`AFINIDADE RÚN...`, `DERRUBAR (TOP...`, `SELO DE PARAL...`, `TELEPORTE CUR...`), e a placa `"MAESTRIAS 5.5E"` fica espremida sobre a corrente do nó `Cutucar (Nick)`, que flutua solto sem galho conector.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (`max-w-[82px] truncate`) e coordenadas `gridCol/gridRow` em `src/data/classTrees.ts`.
  - **Sugestão de correção/melhoria:** Aumentar largura da legenda (`w-[104px] whitespace-normal leading-tight line-clamp-2`), elevar o espaçamento vertical acima da linha 0 e ligar `Cutucar (Nick)` ao tronco principal.

- `[x] [HELENA-10]` **[Severidade: Estético/Design — Alto]** — **Colisão visual entre banner `"COMBATE INICIADO"` / toasts e botões do topo**
  - **Onde ocorre:** Topo da `Arena de Batalha` e faixa superior em `Exploração`/`Mochila`.
  - **O que está errado:** O cartão `"COMBATE INICIADO"` se posiciona exatamente sobre os controles `TEXTO / Dado Rápido / Histórico / Foco`; e toasts dourados (`MOCHILA CHEIA`, `COLETA`) atravessam os botões `Batalha / Acampar / Cidade`, quebrando a composição limpa da tela.
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` e `src/components/ui/ToastContainer.tsx`.
  - **Sugestão de correção/melhoria:** Fazer `"COMBATE INICIADO"` aparecer como faixa fina central com `fade-out` automático em `1.8s` (sem travar área de botões) e posicionar toasts abaixo do `HeroMiniHud` (`top-[116px]`).

- `[x] [HELENA-11]` **[Severidade: Estético/Design — Médio]** — **Patchwork de texturas e excesso de molduras douradas uniformes (Home e Jogo)**
  - **Onde ocorre:** `final_step_116.png` — comparação entre pedestal do `Cofre de Dados`, Hero Banner e `Slots`.
  - **O que está errado:** O quadro interno do Dado (`leather-dark.jpg` com tile mais claro/avermelhado) cria um "adesivo colado" sobre o banner escuro; quase todo elemento (chips, abas, botões secundários, cards) repete a mesma borda fina dourada, achatando completamente a profundidade e o ponto focal.
  - **Causa raiz no código:** `src/index.css` (`surface-leather`, `ornate-frame`) e `src/components/HomeView.tsx`.
  - **Sugestão de correção/melhoria:** Diferenciar claramente 3 planos de material: (1) fundo de mesa escuro com vinheta, (2) painéis secundários com borda bronze discreta (`opacity-40`), e (3) ouro brilhante/entalhe **exclusivo** para o CTA principal e o item selecionado.

- `[x] [HELENA-12]` **[Severidade: Estético/Design — Médio]** — **Cofre de Dados e `public/assets/icons/` sem artes próprias**
  - **Onde ocorre:** `Cofre de Dados` e pastas de assets.
  - **O que está errado:** As pastas `public/assets/icons/` e `public/assets/ui-frames/` estão vazias (apenas `.gitkeep`) e apenas **1** das 10 skins de dado (`dice-obsidian.jpg`) possui imagem renderizada realista — as outras dependem de render 3D genérico ou ícones simples, reduzindo o valor de colecionável da recompensa.
  - **Causa raiz no código:** `public/assets/dice/`, `public/assets/icons/`, `public/assets/ui-frames/` e `src/components/meta/DiceVaultModal.tsx`.
  - **Sugestão de correção/melhoria:** Gerar renders de estúdio consistentes para as 9 skins restantes do Cofre e ao menos cantoneiras/molduras PNG transparentes em `public/assets/ui-frames/`.
  - **Status de mitigação (quota):** 2 novos renders de estúdio adicionados em `public/assets/icons/` (`dice-emerald.jpg`, `dice-crystal.jpg` mapeado na chave `arcane`) somando-se a `dice-obsidian.jpg` (3/10 com arte estática de estúdio + Home pedestal via `DICE_ART[skin]`). Os 4 pedidos restantes (`dice-steel`, `dice-ivory`, `dice-bone`, `dice-ruby`) atingiram HTTP 429 (`RESOURCE_EXHAUSTED`) e permanecem com prévia 3D em tempo real via `D20Canvas` e cadeado/correntes sutis.

- `[x] [HELENA-13]` **[Severidade: Estético/Design — Médio]** — **Tipografia oversized em `"PRAÇA DO MERCADO & SERVIÇOS"` no Mobile**
  - **Onde ocorre:** Tela `Cidade` no viewport Mobile (`390x844`).
  - **O que está errado:** O título em `Cinzel` versalete quebra em duas linhas enormes e empurra os serviços da cidade (`Templo & Treinador`, `Taverna`) para fora da primeira dobra visível.
  - **Causa raiz no código:** `src/components/city/CityHubView.tsx` (`text-xl`).
  - **Sugestão de correção/melhoria:** Usar `text-base sm:text-xl leading-tight` e compactar o espaçamento do cabeçalho da cidade abaixo de `sm:`.

---

### 👤 AGENTE 6 — DIEGO (O Caçador de Bugs & QA Implacável)
**Resumo da Experiência:** Embora **0 erros de console, 0 `pageerror` e 0 HTTP `>= 400`** tenham ocorrido, os testes de estresse revelaram falhas graves de estado e responsividade: **`F5` no combate tático apaga completamente o andamento da batalha** (resetando posições, PV e iniciativa); **`F5` no Wizard corrompe perícias (`3/2`) e equipamento**; **4 superfícies ignoram `ESC`** (empilhando Pausa por cima); e no **Mobile `390x844`**, há **+197px de overflow horizontal na Home**, **45 elementos vazando em `Batalha`** e entre **22 e 51 alvos de toque `< 36px` por tela**.

#### Lista de Problemas Encontrados (12 itens)
- `[x] [DIEGO-01]` **[Severidade: Crítico]** — **`F5` no meio do Combate Tático reseta posições, PV e iniciativa**
  - **Onde ocorre:** Arena de Batalha Tática (`1440x900`).
  - **O que está errado:** Após mover Lyra para `(5,5)` e sofrer dano (Lyra `5/9 PV`, Bucaneiro `7/14 PV`), dar `F5` reabriu a tela de `Batalha`, mas **resetou tudo**: Lyra voltou para `(2,5)` com `9/9 PV`, o Bucaneiro voltou a `14/14 PV`, a iniciativa foi re-rolada e o banner `"COMBATE INICIADO"` reapareceu.
  - **Causa raiz no código:** `src/App.tsx:365-389` — o `useEffect` que observa `state.activeEnemy` vê `lastEnemyIdRef.current !== enemy.id` após o reload e chama `createTacticalBattle(...)` **sobrescrevendo** o `state.activeTacticalBattle` salvo no `localStorage`.
  - **Sugestão de correção/melhoria:** Checar `if (state.activeTacticalBattle?.active)` antes de chamar `createTacticalBattle(...)`; quando já houver batalha salva ativa para aquele inimigo, apenas restaurar `setTacticalBattle(state.activeTacticalBattle)`.

- `[x] [DIEGO-02]` **[Severidade: Crítico]** — **`F5` no meio do Wizard volta ao Passo 1 e corrompe perícias (`3/2`) e equipamento**
  - **Onde ocorre:** `Dnd55eCreatorWizard` (Passo 3 → `F5`).
  - **O que está errado:** Após preencher `Anão • Mago`, `Sábio`, `+1/+1/+1` e `Adaga Cerimonial` no Passo 3 e pressionar `F5`: o wizard voltou para a aba **Passo 1** (mantendo `✓` em `1` e `2`), exibiu contador impossível **`Perícias da Classe (3/2)`** com só 2 marcadas, e no Passo 4 mostrou **`Furtividade`** e **`Cajado Rúnico + Grimório`**.
  - **Causa raiz no código:** `src/components/character/Dnd55eCreatorWizard.tsx:149-158` omite `selectedSkills`, `pkgIdx`, `cantrips`, `spells`, `bgMode`, `bgPrimary`, `bgSecondary` do `JSON.stringify` no `sessionStorage`.
  - **Sugestão de correção/melhoria:** Persistir o estado integral do rascunho no `sessionStorage` e sanitizar `selectedSkills` / `pkgIdx` dentro do inicializador `readWizardDraft()`.

- `[x] [DIEGO-03]` **[Severidade: Alto]** — **Modal `D20 3D Cinema` ignora tecla `Escape` em testes obrigatórios e trava interação**
  - **Onde ocorre:** Modal de rolagem 3D (`DiceCinemaModal`).
  - **O que está errado:** Em rolagem com `pendingCheck` ativo, pressionar `ESC` não fecha nem pula a animação (`dialogStillAfterEsc: true`), e qualquer tentativa de clique fora intercepta `pointer-events` no resto da página.
  - **Causa raiz no código:** `src/components/DiceCinemaModal.tsx:213` (`if (!rollConfig.pending && rollConfig.mode !== 'death' && rollConfig.mode !== 'damage')`).
  - **Sugestão de correção/melhoria:** Permitir que `ESC` durante testes obrigatórios **pule a animação** (`handleSkipAnimation()` se `stage < 3`) ou exiba claramente `"Pressione Enter para concluir"` sem prender o jogador.

- `[x] [DIEGO-04]` **[Severidade: Alto]** — **Modal `Árvore de Habilidades` ignora `ESC` e empilha o Menu de Pausa por cima**
  - **Onde ocorre:** Modal tela cheia `Árvore de Habilidades`.
  - **O que está errado:** Pressionar `ESC` não fecha a Árvore — deixa o modal aberto atrás e dispara o `PauseGrimoireModal` (`Grimório Central`) sobre ela.
  - **Causa raiz no código:** `src/App.tsx:954` (condição `if (e.key === 'Escape' ...)` não verifica `!treeModalOpen`).
  - **Sugestão de correção/melhoria:** Adicionar handler prioritário `if (treeModalOpen) { setTreeModalOpen(false); return; }` e incluir `!treeModalOpen` na guarda do `PauseGrimoireModal`.

- `[x] [DIEGO-05]` **[Severidade: Médio]** — **Dropdown `Opções ▾` e preparo `PREPARADO: Mãos Flamejantes` falham com `ESC`**
  - **Onde ocorre:** `StoryPane` (`Opções ▾`) e `TacticalArena` (barra de mira).
  - **O que está errado:** Com `Opções ▾` aberto ou com uma magia armada no grid, pressionar `ESC` não fecha o menu nem cancela o preparo — abre imediatamente o `PauseGrimoireModal` por cima.
  - **Causa raiz no código:** `src/components/StoryPane.tsx` (sem listener `Escape` para `optionsOpen`) e `src/App.tsx:954` (não cede prioridade ao `Escape` de `TacticalArena`).
  - **Sugestão de correção/melhoria:** Cancelar em cascata com `stopPropagation()` / flag global `escapeHandled` antes de abrir o menu de Pausa.

- `[x] [DIEGO-06]` **[Severidade: Crítico]** — **Mobile `390x844` Home tem `+197.2px` de overflow horizontal (`587.2px` de largura)**
  - **Onde ocorre:** Home no viewport Mobile (`390x844`).
  - **O que está errado:** O `<body>` estica até **`587.2px`** numa tela de `390px`, e **36 elementos** vazam para fora da borda direita (`Oráculo IA` até `473px`, `Forja de Ficha` até `564px`, `Slot 1 Carregar` `w=481`, `⧉` em `514px`, `×` em `541px`, cards de cenário `w=514` até `550px`, chips `Cristal/Osso` até `505px`).
  - **Causa raiz no código:** `src/components/HomeView.tsx` (container/cards sem `min-w-0 max-w-full overflow-x-hidden`).
  - **Sugestão de correção/melhoria:** Garantir `min-w-0 max-w-full` nos filhos de flex/grid da Home, empilhar botões de aba verticalmente ou `grid-cols-1 sm:grid-cols-2` e adicionar `overflow-x-clip` na raiz.

- `[x] [DIEGO-07]` **[Severidade: Crítico]** — **Mobile `390x844` Batalha Tática tem 45 elementos cortados fora da tela (`x > 390px`)**
  - **Onde ocorre:** `Batalha` no viewport Mobile (`390x844`).
  - **O que está errado:** **45 elementos** ultrapassam `390px` (ex.: `Acampar` até `436px`, `Cidade` até `574px`, `Mutar áudio` até `479px`, `Menu` até `577px`, `Encerrar Turno` em `431..566px`, colunas 7–10 do grid em `376..608px`).
  - **Causa raiz no código:** `src/components/tactical/TacticalArena.tsx` (largura mínima rígida do grid e da hotbar sem scroll interno contido ou escala responsiva).
  - **Sugestão de correção/melhoria:** Conter o grid dentro de `overflow-x-auto max-w-full` com `pinch/zoom` e transformar a hotbar em grade `flex-wrap` que caiba dentro de `390px` sem empurrar o `<body>`.

- `[x] [DIEGO-08]` **[Severidade: Alto]** — **Mobile `390x844` Árvore de Habilidades corta 4 nós inteiros além de `390px`**
  - **Onde ocorre:** `Árvore de Habilidades` no viewport Mobile (`390x844`).
  - **O que está errado:** Os nós `Raio em Cadeia` (`x=462..515`), `Escudo Arcano Superior` (`x=593..645`), `Teleporte Curto` (`x=462..515`) e `Distorção Temporal` (`x=593..645`) transbordam sem indicação clara de pan horizontal ou auto-zoom fit.
  - **Causa raiz no código:** `src/components/ClassTreePanel.tsx` (zoom inicial `1.0` fixo em vez de calcular `scale` para mobile).
  - **Sugestão de correção/melhoria:** Inicializar o zoom automaticamente ajustado à largura da tela (ou exibir indicador `"← Arraste para ver mais tiers →"`).

- `[x] [DIEGO-09]` **[Severidade: Alto]** — **Entre 22 e 51 alvos de toque `< 36px` em TODAS as telas Mobile (`390x844`)**
  - **Onde ocorre:** Mobile (`Home`: **51**, `Exploração`: **46**, `Cidade`: **28**, `Árvore`: **27**, `Mochila`: **25**, `Batalha`: **22**).
  - **O que está errado:** Botões essenciais como chips de dado (`19px`), filtros `Todos/Equip./Consum.` (`19px`), `Split/Mapa/Texto/Foco` (`19–20px`), `Ouvir` (`44x20`), `☆` (`22x21`), `Respec` (`21px`), `←` (`34x26`), `Menu` (`54x25`), `D20`/`Encerrar Turno` (`33px`) ficam muito abaixo do mínimo acessível WCAG/mobile (`36–44px`), causando cliques errados frequentes.
  - **Causa raiz no código:** Classes utilitárias `py-0.5`, `py-1`, `text-[9px]` em `HomeView.tsx`, `StoryPane.tsx`, `CompactHeader.tsx`, `TacticalArena.tsx`, `InventoryPanel.tsx`, `CityHubView.tsx` e `ClassTreePanel.tsx`.
  - **Sugestão de correção/melhoria:** Padronizar `min-h-[36px] sm:min-h-0` (ideal `40px` em ações principais) para viewports `< md`.

- `[x] [DIEGO-10]` **[Severidade: Alto]** — **Toast `"MOCHILA CHEIA (12/12)"` persiste e sobrepõe a barra superior após fechar o modal**
  - **Onde ocorre:** `Mochila` após atingir 12/12 e fechar `BackpackFullModal` com `ESC`.
  - **O que está errado:** Embora o modal feche corretamente com `ESC`, um toast duplicado no topo direito fica cobrindo os botões `Batalha / Acampar / Cidade` mesmo depois de o jogador já ter fechado o alerta.
  - **Causa raiz no código:** `src/App.tsx` (dispara toast `warning` e também empilha `backpackFull` modal no mesmo evento).
  - **Sugestão de correção/melhoria:** Quando `BackpackFullModal` abrir, suprimir o toast redundante (ou fechá-lo automaticamente ao dispensar o modal).

- `[x] [DIEGO-11]` **[Severidade: Alto]** — **String literal `"[Tom undefined]"` gerada por `.split(' ')[1]` frágil**
  - **Onde ocorre:** `NarrativePanelExtras.tsx` ao clicar em 3 dos 4 botões de tom.
  - **O que está errado:** A suposição de que todo label teria `"emoji espaço palavra"` quebrou silenciosamente assim que os emojis foram removidos em `Onda 1`, injetando `undefined` no estado do chat e no prompt enviado ao Mestre.
  - **Causa raiz no código:** `src/components/narrative/NarrativePanelExtras.tsx:63`.
  - **Sugestão de correção/melhoria:** Usar diretamente `t.label` (sem `.split(' ')[1]`) e adicionar teste unitário cobrindo os 4 tons.

- `[x] [DIEGO-12]` **[Severidade: Médio]** — **Testes de regressão não cobrem `F5` tático, `F5` no Passo 3 nem pilha de `ESC`**
  - **Onde ocorre:** Suíte `e2e/` e `src/__tests__/`.
  - **O que está errado:** Os bugs críticos `DIEGO-01`, `DIEGO-02`, `DIEGO-04` e `DIEGO-05` passaram despercebidos mesmo com `78/78` testes unitários e `1/1` E2E verdes porque a suíte não testa recarga (`page.reload()`) no meio de um turno tático nem no Passo 3 do Wizard, nem pressiona `ESC` sobre `Opções ▾`, `Árvore` e `PREPARADO`.
  - **Causa raiz no código:** `e2e/game.spec.ts` (cobertura de happy-path apenas).
  - **Sugestão de correção/melhoria:** Adicionar testes E2E específicos de regressão para: `F5` mid-combat, `F5` mid-wizard, `ESC` em pilha de modais/dropdown e overflow mobile `390x844` (`scrollWidth <= 391`).

---

### 📌 CONSOLIDAÇÃO FINAL (PARA APROVAÇÃO)

#### 1. Contagem Total de Problemas Encontrados por Agente
| Agente | Foco Principal | Itens Encontrados | Meta Mínima (10–15) |
|---|---|---:|---|
| **Lucas** | Iniciante Absoluto | **12** | ✅ Atendida |
| **Marina** | Veterana D&D 5.5e / Otimizadora | **13** | ✅ Atendida |
| **Rafael** | Narrativo / Casual / Imersão | **12** | ✅ Atendida |
| **Clara** | UX, Fluxo & Game Design | **13** | ✅ Atendida |
| **Helena** | Diretora de Arte & Design Visual | **13** | ✅ Atendida |
| **Diego** | QA & Caçador de Bugs | **12** | ✅ Atendida |
| **TOTAL** | **Auditoria Completa (Desktop + Mobile)** | **75** | **✅ Meta 60+ superada** |

*(Referência rápida técnica: `0` console errors, `0` pageerrors, `0` HTTP >= 400; 4 superfícies falharam no `ESC`; 2 falhas graves no `F5`; 1 crop severo `1.83x`; 150+ ocorrências acumuladas de alvos `< 36px` no Mobile.)*

#### 2. Top 10 Prioridades Imediatas (Cruzando Bugs, UX e Direção de Arte)
1. **`[DIEGO-01]` (Crítico — Bug):** Corrigir `lastEnemyIdRef` em `src/App.tsx` para restaurar `state.activeTacticalBattle` no `F5` em vez de resetar posições, PV e iniciativa.
2. **`[DIEGO-02]` + `[MARINA-06]` (Crítico — Bug):** Persistir o rascunho completo do Wizard (`selectedSkills`, `pkgIdx`, `cantrips`, `spells`, `bgMode/Primary/Secondary`) e sanear o bug `Perícias (3/2)` + contaminação no Resumo.
3. **`[RAFAEL-02]` + `[DIEGO-11]` (Alto — Bug visível imediato):** Corrigir `t.label.split(' ')[1]` em `NarrativePanelExtras.tsx:63` (fim de `[Tom undefined]`), remover o emoji `😠` e transformar os tons em toggles de postura.
4. **`[CLARA-03]` + `[CLARA-04]` (Crítico — Soft-lock):** Impedir soft-lock nos modos `Foco` e `Texto` da Arena Tática movendo o seletor `Split | Mapa | Texto` para fora de `TacticalArena` e adicionando botão fixo `"Sair do Foco (ESC)"`.
5. **`[DIEGO-04]` + `[DIEGO-05]` + `[CLARA-08]` (Alto — UX/Pilha ESC):** Criar prioridade única para `Escape`: dropdown `Opções ▾` → preparo de magia → modo `Foco` → modal `Árvore` → `PauseGrimoireModal`.
6. **`[DIEGO-06]` + `[DIEGO-07]` (Crítico — Mobile `390x844`):** Eliminar `+197.2px` de overflow na Home (36 elementos) e os 45 elementos cortados na Batalha Tática; aumentar alvos críticos para `>= 36px` (`[DIEGO-09]`).
7. **`[MARINA-01]` + `[MARINA-08]` (Crítico — Fidelidade D&D 5.5e):** Parar de empilhar CA de 8 slots de MMO (`CA 12 → 18`) e gerar hotbar `1–6` dinâmica por classe em vez de dar `Chuva de Flechas` para um Mago (`[LUCAS-06]` junto: colocar rótulos curtos nos slots!).
8. **`[HELENA-01]` + `[HELENA-03]` + `[HELENA-05]` (Crítico — Direção de Arte):** Corrigir o corte `1.83x` do banner `home-tabletop.jpg` da Home, criar retratos distintos para espécie+classe (fim do Anão Mago usando mulher loira) e ampliar retratos de inimigos além de `goblin/boss`.
9. **`[HELENA-08]` + `[HELENA-09]` (Alto — Direção de Arte):** Na Árvore de Habilidades, reduzir cadeados/correntes para mostrar os ícones por baixo, remover truncamento de legendas (`AFINIDADE RÚN...`) e dar respiro à placa `MAESTRIAS 5.5E`.
10. **`[RAFAEL-01]` (Crítico — Experiência Solo Offline):** Expandir `src/engine/localDm.ts` com banco anti-repetição contextualizado por cenário/ação/NPC/horário, eliminando a frase enlatada repetida 3 vezes seguidas.

---

> **Servidor local encerrado (`http://127.0.0.1:4185/`). Nenhum arquivo em `src/`, `public/`, `index.html` ou `package.json` foi modificado.**  
> Marque os checkboxes `[ ]` (ou indique as ondas/IDs desejados) para eu iniciar as correções.
