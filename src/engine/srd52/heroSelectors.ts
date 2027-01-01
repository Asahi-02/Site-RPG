import { computeEquipmentTotals, getItemEffectiveAtk, statMod } from '../../data/items';
import { SKILL_TO_STAT, getProficiencyBonus } from '../../data/rules';
import type { Hero, InventoryItem, SkillName, SlotKey } from '../../types/rpg';

export interface SkillModifierBreakdown {
  skill: SkillName;
  statKey: keyof Hero['stats'];
  statBonus: number;
  profBonus: number;
  isProficient: boolean;
  isExpertise: boolean;
  total: number;
  formula: string;
}

export function computeSkillModifier(
  hero: Pick<Hero, 'stats' | 'level' | 'proficiencies' | 'expertises'>,
  skill: SkillName,
  extraTalentBonus = 0,
): SkillModifierBreakdown {
  const statKey = SKILL_TO_STAT[skill] || 'DES';
  const statBonus = statMod(hero.stats[statKey] || 10);
  const pb = getProficiencyBonus(hero.level || 1);
  const isProficient = hero.proficiencies.includes(skill);
  const isExpertise = Boolean(hero.expertises?.includes(skill));
  const profContribution = (isProficient ? pb : 0) + (isExpertise ? pb : 0);
  const total = statBonus + profContribution + extraTalentBonus;

  const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  const parts: string[] = [`${fmt(statBonus)} ${statKey}`];
  if (isExpertise) parts.push(`${fmt(pb * 2)} Espec. (2×)`);
  else if (isProficient) parts.push(`${fmt(pb)} Prof.`);
  if (extraTalentBonus > 0) parts.push(`+${extraTalentBonus} Talento`);

  return {
    skill,
    statKey,
    statBonus,
    profBonus: pb,
    isProficient,
    isExpertise,
    total,
    formula: `${parts.join(' ')} = ${fmt(total)}`,
  };
}

export function computeWeaponAttackBonus(
  hero: Pick<Hero, 'stats' | 'level' | 'archetype' | 'equipped'>,
  weapon: InventoryItem | null,
  isRanged = false,
): { total: number; formula: string } {
  const arch = (hero.archetype || '').toLowerCase();
  const useDex =
    isRanged ||
    /ladin|patrulh|arqueir|mong/i.test(arch) ||
    Boolean(weapon && /adaga|rapier|arco|besta|espada curta/i.test(weapon.name));
  const statKey: keyof Hero['stats'] = useDex ? 'DES' : 'FOR';
  const statVal = statMod(hero.stats[statKey] || 10);
  const pb = getProficiencyBonus(hero.level || 1);
  const itemAtk = getItemEffectiveAtk(weapon);
  const total = statVal + pb + itemAtk;
  const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
  const parts = [`${fmt(statVal)} ${statKey}`, `+${pb} Prof.`];
  if (itemAtk > 0) parts.push(`+${itemAtk} Arma`);
  return { total, formula: `${parts.join(' ')} = ${fmt(total)}` };
}

export function computeAcBreakdown(
  hero: Pick<Hero, 'stats' | 'equipped' | 'conditions' | 'archetype'>,
): {
  ac: number;
  lines: Array<{ label: string; value: string }>;
  unarmoredWarning?: string;
} {
  const dex = statMod(hero.stats?.DES || 10);
  const con = statMod(hero.stats?.CON || 10);
  const wis = statMod(hero.stats?.SAB || 10);
  const arch = (hero.archetype || '').toLowerCase();
  const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

  const armorItem = hero.equipped?.armor || null;
  const isBarb = /b[aá]rbar/.test(arch);
  const isMonk = /mong/.test(arch);
  const unarmoredAc = isBarb ? 10 + dex + con : isMonk ? 10 + dex + wis : 10 + dex;

  const { ac } = computeEquipmentTotals(hero);
  const lines: Array<{ label: string; value: string }> = [];
  let unarmoredWarning: string | undefined;

  if (armorItem) {
    lines.push({ label: `Armadura (${armorItem.name})`, value: `${armorItem.ac || 'Base'}` });
    if ((isBarb || isMonk) && ac < unarmoredAc) {
      unarmoredWarning = `A armadura equipada reduz sua Defesa Sem Armadura (${unarmoredAc}). Desequipe para aproveitar ${isBarb ? '10+DES+CON' : '10+DES+SAB'}.`;
    }
  } else if (isBarb) {
    lines.push({ label: 'Defesa Sem Armadura (Bárbaro)', value: `10 ${fmt(dex)} DES ${fmt(con)} CON = ${unarmoredAc}` });
  } else if (isMonk) {
    lines.push({ label: 'Defesa Sem Armadura (Monge)', value: `10 ${fmt(dex)} DES ${fmt(wis)} SAB = ${unarmoredAc}` });
  } else {
    lines.push({ label: 'Base sem armadura', value: `10 ${fmt(dex)} DES = ${10 + dex}` });
  }

  if (hero.equipped?.offhand && /escudo/i.test(hero.equipped.offhand.name)) {
    lines.push({ label: hero.equipped.offhand.name, value: '+2' });
  }
  if (hero.equipped?.head && hero.equipped.head.ac > 0) {
    lines.push({ label: hero.equipped.head.name, value: `+${hero.equipped.head.ac}` });
  }
  if (hero.conditions?.some((c) => c.type === 'abencoado')) {
    lines.push({ label: 'Abençoado', value: '+1' });
  }

  return { ac, lines, unarmoredWarning };
}

export function canEquipInSlot(item: InventoryItem, slot: SlotKey): boolean {
  if (!item.slot) return false;
  if (item.slot === slot) return true;
  // Adagas e armas leves podem ser equipadas em Mão Principal OU Secundária (MARINA-05 / LUCAS-05)
  const isLightWeapon =
    item.icon === 'dagger' ||
    /adaga|espada curta|machadinha|clava/i.test(item.name);
  if (isLightWeapon && (slot === 'melee' || slot === 'offhand')) {
    return true;
  }
  return false;
}

export function heroHasArcaneShieldAccess(hero: Pick<Hero, 'archetype' | 'originFeat' | 'level1Spells' | 'background'>): boolean {
  const isCaster = /mago|maga|feiticeir|brux|cl[eé]rig|druida|bardo/i.test(hero.archetype || '');
  const isMagicInitiate =
    /iniciado em magia|s[aá]bi/i.test(`${hero.originFeat || ''} ${hero.background || ''}`) ||
    Boolean(hero.level1Spells?.some((s) => /escudo arcano/i.test(s)));
  return isCaster || isMagicInitiate;
}
