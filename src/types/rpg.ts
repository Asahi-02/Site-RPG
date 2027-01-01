import type {
  CharacterAppearance,
  CombatStance,
  CombatViewMode,
  DifficultyMode,
  GameMode,
  KeyDecision,
  ReputationValues,
  TacticalState,
} from './expansion';

export type StatKey = 'FOR' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR';

export type SlotKey =
  | 'head'
  | 'armor'
  | 'melee'
  | 'ranged'
  | 'offhand'
  | 'hands'
  | 'boots'
  | 'relic';

export type ItemRarity = 'comum' | 'incomum' | 'raro' | 'epico' | 'lendario';

export type ItemIconKey =
  | 'hood'
  | 'head'
  | 'armor'
  | 'melee'
  | 'ranged'
  | 'dagger'
  | 'shield'
  | 'hands'
  | 'boots'
  | 'relic'
  | 'potion'
  | 'torch'
  | 'bag'
  | 'arrows'
  | 'scroll'
  | 'ring'
  | 'whetstone'
  | 'instrument'
  | 'axe'
  | 'hammer';

export type ItemCategory = 'all' | 'weapon' | 'armor' | 'potion' | 'relic';

export type DieType = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20';

export type RollMode = 'normal' | 'advantage' | 'disadvantage';

export type ConditionType =
  | 'envenenado'
  | 'sangrando'
  | 'abencoado'
  | 'furtivo'
  | 'atordoado';

export interface HeroCondition {
  id: string;
  type: ConditionType;
  label: string;
  turnsRemaining: number;
  description: string;
}

export type SkillName =
  | 'Acrobacia'
  | 'Arcanismo'
  | 'Atletismo'
  | 'Atuação'
  | 'Enganação'
  | 'Furtividade'
  | 'História'
  | 'Intimidação'
  | 'Intuição'
  | 'Investigação'
  | 'Lidar com Animais'
  | 'Medicina'
  | 'Natureza'
  | 'Percepção'
  | 'Persuasão'
  | 'Prestidigitação'
  | 'Religião'
  | 'Sobrevivência';

export interface ClassAbility {
  id: string;
  name: string;
  description: string;
  restType: 'short' | 'long';
  charges: number;
  maxCharges: number;
  effectType: 'attack_buff' | 'defense_buff' | 'heal' | 'stealth' | 'arcane_burst' | 'inspire';
}

export interface ItemEnchantment {
  label: string;
  atkBonus: number;
  acBonus: number;
  turnsRemaining: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  slot: SlotKey | null;
  ac: number;
  atk: number;
  bonusText: string;
  icon: ItemIconKey;
  consumable: boolean;
  stackable?: boolean;
  quantity: number;
  rarity: ItemRarity;
  damageDice?: DieType;
  durability?: number;
  maxDurability?: number;
  enchantment?: ItemEnchantment | null;
  desc: string;
  value: number;
  healAmount?: number;
  customForged?: boolean;
  imageUrl?: string;
}

export interface Currency {
  gold: number;
  silver: number;
  copper: number;
}

export interface DeathSaves {
  successes: number;
  failures: number;
  stabilized: boolean;
}

export type PortraitId =
  | 'archer'
  | 'knight'
  | 'mage'
  | 'rogue'
  | 'paladin'
  | 'barbarian'
  | 'bard'
  | 'cleric';

export interface CampBuffEffect {
  label: string;
  bonusMaxHp?: number;
  tempHp?: number;
  atkBonus?: number;
  saveConBonus?: number;
  perceptionAdv?: boolean;
}

export interface Hero {
  name: string;
  race?: string;
  archetype: string;
  background?: string;
  alignment?: string;
  backstory?: string;
  presetId?: string;
  portraitId?: PortraitId;
  portraitUrl?: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  hp: number;
  maxHp: number;
  stats: Record<StatKey, number>;
  equipped: Record<SlotKey, InventoryItem | null>;
  backpack: InventoryItem[];
  currency: Currency;
  conditions: HeroCondition[];
  deathSaves: DeathSaves;
  proficiencies: SkillName[];
  expertises?: SkillName[];
  multiclassLevels?: Record<string, number>;
  classAbility: ClassAbility | null;
  pendingLevelUps: number;
  appearance?: CharacterAppearance;
  talentPoints?: number;
  unlockedTalents?: string[];
  talentRanks?: Record<string, number>;
  actionDockOrder?: string[];
  speciesKey?: string;
  classKey?: string;
  backgroundKey?: string;
  originFeat?: string;
  cantrips?: string[];
  level1Spells?: string[];
  classResource?: number;
  maxClassResource?: number;
  stance?: CombatStance;
  tempHp?: number;
  title?: string;
  companionId?: string | null;
  petId?: string | null;
  mountId?: string | null;
  companionAffinity?: number;
  campBuff?: string | null;
  campBuffEffect?: CampBuffEffect | null;
  secondWindUsed?: boolean;
  rageActive?: boolean;
  rageTurnsLeft?: number;
  ragesRemaining?: number;
  ragesMax?: number;
  bagCapacity?: number;
  activeAmmo?: 'normal' | 'incendiaria' | 'perfurante' | 'gelo';
  exhaustion?: number;
  heroicInspiration?: boolean;
  concentratingOn?: string | null;
  subclass?: string;
  spellSlots?: Record<number, { used: number; max: number }>;
}

export interface Enemy {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  ac: number;
  intent: string;
  damageDice: DieType;
  atkBonus: number;
  xpReward: number;
  goldReward: number;
  lootItem?: string;
  lastDamageObserved?: number;
}

export interface SkillCheck {
  stat: StatKey;
  label: string;
  dc: number;
  reason: string;
  isCombat?: boolean;
  skill?: SkillName;
  rollMode?: RollMode;
}

export type MessageRole = 'dm' | 'player' | 'roll' | 'loot' | 'system';

export interface StoryMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
  isNew?: boolean;
}

export interface CodexEntry {
  id: string;
  name: string;
  note: string;
}

export type QuestStatus = 'ativa' | 'concluida' | 'falha';

export interface Quest {
  id: string;
  title: string;
  description: string;
  status: QuestStatus;
  xpReward?: number;
}

export type NPCRelation = 'aliado' | 'neutro' | 'hostil';

export interface NPC {
  id: string;
  name: string;
  role: string;
  relation: NPCRelation;
  location: string;
  notes?: string;
}

export interface BestiaryEntry {
  id: string;
  name: string;
  ac: number;
  damageObserved: string;
  victories: number;
}

export interface PersonalNote {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export type MapNodeStatus = 'current' | 'discovered' | 'locked';

export interface MapNode {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  connections: string[];
  status: MapNodeStatus;
}

export interface RollHistoryEntry {
  id: string;
  label: string;
  stat: StatKey | 'DANO' | 'MORTE';
  dieType: DieType;
  raw: number;
  rawSecondary?: number;
  rollMode: RollMode;
  mod: number;
  total: number;
  targetDc: number | null;
  verdictLabel: string;
  isGood: boolean;
  timestamp: number;
}

export type WorldTime = 'Amanhecer' | 'Tarde' | 'Crepúsculo' | 'Noite';

export type WeatherType = 'Ensolarado' | 'Nevoeiro' | 'Tempestade' | 'Neve';

export type LocalStage = 'exploration' | 'encounter' | 'merchant' | 'combat' | 'boss' | 'epilogue';

export type ScenarioKey =
  | 'general'
  | 'citadel'
  | 'dragon'
  | 'tavern'
  | 'catacombs'
  | 'port'
  | 'eclipse'
  | 'custom';

export interface CampaignState {
  schemaVersion: number;
  id: string;
  scenarioKey: ScenarioKey;
  title: string;
  memory: string;
  hero: Hero;
  codex: CodexEntry[];
  quests: Quest[];
  npcs: NPC[];
  bestiary: BestiaryEntry[];
  notes: PersonalNote[];
  mapNodes: MapNode[];
  activeEnemy: Enemy | null;
  pendingCheck: SkillCheck | null;
  suggestions: string[];
  messages: StoryMessage[];
  rollHistory: RollHistoryEntry[];
  worldTime: WorldTime;
  weather: WeatherType;
  turnCount: number;
  localStage: LocalStage;
  localStageProgress: number;
  lastActionText: string;
  lastUpdatedAt: number;
  heroFallen: boolean;
  abilityBuffActive?: {
    atkBonus: number;
    acBonus: number;
    advantage: boolean;
    turns: number;
  } | null;
  difficulty?: DifficultyMode;
  gameMode?: GameMode;
  combatViewMode?: CombatViewMode;
  reputation?: ReputationValues & { factions?: Record<string, number> };
  worldDay?: number;
  decisionsLog?: KeyDecision[];
  materials?: Record<string, number>;
  stash?: InventoryItem[];
  buyback?: InventoryItem[];
  villageInvested?: number;
  loanBalance?: number;
  enemiesDefeated?: number;
  customScenarioMeta?: {
    stars: number;
    biome: string;
    bossName: string;
    locations: string[];
  };
  favoritedMessageIds?: string[];
  readBookIds?: string[];
  activeRumors?: string[];
  discoveredNodeIds?: string[];
  mapPins?: Array<{ id: string; label: string; x: number; y: number }>;
  activeContracts?: string[];
  completedContracts?: string[];
  trackedContractId?: string | null;
  contractProgress?: Record<string, number>;
  cluesDiscovered?: string[];
  collectedNodeIds?: string[];
  consequenceFlags?: string[];
  factionReputation?: Record<'guarda' | 'guilda' | 'arcano' | 'sombras', number>;
  encounterDirector?: {
    activeEncounterId?: string;
    sourceEnemyId?: string;
    enemyName?: string;
    isBoss?: boolean;
    parleyResolved?: boolean;
  } | null;
  dungeonRooms?: import('./expansion').DungeonRoom[];
  bookReadingMode?: boolean;
  trophies?: string[];
  companionApproval?: Record<string, number>;
  campDialogueSeen?: string[];
  bossesDefeatedCount?: number;
  activeSkillChallenge?: {
    id: string;
    title: string;
    successes: number;
    failures: number;
    requiredSuccesses: number;
    maxFailures: number;
    active: boolean;
  } | null;
  activeTacticalBattle?: TacticalState | null;
  runStats?: {
    damageDealt: number;
    damageMitigated: number;
    turnsPlayed: number;
    fumbles: number;
    crits: number;
  };
}

export interface DMResponse {
  narration: string;
  skillCheck: SkillCheck | null;
  hpDelta: number;
  xpDelta?: number;
  goldDelta?: number;
  itemAdded?: string | null;
  itemsAdded?: string[];
  itemsRemoved?: string[];
  codexEntry?: { name: string; note: string } | null;
  questUpdate?: { title: string; description?: string; status: QuestStatus } | null;
  npcMet?: { name: string; role: string; relation: NPCRelation; location: string } | null;
  enemyEncounter?: {
    name: string;
    hp: number;
    ac: number;
    intent: string;
    damageDice: DieType;
    atkBonus?: number;
    xpReward?: number;
    goldReward?: number;
    lootItem?: string;
  } | null;
  conditionAdded?: {
    type: ConditionType;
    label?: string;
    turnsRemaining?: number;
    description?: string;
  } | null;
  weatherChange?: WeatherType | null;
  memoryUpdate?: string;
  suggestions?: string[];
  nextLocalStage?: LocalStage;
  nextLocalProgress?: number;
  clueId?: string;
  consequenceFlag?: string;
  factionDelta?: { factionId: 'guarda' | 'guilda' | 'arcano' | 'sombras'; delta: number };
}

export type ThemeKey = 'grimoire' | 'parchment' | 'elven' | 'obsidian';
export type DiceSkinKey =
  | 'obsidian'
  | 'ruby'
  | 'ivory'
  | 'emerald'
  | 'steel'
  | 'arcane'
  | 'bone'
  | 'celestial'
  | 'shattered'
  | 'luckyGold';
export type DMStyle = 'sombrio' | 'epico' | 'comico' | 'brutal';
export type NarrativeLength = 'curta' | 'media' | 'longa';
export type FontScale = 'sm' | 'md' | 'lg';
export type AmbientSoundKey = 'off' | 'forest' | 'rain' | 'tavern' | 'dungeon';

export interface Settings {
  apiKey: string;
  sessionOnlyKey: boolean;
  proxyUrl: string;
  model: string;
  theme: ThemeKey;
  skin: DiceSkinKey;
  dmStyle: DMStyle;
  narrativeLength: NarrativeLength;
  typewriterEnabled: boolean;
  fastRoll: boolean;
  muted: boolean;
  masterVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  ambientSound: AmbientSoundKey;
  ttsAuto: boolean;
  fontScale: FontScale;
  onboardingSeen: boolean;
  colorblindMode?: boolean;
  dyslexicFont?: boolean;
  highContrast?: boolean;
  animationIntensity?: 'full' | 'balanced' | 'reduced';
  hapticsEnabled?: boolean;
  suppliesMode?: boolean;
  instructorMode?: boolean;
  literaryRegister?: 'classico' | 'cinematografico' | 'poetico';
  audioProfile?: 'full' | 'sfx_only' | 'quiet';
  criticalEffectsExtra?: boolean;
  showCampApprovalSpoilers?: boolean;
}

export type SoundCue =
  | 'tumble'
  | 'step'
  | 'success'
  | 'crit'
  | 'fail'
  | 'metal'
  | 'leather'
  | 'potion'
  | 'coins'
  | 'pageTurn'
  | 'fanfare'
  | 'damageHit';

export type ToastKind = 'info' | 'warning' | 'error' | 'success';

export interface ToastMessage {
  id: string;
  kind: ToastKind;
  title: string;
  message: string;
}

export type SideEffect =
  | { type: 'sound'; cue: SoundCue }
  | { type: 'highlightAdded'; itemId: string | null }
  | { type: 'highlightEquipped'; slot: SlotKey | null }
  | { type: 'toast'; kind: ToastKind; title: string; message: string }
  | { type: 'mobileBadge'; tab: 'inventory' | 'codex' }
  | { type: 'backpackFull'; pendingItem: InventoryItem; source: 'unequip' | 'loot' | 'forge' | 'buy'; unequipSlot?: SlotKey };

export interface PendingBackpackOverflow {
  pendingItem: InventoryItem;
  source: 'unequip' | 'loot' | 'forge' | 'buy';
  unequipSlot?: SlotKey;
}

export interface SaveSlotMeta {
  slotIndex: number;
  campaignId: string;
  heroName: string;
  archetype: string;
  level: number;
  scenarioTitle: string;
  hp: number;
  maxHp: number;
  updatedAt: number;
}

export interface SavedCharacterSheet {
  id: string;
  presetId: string;
  name: string;
  race: string;
  archetype: string;
  background: string;
  alignment: string;
  backstory: string;
  portraitId: PortraitId;
  portraitUrl?: string;
  stats: Record<StatKey, number>;
  proficiencies: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
  updatedAt: number;
}

export interface DiceRollModifierBreakdown {
  label: string;
  value: number;
}

export interface DiceRollConfig {
  mode: 'home' | 'game' | 'damage' | 'death';
  dieType: DieType;
  stat: StatKey | 'DANO' | 'MORTE';
  pending: SkillCheck | null;
  mod: number;
  modBreakdown: DiceRollModifierBreakdown[];
  isCombatRoll: boolean;
  rollMode: RollMode;
  targetDc: number | null;
  title: string;
  isCritDamage?: boolean;
  enemyName?: string;
  nonce: number;
}

export interface DiceRollResult {
  dieType: DieType;
  raw: number;
  rawSecondary?: number;
  rollMode: RollMode;
  mod: number;
  total: number;
  targetDc: number | null;
  verdictLabel: string;
  isGood: boolean;
  isCrit: boolean;
  isFumble: boolean;
}

export interface HeroPreset {
  id: string;
  name: string;
  archetype: string;
  portraitId: PortraitId;
  desc: string;
  stats: Record<StatKey, number>;
  equipped: Record<SlotKey, string>;
  backpack: string[];
  proficiencies: SkillName[];
  classAbility: Omit<ClassAbility, 'id' | 'charges'>;
  startingGold: number;
}

export interface ScenarioDef {
  key: ScenarioKey;
  tag: string;
  title: string;
  desc: string;
  memory: string;
  opening: string;
  weather: WeatherType;
  suggestedAmbient: AmbientSoundKey;
  codex: Array<{ name: string; note: string }>;
  quests: Array<{ title: string; description: string; xpReward: number }>;
  npcs: Array<{ name: string; role: string; relation: NPCRelation; location: string }>;
  mapNodes: MapNode[];
  suggestions: string[];
  enemies: Array<{
    name: string;
    hp: number;
    ac: number;
    intent: string;
    damageDice: DieType;
    atkBonus: number;
    xpReward: number;
    goldReward: number;
    lootItem: string;
  }>;
  boss: {
    name: string;
    hp: number;
    ac: number;
    intent: string;
    damageDice: DieType;
    atkBonus: number;
    xpReward: number;
    goldReward: number;
    lootItem: string;
  };
}

export interface DiceSkinDef {
  name: string;
  baseRGB: [number, number, number];
  highlightRGB: [number, number, number];
  edge: string;
  num: string;
  critGlow: string;
  fumbleGlow: string;
}
