import { CURRENT_SCHEMA_VERSION, HERO_PRESETS, SCENARIOS, createCampaignState } from '../data/presets';
import { createItem, normalizeCurrency } from '../data/items';
import { getNextLevelXp } from '../data/rules';
import type {
  CampaignState,
  InventoryItem,
  SlotKey,
  StatKey,
  StoryMessage,
  CodexEntry,
  ScenarioKey,
} from '../types/rpg';
import { generateId, clamp } from '../utils/id';

const SLOTS: SlotKey[] = ['head', 'armor', 'melee', 'ranged', 'offhand', 'hands', 'boots', 'relic'];
const STATS: StatKey[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];

function normalizeItem(raw: unknown): InventoryItem | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed ? createItem(trimmed) : null;
  }
  if (typeof raw === 'object') {
    const obj = raw as Partial<InventoryItem>;
    if (!obj.name || typeof obj.name !== 'string') return null;
    const base = createItem(obj.name);
    return {
      ...base,
      ...obj,
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : generateId(),
      quantity: typeof obj.quantity === 'number' && obj.quantity >= 1 ? Math.floor(obj.quantity) : 1,
      value: typeof obj.value === 'number' && obj.value >= 0 ? obj.value : base.value,
    };
  }
  return null;
}

export function migrateCampaignState(raw: unknown): CampaignState {
  if (!raw || typeof raw !== 'object') {
    return createCampaignState();
  }

  const input = raw as Record<string, unknown>;
  const scenarioKeyRaw = typeof input.scenarioKey === 'string' ? input.scenarioKey : 'general';
  const scenarioKey: ScenarioKey =
    scenarioKeyRaw in SCENARIOS ? (scenarioKeyRaw as ScenarioKey) : 'general';
  const scenario = SCENARIOS[scenarioKey];
  const fallback = createCampaignState(scenarioKey, HERO_PRESETS[0]);

  const rawHero = (input.hero && typeof input.hero === 'object'
    ? input.hero
    : {}) as Record<string, unknown>;

  const rawStats = (rawHero.stats && typeof rawHero.stats === 'object'
    ? rawHero.stats
    : {}) as Record<string, unknown>;
  const stats = { ...fallback.hero.stats };
  STATS.forEach((k) => {
    const v = Number(rawStats[k]);
    if (Number.isFinite(v) && v >= 1 && v <= 30) {
      stats[k] = Math.round(v);
    }
  });

  const rawEquipped = (rawHero.equipped && typeof rawHero.equipped === 'object'
    ? rawHero.equipped
    : {}) as Record<string, unknown>;
  const equipped = { ...fallback.hero.equipped };
  const hasExplicitEquipped = Object.keys(rawEquipped).length > 0;
  SLOTS.forEach((slot) => {
    if (hasExplicitEquipped) {
      equipped[slot] = slot in rawEquipped ? normalizeItem(rawEquipped[slot]) : null;
    } else {
      equipped[slot] = fallback.hero.equipped[slot];
    }
  });

  const backpack: InventoryItem[] = Array.isArray(rawHero.backpack)
    ? rawHero.backpack.map(normalizeItem).filter((x): x is InventoryItem => x !== null)
    : [...fallback.hero.backpack];

  const level = Math.max(1, Math.round(Number(rawHero.level) || 1));
  const maxHp = Math.max(6, Math.round(Number(rawHero.maxHp) || fallback.hero.maxHp));
  const hp = clamp(
    rawHero.hp !== undefined ? Math.round(Number(rawHero.hp)) : maxHp,
    0,
    maxHp,
  );
  const xp = Math.max(0, Math.round(Number(rawHero.xp) || 0));
  const nextLevelXp = Math.max(50, Math.round(Number(rawHero.nextLevelXp) || getNextLevelXp(level)));

  const rawCurrency = (rawHero.currency && typeof rawHero.currency === 'object'
    ? rawHero.currency
    : null) as Record<string, unknown> | null;
  const currency = rawCurrency
    ? normalizeCurrency({
        gold: Number(rawCurrency.gold) || 0,
        silver: Number(rawCurrency.silver) || 0,
        copper: Number(rawCurrency.copper) || 0,
      })
    : { ...fallback.hero.currency };

  const messages: StoryMessage[] = Array.isArray(input.messages)
    ? input.messages
        .map((m): StoryMessage | null => {
          if (!m || typeof m !== 'object') return null;
          const msg = m as Partial<StoryMessage>;
          if (typeof msg.text !== 'string') return null;
          const role =
            msg.role === 'dm' ||
            msg.role === 'player' ||
            msg.role === 'roll' ||
            msg.role === 'loot' ||
            msg.role === 'system'
              ? msg.role
              : 'dm';
          return {
            id: typeof msg.id === 'string' && msg.id ? msg.id : generateId(),
            role,
            text: msg.text,
            timestamp: typeof msg.timestamp === 'number' ? msg.timestamp : Date.now(),
            isNew: false,
          };
        })
        .filter((x): x is StoryMessage => x !== null)
    : fallback.messages;

  const codex: CodexEntry[] = Array.isArray(input.codex)
    ? input.codex
        .map((c): CodexEntry | null => {
          if (!c || typeof c !== 'object') return null;
          const entry = c as Partial<CodexEntry>;
          if (!entry.name || typeof entry.name !== 'string') return null;
          return {
            id: typeof entry.id === 'string' && entry.id ? entry.id : generateId(),
            name: entry.name,
            note: typeof entry.note === 'string' ? entry.note : '',
          };
        })
        .filter((x): x is CodexEntry => x !== null)
    : fallback.codex;

  const rawPreset =
    HERO_PRESETS.find((p) => p.id === rawHero.presetId || p.name === rawHero.name) ||
    HERO_PRESETS[0];

  const heroName =
    typeof rawHero.name === 'string' && rawHero.name.trim()
      ? rawHero.name.trim()
      : fallback.hero.name;

  const heroArchetype =
    typeof rawHero.archetype === 'string' && rawHero.archetype.trim()
      ? rawHero.archetype.trim()
      : fallback.hero.archetype;

  return {
    ...(input as Partial<CampaignState>),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: typeof input.id === 'string' && input.id ? input.id : generateId(),
    scenarioKey,
    title: typeof input.title === 'string' && input.title.trim() ? input.title : scenario.title,
    memory: typeof input.memory === 'string' && input.memory.trim() ? input.memory : scenario.memory,
    hero: {
      ...(rawHero as Partial<CampaignState['hero']>),
      name: heroName,
      race: typeof rawHero.race === 'string' && rawHero.race.trim() ? rawHero.race.trim() : undefined,
      archetype: heroArchetype,
      background:
        typeof rawHero.background === 'string' && rawHero.background.trim()
          ? rawHero.background.trim()
          : undefined,
      alignment:
        typeof rawHero.alignment === 'string' && rawHero.alignment.trim()
          ? rawHero.alignment.trim()
          : undefined,
      backstory:
        typeof rawHero.backstory === 'string' && rawHero.backstory.trim()
          ? rawHero.backstory.trim()
          : undefined,
      presetId: typeof rawHero.presetId === 'string' ? rawHero.presetId : rawPreset.id,
      portraitId:
        typeof rawHero.portraitId === 'string'
          ? (rawHero.portraitId as CampaignState['hero']['portraitId'])
          : rawPreset.portraitId,
      portraitUrl: typeof rawHero.portraitUrl === 'string' ? rawHero.portraitUrl : undefined,
      level,
      xp,
      nextLevelXp,
      hp,
      maxHp,
      stats,
      equipped,
      backpack,
      currency,
      conditions: Array.isArray(rawHero.conditions)
        ? (rawHero.conditions as CampaignState['hero']['conditions']).map((c) => ({
            ...c,
            id: c.id || generateId(),
          }))
        : [],
      deathSaves:
        rawHero.deathSaves && typeof rawHero.deathSaves === 'object'
          ? {
              successes: clamp(Number((rawHero.deathSaves as { successes?: number }).successes) || 0, 0, 3),
              failures: clamp(Number((rawHero.deathSaves as { failures?: number }).failures) || 0, 0, 3),
              stabilized: Boolean((rawHero.deathSaves as { stabilized?: boolean }).stabilized),
            }
          : { successes: 0, failures: 0, stabilized: false },
      proficiencies: Array.isArray(rawHero.proficiencies)
        ? (rawHero.proficiencies as CampaignState['hero']['proficiencies'])
        : [...rawPreset.proficiencies],
      classAbility:
        rawHero.classAbility && typeof rawHero.classAbility === 'object'
          ? {
              ...(rawHero.classAbility as NonNullable<CampaignState['hero']['classAbility']>),
              id: (rawHero.classAbility as { id?: string }).id || generateId(),
            }
          : {
              id: generateId(),
              ...rawPreset.classAbility,
              charges: rawPreset.classAbility.maxCharges,
            },
      pendingLevelUps: Math.max(0, Math.round(Number(rawHero.pendingLevelUps) || 0)),
    },
    codex,
    quests: Array.isArray(input.quests)
      ? (input.quests as CampaignState['quests']).map((q) => ({ ...q, id: q.id || generateId() }))
      : fallback.quests,
    npcs: Array.isArray(input.npcs)
      ? (input.npcs as CampaignState['npcs']).map((n) => ({ ...n, id: n.id || generateId() }))
      : fallback.npcs,
    bestiary: Array.isArray(input.bestiary)
      ? (input.bestiary as CampaignState['bestiary']).map((b) => ({
          ...b,
          id: b.id || generateId(),
        }))
      : [],
    notes: Array.isArray(input.notes)
      ? (input.notes as CampaignState['notes']).map((n) => ({ ...n, id: n.id || generateId() }))
      : [],
    mapNodes:
      Array.isArray(input.mapNodes) && input.mapNodes.length > 0
        ? (input.mapNodes as CampaignState['mapNodes'])
        : fallback.mapNodes,
    activeEnemy:
      input.activeEnemy && typeof input.activeEnemy === 'object'
        ? (input.activeEnemy as CampaignState['activeEnemy'])
        : null,
    activeTacticalBattle:
      input.activeTacticalBattle && typeof input.activeTacticalBattle === 'object'
        ? (input.activeTacticalBattle as CampaignState['activeTacticalBattle'])
        : null,
    pendingCheck:
      input.pendingCheck && typeof input.pendingCheck === 'object'
        ? (input.pendingCheck as CampaignState['pendingCheck'])
        : null,
    suggestions:
      Array.isArray(input.suggestions) && input.suggestions.length > 0
        ? input.suggestions.map(String)
        : fallback.suggestions,
    messages: messages.length > 0 ? messages : fallback.messages,
    rollHistory: Array.isArray(input.rollHistory)
      ? (input.rollHistory as CampaignState['rollHistory'])
          .slice(0, 10)
          .map((r) => ({ ...r, id: r.id || generateId() }))
      : [],
    worldTime:
      input.worldTime === 'Amanhecer' ||
      input.worldTime === 'Tarde' ||
      input.worldTime === 'Crepúsculo' ||
      input.worldTime === 'Noite'
        ? input.worldTime
        : 'Tarde',
    weather:
      input.weather === 'Ensolarado' ||
      input.weather === 'Nevoeiro' ||
      input.weather === 'Tempestade' ||
      input.weather === 'Neve'
        ? input.weather
        : scenario.weather,
    turnCount: Math.max(0, Math.round(Number(input.turnCount) || 0)),
    localStage:
      input.localStage === 'exploration' ||
      input.localStage === 'encounter' ||
      input.localStage === 'merchant' ||
      input.localStage === 'combat' ||
      input.localStage === 'boss'
        ? input.localStage
        : 'exploration',
    localStageProgress: Math.max(0, Math.round(Number(input.localStageProgress) || 0)),
    lastActionText: typeof input.lastActionText === 'string' ? input.lastActionText : '',
    lastUpdatedAt: typeof input.lastUpdatedAt === 'number' ? input.lastUpdatedAt : Date.now(),
    heroFallen: Boolean(input.heroFallen),
    abilityBuffActive:
      input.abilityBuffActive && typeof input.abilityBuffActive === 'object'
        ? (input.abilityBuffActive as CampaignState['abilityBuffActive'])
        : null,
  };
}
