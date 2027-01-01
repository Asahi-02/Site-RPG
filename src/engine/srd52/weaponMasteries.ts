/**
 * All 8 Executable SRD 5.2 Weapon Masteries (p. 90-91).
 */

import type { SrdConditionId, SrdDamageType, SrdWeaponMasteryId } from '../../data/srd52/types';

export interface WeaponMasteryOutcome {
  mastery: SrdWeaponMasteryId;
  triggered: boolean;
  extraAttackAllowed?: boolean;
  grazeDamage?: number;
  grazeDamageType?: SrdDamageType;
  pushDistanceFt?: number;
  slowAmountFt?: number;
  grantsAdvantageNextAttack?: boolean;
  imposesDisadvantageNextAttack?: boolean;
  appliesCondition?: SrdConditionId;
  savingThrowDc?: number;
  cleaveSecondaryTargetAllowed?: boolean;
  log: string;
}

export function resolveWeaponMastery(params: {
  mastery: SrdWeaponMasteryId;
  hit: boolean;
  attackAbilityMod: number;
  proficiencyBonus: number;
  damageType: SrdDamageType;
  targetSize?: 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge' | 'Gargantuan';
  toppleSaveSucceeded?: boolean;
  alreadyUsedCleaveThisTurn?: boolean;
  alreadyUsedNickThisTurn?: boolean;
}): WeaponMasteryOutcome {
  const { mastery, hit, attackAbilityMod, proficiencyBonus, damageType } = params;
  const saveDc = 8 + Math.max(0, attackAbilityMod) + proficiencyBonus;

  switch (mastery) {
    case 'graze':
      if (!hit && attackAbilityMod > 0) {
        return {
          mastery,
          triggered: true,
          grazeDamage: attackAbilityMod,
          grazeDamageType: damageType,
          log: `Maestria Roçar (Graze): mesmo errando, causa ${attackAbilityMod} de dano ${damageType}.`,
        };
      }
      return { mastery, triggered: false, log: 'Graze ativa apenas ao errar o ataque.' };

    case 'cleave':
      if (hit && !params.alreadyUsedCleaveThisTurn) {
        return {
          mastery,
          triggered: true,
          cleaveSecondaryTargetAllowed: true,
          log: 'Maestria Fender (Cleave): pode realizar 1 ataque extra em outra criatura adjacente (sem mod de atributo no dano).',
        };
      }
      return { mastery, triggered: false, log: 'Cleave requer acerto e uso único por turno.' };

    case 'nick':
      if (!params.alreadyUsedNickThisTurn) {
        return {
          mastery,
          triggered: true,
          extraAttackAllowed: true,
          log: 'Maestria Cutucar (Nick): o ataque extra de arma Leve entra na própria ação Attack (preserva Bonus Action).',
        };
      }
      return { mastery, triggered: false, log: 'Nick já utilizado neste turno.' };

    case 'push': {
      const canPush = hit && params.targetSize !== 'Huge' && params.targetSize !== 'Gargantuan';
      return {
        mastery,
        triggered: canPush,
        pushDistanceFt: canPush ? 10 : 0,
        log: canPush
          ? 'Maestria Empurrar (Push): alvo empurrado até 10 ft (3m) em linha reta.'
          : 'Push requer acerto contra alvo Grande ou menor.',
      };
    }

    case 'sap':
      return {
        mastery,
        triggered: hit,
        imposesDisadvantageNextAttack: hit,
        log: hit ? 'Maestria Exaurir (Sap): alvo tem Desvantagem no próximo ataque antes do seu próximo turno.' : 'Sap requer acerto.',
      };

    case 'slow':
      return {
        mastery,
        triggered: hit,
        slowAmountFt: hit ? 10 : 0,
        log: hit ? 'Maestria Lentidão (Slow): Speed do alvo reduzida em 10 ft até seu próximo turno.' : 'Slow requer acerto.',
      };

    case 'topple': {
      if (!hit) return { mastery, triggered: false, log: 'Topple requer acerto.' };
      const failed = params.toppleSaveSucceeded === false;
      return {
        mastery,
        triggered: true,
        savingThrowDc: saveDc,
        appliesCondition: failed ? 'prone' : undefined,
        log: failed
          ? `Maestria Derrubar (Topple): falha no save de CON (CD ${saveDc}) — alvo cai Prone!`
          : `Maestria Derrubar (Topple): exige save de CON (CD ${saveDc}) ou cai Prone.`,
      };
    }

    case 'vex':
      return {
        mastery,
        triggered: hit,
        grantsAdvantageNextAttack: hit,
        log: hit ? 'Maestria Vexar (Vex): você ganha Vantagem no próximo ataque contra este alvo.' : 'Vex requer acerto.',
      };
  }
}
