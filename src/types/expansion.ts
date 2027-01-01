import type { DieType, ItemRarity, SkillName, SlotKey, StatKey, WorldTime } from './rpg';

export type GameMode = 'exploration' | 'tactical' | 'camp' | 'city';
export type CombatViewMode = 'split' | 'tactical' | 'narrative';
export type AnimationIntensity = 'full' | 'balanced' | 'reduced';
export type DifficultyMode = 'historia' | 'padrao' | 'tatico' | 'pesadelo';
export type LiteraryRegister = 'classico' | 'cinematografico' | 'poetico';
export type AudioProfile = 'full' | 'sfx_only' | 'quiet';
export type CombatStance = 'balanced' | 'offensive' | 'defensive';
export type EmotionalTone = 'diplomatico' | 'ameacador' | 'sarcastico' | 'cauteloso';
export type DamageElement =
  | 'fisico'
  | 'cortante'
  | 'perfurante'
  | 'fogo'
  | 'gelo'
  | 'raio'
  | 'veneno'
  | 'sagrado'
  | 'sombrio';

export type AvatarRaceVisual = 'humano' | 'elfo' | 'anao' | 'meio-orc' | 'draconato' | 'tiefling';
export type AvatarExpression = 'determinado' | 'sombrio' | 'sereno' | 'ladino' | 'feroz';
export type AvatarBodyType = 'equilibrado' | 'esguio' | 'robusto';
export type AvatarFacialDetail =
  | 'none'
  | 'cicatriz'
  | 'tatuagem_runica'
  | 'sardas'
  | 'pintura_guerra'
  | 'tapa_olho'
  | 'olhos_arcanos';
export type AvatarBeardStyle = 'none' | 'trancada' | 'cavanhaque' | 'cerrada' | 'bigode';
export type AvatarBackdrop = 'bosque' | 'fortaleza' | 'taverna' | 'noite_estrelada' | 'caverna_brasas';
export type PortraitFrameKey = 'bronze' | 'prata' | 'ouro_draconico' | 'runas_elficas';

export interface CharacterAppearance {
  raceVisual: AvatarRaceVisual;
  bodyType: AvatarBodyType;
  expression: AvatarExpression;
  skinTone: string;
  hairStyle: number; // 0..15 (16 estilos)
  hairColor: string;
  beardStyle: AvatarBeardStyle;
  facialDetail: AvatarFacialDetail;
  primaryColor: string;
  secondaryColor: string;
  cloakColor: string;
  hideHelmet: boolean;
  backdrop: AvatarBackdrop;
  frameKey: PortraitFrameKey;
  viewMode: 'bust' | 'full';
}

export type ClassResourceType =
  | 'Foco'
  | 'Vigor'
  | 'Mana'
  | 'Energia'
  | 'Fúria'
  | 'Fé'
  | 'Inspiração';

export type TalentNodeShape = 'passive' | 'active' | 'ultimate';

export interface TalentNode {
  id: string;
  name: string;
  branch: 'base' | 'sub1' | 'sub2';
  branchName: string;
  levelReq: 1 | 2 | 3 | 5 | 8 | 10;
  shape: TalentNodeShape;
  costPoints: number;
  resourceCost: number;
  range?: number;
  aoeRadius?: number;
  aoeShape?: 'circle' | 'cone' | 'line';
  element?: DamageElement;
  damageDice?: DieType;
  description: string;
  requires?: string[];
  recommended?: boolean;
  synergyTag?: string;
  maxRank?: number;
  tier?: 1 | 2 | 3 | 4 | 5;
  gridCol?: number;
  gridRow?: number;
  nodeType?: 'active' | 'passive' | 'reaction' | 'mastery';
  weaponMastery?: 'Nick' | 'Topple' | 'Push' | 'Slow' | 'Cleave' | 'Vex';
  passiveBonusLabel?: string;
  nextRankDescription?: string;
}

export interface ClassTreeDef {
  presetId: string;
  className: string;
  resourceType: ClassResourceType;
  maxResourceBase: number;
  subclasses: [{ id: 'sub1'; name: string; desc: string }, { id: 'sub2'; name: string; desc: string }];
  nodes: TalentNode[];
}

export type TerrainType =
  | 'floor'
  | 'wall'
  | 'pillar'
  | 'tree'
  | 'water'
  | 'oil'
  | 'fire'
  | 'spikes'
  | 'high_ground'
  | 'bridge'
  | 'barrel'
  | 'brazier'
  | 'exit'
  | 'poison_cloud';

export type ArenaBiome = 'road' | 'citadel' | 'lava' | 'ship' | 'catacombs' | 'tavern';

export type EnemyRole = 'scout' | 'brute' | 'archer' | 'caster' | 'summoner' | 'boss';

export interface TacticalTile {
  x: number;
  y: number;
  terrain: TerrainType;
  elevation: number;
  hazardDamage?: number;
  revealed?: boolean;
  objectLabel?: string;
  objectUsed?: boolean;
}

export interface TacticalToken {
  id: string;
  name: string;
  team: 'hero' | 'ally' | 'enemy';
  role: EnemyRole | 'hero' | 'ally';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  tempHp: number;
  ac: number;
  atkBonus: number;
  damageDice: DieType;
  element: DamageElement;
  moveRange: number;
  moveLeft: number;
  attackRange: number;
  hasActed: boolean;
  initiative: number;
  intent: string;
  intentTargetId?: string;
  resistances: DamageElement[];
  weaknesses: DamageElement[];
  prone: boolean;
  overwatch: boolean;
  moraleBroken: boolean;
  statuses: string[];
  portraitUrl?: string;
  portraitId?: string;
  isBoss?: boolean;
  bossPhase?: 1 | 2;
  lootDropped?: boolean;
}

export interface TelegraphedZone {
  id: string;
  ownerId: string;
  name: string;
  cells: Array<{ x: number; y: number }>;
  element: DamageElement;
  damage: number;
  turnsUntilImpact: number;
}

export interface GroundLoot {
  id: string;
  x: number;
  y: number;
  gold: number;
  itemName?: string;
}

export interface FloatingCombatText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: 'crit' | 'damage' | 'heal' | 'miss' | 'poison' | 'info';
  createdAt: number;
}

export interface BattleSummary {
  victory: boolean;
  damageDealt: number;
  damageMitigated: number;
  turnsElapsed: number;
  xpEarned: number;
  goldEarned: number;
  lootItems: string[];
  enemiesDefeated: number;
}

export interface TacticalState {
  active: boolean;
  biome: ArenaBiome;
  width: number;
  height: number;
  tiles: TacticalTile[][];
  tokens: TacticalToken[];
  turnOrder: string[];
  activeTurnIdx: number;
  round: number;
  stance: CombatStance;
  reactionUsed: boolean;
  telegraphedZones: TelegraphedZone[];
  groundLoot: GroundLoot[];
  reinforcementTurns?: number;
  floatingTexts: FloatingCombatText[];
  damageDealt: number;
  damageMitigated: number;
  enemiesDefeated: number;
  darkDungeon: boolean;
  summary: BattleSummary | null;
  actionAvailable?: boolean;
  bonusActionAvailable?: boolean;
  reactionAvailable?: boolean;
  undoMoveSnapshot?: { x: number; y: number; moveLeft: number } | null;
  combatLogEntries?: Array<{
    id: string;
    text: string;
    formula?: string;
    kind: 'hit' | 'miss' | 'spell' | 'move' | 'system';
  }>;
  readyTrigger?: { actionName: string; triggerLabel: string } | null;
  weaponSet?: 'melee' | 'ranged';
  persistentSurfaces?: Array<{ x: number; y: number; kind: 'fire' | 'ice' | 'poison' | 'scorch'; turns: number }>;
  introShown?: boolean;
  encounterId?: string;
  sourceEnemyId?: string;
  sourceEnemyName?: string;
  isBossEncounter?: boolean;
  heroDying?: boolean;
  deathSaves?: { successes: number; failures: number; stabilized: boolean };
  rageActive?: boolean;
  rageTurnsLeft?: number;
  secondWindUsed?: boolean;
  tutorialDismissed?: boolean;
}

export type CompanionBehavior = 'agressivo' | 'proteger' | 'apoio' | 'manual';

export interface Companion {
  id: string;
  name: string;
  role: string;
  portraitId: string;
  hp: number;
  maxHp: number;
  ac: number;
  atkBonus: number;
  damageDice: DieType;
  affinity: number; // 0..100
  behavior: CompanionBehavior;
  recruited: boolean;
  downed: boolean;
  comboTag: string;
  bio: string;
  inventory: string[];
}

export interface PetDef {
  id: string;
  name: string;
  type: 'corvo' | 'lobo' | 'gato_arcano';
  bonusLabel: string;
  desc: string;
}

export interface MountDef {
  id: string;
  name: string;
  speedBonus: string;
  bagBonus: number;
  costGold: number;
  desc: string;
}

export interface FactionState {
  id: 'guarda' | 'guilda' | 'arcano' | 'sombras';
  name: string;
  reputation: number; // -100..100
  perkLabel: string;
}

export interface ReputationValues {
  honra: number;
  astucia: number;
  compaixao: number;
  temor: number;
}

export interface SkillChallenge {
  id: string;
  title: string;
  description: string;
  successes: number;
  failures: number;
  requiredSuccesses: number;
  maxFailures: number;
  active: boolean;
}

export interface BountyContract {
  id: string;
  title: string;
  target: string;
  rewardGold: number;
  rewardXp: number;
  factionId: FactionState['id'];
  status: 'disponivel' | 'ativo' | 'concluido';
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  category: 'combate' | 'exploracao' | 'heroi' | 'dados' | 'segredo';
  target: number;
  titleReward?: string;
  skinUnlock?: string;
  frameUnlock?: PortraitFrameKey;
}

export interface HallOfFameEntry {
  id: string;
  heroName: string;
  title?: string;
  archetype: string;
  scenarioTitle: string;
  level: number;
  difficulty: DifficultyMode;
  outcome: 'vitoria' | 'caido';
  endingType?: string;
  finishedAt: number;
}

export interface GlobalStats {
  totalD20Rolled: number;
  totalCrits: number;
  totalFumbles: number;
  totalDamageDealt: number;
  totalGoldEarned: number;
  enemiesSlain: number;
  playTimeSeconds: number;
  bossesDefeated: number;
}

export interface MetaProfile {
  unlockedSkins: string[]; // Starts ONLY with ['obsidian']
  completedScenarios: string[];
  bestDifficultyByScenario: Record<string, DifficultyMode>;
  unlockedAchievements: string[];
  achievementProgress: Record<string, number>;
  hallOfFame: HallOfFameEntry[];
  unlockedTitles: string[];
  unlockedFrames: PortraitFrameKey[];
  unlockedEndings: string[];
  stats: GlobalStats;
  villageLevel: number;
  tutorialChecklist: Record<string, boolean>;
  dismissedHints: string[];
}

export interface CraftingRecipe {
  id: string;
  name: string;
  kind: 'forge' | 'alchemy' | 'cooking';
  materials: Record<string, number>;
  resultItem: string;
  resultQty?: number;
  rarity: ItemRarity;
  desc: string;
  buffLabel?: string;
}

export interface RuneDef {
  id: string;
  name: string;
  element: DamageElement;
  atkBonus: number;
  acBonus: number;
  desc: string;
}

export interface ItemSetDef {
  id: string;
  name: string;
  keywords: string[];
  bonus2: string;
  bonus4: string;
}

export interface MapPin {
  id: string;
  nodeId: string;
  label: string;
  color: string;
}

export interface DungeonRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: 'start' | 'normal' | 'treasure' | 'trap' | 'shrine' | 'boss';
  visited: boolean;
  locked: boolean;
  connections: string[];
}

export interface KeyDecision {
  id: string;
  title: string;
  choice: string;
  timestamp: number;
  worldTime: WorldTime;
}

export interface ActiveLoan {
  amountOwed: number;
  turnsRemaining: number;
}

export interface ReadableBook {
  id: string;
  title: string;
  author: string;
  content: string;
}

export interface VisualPuzzle {
  id: string;
  title: string;
  hint: string;
  solution: number[];
  symbols: string[];
  solved: boolean;
}

export interface BuybackItem {
  name: string;
  sellPrice: number;
  quantity: number;
}

export interface AccessibilitySettings {
  colorblindMode: boolean;
  dyslexicFont: boolean;
  highContrast: boolean;
  animationIntensity: AnimationIntensity;
  hapticsEnabled: boolean;
  suppliesMode: boolean;
  instructorMode: boolean;
  literaryRegister: LiteraryRegister;
  audioProfile: AudioProfile;
  criticalEffectsExtra: boolean;
}

export interface QuickBeltSlot {
  index: number;
  itemId: string | null;
}

export type AmmoType = 'normal' | 'incendiaria' | 'perfurante' | 'gelo';

export interface CustomScenarioConfig {
  title: string;
  description: string;
  difficultyStars: 1 | 2 | 3 | 4 | 5;
  biome: ArenaBiome;
  bossName: string;
  locations: [string, string, string];
}

export type ExtendedSkillName = SkillName;
export type ExtendedSlotKey = SlotKey;
export type ExtendedStatKey = StatKey;
