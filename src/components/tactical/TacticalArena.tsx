import { useEffect, useMemo, useRef, useState } from 'react';
import { rollDie } from '../../data/rules';
import {
  chebyshev,
  checkElementalCombo,
  computeCoverBonus,
  getAoECells,
  getAttackRangeCells,
  getReachableCells,
  isFlanking,
  revealAroundHero,
  stepEnemyAI,
} from '../../engine/tacticalEngine';
import type {
  AnimationIntensity,
  CombatStance,
  CombatViewMode,
  DamageElement,
  TacticalState,
  TacticalToken,
  TerrainType,
} from '../../types/expansion';
import type { PortraitId } from '../../types/rpg';
import { generateId } from '../../utils/id';
import { HeroPortrait } from '../icons/HeroPortrait';

interface TacticalArenaProps {
  battle: TacticalState;
  combatViewMode: CombatViewMode;
  animationIntensity?: AnimationIntensity;
  onChangeViewMode: (mode: CombatViewMode) => void;
  onUpdateBattle: (next: TacticalState, narrativeLog?: string) => void;
  onLootCollected?: (gold: number, itemLabel?: string) => void;
  onBattleEnd: (outcome: 'victory' | 'defeat' | 'fled', summaryText: string) => void;
}

const BIOME_STYLES: Record<
  TacticalState['biome'],
  { bg: string; cellA: string; cellB: string; label: string }
> = {
  road: {
    bg: '#1c2419',
    cellA: 'rgba(82,102,68,0.42)',
    cellB: 'rgba(63,79,51,0.42)',
    label: 'Estrada Real',
  },
  citadel: {
    bg: '#1e1f27',
    cellA: 'rgba(78,82,99,0.45)',
    cellB: 'rgba(58,61,76,0.45)',
    label: 'Cidadela de Pedra',
  },
  lava: {
    bg: '#281511',
    cellA: 'rgba(92,45,35,0.48)',
    cellB: 'rgba(70,32,24,0.48)',
    label: 'Caverna de Lava',
  },
  ship: {
    bg: '#1a232d',
    cellA: 'rgba(116,84,54,0.48)',
    cellB: 'rgba(94,66,40,0.48)',
    label: 'Convés de Navio',
  },
  catacombs: {
    bg: '#151419',
    cellA: 'rgba(68,62,74,0.48)',
    cellB: 'rgba(48,43,54,0.48)',
    label: 'Catacumbas',
  },
  tavern: {
    bg: '#221710',
    cellA: 'rgba(112,76,48,0.45)',
    cellB: 'rgba(88,58,36,0.45)',
    label: 'Taverna',
  },
};

const TERRAIN_GLYPH: Partial<Record<TerrainType, string>> = {
  pillar: '🏛',
  tree: '🌲',
  water: '〰',
  oil: '🛢',
  fire: '🔥',
  spikes: '⚠',
  high_ground: '▲',
  barrel: '💣',
  brazier: '🕯',
  exit: '🚪',
  poison_cloud: '☠',
};

const ROLE_ICON: Record<TacticalToken['role'], string> = {
  hero: '⚔',
  ally: '🛡',
  scout: '🗡',
  brute: '🪓',
  archer: '🏹',
  caster: '✦',
  summoner: '☽',
  boss: '👑',
};

const STANCE_LABELS: Record<CombatStance, { label: string; desc: string }> = {
  balanced: { label: 'Equilibrada', desc: 'Sem bônus/penalidade' },
  offensive: { label: 'Ofensiva', desc: '+2 ATQ / -2 CA' },
  defensive: { label: 'Defensiva', desc: '+2 CA / -2 ATQ' },
};

interface ProjectileFx {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

export function TacticalArena({
  battle,
  combatViewMode,
  animationIntensity = 'balanced',
  onChangeViewMode,
  onUpdateBattle,
  onLootCollected,
  onBattleEnd,
}: TacticalArenaProps) {
  const [selectedAction, setSelectedAction] = useState<
    'move' | 'attack' | 'aoe_fire' | 'aoe_bolt' | 'push' | 'overwatch' | 'prone'
  >('attack');
  const [inspectedTokenId, setInspectedTokenId] = useState<string | null>(null);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [photoMode, setPhotoMode] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showEnemyTurnBanner, setShowEnemyTurnBanner] = useState(false);
  const [hitStop, setHitStop] = useState(false);
  const [critZoom, setCritZoom] = useState(false);
  const [shake, setShake] = useState(false);
  const [lungeTokenId, setLungeTokenId] = useState<string | null>(null);
  const [projectiles, setProjectiles] = useState<ProjectileFx[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const heroToken = battle.tokens.find((t) => t.id === 'hero');
  const activeTokenId = battle.turnOrder[battle.activeTurnIdx % Math.max(1, battle.turnOrder.length)];
  const isHeroTurn = activeTokenId === 'hero' && Boolean(heroToken && heroToken.hp > 0);
  const inspectedToken = battle.tokens.find((t) => t.id === inspectedTokenId) || null;
  const biomeStyle = BIOME_STYLES[battle.biome] || BIOME_STYLES.road;

  const reachableSet = useMemo(() => {
    if (!heroToken || !isHeroTurn) return new Set<string>();
    return new Set(getReachableCells(battle, heroToken).map((c) => `${c.x},${c.y}`));
  }, [battle, heroToken, isHeroTurn]);

  const attackRangeSet = useMemo(() => {
    if (!heroToken || !isHeroTurn) return new Set<string>();
    const r =
      selectedAction === 'aoe_fire' || selectedAction === 'aoe_bolt'
        ? 5
        : selectedAction === 'push' || selectedAction === 'prone'
          ? 1
          : heroToken.attackRange;
    return new Set(getAttackRangeCells(battle, heroToken.x, heroToken.y, r).map((c) => `${c.x},${c.y}`));
  }, [battle, heroToken, isHeroTurn, selectedAction]);

  const aoePreviewSet = useMemo(() => {
    if (!hoverCell || !heroToken) return new Set<string>();
    if (selectedAction !== 'aoe_fire' && selectedAction !== 'aoe_bolt') return new Set<string>();
    const shape = selectedAction === 'aoe_fire' ? 'circle' : 'line';
    return new Set(
      getAoECells(battle, heroToken.x, heroToken.y, hoverCell.x, hoverCell.y, shape, 1).map(
        (c) => `${c.x},${c.y}`,
      ),
    );
  }, [battle, heroToken, hoverCell, selectedAction]);

  const telegraphedSet = useMemo(() => {
    const s = new Set<string>();
    for (const z of battle.telegraphedZones) {
      for (const c of z.cells) s.add(`${c.x},${c.y}`);
    }
    return s;
  }, [battle.telegraphedZones]);

  // Basic gamepad support (Arrow keys / Enter / Space inside arena)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p' && e.shiftKey) {
        setPhotoMode((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const triggerJuice = (isCrit: boolean, heavy: boolean) => {
    if (animationIntensity === 'reduced') return;
    if (heavy || isCrit) {
      setHitStop(true);
      setShake(true);
      window.setTimeout(() => setHitStop(false), 70);
      window.setTimeout(() => setShake(false), 260);
    }
    if (isCrit) {
      setCritZoom(true);
      window.setTimeout(() => setCritZoom(false), 420);
    }
  };

  const spawnProjectile = (x1: number, y1: number, x2: number, y2: number, color: string) => {
    if (animationIntensity === 'reduced') return;
    const id = generateId();
    setProjectiles((p) => [...p, { id, x1, y1, x2, y2, color }]);
    window.setTimeout(() => {
      setProjectiles((p) => p.filter((pr) => pr.id !== id));
    }, 320);
  };

  const checkBattleResolution = (nextState: TacticalState) => {
    const enemiesAlive = nextState.tokens.filter((t) => t.team === 'enemy' && t.hp > 0);
    const heroAlive = nextState.tokens.find((t) => t.id === 'hero' && t.hp > 0);
    if (!heroAlive) {
      onBattleEnd(
        'defeat',
        `Derrota após ${nextState.round} rodadas. Dano causado: ${nextState.damageDealt}.`,
      );
      return true;
    }
    if (enemiesAlive.length === 0) {
      const summary = `Vitória tática em ${nextState.round} rodada(s)! Dano causado: ${nextState.damageDealt} • Mitigado: ${nextState.damageMitigated} • Inimigos abatidos: ${nextState.enemiesDefeated}.`;
      const summaryObj = {
        victory: true,
        damageDealt: nextState.damageDealt,
        damageMitigated: nextState.damageMitigated,
        turnsElapsed: nextState.round,
        xpEarned: nextState.enemiesDefeated * 45,
        goldEarned: nextState.enemiesDefeated * 18,
        lootItems: [],
        enemiesDefeated: nextState.enemiesDefeated,
      };
      onUpdateBattle({ ...nextState, active: false, summary: summaryObj }, `🏆 ${summary}`);
      onBattleEnd('victory', summary);
      return true;
    }
    return false;
  };

  const moveHeroTo = (x: number, y: number) => {
    if (!heroToken || !isHeroTurn) return;
    const tile = battle.tiles[y]?.[x];
    if (!tile) return;

    // Flee via green exit tile
    if (tile.terrain === 'exit') {
      onBattleEnd('fled', 'Você alcançou a saída verde e recuou taticamente do combate.');
      return;
    }

    const cost = Math.max(1, manhattanCost(heroToken.x, heroToken.y, x, y));
    let dmgHazard = 0;
    const floatingTexts = [...battle.floatingTexts];
    if (tile.terrain === 'fire' || tile.terrain === 'spikes') {
      dmgHazard = 3;
      floatingTexts.push({
        id: generateId(),
        x,
        y,
        text: `-${dmgHazard} ${tile.terrain === 'fire' ? 'Fogo' : 'Espinhos'}`,
        color: 'damage',
        createdAt: Date.now(),
      });
    }

    const tokens = battle.tokens.map((t) =>
      t.id === 'hero'
        ? {
            ...t,
            x,
            y,
            hp: Math.max(0, t.hp - dmgHazard),
            moveLeft: Math.max(0, t.moveLeft - cost),
          }
        : t,
    );

    // Collect ground loot automatically
    const lootHere = battle.groundLoot.find((l) => l.x === x && l.y === y);
    let groundLoot = battle.groundLoot;
    let log = `${heroToken.name} moveu-se para (${x + 1}, ${y + 1}).`;
    if (lootHere) {
      groundLoot = battle.groundLoot.filter((l) => l.id !== lootHere.id);
      const lootLabel = lootHere.itemName || 'Bolsa de Moedas';
      onLootCollected?.(lootHere.gold, lootLabel);
      log += ` 💰 Recolheu ${lootLabel} (+${lootHere.gold} PO)!`;
    }
    if (dmgHazard > 0) log += ` ⚠ Sofreu ${dmgHazard} de dano ambiental.`;

    const next: TacticalState = {
      ...battle,
      tokens,
      groundLoot,
      floatingTexts: floatingTexts.slice(-8),
      tiles: revealAroundHero({ ...battle, tokens }),
    };
    onUpdateBattle(next, log);
    checkBattleResolution(next);
  };

  const applyDamage = (
    target: TacticalToken,
    rawDmg: number,
    element: DamageElement,
    isCrit: boolean,
    labelExtra = '',
  ) => {
    if (!heroToken) return;
    let dmg = rawDmg;
    let note = labelExtra;

    if (target.resistances.includes(element)) {
      dmg = Math.max(1, Math.floor(dmg * 0.5));
      note += ' (Resistido)';
    }
    if (target.weaknesses.includes(element)) {
      dmg = Math.round(dmg * 1.5);
      note += ' (Fraqueza!)';
    }

    const tile = battle.tiles[target.y][target.x];
    const combo = checkElementalCombo(tile, element);
    dmg += combo.bonusDamage;
    const newTiles = combo.newTerrain
      ? battle.tiles.map((row, ry) =>
          row.map((c, rx) => (rx === target.x && ry === target.y ? { ...c, terrain: combo.newTerrain! } : c)),
        )
      : battle.tiles;

    const newHp = Math.max(0, target.hp - dmg);
    const defeated = newHp === 0 && target.hp > 0;
    const groundLoot = [...battle.groundLoot];
    if (defeated && target.team === 'enemy') {
      groundLoot.push({
        id: generateId(),
        x: target.x,
        y: target.y,
        itemName: `Saque de ${target.name}`,
        gold: target.isBoss ? 65 : 14,
      });
    }

    const floatingTexts = [
      ...battle.floatingTexts,
      {
        id: generateId(),
        x: target.x,
        y: target.y,
        text: isCrit ? `CRIT -${dmg}!` : `-${dmg}`,
        color: isCrit ? ('crit' as const) : element === 'veneno' ? ('poison' as const) : ('damage' as const),
        createdAt: Date.now(),
      },
    ];

    const tokens = battle.tokens.map((t) =>
      t.id === target.id
        ? { ...t, hp: newHp, prone: selectedAction === 'prone' ? true : t.prone }
        : t.id === 'hero'
          ? { ...t, hasActed: true }
          : t,
    );

    const next: TacticalState = {
      ...battle,
      tiles: newTiles,
      tokens,
      groundLoot,
      floatingTexts: floatingTexts.slice(-8),
      damageDealt: battle.damageDealt + dmg,
      enemiesDefeated: battle.enemiesDefeated + (defeated ? 1 : 0),
    };

    triggerJuice(isCrit, dmg >= 8);
    const comboStr = combo.label ? ` ${combo.label}` : '';
    const log = `⚔ ${heroToken.name} causou ${dmg} de dano ${element} em ${target.name}${note}.${comboStr}${defeated ? ` ☠ ${target.name} tombou!` : ''}`;
    onUpdateBattle(next, log);
    checkBattleResolution(next);
  };

  const handleCellClick = (x: number, y: number) => {
    const tokenHere = battle.tokens.find((t) => t.x === x && t.y === y && t.hp > 0);
    if (tokenHere) {
      setInspectedTokenId(tokenHere.id);
    }

    if (!isHeroTurn || !heroToken) return;

    // Interactive arena objects (barrel / brazier)
    const tile = battle.tiles[y][x];
    if (tile.terrain === 'barrel' && !tile.objectUsed && chebyshev(heroToken.x, heroToken.y, x, y) <= heroToken.attackRange) {
      const nextTiles = battle.tiles.map((row, ry) =>
        row.map((c, rx) => (rx === x && ry === y ? { ...c, terrain: 'fire' as TerrainType, objectUsed: true } : c)),
      );
      const tokens = battle.tokens.map((t) => {
        if (t.team === 'enemy' && t.hp > 0 && chebyshev(t.x, t.y, x, y) <= 1) {
          return { ...t, hp: Math.max(0, t.hp - 10) };
        }
        return t.id === 'hero' ? { ...t, hasActed: true } : t;
      });
      triggerJuice(true, true);
      onUpdateBattle(
        { ...battle, tiles: nextTiles, tokens, damageDealt: battle.damageDealt + 10 },
        `💥 ${heroToken.name} detonou o Barril Explosivo em (${x + 1}, ${y + 1}), incendiando a área!`,
      );
      return;
    }

    if (selectedAction === 'aoe_fire' || selectedAction === 'aoe_bolt') {
      if (heroToken.hasActed) return;
      const shape = selectedAction === 'aoe_fire' ? 'circle' : 'line';
      const cells = getAoECells(battle, heroToken.x, heroToken.y, x, y, shape, 1);
      const element: DamageElement = selectedAction === 'aoe_fire' ? 'fogo' : 'raio';
      spawnProjectile(heroToken.x, heroToken.y, x, y, element === 'fogo' ? '#ff7043' : '#38bdf8');
      const hitEnemy = battle.tokens.find(
        (t) => t.team === 'enemy' && t.hp > 0 && cells.some((c) => c.x === t.x && c.y === t.y),
      );
      if (hitEnemy) {
        applyDamage(hitEnemy, rollDie('d8') + 2, element, false, ` [${selectedAction === 'aoe_fire' ? 'Bola de Fogo' : 'Raio'}]`);
      }
      return;
    }

    if (tokenHere && tokenHere.team === 'enemy' && !heroToken.hasActed) {
      if (chebyshev(heroToken.x, heroToken.y, tokenHere.x, tokenHere.y) <= Math.max(1, heroToken.attackRange)) {
        if (selectedAction === 'push') {
          const dx = Math.sign(tokenHere.x - heroToken.x);
          const dy = Math.sign(tokenHere.y - heroToken.y);
          const nx = Math.max(0, Math.min(battle.width - 1, tokenHere.x + dx));
          const ny = Math.max(0, Math.min(battle.height - 1, tokenHere.y + dy));
          const tokens = battle.tokens.map((t) =>
            t.id === tokenHere.id ? { ...t, x: nx, y: ny } : t.id === 'hero' ? { ...t, hasActed: true } : t,
          );
          onUpdateBattle(
            { ...battle, tokens },
            `💨 ${heroToken.name} empurrou ${tokenHere.name} para (${nx + 1}, ${ny + 1})!`,
          );
          return;
        }

        // Lunge or projectile VFX
        if (chebyshev(heroToken.x, heroToken.y, tokenHere.x, tokenHere.y) <= 1) {
          setLungeTokenId('hero');
          window.setTimeout(() => setLungeTokenId(null), 220);
        } else {
          spawnProjectile(heroToken.x, heroToken.y, tokenHere.x, tokenHere.y, '#fcd34d');
        }

        const stanceAtk = battle.stance === 'offensive' ? 2 : battle.stance === 'defensive' ? -2 : 0;
        const flankBonus = isFlanking(battle, heroToken, tokenHere) ? 2 : 0;
        const highGround = battle.tiles[heroToken.y][heroToken.x].elevation > battle.tiles[tokenHere.y][tokenHere.x].elevation ? 2 : 0;
        const cover = computeCoverBonus(battle, heroToken, tokenHere);
        const coverAc = cover === 'half' ? 2 : cover === 'full' ? 5 : 0;

        const r1 = rollDie('d20');
        const r2 = tokenHere.prone ? rollDie('d20') : 0;
        const raw = Math.max(r1, r2);
        const total = raw + heroToken.atkBonus + stanceAtk + flankBonus + highGround;
        const isCrit = raw === 20;
        const hit = isCrit || (raw !== 1 && total >= tokenHere.ac + coverAc);

        if (hit) {
          const dmg = rollDie(heroToken.damageDice) + (isCrit ? rollDie(heroToken.damageDice) : 0) + 2;
          const tags = [
            flankBonus ? 'Flanqueio +2' : '',
            highGround ? 'Terreno Elevado +2' : '',
            tokenHere.prone ? 'Alvo Caído' : '',
          ].filter(Boolean);
          applyDamage(tokenHere, dmg, heroToken.element, isCrit, tags.length ? ` [${tags.join(', ')}]` : '');
        } else {
          const tokens = battle.tokens.map((t) => (t.id === 'hero' ? { ...t, hasActed: true } : t));
          const floatingTexts = [
            ...battle.floatingTexts,
            { id: generateId(), x: tokenHere.x, y: tokenHere.y, text: 'Errou', color: 'miss' as const, createdAt: Date.now() },
          ];
          onUpdateBattle(
            { ...battle, tokens, floatingTexts: floatingTexts.slice(-8) },
            `⚔ ${heroToken.name} atacou ${tokenHere.name} (${total} vs CA ${tokenHere.ac + coverAc}) mas errou.`,
          );
        }
        return;
      }
    }

    if (!tokenHere && reachableSet.has(`${x},${y}`)) {
      moveHeroTo(x, y);
    }
  };

  const handleEndTurn = () => {
    setShowEnemyTurnBanner(true);
    let working: TacticalState = { ...battle };
    const logs: string[] = [];

    // Trigger telegraphed zones countdown
    const heroBefore = working.tokens.find((t) => t.id === 'hero')?.hp ?? 0;
    const remainingZones = [];
    for (const z of working.telegraphedZones) {
      if (z.turnsUntilImpact <= 1) {
        const hero = working.tokens.find((t) => t.id === 'hero');
        if (hero && z.cells.some((c) => c.x === hero.x && c.y === hero.y)) {
          working.tokens = working.tokens.map((t) =>
            t.id === 'hero' ? { ...t, hp: Math.max(0, t.hp - z.damage) } : t,
          );
          logs.push(`🔥 Área telegrafada "${z.name}" atingiu ${hero.name} (-${z.damage} PV)!`);
          triggerJuice(false, true);
        }
      } else {
        remainingZones.push({ ...z, turnsUntilImpact: z.turnsUntilImpact - 1 });
      }
    }
    working.telegraphedZones = remainingZones;

    // [156] Spawn reinforcement wave when countdown reaches 0
    if (working.reinforcementTurns && working.reinforcementTurns - working.round + 1 <= 0) {
      const occupied = new Set(working.tokens.filter((t) => t.hp > 0).map((t) => `${t.x},${t.y}`));
      const spawnCoords = [
        { x: working.width - 1, y: 1 },
        { x: working.width - 1, y: 6 },
        { x: working.width - 2, y: 0 },
      ].find((c) => !occupied.has(`${c.x},${c.y}`));
      if (spawnCoords) {
        const newId = generateId();
        working.tokens = [
          ...working.tokens,
          {
            id: newId,
            name: 'Reforço Inimigo',
            team: 'enemy',
            role: 'scout',
            x: spawnCoords.x,
            y: spawnCoords.y,
            hp: 10,
            maxHp: 10,
            tempHp: 0,
            ac: 12,
            atkBonus: 2,
            damageDice: 'd6',
            element: 'perfurante',
            moveRange: 3,
            moveLeft: 3,
            attackRange: 1,
            hasActed: false,
            initiative: 10,
            intent: 'Investida de flanco',
            resistances: [],
            weaknesses: [],
            prone: false,
            overwatch: false,
            moraleBroken: false,
            statuses: [],
          },
        ];
        working.turnOrder = [...working.turnOrder, newId];
        logs.push('📯 Um Reforço Inimigo surgiu na borda da arena!');
      }
      working.reinforcementTurns = undefined;
    }

    // Step each alive enemy AI
    const enemies = working.tokens.filter((t) => t.team === 'enemy' && t.hp > 0);
    for (const en of enemies) {
      const res = stepEnemyAI(working, en.id);
      working = res.state;
      if (res.log) logs.push(res.log);
    }

    // [152] Concentration check if hero took damage while buff/overwatch active
    const heroAfter = working.tokens.find((t) => t.id === 'hero');
    if (heroAfter && heroAfter.hp < heroBefore && (heroAfter.overwatch || heroAfter.statuses.length > 0)) {
      const concRoll = rollDie('d20') + 1;
      if (concRoll >= 10) {
        logs.push(`🧠 Concentração mantida (CON ${concRoll} vs CD 10)!`);
      } else {
        working.tokens = working.tokens.map((t) => (t.id === 'hero' ? { ...t, overwatch: false } : t));
        logs.push(`💥 Concentração quebrada (${concRoll} vs CD 10)!`);
      }
    }

    // Reset hero turn
    working.round += 1;
    working.reactionUsed = false;
    working.tokens = working.tokens.map((t) =>
      t.id === 'hero' ? { ...t, moveLeft: t.moveRange, hasActed: false } : { ...t, moveLeft: t.moveRange, hasActed: false },
    );
    working.activeTurnIdx = working.turnOrder.indexOf('hero');
    if (working.activeTurnIdx < 0) working.activeTurnIdx = 0;

    onUpdateBattle(working, logs.join(' '));
    window.setTimeout(() => setShowEnemyTurnBanner(false), 650);
    checkBattleResolution(working);
  };

  return (
    <div
      ref={containerRef}
      className={`ornate-frame flex flex-col gap-2.5 overflow-hidden rounded-lg bg-[var(--bg-leather)] p-3 ${
        shake ? 'animate-shake' : ''
      }`}
    >
      {/* Topo: Turno, Iniciativa & Alternador de Visualização */}
      {!photoMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-faint)] pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-heading rounded px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${
                showEnemyTurnBanner
                  ? 'bg-rose-800 text-rose-100'
                  : 'bg-emerald-800 text-emerald-100'
              }`}
            >
              {showEnemyTurnBanner ? 'TURNO DO INIMIGO' : 'SEU TURNO'} • Rodada {battle.round}
            </span>
            <span className="font-heading text-[10px] text-[var(--text-sub)]">
              Arena: {biomeStyle.label}
            </span>
            {battle.reinforcementTurns && battle.reinforcementTurns > 0 && (
              <span className="rounded bg-amber-950/70 px-2 py-0.5 text-[10px] text-amber-200">
                ⏳ Reforços em {Math.max(0, battle.reinforcementTurns - battle.round + 1)}t
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(['split', 'tactical', 'narrative'] as CombatViewMode[]).map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => onChangeViewMode(vm)}
                className={`font-heading cursor-pointer rounded px-2 py-1 text-[9.5px] font-bold uppercase ${
                  combatViewMode === vm
                    ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                    : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                }`}
              >
                {vm === 'split' ? 'Split' : vm === 'tactical' ? 'Mapa' : 'Narrativo'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
              className="cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs text-[var(--text-ink)]"
              title="Reduzir zoom"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-sub)]"
              title="Centralizar"
            >
              ⌖
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              className="cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs text-[var(--text-ink)]"
              title="Aumentar zoom"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setPhotoMode(true)}
              className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-sub)]"
              title="Modo Foto (Shift+P)"
            >
              📷
            </button>
            <button
              type="button"
              onClick={() => setShowHelp((h) => !h)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] font-bold text-[var(--border-brass-bright)]"
              title="Ajuda rápida da Arena Tática"
            >
              ?
            </button>
          </div>
        </div>
      )}

      {!photoMode && showHelp && (
        <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-[11px] text-[var(--text-sub)]">
          <strong className="text-[var(--border-brass-bright)]">Como jogar na Arena:</strong> Casas <strong>azuis</strong> = movimento. Clique em inimigo no alcance para atacar. Pilares dão <strong>+2 CA</strong> (Cobertura). Cercar o inimigo dá <strong>Flanqueio (+2 ATQ)</strong>. Setas tracejadas vermelhas indicam a intenção inimiga.
        </div>
      )}

      {/* Barra de Iniciativa */}
      {!photoMode && (
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {battle.tokens
            .filter((t) => t.hp > 0)
            .sort((a, b) => b.initiative - a.initiative)
            .map((tok) => (
              <button
                key={tok.id}
                type="button"
                onClick={() => setInspectedTokenId(tok.id)}
                className={`font-heading flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 ${
                  tok.id === activeTokenId
                    ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] font-bold text-[var(--gold-ink)]'
                    : tok.team === 'enemy'
                      ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                      : 'border-emerald-500/60 bg-emerald-950/60 text-emerald-200'
                }`}
              >
                <span>{ROLE_ICON[tok.role]}</span>
                <span className="max-w-[90px] truncate">{tok.name}</span>
                <span>({tok.hp})</span>
              </button>
            ))}
        </div>
      )}

      {/* Grid Tático 10x8 */}
      <div
        className="relative overflow-auto rounded-md border border-[var(--border-brass)] p-2"
        style={{ background: biomeStyle.bg }}
      >
        {photoMode && (
          <button
            type="button"
            onClick={() => setPhotoMode(false)}
            className="font-heading absolute top-2 right-2 z-20 cursor-pointer rounded bg-black/75 px-2.5 py-1 text-[10px] text-amber-200"
          >
            Sair Modo Foto
          </button>
        )}

        <div
          className="relative mx-auto transition-transform duration-300"
          style={{
            width: `${battle.width * 56}px`,
            transform: `scale(${zoom * (critZoom ? 1.08 : 1)})`,
            transformOrigin: 'top center',
            filter: hitStop ? 'brightness(1.25)' : undefined,
          }}
        >
          <div
            className="grid gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${battle.width}, 54px)` }}
          >
            {battle.tiles.flat().map((tile) => {
              const key = `${tile.x},${tile.y}`;
              const token = battle.tokens.find((t) => t.x === tile.x && t.y === tile.y && t.hp > 0);
              const isReach = reachableSet.has(key);
              const isRange = attackRangeSet.has(key);
              const isAoE = aoePreviewSet.has(key);
              const isTele = telegraphedSet.has(key);
              const loot = battle.groundLoot.find((l) => l.x === tile.x && l.y === tile.y);
              const dimmed = tile.revealed === false;
              const cellBg = (tile.x + tile.y) % 2 === 0 ? biomeStyle.cellA : biomeStyle.cellB;

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => setHoverCell({ x: tile.x, y: tile.y })}
                  onMouseLeave={() => setHoverCell(null)}
                  onClick={() => handleCellClick(tile.x, tile.y)}
                  aria-label={`Casa ${tile.x + 1},${tile.y + 1} ${tile.terrain}${token ? ` ${token.name}` : ''}`}
                  style={{ background: dimmed ? '#0a090d' : cellBg }}
                  className={`relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-sm border text-lg transition ${
                    isTele
                      ? 'border-rose-400 bg-rose-900/55 animate-pulse'
                      : isAoE
                        ? 'border-orange-300 bg-orange-600/45'
                        : isReach
                          ? 'border-sky-400/90 bg-sky-500/25 hover:bg-sky-500/40'
                          : isRange && token?.team === 'enemy'
                            ? 'border-rose-400 bg-rose-600/35'
                            : isRange
                              ? 'border-purple-400/45'
                              : tile.terrain === 'exit'
                                ? 'border-emerald-400 bg-emerald-900/45'
                                : 'border-white/10'
                  }`}
                >
                  {/* Terreno */}
                  {!dimmed && !token && TERRAIN_GLYPH[tile.terrain] && (
                    <span className="text-base opacity-90">{TERRAIN_GLYPH[tile.terrain]}</span>
                  )}

                  {/* Loot no chão */}
                  {!dimmed && !token && loot && (
                    <span className="animate-bounce text-base" title={loot.itemName || 'Bolsa de Moedas'}>
                      💰
                    </span>
                  )}

                  {/* Token Circular com Anel de PV */}
                  {!dimmed && token && (
                    <div
                      className={`relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 transition-transform ${
                        token.team === 'hero'
                          ? 'border-amber-300 bg-stone-900 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                          : token.team === 'ally'
                            ? 'border-emerald-400 bg-emerald-950'
                            : token.isBoss
                              ? 'border-rose-400 bg-rose-950 shadow-[0_0_12px_rgba(244,63,94,0.65)]'
                              : 'border-rose-500 bg-stone-900'
                      } ${lungeTokenId === token.id ? 'translate-x-3 -translate-y-1 scale-110' : ''} ${
                        token.prone ? 'rotate-12 opacity-80' : ''
                      }`}
                    >
                      {token.portraitId ? (
                        <HeroPortrait
                          portraitId={token.portraitId as PortraitId}
                          portraitUrl={token.portraitUrl}
                          name={token.name}
                          size={38}
                        />
                      ) : (
                        <span className="text-base">{ROLE_ICON[token.role]}</span>
                      )}
                      <span
                        className="absolute bottom-0 left-0 h-1 bg-emerald-400 transition-all"
                        style={{
                          width: `${Math.max(0, Math.round((token.hp / Math.max(1, token.maxHp)) * 100))}%`,
                          backgroundColor: token.team === 'enemy' ? '#f43f5e' : '#34d399',
                        }}
                      />
                    </div>
                  )}

                  {/* Coordenada discreta */}
                  <span className="pointer-events-none absolute top-0.5 left-0.5 text-[7px] text-white/30">
                    {tile.x + 1},{tile.y + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* [030] Setas tracejadas de intenção inimiga + Projéteis SVG */}
          <svg
            viewBox={`0 0 ${battle.width * 56} ${battle.height * 56}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {heroToken &&
              heroToken.hp > 0 &&
              battle.tokens
                .filter((t) => t.team === 'enemy' && t.hp > 0 && !t.moraleBroken)
                .map((en) => (
                  <line
                    key={`intent-${en.id}`}
                    x1={en.x * 56 + 27}
                    y1={en.y * 56 + 27}
                    x2={heroToken.x * 56 + 27}
                    y2={heroToken.y * 56 + 27}
                    stroke="rgba(244,63,94,0.38)"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                  />
                ))}
            {projectiles.map((p) => (
              <line
                key={p.id}
                x1={p.x1 * 56 + 27}
                y1={p.y1 * 56 + 27}
                x2={p.x2 * 56 + 27}
                y2={p.y2 * 56 + 27}
                stroke={p.color}
                strokeWidth="4"
                strokeLinecap="round"
              />
            ))}
          </svg>

          {/* Números Flutuantes */}
          {battle.floatingTexts.map((ft) => (
            <span
              key={ft.id}
              style={{
                left: `${ft.x * 56 + 12}px`,
                top: `${ft.y * 56 + 2}px`,
              }}
              className={`pointer-events-none absolute z-10 font-bold drop-shadow animate-hp-float ${
                ft.color === 'crit'
                  ? 'text-base text-amber-300'
                  : ft.color === 'heal'
                    ? 'text-xs text-emerald-300'
                    : ft.color === 'poison'
                      ? 'text-xs text-purple-300'
                      : ft.color === 'miss'
                        ? 'text-[10px] text-stone-300'
                        : 'text-sm text-rose-300'
              }`}
            >
              {ft.text}
            </span>
          ))}
        </div>
      </div>

      {/* Controles Táticos & Inspetor */}
      {!photoMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: 'attack' as const, label: '⚔ Atacar' },
              { id: 'aoe_fire' as const, label: '🔥 Bola de Fogo' },
              { id: 'aoe_bolt' as const, label: '⚡ Raio' },
              { id: 'push' as const, label: '💨 Empurrar' },
              { id: 'prone' as const, label: '⬇ Derrubar' },
            ].map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedAction(act.id)}
                className={`font-heading cursor-pointer rounded border px-2.5 py-1 text-[10px] font-bold uppercase ${
                  selectedAction === act.id
                    ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                    : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                }`}
              >
                {act.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                if (!heroToken) return;
                const tokens = battle.tokens.map((t) =>
                  t.id === 'hero' ? { ...t, moveLeft: t.moveLeft + 3 } : t,
                );
                onUpdateBattle({ ...battle, tokens }, `💨 ${heroToken.name} usou Disparada (+3 casas).`);
              }}
              className="font-heading cursor-pointer rounded border border-sky-500/50 bg-[var(--bg-inset)] px-2 py-1 text-[10px] text-sky-200"
            >
              Disparada
            </button>

            <button
              type="button"
              onClick={() => {
                if (!heroToken) return;
                const tokens = battle.tokens.map((t) =>
                  t.id === 'hero' ? { ...t, moveLeft: t.moveLeft + 2 } : t,
                );
                onUpdateBattle({ ...battle, tokens }, `👣 ${heroToken.name} usou Recuar/Desengajar com segurança (+2 casas).`);
              }}
              className="font-heading cursor-pointer rounded border border-emerald-500/50 bg-[var(--bg-inset)] px-2 py-1 text-[10px] text-emerald-200"
            >
              Recuar
            </button>

            <button
              type="button"
              disabled={!heroToken || heroToken.hasActed}
              onClick={() => {
                if (!heroToken) return;
                const tokens = battle.tokens.map((t) =>
                  t.id === 'hero' ? { ...t, overwatch: true, hasActed: true } : t,
                );
                onUpdateBattle({ ...battle, tokens }, `👁 ${heroToken.name} entrou em Vigília (Overwatch)!`);
              }}
              className="font-heading cursor-pointer rounded border border-amber-500/50 bg-[var(--bg-inset)] px-2 py-1 text-[10px] text-amber-200 disabled:opacity-40"
            >
              {heroToken?.overwatch ? '👁 Vigília Ativa' : '👁 Vigília'}
            </button>

            {!battle.reactionUsed && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!heroToken) return;
                    const tokens = battle.tokens.map((t) =>
                      t.id === 'hero' ? { ...t, tempHp: t.tempHp + 4 } : t,
                    );
                    onUpdateBattle(
                      { ...battle, tokens, reactionUsed: true },
                      `🛡 Reação: ${heroToken.name} usou Aparar (+4 PV Temporários / +3 CA)!`,
                    );
                  }}
                  className="font-heading cursor-pointer rounded border border-indigo-400/60 bg-indigo-950/40 px-2 py-1 text-[10px] text-indigo-200"
                >
                  🛡 Aparar (Reação)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!heroToken) return;
                    const tokens = battle.tokens.map((t) =>
                      t.id === 'hero' ? { ...t, tempHp: t.tempHp + 2, moveLeft: t.moveLeft + 1 } : t,
                    );
                    onUpdateBattle(
                      { ...battle, tokens, reactionUsed: true },
                      `💨 Reação: ${heroToken.name} usou Esquiva Ágil!`,
                    );
                  }}
                  className="font-heading cursor-pointer rounded border border-teal-400/60 bg-teal-950/40 px-2 py-1 text-[10px] text-teal-200"
                >
                  Esquiva
                </button>
              </>
            )}

            <select
              value={battle.stance}
              aria-label="Postura de combate"
              onChange={(e) =>
                onUpdateBattle({ ...battle, stance: e.target.value as CombatStance })
              }
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] text-[var(--text-ink)]"
            >
              {(Object.keys(STANCE_LABELS) as CombatStance[]).map((st) => (
                <option key={st} value={st}>
                  Postura: {STANCE_LABELS[st].label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleEndTurn}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
          >
            Encerrar Turno →
          </button>
        </div>
      )}

      {/* Inspetor de Oponente */}
      {!photoMode && inspectedToken && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs">
          <div>
            <strong className="font-heading text-[var(--border-brass-bright)]">
              {ROLE_ICON[inspectedToken.role]} {inspectedToken.name}
            </strong>{' '}
            <span className="text-[var(--text-sub)]">
              • PV {inspectedToken.hp}/{inspectedToken.maxHp} • CA {inspectedToken.ac} • Alcance{' '}
              {inspectedToken.attackRange}
            </span>
            <span className="block text-[10.5px] italic text-[var(--text-faint)]">
              Intenção: {inspectedToken.intent}
              {inspectedToken.weaknesses.length > 0
                ? ` • Fraqueza: ${inspectedToken.weaknesses.join(', ')}`
                : ''}
              {inspectedToken.resistances.length > 0
                ? ` • Resistência: ${inspectedToken.resistances.join(', ')}`
                : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setInspectedTokenId(null)}
            className="cursor-pointer text-xs text-[var(--text-faint)]"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

function manhattanCost(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}
