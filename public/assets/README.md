# Assets Visuais — Crônicas D20

Todos os assets reais do jogo ficam aqui e são copiados para `dist/assets/` pelo build padrão do Vite (`npm run build`).

## Organização
- **`backgrounds/`** — Fundos ilustrados da Home e de cada cenário (Valedor, Névoa Rubra, Porto dos Corsários, Cidadela, Catacumbas, Ignis, Abismo do Eclipse).
- **`portraits/`** — Retratos pintados de raças/classes, companheiros, NPCs e inimigos/chefes.
- **`arena/`** — Mapas/terrenos top-down pintados por bioma, obstáculos e elementos de iluminação.
- **`icons/`** — Ícones ilustrados de habilidades, itens, relíquias e skins de dado.
- **`ui-frames/`** — Molduras ornamentadas, cantoneiras medievais, selos de cera, correntes metálicas e cadeados.
- **`textures/`** — Texturas reais de couro escuro, pergaminho envelhecido, pedra e metal escovado/latão.

## Regra para GitHub Pages (`/Site-RPG/`)
Nunca use caminhos absolutos como `/assets/foo.webp`. Use sempre:

```ts
`${import.meta.env.BASE_URL}assets/foo.webp`
```

Isso garante que os assets funcionem tanto localmente (`http://127.0.0.1:3000/`) quanto no GitHub Pages (`https://asahi-02.github.io/Site-RPG/`).
