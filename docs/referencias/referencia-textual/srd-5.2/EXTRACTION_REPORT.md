# EXTRACTION REPORT — SRD 5.2 (D&D 5.5 / 2024)

- **PDF arquivado:** `docs/referencias/referencia-textual/srd-5.2/SRD_CC_v5.2.pdf` (5,953,304 bytes)
- **Páginas lidas:** `361/361`
- **Páginas vazias/truncadas (<20 chars):** `0` []

## Contagens Estruturadas

| Categoria | Contagem Extraída | Esperado / Referência |
| :--- | ---: | :--- |
| Classes | 12 | 12 |
| Subclasses | 12 | 12 |
| Espécies | 9 | 9 |
| Antecedentes | 4 | 4 |
| Trinkets (d100) | 100 | 100 |
| Magias A–Z | 339 | ~339 |
| Stat Blocks de Invocação (Magias) | 4 | 4 |
| Condições no Glossário | 15 | 15 |
| Entradas com Tag no Glossário | 41 | Actions/Conditions/Hazards/AoEs/Attitudes |
| Itens Mágicos A–Z | 242 | ~290+ |
| Stat Blocks Inline (Itens Mágicos) | 2 | 2 |
| Monstros A–Z (pp. 255–340) | 234 | — |
| Animais (pp. 341–361) | 95 | — |
| Total de Stat Blocks Extraídos | 329 | Index p. 2–4: 329 |

## Condições Encontradas

Blinded, Charmed, Deafened, Exhaustion, Frightened, Grappled, Incapacitated, Invisible, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned, Unconscious

## Diferenças vs Index of Stat Blocks (págs. 2–4)

- Nenhuma entrada do Index faltando (100% de cobertura).

## Notas de Integridade do PDF Original

- Na página 299 do PDF oficial `SRD_CC_v5.2.pdf`, o stat block do **Knight** (CR 3, Greatsword + Heavy Crossbow + Parry) foi impresso pela Wizards of the Coast com cabeçalho duplicado `Iron Golem`. O extrator normalizou deterministicamente o nome para `Knight` (`id: "knight"`).
- No Index of Stat Blocks (p. 2), `Dragon Turtle` aparece com kerning `Dragon Tur t le`; a comparação normalizada ignora espaços internos.
- Em SRD 5.2, `Deck of Many Things` é listado oficialmente como `Mysterious Deck` (p. 229).

## Arquivos Gerados em `src/data/srd52/generated/`

- `trinkets.json` (11,868 bytes)
- `spells.json` (415,069 bytes)
- `magicItems.json` (227,242 bytes)
- `monsters.json` (450,379 bytes)
- `glossary.json` (57,080 bytes)
