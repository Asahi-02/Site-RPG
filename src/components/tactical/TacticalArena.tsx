import { useEffect, useMemo, useRef, useState } from 'react';
import { rollDie } from '../../data/rules';
import { heroHasArcaneShieldAccess } from '../../engine/srd52/heroSelectors';
import {
  checkElementalCombo,
  computeCombatPreview,
  findShortestPath,
  getAoECells,
  getDirectionalConeCells,
  getDirectionalLineCells,
  getReachableCells,
  hasLineOfSight,
  resolveAoESaveDamage,
  revealAroundHero,
  stepEnemyAI,
  wouldProvokeAoO,
} from '../../engine/tacticalEngine';
import type {
  AnimationIntensity,
  CombatStance,
  CombatViewMode,
  DamageElement,
  TacticalState,
  TerrainType,
} from '../../types/expansion';
import type { PortraitId } from '../../types/rpg';
import { generateId } from '../../utils/id';
import { ARENA_MAPS, resolveEnemyPortraitUrl, resolveHeroPortraitUrl } from '../../utils/assets';
import {
  BoltEmblem,
  BowEmblem,
  CoinEmblem,
  CrownEmblem,
  DiceEmblem,
  EyeEmblem,
  FlameEmblem,
  ShieldEmblem,
  SkullEmblem,
  SwordsEmblem,
  WindEmblem,
} from '../icons/UiEmblems';

export interface TacticalArenaProps {
  battle: TacticalState;
  heroArchetype?: string;
  heroRaceVisual?: string;
  heroLevel?: number;
  heroBackground?: string;
  heroOriginFeat?: string;
  heroRangedWeaponName?: string;
  heroCantrips?: string[];
  heroLevel1Spells?: string[];
  heroRagesRemaining?: number;
  heroConditions?: string[];
  heroSpellSlots?: Record<number, { used: number; max: number }>;
  onConsumeSpellSlot?: (level: number) => void;
  onConsumeCondition?: (labelPart: string) => void;
  onHeroHeal?: (amount: number) => void;
  onConsumeRage?: () => void;
  onSecondWindUsed?: () => void;
  combatViewMode?: CombatViewMode;
  animationIntensity?: AnimationIntensity;
  onChangeViewMode?: (mode: CombatViewMode) => void;
  onUpdateBattle: (next: TacticalState, narrativeLog?: string) => void;
  onLootCollected?: (gold: number, itemLabel?: string) => void;
  onBattleEnd: (outcome: 'victory' | 'defeat' | 'fled', summaryText: string) => void;
  onOpenDiceRoll?: () => void;
}

interface ActionSkillDef {
  id: string;
  key: string;
  name: string;
  shortLabel: string;
  icon: string;
  levelLabel?: string;
  kind: 'attack' | 'cone' | 'line' | 'circle' | 'push' | 'dash' | 'disengage' | 'second_wind' | 'rage' | 'misty_step' | 'ready';
  element: DamageElement;
  range: number;
  aoeLength?: number;
  diceMax: number;
  isSaveSpell?: boolean;
  saveStat?: 'DES' | 'CON' | 'SAB';
  saveDc?: number;
  areaLabel: string;
  costType: 'action' | 'bonus';
}

export function buildClassArenaSkills(
  archetype = '',
  opts: { rangedWeaponName?: string; cantrips?: string[]; level1Spells?: string[] } = {},
): ActionSkillDef[] {
  const a = archetype.toLowerCase();
  const isMage = /mago|maga|feiticeir|brux|clérig|clerig|druida|bardo/.test(a);
  const isBarbarian = /bárbar|barbar/.test(a);
  const isWarrior = /guerreir|paladin|monge/.test(a);
  const isRogue = /ladin|assass/.test(a);

  let base: ActionSkillDef[];
  if (isMage) {
    base = [
      { id: 'strike', key: '1', name: 'Raio Arcano', shortLabel: 'Raio', icon: '[Raio]', kind: 'attack', element: 'raio', range: 5, diceMax: 8, areaLabel: 'Alvo Único', costType: 'action' },
      { id: 'burning_hands', key: '2', name: 'Mãos Flamejantes', shortLabel: 'Chamas', icon: '[Fogo]', levelLabel: 'Nível 1', kind: 'cone', element: 'fogo', range: 4, aoeLength: 4, diceMax: 12, isSaveSpell: true, saveStat: 'DES', saveDc: 13, areaLabel: 'Cone de 4,5m', costType: 'action' },
      { id: 'arcane_pulse', key: '3', name: 'Pulso Arcano', shortLabel: 'Pulso', icon: '[Arcano]', levelLabel: 'Nível 1', kind: 'circle', element: 'sagrado', range: 6, aoeLength: 1, diceMax: 10, isSaveSpell: true, saveStat: 'DES', saveDc: 13, areaLabel: 'Área Circular', costType: 'action' },
      { id: 'misty_step', key: '4', name: 'Passo Nebuloso', shortLabel: 'Passo', icon: '[Bônus]', kind: 'misty_step', element: 'sagrado', range: 0, diceMax: 0, areaLabel: 'Bônus: +2 Mov & Sem AoO', costType: 'bonus' },
      { id: 'push', key: '5', name: 'Empurrar', shortLabel: 'Empurrar', icon: '[Empurrar]', kind: 'push', element: 'fisico', range: 1, diceMax: 6, areaLabel: 'Empurrão 1 casa', costType: 'action' },
      { id: 'ready', key: '6', name: 'Vigília', shortLabel: 'Vigília', icon: '[Vigília]', kind: 'ready', element: 'sagrado', range: 5, diceMax: 8, areaLabel: 'Gatilho Reação', costType: 'action' },
    ];
  } else if (isBarbarian) {
    // MARINA-04: Bárbaro tem Fúria REAL (nunca Fôlego infinito de Guerreiro!)
    base = [
      { id: 'strike', key: '1', name: 'Golpe Selvagem', shortLabel: 'Golpe', icon: '[Golpe]', kind: 'attack', element: 'cortante', range: 1, diceMax: 12, areaLabel: 'Corpo a Corpo', costType: 'action' },
      { id: 'burning_hands', key: '2', name: 'Fender (Cleave)', shortLabel: 'Fender', icon: '[Fender]', kind: 'cone', element: 'cortante', range: 2, aoeLength: 2, diceMax: 10, isSaveSpell: true, saveStat: 'DES', saveDc: 12, areaLabel: 'Arco Frontal', costType: 'action' },
      { id: 'rage', key: '3', name: 'Fúria Bárbara', shortLabel: 'Fúria', icon: '[Fúria]', kind: 'rage', element: 'fisico', range: 0, diceMax: 0, areaLabel: 'Bônus: Resist. Físico +2 Dano', costType: 'bonus' },
      { id: 'thunderwave', key: '4', name: 'Brado de Guerra', shortLabel: 'Brado', icon: '[Brado]', kind: 'circle', element: 'fisico', range: 2, aoeLength: 1, diceMax: 6, isSaveSpell: true, saveStat: 'SAB', saveDc: 12, areaLabel: 'Área Próxima', costType: 'action' },
      { id: 'push', key: '5', name: 'Empurrar', shortLabel: 'Empurrar', icon: '[Empurrar]', kind: 'push', element: 'fisico', range: 1, diceMax: 6, areaLabel: 'Empurrão 1 casa', costType: 'action' },
      { id: 'ready', key: '6', name: 'Vigília', shortLabel: 'Vigília', icon: '[Vigília]', kind: 'ready', element: 'fisico', range: 2, diceMax: 8, areaLabel: 'Gatilho Reação', costType: 'action' },
    ];
  } else if (isWarrior) {
    base = [
      { id: 'strike', key: '1', name: 'Golpe Pesado', shortLabel: 'Golpe', icon: '[Golpe]', kind: 'attack', element: 'cortante', range: 1, diceMax: 10, areaLabel: 'Corpo a Corpo', costType: 'action' },
      { id: 'burning_hands', key: '2', name: 'Fender (Cleave)', shortLabel: 'Fender', icon: '[Fender]', kind: 'cone', element: 'cortante', range: 2, aoeLength: 2, diceMax: 10, isSaveSpell: true, saveStat: 'DES', saveDc: 12, areaLabel: 'Arco Frontal', costType: 'action' },
      { id: 'second_wind', key: '3', name: 'Retomar Fôlego', shortLabel: 'Fôlego', icon: '[Bônus]', kind: 'second_wind', element: 'sagrado', range: 0, diceMax: 10, areaLabel: 'Bônus: Cura 1d10+Nv (1×/Desc.)', costType: 'bonus' },
      { id: 'thunderwave', key: '4', name: 'Brado de Guerra', shortLabel: 'Brado', icon: '[Brado]', kind: 'circle', element: 'fisico', range: 2, aoeLength: 1, diceMax: 6, isSaveSpell: true, saveStat: 'SAB', saveDc: 12, areaLabel: 'Área Próxima', costType: 'action' },
      { id: 'push', key: '5', name: 'Empurrar', shortLabel: 'Empurrar', icon: '[Empurrar]', kind: 'push', element: 'fisico', range: 1, diceMax: 6, areaLabel: 'Empurrão 1 casa', costType: 'action' },
      { id: 'ready', key: '6', name: 'Vigília', shortLabel: 'Vigília', icon: '[Vigília]', kind: 'ready', element: 'fisico', range: 2, diceMax: 8, areaLabel: 'Gatilho Reação', costType: 'action' },
    ];
  } else if (isRogue) {
    base = [
      { id: 'strike', key: '1', name: 'Golpe Furtivo', shortLabel: 'Furtivo', icon: '[Lâmina]', kind: 'attack', element: 'perfurante', range: 1, diceMax: 6, areaLabel: 'Alvo Único (+1d6)', costType: 'action' },
      { id: 'dagger_throw', key: '2', name: 'Adaga Arremessada', shortLabel: 'Adaga', icon: '[Adaga]', kind: 'attack', element: 'perfurante', range: 4, diceMax: 4, areaLabel: 'Alcance 4 casas', costType: 'action' },
      { id: 'dash', key: '3', name: 'Ação Ardilosa: Disparar', shortLabel: 'Disparar', icon: '[Bônus]', kind: 'dash', element: 'fisico', range: 0, diceMax: 0, areaLabel: 'Bônus: +Mov', costType: 'bonus' },
      { id: 'disengage', key: '4', name: 'Desengajar', shortLabel: 'Recuar', icon: '[Bônus]', kind: 'disengage', element: 'fisico', range: 0, diceMax: 0, areaLabel: 'Bônus: Sem AoO', costType: 'bonus' },
      { id: 'push', key: '5', name: 'Empurrar', shortLabel: 'Empurrar', icon: '[Empurrar]', kind: 'push', element: 'fisico', range: 1, diceMax: 6, areaLabel: 'Empurrão 1 casa', costType: 'action' },
      { id: 'ready', key: '6', name: 'Vigília', shortLabel: 'Vigília', icon: '[Vigília]', kind: 'ready', element: 'perfurante', range: 4, diceMax: 6, areaLabel: 'Gatilho Reação', costType: 'action' },
    ];
  } else {
    base = [
      { id: 'strike', key: '1', name: 'Golpe Ágil', shortLabel: 'Golpe', icon: '[Golpe]', kind: 'attack', element: 'cortante', range: 1, diceMax: 8, areaLabel: 'Alvo Único', costType: 'action' },
      { id: 'arrow_rain', key: '2', name: 'Rajada de Flechas', shortLabel: 'Flechas', icon: '[Flechas]', kind: 'circle', element: 'perfurante', range: 6, aoeLength: 1, diceMax: 8, isSaveSpell: true, saveStat: 'DES', saveDc: 13, areaLabel: 'Área 3x3', costType: 'action' },
      { id: 'dash', key: '3', name: 'Passo Ágil', shortLabel: 'Disparar', icon: '[Bônus]', kind: 'dash', element: 'fisico', range: 0, diceMax: 0, areaLabel: 'Bônus: +Mov', costType: 'bonus' },
      { id: 'volley', key: '4', name: 'Disparo Perfurante', shortLabel: 'Perfurante', icon: '[Arco]', kind: 'line', element: 'perfurante', range: 5, aoeLength: 4, diceMax: 8, isSaveSpell: true, saveStat: 'DES', saveDc: 12, areaLabel: 'Linha 4 casas', costType: 'action' },
      { id: 'push', key: '5', name: 'Empurrar', shortLabel: 'Empurrar', icon: '[Empurrar]', kind: 'push', element: 'fisico', range: 1, diceMax: 6, areaLabel: 'Empurrão 1 casa', costType: 'action' },
      { id: 'ready', key: '6', name: 'Vigília', shortLabel: 'Vigília', icon: '[Vigília]', kind: 'ready', element: 'perfurante', range: 5, diceMax: 8, areaLabel: 'Gatilho Reação', costType: 'action' },
    ];
  }

  // MARINA-07: Injetar arma à distância equipada (ex.: Arco Curto) e truques de antecedente (ex.: Sábio)
  if (opts.rangedWeaponName && !base.some((s) => /arco|besta/i.test(s.name))) {
    base.push({
      id: 'equipped_ranged',
      key: String(base.length + 1),
      name: opts.rangedWeaponName,
      shortLabel: 'Arco',
      icon: '[Arco]',
      kind: 'attack',
      element: 'perfurante',
      range: 5,
      diceMax: 6,
      areaLabel: 'À distância (5 casas)',
      costType: 'action',
    });
  }
  const cantripAttack = (opts.cantrips || []).find((c) => /raio de fogo|toque gélido|chama/i.test(c));
  if (cantripAttack && !isMage) {
    base.push({
      id: 'origin_cantrip',
      key: String(base.length + 1),
      name: cantripAttack,
      shortLabel: cantripAttack.split(' ')[0],
      icon: '[Fogo]',
      kind: 'attack',
      element: /g[eé]lid/i.test(cantripAttack) ? 'gelo' : 'fogo',
      range: 5,
      diceMax: 10,
      areaLabel: 'Truque de Origem',
      costType: 'action',
    });
  }
  return base;
}

const DEFAULT_TILE_PX = 56;

const BIOME_PALETTE: Record<
  TacticalState['biome'],
  { bg: string; a: string; b: string; border: string; label: string }
> = {
  road: { bg: '#222b1e', a: '#4f5d42', b: '#424f37', border: '#6e7e5b', label: 'A Ponte Velha de Valedor' },
  citadel: { bg: '#1e1f27', a: '#4f5466', b: '#424657', border: '#6f758a', label: 'Cidadela de Pedra' },
  lava: { bg: '#281511', a: '#5e2e24', b: '#4a221a', border: '#8c4230', label: 'Caverna de Lava' },
  ship: { bg: '#162634', a: '#6e5034', b: '#5c422a', border: '#8d6844', label: 'Convés de Navio' },
  catacombs: { bg: '#151419', a: '#443e4c', b: '#35303c', border: '#625a6b', label: 'Catacumbas' },
  tavern: { bg: '#21160e', a: '#6b492e', b: '#583b24', border: '#8c613e', label: 'Taverna da Névoa Rubra' },
};

const TERRAIN_DESC: Partial<Record<TerrainType, string>> = {
  pillar: 'Pilar de pedra: bloqueia passagem e concede Meia Cobertura (+2 CA).',
  tree: 'Árvore frondosa: Meia Cobertura (+2 CA).',
  water: 'Água rasa: custo duplo de movimento. Combina com Raio!',
  oil: 'Óleo inflamável: custo duplo. Explode com Fogo!',
  fire: 'Chamas persistentes: 3 de dano ao pisar.',
  spikes: 'Espinhos: 3 de dano ao pisar.',
  high_ground: 'Terreno Elevado: +2 ATQ à distância.',
  barrel: 'Barril Explosivo: ataque para detonar em área!',
  brazier: 'Braseiro aceso: ilumina a arena ao redor.',
  exit: 'Saída Tática verde: alcance para fugir.',
};

function SkillEmblem({ id, size = 20 }: { id: string; size?: number }) {
  if (id === 'burning_hands') return <FlameEmblem size={size} className="text-orange-300" />;
  if (id === 'arrow_rain') return <BowEmblem size={size} className="text-amber-200" />;
  if (id === 'thunderwave') return <BoltEmblem size={size} className="text-sky-300" />;
  if (id === 'push') return <WindEmblem size={size} className="text-emerald-200" />;
  if (id === 'ready') return <EyeEmblem size={size} className="text-violet-200" />;
  return <SwordsEmblem size={size} className="text-[#f2c96b]" />;
}

function TerrainEmblem({ terrain }: { terrain: TerrainType }) {
  switch (terrain) {
    case 'pillar':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="#4f483d" stroke="#bba274" strokeWidth="1.4" aria-hidden="true">
          <rect x="6" y="4" width="12" height="16" rx="1.5" />
          <path d="M4 4h16M4 20h16" strokeWidth="2" />
        </svg>
      );
    case 'tree':
      return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="#234229" stroke="#7ca67f" strokeWidth="1.2" aria-hidden="true">
          <circle cx="12" cy="11" r="7" />
          <circle cx="8" cy="12" r="4" fill="#1b3320" />
          <circle cx="16" cy="12" r="4" fill="#2f5737" />
        </svg>
      );
    case 'barrel':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="#5e3a1f" stroke="#d9a452" strokeWidth="1.3" aria-hidden="true">
          <ellipse cx="12" cy="12" rx="6" ry="7.5" />
          <line x1="6.5" y1="9" x2="17.5" y2="9" />
          <line x1="6.5" y1="15" x2="17.5" y2="15" />
        </svg>
      );
    case 'brazier':
    case 'fire':
      return <FlameEmblem size={18} className="text-amber-400 drop-shadow-[0_0_6px_rgba(255,150,40,0.85)]" />;
    case 'spikes':
      return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="#8f97a0" stroke="#2c3138" strokeWidth="1.2" aria-hidden="true">
          <polygon points="5,19 8,9 11,19" />
          <polygon points="9,19 12,6 15,19" />
          <polygon points="13,19 16,9 19,19" />
        </svg>
      );
    case 'oil':
      return <span className="h-8 w-8 rounded-full border border-stone-500/40 bg-[#17120e]/80 shadow-inner" />;
    case 'water':
      return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#6bb8e0" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" aria-hidden="true">
          <path d="M3 10c3-2 6-2 9 0s6 2 9 0" />
          <path d="M3 15c3-2 6-2 9 0s6 2 9 0" />
        </svg>
      );
    case 'high_ground':
      return <span className="font-heading text-[11px] font-bold text-[#f2c96b]/85">▲</span>;
    case 'exit':
      return <ShieldEmblem size={16} className="text-emerald-300" />;
    case 'poison_cloud':
      return <SkullEmblem size={16} className="text-emerald-400" />;
    default:
      return null;
  }
}

const HAS_TERRAIN_ICON = new Set<TerrainType>([
  'pillar',
  'tree',
  'water',
  'oil',
  'fire',
  'spikes',
  'high_ground',
  'barrel',
  'brazier',
  'exit',
  'poison_cloud',
]);

type CastPhase = 'idle' | 'aiming' | 'confirming';

export function TacticalArena({
  battle,
  heroArchetype = '',
  heroRaceVisual,
  heroLevel = 1,
  heroBackground = '',
  heroOriginFeat = '',
  heroRangedWeaponName,
  heroCantrips = [],
  heroLevel1Spells = [],
  heroRagesRemaining = 0,
  heroConditions = [],
  heroSpellSlots,
  onConsumeSpellSlot,
  onConsumeCondition,
  onHeroHeal,
  onConsumeRage,
  onSecondWindUsed,
  combatViewMode = 'split',
  animationIntensity = 'balanced',
  onUpdateBattle,
  onLootCollected,
  onBattleEnd,
  onOpenDiceRoll,
}: TacticalArenaProps) {
  const computeAdaptiveTilePx = useMemo(
    () => () => {
      if (typeof window === 'undefined') return DEFAULT_TILE_PX;
      if (window.innerWidth < 640) {
        return Math.max(30, Math.min(35, Math.floor((window.innerWidth - 48) / Math.max(1, battle.width))));
      }
      const maxH = combatViewMode === 'tactical' ? window.innerHeight - 250 : window.innerHeight - 360;
      const byHeight = Math.floor(maxH / Math.max(1, battle.height));
      return Math.max(38, Math.min(DEFAULT_TILE_PX, byHeight));
    },
    [battle.width, battle.height, combatViewMode],
  );
  const [TILE_PX, setTilePx] = useState<number>(computeAdaptiveTilePx);
  useEffect(() => {
    const onResize = () => setTilePx(computeAdaptiveTilePx());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [computeAdaptiveTilePx]);
  const [bossLine, setBossLine] = useState<string | null>(() => {
    const b = battle.tokens.find((t) => t.isBoss && t.hp > 0);
    return b ? `${b.name}: “Ninguém cruza esta passagem enquanto eu respirar!”` : null;
  });
  const bossHalfShownRef = useRef(false);
  const logListRef = useRef<HTMLUListElement | null>(null);
  const isFurtivo = heroConditions.some((c) => /furtivo/i.test(c));
  const isRogueClass = /ladin|assass/.test(heroArchetype.toLowerCase());
  const profBonus = 2 + Math.floor((Math.max(1, heroLevel) - 1) / 4);
  const [localFloatingTexts, setLocalFloatingTexts] = useState<TacticalState['floatingTexts']>([]);
  const pushFloating = (items: TacticalState['floatingTexts']) => {
    if (items.length === 0) return;
    setLocalFloatingTexts((prev) => [...prev, ...items].slice(-8));
    const ids = new Set(items.map((i) => i.id));
    window.setTimeout(() => {
      setLocalFloatingTexts((prev) => prev.filter((f) => !ids.has(f.id)));
    }, 1250);
  };
  const isCasterClass = heroHasArcaneShieldAccess({
    archetype: heroArchetype,
    originFeat: heroOriginFeat,
    level1Spells: heroLevel1Spells,
    background: heroBackground,
  });
  const hasFreeSpellSlot = (lvl: number): boolean => {
    if (!heroSpellSlots) return false;
    const slot = heroSpellSlots[lvl];
    return Boolean(slot && slot.used < slot.max);
  };
  const arenaSkills = useMemo(
    () =>
      buildClassArenaSkills(heroArchetype, {
        rangedWeaponName: heroRangedWeaponName,
        cantrips: heroCantrips,
        level1Spells: heroLevel1Spells,
      }),
    [heroArchetype, heroRangedWeaponName, heroCantrips, heroLevel1Spells],
  );
  const [phase, setPhase] = useState<CastPhase>('idle');
  const [activeSkillId, setActiveSkillId] = useState<string>('strike');
  const [upcastLevel, setUpcastLevel] = useState<1 | 2 | 3>(1);
  const [aimTarget, setAimTarget] = useState<{ x: number; y: number } | null>(null);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [inlineRollMode, setInlineRollMode] = useState(true);
  const [logFilter, setLogFilter] = useState<'all' | 'hit' | 'spell'>('all');
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  // RAFAEL-06 / DIEGO-06: only show COMBATE INICIADO on fresh round 1 before introShown!
  const [showIntroBanner, setShowIntroBanner] = useState(
    () => battle.round === 1 && !battle.introShown,
  );
  const [showResumeBanner, setShowResumeBanner] = useState(
    () => battle.round > 1 || Boolean(battle.introShown),
  );
  const [showTurnGuide, setShowTurnGuide] = useState(
    () => battle.round === 1 && !battle.tutorialDismissed,
  );
  const [glossaryTerm, setGlossaryTerm] = useState<string | null>(null);
  const [showEnemyTurnBanner, setShowEnemyTurnBanner] = useState(false);
  const [enemyReactionPrompt, setEnemyReactionPrompt] = useState<{ enemyName: string; dmg: number } | null>(null);
  const [shake, setShake] = useState(false);
  const [lungeId, setLungeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [photoMode, setPhotoMode] = useState(false);
  const terrainCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const heroToken = battle.tokens.find((t) => t.id === 'hero');
  const aliveEnemies = useMemo(() => battle.tokens.filter((t) => t.team === 'enemy' && t.hp > 0), [battle.tokens]);
  const activeSkill = arenaSkills.find((s) => s.id === activeSkillId) || arenaSkills[0];
  const biomePal = BIOME_PALETTE[battle.biome] || BIOME_PALETTE.road;
  const actionAvail = battle.actionAvailable !== false;
  const bonusAvail = battle.bonusActionAvailable !== false;
  const reactionAvail = battle.reactionAvailable !== false;
  const focusTarget = aimTarget || hoverCell;

  useEffect(() => {
    if (showIntroBanner) {
      const t = window.setTimeout(() => {
        setShowIntroBanner(false);
        if (!battle.introShown) {
          onUpdateBattle({ ...battle, introShown: true, floatingTexts: [] });
        }
      }, 1500);
      return () => window.clearTimeout(t);
    }
    if (showResumeBanner) {
      const t = window.setTimeout(() => setShowResumeBanner(false), 650);
      return () => window.clearTimeout(t);
    }
  }, [showIntroBanner, showResumeBanner, battle, onUpdateBattle]);

  // [61][62][67][98] Static 2.5D painted battlemap layer cached on Canvas (procedural fallback for jsdom)
  useEffect(() => {
    const canvas = terrainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = battle.width * TILE_PX;
    const h = battle.height * TILE_PX;
    canvas.width = w;
    canvas.height = h;

    const drawOverlayEffects = () => {
      // Subtle brass/stone gridlines so tactical positioning stays razor clear
      ctx.strokeStyle = 'rgba(244, 218, 158, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= battle.width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * TILE_PX, 0);
        ctx.lineTo(x * TILE_PX, h);
        ctx.stroke();
      }
      for (let y = 0; y <= battle.height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * TILE_PX);
        ctx.lineTo(w, y * TILE_PX);
        ctx.stroke();
      }

      for (let y = 0; y < battle.height; y++) {
        for (let x = 0; x < battle.width; x++) {
          const tile = battle.tiles[y][x];
          const px = x * TILE_PX;
          const py = y * TILE_PX;
          if (tile.elevation > 0) {
            ctx.fillStyle = 'rgba(255, 224, 150, 0.12)';
            ctx.fillRect(px + 2, py + 2, TILE_PX - 4, TILE_PX - 4);
          }
          if (tile.terrain === 'pillar' || tile.terrain === 'tree' || tile.terrain === 'barrel') {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(px + TILE_PX * 0.54, py + TILE_PX * 0.66, 20, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (tile.terrain === 'brazier' || tile.terrain === 'fire') {
            const grad = ctx.createRadialGradient(
              px + TILE_PX / 2,
              py + TILE_PX / 2,
              4,
              px + TILE_PX / 2,
              py + TILE_PX / 2,
              TILE_PX * 1.6,
            );
            grad.addColorStop(0, 'rgba(255, 174, 68, 0.42)');
            grad.addColorStop(1, 'rgba(255, 110, 20, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(px - TILE_PX, py - TILE_PX, TILE_PX * 3, TILE_PX * 3);
          }
        }
      }
    };

    const drawProceduralBase = () => {
      ctx.fillStyle = biomePal.bg;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < battle.height; y++) {
        for (let x = 0; x < battle.width; x++) {
          const px = x * TILE_PX;
          const py = y * TILE_PX;
          const isBridge = battle.biome === 'road' && y >= 2 && y <= 5 && x >= 1 && x <= 8;
          ctx.fillStyle = isBridge
            ? (x + y) % 2 === 0
              ? '#6f675b'
              : '#625b50'
            : (x + y) % 2 === 0
              ? biomePal.a
              : biomePal.b;
          ctx.fillRect(px + 1, py + 1, TILE_PX - 2, TILE_PX - 2);
        }
      }
      drawOverlayEffects();
    };

    drawProceduralBase();

    const mapSrc = ARENA_MAPS[battle.biome];
    if (!mapSrc || typeof Image === 'undefined') return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      ctx.clearRect(0, 0, w, h);
      // HELENA-01: centered cover crop keeping exact aspect ratio without stretching or exposing margins
      const imgRatio = img.width / Math.max(1, img.height);
      const canvasRatio = w / Math.max(1, h);
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgRatio > canvasRatio) {
        sw = img.height * canvasRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / canvasRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      drawOverlayEffects();
    };
    img.src = mapSrc;
    return () => {
      cancelled = true;
    };
  }, [battle.tiles, battle.width, battle.height, battle.biome, biomePal, TILE_PX]);

  // Reachable cells & A* hover path [47][48]
  const reachableSet = useMemo(() => {
    if (!heroToken || phase !== 'idle') return new Set<string>();
    return new Set(getReachableCells(battle, heroToken).map((c) => `${c.x},${c.y}`));
  }, [battle, heroToken, phase]);

  const hoverPathInfo = useMemo(() => {
    if (!heroToken || phase !== 'idle' || !hoverCell || !reachableSet.has(`${hoverCell.x},${hoverCell.y}`)) {
      return null;
    }
    const found = findShortestPath(battle, heroToken.x, heroToken.y, hoverCell.x, hoverCell.y, heroToken.moveLeft);
    if (!found) return null;
    return {
      ...found,
      provokesAoO: wouldProvokeAoO(battle, heroToken, found.path),
    };
  }, [battle, heroToken, phase, hoverCell, reachableSet]);

  // Active AoE / Cone / Line preview [43][44]
  const areaCells = useMemo(() => {
    if (!heroToken || phase === 'idle' || !focusTarget) return [];
    if (activeSkill.kind === 'cone') {
      return getDirectionalConeCells(battle, heroToken.x, heroToken.y, focusTarget.x, focusTarget.y, activeSkill.aoeLength || 4);
    }
    if (activeSkill.kind === 'line') {
      return getDirectionalLineCells(battle, heroToken.x, heroToken.y, focusTarget.x, focusTarget.y, activeSkill.aoeLength || 5);
    }
    if (activeSkill.kind === 'circle') {
      return getAoECells(battle, heroToken.x, heroToken.y, focusTarget.x, focusTarget.y, 'circle', activeSkill.aoeLength || 1);
    }
    if (activeSkill.kind === 'attack' || activeSkill.kind === 'push') {
      return [focusTarget];
    }
    return [];
  }, [battle, heroToken, phase, focusTarget, activeSkill]);

  const areaSet = useMemo(() => new Set(areaCells.map((c) => `${c.x},${c.y}`)), [areaCells]);

  const targetedTokens = useMemo(
    () => battle.tokens.filter((t) => t.hp > 0 && areaSet.has(`${t.x},${t.y}`) && t.id !== 'hero'),
    [battle.tokens, areaSet],
  );
  const targetedEnemies = targetedTokens.filter((t) => t.team === 'enemy');
  const friendlyFireAlert = targetedTokens.some((t) => t.team === 'ally');

  const logAction = (
    prev: TacticalState,
    text: string,
    kind: 'hit' | 'miss' | 'spell' | 'move' | 'system',
    formula?: string,
  ): TacticalState['combatLogEntries'] => [
    { id: generateId(), text, kind, formula },
    ...(prev.combatLogEntries || []).slice(0, 29),
  ];

  const pushSummaryCheck = (nextState: TacticalState) => {
    const enemiesLeft = nextState.tokens.filter((t) => t.team === 'enemy' && t.hp > 0);
    const heroAlive = nextState.tokens.find((t) => t.id === 'hero' && t.hp > 0);
    // CLARA-04: if inspected target died, automatically focus next alive enemy
    if (inspectedId) {
      const insp = nextState.tokens.find((t) => t.id === inspectedId);
      if (insp && insp.hp <= 0 && enemiesLeft.length > 0) {
        setInspectedId(enemiesLeft[0].id);
      } else if (insp && insp.hp <= 0) {
        setInspectedId(null);
      }
    }
    // ARTHUR-11: boss 50% HP phase reaction line
    const boss = enemiesLeft.find((t) => t.isBoss);
    if (boss && !bossHalfShownRef.current && boss.hp <= Math.ceil(boss.maxHp * 0.5)) {
      bossHalfShownRef.current = true;
      setBossLine(`${boss.name} (50% PV): “Tolo! Agora você sentirá a fúria verdadeira deste posto!”`);
    }
    if (!heroAlive) {
      // MARINA-02: Enter Dying state with 3 real Death Saves instead of instant death!
      if (!nextState.heroDying) {
        onUpdateBattle(
          {
            ...nextState,
            heroDying: true,
            deathSaves: { successes: 0, failures: 0, stabilized: false },
          },
          `${heroToken?.name || 'Herói'} caiu inconsciente (0 PV)! Role Testes contra a Morte!`,
        );
      }
      return;
    }
    if (enemiesLeft.length === 0) {
      const bossDead = nextState.tokens.find((t) => t.isBoss && t.hp <= 0);
      const clue = bossDead ? ` Em seus pertences havia um selo apontando para o próximo Ato.` : '';
      const msg = `Vitória tática em ${nextState.round} rodada(s)! Dano causado: ${nextState.damageDealt}.${clue}`;
      onUpdateBattle(
        {
          ...nextState,
          active: false,
          summary: {
            victory: true,
            damageDealt: nextState.damageDealt,
            damageMitigated: nextState.damageMitigated,
            turnsElapsed: nextState.round,
            xpEarned: nextState.enemiesDefeated * 45,
            goldEarned: nextState.enemiesDefeated * 18,
            lootItems: [],
            enemiesDefeated: nextState.enemiesDefeated,
          },
        },
        msg,
      );
      onBattleEnd('victory', msg);
    }
  };

  // [41][42][60][MARINA-08] Step 1 -> Prepare skill or execute instant Bonus Action
  const handlePrepareSkill = (skill: ActionSkillDef) => {
    if (skill.costType === 'bonus' && !bonusAvail) return;
    if (skill.costType === 'action' && !actionAvail) return;
    if (!heroToken) return;
    if (skill.kind === 'dash' || skill.kind === 'misty_step') {
      const bonusMove = skill.kind === 'misty_step' ? 2 : Math.max(2, heroToken.moveRange);
      const next: TacticalState = {
        ...battle,
        bonusActionAvailable: false,
        tokens: battle.tokens.map((t) =>
          t.id === 'hero' ? { ...t, moveLeft: t.moveLeft + bonusMove } : t,
        ),
        combatLogEntries: logAction(battle, `${heroToken.name} usou ${skill.name} (+${bonusMove} movimento).`, 'move'),
      };
      onUpdateBattle(next, `${heroToken.name} usou ${skill.name}!`);
      setPhase('idle');
      return;
    }
    if (skill.kind === 'disengage') {
      const next: TacticalState = {
        ...battle,
        bonusActionAvailable: false,
        tokens: battle.tokens.map((t) =>
          t.id === 'hero' ? { ...t, moveLeft: t.moveLeft + 1 } : t,
        ),
        combatLogEntries: logAction(battle, `${heroToken.name} desengajou (sem ataques de oportunidade neste turno).`, 'move'),
      };
      onUpdateBattle(next, `${heroToken.name} desengajou!`);
      setPhase('idle');
      return;
    }
    if (skill.kind === 'second_wind') {
      if (battle.secondWindUsed) return;
      const healAmt = rollDie('d10') + heroLevel;
      const next: TacticalState = {
        ...battle,
        bonusActionAvailable: false,
        secondWindUsed: true,
        tokens: battle.tokens.map((t) =>
          t.id === 'hero' ? { ...t, hp: Math.min(t.maxHp, t.hp + healAmt) } : t,
        ),
        combatLogEntries: logAction(battle, `${heroToken.name} usou Retomar Fôlego (+${healAmt} PV • 1×/descanso).`, 'system'),
      };
      onSecondWindUsed?.();
      onHeroHeal?.(healAmt);
      onUpdateBattle(next, `${heroToken.name} recuperou ${healAmt} PV com Retomar Fôlego!`);
      setPhase('idle');
      return;
    }
    if (skill.kind === 'rage') {
      if (battle.rageActive || heroRagesRemaining <= 0) return;
      const next: TacticalState = {
        ...battle,
        bonusActionAvailable: false,
        rageActive: true,
        rageTurnsLeft: 10,
        tokens: battle.tokens.map((t) =>
          t.id === 'hero'
            ? { ...t, statuses: Array.from(new Set([...t.statuses, 'Fúria'])), resistances: Array.from(new Set([...t.resistances, 'fisico', 'cortante', 'perfurante'])) }
            : t,
        ),
        combatLogEntries: logAction(battle, `${heroToken.name} entrou em FÚRIA BÁRBARA! (+2 dano corpo a corpo e resistência física)`, 'system'),
      };
      onConsumeRage?.();
      onUpdateBattle(next, `${heroToken.name} entrou em Fúria Bárbara!`);
      setPhase('idle');
      return;
    }
    if (skill.kind === 'ready') {
      const next: TacticalState = {
        ...battle,
        actionAvailable: false,
        readyTrigger: { actionName: 'Ataque Preparado', triggerLabel: 'Quando inimigo entrar no alcance' },
        tokens: battle.tokens.map((t) => (t.id === 'hero' ? { ...t, overwatch: true, hasActed: true } : t)),
        combatLogEntries: logAction(battle, `${heroToken.name} preparou Vigília!`, 'system'),
      };
      onUpdateBattle(next, `${heroToken.name} entrou em Vigília!`);
      setPhase('idle');
      return;
    }
    setActiveSkillId(skill.id);
    setPhase('aiming');
    setAimTarget(aliveEnemies[0] ? { x: aliveEnemies[0].x, y: aliveEnemies[0].y } : { x: heroToken.x + 2, y: heroToken.y });
  };

  // [56] Cancel cleanly without spending action/resources
  const handleCancelAim = () => {
    setPhase('idle');
    setAimTarget(null);
  };

  // [60] Step 3 -> Execute / Launch!
  const handleLaunchPrepared = () => {
    if (!heroToken || !actionAvail) return;
    const bonusDice = (upcastLevel - 1) * 4;
    const workingTokens = battle.tokens.map((t) => ({ ...t }));
    const workingTiles = battle.tiles.map((row) => row.map((c) => ({ ...c })));
    const floating = [...battle.floatingTexts];
    let dmgSum = 0;
    let defeatedCount = 0;
    const loot = [...battle.groundLoot];
    const logParts: string[] = [];
    let lastFormula = '';

    for (const target of targetedEnemies) {
      const idx = workingTokens.findIndex((t) => t.id === target.id);
      if (idx < 0) continue;

      if (activeSkill.kind === 'push') {
        const dx = Math.sign(target.x - heroToken.x);
        const dy = Math.sign(target.y - heroToken.y);
        const nx = Math.max(0, Math.min(battle.width - 1, target.x + dx));
        const ny = Math.max(0, Math.min(battle.height - 1, target.y + dy));
        workingTokens[idx] = { ...workingTokens[idx], x: nx, y: ny };
        logParts.push(`${target.name} empurrado para (${nx + 1},${ny + 1})`);
        continue;
      }

      const r1 = rollDie('d20');
      const r2 = isFurtivo && !activeSkill.isSaveSpell ? rollDie('d20') : r1;
      const raw = isFurtivo && !activeSkill.isSaveSpell ? Math.max(r1, r2) : r1;
      const isCrit = !activeSkill.isSaveSpell && raw === 20;
      const hasFlankOrAlly = workingTokens.some(
        (t) => t.team === 'ally' && t.hp > 0 && Math.abs(t.x - target.x) + Math.abs(t.y - target.y) === 1,
      );
      const effectiveAtkBonus = heroToken.atkBonus + (heroToken.atkBonus < profBonus ? profBonus : 0);
      let dmg = 0;
      let hit = true;

      if (activeSkill.isSaveSpell) {
        const base = rollDie('d6') + rollDie('d6') + bonusDice;
        const saveRes = resolveAoESaveDamage(base, activeSkill.saveDc || 13, 1);
        dmg = saveRes.damage;
        lastFormula = `Save ${activeSkill.saveStat} ${saveRes.roll}+1 vs CD ${activeSkill.saveDc || 13} -> ${saveRes.saved ? 'Metade' : 'Total'}`;
      } else {
        const total = raw + effectiveAtkBonus;
        hit = isCrit || (raw !== 1 && total >= target.ac);
        const baseDmgDie = rollDie(heroToken.damageDice) + (isCrit ? rollDie(heroToken.damageDice) : 0);
        const sneakBonus = isRogueClass && (isFurtivo || hasFlankOrAlly) ? rollDie('d6') + (isCrit ? rollDie('d6') : 0) : 0;
        const rageDmgBonus = battle.rageActive && activeSkill.element !== 'perfurante' ? 2 : 0;
        dmg = hit ? Math.max(1, baseDmgDie + sneakBonus + rageDmgBonus + 2 + bonusDice) : 0;
        const advNote = isFurtivo ? ` [Vantagem ${r1}/${r2}]` : '';
        const sneakNote = sneakBonus > 0 ? ` + Furtivo(${sneakBonus})` : '';
        lastFormula = `d20(${raw})${advNote} + ${effectiveAtkBonus} = ${total} vs CA ${target.ac}${sneakNote}`;
      }

      if (!hit) {
        floating.push({ id: generateId(), x: target.x, y: target.y, text: 'BLOQUEADO', color: 'miss', createdAt: Date.now() });
        logParts.push(`${target.name} bloqueou!`);
        continue;
      }

      // Combo elemental [66]
      const tile = workingTiles[target.y][target.x];
      const combo = checkElementalCombo(tile, activeSkill.element);
      dmg += combo.bonusDamage;
      if (combo.newTerrain) {
        workingTiles[target.y][target.x] = { ...tile, terrain: combo.newTerrain };
      }
      if (target.weaknesses.includes(activeSkill.element)) dmg = Math.round(dmg * 1.5);
      else if (target.resistances.includes(activeSkill.element)) dmg = Math.max(1, Math.floor(dmg * 0.5));

      const nextHp = Math.max(0, workingTokens[idx].hp - dmg);
      workingTokens[idx] = { ...workingTokens[idx], hp: nextHp };
      dmgSum += dmg;
      floating.push({
        id: generateId(),
        x: target.x,
        y: target.y,
        text: isCrit ? `CRIT -${dmg}!` : `-${dmg}`,
        color: isCrit ? 'crit' : 'damage',
        createdAt: Date.now(),
      });
      if (nextHp === 0) {
        defeatedCount += 1;
        loot.push({ id: generateId(), x: target.x, y: target.y, gold: target.isBoss ? 65 : 15, itemName: `Saque de ${target.name}` });
      }
      logParts.push(`${target.name} sofreu ${dmg}${combo.label ? ` ${combo.label}` : ''}`);
    }

    if (dmgSum > 0 && animationIntensity !== 'reduced') {
      setShake(true);
      setLungeId('hero');
      window.setTimeout(() => {
        setShake(false);
        setLungeId(null);
      }, 260);
    }

    const persistentSurfaces =
      activeSkill.element === 'fogo'
        ? [...(battle.persistentSurfaces || []), ...areaCells.slice(0, 4).map((c) => ({ x: c.x, y: c.y, kind: 'scorch' as const, turns: 2 }))]
        : battle.persistentSurfaces;

    const summaryLine = `${activeSkill.name}${upcastLevel > 1 ? ` (Nv.${upcastLevel})` : ''}: ${logParts.join(' • ') || 'Nenhum inimigo na área.'}`;
    const nextState: TacticalState = {
      ...battle,
      tiles: workingTiles,
      tokens: workingTokens,
      groundLoot: loot,
      floatingTexts: [],
      damageDealt: battle.damageDealt + dmgSum,
      enemiesDefeated: battle.enemiesDefeated + defeatedCount,
      actionAvailable: activeSkill.costType === 'bonus' ? battle.actionAvailable : false,
      bonusActionAvailable: activeSkill.costType === 'bonus' ? false : battle.bonusActionAvailable,
      undoMoveSnapshot: null, // Cannot undo movement after attacking [83]
      persistentSurfaces,
      combatLogEntries: logAction(battle, summaryLine, activeSkill.isSaveSpell ? 'spell' : 'hit', lastFormula),
    };

    if (activeSkill.isSaveSpell && isCasterClass && onConsumeSpellSlot) {
      onConsumeSpellSlot(upcastLevel);
    }
    if (isFurtivo && !activeSkill.isSaveSpell && onConsumeCondition) {
      onConsumeCondition('Furtivo');
    }
    pushFloating(floating);
    onUpdateBattle(nextState, summaryLine);
    setPhase('idle');
    setAimTarget(null);
    pushSummaryCheck(nextState);
    window.setTimeout(() => {
      logListRef.current?.scrollTo({ top: logListRef.current.scrollHeight, behavior: 'smooth' });
    }, 60);
  };

  // [49][83] Movement & Undo Movement
  const handleMoveHero = (x: number, y: number) => {
    if (!heroToken || !reachableSet.has(`${x},${y}`)) return;
    const pathRes = findShortestPath(battle, heroToken.x, heroToken.y, x, y, heroToken.moveLeft);
    const cost = pathRes?.cost ?? Math.max(1, Math.abs(heroToken.x - x) + Math.abs(heroToken.y - y));
    const snapshot = battle.undoMoveSnapshot || { x: heroToken.x, y: heroToken.y, moveLeft: heroToken.moveLeft };

    let groundLoot = battle.groundLoot;
    const lootHere = groundLoot.find((l) => l.x === x && l.y === y);
    let extraLog = '';
    if (lootHere) {
      groundLoot = groundLoot.filter((l) => l.id !== lootHere.id);
      onLootCollected?.(lootHere.gold, lootHere.itemName);
      extraLog = ` Recolheu +${lootHere.gold} PO!`;
    }

    const tokens = battle.tokens.map((t) =>
      t.id === 'hero' ? { ...t, x, y, moveLeft: Math.max(0, t.moveLeft - cost) } : t,
    );
    const next: TacticalState = {
      ...battle,
      tokens,
      groundLoot,
      undoMoveSnapshot: snapshot,
      tiles: revealAroundHero({ ...battle, tokens }),
      combatLogEntries: logAction(battle, `Moveu para (${x + 1},${y + 1}) (-${cost} casa)${extraLog}`, 'move'),
    };
    onUpdateBattle(next, `${heroToken.name} avançou para (${x + 1},${y + 1}).${extraLog}`);
  };

  const handleUndoMove = () => {
    const snap = battle.undoMoveSnapshot;
    if (!snap || !heroToken) return;
    const next: TacticalState = {
      ...battle,
      tokens: battle.tokens.map((t) =>
        t.id === 'hero' ? { ...t, x: snap.x, y: snap.y, moveLeft: snap.moveLeft } : t,
      ),
      undoMoveSnapshot: null,
      combatLogEntries: logAction(battle, 'Movimento desfeito.', 'move'),
    };
    onUpdateBattle(next);
  };

  const handleEndTurn = () => {
    setPhase('idle');
    setAimTarget(null);
    setShowEnemyTurnBanner(true);
    let working: TacticalState = { ...battle };
    const logs: string[] = [];

    for (const en of working.tokens.filter((t) => t.team === 'enemy' && t.hp > 0)) {
      const res = stepEnemyAI(working, en.id);
      working = res.state;
      if (res.log) logs.push(res.log);
    }

    // [54] Authentic Escudo Arcano reaction ONLY for casters with a free L1 slot & reaction available!
    const oldHp = battle.tokens.find((t) => t.id === 'hero')?.hp ?? 0;
    const newHp = working.tokens.find((t) => t.id === 'hero')?.hp ?? 0;
    if (newHp < oldHp && reactionAvail && isCasterClass && hasFreeSpellSlot(1)) {
      setEnemyReactionPrompt({ enemyName: aliveEnemies[0]?.name || 'Inimigo', dmg: oldHp - newHp });
    }
    working.floatingTexts = [];

    working.round += 1;
    working.actionAvailable = true;
    working.bonusActionAvailable = true;
    working.reactionAvailable = true;
    working.undoMoveSnapshot = null;
    working.tokens = working.tokens.map((t) =>
      t.id === 'hero' ? { ...t, moveLeft: t.moveRange, hasActed: false } : { ...t, moveLeft: t.moveRange, hasActed: false },
    );
    working.combatLogEntries = logAction(working, logs.join(' ') || `Início da Rodada ${working.round}`, 'system');

    onUpdateBattle(working, logs.join(' '));
    window.setTimeout(() => setShowEnemyTurnBanner(false), 550);
    pushSummaryCheck(working);
  };

  // Capture Escape before App.tsx global Pause toggle so focus/aim cancels cleanly
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return;
      if (photoMode) {
        e.preventDefault();
        e.stopImmediatePropagation();
        setPhotoMode(false);
        return;
      }
      if (phase !== 'idle') {
        e.preventDefault();
        e.stopImmediatePropagation();
        handleCancelAim();
      }
    };
    window.addEventListener('keydown', onEsc, true);
    return () => window.removeEventListener('keydown', onEsc, true);
  });

  // [55][84][85] Keyboard combat shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('[role="dialog"]')) return;
      if ((e.key === 'Enter' || e.key === ' ') && phase === 'confirming') {
        e.preventDefault();
        handleLaunchPrepared();
      } else if (e.key === 'Tab' && aliveEnemies.length > 0) {
        e.preventDefault();
        setAimTarget({ x: aliveEnemies[0].x, y: aliveEnemies[0].y });
        setPhase('confirming');
      } else if (e.key.toLowerCase() === 'e' && phase === 'idle') {
        handleEndTurn();
      } else if (e.key.toLowerCase() === 'w') {
        onUpdateBattle({ ...battle, weaponSet: battle.weaponSet === 'ranged' ? 'melee' : 'ranged' });
      } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const sk = arenaSkills[Number(e.key) - 1];
        if (sk) handlePrepareSkill(sk);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleCellClick = (x: number, y: number) => {
    const tok = battle.tokens.find((t) => t.x === x && t.y === y && t.hp > 0);
    if (tok) setInspectedId(tok.id);

    if (phase === 'aiming') {
      setAimTarget({ x, y });
      setPhase('confirming');
      return;
    }
    if (phase === 'confirming') {
      setAimTarget({ x, y });
      return;
    }
    if (tok && tok.team === 'enemy' && actionAvail) {
      setActiveSkillId('strike');
      setAimTarget({ x, y });
      setPhase('confirming');
      return;
    }
    if (!tok && reachableSet.has(`${x},${y}`)) {
      handleMoveHero(x, y);
    }
  };

  const handleCellDoubleClick = (x: number, y: number) => {
    const tok = battle.tokens.find((t) => t.x === x && t.y === y && t.hp > 0 && t.team === 'enemy');
    if (tok && phase !== 'idle' && actionAvail) {
      setAimTarget({ x, y });
      handleLaunchPrepared();
    }
  };

  const visibleLog = (battle.combatLogEntries || []).filter((entry) => {
    if (logFilter === 'hit') return entry.kind === 'hit' || entry.kind === 'miss';
    if (logFilter === 'spell') return entry.kind === 'spell';
    return true;
  });

  return (
    <div
      className={`ornate-frame relative flex min-w-0 max-w-full flex-col gap-2 overflow-hidden bg-[#17110c] p-1.5 pb-[calc(env(safe-area-inset-bottom)+148px)] text-[#f3e6ca] shadow-2xl sm:p-2.5 md:pb-2.5 ${
        photoMode ? 'fixed inset-0 z-50 h-dvh w-screen rounded-none pb-20' : 'rounded-lg'
      } ${shake ? 'animate-shake' : ''}`}
    >
      {/* CLARA-03: No Modo Foco, dock flutuante ultracompacta mantém D20, 1-6, Encerrar Turno e Sair do Foco! */}
      {photoMode && (
        <div className="fixed inset-x-3 bottom-3 z-50 flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#f2c96b]/80 bg-[#140d07]/92 px-3 py-2 shadow-2xl backdrop-blur-xs">
          {arenaSkills.slice(0, 6).map((sk) => (
            <button
              key={`focus-${sk.id}`}
              type="button"
              disabled={sk.costType === 'bonus' ? !bonusAvail : !actionAvail}
              onClick={() => handlePrepareSkill(sk)}
              title={sk.name}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#9d7734] bg-[#24180f] text-[#f2c96b] disabled:opacity-40"
            >
              <SkillEmblem id={sk.id} size={16} />
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenDiceRoll}
            className="btn-brass font-heading flex h-10 cursor-pointer items-center gap-1 rounded-full px-3 text-[10px] font-bold uppercase"
          >
            <DiceEmblem size={14} /> D20
          </button>
          <button
            type="button"
            onClick={handleEndTurn}
            className="font-heading h-10 cursor-pointer rounded-full border border-[#f2c96b] bg-[#2a1c11] px-3 text-[10px] font-bold uppercase text-[#f2c96b]"
          >
            Encerrar Turno
          </button>
          <button
            type="button"
            onClick={() => setPhotoMode(false)}
            className="font-heading h-10 cursor-pointer rounded-full border border-[#8b6830] bg-[#1b120b] px-3 text-[10px] uppercase text-[#cbb48c]"
          >
            Sair do Foco
          </button>
        </div>
      )}

      {/* [75] Banner Início de Combate (somente rodada 1 antes de introShown!) */}
      {showIntroBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-[156px] z-40 flex justify-center px-3 md:absolute md:top-14">
          <span className="font-display flex items-center gap-2 rounded border-2 border-[#cfa246] bg-[#140d07]/95 px-5 py-1 text-xs tracking-[0.2em] text-[#f2c96b] shadow-2xl animate-fade-slide">
            <SwordsEmblem size={14} /> COMBATE INICIADO <SwordsEmblem size={14} />
          </span>
        </div>
      )}

      {/* RAFAEL-06 / DIEGO-06: Aviso suave de 0,6s ao retomar pós-F5 */}
      {showResumeBanner && !showIntroBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-40 flex justify-center px-3">
          <span className="font-heading rounded border border-[#cfa246]/80 bg-[#140d07]/92 px-4 py-1 text-[10.5px] font-bold uppercase text-[#f2c96b] shadow-xl">
            Retomando — Rodada {battle.round} • Turno de {heroToken?.name || 'Herói'}
          </span>
        </div>
      )}

      {/* MARINA-02: Painel Dramático de 3 Testes contra a Morte a 0 PV! */}
      {battle.heroDying && (() => {
        const ds = battle.deathSaves || { successes: 0, failures: 0, stabilized: false };
        const rollDeathSave = () => {
          const raw = rollDie('d20');
          let successes = ds.successes;
          let failures = ds.failures;
          let revived = false;
          let logTxt = '';
          if (raw === 20) {
            revived = true;
            logTxt = '20 NATURAL contra a Morte! Você se levanta com 1 PV!';
          } else if (raw === 1) {
            failures = Math.min(3, failures + 2);
            logTxt = `1 Natural! Duas falhas contra a morte (${failures}/3).`;
          } else if (raw >= 10) {
            successes = Math.min(3, successes + 1);
            logTxt = `Sucesso contra a morte (${raw} • ${successes}/3).`;
          } else {
            failures = Math.min(3, failures + 1);
            logTxt = `Falha contra a morte (${raw} • ${failures}/3).`;
          }
          if (revived) {
            onHeroHeal?.(1);
            onUpdateBattle({
              ...battle,
              heroDying: false,
              deathSaves: { successes: 0, failures: 0, stabilized: true },
              tokens: battle.tokens.map((t) => (t.id === 'hero' ? { ...t, hp: 1 } : t)),
              combatLogEntries: logAction(battle, logTxt, 'system'),
            }, logTxt);
          } else if (successes >= 3) {
            onHeroHeal?.(1);
            onUpdateBattle({
              ...battle,
              heroDying: false,
              deathSaves: { successes: 0, failures: 0, stabilized: true },
              tokens: battle.tokens.map((t) => (t.id === 'hero' ? { ...t, hp: 1 } : t)),
              combatLogEntries: logAction(battle, `${logTxt} Estabilizado com 1 PV!`, 'system'),
            }, `${logTxt} Estabilizado!`);
          } else if (failures >= 3) {
            onBattleEnd('defeat', `${logTxt} Seu herói sucumbiu após 3 falhas contra a morte.`);
          } else {
            onUpdateBattle({
              ...battle,
              deathSaves: { successes, failures, stabilized: false },
              combatLogEntries: logAction(battle, logTxt, 'system'),
            }, logTxt);
          }
        };
        return (
          <div className="z-40 flex flex-col gap-2 rounded-md border-2 border-rose-500 bg-rose-950/92 p-3 text-center text-xs text-rose-100 shadow-2xl">
            <strong className="font-heading flex items-center justify-center gap-1.5 text-sm uppercase text-rose-200">
              <SkullEmblem size={15} /> Morrendo (0 PV) — Testes contra a Morte
            </strong>
            <div className="flex justify-center gap-6 text-xs">
              <span className="text-emerald-300">
                Sucessos: {'●'.repeat(ds.successes)}{'○'.repeat(Math.max(0, 3 - ds.successes))} ({ds.successes}/3)
              </span>
              <span className="text-rose-300">
                Falhas: {'●'.repeat(ds.failures)}{'○'.repeat(Math.max(0, 3 - ds.failures))} ({ds.failures}/3)
              </span>
            </div>
            <button
              type="button"
              onClick={rollDeathSave}
              className="btn-wax font-heading mx-auto min-h-[44px] cursor-pointer rounded px-5 py-2 text-xs font-bold uppercase"
            >
              Rolar Teste de Morte (D20 • CD 10)
            </button>
          </div>
        );
      })()}

      {/* LUCAS-04: Guia Opcional do 1º Turno + Glossário Rápido */}
      {showTurnGuide && !photoMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#cfa246]/60 bg-[#23170d]/95 px-2.5 py-1.5 text-[10.5px] text-[#f3e6ca]">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="font-heading text-[#f2c96b]">1º Turno:</strong>
            <span className={battle.undoMoveSnapshot ? 'text-emerald-300 line-through' : ''}>1. Mover (azul)</span>
            <span className={!actionAvail ? 'text-emerald-300 line-through' : ''}>2. Agir (1–6/inimigo)</span>
            <span>3. Encerrar Turno</span>
            <button
              type="button"
              onClick={() => setGlossaryTerm((g) => (g ? null : 'CA'))}
              className="cursor-pointer rounded border border-[#8b6830] px-1.5 py-0.5 text-[9.5px] text-[#e5be67]"
            >
              Glossário
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowTurnGuide(false);
              onUpdateBattle({ ...battle, tutorialDismissed: true });
            }}
            className="cursor-pointer text-[9.5px] uppercase text-[#cbb48c] hover:text-white"
          >
            Pular
          </button>
          {glossaryTerm && (
            <p className="w-full border-t border-[#8b6830]/40 pt-1 text-[10px] text-[#e2cfa8]">
              <strong>CA</strong> = defesa para evitar ataques • <strong>CD</strong> = dificuldade de teste • <strong>Ação</strong> = ataque/magia principal • <strong>Bônus</strong> = habilidade rápida (Fúria, Fôlego, Disparar) • <strong>Mov.</strong> = casas azuis.
            </p>
          )}
        </div>
      )}

      {bossLine && !photoMode && (
        <div className="flex items-center justify-between gap-2 rounded border border-rose-500/55 bg-rose-950/55 px-3 py-1 text-[11px] italic text-rose-100">
          <span>{bossLine}</span>
          <button
            type="button"
            onClick={() => setBossLine(null)}
            className="cursor-pointer text-xs text-rose-300 hover:text-white"
            aria-label="Dispensar fala do chefe"
          >
            ×
          </button>
        </div>
      )}

      {/* [68] Barra de Iniciativa Estilizada no Topo com Retratos Pintados */}
      {!photoMode && (
        <div className="surface-leather flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#8b6830]/65 px-2.5 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {battle.tokens
              .filter((t) => t.hp > 0)
              .sort((a, b) => b.initiative - a.initiative)
              .map((tok) => {
                const isActiveTurn = showEnemyTurnBanner ? tok.team === 'enemy' : tok.id === 'hero';
                const tokPortrait =
                  tok.team === 'enemy'
                    ? resolveEnemyPortraitUrl(tok.name, tok.isBoss)
                    : resolveHeroPortraitUrl({
                        customUrl: tok.portraitUrl,
                        portraitId: tok.portraitId as PortraitId | undefined,
                        raceVisual: tok.id === 'hero' ? heroRaceVisual : undefined,
                        archetype: tok.id === 'hero' ? heroArchetype : undefined,
                      });
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => setInspectedId(tok.id)}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[9.5px] transition md:min-h-0 ${
                      isActiveTurn && tok.id === 'hero'
                        ? 'border-[#f4cb6b] bg-[#362411] ring-2 ring-[#f4cb6b]/55 shadow-[0_0_12px_rgba(244,203,107,0.38)]'
                        : tok.team === 'enemy'
                          ? 'border-rose-500/70 bg-[#2a1214] text-rose-100'
                          : 'border-sky-400/70 bg-[#12202c] text-sky-100'
                    }`}
                  >
                    <img
                      src={tokPortrait}
                      alt={tok.name}
                      className={`h-7 w-7 rounded-full border object-cover object-top ${
                        tok.team === 'hero' ? 'border-[#f2c96b]' : tok.team === 'enemy' ? 'border-rose-400' : 'border-sky-300'
                      }`}
                    />
                    <div className="text-left leading-tight">
                      <span className="font-heading block font-bold">
                        {isActiveTurn && tok.id === 'hero' ? '▸ ' : showEnemyTurnBanner && tok.team === 'enemy' ? '▸ ' : ''}
                        {tok.name.split(' ')[0]}
                      </span>
                      <span className="text-[8.5px] opacity-80">
                        {tok.hp}/{tok.maxHp} PV
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            <span className="hidden rounded border border-[#8b6830]/40 bg-[#140d07]/85 px-2 py-0.5 text-[#cbb48c] sm:inline">
              {biomePal.label} • T{battle.round}
            </span>
            <button
              type="button"
              onClick={() => setInlineRollMode((m) => !m)}
              title="Alternar entre rolagem rápida na arena ou modal 3D"
              className="min-h-[44px] cursor-pointer rounded border border-[#6d5029] bg-[#1e140c] px-2 py-0.5 text-[9.5px] text-[#f2c96b] md:min-h-0"
            >
              {inlineRollMode ? 'Dado Rápido' : 'Dado 3D'}
            </button>
            <button
              type="button"
              onClick={() => setShowLogDrawer((l) => !l)}
              className="min-h-[44px] cursor-pointer rounded border border-[#6d5029] bg-[#1e140c] px-2 py-0.5 text-[9.5px] text-[#cbb48c] md:min-h-0"
            >
              Histórico
            </button>
            <button
              type="button"
              onClick={() => setPhotoMode((p) => !p)}
              className="min-h-[44px] cursor-pointer rounded border border-[#6d5029] bg-[#1e140c] px-2 py-0.5 text-[9.5px] text-[#cbb48c] md:min-h-0"
              title="Ocultar barras para foco visual"
            >
              Foco
            </button>
          </div>
        </div>
      )}

      {/* Arena 2.5D com Camada de Terreno em Cache */}
      <div className="relative min-h-[300px] w-full max-w-full flex-1 overflow-auto rounded-md border-2 border-[#cfa246]/70 bg-[#140e09] p-4">
        <div
          className="relative mx-auto"
          style={{
            width: `${battle.width * TILE_PX}px`,
            height: `${battle.height * TILE_PX}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
          }}
        >
          {/* Camada estática em cache */}
          <canvas
            ref={terrainCanvasRef}
            className="pointer-events-none absolute inset-0 rounded-sm"
          />

          {/* Interações de casas */}
          <div
            className="relative z-10 grid"
            style={{
              gridTemplateColumns: `repeat(${battle.width}, ${TILE_PX}px)`,
              gridTemplateRows: `repeat(${battle.height}, ${TILE_PX}px)`,
            }}
          >
            {battle.tiles.flat().map((tile) => {
              const key = `${tile.x},${tile.y}`;
              const token = battle.tokens.find((t) => t.x === tile.x && t.y === tile.y && t.hp > 0);
              const isReach = reachableSet.has(key);
              const isArea = areaSet.has(key);
              const isLoot = battle.groundLoot.find((l) => l.x === tile.x && l.y === tile.y);
              const scorch = battle.persistentSurfaces?.find((s) => s.x === tile.x && s.y === tile.y);

              const preview =
                token?.team === 'enemy' && heroToken && isArea
                  ? computeCombatPreview(battle, heroToken, token, {
                      baseDiceMax: activeSkill.diceMax,
                      flatBonus: 2 + (upcastLevel - 1) * 4,
                      element: activeSkill.element,
                      isSaveSpell: activeSkill.isSaveSpell,
                      saveStat: activeSkill.saveStat,
                      saveDc: activeSkill.saveDc,
                    })
                  : null;

              return (
                <button
                  key={key}
                  type="button"
                  title={TERRAIN_DESC[tile.terrain]}
                  onMouseEnter={() => setHoverCell({ x: tile.x, y: tile.y })}
                  onClick={() => handleCellClick(tile.x, tile.y)}
                  onDoubleClick={() => handleCellDoubleClick(tile.x, tile.y)}
                  style={{ width: `${TILE_PX}px`, height: `${TILE_PX}px` }}
                  aria-label={`Casa ${tile.x + 1},${tile.y + 1} ${tile.terrain}${token ? ` ${token.name}` : ''}`}
                  className={`relative flex cursor-pointer items-center justify-center border transition ${
                    isArea
                      ? activeSkill.element === 'fogo'
                        ? 'border-orange-300 bg-orange-500/40 shadow-[inset_0_0_16px_rgba(255,140,40,0.6)]'
                        : 'border-amber-300 bg-amber-500/30'
                      : isReach
                        ? 'border-sky-300/80 bg-sky-400/20 hover:bg-sky-400/35'
                        : 'border-white/5 hover:border-amber-200/40'
                  }`}
                >
                  {scorch && <span className="pointer-events-none absolute inset-1 rounded-full bg-black/35 blur-[2px]" />}
                  {!token && HAS_TERRAIN_ICON.has(tile.terrain) && (
                    <span className="pointer-events-none drop-shadow">
                      <TerrainEmblem terrain={tile.terrain} />
                    </span>
                  )}
                  {!token && isLoot && (
                    <span className="animate-bounce text-[#f2c96b] drop-shadow">
                      <CoinEmblem size={18} />
                    </span>
                  )}

                  {/* Token Circular 1:1 Travado (HELENA-02: zero distorção oval no Foco ou mobile!) */}
                  {token && (() => {
                    const tokPx = Math.max(26, Math.min(48, Math.round(TILE_PX * 0.84)));
                    return (
                      <div
                        data-testid={`tactical-token-${token.id}`}
                        style={{ width: `${tokPx}px`, height: `${tokPx}px` }}
                        className={`relative flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] shadow-[0_4px_12px_rgba(0,0,0,0.7)] transition-transform duration-200 ${
                          token.team === 'hero'
                            ? battle.rageActive
                              ? 'border-rose-400 bg-[#3a1212] shadow-[0_0_18px_rgba(244,63,94,0.85)]'
                              : 'border-[#f4cb6b] bg-[#2a1d11] shadow-[0_0_16px_rgba(244,203,107,0.75)]'
                            : token.team === 'ally'
                              ? 'border-sky-400 bg-sky-950'
                              : token.isBoss
                                ? 'border-rose-400 bg-rose-950 ring-2 ring-amber-300/80'
                                : 'border-rose-500 bg-stone-900'
                        } ${isArea && token.team === 'enemy' ? 'ring-2 ring-orange-300 scale-105' : ''} ${
                          lungeId === token.id ? 'translate-x-2 -translate-y-1 scale-110' : ''
                        }`}
                      >
                      {token.id === 'hero' && phase !== 'idle' && (
                        <span className="pointer-events-none absolute inset-0 z-10 rounded-full border-2 border-dashed border-orange-300 animate-spin" />
                      )}
                      <img
                        src={
                          token.team === 'enemy'
                            ? resolveEnemyPortraitUrl(token.name, token.isBoss)
                            : resolveHeroPortraitUrl({
                                customUrl: token.portraitUrl,
                                portraitId: token.portraitId as PortraitId | undefined,
                                raceVisual: token.id === 'hero' ? heroRaceVisual : undefined,
                                archetype: token.id === 'hero' ? heroArchetype : undefined,
                              })
                        }
                        alt={token.name}
                        className="h-full w-full object-cover object-top"
                      />
                      {token.isBoss && (
                        <CrownEmblem
                          size={12}
                          className="absolute top-0.5 text-amber-300 drop-shadow"
                        />
                      )}
                      <span
                        className="absolute bottom-0 left-0 h-1.5 transition-all"
                        style={{
                          width: `${Math.max(0, Math.round((token.hp / Math.max(1, token.maxHp)) * 100))}%`,
                          backgroundColor: token.team === 'enemy' ? '#f43f5e' : '#34d399',
                        }}
                      />
                    </div>
                    );
                  })()}

                  {/* [51][89][LUCAS-03] Badge Flutuante: CD para Save Spells vs % Acerto para Ataques */}
                  {preview && (
                    <span className="font-heading pointer-events-none absolute -top-6 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded border border-[#f2c96b] bg-[#2a1510]/95 px-1.5 py-0.5 text-[9.5px] font-bold text-[#f2c96b] shadow-xl">
                      {!preview.hasLoS
                        ? 'Sem LoS'
                        : activeSkill.isSaveSpell
                          ? `CD ${activeSkill.saveDc || 13} ${activeSkill.saveStat || 'DES'} (½ dano)`
                          : `${preview.hitChancePct}% Acerto`}
                      {preview.isLethal ? ' [Letal]' : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* [47][48] Rota A* Pontilhada + Aviso de Ataque de Oportunidade */}
          <svg
            viewBox={`0 0 ${battle.width * TILE_PX} ${battle.height * TILE_PX}`}
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          >
            {hoverPathInfo && hoverPathInfo.path.length > 1 && (
              <polyline
                points={hoverPathInfo.path
                  .map((p) => `${p.x * TILE_PX + TILE_PX / 2},${p.y * TILE_PX + TILE_PX / 2}`)
                  .join(' ')}
                fill="none"
                stroke={hoverPathInfo.provokesAoO ? '#f43f5e' : '#7dd3fc'}
                strokeWidth="4"
                strokeDasharray="6 5"
              />
            )}
            {/* [79] Prévia de Empurrão / Mira */}
            {heroToken && focusTarget && phase !== 'idle' && (
              <line
                x1={heroToken.x * TILE_PX + TILE_PX / 2}
                y1={heroToken.y * TILE_PX + TILE_PX / 2}
                x2={focusTarget.x * TILE_PX + TILE_PX / 2}
                y2={focusTarget.y * TILE_PX + TILE_PX / 2}
                stroke={
                  !hasLineOfSight(battle, heroToken.x, heroToken.y, focusTarget.x, focusTarget.y)
                    ? '#ef4444'
                    : '#ffba49'
                }
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            )}
          </svg>

          {/* Números Flutuantes Efêmeros */}
          {localFloatingTexts.map((ft) => (
            <span
              key={ft.id}
              style={{ left: `${ft.x * TILE_PX + 10}px`, top: `${ft.y * TILE_PX}px` }}
              className={`pointer-events-none absolute z-30 font-bold drop-shadow animate-hp-float ${
                ft.color === 'crit' ? 'text-base text-amber-300' : ft.color === 'miss' ? 'text-[10px] text-sky-200' : 'text-sm text-rose-300'
              }`}
            >
              {ft.text}
            </span>
          ))}
        </div>
      </div>

      {/* [42] BARRA FLUTUANTE DE CONFIRMAÇÃO — PREPARADO: ... [LANÇAR AGORA] [Cancelar (ESC)] */}
      {phase !== 'idle' && (
        <div className="z-30 flex flex-wrap items-center justify-between gap-2 rounded-md border-2 border-[#f4cb6b] bg-gradient-to-r from-[#281a0f] via-[#3a2515] to-[#281a0f] px-4 py-2 shadow-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <strong className="font-heading tracking-wider uppercase text-[#f2c96b]">
              PREPARADO: {activeSkill.name}
            </strong>
            <span className="text-[#ccb793]">
              • {activeSkill.areaLabel} • <strong>{targetedEnemies.length} Alvo(s) na Área</strong>
            </span>
            {friendlyFireAlert && (
              <span className="rounded bg-amber-500/25 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                [!] Fogo Amigo!
              </span>
            )}
            <span className="hidden text-[10px] text-[#cbb48c]/80 sm:inline">
              (Duplo clique no alvo ou Enter para lançar)
            </span>
            {activeSkill.isSaveSpell && isCasterClass && heroSpellSlots && (
              <select
                value={upcastLevel}
                aria-label="Nível da magia"
                onChange={(e) => setUpcastLevel(Number(e.target.value) as 1 | 2 | 3)}
                className="rounded border border-[#cfa246] bg-[#140d08] px-1.5 py-0.5 text-[10px] text-[#f2c96b]"
              >
                {([1, 2, 3] as const).map((lvl) => {
                  const available = hasFreeSpellSlot(lvl);
                  return (
                    <option key={lvl} value={lvl} disabled={!available}>
                      Nível {lvl}{lvl > 1 ? ` (+${(lvl - 1) * 4})` : ''}{!available ? ' (sem espaço)' : ''}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLaunchPrepared}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-[#fff0b3] bg-gradient-to-b from-[#f0c55d] to-[#b88424] px-5 py-1.5 text-xs font-bold tracking-wider uppercase text-[#190f05] shadow-[0_0_16px_rgba(240,197,93,0.55)] md:min-h-0"
            >
              LANÇAR AGORA
            </button>
            <button
              type="button"
              onClick={handleCancelAim}
              className="font-heading min-h-[44px] cursor-pointer rounded border border-[#cfa246]/60 bg-[#1a110a] px-3 py-1.5 text-xs uppercase text-[#ccb793] md:min-h-0"
            >
              Cancelar (ESC)
            </button>
          </div>
        </div>
      )}

      {/* [54] Pop-up Rápido de Reação no Turno Inimigo */}
      {enemyReactionPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-indigo-400 bg-indigo-950/75 px-3 py-1.5 text-xs text-indigo-100">
          <span className="flex items-center gap-1.5">
            <BoltEmblem size={14} /> {enemyReactionPrompt.enemyName} causou {enemyReactionPrompt.dmg} de dano! Usar <strong>Escudo Arcano (+5 CA)</strong> como Reação?
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                onConsumeSpellSlot?.(1);
                onUpdateBattle({
                  ...battle,
                  floatingTexts: [],
                  reactionAvailable: false,
                  tokens: battle.tokens.map((t) =>
                    t.id === 'hero' ? { ...t, hp: Math.min(t.maxHp, t.hp + enemyReactionPrompt.dmg) } : t,
                  ),
                }, 'Reação: Escudo Arcano negou o golpe (-1 espaço Nv.1)!');
                setEnemyReactionPrompt(null);
              }}
              className="cursor-pointer rounded bg-indigo-400 px-2.5 py-0.5 text-[10px] font-bold text-black"
            >
              Usar Escudo
            </button>
            <button
              type="button"
              onClick={() => setEnemyReactionPrompt(null)}
              className="cursor-pointer rounded border border-indigo-300/40 px-2 py-0.5 text-[10px]"
            >
              Ignorar
            </button>
          </div>
        </div>
      )}

      {/* [46][50][74] Action Dock Ornamentada Inferior (fixa acima da bottom nav no Mobile!) */}
      {!photoMode && (
        <div className="fixed inset-x-2 bottom-[60px] z-30 flex flex-wrap items-center justify-between gap-1.5 rounded-md border border-[#cfa246]/85 bg-gradient-to-r from-[#22160d] via-[#2e1e12] to-[#22160d] px-2 py-1.5 shadow-[0_-6px_22px_rgba(0,0,0,0.8)] md:static md:gap-2 md:px-3 md:py-2 md:shadow-none">
          {/* Mini HUD Herói */}
          <div className="hidden min-w-[130px] items-center gap-2 sm:flex">
            {heroToken && (
              <>
                <span className="font-heading text-xs font-bold text-[#f2c96b]">{heroToken.name}</span>
                <span className="text-[10.5px] text-rose-200">
                  PV {heroToken.hp}/{heroToken.maxHp}
                </span>
              </>
            )}
          </div>

          {/* Slots 1–6 Habilidades com Emblemas Metálicos e Rótulos Claros */}
          <div className="flex flex-wrap gap-1.5">
            {arenaSkills.map((sk) => {
              const selected = phase !== 'idle' && activeSkillId === sk.id;
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={
                    (sk.costType === 'bonus' ? !bonusAvail : !actionAvail) ||
                    (sk.kind === 'second_wind' && Boolean(battle.secondWindUsed)) ||
                    (sk.kind === 'rage' && (Boolean(battle.rageActive) || heroRagesRemaining <= 0))
                  }
                  onClick={() => handlePrepareSkill(sk)}
                  title={`${sk.name} (${sk.areaLabel})${sk.kind === 'rage' ? ` • Restantes: ${heroRagesRemaining}` : ''}`}
                  className={`relative flex min-h-[48px] w-[58px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded border-2 px-1 py-1 transition disabled:opacity-40 ${
                    selected
                      ? 'border-[#f8df95] bg-gradient-to-b from-[#6a3b14] to-[#2e1808] shadow-[0_0_14px_rgba(248,223,149,0.55)]'
                      : 'border-[#9d7734] bg-gradient-to-b from-[#2a1c11] to-[#140d07] hover:border-[#f2c96b]'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[8px] font-bold text-[#f2c96b]">
                    {sk.key}
                  </span>
                  <SkillEmblem id={sk.id} size={18} />
                  <span className="font-heading max-w-full truncate text-[8px] font-bold leading-none text-[#f3e6ca]">
                    {sk.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Botão D20 Central */}
          <button
            type="button"
            onClick={onOpenDiceRoll}
            className="btn-brass font-heading flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[10.5px] font-bold uppercase md:min-h-0"
          >
            <DiceEmblem size={15} /> D20
          </button>

          {/* Economia de Turno + Encerrar Turno */}
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            <div className="flex flex-col leading-tight text-[#ccb793]">
              <span>Ação: <strong className={actionAvail ? 'text-emerald-300' : 'text-stone-500'}>{actionAvail ? '✓' : '—'}</strong></span>
              <span>Bônus: <strong className={bonusAvail ? 'text-emerald-300' : 'text-stone-500'}>{bonusAvail ? '✓' : '—'}</strong></span>
              <span>Mov.: <strong className="text-sky-300">{heroToken?.moveLeft ?? 0}/{heroToken?.moveRange ?? 4}</strong></span>
            </div>
            {battle.undoMoveSnapshot && (
              <button
                type="button"
                onClick={handleUndoMove}
                className="cursor-pointer rounded border border-sky-400/50 bg-[#140d08] px-2 py-1 text-[9.5px] text-sky-200"
              >
                ↶ Mov.
              </button>
            )}
            <select
              value={battle.stance}
              aria-label="Postura de combate"
              onChange={(e) => onUpdateBattle({ ...battle, stance: e.target.value as CombatStance })}
              className="hidden whitespace-nowrap rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-[10px] text-[#f3e6ca] xl:block"
            >
              <option value="balanced">Equilibrada</option>
              <option value="offensive">Ofensiva</option>
              <option value="defensive">Defensiva</option>
            </select>
            <button
              type="button"
              onClick={() => setZoom((z) => (z === 1 ? 0.85 : 1))}
              className="hidden cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-1.5 py-1 text-[9.5px] text-[#cbb48c] sm:block"
              title="Zoom"
            >
              ⌖
            </button>
            <button
              type="button"
              onClick={handleEndTurn}
              className={`font-heading min-h-[44px] cursor-pointer rounded px-3.5 py-2 text-[10.5px] font-bold uppercase md:min-h-0 ${
                !actionAvail
                  ? 'btn-brass animate-pulse'
                  : 'border border-[#cfa246] bg-[#1a1109] text-[#f2c96b] hover:border-[#f2c96b]'
              }`}
            >
              Encerrar Turno
            </button>
          </div>
        </div>
      )}

      {/* [82] Log Compacto Filtrável + Inspetor */}
      {(showLogDrawer || inspectedId) && (
        <div className="flex flex-wrap items-start justify-between gap-2 rounded border border-[#cfa246]/40 bg-[#140d08] p-2.5 text-[11px]">
          {showLogDrawer && (
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex gap-1 text-[9.5px]">
                {(['all', 'hit', 'spell'] as const).map((lf) => (
                  <button
                    key={lf}
                    type="button"
                    onClick={() => setLogFilter(lf)}
                    className={`cursor-pointer rounded px-2 py-0.5 uppercase ${logFilter === lf ? 'bg-[#cfa246] font-bold text-black' : 'bg-[#22160d] text-[#ccb793]'}`}
                  >
                    {lf === 'all' ? 'Todos' : lf === 'hit' ? 'Golpes' : 'Magias'}
                  </button>
                ))}
              </div>
              <ul ref={logListRef} className="max-h-24 space-y-0.5 overflow-y-auto text-[10.5px] text-[#ccb793]">
                {visibleLog.map((e) => (
                  <li key={e.id} title={e.formula || undefined}>
                    {e.text} {e.formula ? <span className="text-[9.5px] text-[#f2c96b]/80">({e.formula})</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {inspectedId && (
            <div className="text-[10.5px] text-[#ccb793]">
              {(() => {
                const tok = battle.tokens.find((t) => t.id === inspectedId);
                if (!tok) return null;
                return (
                  <>
                    <strong className="text-[#f2c96b]">{tok.name}</strong> • PV {tok.hp}/{tok.maxHp} • CA {tok.ac} • {tok.intent}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
