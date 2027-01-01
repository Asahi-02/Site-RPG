# Referência Textual Oficial — System Reference Document 5.2 (SRD 5.2)

Esta pasta abriga a **fonte única da verdade oficial** usada pelo motor de regras D&D 5.5 / SRD 5.2 do **Crônicas D20**:

- `SRD_CC_v5.2.pdf` — cópia íntegra permanente do documento original (361 páginas).
- `01_playing_and_creation.{json,md}` — págs. 5–27 (Playing the Game, Character Creation, XP 1–20, Multiclassing, Trinkets d100).
- `02_classes_subclasses.{json,md}` — págs. 28–82 (12 Classes, 12 Subclasses, tabelas 1–20, 10 Metamagic Options, 27 Eldritch Invocations, 8 Listas de Magias).
- `03_origins_and_feats.{json,md}` — págs. 83–88 (4 Antecedentes, 9 Espécies com linhagens/legados/ancestralidades e todos os Talentos).
- `04_equipment.{json,md}` — págs. 89–103 (Moedas, 38 Armas + propriedades + 8 Maestrias, 12 Armaduras + Escudo, 17 Ferramentas de Artesão + 7 Outras Ferramentas, Equipamento de Aventura, Montarias/Veículos, Serviços, Crafting).
- `05_spells_complete.{json,md}` — págs. 104–175 (Regras de Conjuração + todas as magias A–Z + 4 stat blocks de invocação).
- `06_rules_glossary_toolbox.{json,md}` — págs. 176–203 (Rules Glossary completo, 15 Condições, Hazards, Ações, AoEs + Gameplay Toolbox).
- `07_magic_items.{json,md}` — págs. 204–250 (Regras de Itens Mágicos/Sintonia/Maldição/Crafting/Sencientes + todos os Itens Mágicos A–Z).
- `08_monsters_animals.{json,md}` — págs. 251–361 (Stat Block Overview + todos os Monstros A–Z + todos os Animais).
- `EXTRACTION_REPORT.md` — relatório determinístico de auditoria de contagens e cobertura (361/361 páginas).

## Licença CC-BY-4.0

> This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

## Como Reexecutar a Extração

Na raiz de `cronicas-d20/`:

```powershell
py scripts/extract-srd52.py
```

Requer Python 3 com `pypdf`. O script é 100% determinístico e regenera os 8 pares `.json`/`.md`, o `EXTRACTION_REPORT.md` e os JSONs compactos de runtime em `src/data/srd52/generated/`.
