---
name: rpg-art-director
description: >-
  Direção de arte obrigatória para o Crônicas D20. Proíbe UI genérica, exige assets ilustrados reais em public/assets/, leitura prévia de visual-references/ e prova visual no navegador após cada tela.
---

# Direção de Arte — Crônicas D20 (`rpg-art-director`)

Esta skill define padrões visuais **inegociáveis** para qualquer alteração de interface, ilustração, layout, tema ou asset no **Crônicas D20**.

## 1. Zero UI Genérica (Proibições Absolutas)
- **Proibido fundos lisos ou listras sutis de CSS** tentando fingir textura medieval. Toda superfície principal deve usar textura real (couro escuro, pergaminho envelhecido, pedra, metal escovado/latão antigo).
- **Proibido caixas planas `1px solid`** sem profundidade, chanfro, sombra interna ou cantoneiras ornamentadas.
- **Proibido avatares, cenários ou itens em SVG wireframe/cartoon simplório** (rosto de bolinhas, linhas finas de 3 traços, polígonos chapados sem luz/sombra).
- **Proibido emojis coloridos do sistema operacional** (`🔥`, `🌲`, `👺`, `💣`, `💎`, `🔒`, `⚔`, `🧪`, `🚪`, `🕯`) dentro da UI medieval, do mapa tático ou dos modais. Substitua por ícones ilustrados ou glifos vetoriais estilizados em latão/ouro monocromático.
- **Proibido scrollbars brancas nativas do navegador.** Todo container rolável (`overflow-auto` / `overflow-scroll`) deve ter scrollbar customizada escura/latão (`::-webkit-scrollbar` e `scrollbar-color`).
- **Proibido `<select>`, `<input type="checkbox">` e `<input type="range">` sem tema.** Controles nativos devem receber estilização medieval coerente com o grimório.
- **Proibido duplicação ou empilhamento confuso de UI:** nunca exiba dois wizards concorrentes na Home nem duas Action Docks empilhadas no rodapé do combate.

## 2. Assets Reais Obrigatórios em `public/assets/`
Todos os recursos visuais de verdade devem viver otimizados (`.webp` / `.png`) dentro de `public/assets/`:

- `public/assets/textures/` — texturas tileáveis/de fundo: couro escuro, pergaminho envelhecido com granulação, metal escovado/latão antigo, pedra de masmorra.
- `public/assets/backgrounds/` — ilustrações atmosféricas da Home e de cada cenário (Estrada Real de Valedor, Taverna da Névoa Rubra, Porto dos Corsários, Cidadela Sem Estrelas, Catacumbas do Rei Sem Coroa, Tesouro de Ignis, Abismo do Eclipse).
- `public/assets/portraits/` — retratos pintados de raças/classes, aliados, NPCs e chefes/inimigos.
- `public/assets/arena/` — mapas/terrenos top-down pintados por bioma, obstáculos com sombra projetada, props e tokens com molduras metálicas.
- `public/assets/icons/` — ícones ilustrados de habilidades, armas, armaduras, poções, relíquias e skins de dado.
- `public/assets/ui-frames/` — cantoneiras medievais, molduras ornamentadas, selos de cera, correntes metálicas e cadeados reais.

### Regra Obrigatória de Caminhos para GitHub Pages
Como o build usa `base: './'` (publicado em `/Site-RPG/`), **NUNCA** referencie assets com caminho absoluto `/assets/...`. Use **sempre**:

```ts
const assetUrl = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`;
```

E verifique que o workflow `.github/workflows/deploy.yml` continue usando `npm run build` (build web padrão, **nunca** `build:singlefile`).

## 3. Leitura Obrigatória de `visual-references/`
Antes de planejar, gerar assets ou modificar qualquer tela:
1. Liste os arquivos em `visual-references/` (`01-home`, `02-criacao-personagem`, `03-arena-batalha`, `04-arvore-habilidades`, `05-itens-e-dados`).
2. Inspecione **todas** as imagens presentes via `read_file` para respeitar paleta, iluminação, composição, tipografia e peso dos materiais.
3. Mantenha consistência de paleta e direção artística entre todas as telas (couro escuro `#1b120b`, pergaminho `#f4e8cc` somente onde fizer sentido orgânico, ouro/latão `#cfa246`, tipografia `Cinzel` / `Cinzel Decorative` / `EB Garamond`).

## 4. Layout Profissional de Jogo
- **Árvore de Habilidades** deve abrir em viewport amplo/modal dedicado (`fixed inset-0` ou tela cheia dentro do grimório) com respiro real para os galhos dourados, correntes, cadeados e barra inferior `Desfazer`/`Confirmar` visíveis sem scroll lateral forçado.
- **Arena Tática Top-Down** deve ter altura utilizável real no modo padrão (`Split` e `Mapa`), com Action Dock **única** e sem duplicar o botão `D20` ou os slots `1–6`.
- **Zero banners flutuantes cobrindo navegação**: avisos de capítulo ou início de combate devem respeitar área segura sem bloquear botões de modo, painel ou grid.
- **Contraste e hierarquia**: evite blocos claros abruptos (`#efe5cc`) jogados dentro de telas escuras sem transição/moldura de pergaminho orgânica.

## 5. Prova Visual Obrigatória (Verification Gate)
Nenhuma tela está "pronta" só porque `npm run build` passou. Após reconstruir cada tela:
1. Rode o app localmente (`http://127.0.0.1:3000/`).
2. Abra a tela no navegador real em desktop (`1280x800`) e verifique responsividade mobile (`390x844` quando aplicável).
3. Confirme **`0` erros de console**, **`0` 404 de assets** e que as imagens `<img>` / `background-image` realmente carregaram (`naturalWidth > 0`).
4. Capture screenshot real, inspecione a imagem diretamente e valide:
   - Diferença visual gritante em relação ao protótipo plano anterior;
   - Ausência de emojis do SO, scrollbars brancas e controles nativos fora de tema;
   - Ausência de cortes, sobreposições e barras duplicadas.
5. Só entregue ao usuário após a verificação visual passar com evidência real.
