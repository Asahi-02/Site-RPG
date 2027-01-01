/**
 * Complete SRD 5.2 Spells A-Z Catalog (339 spells + 4 summon stat blocks).
 */

import spellsData from './generated/spells.json';
import type { SrdAbility, SrdAoeShape, SrdConditionId, SrdDamageType, SrdSpellSchool } from './types';

export interface SrdSpellComponents {
  V: boolean;
  S: boolean;
  M: boolean;
  material: string | null;
  materialCostGp: number | null;
  materialConsumed: boolean;
}

export interface SrdSpellTags {
  saveAbility: string | null;
  attackType: 'melee' | 'ranged' | null;
  damageDice: string | null;
  damageType: SrdDamageType | null;
  aoeShape: SrdAoeShape | null;
  aoeSizeFt: number | null;
  conditionsApplied: string[];
}

export interface SrdSpellEntry {
  id: string;
  nameEn: string;
  level: number;
  school: SrdSpellSchool;
  classes: string[];
  castingTime: string;
  range: string;
  components: SrdSpellComponents;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  higherLevel: string | null;
  cantripUpgrade: string | null;
  tags: SrdSpellTags;
  page: number;
}

export const SRD_SPELLS: readonly SrdSpellEntry[] = spellsData as SrdSpellEntry[];

/** Portuguese display names for core & iconic SRD 5.2 spells. */
const SPELL_NAMES_PT: Record<string, string> = {
  acid_arrow: 'Flecha Ácida',
  acid_splash: 'Espirro Ácido',
  aid: 'Auxílio',
  alarm: 'Alarme',
  bane: 'Perdição',
  befuddlement: 'Ofuscação Mental',
  bestow_curse: 'Rogar Maldição',
  bless: 'Bênção',
  blindness_deafness: 'Cegueira/Surdez',
  blink: 'Piscar',
  burning_hands: 'Mãos Flamejantes',
  charm_person: 'Enfeitiçar Pessoa',
  chill_touch: 'Toque Gélido',
  counterspell: 'Contramágica',
  cure_wounds: 'Curar Ferimentos',
  darkness: 'Escuridão',
  death_ward: 'Proteção contra a Morte',
  detect_magic: 'Detectar Magia',
  dispel_magic: 'Dissipar Magia',
  eldritch_blast: 'Rajada Mística',
  faerie_fire: 'Fogo das Fadas',
  false_life: 'Vitalidade Falsa',
  feather_fall: 'Queda Suave',
  find_familiar: 'Encontrar Familiar',
  fire_bolt: 'Raio de Fogo',
  fireball: 'Bola de Fogo',
  fly: 'Voo',
  guidance: 'Orientação',
  haste: 'Velocidade',
  healing_word: 'Palavra Curativa',
  hellish_rebuke: 'Repreensão Infernal',
  hex: 'Bruxaria',
  hold_monster: 'Imobilizar Monstro',
  hold_person: 'Imobilizar Pessoa',
  hunters_mark: 'Marca do Caçador',
  identify: 'Identificação',
  invisibility: 'Invisibilidade',
  light: 'Luz',
  lightning_bolt: 'Relâmpago',
  mage_armor: 'Armadura Arcana',
  mage_hand: 'Mãos Mágicas',
  magic_missile: 'Mísseis Mágicos',
  mirror_image: 'Reflexos',
  misty_step: 'Passo Nebuloso',
  poison_spray: 'Espirro Venenoso',
  polymorph: 'Metamorfose',
  prestidigitation: 'Prestidigitação',
  ray_of_frost: 'Raio de Gelo',
  remove_curse: 'Remover Maldição',
  resistance: 'Resistência',
  revivify: 'Revivificar',
  sacred_flame: 'Chama Sagrada',
  shield: 'Escudo Arcano',
  sleep: 'Sono',
  slow: 'Lentidão',
  speak_with_animals: 'Falar com Animais',
  thunderwave: 'Onda Trovejante',
  time_stop: 'Parar o Tempo',
  vicious_mockery: 'Zombaria Perversa',
  web: 'Teia',
  wish: 'Desejo',
};

export function getSpellDisplayNamePt(spell: SrdSpellEntry): string {
  return SPELL_NAMES_PT[spell.id] ?? spell.nameEn;
}

export function getSpellById(id: string): SrdSpellEntry | undefined {
  return SRD_SPELLS.find((s) => s.id === id);
}

export function getSpellsForClass(classNameEn: string, maxLevel = 9): SrdSpellEntry[] {
  const norm = classNameEn.toLowerCase();
  return SRD_SPELLS.filter(
    (s) => s.level <= maxLevel && s.classes.some((c) => c.toLowerCase() === norm),
  );
}

export function searchSpells(query: string, filters?: { className?: string; level?: number; school?: SrdSpellSchool; concentration?: boolean; ritual?: boolean }): SrdSpellEntry[] {
  const q = query.trim().toLowerCase();
  return SRD_SPELLS.filter((s) => {
    if (filters?.className && !s.classes.some((c) => c.toLowerCase() === filters.className!.toLowerCase())) return false;
    if (filters?.level !== undefined && s.level !== filters.level) return false;
    if (filters?.school && s.school !== filters.school) return false;
    if (filters?.concentration !== undefined && s.concentration !== filters.concentration) return false;
    if (filters?.ritual !== undefined && s.ritual !== filters.ritual) return false;
    if (!q) return true;
    const pt = getSpellDisplayNamePt(s).toLowerCase();
    return s.nameEn.toLowerCase().includes(q) || pt.includes(q) || s.school.toLowerCase().includes(q);
  });
}

export const SRD_SUMMON_STAT_BLOCK_IDS = [
  'animated_object',
  'otherworldly_steed',
  'giant_insect',
  'draconic_spirit',
] as const;

export const SRD_SPELL_SAVE_MAP: Record<string, SrdAbility> = {
  Strength: 'STR',
  Dexterity: 'DEX',
  Constitution: 'CON',
  Intelligence: 'INT',
  Wisdom: 'WIS',
  Charisma: 'CHA',
};

export type ActiveSpellInstance = {
  spellId: string;
  casterId: string;
  slotLevel: number;
  potency: number;
  remainingTurns: number | null;
  conditionsApplied?: SrdConditionId[];
};
