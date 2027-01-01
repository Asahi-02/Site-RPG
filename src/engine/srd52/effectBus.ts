/**
 * SRD 5.2 Event/Hook Pipeline (EffectBus) + Built-in Executable Rule Effects.
 * Ensures zero "dead text" for roll/turn/spell/condition/class mechanics.
 */

import type {
  RuleEffect,
  SrdEffectContext,
  SrdHookName,
  SrdHookPayloads,
} from '../../data/srd52/types';
import { rollDiceFormula, rollSingleDie } from './math';

export class EffectBus {
  private readonly effects = new Map<string, RuleEffect>();

  register(effect: RuleEffect): this {
    this.effects.set(effect.id, effect);
    return this;
  }

  registerMany(effects: RuleEffect[]): this {
    for (const e of effects) this.effects.set(e.id, e);
    return this;
  }

  unregister(effectId: string): boolean {
    return this.effects.delete(effectId);
  }

  has(effectId: string): boolean {
    return this.effects.has(effectId);
  }

  list(): RuleEffect[] {
    return [...this.effects.values()].sort((a, b) => (a.priority ?? 100) - (b.priority ?? 100));
  }

  emit<K extends SrdHookName>(hook: K, payload: SrdHookPayloads[K]): SrdHookPayloads[K] {
    const ordered = this.list();
    for (const effect of ordered) {
      const fn = effect.hooks[hook];
      if (fn) {
        fn(payload);
      }
    }
    return payload;
  }
}

export function createEmptyEffectContext(
  overrides: Partial<SrdEffectContext> = {},
): SrdEffectContext {
  return {
    actorId: overrides.actorId ?? 'hero',
    actorName: overrides.actorName ?? 'Herói',
    level: overrides.level ?? 1,
    abilities: overrides.abilities ?? { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    hp: overrides.hp ?? 10,
    maxHp: overrides.maxHp ?? 10,
    tempHp: overrides.tempHp ?? 0,
    speedFt: overrides.speedFt ?? 30,
    exhaustionLevel: overrides.exhaustionLevel ?? 0,
    conditions: overrides.conditions ? [...overrides.conditions] : [],
    concentratingSpellId: overrides.concentratingSpellId ?? null,
    heroicInspiration: overrides.heroicInspiration ?? false,
    spellSlotCastThisTurn: overrides.spellSlotCastThisTurn ?? false,
    overchannelUsesToday: overrides.overchannelUsesToday ?? 0,
    flags: overrides.flags ? { ...overrides.flags } : {},
  };
}

/**
 * Library of concrete executable SRD 5.2 RuleEffects wired across Spells,
 * Species, Classes, Feats, and Conditions.
 */
export const CORE_RULE_EFFECTS: Record<string, RuleEffect> = {
  /** Haste termination lethargy: cannot move or take actions until after next turn. */
  haste_lethargy: {
    id: 'haste_lethargy',
    nameEn: 'Haste Lethargy',
    namePt: 'Letargia de Velocidade',
    source: 'Spell: Haste',
    priority: 10,
    hooks: {
      onTurnStart: (p) => {
        p.turn.skipMove = true;
        p.turn.skipAction = true;
        p.turn.skipBonusAction = true;
        p.turn.logs.push('Letargia (fim de Velocidade): incapaz de se mover ou agir neste turno.');
        p.ctx.flags.hasteLethargyPendingRemoval = true;
      },
      onTurnEnd: (p) => {
        if (p.ctx.flags.hasteLethargyPendingRemoval) {
          delete p.ctx.flags.hasteLethargyPendingRemoval;
          p.ctx.flags.hasteLethargyExpired = true;
          p.turn.logs.push('A letargia de Velocidade encerrou ao final do turno.');
        }
      },
    },
  },

  /** Blink: roll 1d6 at the end of each turn; on 4–6, vanish to Ethereal Plane. */
  blink_ethereal: {
    id: 'blink_ethereal',
    nameEn: 'Blink',
    namePt: 'Piscar',
    source: 'Spell: Blink',
    priority: 20,
    hooks: {
      onTurnEnd: (p) => {
        const d6 = rollSingleDie(6, p.rng);
        p.ctx.flags.blinkLastRoll = d6;
        if (d6 >= 4) {
          p.ctx.flags.inEtherealPlane = true;
          p.turn.logs.push(`Piscar (1d6=${d6}): você desaparece para o Plano Etéreo até o início do próximo turno!`);
        } else {
          p.ctx.flags.inEtherealPlane = false;
          p.turn.logs.push(`Piscar (1d6=${d6}): você permanece neste plano.`);
        }
      },
      onTurnStart: (p) => {
        if (p.ctx.flags.inEtherealPlane) {
          p.ctx.flags.inEtherealPlane = false;
          p.turn.logs.push('Piscar: você retorna do Plano Etéreo em um espaço desocupado a até 3m.');
        }
      },
    },
  },

  /** Bestow Curse (wasted action option): WIS save at start of turn or forced to take Dodge. */
  bestow_curse_dodge: {
    id: 'bestow_curse_dodge',
    nameEn: 'Bestow Curse (Wasted Action)',
    namePt: 'Rogar Maldição (Ação Desperdiçada)',
    source: 'Spell: Bestow Curse',
    priority: 15,
    hooks: {
      onTurnStart: (p) => {
        const saveDc = Number(p.ctx.flags.bestowCurseDc ?? 13);
        const wisMod = Math.floor((p.ctx.abilities.WIS - 10) / 2);
        const roll = rollSingleDie(20, p.rng);
        const total = roll + wisMod;
        if (total < saveDc) {
          p.turn.forcedAction = 'dodge';
          p.turn.logs.push(
            `Rogar Maldição: falha no teste de SAB (${roll}+${wisMod}=${total} vs CD ${saveDc}) — forçado a usar Esquiva (Dodge).`,
          );
        } else {
          p.turn.logs.push(
            `Rogar Maldição: sucesso no teste de SAB (${roll}+${wisMod}=${total} vs CD ${saveDc}) — age normalmente.`,
          );
        }
      },
    },
  },

  /** Befuddlement: target cannot cast spells or take the Magic action. */
  befuddlement_lock: {
    id: 'befuddlement_lock',
    nameEn: 'Befuddlement',
    namePt: 'Confusão Mental / Ofuscação',
    source: 'Spell: Befuddlement',
    priority: 5,
    hooks: {
      onTurnStart: (p) => {
        p.turn.blockSpells = true;
        p.turn.blockMagicAction = true;
        p.turn.logs.push('Befuddlement: não pode conjurar magias nem realizar a ação Magic.');
      },
      onSpellCast: (p) => {
        p.blocked = true;
        p.blockReason = 'Afetado por Befuddlement: impossível conjurar magias ou usar a ação Magic.';
      },
    },
  },

  /** Evoker Wizard Overchannel: max damage; 2nd+ use deals 2d12 (+1d12 per extra use) necrotic per spell level ignoring resistance/immunity. */
  overchannel_necrotic: {
    id: 'overchannel_necrotic',
    nameEn: 'Overchannel',
    namePt: 'Sobrecarregar',
    source: 'Wizard (Evoker) 14',
    priority: 30,
    hooks: {
      onSpellCast: (p) => {
        if (!p.useOverchannel) return;
        if (p.spellLevel < 1 || p.spellLevel > 5) {
          p.logs.push('Sobrecarregar aplica-se apenas a magias de nível 1 a 5.');
          return;
        }
        p.ctx.overchannelUsesToday += 1;
        p.logs.push(`Sobrecarregar ativado (uso #${p.ctx.overchannelUsesToday} hoje): dano máximo!`);
        if (p.ctx.overchannelUsesToday >= 2) {
          const dicePerLevel = p.ctx.overchannelUsesToday; // 2d12 on 2nd, 3d12 on 3rd, etc.
          const totalDice = dicePerLevel * p.spellLevel;
          const rolled = rollDiceFormula(`${totalDice}d12`);
          p.selfDamage = {
            amount: rolled.total,
            type: 'Necrotic',
            ignoreResistImmunity: true,
          };
          p.logs.push(
            `Sobrecarga Necrótica: ${totalDice}d12 = ${rolled.total} de dano Necrótico (ignora Resistência e Imunidade).`,
          );
        }
      },
      onLongRest: (p) => {
        p.ctx.overchannelUsesToday = 0;
        p.restoredFeatures.push('Overchannel');
      },
    },
  },

  /** Halfling Luck: reroll a natural 1 on any D20 Test. */
  halfling_luck: {
    id: 'halfling_luck',
    nameEn: 'Luck',
    namePt: 'Sorte Halfling',
    source: 'Species: Halfling',
    hooks: {
      onBeforeD20Test: (p) => {
        p.mod.rerollOnOnes = [...(p.mod.rerollOnOnes ?? []), 'Sorte Halfling'];
      },
    },
  },

  /** Rogue Reliable Talent (lv 7): treat d20 roll of 9 or lower as 10 on proficient checks. */
  reliable_talent: {
    id: 'reliable_talent',
    nameEn: 'Reliable Talent',
    namePt: 'Talento Confiável',
    source: 'Rogue 7',
    hooks: {
      onBeforeD20Test: (p) => {
        if (p.kind === 'ability_check' && p.ctx.flags.currentCheckProficient) {
          p.mod.minRollFloor = Math.max(p.mod.minRollFloor ?? 1, 10);
          p.mod.notes.push('Talento Confiável: mínimo 10 no d20.');
        }
      },
    },
  },

  /** Barbarian Indomitable Might (lv 18): STR check/save minimum total = STR score. */
  indomitable_might: {
    id: 'indomitable_might',
    nameEn: 'Indomitable Might',
    namePt: 'Força Indomável',
    source: 'Barbarian 18',
    hooks: {
      onAfterD20Test: (p) => {
        if (
          p.ability === 'STR' &&
          (p.kind === 'ability_check' || p.kind === 'saving_throw') &&
          p.total < p.ctx.abilities.STR
        ) {
          p.overrideTotal = p.ctx.abilities.STR;
          p.overrideSucceeded = p.dc !== undefined ? p.overrideTotal >= p.dc : p.succeeded;
          p.logs.push(`Força Indomável: resultado elevado ao valor de FOR (${p.ctx.abilities.STR}).`);
        }
      },
    },
  },

  /** Bless: +1d4 to Attack Rolls and Saving Throws. */
  bless: {
    id: 'bless',
    nameEn: 'Bless',
    namePt: 'Bênção',
    source: 'Spell: Bless',
    hooks: {
      onBeforeD20Test: (p) => {
        if (p.kind === 'attack_roll' || p.kind === 'saving_throw') {
          p.mod.diceBonuses.push({ label: 'Bênção', dice: '1d4', sign: 1 });
        }
      },
    },
  },

  /** Bane: -1d4 to Attack Rolls and Saving Throws. */
  bane: {
    id: 'bane',
    nameEn: 'Bane',
    namePt: 'Perdição',
    source: 'Spell: Bane',
    hooks: {
      onBeforeD20Test: (p) => {
        if (p.kind === 'attack_roll' || p.kind === 'saving_throw') {
          p.mod.diceBonuses.push({ label: 'Perdição', dice: '1d4', sign: -1 });
        }
      },
    },
  },

  /** Guidance: +1d4 to Ability Checks. */
  guidance: {
    id: 'guidance',
    nameEn: 'Guidance',
    namePt: 'Orientação',
    source: 'Spell: Guidance',
    hooks: {
      onBeforeD20Test: (p) => {
        if (p.kind === 'ability_check') {
          p.mod.diceBonuses.push({ label: 'Orientação', dice: '1d4', sign: 1 });
        }
      },
    },
  },

  /** Eldritch Mind (Invocation): Advantage on CON saves to maintain Concentration. */
  eldritch_mind: {
    id: 'eldritch_mind',
    nameEn: 'Eldritch Mind',
    namePt: 'Mente Mística',
    source: 'Warlock Invocation',
    hooks: {
      onConcentrationCheck: (p) => {
        p.advantageSources.push('Mente Mística');
      },
    },
  },

  /** Relentless Hunter (Ranger 13): Taking damage cannot break Concentration on Hunter's Mark. */
  relentless_hunter: {
    id: 'relentless_hunter',
    nameEn: 'Relentless Hunter',
    namePt: 'Caçador Implacável',
    source: 'Ranger 13',
    hooks: {
      onConcentrationCheck: (p) => {
        if (p.spellId === 'hunters_mark') {
          p.cannotBreakFromDamage = true;
          p.logs.push('Caçador Implacável: dano não quebra concentração em Marca do Caçador.');
        }
      },
    },
  },

  /** Death Ward: first time dropping to 0 HP instead drops to 1 HP. */
  death_ward: {
    id: 'death_ward',
    nameEn: 'Death Ward',
    namePt: 'Proteção contra a Morte',
    source: 'Spell: Death Ward',
    priority: 5,
    hooks: {
      onDropToZeroHP: (p) => {
        if (p.ctx.flags.deathWardUsed) return;
        p.ctx.flags.deathWardUsed = true;
        p.preventedToHp = 1;
        p.instantDeath = false;
        p.logs.push('Proteção contra a Morte consumida: você permanece com 1 PV!');
      },
    },
  },

  /** Orc Relentless Endurance: 1/Long Rest drop to 1 HP instead of 0. */
  relentless_endurance: {
    id: 'relentless_endurance',
    nameEn: 'Relentless Endurance',
    namePt: 'Resistência Implacável',
    source: 'Species: Orc',
    priority: 10,
    hooks: {
      onDropToZeroHP: (p) => {
        if (p.instantDeath || p.preventedToHp !== null || p.ctx.flags.relentlessEnduranceUsed) return;
        p.ctx.flags.relentlessEnduranceUsed = true;
        p.preventedToHp = 1;
        p.logs.push('Resistência Implacável (Orc): você cai para 1 PV em vez de 0 PV.');
      },
      onLongRest: (p) => {
        delete p.ctx.flags.relentlessEnduranceUsed;
        p.restoredFeatures.push('Relentless Endurance');
      },
    },
  },

  /** Alert Feat: can swap Initiative with a willing ally. */
  alert_swap: {
    id: 'alert_swap',
    nameEn: 'Alert',
    namePt: 'Alerta',
    source: 'Origin Feat: Alert',
    hooks: {
      onInitiativeRoll: (p) => {
        p.canSwapWithAlly = true;
        p.mod.flatBonus += Math.floor((p.ctx.level - 1) / 4) + 2;
        p.mod.notes.push('Alerta: +PB na Iniciativa e pode trocar com aliado.');
      },
    },
  },

  /** Thief's Reflexes (Rogue 17): two turns in the first round of combat. */
  thiefs_reflexes: {
    id: 'thiefs_reflexes',
    nameEn: "Thief's Reflexes",
    namePt: 'Reflexos do Ladino',
    source: 'Rogue (Thief) 17',
    hooks: {
      onInitiativeRoll: (p) => {
        p.extraFirstRoundTurn = true;
        p.mod.notes.push('Reflexos do Ladino: segundo turno na 1ª rodada com Iniciativa -10.');
      },
    },
  },

  /** Stroke of Luck (Rogue 20): turn a failed D20 Test into a natural 20. */
  stroke_of_luck: {
    id: 'stroke_of_luck',
    nameEn: 'Stroke of Luck',
    namePt: 'Golpe de Sorte',
    source: 'Rogue 20',
    hooks: {
      onAfterD20Test: (p) => {
        if (p.succeeded === false && p.ctx.flags.useStrokeOfLuck && !p.ctx.flags.strokeOfLuckUsed) {
          p.ctx.flags.strokeOfLuckUsed = true;
          p.overrideRawChosen = 20;
          p.overrideTotal = p.total - p.rawChosen + 20;
          p.overrideSucceeded = true;
          p.logs.push('Golpe de Sorte: o d20 foi convertido em 20!');
        }
      },
      onShortRest: (p) => {
        delete p.ctx.flags.strokeOfLuckUsed;
        p.restoredFeatures.push('Stroke of Luck');
      },
    },
  },

  /** Uncanny Dodge (Rogue 5): halve damage from one attack using Reaction. */
  uncanny_dodge: {
    id: 'uncanny_dodge',
    nameEn: 'Uncanny Dodge',
    namePt: 'Esquiva Sobrenatural',
    source: 'Rogue 5',
    priority: 20,
    hooks: {
      onDamagePipeline: (p) => {
        if (p.ctx.flags.useUncannyDodge && !p.isSpell) {
          const half = Math.floor(p.rawDamage / 2);
          p.adjustment.flatDelta = (p.adjustment.flatDelta ?? 0) - (p.rawDamage - half);
          p.logs.push(`Esquiva Sobrenatural: dano reduzido pela metade (${p.rawDamage} -> ${half}).`);
          delete p.ctx.flags.useUncannyDodge;
        }
      },
    },
  },

  /** Elven Trance: Long Rest finishes in 4 hours instead of 8. */
  elven_trance: {
    id: 'elven_trance',
    nameEn: 'Trance',
    namePt: 'Transe Élfico',
    source: 'Species: Elf',
    hooks: {
      onLongRest: (p) => {
        p.isElvenTrance = true;
        p.requiredHours = 4;
        p.logs.push('Transe Élfico: Descanso Longo concluído em 4 horas.');
      },
    },
  },

  /** Ranger Tireless (lv 10): Short Rest reduces Exhaustion by 1. */
  ranger_tireless: {
    id: 'ranger_tireless',
    nameEn: 'Tireless',
    namePt: 'Incansável',
    source: 'Ranger 10',
    hooks: {
      onShortRest: (p) => {
        p.exhaustionReduced += 1;
        p.logs.push('Incansável: -1 nível de Exaustão no Descanso Curto.');
      },
    },
  },

  /** Monk Self-Restoration (lv 10): remove Charmed, Frightened, or Poisoned at end of turn. */
  self_restoration: {
    id: 'self_restoration',
    nameEn: 'Self-Restoration',
    namePt: 'Autorrestauração',
    source: 'Monk 10',
    hooks: {
      onTurnEnd: (p) => {
        const removable = p.ctx.conditions.filter((c) =>
          c === 'charmed' || c === 'frightened' || c === 'poisoned',
        );
        if (removable.length > 0) {
          p.turn.conditionsToRemove = [...(p.turn.conditionsToRemove ?? []), removable[0]];
          p.turn.logs.push(`Autorrestauração: removeu a condição ${removable[0]}.`);
        }
      },
    },
  },

  /** Champion Heroic Rally (Fighter 18): regain 5 + CON mod HP at start of turn if Bloodied. */
  heroic_rally: {
    id: 'heroic_rally',
    nameEn: 'Heroic Rally',
    namePt: 'Reanimação Heroica',
    source: 'Fighter (Champion) 18',
    hooks: {
      onTurnStart: (p) => {
        if (p.ctx.hp > 0 && p.ctx.hp <= Math.floor(p.ctx.maxHp / 2)) {
          const heal = 5 + Math.floor((p.ctx.abilities.CON - 10) / 2);
          p.turn.healingDelta = (p.turn.healingDelta ?? 0) + Math.max(0, heal);
          p.turn.logs.push(`Reanimação Heroica: recuperou ${heal} PV (Sangrando/Bloodied).`);
        }
      },
    },
  },

  /** Aura of Life: regain 1 HP at start of turn if at 0 HP. */
  aura_of_life: {
    id: 'aura_of_life',
    nameEn: 'Aura of Life',
    namePt: 'Aura da Vida',
    source: 'Spell: Aura of Life',
    hooks: {
      onTurnStart: (p) => {
        if (p.ctx.hp === 0) {
          p.turn.healingDelta = (p.turn.healingDelta ?? 0) + 1;
          p.turn.logs.push('Aura da Vida: você recupera 1 PV no início do turno.');
        }
      },
    },
  },
};
