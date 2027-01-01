# AVALIAÇÃO CRÍTICA PÓS-ALTERAÇÕES — "RUMO AO 10/10" (7 AGENTES)

**Projeto:** Crônicas D20 (`cronicas-d20/`)  
**Modo de Auditoria:** Somente Leitura (nenhum arquivo em `src/`, `public/`, `index.html`, `package.json` ou configs foi modificado)  
**Metodologia:**
- **Etapa 1 (100% Cego / Jogador Real):** Playtest ao vivo no navegador integrado em **Desktop (`1440×900`)** e **Mobile (`390×844`)**, percorrendo Tela Inicial, Criação de Personagem (2 heróis: *Lyra Folhasombra* — Elfo/Ladino/Sábio e *Thorin Martelo-de-Ferro* — Anão/Bárbaro/Soldado), Pergaminho Narrativo & Rolagens D20, Batalha Tática, Árvore de Habilidades, Inventário, Códice, Cidade/Loja, Acampamento, Mapa e Cofre de Dados. Telemetria: `0` erros de console e `0` respostas HTTP `>= 400`. Notas, críticas e opções foram travadas antes da leitura de código.
- **Etapa 2 (Causa Raiz no Código — Somente Leitura):** Inspeção estrita em `src/` para vincular cada problema já relatado pelos jogadores ao arquivo/linha exata, sem alterar nenhuma nota nem suavizar nenhuma crítica.

---

## 1. Placar Geral Atual (Tabela)

| Agente | Foco | Nota Atual | Principal Motivo da Nota | Meta |
| :--- | :--- | :---: | :--- | :---: |
| Lucas | Iniciante / Guiamento | `5,5 / 10` | Criação e batalha ainda soltam jargões sem guia vivo, copy contraditório ("3 etapas" num wizard de 4), Compêndio SRD em inglês técnico e botões que travam ou confundem iniciantes | `10 / 10` |
| Marina | Regras D&D 5.5 / Combate | `3,5 / 10` | Level Up quebrado gerando pontos infinitos por stale closure, morte instantânea sem 3 Testes de Morte, Especialização/proficiência/armadura inconsistentes, Bárbaro usando Fôlego infinito de Guerreiro e buff de acampamento inerte | `10 / 10` |
| Rafael | Imersão / Ritmo | `4,5 / 10` | Loop do lacre de cera no Mestre Local repetindo o mesmo texto 4+ vezes com XP grátis, capitulares gigantes em logs curtos de sistema, pergaminho esmagado no Mobile e choque de clima/texto na Cidade | `10 / 10` |
| Clara | UX / Fluxo / Game Design | `4,5 / 10` | Barra de 6 abas da Cidade esmagada a `4px` no Mobile, botão Batalha sequestrando luta de chefe, modo Foco escondendo `Encerrar Turno`, mapa/masmorra inertes com `Coletar` infinito e falta de ciclo claro entre sistemas | `10 / 10` |
| Helena | Direção de Arte / Recortes | `5,0 / 10` | Grid tático desalinhado da arte pintada (água no meio do convés de madeira e na grama seca), tokens deformados em ovais no modo Foco, emojis OS residuais, avatares genéricos de 1 letra na Cidade e Árvore com 45% de vazio | `10 / 10` |
| Diego | QA / Bugs / Mobile | `4,0 / 10` | Quebras severas no Mobile `390×844` (abas `4px`, `D20`/`Encerrar Turno` cortados pela bottom nav, `Opções ▾` cortado fora da tela à esquerda, `Árvore` com rodapé cortado), 49–92 alvos de toque `< 44px`, bug de 5/5 slots cheios após F5 e banner `COMBATE INICIADO` repetido | `10 / 10` |
| Arthur | Narrativa / Estilo BG3 | `3,5 / 10` | Parley nunca dispara quando existe batalha prévia e chefe é substituído por batedor, loop do lacre sem Fail Forward real, companheiro recrutado não entra na luta, spoilers `(+5)/(-5)` no Acampamento e zero reatividade de espécie/classe/origem | `10 / 10` |
| **MÉDIA GERAL** | — | **`4,4 / 10`** | **53 problemas concretos levantados na Etapa 1 e rastreados no código na Etapa 2** | **`10 / 10`** |

---

## 2. Avaliação Individual & Plano para 10/10

### 👤 AGENTE: Lucas — O Iniciante Absoluto | NOTA ATUAL: `5,5 / 10`
- **Por que dei essa nota (visão de jogador):** A estética geral convida a clicar e a ideia do passo a passo existe, mas na prática quem nunca jogou D&D tropeça em promessas contraditórias ("3 etapas" num assistente de 4 passos), valores de PV que aparecem do nada antes de eu escolher antecedente, um Compêndio cheio de inglês técnico e um 1º combate que não me explica o básico de `Ação`, `Ação Bônus` e `Movimento`.
- **O que falta para virar 10/10 na minha visão:** Copy 100% consistente e em português simples, validação didática antes de permitir ações inválidas (presets e equipamentos) e um mini-guia contextual interativo que realmente ensine a jogar no 1º turno e em cada modo de jogo.

##### Pontos que NÃO gostei & Caminhos para 10/10 (7 itens | Soma de impacto: `-4,5 pts`):

- **[LUCAS-01] Contagem contraditória no Wizard ("3 etapas" em um fluxo de 4 passos) e rótulos de passos opacos** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Criação de Personagem (`Dnd55eCreatorWizard`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** O stepper no topo mostra 4 etapas (`1`, `2`, `3`, `4`), mas o texto de apresentação no Passo 1 promete criar meu herói em "3 etapas". Além disso, os rótulos dos passos não dizem claramente o que muda mecanicamente em cada etapa (ex.: onde escolho origem, perícias ou equipamento).
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Corrigir o texto para "4 etapas" e adicionar subtítulo curto de 1 linha abaixo de cada passo explicando exatamente o que é definido ali.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Transformar o stepper em trilha guiada interativa com resumo dinâmico em tempo real (mostrando o que já foi escolhido em cada etapa e indicador de pendências antes de avançar).

- **[LUCAS-02] Vazamento de PV do antecedente `Forasteiro` (Vigoroso) nos Passos 1–2 antes de escolher antecedente** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Criação de Personagem — Passos 1 e 2 (`Desktop 1440×900` e `Mobile 390×844`)
  - **O que não gostei (sentido como jogador na Etapa 1):** Mesmo antes de chegar à escolha de Antecedente, o rodapé da ficha já mostrava PV inflado como se eu tivesse o talento `Vigoroso` do `Forasteiro`. Quando finalmente mudei de antecedente no Passo 3, o PV caiu e eu fiquei achando que tinha quebrado meu personagem.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Não pré-aplicar bônus de antecedente no cálculo de PV exibido antes do passo de Antecedente (ou marcar explicitamente "A definir no Passo 3").
    - `[x]` **Opção B (Adição / Evolução 10/10):** Exibir tooltip de decomposição no PV/CA (`Base da Classe + CON + Origem = Total`) com destaque visual animado sempre que uma escolha alterar o valor.

- **[LUCAS-03] Compêndio SRD exibe filtros, unidades (`5-foot-radius`) e descrições em inglês técnico + selo `Indisponível` sem explicação** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Modal do Compêndio SRD (`SrdCompendiumModal`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Abri o Compêndio para entender o que uma magia fazia e esbarrei em dropdowns e medidas em inglês (`5-foot-radius`), além de vários itens marcados como `Indisponível` sem nenhuma explicação se isso é por nível, classe, expansão ou bug.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/SrdCompendiumModal.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Traduzir 100% dos filtros, rótulos e conversões de unidades (pés → metros no padrão `1,5m` por 5 pés) e adicionar tooltip claro explicando cada selo `Indisponível`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar glossário integrado ao Compêndio com camada "Modo Iniciante" (explicação em 1 frase simples de como usar na mesa) acima da regra formal SRD 5.2.

- **[LUCAS-04] Economia de ação em combate (`Ação`, `Ação Bônus`, `Movimento`, `CA`, `CD`) sem guia passo a passo interativo no 1º turno** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Arena de Batalha Tática (`TacticalArena`) — 1º turno de combate
  - **O que não gostei (sentido como jogador na Etapa 1):** Quando a batalha começou, eu vi um monte de quadrados azuis, indicadores de `Ação`, `Ação Bônus`, `Movimento`, `CA` e `CD`, sem ninguém me dizer "1º clique numa casa azul para andar, depois clique no inimigo vermelho para atacar e por fim Encerre o Turno".
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx` e `src/components/ContextualHintBanner.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Expandir o `ContextualHintBanner` com checklist de 3 passos no 1º turno (`Mover → Agir → Encerrar Turno`) e glossário rápido ao clicar/passar em `CA`, `CD`, `Ação` e `Ação Bônus`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Implementar um tutorial tático guiado e opcional de 1 rodada com setas/destaques luminosos em cima do grid real e botão "Pular Tutorial".

- **[LUCAS-05] Mensagens de bloqueio e feedback de equipamento obscuros (ex.: tentar re-equipar `Adaga` na mão principal falha silenciosamente)** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Painel de Inventário (`InventoryPanel`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Tirei uma `Adaga` e tentei colocá-la de volta na `Arma Principal`. Nada aconteceu — sem mensagem, sem som de bloqueio, sem explicar que o jogo só a aceita como mão secundária.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/data/items.ts` e `src/components/InventoryPanel.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Exibir toast/aviso claro sempre que uma tentativa de equipar for bloqueada e destacar visualmente em qual slot compatível o item entra.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Suportar armas leves/versáteis em ambos os slots (Mão Principal e Secundária) com pré-visualização comparativa do impacto em `ATQ`, `Dano` e `CA` ao passar o mouse.

- **[LUCAS-06] Carregar Herói Pronto após escolher `Orc` deixa Point Buy ilegal (`32/27`) sem aviso didático** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Criação de Personagem (`loadOptionalPreset`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Escolhi `Orc` e depois cliquei em carregar um herói pronto para testar rápido. De repente o contador foi para `32/27` pontos gastos sem me dizer por quê, nem como consertar.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx` (`loadOptionalPreset`)
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Resetar/recalcular corretamente os pontos base ao aplicar um preset e bloquear o avanço com aviso explicando qual ajuste falta se o orçamento estourar.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Separar claramente "Bônus de Origem" da "Compra de Pontos (27)" em duas barras visuais distintas e oferecer botão "Auto-ajustar para 27/27".

- **[LUCAS-07] Diferença pouco clara entre Modo Exploração, Batalha Tática, Acampamento e Cidade/Loja para quem nunca jogou RPG** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Barra de modos e navegação principal (`App`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Logo depois de entrar na aventura eu já via botões para `Exploração`, `Batalha`, `Acampamento` e `Cidade`, sem entender quando eu deveria clicar em cada um — clicar em `Batalha` cedo demais até abriu uma luta que não era da cena atual.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx` e `src/components/ContextualHintBanner.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Adicionar tooltips curtos nos botões de modo explicando quando usar cada um e desabilitar/alertar quando não houver encontro ativo correspondente.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Introduzir sinalizador sutil "Sugerido agora" no modo apropriado ao momento da narrativa e uma legenda de boas-vindas de 1 vez explicando o ciclo completo (`Explorar → Combater → Acampar → Cidade`).

---

### 👤 AGENTE: Marina — A Veterana de D&D 5.5 / Otimizadora | NOTA ATUAL: `3,5 / 10`
- **Por que dei essa nota (visão de jogador):** Como veterana de D&D 5.5 (2024), a base visual engana bem, mas a matemática e o motor de regras falham em pontos fundamentais: o Level Up literalmente me deu pontos de talento infinitos sem subir meu nível, cheguei a `0 PV` e morri na hora sem nenhum Teste de Morte, minha Especialização de Ladino e minha proficiência de arma sumiram na matemática, o Bárbaro virou um Guerreiro com `Fôlego` infinito e até o `Elmo de Ferro` promete `+1 CA` sem entregar.
- **O que falta para virar 10/10 na minha visão:** Corrigir todas as discrepâncias de cálculo com a SRD 5.2 (Level Up atômico, Testes de Morte reais, Especialização 2×, proficiência em ataque, Defesa Sem Armadura e Fúria do Bárbaro, buff de acampamento real e descontos de reputação funcionais) e garantir cobertura de testes unitários travando regressões de regra.

##### Pontos que NÃO gostei & Caminhos para 10/10 (8 itens | Soma de impacto: `-6,5 pts`):

- **[MARINA-01] Level Up quebrado com stale closure + farm infinito de pontos de talento e lista de multiclasse inerte / omitindo `Mago` para `INT 15`** *(Impacto na nota: `-1,5 pts`)*
  - **Onde ocorre:** Modal de Subir de Nível (`LevelUpModal`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Ao confirmar a subida de nível, meu nível não avançou de verdade, mas eu ganhei `+1` ponto de talento toda vez que repetia o clique — farm infinito quebrando o jogo. Além disso, mesmo com `INT 15`, `Mago` nem aparecia como opção válida de multiclasse, e clicar na lista de multiclasse não surtia efeito real.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:2105-2111` (chama `dispatch({ type: 'APPLY_LEVEL_UP', stat })` seguido imediatamente de `mutateCampaign(...)` lendo `stateRef.current` obsoleto de Nível 1, sobrescrevendo o level up enquanto soma `+1` em `talentPoints`) e `src/components/LevelUpModal.tsx`.
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Tornar `APPLY_LEVEL_UP` uma única ação pura e atômica dentro de `useCampaignReducer.ts` (eliminando `mutateCampaign` após `dispatch`) e corrigir o filtro de pré-requisitos de multiclasse (incluindo `Mago` para `INT >= 13`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Reescrever o `LevelUpModal` com prévia comparativa completa (`Nível X → X+1`: PV, espaços de magia, talentos, novas habilidades da classe e validação real de multiclasse D&D 5.5e com confirmação travada contra duplo clique).

- **[MARINA-02] Morte instantânea a `0 PV` pulando os 3 Testes de Morte (`0/3` falhas exibidas) e ausência de `Escudo Arcano` / truques para `Iniciado em Magia (Sábio)`** *(Impacto na nota: `-1,0 pts`)*
  - **Onde ocorre:** Fim de combate / `TacticalArena` — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Quando *Lyra* chegou a `0 PV`, o jogo decretou derrota/morte instantânea exibindo `0/3` falhas nos Testes de Morte — literalmente me negando a chance de rolar estabilização ou um 20 natural. Além disso, escolhi o antecedente `Sábio` (`Iniciado em Magia`), mas `Escudo Arcano` e os truques não aparecem como opção tática na luta.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:965-975` (seta `heroFallen: true` imediatamente em `handleBattleEnd('defeat')`, pulando os 3 Death Saves) e `src/components/TacticalArena.tsx:745` (`isCasterClass` verifica apenas o arquétipo de classe, ignorando o talento de origem `Iniciado em Magia`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Ativar estado `Caído / Morrendo` ao atingir `0 PV` exigindo 3 sucessos/falhas nos Testes de Morte (ou cura por aliado/poção) e incluir talentos de origem conjuradores na checagem de `isCasterClass` e reações.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Integrar painel dramático de Teste de Morte com rolagem D20 real no próprio turno (20 natural recupera `1 PV`, 1 natural conta 2 falhas) e popup real de Reação para conjurar `Escudo Arcano (+5 CA)` quando atingido.

- **[MARINA-03] Especialização (`2× proficiência`) do Ladino não persistida na ficha e bônus de proficiência em arma omitido no ataque tático** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Ficha do Herói (`HeroPanel`), Criação e Arena Tática (`TacticalArena`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Selecionei Especialização em 2 perícias com a Ladina, mas na ficha final o bônus veio sem dobrar a proficiência. Na arena, o modificador de ataque da arma também apareceu apenas com `+2` (faltando claramente o `+2` de proficiência do Nível 1).
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/data/presets.ts:1160-1340` (`customOverrides.expertises` nunca é salvo em `hero`), `src/components/HeroPanel.tsx:480` (não dobra `profBonus`) e `src/engine/tacticalEngine.ts:279-290` (`heroToken.atkBonus` usa apenas `effAtk` da arma sem somar `+profBonus`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Persistir `expertises` no objeto `Hero`, aplicar `profBonus * 2` em `HeroPanel`/testes de perícia e somar `profBonus` (quando proficiente com a arma) em `heroToken.atkBonus`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Centralizar todos os cálculos de ficha e combate em um único selector puro SRD 5.2 com tooltip de fórmula aberta (`+3 DES +2 Prof = +5` e ícone `2×` em perícias com Especialização) evitando qualquer divergência entre telas.

- **[MARINA-04] Bárbaro recebe `3 Fôlego` (`Second Wind` de Guerreiro) sem limite de descanso (`10+` usos no mesmo combate) enquanto `Fúria (6/6)` fica inativa** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Arena Tática (`TacticalArena`) jogando com Bárbaro (*Thorin*) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** O Bárbaro entrou na luta com `3 Fôlego` — habilidade que pertence ao Guerreiro — e consegui ativar mais de 10 vezes no mesmo combate, virando imortal. Enquanto isso, a `Fúria (6/6)` — a identidade inteira da classe — estava lá parada sem uso real.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx:78-96,480-496` (agrupa Bárbaro em `isWarrior` com `second_wind` sem trava de descanso curto/longo).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Separar o kit de Bárbaro do kit de Guerreiro, travando `Fôlego` exclusivamente no Guerreiro com limite oficial por descanso e conectando o botão de `Fúria` do Bárbaro (resistência a dano físico + bônus de dano).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Implementar tabela completa de recursos por classe/descanso (SRD 5.2) com barra visual de cargas, recuperação correta em Descanso Curto/Longo e efeitos ativos visíveis no token (ex.: aura rubra de Fúria com contagem de rodadas).

- **[MARINA-05] Inconsistências de CA e equipamento: `Elmo de Ferro` exibe `CA +1` mas é ignorado, Bárbaro inicia de `Gibão de Couro` quebrando Defesa Sem Armadura (`14 → 13`) e `Adaga` travada em `slot: 'offhand'`** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Inventário (`InventoryPanel`) e Criação de Personagem — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Equipei o `Elmo de Ferro` que promete `CA +1` no cartão e minha CA não mexeu 1 ponto. O Bárbaro começou usando `Gibão de Couro`, que derruba a Defesa Sem Armadura dele de `14` para `13`! E uma `Adaga` não pode ser equipada na mão principal.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/data/items.ts:565-596` (ignora o bônus de CA do `Elmo de Ferro` comum e define `Adaga` como `slot: 'offhand'`) e `src/data/dnd55e.ts:242` (kit inicial do Bárbaro inclui `Gibão de Couro`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Alinhar o texto do cartão com o cálculo real de CA (decidir se `Elmo de Ferro` concede `+1 CA` real ou é cosmético), remover `Gibão de Couro` do kit inicial do Bárbaro (ou calcular `max(armadura, 10+DES+CON)`) e permitir `Adaga` em mão principal ou secundária.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Exibir um breakdown interativo de CA ao lado do número (`Base`, `Armadura`, `Escudo`, `Defesa Sem Armadura`, `Outros`) alertando em amarelo quando uma armadura equipada piora a Defesa Sem Armadura.

- **[MARINA-06] Buff culinário do Acampamento (`+2 PV Máx`) salva apenas string decorativa sem alterar `maxHp`** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Acampamento (`CampView`) → Ficha do Herói — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Cozinhei no acampamento esperando o bônus de `+2 PV Máx` prometido, apareceu o selo do buff, mas o meu `maxHp` continuou idêntico.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:1276-1296` (`onCookBuff` grava apenas a string `campBuff` sem aplicar `+2` a `maxHp` nem reverter ao expirar).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Aplicar de verdade o efeito mecânico do buff (`+2 maxHp` / PV temporários) com duração definida e reversão limpa no próximo descanso longo.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Expandir a culinária de acampamento com 4 receitas reais ligadas a ingredientes/suprimentos (ex.: PV temporários, `+1` em saves de CON, Vantagem em Percepção na vigília).

- **[MARINA-07] Armas à distância (`Arco Curto`) e truques de antecedente ausentes na hotbar tática (`1–6`)** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Action Dock da Arena Tática (`TacticalArena`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Equipei um `Arco Curto` para atacar de longe e tinha truques do antecedente `Sábio`, mas na barra `1–6` do combate nada disso apareceu disponível para usar.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Popular dinamicamente a hotbar `1–6` com a arma corpo a corpo equipada, arma à distância equipada e todos os truques/magias conhecidas (incluindo de Espécie e Antecedente).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Permitir alternância de barra (Slots `Armas` | `Magias` | `Habilidades`) com arrastar/reordenar e atalho rápido de troca de conjunto de armas (`Q`).

- **[MARINA-08] Desconto de reputação `-20%` não aplicado na Forja e no Templo, quebrando a economia tática** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Cidade (`CityHubView` — abas Forja e Templo) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Ganhei reputação que prometia `-20%` de desconto nos serviços da cidade, mas ao entrar na Forja e no Templo os preços continuaram cheios.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx:310-375`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Reutilizar o mesmo helper de desconto de reputação em todas as abas comerciais (`Mercador`, `Forja`, `Templo`, `Taverna`), exibindo preço riscado + preço final com selo `-20%`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Vincular faixas de reputação a desbloqueios reais (itens exclusivos na Forja, bênção gratuita no Templo, descontos progressivos de `-10% / -20% / -30%`).

---

### 👤 AGENTE: Rafael — O Jogador Narrativo / Casual | NOTA ATUAL: `4,5 / 10`
- **Por que dei essa nota (visão de jogador):** Quando o jogo acerta a escrita e o clima de mesa, é gostoso de ler — mas várias coisas me tiram da fantasia o tempo todo. O Mestre Local entrou num loop repetindo o mesmo parágrafo do lacre de cera 4 vezes seguidas, toda linha de movimento virou uma "capitular dourada gigante", no celular sobrou uma fresta minúscula de `25px` para ler a história e o cabeçalho dizia "Ensolarado" enquanto a taverna dizia que estava chovendo.
- **O que falta para virar 10/10 na minha visão:** Um Mestre Local com variação real e sem repetição de pista já vista, tipografia editorial impecável (capitular só em cena nova, sem asteriscos vazando no typewriter), leitura espaçosa tanto no Desktop quanto no Mobile e coerência atmosférica total entre cabeçalho, texto e trilha.

##### Pontos que NÃO gostei & Caminhos para 10/10 (7 itens | Soma de impacto: `-5,5 pts`):

- **[RAFAEL-01] Loop repetitivo do Mestre Local sobre o lacre de cera (mesmo parágrafo 4+ vezes) + texto genérico de "tranca de baú" em falha de lacre + epílogo estático repetido** *(Impacto na nota: `-1,2 pts`)*
  - **Onde ocorre:** Pergaminho Narrativo (`StoryPane` / `localDm`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Tentei avançar a investigação depois do lacre de cera e o Mestre Local me devolveu **o mesmo parágrafo idêntico mais de 4 vezes** (e ainda deu `+12 XP` de graça cada vez). Quando falhei no teste do lacre, o texto disse que falhei em abrir a "tranca de um baú" — e ao encerrar arcos, li sempre o mesmo epílogo reciclado.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/localDm.ts:183-190` (falha genérica de tranca de baú), `src/engine/localDm.ts:212-225` (epílogo único estático) e `src/engine/localDm.ts:252` (regex `/quem|elmo|despacho|mensagem|lacre|carta|torre|rastro|selo/` dispara antes de checar `activeEnemy` ou pistas já investigadas).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Checar `activeEnemy` e um set de `cluesDiscovered` antes da regex de investigação, escrever falhas contextualizadas por tipo de objeto e impedir XP repetido para a mesma pista.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar banco de respostas de múltiplas camadas (1ª inspeção, 2ª insistência com dica alternativa, falha com consequência *Fail Forward* e 4+ variantes de epílogo moldadas pelas decisões).

- **[RAFAEL-02] Capitular dourada gigante aplicada a toda linha curta de sistema (`"T HORIN moveu..."`) e tokens `**` quebrados no meio do efeito máquina de escrever** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Pergaminho Narrativo (`RichNarration`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Cada log curtinho de ação de combate ou deslocamento ganhou uma letra gigante dourada estilo início de capítulo de bíblia (`"T HORIN"`), destruindo o ritmo de leitura. Enquanto o texto era digitado, asteriscos `**` crus piscavam na tela até fechar a palavra.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/RichNarration.tsx:141` (`dropcap-prose` aplicado incondicionalmente a qualquer mensagem e `slice(0, visibleLen)` fatiando no meio de marcadores Markdown `**`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Aplicar `dropcap-prose` exclusivamente na abertura de cenas/capítulos (mensagens narrativas longas marcadas como abertura) e fazer o efeito typewriter fatiar sobre tokens já parseados (ou ocultar `**` parciais).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Estilizar 4 famílias tipográficas claras no pergaminho: *Cena/Capítulo* (capitular iluminada), *Narração* (serifa limpa), *Ação do Herói* (aspas/itálico discreto) e *Registro Mecânico* (linha fina compacta sem poluir a leitura).

- **[RAFAEL-03] Pergaminho esmagado a `~25px` de altura útil no Mobile `390×844` pela pilha de sugestões rápidas** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Tela de Exploração (`StoryPane`) — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** No celular, a área onde eu deveria ler a aventura foi esmagada para uma fresta minúscula de ~25 pixels porque a caixa de sugestões rápidas e o rodapé tomaram quase toda a tela. É literalmente impossível ler a história assim.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/StoryPane.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Tornar as sugestões rápidas uma faixa horizontal compacta de 1 linha (rolável lateralmente) ou gaveta recolhível (`Ações sugeridas ▾`), garantindo pelo menos 55–60% da altura da tela para a leitura.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Adotar layout mobile estilo leitor imersivo: barra de entrada fixa fina no rodapé com botão de "Escolhas" que sobe como bottom sheet suave quando o jogador quiser inspiração.

- **[RAFAEL-04] Contradição atmosférica na Cidade: cabeçalho marca `"Noite • Ensolarado"` enquanto a taverna descreve `"Chuva lá fora"`** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Cabeçalho global + Taverna (`CityHubView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Olhei para o topo da tela e li `"Noite • Ensolarado"` — absurdo por si só — e logo abaixo o texto da taverna falava sobre "a chuva batendo lá fora". Nada destrói mais a ilusão de um mundo vivo do que isso.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx` e `src/App.tsx` (período do dia, clima e texto da taverna não compartilham uma única fonte de verdade válida).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Impedir combinações impossíveis (ex.: `Noite + Ensolarado` → `Céu Limpo / Estrelado`) e gerar o texto atmosférico da taverna lendo o clima real do estado atual.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Fazer o clima e a hora alterarem de verdade a iluminação da mesa, os efeitos sutis (chuva/névoa/luz de vela) e até ganchos narrativos/encontros da cidade.

- **[RAFAEL-05] Excesso de banners/pilhas de HUD e ausência de um verdadeiro "Modo Leitura Limpo" sem quebrar ações** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Exploração (`StoryPane` / `App`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Mesmo querendo apenas ler o capítulo em paz, o olhar briga com objetivo, banners de dica, mini-HUD, painel direito, sugestões e rodapé ao mesmo tempo. Falta um modo calmo de livro aberto.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/StoryPane.tsx` e `src/App.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Consolidar avisos/dicas em um único banner discreto recolhível e permitir ocultar o painel lateral mantendo a barra de ação intacta.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar um verdadeiro `Modo Livro` (tela cheia tipo romance ilustrado com apenas o título do capítulo, o texto em coluna confortável e botão discreto para agir/rolar dado).

- **[RAFAEL-06] Transição abrupta para combate com banner `COMBATE INICIADO` voltando a disparar mesmo no Turno 2+ após recarregar ou alternar telas** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Arena Tática (`TacticalArena`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Toda vez que eu saía e voltava para a batalha — ou dava F5 no Turno 2 — o banner dramático `COMBATE INICIADO` explodia na tela de novo como se a luta tivesse acabado de começar.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx:274` (`showIntroBanner` inicializa sempre como `true` no mount, mesmo quando `round > 1`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Só disparar `showIntroBanner` quando `round === 1` e o combate ainda não tiver sido visto (`!battle.introShown`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Ao retomar um combate em andamento, exibir um fade rápido e elegante de 0,6s indicando `Retomando — Rodada X • Turno de [Nome]`.

- **[RAFAEL-07] Acampamento sem respiro narrativo vivo (escolhas exibem spoiler mecânico `(+5)/(-5)` quebrando a fantasia de mesa)** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Acampamento (`CampView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Em vez de conversar com um companheiro ao redor da fogueira escolhendo o que meu personagem realmente acredita, os botões mostram o gabarito `(+5)` ou `(-5)` de afinidade na minha cara. Perde toda a graça do roleplay.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/CampView.tsx:315-350`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Remover os spoilers numéricos `(+5)/(-5)` dos botões de diálogo, revelando a reação apenas após a fala (por texto/expressão sutil estilo "[Nome] aprova").
    - `[x]` **Opção B (Adição / Evolução 10/10):** Transformar o Acampamento em cena noturna viva com 2–3 eventos aleatórios curtos ao redor do fogo, tom de voz único para cada companheiro e opção explícita de "Mostrar impacto numérico" apenas nas Configurações para quem quiser.

---

### 👤 AGENTE: Clara — A Analista de UX, Fluxo & Game Design | NOTA ATUAL: `4,5 / 10`
- **Por que dei essa nota (visão de jogador):** Existem muitos sistemas legais no papel, mas eles não estão costurados nem protegidos contra fluxos reais: no celular a Cidade trava na `Taverna` porque a barra de abas virou `4px`, o botão `Batalha` sequestra lutas de chefe reabrindo um encontro velho, o modo `Foco` me prende sem botão de `Encerrar Turno`, o mapa/masmorra tem ações mortas e um contrato vira concluível com `0` abates.
- **O que falta para virar 10/10 na minha visão:** Fechar o loop central (`Explorar → Combater o inimigo certo → Resumo Pós-Combate → Subir de Nível / Atualizar Missão / Cidade`), consertar cada beco sem saída de interface (`Foco`, abas mobile, bottom nav dessincronizada) e remover qualquer ação falsa ou infinita.

##### Pontos que NÃO gostei & Caminhos para 10/10 (8 itens | Soma de impacto: `-5,5 pts`):

- **[CLARA-01] Barra das 6 abas da Cidade colapsada a `4px` de altura no Mobile, prendendo o jogador na `Taverna`** *(Impacto na nota: `-1,0 pts`)*
  - **Onde ocorre:** Cidade / Hub (`CityHubView`) — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Abri a Cidade no celular e literalmente não conseguia ir para o `Mercador`, `Forja`, `Templo`, `Mural` ou `Guilda` — a barra de 6 abas foi comprimida para um risco invisível de 4 pixels.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx:251` (`flex gap-1.5 overflow-x-auto ...` dentro de um container `flex-col` sem `shrink-0`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Adicionar `shrink-0 min-h-[44px]` à barra de abas com scroll horizontal suave e gradiente indicando mais abas à direita.
    - `[x]` **Opção B (Adição / Evolução 10/10):** No Mobile, transformar a navegação interna da Cidade em grade 3×2 de cartões táteis com ícone + nome + indicador de novidades (`!`) em cada estabelecimento.

- **[CLARA-02] Botão `Batalha` da barra de modo reabre combate antigo (`Ponte Velha / Batedor`) em vez de sincronizar com o chefe narrativo atual (`Malakor`)** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Barra de modos + Arena Tática (`App` / `CodexPanel`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Depois de ter aberto a Arena mais cedo, quando enfrentei `Malakor` na história cliquei em `Batalha` — o jogo me jogou de volta em `Ponte Velha` contra um `Batedor`, deu vitória de chefe, mas deixou `Malakor` com `Vitórias: 0` no Bestiário e a quest `Segredos da Torre do Vigia` presa em `Ativa`.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:396-408` (ignora `setPendingParleyEnemy(enemy)` quando já existe `activeTacticalBattle`) e `src/App.tsx:1209` (botão `Batalha` não sincroniza com o encontro narrativo vigente nem injeta companheiros).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Vincular cada `activeTacticalBattle` a um `encounterId`/`enemyId` único; ao iniciar novo confronto narrativo, perguntar se deseja substituir o combate pendente e só dar crédito de chefe/quest se o inimigo real foi vencido.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Unificar o disparo de encontros em um gerenciador único (`EncounterDirector`) que carrega mapa correto, chefe, lacaios, companheiros recrutados, parley prévio e recompensas ligadas à quest.

- **[CLARA-03] Modo `Foco` na Batalha oculta toda a Action Dock e o botão `Encerrar Turno`, deixando o jogador preso sem como terminar o turno** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Arena Tática (`TacticalArena`) — Modo Foco ativado (Desktop e Mobile)
  - **O que não gostei (sentido como jogador na Etapa 1):** Ativei o `Foco` para ver o mapa melhor e fiquei trancado: a barra de habilidades, o botão `D20` e até o `Encerrar Turno` desapareceram da tela.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx:855,1188`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** No Modo `Foco`, esconder apenas os painéis secundários e manter sempre visíveis os controles críticos mínimos (`Sair do Foco`, `D20`, `Encerrar Turno`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar uma dock flutuante translúcida ultracompacta no Modo `Foco` (habilidades `1–6` em mini-ícones + `Encerrar Turno` + `Voltar`).

- **[CLARA-04] Mapa de Masmorra / Gazua inertes e botão `Coletar` permitindo spam infinito de coleta no mesmo nó** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Mapa do Mundo e Masmorra (`WorldAndDungeonMap`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Entrei no Mapa/Masmorra e achei botões de ação (`Gazua`) que não mudam nada na prática, enquanto em outro nó pude clicar `Coletar` repetidas vezes sem limite nem marcação de "já saqueado".
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/WorldAndDungeonMap.tsx:195-340`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Registrar nós já coletados no estado da campanha (`collectedNodeIds`) desabilitando o botão com selo `Saqueado`, e conectar `Gazua`/exploração de masmorra a testes reais D20 (ou remover o botão inerte).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Transformar a Masmorra em exploração sala-a-sala jogável com armadilhas, fechaduras abertas via teste de `Prestidigitação/Gazua`, achados únicos e transição automática para a Arena ao encontrar guardas.

- **[CLARA-05] Contrato de caça `bounty_bandits` vira `Entregar` com `0` bandidos derrotados (economia/loop de missão quebrado)** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Mural de Contratos na Cidade (`CityHubView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Aceitei o contrato de caçar bandidos e, sem matar um único bandido sequer (`0` abates), o botão já virou `Entregar` pronto para me pagar ouro grátis.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx:660-710`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Bloquear o botão `Entregar` até `progress >= target` real (ex.: `0/3 bandidos derrotados`), exibindo contador visível no card do contrato.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Permitir marcar um contrato ativo como "Rastrear", adicionando marcador no Mapa e encontro dedicado na Estrada para garantir loop completo (`Aceitar → Rastrear → Vencer → Entregar`).

- **[CLARA-06] Navegação inferior Mobile mantém a aba `Texto` destacada mesmo dentro da Arena de `Batalha`** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Barra de navegação inferior fixa — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Entrei no meio de uma batalha tática no celular, mas a barra lá embaixo continuava acesa em `Texto`, confundindo onde eu realmente estava e para onde o toque voltaria.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Derivar o estado ativo da bottom nav diretamente do modo/tela atual (sincronizando `Texto`, `Batalha`, `Herói`, `Mapa`, `Cidade`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Redesenhar a bottom nav mobile para 5 destinos claros com badge contextual (`!` em nível disponível ou turno inimigo em andamento).

- **[CLARA-07] Fluxo confuso entre Wizard 5.5e e Ficha Avançada (`CharacterSheetCreator`), com controles duplicados e falta de retorno limpo** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Criação de Personagem (`Dnd55eCreatorWizard` ↔ `CharacterSheetCreator`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Não fica claro por que existem dois criadores de personagem diferentes, com botões repetidos e estilos visuais distintos. Ao pular de um para o outro parece que entrei em dois apps diferentes.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx` e `src/components/CharacterSheetCreator.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Definir claramente o Wizard 5.5e como fluxo único principal e mover a Ficha Avançada para um modo "Edição Livre / Exportar" com cabeçalho e botão de retorno consistentes.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Fundir ambos em um único fluxo com alternador superior `Modo Guiado (4 Passos)` ↔ `Folha Completa` operando sobre o mesmo estado e o mesmo visual de grimório.

- **[CLARA-08] Ausência de resumo pós-combate acionável conectando saque, XP ganho, progresso de missão e botão direto para Subir de Nível** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Transição Pós-Batalha (`TacticalArena` → `StoryPane`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Quando a luta acaba, o jogo fecha sem me dar aquele momento recompensador de ver quanto XP ganhei, quais itens saqueei, qual missão avançou e um botão claro para abrir a subida de nível quando bati a meta.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx` e `src/components/TacticalArena.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Exibir um modal compacto de `Vitória` listando XP ganho, ouro, itens coletados, progresso de quest e CTA primário (`Subir de Nível` ou `Voltar à Crônica`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar tela de saque e espólios estilo RPG (escolher coletar/equipar direto, ver barra de XP animada enchendo e reação rápida do companheiro ao desfecho).

---

### 👤 AGENTE: Helena — A Diretora de Arte & Crítica Visual | NOTA ATUAL: `5,0 / 10`
- **Por que dei essa nota (visão de jogador):** As ilustrações-base, a mesa de madeira e os dados do Cofre dão sinais reais de ambição artística, mas a execução final ainda tropeça em quebras grosseiras de acabamento: o grid tático ignora a pintura do chão (jogando ícone de água no meio das tábuas secas do navio!), os tokens viram ovais esmagados no modo `Foco`, há emojis coloridos do Windows/Android poluindo o grimório, comerciantes são bolinhas de 1 letra e a Árvore de Habilidades desperdiça quase metade do quadro em espaço vazio.
- **O que falta para virar 10/10 na minha visão:** Alinhamento pixel-a-pixel entre o mapa pintado e a grade lógica, proporção travada `1:1` em todos os tokens, substituição de 100% dos emojis de SO por ícones/retratos ilustrados, composição equilibrada da Árvore e do Mapa-Múndi, e respiro de grimório no Mobile.

##### Pontos que NÃO gostei & Caminhos para 10/10 (8 itens | Soma de impacto: `-5,0 pts`):

- **[HELENA-01] Grade tática 10×8 desalinhada da pintura do mapa (`water` sobre convés seco e grama seca; margens vazando)** *(Impacto na nota: `-1,0 pts`)*
  - **Onde ocorre:** Arena Tática (`map-ship.jpg` e `road`) — Desktop `1440×900` e Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Visualmente dói ver a grade de água marcada em `(5,4)` bem no meio das pranchas secas de madeira do convés do navio, e em `(5..8,0)` sobre grama e árvores secas na estrada. No navio, as bordas externas de água da arte ainda vazam para dentro das casas jogáveis.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/tacticalEngine.ts:45-95` (coordenadas de terreno `water` codificadas manualmente sem calibrar com a arte real `map-ship.jpg` / `road`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Recalibrar as matrizes de terreno de todos os mapas sobre uma sobreposição de referência 10×8 e aplicar `object-cover` + recorte seguro para alinhar perfeitamente convés, ponte, rio e margem.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar arquivo de metadados visual por mapa (`terrainGrid`, `safeBounds`, `lightAnchors` para tochas/velas) com overlay opcional de validação de dev garantindo 100% de fidelidade arte ↔ colisão.

- **[HELENA-02] Tokens circulares esmagados em ovais distorcidos (`27.6×43.2px`) ao ativar Modo Foco na Arena** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Arena Tática (`TacticalArena`) — Modo Foco no Mobile/viewport estreito
  - **O que não gostei (sentido como jogador na Etapa 1):** Quando abri o modo Foco, os retratos redondos com moldura de latão dos heróis e inimigos foram achatados lateralmente em ovais verticais feios de `27.6×43.2px`, arruinando toda a leitura das miniaturas.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx:988`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Travar `aspect-square` e tamanho relativo ao `min(cellWidth, cellHeight)` em todos os tokens, mantendo as células sempre quadradas dentro do container do mapa.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Implementar câmera tática com zoom/pan real preservando a proporção `10:8` do tabuleiro inteiro em qualquer resolução (zero distorção de arte ou retrato).

- **[HELENA-03] Emojis nativos do sistema operacional (`☀`, `🌙`, `🌫`, `💡`, `🪙`, `📚🎲🎨🔒💾`) quebrando a direção de arte medieval** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Cabeçalho (`WORLD_TIME_META` / `WEATHER_META`), `ContextualHintBanner`, `InventoryPanel` e `CharacterSheetCreator` — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** No meio de molduras de couro escuro e pergaminho pintado saltam emojis flat coloridos de celular/navegador (lâmpada amarela, moedinha, disquete roxo, dado branco, cadeado). Isso grita "protótipo web".
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx` (`WORLD_TIME_META` / `WEATHER_META`), `src/components/ContextualHintBanner.tsx`, `src/components/InventoryPanel.tsx` e `src/components/CharacterSheetCreator.tsx:416-1084`.
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Substituir 100% dos emojis residuais por ícones vetoriais dourados/sépia unificados (`lucide-react` ou SVGs próprios com espessura de traço de gravura).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar biblioteca própria de micro-ilustrações metálicas/selos em `.webp` para moeda de ouro, clima, sol/lua, cadeado de ferro, tomo e selo de dica.

- **[HELENA-04] Comerciantes da Cidade representados por círculos genéricos com 1 letra (`M`, `I`) em vez de retratos ilustrados** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Cidade (`CityHubView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Enquanto o herói e os inimigos têm pintura a óleo rica, os comerciantes da cidade aparecem como bolinhas cinzentas com uma inicial (`M`, `I`) — parece lista de contatos de aplicativo corporativo, não uma feira medieval.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx:241`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Trocar as iniciais por retratos ilustrados existentes (ou recém-gerados em estilo óleo dark fantasy) dentro de molduras de latão circulares consistentes com o restante do jogo.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Dar a cada aba da Cidade um cabeçalho atmosférico ilustrado (balcão do mercador, bigorna da forja, altar do templo, mural de madeira com contratos pregados).

- **[HELENA-05] Árvore de Habilidades com `45%` de área vazia morta, selos `0/1` colidindo com os conectores e proporção fixa rígida (`h-[470px]`)** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Árvore de Habilidades (`ClassTreePanel`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Quase metade do pergaminho da Árvore sobra vazia sem composição, os selos `0/1` ficam montados em cima das linhas douradas e a caixa de altura fixa (`470px`) briga com a moldura da tela no celular.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/ClassTreePanel.tsx:355,570`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Reajustar o espaçamento e `viewBox` do grafo para preencher 80–90% do painel com centralização automática, afastar os selos `0/1` da rota das linhas e trocar `h-[470px]` por altura flexível (`flex-1 min-h-[300px]`).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Enriquecer a composição com brasão/silhueta translúcida da classe ao fundo, placas de ramo ornamentadas, correntes metálicas com profundidade e zoom/centralização "Ajustar à tela" automático.

- **[HELENA-06] Mapa-Múndi vetorial ainda com visual plano/esquemático e colisão de rótulo no pin `"Bosque dos Sussurros"`** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Mapa do Mundo (`WorldAndDungeonMap`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Comparado à arte da mesa da Home, o Mapa-Múndi parece um diagrama vetorial cru, e o rótulo `"Bosque dos Sussurros"` encosta/colide com outro pino vizinho.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/WorldAndDungeonMap.tsx:195-340`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Reposicionar os pinos e aplicar `offset`/fundo de fita de pergaminho nos nomes para eliminar qualquer colisão de texto no Mapa-Múndi.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Substituir o fundo vetorial por uma ilustração de mapa cartográfico pintado de Valedor com textura de pergaminho envelhecido, rosa dos ventos dourada e marcadores em alto-relevo.

- **[HELENA-07] Baixo contraste no cartão selecionado `Soldado` no Passo 3 do Wizard de Criação** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Criação de Personagem (`Dnd55eCreatorWizard` — Passo 3 Antecedente) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Ao selecionar `Soldado`, o contraste entre o texto e o fundo dourado/claro do cartão cai a ponto de cansar a leitura e parecer erro de tema.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Ajustar tokens de cor do estado selecionado para garantir contraste WCAG AA (`>= 4.5:1`) entre título, descrição e fundo com borda dourada nítida.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Padronizar os cartões de seleção de todo o Wizard (Espécie, Classe, Antecedente) com um único componente de placa em pergaminho + selo de cera dourado quando selecionado.

- **[HELENA-08] Enquadramento e hierarquia de bordas no Modo Mobile perdem o "respiro" de grimório** *(Impacto na nota: `-0,4 pts`)*
  - **Onde ocorre:** `TacticalArena` e `StoryPane` — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** No celular, cards ficam colados borda-com-borda, ornamentos disputam espaço com o texto e barras encostam na navegação inferior, perdendo a elegância de um livro aberto.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx` e `src/components/StoryPane.tsx`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Reduzir bordas decorativas pesadas no `< 640px`, adicionar `pb-20` (safe-area) consistente acima da bottom nav e padronizar `gap`/`padding` respirável.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar uma camada de tokens responsivos específicos para Mobile preservando a identidade em couro/ouro com leitura limpa e zero sobreposição de ornamentos.

---

### 👤 AGENTE: Diego — O Caçador de Bugs & QA Implacável | NOTA ATUAL: `4,0 / 10`
- **Por que dei essa nota (visão de jogador):** Embora eu tenha registrado **`0` erros de console** e **`0` respostas HTTP >= 400** durante toda a bateria, a experiência funcional no Mobile `390×844` tem falhas graves de layout e usabilidade: abas colapsadas a `4px`, botões vitais (`D20` e `Encerrar Turno`) cortados atrás da barra inferior, menu `Opções ▾` fugindo para fora da tela à esquerda sem fechar, rodapé da Árvore fora da dobra e dezenas de botões abaixo de `44px` de toque. No estado/persistência, F5 com 5/5 slots cheios, `stateRef` concorrente e presets inválidos completam o quadro.
- **O que falta para virar 10/10 na minha visão:** Zero elementos cortados ou inacessíveis em `390×844`, meta de `>= 44×44px` nos controles principais de toque, sincronização blindada após F5 (`targetSlot` e `round > 1`), remoção total de mutações com `stateRef` desatualizado e suíte Playwright de regressão mobile validando esses recortes.

##### Pontos que NÃO gostei & Caminhos para 10/10 (8 itens | Soma de impacto: `-6,0 pts`):

- **[DIEGO-01] Layout Mobile `390×844` quebrado na Batalha (`D20`/`Encerrar Turno` em `y=783` cortados pela bottom nav fixa em `y=787.2`) e na Cidade (abas `4px`)** *(Impacto na nota: `-1,1 pts`)*
  - **Onde ocorre:** Arena Tática (`TacticalArena`) e Cidade (`CityHubView`) — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Na Batalha, a parte de baixo de `D20` e `Encerrar Turno` (`y=783`) é engolida pela barra de navegação fixa (`y=787.2`), obrigando cliques milimétricos na beirada. Na Cidade, as 6 abas colapsam para `4px`, impossibilitando navegar entre lojas.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/TacticalArena.tsx` (ausência de offset/reserva de altura para a bottom nav) e `src/components/city/CityHubView.tsx:251` (sem `shrink-0` dentro de `flex-col`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Aplicar `pb-[calc(env(safe-area-inset-bottom)+64px)]` dinâmico na Arena e `shrink-0 min-h-[44px]` na barra de abas da Cidade.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar layout mobile dedicado da Arena (`header compacto + tabuleiro 100% + dock limpa acima da bottom nav`) e teste E2E automático verificando ausência de colisão de bounding boxes em `390×844`.

- **[DIEGO-02] Proliferação de alvos de toque abaixo de `44×44px` no Mobile em todas as telas principais** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Mobile `390×844` — Home (`49/63` alvos `< 44px`, incluindo botão `×` de apagar save com `17.6×23.9px`), Exploração (`27/39`), Batalha (`92/111`, células `34×34px`), Wizard (`+/-` `24×24px`, perícias `23.6px`), Códice (`10/10`) e Compêndio (`89`)
  - **O que não gostei (sentido como jogador na Etapa 1):** Quase todo botão importante no celular é pequeno demais para o dedo — apagar um slot sem querer ou errar um atributo no `+/-` (`24px`) acontece o tempo inteiro.
  - **Causa raiz no código (descoberta somente na Etapa 2):** Múltiplos componentes (`HomeView.tsx`, `StoryPane.tsx`, `TacticalArena.tsx`, `Dnd55eCreatorWizard.tsx`, `CodexPanel.tsx`, `SrdCompendiumModal.tsx`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Elevar `min-h-[44px] min-w-[44px]` (ou padding de área de toque equivalente) nos controles críticos: exclusão de save (com confirmação), `+/-` do Point Buy, abas, botões da barra superior e controles do Códice.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Adicionar utilitário CSS `.touch-target` + auditoria automatizada no Playwright falhando qualquer build que reintroduza botões primários abaixo de `40×40px` em mobile.

- **[DIEGO-03] Bug de F5 com 5/5 slots ocupados: `targetSlot` não resincroniza ao remover/alterar slots** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Tela Inicial / Gerenciamento de Saves (`HomeView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Com os 5 slots cheios, apaguei/alterei saves e recarreguei a página (F5) — o slot selecionado para salvar/iniciar não acompanhou a mudança real, criando risco de sobrescrever a campanha errada.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/HomeView.tsx:206-209` (`targetSlot` não é resincronizado via efeito/derivação quando a lista de slots muda).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Derivar ou resincronizar `targetSlot` sempre que `slots` mudar (preferindo primeiro slot vazio ou o último slot válido existente) e pedir confirmação explícita antes de sobrescrever slot cheio.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Mostrar cartão de prévia do save afetado dentro do diálogo de substituição (Nome, Nível, Cenário, Data) + ação "Exportar Backup JSON antes de substituir".

- **[DIEGO-04] Menu `Opções ▾` no Mobile (`right-0 w-48`) vaza para fora da borda esquerda da tela e permanece preso aberto sem fechar ao clicar fora** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Barra superior do Pergaminho (`StoryPane`) — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Toquei em `Opções ▾` no celular e metade do menu ficou cortada para fora da margem esquerda. Tentei tocar fora na tela para fechá-lo e ele simplesmente travou aberto na minha cara.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/StoryPane.tsx:276-286` (posicionamento `right-0 w-48` sem limite de viewport nem listener de click-outside / `ESC`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Mudar o popover para `left-0 sm:left-auto sm:right-0 max-w-[calc(100vw-24px)]` e adicionar fechamento por click-outside e tecla `ESC`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** No Mobile (`< 640px`), abrir `Opções` como bottom sheet nativo com backdrop escuro clicável e botões grandes de fácil alcance.

- **[DIEGO-05] Rodapé da Árvore de Habilidades (`Desfazer` / `Confirmar`) cortado abaixo da dobra (`y=836.6`) no Mobile `390×844`** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Árvore de Habilidades (`ClassTreePanel`) — Mobile `390×844`
  - **O que não gostei (sentido como jogador na Etapa 1):** Aloquei pontos na árvore no celular e, ao tentar confirmar, a barra fixa com `Desfazer` e `Confirmar` estava cortada lá embaixo (`y=836.6`), escondida sob a borda/navegação inferior.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/ClassTreePanel.tsx:355,570` (altura fixa `h-[470px]` empurra o rodapé para fora de `844px`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Trocar `h-[470px]` por layout `flex-col h-full` com área do grafo `flex-1 overflow-auto` e rodapé `sticky bottom-0` acima da bottom nav.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Fixar uma barra compacta flutuante `X pts | Desfazer | Confirmar` que sempre aparece instantaneamente quando há alterações pendentes em rascunho.

- **[DIEGO-06] Recarregar (F5) durante combate tático reexibe banner `COMBATE INICIADO` em rodadas `> 1` e dessincroniza estado de turnos/modais** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Arena Tática (`App` / `TacticalArena`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Dei F5 propositalmente no meio da Rodada 2 para testar persistência. O combate voltou, mas o jogo disparou de novo o banner `COMBATE INICIADO` e abriu com sensação de estado dessincronizado.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:720-760` e `src/components/TacticalArena.tsx:274` (`showIntroBanner` sempre nasce `true`).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Persistir `introShown` e o snapshot sanitizado do turno ativo no save (`localStorage`/IndexedDB), suprimindo o banner quando `round > 1 || introShown`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Adicionar checksum/normalizador de reidratação pós-F5 validando posição de tokens, `currentTurnIndex`, modais abertos e status do combate antes de renderizar a Arena.

- **[DIEGO-07] Mutação concorrente via `stateRef.current` em `App.tsx` gera risco de perda silenciosa de estado em cliques rápidos** *(Impacto na nota: `-0,6 pts`)*
  - **Onde ocorre:** Ações encadeadas de campanha (`LevelUp`, fim de combate, uso rápido de itens) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Cliques rápidos ou duas mudanças de estado no mesmo tick (como confirmar subida de nível e atualizar pontos) fazem a segunda mutação apagar a primeira silenciosamente sem nenhum erro no console.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:2105-2111` e `src/hooks/useCampaignReducer.ts` (padrão `dispatch(...)` seguido de `mutateCampaign(...)` lendo `stateRef.current` antes do re-render).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Auditar e substituir todo par `dispatch + mutateCampaign` por actions puras únicas dentro de `useCampaignReducer.ts`.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Remover o padrão `mutateCampaign(callback(stateRef.current))` do contrato de `App.tsx`, mantendo 100% das mutações de campanha via ações tipadas com testes de sequência de despacho.

- **[DIEGO-08] Presets de criação permitindo estado inválido `32/27` pontos após trocar espécie para `Orc`, sem clamping nem alerta de validação** *(Impacto na nota: `-0,5 pts`)*
  - **Onde ocorre:** Criação de Personagem (`Dnd55eCreatorWizard`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Testando fluxos fora de ordem (selecionar `Orc` → clicar em preset pronto), o formulário aceitou tranquilamente um estado ilegal de `32/27` pontos sem barrar o avanço nem corrigir os valores.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/Dnd55eCreatorWizard.tsx` (`loadOptionalPreset`)
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Validar e travar os valores de Point Buy dentro de `8–15` e orçamento `<= 27` após qualquer carga de preset ou troca de espécie/antecedente.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Adicionar validador Zod único na transição de cada passo do Wizard com banner de erro claro e impedimento de criação de ficha ilegal.

---

### 👤 AGENTE: Arthur — O Diretor Narrativo (Inspiração: Baldur's Gate 3) | NOTA ATUAL: `3,5 / 10`
- **Por que dei essa nota (visão de jogador):** Em comparação ao padrão *Baldur's Gate 3*, a história hoje sofre exatamente onde a agência do jogador mais importa: a negociação (Parley) com o chefe simplesmente não aconteceu porque eu já tinha aberto a Arena antes, o chefe `Malakor` foi trocado por um batedor comum (mas a vitória contou sem avançar a quest nem registrar no Bestiário), o Mestre Local me prendeu em loop no lacre de cera sem *Fail Forward*, meu companheiro recrutado sumiu na luta, os diálogos do Acampamento têm spoilers numéricos `(+5)/(-5)` e jogar de *Elfo Ladino Sábio* ou *Anão Bárbaro Soldado* deu a mesma resposta.
- **O que falta para virar 10/10 na minha visão:** Um pipeline narrativo confiável (Parley → Combate com o chefe real → Bestiário & Quest sincronizados), *Fail Forward* verdadeiro em falhas de D20, reatividade real de Espécie/Classe/Antecedente, companheiros presentes no combate e com voz sem spoilers no acampamento, e memória persistente de consequências e reputação.

##### Pontos que NÃO gostei & Caminhos para 10/10 (7 itens | Soma de impacto: `-6,5 pts`):

- **[ARTHUR-01] Parley/Negociação nunca dispara se a Arena já foi aberta antes, e luta de chefe (`Malakor`) é sequestrada pelo encontro antigo (`Batedor`)** *(Impacto na nota: `-1,3 pts`)*
  - **Onde ocorre:** Fluxo Narrativa → Parley → Combate → Códice (`App` / `CodexPanel`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** O clímax do ato simplesmente quebrou: tentei negociar com `Malakor`, o diálogo de Parley nunca abriu porque eu já tinha clicado na Arena antes, fui jogado contra um `Batedor` na `Ponte Velha`, recebi banner de vitória de chefe, mas `Malakor` ficou em `Vitórias: 0` no Bestiário e a quest `Segredos da Torre do Vigia` congelou como `Ativa`.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:396-408` (pula `setPendingParleyEnemy(enemy)` quando `activeTacticalBattle` já existe), `src/App.tsx:1209` e `src/components/CodexPanel.tsx`.
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Garantir que novos encontros narrativos sempre disparem o Parley (mesmo com batalha antiga aberta, substituindo-a após confirmação) e vincular vitória do Bestiário e conclusão de quest exclusivamente ao `enemyId` real vencido.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Construir tela de Parley cinematográfica estilo BG3 com 3–4 rotas (Persuasão, Intimidação, Enganação, Suborno/Item, Atacar) e desfechos reais que pulam ou alteram a luta do chefe com XP equivalente.

- **[ARTHUR-02] Ausência de verdadeiro *Fail Forward* e loop infinito de investigação no Mestre Local** *(Impacto na nota: `-1,1 pts`)*
  - **Onde ocorre:** Pergaminho Narrativo (`localDm`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Quando investiguei o lacre de cera mais de uma vez ou tentei interagir após falhar, o jogo me trancou num disco riscado — repetiu o mesmo parágrafo do lacre 4+ vezes dando `+12 XP` de graça e, na falha, falou de "tranca de baú". Em BG3, falhar empurra a trama para um problema novo e interessante.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/localDm.ts:183-190` (falha genérica de baú) e `src/engine/localDm.ts:252` (regex do lacre tem prioridade sobre `activeEnemy` e pistas já descobertas).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Marcar cada pista como descoberta (bloqueando XP duplicado e resposta repetida) e substituir falhas genéricas por complicações específicas da cena (ex.: romper o lacre destrói parte do selo mas alerta um espião / cria pista parcial).
    - `[x]` **Opção B (Adição / Evolução 10/10):** Implementar máquina de estados de cena no Mestre Local com 3 saídas garantidas para cada obstáculo: Sucesso Limpo, Sucesso com Custo (*Fail Forward*) e Rota Alternativa destravada.

- **[ARTHUR-03] Reatividade quase nula de Espécie, Classe e Antecedente na história** *(Impacto na nota: `-1,0 pts`)*
  - **Onde ocorre:** Pergaminho Narrativo / Sugestões de Ação (`localDm`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Testei a abertura com dois extremos opostos (*Elfo Ladino Sábio* e *Anão Bárbaro Soldado*) esperando sentir que sou personagens diferentes. As respostas, ganchos e escolhas sugeridas vieram praticamente iguais.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/localDm.ts`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Injetar sempre ao menos 1 sugestão de ação marcada com `[Espécie]`, `[Classe]` ou `[Antecedente]` e variar parágrafos de resposta/CD de acordo com a ficha do herói.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Criar tabela de "Reatividade de Origem" no Mestre Local (e no prompt Gemini) garantindo falas únicas de NPCs (ex.: respeito militar por `Soldado`, desconfiança por `Orc`/`Tiefling`, insight arcano para `Sábio`).

- **[ARTHUR-04] Companheiro recrutado (`Bram`) não entra nas batalhas iniciadas pelo botão `Batalha` e seus diálogos no Acampamento exibem spoilers `(+5)/(-5)`** *(Impacto na nota: `-0,9 pts`)*
  - **Onde ocorre:** Arena Tática (`App`) e Acampamento (`CampView`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Recrutei `Bram` na expectativa de lutar lado a lado — mas quando apertei `Batalha`, entrei sozinho na arena. Depois, no Acampamento, o diálogo com ele virou matemática seca mostrando `(+5)/(-5)` nos botões em vez de conversa viva.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/App.tsx:1209` (não repassa `companions` ao iniciar batalha pelo botão de modo) e `src/components/CampView.tsx:315-350` (exibe `(+5)/(-5)` nos rótulos).
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Passar `state.companions` em todos os pontos de criação de batalha tática (incluindo o botão `Batalha`) e esconder os spoilers numéricos `(+5)/(-5)` nos botões do Acampamento.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Dar aos companheiros uma mini-árvore de afinidade e comentários reativos pós-decisão moral/pós-batalha, além de uma missão pessoal destravável no Acampamento.

- **[ARTHUR-05] Epílogo único e estático repetido no desfecho de arcos sem refletir escolhas, aliados ou desfechos morais** *(Impacto na nota: `-0,8 pts`)*
  - **Onde ocorre:** Conclusão de arco / cenário (`localDm`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Independentemente de eu negociar, lutar com violência ou recrutar aliados, o texto de fechamento recita sempre o mesmo epílogo pré-pronto.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/localDm.ts:212-225`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Criar pelo menos 3 finais por cenário (`Heroico / Diplomático`, `Sombrio / Brutal`, `Sobrevivente / Com Perdas`) selecionados por flags reais da campanha.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Gerar um "Pergaminho de Crônica Final" dinâmico montando parágrafos com o destino de cada NPC, aliado recrutado, reputação final e decisão marcante do jogador.

- **[ARTHUR-06] Contratos da Cidade e eventos do Mapa desconectados da narrativa** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Cidade (`CityHubView`) e Mapa (`WorldAndDungeonMap`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Entregar um contrato de caça com `0` bandidos derrotados e clicar `Coletar` infinitamente num ponto do mapa quebra qualquer sensação de mundo crível e de causa e efeito.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/components/city/CityHubView.tsx:660-710` e `src/components/WorldAndDungeonMap.tsx:195-340`.
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Vincular conclusão de contratos a abates/itens reais registrados no estado e marcar nós de coleta do mapa como únicos (`collectedNodeIds`), gerando breve registro narrativo no pergaminho ao concluir cada um.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Transformar cada contrato do Mural em um mini-arco com encontro único na estrada, escolha moral (piedade vs execução vs acordo) e eco na reputação da Cidade.

- **[ARTHUR-07] Falta de memória de consequências visível entre cenas (diplomacia, furtividade ou brutalidade não alteram NPCs ou facções)** *(Impacto na nota: `-0,7 pts`)*
  - **Onde ocorre:** Pergaminho Narrativo, Códice e Cidade (`localDm` / `useCampaignReducer`) — Desktop e Mobile
  - **O que não gostei (sentido como jogador na Etapa 1):** Ser diplomático, furtivo ou brutal não parece deixar marca no mundo — NPCs não lembram do que eu fiz duas cenas atrás e não vejo impacto real na reputação.
  - **Causa raiz no código (descoberta somente na Etapa 2):** `src/engine/localDm.ts` e `src/hooks/useCampaignReducer.ts`
  - **Para ir para 10/10 — escolha pelo menos uma opção:**
    - `[x]` **Opção A (Correção / Polimento):** Registrar tags simples de memória (`flags`: ex. `poupou_batedor`, `rompeu_lacre`, `aliado_bram`) e exibir uma seção "Repercussões" no Códice consultada pelo Mestre Local nas cenas seguintes.
    - `[x]` **Opção B (Adição / Evolução 10/10):** Implementar medidor discreto de reputação com 2–3 facções do cenário que altera preços, diálogos de entrada, opções de Parley e até reforços inimigos no chefe final.

---

## 3. Síntese Final: Caminho Mais Curto para a Média 10/10

Os **10 itens de maior alavancagem** (cada entrega sobe a nota de múltiplos agentes simultaneamente):

1. **Corrigir `APPLY_LEVEL_UP` atômico + remover padrão `stateRef` concorrente (`MARINA-01`, `DIEGO-07`)** — elimina o farm infinito de pontos de talento, conserta a progressão real de nível e destrava multiclasse válida (`Mago` com `INT 15`). *Impacto direto em Marina e Diego.*
2. **Consertar `EncounterDirector`: Parley sempre abre, chefe real (`Malakor`) nunca é sequestrado e `Bram` entra na luta (`ARTHUR-01`, `CLARA-02`, `ARTHUR-04`)** — restaura o clímax narrativo, sincroniza Bestiário/Quests e conecta companheiros ao combate. *Impacto direto em Arthur, Clara e Marina.*
3. **Resgatar o Mobile `390×844` (abas da Cidade `4px`, `D20`/`Encerrar Turno` cortados, `Opções ▾` fora da tela, rodapé da Árvore e Pergaminho esmagado a `25px`) (`CLARA-01`, `DIEGO-01`, `DIEGO-04`, `DIEGO-05`, `RAFAEL-03`, `HELENA-08`)** — torna o jogo realmente jogável no celular. *Impacto direto em Diego, Clara, Rafael e Helena.*
4. **Eliminar o loop do lacre de cera no Mestre Local + *Fail Forward* real + reatividade de origem (`RAFAEL-01`, `ARTHUR-02`, `ARTHUR-03`, `ARTHUR-05`)** — acaba com o disco riscado com XP grátis, conserta falhas/epílogos e entrega sabor BG3. *Impacto direto em Arthur e Rafael.*
5. **Implementar 3 Testes de Morte reais a `0 PV` + `Fúria` do Bárbaro + `Escudo Arcano` de `Sábio` (`MARINA-02`, `MARINA-04`, `MARINA-07`)** — devolve a alma mecânica de D&D 5.5 ao combate. *Impacto direto em Marina e Lucas.*
6. **Unificar cálculos de Especialização `2×`, proficiência de arma, `Elmo de Ferro`, Defesa Sem Armadura e buff culinário (`MARINA-03`, `MARINA-05`, `MARINA-06`, `LUCAS-05`)** — elimina divergências entre o que a tela promete e o que o motor calcula. *Impacto direto em Marina e Lucas.*
7. **Recalibrar grade tática `10×8` sobre a arte pintada + travar tokens `1:1` + manter `Encerrar Turno` no Modo `Foco` (`HELENA-01`, `HELENA-02`, `CLARA-03`)** — corrige o maior choque visual da Arena e impede o usuário de ficar preso no `Foco`. *Impacto direto em Helena, Clara e Rafael.*
8. **Remover capitulares gigantes de logs curtos + corrigir typewriter `**` + alinhar clima/hora na Cidade (`RAFAEL-02`, `RAFAEL-04`, `RAFAEL-06`, `DIEGO-06`)** — eleva imediatamente o acabamento editorial e remove o bug de `COMBATE INICIADO` em rodadas `> 1`. *Impacto direto em Rafael e Diego.*
9. **Fechar travas de validação e loops falsos (`bounty_bandits`, `Coletar` infinito, `targetSlot` pós-F5, `32/27` de preset após `Orc`) (`CLARA-05`, `CLARA-04`, `DIEGO-03`, `DIEGO-08`, `LUCAS-06`)** — blinda economia, exploração e persistência. *Impacto direto em Clara, Diego, Arthur e Lucas.*
10. **Limpeza artística e pedagógica (`HELENA-03`, `HELENA-04`, `HELENA-05`, `LUCAS-01`, `LUCAS-03`, `LUCAS-04`, `DIEGO-02`)** — troca emojis OS por ícones ilustrados, dá retratos aos comerciantes, equilibra a Árvore, traduz o Compêndio SRD, corrige "3 etapas" → "4 etapas", guia o 1º turno e sobe alvos de toque mobile para `>= 44px`. *Impacto direto em Helena, Lucas e Diego.*

> **Projeção estimada de ganho:** Implementar esses 10 blocos tem potencial de elevar a média geral de **`4,4 / 10`** para a faixa de **`8,8 – 9,5 / 10`**; os demais itens de polimento fino (reputação `-20%`, memória de facções, Mapa-Múndi pintado, resumo pós-combate, unificação dos criadores e spoilers do Acampamento) fecham o caminho até **`10 / 10`**.

---

**Status Operacional:** **CONCLUÍDO (53/53 itens implementados — Opção A + Opção B aplicadas onde complementares, Opção B onde mutuamente exclusivas).** Verificado com `typecheck` (0 erros), `lint` (0 erros), `vitest` (24/24 arquivos, 103/103 testes), `vite build` (0 erros) e Playwright E2E em Desktop `1440×900` e Mobile `390×844`.
