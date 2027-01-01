import { SCENARIO_PROGRESSION } from '../data/scenariosMeta';
import { RECRUITABLE_COMPANIONS } from '../data/worldContent';
import type { ArenaBiome, Companion, TacticalState } from '../types/expansion';
import type { CampaignState, Enemy, InventoryItem } from '../types/rpg';
import { createTacticalBattle } from './tacticalEngine';

export interface EncounterOptions {
  biomeOverride?: ArenaBiome;
  darkDungeon?: boolean;
  isBossOverride?: boolean;
  encounterId?: string;
}

export interface VictorySummaryData {
  enemyName: string;
  wasBoss: boolean;
  xpGain: number;
  goldGain: number;
  lootItems: InventoryItem[];
  questsUpdated: string[];
  companionReaction?: string | null;
  pendingLevelUps: number;
}

/**
 * Resolve sempre o(s) companheiro(s) recrutados (ex.: Bram) em TODAS as entradas de batalha.
 * Garante ARTHUR-04 / CLARA-02.
 */
export function resolveActiveCompanions(state: CampaignState): Companion[] {
  return RECRUITABLE_COMPANIONS.map((c) => ({
    ...c,
    recruited: state.hero.companionId === c.id,
  }));
}

/**
 * Constrói a arena tática unificada com EncounterDirector metadata (encounterId, sourceEnemyId, isBossEncounter),
 * incluindo automaticamente companheiros recrutados e respeitando bioma e iluminação do cenário.
 */
export function createEncounterBattle(
  state: CampaignState,
  enemy: Enemy,
  opts: EncounterOptions = {},
): TacticalState {
  const prog = SCENARIO_PROGRESSION[state.scenarioKey] || SCENARIO_PROGRESSION.general;
  const biome = opts.biomeOverride || (state.customScenarioMeta?.biome as ArenaBiome) || prog.biome;
  const darkDungeon = opts.darkDungeon ?? state.scenarioKey === 'catacombs';
  const companions = resolveActiveCompanions(state);

  const battle = createTacticalBattle(state.hero, enemy, biome, companions, darkDungeon);
  const isBoss =
    opts.isBossOverride !== undefined
      ? opts.isBossOverride
      : enemy.maxHp >= 24 || battle.tokens.some((t) => t.team === 'enemy' && t.isBoss);

  return {
    ...battle,
    introShown: false,
    encounterId: opts.encounterId || `enc_${enemy.id}`,
    sourceEnemyId: enemy.id,
    sourceEnemyName: enemy.name,
    isBossEncounter: isBoss,
    rageActive: Boolean(state.hero.rageActive),
    rageTurnsLeft: state.hero.rageTurnsLeft || 0,
    secondWindUsed: Boolean(state.hero.secondWindUsed),
  };
}

export function getCompanionVictoryLine(
  state: CampaignState,
  enemyName: string,
  wasBoss: boolean,
): string | null {
  if (!state.hero.companionId) return null;
  const comp = RECRUITABLE_COMPANIONS.find((c) => c.id === state.hero.companionId);
  if (!comp) return null;
  if (comp.id === 'comp_lira') {
    return wasBoss
      ? `${comp.name}: “Que final memorável! ${enemyName} já virou verso na minha próxima balada!”`
      : `${comp.name}: “Bela execução contra ${enemyName}. Guarde um gole de vinho para comemorar.”`;
  }
  if (comp.id === 'comp_soren') {
    return wasBoss
      ? `${comp.name}: “Poucos sobreviveriam a ${enemyName}. Bom trabalho em campo.”`
      : `${comp.name}: “Limpo e silencioso. Os arredores parecem seguros por enquanto.”`;
  }
  return wasBoss
    ? `${comp.name}: “${enemyName} caiu perante nossa espada! A Estrada lembrará este dia.”`
    : `${comp.name}: “Bom combate, ${state.hero.name}. Vamos recolher o que restou e seguir.”`;
}

export function matchesEnemyName(a: string, b: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase();
  return norm(a) === norm(b) || norm(a).includes(norm(b)) || norm(b).includes(norm(a));
}
