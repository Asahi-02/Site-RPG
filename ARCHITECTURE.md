# Arquitetura — Crônicas D20 (v3.0)

## Visão Geral
**Crônicas D20** é um RPG medieval solo 100% em Português Brasileiro construído com **React 19**, **TypeScript**, **Vite 6**, **Tailwind CSS v4** e **Zod**, com suporte completo offline (Mestre Local + PWA Service Worker) e integração opcional ao **Google Gemini** via header seguro `x-goog-api-key` ou proxy backend.

## Estrutura de Pastas (`src/`)
- `src/types/` — Contratos fortes (`rpg.ts`, `expansion.ts`).
- `src/data/` — Catálogos estáticos e regras:
  - `items.ts`, `presets.ts` (8 arquétipos, 8 cenários incl. Endgame `eclipse`, 10 skins de dado).
  - `classTrees.ts` (8 árvores de talentos, 16 subclasses, recursos únicos por classe).
  - `scenariosMeta.ts` (progressão 1★–7★, modificadores de dificuldade, mapa de desbloqueio de skins).
  - `crafting.ts` (materiais, conjuntos, runas, receitas de forja/alquimia/culinária, munições, afixos).
  - `worldContent.ts` (companheiros, pets, montarias, facções, contratos, livros legíveis, rumores, enigma visual).
  - `achievements.ts` (32 conquistas, glossário, dicas de transição, manual, changelog).
- `src/engine/` — Motores puros sem acoplamento React:
  - `tacticalEngine.ts` (grid 10×8, 6 biomas, BFS de movimento, LoS/cobertura, flanqueamento, AoE, combos elementais, IA por papel, chefes multifase).
  - `dice3d.ts` (renderizador 3D Canvas para D4, D6, D8, D10, D12 e D20).
  - `dm.ts` (Oráculo Gemini com AbortController 25s, validação Zod e Mestre Local em máquina de estados).
  - `metaProgression.ts` (perfil global persistente, desbloqueio progressivo de skins/títulos/molduras, código `CD20-...`, export/import).
  - `indexedDb.ts` (persistência assíncrona resiliente com fallback em `localStorage`).
  - `audio.ts`, `ambient.ts`, `adaptiveAudio.ts` (AudioContext singleton, SFX distintos, camadas ambiente e trilha adaptativa por modo).
  - `migrations.ts`, `storage.ts`, `characterSheets.ts`.
- `src/hooks/` — `useCampaignReducer.ts` (reducer puro com fila de efeitos fora do StrictMode) e `useSettings.ts` (tema, áudio, acessibilidade).
- `src/components/` — Interface modular por domínio:
  - `layout/`: `CompactHeader`, `HeroMiniHud`, `ActionDock`, `PauseGrimoireModal`, `CommandPaletteModal`, `ContextMenu`.
  - `character/`: `CharacterAvatarRenderer` (Paper-Doll SVG reativo) e `CharacterStudio`.
  - `tactical/`: `TacticalArena` e `TrainingArenaModal`.
  - `camp/`: `CampView` (fogueira, culinária, companheiros, pets, montarias, baú, espelho).
  - `city/`: `CityHubView` (taverna + Dados do Rei, ferreiro/runas, alquimia, contratos/facções, templo/banco).
  - `exploration/`: `WorldAndDungeonMap` (Mapa-Múndi com Fog of War, masmorra em salas e minigame de gazua).
  - `meta/`: `DiceVaultModal`, `SkinUnlockModal`, `AchievementsModal`, `RunRecapModal`.
  - `help/`: `PlayablePrologueModal`, `SpotlightTour`, `AdventurerManualModal`.
  - `narrative/`: `NarrativePanelExtras` (tons emocionais, reputação, rumores, livros legíveis e enigma rúnico).
  - `vfx/`: `AtmosphericOverlay` (partículas climáticas, banner de chefe/capítulo, vinheta de PV baixo, pilar de Level Up).

## Meta-Progressão & Segurança
- **Skins de Dado:** O jogador inicia **apenas com `obsidian` (Obsidiana Clássica)**. Cada cenário vencido desbloqueia uma nova skin, e o cenário Endgame (`eclipse`, liberado após 3 vitórias) concede `celestial`.
- **Segurança:** Zero uso de `dangerouslySetInnerHTML` em código de produção; chaves Gemini enviadas exclusivamente no header `x-goog-api-key` com opção `sessionStorage`.
- **PWA Offline:** `public/manifest.webmanifest` + `public/sw.js` registrados apenas em produção sobre HTTP/HTTPS.
