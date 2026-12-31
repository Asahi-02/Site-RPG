# Crônicas D20 — RPG Medieval Solo (v3.0)

Um Mestre de RPG solo em Português Brasileiro com **Tabuleiro Tático Top-Down (10×8)**, **Estúdio Visual de Personagem (Paper-Doll vivo)**, **Árvores de Classe com 16 Subclasses**, **Dados 3D (D4–D20)**, **Acampamento**, **Hub de Cidade/Forja**, **Meta-Progressão com Desbloqueio de Skins**, **PWA Offline** e integração opcional com **Google Gemini**.

## Scripts Principais
- `npm run dev` — Inicia o servidor local em `http://127.0.0.1:3000/` (no Windows use `npm.cmd run dev` ou `iniciar.bat`).
- `npm run typecheck` — Checagem estrita de TypeScript (`tsc --noEmit`).
- `npm run lint` — ESLint em todo o projeto.
- `npm test` — Testes unitários e de integração com Vitest + Testing Library.
- `npm run test:e2e` — Testes ponta a ponta com Playwright (quando configurado).
- `npm run build` — Build web padrão com code-splitting (`dist/`).
- `npm run build:singlefile` — Build single-file opcional (`SINGLEFILE=true`).

## Modos de Jogo
1. **Exploração (Pergaminho)** — Narrativa livre, tons emocionais, reputação, rumores, livros legíveis e enigmas rúnicos.
2. **Batalha Tática (Top-Down)** — Arena 10×8 em 6 biomas com cobertura, linha de visão, flanqueamento, AoE, combos elementais, IA inimiga por papel e chefes multifase.
3. **Acampamento** — Fogueira, descanso curto/longo, culinária, vigia noturna, companheiros, pets, montarias, baú e Espelho do Aventureiro.
4. **Cidade & Economia** — Taverna (*Dados do Rei*), Ferreiro/Runas/Desmontar, Alquimista, Contratos & Facções, Templo/Respec e Banco.

## Atalhos de Teclado
- `Ctrl + K` — Paleta de Comandos Global
- `ESC` — Grimório Central / Pausa
- `Ctrl + Enter` — Enviar ação do pergaminho
- `R` — Rolar D20 rápido
- `M` — Abrir Mapa-Múndi / Masmorra
- `I` — Focar Inventário
- `1 – 6` — Acionar habilidades da Action Dock
- `Shift + /` — Manual & lista de atalhos
- `Shift + P` — Modo Foto na Arena Tática

## Deploy (GitHub Pages)
O repositório já inclui `.github/workflows/deploy.yml` e `base: './'` no `vite.config.ts`.
Em **Settings → Pages → Build and deployment → Source**, selecione **GitHub Actions** e execute o workflow (`Run workflow`).

Consulte [ARCHITECTURE.md](./ARCHITECTURE.md) para o mapa completo da arquitetura.
