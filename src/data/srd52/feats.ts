/**
 * All 17 Official SRD 5.2 Feats across 4 categories (pp. 87-88):
 * Origin, General, Fighting Style, and Epic Boons (Level 19+, cap 30).
 */

import type { SrdAbility } from './types';

export type SrdFeatCategory = 'origin' | 'general' | 'fighting_style' | 'epic_boon';

export interface SrdFeatDef {
  id: string;
  nameEn: string;
  namePt: string;
  category: SrdFeatCategory;
  repeatable: boolean;
  levelMin: number;
  abilityCap: number;
  requiresFightingStyle?: boolean;
  requiresSpellcasting?: boolean;
  requiresAbility?: { abilities: SrdAbility[]; minScore: number };
  summaryPt: string;
  effectIds: string[];
}

export const SRD_FEATS: readonly SrdFeatDef[] = [
  // Origin Feats (4 official + Magic Initiate variants noted via repeatable)
  {
    id: 'alert',
    nameEn: 'Alert',
    namePt: 'Alerta',
    category: 'origin',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: 'Soma PB na Iniciativa e pode trocar Iniciativa com um aliado voluntário.',
    effectIds: ['alert_swap'],
  },
  {
    id: 'magic_initiate_cleric',
    nameEn: 'Magic Initiate (Cleric)',
    namePt: 'Iniciado em Magia (Clérigo)',
    category: 'origin',
    repeatable: true,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: 'Aprende 2 truques e 1 magia de 1º nível da lista de Clérigo (1 uso/Long Rest sem slot).',
    effectIds: [],
  },
  {
    id: 'magic_initiate_druid',
    nameEn: 'Magic Initiate (Druid)',
    namePt: 'Iniciado em Magia (Druida)',
    category: 'origin',
    repeatable: true,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: 'Aprende 2 truques e 1 magia de 1º nível da lista de Druida (1 uso/Long Rest sem slot).',
    effectIds: [],
  },
  {
    id: 'magic_initiate_wizard',
    nameEn: 'Magic Initiate (Wizard)',
    namePt: 'Iniciado em Magia (Mago)',
    category: 'origin',
    repeatable: true,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: 'Aprende 2 truques e 1 magia de 1º nível da lista de Mago (1 uso/Long Rest sem slot).',
    effectIds: [],
  },
  {
    id: 'savage_attacker',
    nameEn: 'Savage Attacker',
    namePt: 'Atacante Selvagem',
    category: 'origin',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: '1/turno, ao acertar com arma, rola os dados de dano duas vezes e escolhe o maior.',
    effectIds: [],
  },
  {
    id: 'skilled',
    nameEn: 'Skilled',
    namePt: 'Habilidoso',
    category: 'origin',
    repeatable: true,
    levelMin: 1,
    abilityCap: 20,
    summaryPt: 'Proficiência em qualquer combinação de 3 perícias ou ferramentas.',
    effectIds: [],
  },
  // General Feats
  {
    id: 'ability_score_improvement',
    nameEn: 'Ability Score Improvement',
    namePt: 'Aumento no Valor de Atributo',
    category: 'general',
    repeatable: true,
    levelMin: 4,
    abilityCap: 20,
    summaryPt: '+2 em um atributo ou +1 em dois atributos (máximo 20).',
    effectIds: [],
  },
  {
    id: 'grappler',
    nameEn: 'Grappler',
    namePt: 'Agarrador',
    category: 'general',
    repeatable: false,
    levelMin: 4,
    abilityCap: 20,
    requiresAbility: { abilities: ['STR', 'DEX'], minScore: 13 },
    summaryPt: '+1 FOR/DES; Dano + Agarrar no mesmo Golpe Desarmado; Vantagem vs alvo agarrado.',
    effectIds: [],
  },
  // Fighting Style Feats
  {
    id: 'archery',
    nameEn: 'Archery',
    namePt: 'Arquearia',
    category: 'fighting_style',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    requiresFightingStyle: true,
    summaryPt: '+2 nas jogadas de ataque com armas à distância.',
    effectIds: [],
  },
  {
    id: 'defense',
    nameEn: 'Defense',
    namePt: 'Defesa',
    category: 'fighting_style',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    requiresFightingStyle: true,
    summaryPt: '+1 na CA enquanto veste armadura Leve, Média ou Pesada.',
    effectIds: [],
  },
  {
    id: 'great_weapon_fighting',
    nameEn: 'Great Weapon Fighting',
    namePt: 'Combate com Armas Grandes',
    category: 'fighting_style',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    requiresFightingStyle: true,
    summaryPt: 'Ao rolar 1 ou 2 em dados de dano com arma Two-Handed/Versatile em duas mãos, trata como 3.',
    effectIds: [],
  },
  {
    id: 'two_weapon_fighting',
    nameEn: 'Two-Weapon Fighting',
    namePt: 'Combate com Duas Armas',
    category: 'fighting_style',
    repeatable: false,
    levelMin: 1,
    abilityCap: 20,
    requiresFightingStyle: true,
    summaryPt: 'Adiciona modificador de atributo no dano do ataque extra com armas Light.',
    effectIds: [],
  },
  // Epic Boon Feats (Level 19+, cap 30)
  {
    id: 'boon_of_combat_prowess',
    nameEn: 'Boon of Combat Prowess',
    namePt: 'Dádiva da Proeza em Combate',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 em um atributo (máx 30). 1/turno ao errar um ataque, pode acertar em vez disso.',
    effectIds: [],
  },
  {
    id: 'boon_of_dimensional_travel',
    nameEn: 'Boon of Dimensional Travel',
    namePt: 'Dádiva da Viagem Dimensional',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 em um atributo (máx 30). Após ação Attack ou Magic, teleporte até 30 ft.',
    effectIds: [],
  },
  {
    id: 'boon_of_fate',
    nameEn: 'Boon of Fate',
    namePt: 'Dádiva do Destino',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 em um atributo (máx 30). Aplica ±2d4 a um D20 Test a 60 ft (Iniciativa/Rest).',
    effectIds: [],
  },
  {
    id: 'boon_of_irresistible_offense',
    nameEn: 'Boon of Irresistible Offense',
    namePt: 'Dádiva da Ofensiva Irresistível',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 FOR/DES (máx 30). Dano físico ignora Resistência; 20 natural adiciona dano = valor do atributo.',
    effectIds: [],
  },
  {
    id: 'boon_of_spell_recall',
    nameEn: 'Boon of Spell Recall',
    namePt: 'Dádiva da Recordação Arcana',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    requiresSpellcasting: true,
    summaryPt: '+1 INT/SAB/CAR (máx 30). Ao usar slot nível 1–4, role 1d4: se igual ao nível, não gasta o slot.',
    effectIds: [],
  },
  {
    id: 'boon_of_the_night_spirit',
    nameEn: 'Boon of the Night Spirit',
    namePt: 'Dádiva do Espírito Noturno',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 em um atributo (máx 30). Em Meia-Luz/Escuridão: Invisível (Bonus Action) e Resistência exceto Psíquico/Radiante.',
    effectIds: [],
  },
  {
    id: 'boon_of_truesight',
    nameEn: 'Boon of Truesight',
    namePt: 'Dádiva da Visão Verdadeira',
    category: 'epic_boon',
    repeatable: false,
    levelMin: 19,
    abilityCap: 30,
    summaryPt: '+1 em um atributo (máx 30). Visão Verdadeira (Truesight) de 60 ft.',
    effectIds: [],
  },
] as const;

export function validateFeatPrerequisite(
  feat: SrdFeatDef,
  actor: {
    level: number;
    abilities: Record<SrdAbility, number>;
    hasFightingStyle: boolean;
    hasSpellcasting: boolean;
    ownedFeatIds: string[];
  },
): { allowed: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!feat.repeatable && actor.ownedFeatIds.includes(feat.id)) {
    reasons.push('Talento não repetível já adquirido.');
  }
  if (actor.level < feat.levelMin) {
    reasons.push(`Requer nível ${feat.levelMin}+.`);
  }
  if (feat.requiresFightingStyle && !actor.hasFightingStyle) {
    reasons.push('Requer recurso Estilo de Luta (Fighting Style).');
  }
  if (feat.requiresSpellcasting && !actor.hasSpellcasting) {
    reasons.push('Requer recurso Conjuração (Spellcasting).');
  }
  if (feat.requiresAbility) {
    const ok = feat.requiresAbility.abilities.some((ab) => actor.abilities[ab] >= feat.requiresAbility!.minScore);
    if (!ok) {
      reasons.push(`Requer ${feat.requiresAbility.abilities.join(' ou ')} ${feat.requiresAbility.minScore}+.`);
    }
  }
  return { allowed: reasons.length === 0, reasons };
}

export function getFeatById(id: string): SrdFeatDef | undefined {
  return SRD_FEATS.find((f) => f.id === id);
}
