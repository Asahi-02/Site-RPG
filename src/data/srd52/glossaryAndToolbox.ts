/**
 * SRD 5.2 Rules Glossary, 15 Conditions, Hazards, Special Senses
 * & Gameplay Toolbox (pp. 176-203).
 */

import glossaryData from './generated/glossary.json';
import type { SrdConditionId } from './types';

export interface SrdGlossaryEntry {
  id: string;
  nameEn: string;
  tag: string;
  isCondition: boolean;
  description: string;
}

export const SRD_GLOSSARY_ENTRIES: readonly SrdGlossaryEntry[] = glossaryData as SrdGlossaryEntry[];

export interface SrdConditionMeta {
  id: SrdConditionId;
  nameEn: string;
  namePt: string;
  summaryPt: string;
}

/** All 15 Official SRD 5.2 Conditions (pp. 177-191). */
export const SRD_15_CONDITIONS: readonly SrdConditionMeta[] = [
  { id: 'blinded', nameEn: 'Blinded', namePt: 'Cego', summaryPt: 'Falha em testes que exigem visão; ataques seus têm Desvantagem e contra você têm Vantagem.' },
  { id: 'charmed', nameEn: 'Charmed', namePt: 'Enfeitiçado', summaryPt: 'Não pode atacar quem o enfeitiçou; o encantador tem Vantagem em testes sociais.' },
  { id: 'deafened', nameEn: 'Deafened', namePt: 'Surdo', summaryPt: 'Não ouve e falha automaticamente em testes que exigem audição.' },
  { id: 'exhaustion', nameEn: 'Exhaustion', namePt: 'Exaustão', summaryPt: 'Regra 2024: -2 × nível em D20 Tests, -5 ft × nível na Speed, morte no nível 6, -1 por Long Rest.' },
  { id: 'frightened', nameEn: 'Frightened', namePt: 'Amedrontado', summaryPt: 'Desvantagem em testes e ataques enquanto vê a fonte; não pode se aproximar voluntariamente.' },
  { id: 'grappled', nameEn: 'Grappled', namePt: 'Agarrado', summaryPt: 'Speed 0; Desvantagem em ataques contra outros alvos que não o agarrador.' },
  { id: 'incapacitated', nameEn: 'Incapacitated', namePt: 'Incapacitado', summaryPt: 'Sem Ação, Ação Bônus ou Reação; perde Concentração; Desvantagem em Iniciativa.' },
  { id: 'invisible', nameEn: 'Invisible', namePt: 'Invisível', summaryPt: 'Vantagem na Iniciativa e ataques seus; ataques contra você têm Desvantagem.' },
  { id: 'paralyzed', nameEn: 'Paralyzed', namePt: 'Paralisado', summaryPt: 'Incapacitado, Speed 0, falha FOR/DES; ataques corpo a corpo a 5 ft são Crítico automático.' },
  { id: 'petrified', nameEn: 'Petrified', namePt: 'Petrificado', summaryPt: 'Transformado em pedra; Incapacitado, Resistência a todo dano, imune a Veneno.' },
  { id: 'poisoned', nameEn: 'Poisoned', namePt: 'Envenenado', summaryPt: 'Desvantagem em jogadas de ataque e testes de atributo.' },
  { id: 'prone', nameEn: 'Prone', namePt: 'Caído', summaryPt: 'Ataques seus têm Desvantagem; ataques a 5 ft têm Vantagem; à distância têm Desvantagem.' },
  { id: 'restrained', nameEn: 'Restrained', namePt: 'Contido', summaryPt: 'Speed 0; ataques seus e saves de DES têm Desvantagem; ataques contra você têm Vantagem.' },
  { id: 'stunned', nameEn: 'Stunned', namePt: 'Atordoado', summaryPt: 'Incapacitado; falha automática em saves de FOR/DES; ataques contra você têm Vantagem.' },
  { id: 'unconscious', nameEn: 'Unconscious', namePt: 'Inconsciente', summaryPt: 'Incapacitado, Prone, solta itens, falha FOR/DES; ataques a 5 ft são Crítico automático.' },
] as const;

export const SRD_SPECIAL_SENSES = [
  { id: 'blindsight', nameEn: 'Blindsight', namePt: 'Percepção às Cegas' },
  { id: 'darkvision', nameEn: 'Darkvision', namePt: 'Visão no Escuro' },
  { id: 'tremorsense', nameEn: 'Tremorsense', namePt: 'Sentido Sísmico' },
  { id: 'truesight', nameEn: 'Truesight', namePt: 'Visão Verdadeira' },
] as const;

export const SRD_TRAVEL_PACE = {
  fast: { labelPt: 'Rápido', milesPerDayFactor: 4 / 3, perceptionPenalty: -5 },
  normal: { labelPt: 'Normal', milesPerDayFactor: 1, perceptionPenalty: 0 },
  slow: { labelPt: 'Lento', milesPerDayFactor: 2 / 3, stealthAllowed: true, perceptionPenalty: 0 },
} as const;

export interface SrdPoisonDef {
  id: string;
  nameEn: string;
  type: 'Contact' | 'Ingested' | 'Inhaled' | 'Injury';
  costGp: number;
  dc: number;
  effectPt: string;
}

/** Representative SRD 5.2 Poisons from Gameplay Toolbox (p. 198). */
export const SRD_POISONS: readonly SrdPoisonDef[] = [
  { id: 'basic_poison', nameEn: 'Basic Poison', type: 'Injury', costGp: 100, dc: 10, effectPt: '1d4 Veneno (1 min).' },
  { id: 'oil_of_taggit', nameEn: 'Oil of Taggit', type: 'Contact', costGp: 400, dc: 13, effectPt: 'Poisoned e Unconscious por 24h (acorda se sofrer dano).' },
  { id: 'pale_tincture', nameEn: 'Pale Tincture', type: 'Ingested', costGp: 250, dc: 16, effectPt: '1d6 Veneno/24h (não curável até 7 sucessos).' },
  { id: 'purple_worm_poison', nameEn: 'Purple Worm Poison', type: 'Injury', costGp: 2000, dc: 21, effectPt: '10d6 (35) Veneno (metade no sucesso).' },
  { id: 'serpent_venom', nameEn: 'Serpent Venom', type: 'Injury', costGp: 200, dc: 11, effectPt: '3d6 (10) Veneno (metade no sucesso).' },
  { id: 'spiders_sting', nameEn: "Spider's Sting", type: 'Injury', costGp: 200, dc: 13, effectPt: 'Poisoned 1h (falha por 5+ = Unconscious).' },
  { id: 'torpor', nameEn: 'Torpor', type: 'Ingested', costGp: 600, dc: 15, effectPt: 'Poisoned por 4d6 horas e Incapacitated.' },
] as const;

export interface SrdTrapDef {
  id: string;
  nameEn: string;
  severity: 'nuisance' | 'deadly';
  tier: string;
  dc: number;
  damageDice: string;
}

export const SRD_TRAPS: readonly SrdTrapDef[] = [
  { id: 'collapsing_roof', nameEn: 'Collapsing Roof', severity: 'deadly', tier: '1-4', dc: 15, damageDice: '4d10' },
  { id: 'falling_net', nameEn: 'Falling Net', severity: 'nuisance', tier: '1-4', dc: 10, damageDice: '0' },
  { id: 'fire_breathing_statue', nameEn: 'Fire-Breathing Statue', severity: 'deadly', tier: '5-10', dc: 15, damageDice: '4d10' },
  { id: 'pits', nameEn: 'Hidden Pit', severity: 'nuisance', tier: '1-4', dc: 15, damageDice: '2d6' },
  { id: 'poisoned_darts', nameEn: 'Poisoned Darts', severity: 'deadly', tier: '1-4', dc: 15, damageDice: '2d10' },
  { id: 'rolling_stone', nameEn: 'Rolling Stone', severity: 'deadly', tier: '11-16', dc: 15, damageDice: '10d10' },
] as const;

/** Exact SRD 5.2 XP Budget per Character table (p. 202). */
export const SRD_XP_BUDGET_PER_CHAR: Record<number, { low: number; moderate: number; high: number }> = {
  1: { low: 50, moderate: 75, high: 100 },
  2: { low: 100, moderate: 150, high: 200 },
  3: { low: 150, moderate: 225, high: 400 },
  4: { low: 250, moderate: 375, high: 500 },
  5: { low: 500, moderate: 750, high: 1100 },
  6: { low: 600, moderate: 1000, high: 1400 },
  7: { low: 750, moderate: 1300, high: 1700 },
  8: { low: 1000, moderate: 1700, high: 2100 },
  9: { low: 1300, moderate: 2000, high: 2600 },
  10: { low: 1600, moderate: 2300, high: 3100 },
  11: { low: 1900, moderate: 2900, high: 4100 },
  12: { low: 2200, moderate: 3700, high: 4700 },
  13: { low: 2600, moderate: 4200, high: 5400 },
  14: { low: 2900, moderate: 4900, high: 6200 },
  15: { low: 3300, moderate: 5400, high: 7800 },
  16: { low: 3800, moderate: 6100, high: 9800 },
  17: { low: 4500, moderate: 7200, high: 11700 },
  18: { low: 5000, moderate: 8700, high: 14200 },
  19: { low: 5500, moderate: 10700, high: 17200 },
  20: { low: 6400, moderate: 13200, high: 22000 },
};

export function computeEncounterXpBudget(
  partyLevel: number,
  partySize: number,
  difficulty: 'low' | 'moderate' | 'high',
): number {
  const lv = Math.min(20, Math.max(1, Math.trunc(partyLevel)));
  return SRD_XP_BUDGET_PER_CHAR[lv][difficulty] * Math.max(1, Math.trunc(partySize));
}
