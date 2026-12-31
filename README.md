# Crônicas D20 — RPG Medieval Solo

Aplicação web em **React 19 + Vite 6 + Tailwind CSS v4 + TypeScript** para campanhas solo de RPG medieval estilo D&D 5e / Fablia em Português Brasileiro.

## Arquitetura

- `src/types/rpg.ts` — Contratos TypeScript fortes (`CampaignState`, `Hero`, `InventoryItem`, `SkillCheck`, `DMResponse`, `Enemy`, `Quest`, `NPC`, `Settings`).
- `src/data/` — Catálogo de itens, raridades, slots, 8 arquétipos prontos, 7 cenários (+ criação livre), 7 skins de dados e fábrica de campanhas.
- `src/engine/` — Motor 3D de poliedros (`dice3d.ts` — D4 a D20), áudio procedural (`audio.ts`) e ambiente sintetizado (`ambient.ts`), cliente Gemini + validação Zod (`dm.ts`, `dmSchema.ts`), Mestre Local com máquina de estados (`localDm.ts`), migração de saves (`migrations.ts`) e persistência multi-slot (`storage.ts`).
- `src/hooks/` — `useCampaignReducer.ts` (reducer puro + fila de efeitos colaterais compatível com StrictMode) e `useSettings.ts`.
- `src/components/` — Interface medieval completa: `HomeView`, `StoryPane`, `HeroPanel`, `InventoryPanel` (`EquipmentGrid`, `ItemInspector`, `BackpackGrid`, `ArmoryDrawer`), `CodexPanel`, `DiceCinemaModal`, `MerchantModal`, `KingdomMapModal`, `SettingsModal`, `FallenHeroModal`, `LevelUpModal`, `BackpackFullModal`, `OnboardingModal`, ícones SVG React puros e `<Modal>` acessível.
- `server/` e `api/` — Exemplos opcionais de proxy backend (Node/Cloud Run e Vercel Function) para manter `GEMINI_API_KEY` fora do cliente.

## Scripts

```bash
npm run dev              # Servidor local em http://127.0.0.1:3000 (abre o navegador automaticamente)
npm run build            # Build web padrão com code-splitting cacheável (base: './')
npm run build:singlefile # Build autocontido em um único dist/index.html
npm run preview          # Pré-visualização do build em http://127.0.0.1:4173
npm run typecheck        # Verificação TypeScript estrita
npm run lint             # ESLint (incluindo react-hooks)
npm run format           # Formatação com Prettier
npm run test             # Testes unitários e de componentes (Vitest + RTL)
```

### Windows (PowerShell / Duplo Clique)

- Se o PowerShell bloquear `npm` por ExecutionPolicy, use **`npm.cmd run dev`** ou execute **`iniciar.bat`**.
- O servidor usa a porta **`3000`** (`http://127.0.0.1:3000/`) para evitar o erro `EACCES` comum na porta `5173` no Windows.

## Publicação no GitHub Pages

O repositório inclui `.github/workflows/deploy.yml` e `base: './'` no `vite.config.ts`. Após enviar a branch `main` para o GitHub:

1. Acesse **Settings → Pages** no repositório.
2. Em **Source**, selecione **GitHub Actions**.
3. O site será publicado automaticamente em `https://<usuario>.github.io/<repositorio>/`.

## Variáveis de Ambiente

| Variável | Onde | Descrição |
| --- | --- | --- |
| `SINGLEFILE` | Build (`vite.config.ts`) | Quando `'true'`, empacota JS e CSS em um único `dist/index.html`. |
| `GEMINI_API_KEY` | Backend opcional (`server/` / `api/`) | Chave do Google Gemini mantida no servidor quando o modo proxy é utilizado. |

## Controles e Atalhos

- `Ctrl + Enter` — Enviar ação no pergaminho.
- `R` — Abrir rolagem rápida D20 (fora de inputs/modais).
- `M` — Abrir Mapa do Reino (fora de inputs/modais).
- `I` — Focar aba/seção de Inventário (fora de inputs/modais).
- `Enter` / `Espaço` — Pular animação ou avançar após o veredito na Câmara D20.
- `Esc` — Fechar modais e rolagens livres.

## Nota sobre a versão legada

O diretório legado `fablia-rpg/` (protótipo anterior em Vanilla HTML/CSS/JS) não é editado nem faz parte deste repositório canônico. Caso ainda exista em backups antigos, mantenha-o arquivado fora de `cronicas-d20/`.
