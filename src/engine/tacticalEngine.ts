import type {
  ArenaBiome,
  Companion,
  DamageElement,
  EnemyRole,
  TacticalState,
  TacticalTile,
  TacticalToken,
  TerrainType,
} from '../types/expansion';
import type { Enemy, Hero } from '../types/rpg';
import { computeEquipmentTotals, statMod } from '../data/items';
import { rollDie } from '../data/rules';
import { computeWeaponAttackBonus } from './srd52/heroSelectors';
import { generateId } from '../utils/id';

export const GRID_W = 10;
export const GRID_H = 8;

export function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function chebyshev(ax: number, ay: number, bx: number, by: number): number {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

export function generateArenaTiles(biome: ArenaBiome): TacticalTile[][] {
  const tiles: TacticalTile[][] = [];
  for (let y = 0; y < GRID_H; y++) {
    const row: TacticalTile[] = [];
    for (let x = 0; x < GRID_W; x++) {
      let terrain: TerrainType = 'floor';
      let elevation = 0;
      let objectLabel: string | undefined;

      if (x === 0 && (y === 3 || y === 4)) {
        terrain = 'exit';
        objectLabel = 'Saída Tática';
      } else if (biome === 'road') {
        if ((x === 3 && y === 1) || (x === 6 && y === 6)) terrain = 'tree';
        else if (x === 4 && y === 4) {
          terrain = 'oil';
          objectLabel = 'Poça de Óleo';
        } else if (x === 7 && y === 2) {
          terrain = 'barrel';
          objectLabel = 'Barril Explosivo';
        } else if (x === 2 && y === 6) {
          terrain = 'high_ground';
          elevation = 1;
        } else if (x === 5 && (y === 0 || y === 7)) {
          // Calibrated to map-road.jpg bridge river crossing (zero water on dry grass/trees!)
          terrain = 'water';
          objectLabel = 'Rio da Ponte';
        } else if ((x === 4 || x === 5) && y >= 2 && y <= 5) {
          terrain = 'bridge';
          objectLabel = 'Ponte de Pedra';
        }
      } else if (biome === 'citadel') {
        if ((x === 3 && y === 2) || (x === 3 && y === 5) || (x === 6 && y === 2) || (x === 6 && y === 5)) {
          terrain = 'pillar';
        } else if (x === 5 && y === 3) {
          terrain = 'brazier';
          objectLabel = 'Braseiro Arcano';
        } else if (x === 8 && (y === 3 || y === 4)) {
          terrain = 'high_ground';
          elevation = 1;
        }
      } else if (biome === 'lava') {
        if ((x === 4 && y === 1) || (x === 5 && y === 6)) terrain = 'fire';
        else if (x === 6 && y === 3) {
          terrain = 'oil';
          objectLabel = 'Poça Inflamável';
        } else if (x === 3 && y === 4) terrain = 'pillar';
        else if (x === 7 && y === 5) {
          terrain = 'barrel';
          objectLabel = 'Barril de Pólvora';
        } else if (x === 2 && y === 1) {
          terrain = 'high_ground';
          elevation = 1;
        }
      } else if (biome === 'ship') {
        // Calibrated to map-ship.jpg dry wooden deck (zero water tile at dry plank 5,4!)
        if (x === 4 && (y === 2 || y === 5)) terrain = 'pillar';
        else if (x === 6 && y === 2) {
          terrain = 'barrel';
          objectLabel = 'Barril de Pólvora';
        } else if (x === 8 && y >= 2 && y <= 5) {
          terrain = 'high_ground';
          elevation = 1;
        }
      } else if (biome === 'catacombs') {
        if ((x === 3 && y === 2) || (x === 6 && y === 5)) terrain = 'pillar';
        else if (x === 5 && y === 4) terrain = 'spikes';
        else if (x === 4 && y === 3) {
          terrain = 'brazier';
          objectLabel = 'Braseiro Sagrado';
        }
      } else if (biome === 'tavern') {
        if ((x === 3 && y === 3) || (x === 6 && y === 4)) terrain = 'pillar';
        else if (x === 5 && y === 2) {
          terrain = 'oil';
          objectLabel = 'Bebida Derramada';
        } else if (x === 7 && y === 3) {
          terrain = 'brazier';
          objectLabel = 'Lareira';
        }
      }

      row.push({ x, y, terrain, elevation, revealed: true, objectLabel });
    }
    tiles.push(row);
  }
  return tiles;
}

export function isPassableTerrain(terrain: TerrainType): boolean {
  return terrain !== 'wall' && terrain !== 'pillar' && terrain !== 'tree' && terrain !== 'barrel';
}

export function providesCover(terrain: TerrainType): boolean {
  return terrain === 'pillar' || terrain === 'tree' || terrain === 'wall' || terrain === 'barrel';
}

export function getReachableCells(
  state: TacticalState,
  token: TacticalToken,
): Array<{ x: number; y: number; cost: number }> {
  const visited = new Map<string, number>();
  const queue: Array<{ x: number; y: number; cost: number }> = [
    { x: token.x, y: token.y, cost: 0 },
  ];
  visited.set(`${token.x},${token.y}`, 0);

  const occupied = new Set(
    state.tokens.filter((t) => t.hp > 0 && t.id !== token.id).map((t) => `${t.x},${t.y}`),
  );

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= state.width || ny < 0 || ny >= state.height) continue;
      const tile = state.tiles[ny][nx];
      if (!isPassableTerrain(tile.terrain)) continue;
      const key = `${nx},${ny}`;
      if (occupied.has(key)) continue;
      const stepCost = tile.terrain === 'water' || tile.terrain === 'oil' ? 2 : 1;
      const nextCost = cur.cost + stepCost;
      if (nextCost > token.moveLeft) continue;
      if (!visited.has(key) || visited.get(key)! > nextCost) {
        visited.set(key, nextCost);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  return Array.from(visited.entries())
    .filter(([k]) => k !== `${token.x},${token.y}`)
    .map(([k, cost]) => {
      const [x, y] = k.split(',').map(Number);
      return { x, y, cost };
    });
}

export function getAttackRangeCells(
  state: TacticalState,
  x: number,
  y: number,
  range: number,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let ty = 0; ty < state.height; ty++) {
    for (let tx = 0; tx < state.width; tx++) {
      if (tx === x && ty === y) continue;
      if (chebyshev(x, y, tx, ty) <= range) {
        out.push({ x: tx, y: ty });
      }
    }
  }
  return out;
}

export function getAoECells(
  state: TacticalState,
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
  shape: 'circle' | 'cone' | 'line' = 'circle',
  radius = 1,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (shape === 'circle') {
        if (chebyshev(targetX, targetY, x, y) <= radius) out.push({ x, y });
      } else if (shape === 'line') {
        const dx = Math.sign(targetX - originX);
        const dy = Math.sign(targetY - originY);
        const d = Math.max(Math.abs(x - originX), Math.abs(y - originY));
        if (d > 0 && d <= radius + 3 && x === originX + dx * d && y === originY + dy * d) {
          out.push({ x, y });
        }
      } else {
        if (chebyshev(originX, originY, x, y) <= radius + 1 && manhattan(targetX, targetY, x, y) <= radius + 1) {
          out.push({ x, y });
        }
      }
    }
  }
  return out;
}

export function computeCoverBonus(
  state: TacticalState,
  attacker: TacticalToken,
  defender: TacticalToken,
): 'none' | 'half' | 'full' {
  const steps = Math.max(Math.abs(defender.x - attacker.x), Math.abs(defender.y - attacker.y));
  if (steps <= 1) return 'none';
  let blocks = 0;
  for (let i = 1; i < steps; i++) {
    const lx = Math.round(attacker.x + ((defender.x - attacker.x) * i) / steps);
    const ly = Math.round(attacker.y + ((defender.y - attacker.y) * i) / steps);
    const tile = state.tiles[ly]?.[lx];
    if (tile && providesCover(tile.terrain)) blocks += 1;
  }
  if (blocks >= 2) return 'full';
  if (blocks === 1) return 'half';
  return 'none';
}

export function isFlanking(
  state: TacticalState,
  attacker: TacticalToken,
  defender: TacticalToken,
): boolean {
  if (chebyshev(attacker.x, attacker.y, defender.x, defender.y) > 1) return false;
  const oppX = defender.x + (defender.x - attacker.x);
  const oppY = defender.y + (defender.y - attacker.y);
  return state.tokens.some(
    (t) => t.hp > 0 && t.team === attacker.team && t.id !== attacker.id && t.x === oppX && t.y === oppY,
  );
}

export function checkElementalCombo(
  tile: TacticalTile,
  element: DamageElement,
): { newTerrain?: TerrainType; bonusDamage: number; label?: string } {
  if (tile.terrain === 'oil' && element === 'fogo') {
    return { newTerrain: 'fire', bonusDamage: 6, label: '[Combo] Óleo + Fogo! Explosão em chamas (+6)!' };
  }
  if (tile.terrain === 'water' && element === 'raio') {
    return { bonusDamage: 5, label: '[Combo] Água + Raio! Alvo eletrificado (+5)!' };
  }
  if (tile.terrain === 'poison_cloud' && element === 'fogo') {
    return { newTerrain: 'fire', bonusDamage: 7, label: '[Combo] Veneno + Fogo! Fumaça Tóxica Explosiva (+7)!' };
  }
  return { bonusDamage: 0 };
}

export function createTacticalBattle(
  hero: Hero,
  enemy: Enemy,
  biome: ArenaBiome,
  companions: Companion[] = [],
  darkDungeon = false,
): TacticalState {
  const tiles = generateArenaTiles(biome);
  const { ac, atkBonus, weaponDamageDice } = computeEquipmentTotals(hero);
  const isRangedHero = Boolean(hero.equipped.ranged && !hero.equipped.melee);
  const hasTorch =
    hero.equipped.offhand?.icon === 'torch' ||
    hero.backpack.some((b) => b.icon === 'torch');

  const isGoliath = /golias/i.test(hero.race || '') || hero.speciesKey === 'golias';
  const baseSpeedM = isGoliath ? 10.5 : 9;
  const exhPenaltyFt = (hero.exhaustion || 0) * 5;
  const heroMoveRange = Math.max(2, Math.floor((baseSpeedM / 1.5) - exhPenaltyFt / 5));

  const primaryWeapon = hero.equipped.melee || hero.equipped.ranged || hero.equipped.offhand || null;
  const weaponAtkInfo = computeWeaponAttackBonus(hero, primaryWeapon, isRangedHero);
  const heroToken: TacticalToken = {
    id: 'hero',
    name: hero.name,
    team: 'hero',
    role: 'hero',
    x: 1,
    y: 4,
    hp: hero.hp,
    maxHp: hero.maxHp,
    tempHp: hero.tempHp || 0,
    ac,
    atkBonus: Math.max(atkBonus, weaponAtkInfo.total),
    damageDice: weaponDamageDice,
    element: 'fisico',
    moveRange: heroMoveRange,
    moveLeft: heroMoveRange,
    attackRange: isRangedHero ? 5 : hero.equipped.ranged ? 4 : 1,
    hasActed: false,
    initiative: rollDie('d20') + statMod(hero.stats.DES),
    intent: 'Pronto para agir',
    resistances: [],
    weaknesses: [],
    prone: false,
    overwatch: false,
    moraleBroken: false,
    statuses: hero.conditions.map((c) => c.label),
    portraitId: hero.portraitId,
    portraitUrl: hero.portraitUrl,
  };

  const activeAllies = companions
    .filter((c) => c.recruited && !c.downed)
    .slice(0, 2)
    .map((c, idx): TacticalToken => ({
      id: c.id,
      name: c.name,
      team: 'ally',
      role: 'ally',
      x: 1,
      y: idx === 0 ? 2 : 6,
      hp: c.hp,
      maxHp: c.maxHp,
      tempHp: 0,
      ac: c.ac,
      atkBonus: c.atkBonus,
      damageDice: c.damageDice,
      element: 'fisico',
      moveRange: 4,
      moveLeft: 4,
      attackRange: c.role.toLowerCase().includes('batedor') ? 4 : 1,
      hasActed: false,
      initiative: rollDie('d20') + 2,
      intent: `Comportamento: ${c.behavior}`,
      resistances: [],
      weaknesses: [],
      prone: false,
      overwatch: false,
      moraleBroken: false,
      statuses: [],
      portraitId: c.portraitId,
    }));

  const isBoss = enemy.maxHp >= 24;
  const enemyTokens: TacticalToken[] = [
    {
      id: enemy.id,
      name: enemy.name,
      team: 'enemy',
      role: (isBoss ? 'boss' : 'brute') as EnemyRole,
      x: 8,
      y: 3,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      tempHp: 0,
      ac: enemy.ac,
      atkBonus: enemy.atkBonus,
      damageDice: enemy.damageDice,
      element: isBoss && biome === 'lava' ? 'fogo' : 'cortante',
      moveRange: 3,
      moveLeft: 3,
      attackRange: isBoss ? 2 : 1,
      hasActed: false,
      initiative: rollDie('d20') + 1,
      intent: enemy.intent,
      resistances: isBoss && biome === 'lava' ? ['fogo'] : [],
      weaknesses: isBoss && biome === 'lava' ? ['gelo'] : biome === 'catacombs' ? ['sagrado'] : [],
      prone: false,
      overwatch: false,
      moraleBroken: false,
      statuses: [],
      isBoss,
      bossPhase: isBoss ? 1 : undefined,
    },
  ];

  // Add a companion scout enemy for tactical variety
  enemyTokens.push({
    id: generateId(),
    name: biome === 'ship' ? 'Atirador Corsário' : biome === 'catacombs' ? 'Arqueiro Esqueleto' : 'Atirador Hostil',
    team: 'enemy',
    role: 'archer',
    x: 7,
    y: 6,
    hp: Math.max(7, Math.round(enemy.maxHp * 0.45)),
    maxHp: Math.max(7, Math.round(enemy.maxHp * 0.45)),
    tempHp: 0,
    ac: Math.max(10, enemy.ac - 1),
    atkBonus: Math.max(1, enemy.atkBonus - 1),
    damageDice: 'd6',
    element: 'perfurante',
    moveRange: 3,
    moveLeft: 3,
    attackRange: 5,
    hasActed: false,
    initiative: rollDie('d20') + 2,
    intent: 'Disparo à distância',
    resistances: [],
    weaknesses: ['fogo'],
    prone: false,
    overwatch: false,
    moraleBroken: false,
    statuses: [],
  });

  const tokens = [heroToken, ...activeAllies, ...enemyTokens];
  const turnOrder = [...tokens].sort((a, b) => b.initiative - a.initiative).map((t) => t.id);

  // Apply fog of war visibility in dark dungeons
  if (darkDungeon) {
    const vision = hasTorch ? 5 : 3;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        tiles[y][x].revealed = chebyshev(heroToken.x, heroToken.y, x, y) <= vision;
      }
    }
  }

  return {
    active: true,
    biome,
    width: GRID_W,
    height: GRID_H,
    tiles,
    tokens,
    turnOrder,
    activeTurnIdx: 0,
    round: 1,
    stance: 'balanced',
    reactionUsed: false,
    telegraphedZones: [],
    groundLoot: [],
    reinforcementTurns: isBoss ? 4 : undefined,
    floatingTexts: [],
    damageDealt: 0,
    damageMitigated: 0,
    enemiesDefeated: 0,
    darkDungeon,
    summary: null,
    actionAvailable: true,
    bonusActionAvailable: true,
    reactionAvailable: true,
    undoMoveSnapshot: null,
    combatLogEntries: [
      {
        id: generateId(),
        text: `Combate iniciado ${
          biome === 'ship'
            ? 'no Convés do Navio'
            : biome === 'road'
              ? 'na Estrada Real'
              : biome === 'citadel'
                ? 'na Cidadela de Pedra'
                : biome === 'lava'
                  ? 'na Caverna Vulcânica'
                  : biome === 'catacombs'
                    ? 'nas Catacumbas'
                    : 'na Taverna da Névoa Rubra'
        }!`,
        kind: 'system',
      },
    ],
    readyTrigger: null,
    weaponSet: hero.equipped.melee ? 'melee' : 'ranged',
    persistentSurfaces: [],
  };
}

export function revealAroundHero(state: TacticalState): TacticalTile[][] {
  if (!state.darkDungeon) return state.tiles;
  const hero = state.tokens.find((t) => t.id === 'hero');
  if (!hero) return state.tiles;
  return state.tiles.map((row) =>
    row.map((tile) =>
      chebyshev(hero.x, hero.y, tile.x, tile.y) <= 4 ? { ...tile, revealed: true } : tile,
    ),
  );
}

export function stepEnemyAI(
  state: TacticalState,
  enemyId: string,
): { state: TacticalState; log: string } {
  const enemyIdx = state.tokens.findIndex((t) => t.id === enemyId && t.hp > 0);
  if (enemyIdx < 0) return { state, log: '' };

  const enemy = { ...state.tokens[enemyIdx] };
  const target = state.tokens.find((t) => t.id === 'hero' && t.hp > 0) ||
    state.tokens.find((t) => t.team === 'ally' && t.hp > 0);
  if (!target) return { state, log: '' };

  const tokens = state.tokens.map((t) => ({ ...t }));
  const floatingTexts = [...state.floatingTexts];
  const telegraphedZones = [...state.telegraphedZones];
  let log = '';

  // Check boss phase 2 transition at 50% HP
  if (enemy.isBoss && enemy.bossPhase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.bossPhase = 2;
    enemy.atkBonus += 1;
    enemy.intent = 'Fúria Fase 2: Ataque em Área!';
    const zoneCells = getAoECells(state, enemy.x, enemy.y, target.x, target.y, 'circle', 1);
    telegraphedZones.push({
      id: generateId(),
      ownerId: enemy.id,
      name: 'Golpe Devastador Telegrafado',
      cells: zoneCells,
      element: enemy.element,
      damage: 8,
      turnsUntilImpact: 1,
    });
    log = `[Alerta] **${enemy.name} entra na FASE 2** e marca uma área vermelha perigosa no tabuleiro!`;
  }

  // [149] Enemy morale panic when non-boss is low HP and another ally enemy has fallen
  const fallenEnemyExists =
    state.enemiesDefeated > 0 || state.tokens.some((t) => t.team === 'enemy' && t.hp <= 0);
  if (!enemy.isBoss && enemy.hp <= enemy.maxHp * 0.3 && fallenEnemyExists) {
    enemy.moraleBroken = true;
    enemy.intent = 'Em Pânico — Recuando!';
    const reachablePanic = getReachableCells(state, enemy);
    if (reachablePanic.length > 0) {
      const farthest = reachablePanic.reduce((a, b) =>
        chebyshev(b.x, b.y, target.x, target.y) > chebyshev(a.x, a.y, target.x, target.y) ? b : a,
      );
      enemy.x = farthest.x;
      enemy.y = farthest.y;
    }
    tokens[enemyIdx] = { ...enemy, hasActed: true };
    return {
      state: {
        ...state,
        tokens,
        floatingTexts: [
          ...floatingTexts,
          { id: generateId(), x: enemy.x, y: enemy.y, text: 'Pânico!', color: 'info' as const, createdAt: Date.now() },
        ].slice(-8),
      },
      log: `[Pânico] ${enemy.name} entrou em pânico e recuou da luta!`,
    };
  }

  // Movement by role
  const dist = chebyshev(enemy.x, enemy.y, target.x, target.y);
  const reachable = getReachableCells(state, enemy);
  if (reachable.length > 0) {
    let best = reachable[0];
    if (enemy.role === 'archer' || enemy.role === 'caster') {
      // Keep distance ~3..5
      best = reachable.reduce((a, b) =>
        Math.abs(chebyshev(b.x, b.y, target.x, target.y) - 4) <
        Math.abs(chebyshev(a.x, a.y, target.x, target.y) - 4)
          ? b
          : a,
      );
    } else if (dist > enemy.attackRange) {
      best = reachable.reduce((a, b) =>
        chebyshev(b.x, b.y, target.x, target.y) < chebyshev(a.x, a.y, target.x, target.y) ? b : a,
      );
    } else {
      best = { x: enemy.x, y: enemy.y, cost: 0 };
    }
    enemy.x = best.x;
    enemy.y = best.y;
  }

  // [150] Hero Overwatch automatic reaction shot when enemy enters hero range
  const heroIdx = tokens.findIndex((t) => t.id === 'hero' && t.hp > 0);
  if (heroIdx >= 0 && tokens[heroIdx].overwatch) {
    const heroTok = tokens[heroIdx];
    if (chebyshev(heroTok.x, heroTok.y, enemy.x, enemy.y) <= Math.max(1, heroTok.attackRange)) {
      const owDmg = Math.max(2, rollDie('d6') + 2);
      enemy.hp = Math.max(0, enemy.hp - owDmg);
      tokens[heroIdx] = { ...heroTok, overwatch: false };
      floatingTexts.push({
        id: generateId(),
        x: enemy.x,
        y: enemy.y,
        text: `Vigília -${owDmg}`,
        color: 'crit',
        createdAt: Date.now(),
      });
      log += `${log ? ' ' : ''}[Vigília] Disparou! ${heroTok.name} atingiu ${enemy.name} (-${owDmg} PV)!`;
      if (enemy.hp <= 0) {
        tokens[enemyIdx] = { ...enemy, hasActed: true };
        return {
          state: {
            ...state,
            tokens,
            enemiesDefeated: state.enemiesDefeated + 1,
            damageDealt: state.damageDealt + owDmg,
            floatingTexts: floatingTexts.slice(-8),
          },
          log: `${log} ${enemy.name} tombou!`,
        };
      }
    }
  }

  // Attack if within range
  const newDist = chebyshev(enemy.x, enemy.y, target.x, target.y);
  if (newDist <= enemy.attackRange) {
    const roll = rollDie('d20');
    const cover = computeCoverBonus(state, enemy, target);
    const coverAc = cover === 'half' ? 2 : cover === 'full' ? 5 : 0;
    const targetAc = target.ac + coverAc;
    const hit = roll === 20 || (roll !== 1 && roll + enemy.atkBonus >= targetAc);

    const tIdx = tokens.findIndex((t) => t.id === target.id);
    if (hit && tIdx >= 0) {
      let dmg = Math.max(1, rollDie(enemy.damageDice) + (roll === 20 ? 3 : 0));
      if (tokens[tIdx].tempHp > 0) {
        const absorbed = Math.min(tokens[tIdx].tempHp, dmg);
        tokens[tIdx].tempHp -= absorbed;
        dmg -= absorbed;
      }
      tokens[tIdx].hp = Math.max(0, tokens[tIdx].hp - dmg);
      floatingTexts.push({
        id: generateId(),
        x: tokens[tIdx].x,
        y: tokens[tIdx].y,
        text: roll === 20 ? `CRIT -${dmg}!` : `-${dmg}`,
        color: roll === 20 ? 'crit' : 'damage',
        createdAt: Date.now(),
      });
      log += `${log ? ' ' : ''}⚔ ${enemy.name} acertou ${tokens[tIdx].name} (-${dmg} PV).`;
    } else {
      floatingTexts.push({
        id: generateId(),
        x: target.x,
        y: target.y,
        text: 'Esquiva!',
        color: 'miss',
        createdAt: Date.now(),
      });
      log += `${log ? ' ' : ''}🛡 ${enemy.name} errou o ataque contra ${target.name}.`;
    }
  } else {
    log += `${log ? ' ' : ''}${enemy.name} reposicionou-se na arena.`;
  }

  tokens[enemyIdx] = { ...enemy, hasActed: true };

  return {
    state: {
      ...state,
      tokens,
      telegraphedZones,
      floatingTexts: floatingTexts.slice(-8),
    },
    log,
  };
}

// =========================================================================
// PHASE 3 & 5 TACTICAL ALGORITHMS (A*, LoS, Cone, AoO, Combat Preview, Saves)
// =========================================================================

export function hasLineOfSight(
  state: TacticalState,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): boolean {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  for (let i = 1; i < steps; i++) {
    const lx = Math.round(ax + ((bx - ax) * i) / steps);
    const ly = Math.round(ay + ((by - ay) * i) / steps);
    const tile = state.tiles[ly]?.[lx];
    if (tile && (tile.terrain === 'wall' || tile.terrain === 'pillar')) {
      return false;
    }
  }
  return true;
}

export function findShortestPath(
  state: TacticalState,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  maxCost = 6,
): { path: Array<{ x: number; y: number }>; cost: number } | null {
  const key = (x: number, y: number) => `${x},${y}`;
  const occupied = new Set(
    state.tokens
      .filter((t) => t.hp > 0 && !(t.x === startX && t.y === startY))
      .map((t) => key(t.x, t.y)),
  );
  if (occupied.has(key(goalX, goalY))) return null;

  const open: Array<{ x: number; y: number; g: number; f: number; path: Array<{ x: number; y: number }> }> = [
    { x: startX, y: startY, g: 0, f: manhattan(startX, startY, goalX, goalY), path: [{ x: startX, y: startY }] },
  ];
  const bestG = new Map<string, number>([[key(startX, startY), 0]]);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    if (cur.x === goalX && cur.y === goalY) {
      return { path: cur.path, cost: cur.g };
    }
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= state.width || ny < 0 || ny >= state.height) continue;
      const tile = state.tiles[ny][nx];
      if (!isPassableTerrain(tile.terrain)) continue;
      const nk = key(nx, ny);
      if (occupied.has(nk)) continue;
      const stepCost = tile.terrain === 'water' || tile.terrain === 'oil' ? 2 : 1;
      const ng = cur.g + stepCost;
      if (ng > maxCost) continue;
      if (bestG.has(nk) && bestG.get(nk)! <= ng) continue;
      bestG.set(nk, ng);
      open.push({
        x: nx,
        y: ny,
        g: ng,
        f: ng + manhattan(nx, ny, goalX, goalY),
        path: [...cur.path, { x: nx, y: ny }],
      });
    }
  }
  return null;
}

export function wouldProvokeAoO(
  state: TacticalState,
  mover: TacticalToken,
  path: Array<{ x: number; y: number }>,
): boolean {
  if (path.length < 2) return false;
  const enemies = state.tokens.filter((t) => t.team !== mover.team && t.hp > 0);
  for (let i = 0; i < path.length - 1; i++) {
    const cur = path[i];
    const next = path[i + 1];
    for (const en of enemies) {
      if (chebyshev(cur.x, cur.y, en.x, en.y) <= 1 && chebyshev(next.x, next.y, en.x, en.y) > 1) {
        return true;
      }
    }
  }
  return false;
}

export function getDirectionalConeCells(
  state: TacticalState,
  ox: number,
  oy: number,
  tx: number,
  ty: number,
  length = 4,
): Array<{ x: number; y: number }> {
  const vx = tx - ox;
  const vy = ty - oy;
  const baseAngle = Math.atan2(vy === 0 && vx === 0 ? 0 : vy, vx === 0 && vy === 0 ? 1 : vx);
  const out: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (x === ox && y === oy) continue;
      const dist = Math.hypot(x - ox, y - oy);
      if (dist > length + 0.35) continue;
      const ang = Math.atan2(y - oy, x - ox);
      let diff = Math.abs(ang - baseAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff <= Math.PI / 5.2) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

export function getDirectionalLineCells(
  state: TacticalState,
  ox: number,
  oy: number,
  tx: number,
  ty: number,
  length = 5,
): Array<{ x: number; y: number }> {
  const dx = tx - ox;
  const dy = ty - oy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const seen = new Set<string>();
  const out: Array<{ x: number; y: number }> = [];
  for (let s = 1; s <= length; s++) {
    const cx = Math.round(ox + ux * s);
    const cy = Math.round(oy + uy * s);
    if (cx < 0 || cx >= state.width || cy < 0 || cy >= state.height) break;
    const k = `${cx},${cy}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ x: cx, y: cy });
    }
  }
  return out;
}

export interface CombatPreview {
  hitChancePct: number;
  minDmg: number;
  maxDmg: number;
  modifiers: string[];
  isLethal: boolean;
  hasLoS: boolean;
  resistanceLabel?: 'VULNERÁVEL!' | 'RESISTENTE';
  saveLabel?: string;
}

export function computeCombatPreview(
  state: TacticalState,
  attacker: TacticalToken,
  target: TacticalToken,
  opts: {
    baseDiceMax: number;
    flatBonus: number;
    element: DamageElement;
    isSaveSpell?: boolean;
    saveStat?: 'DES' | 'CON' | 'SAB';
    saveDc?: number;
  },
): CombatPreview {
  const hasLoS = hasLineOfSight(state, attacker.x, attacker.y, target.x, target.y);
  const cover = computeCoverBonus(state, attacker, target);
  const coverAc = cover === 'half' ? 2 : cover === 'full' ? 5 : 0;
  const flank = isFlanking(state, attacker, target);
  const highGround = state.tiles[attacker.y][attacker.x].elevation > state.tiles[target.y][target.x].elevation;
  const modifiers: string[] = [];
  if (flank) modifiers.push('Flanqueio +2');
  if (highGround) modifiers.push('Terreno Elevado +2');
  if (cover === 'half') modifiers.push('Cobertura Alvo +2 CA');
  if (cover === 'full') modifiers.push('Cobertura Total +5 CA');
  if (target.prone) modifiers.push('Alvo Caído (Vantagem)');
  if (!hasLoS) modifiers.push('Sem Linha de Visão');

  const stanceAtk = state.stance === 'offensive' ? 2 : state.stance === 'defensive' ? -2 : 0;
  const totalAtk = attacker.atkBonus + stanceAtk + (flank ? 2 : 0) + (highGround ? 2 : 0);
  const targetAc = target.ac + coverAc;
  const needed = targetAc - totalAtk;
  let prob = Math.max(0.05, Math.min(0.95, (21 - needed) / 20));
  if (target.prone && !opts.isSaveSpell) prob = 1 - (1 - prob) * (1 - prob);
  if (opts.isSaveSpell) prob = Math.max(0.5, Math.min(0.9, ((opts.saveDc || 13) - 9) / 14 + 0.35));

  let mult = 1;
  let resistanceLabel: CombatPreview['resistanceLabel'];
  if (target.weaknesses.includes(opts.element)) {
    mult = 1.5;
    resistanceLabel = 'VULNERÁVEL!';
  } else if (target.resistances.includes(opts.element)) {
    mult = 0.5;
    resistanceLabel = 'RESISTENTE';
  }

  const minDmg = Math.max(1, Math.floor((1 + opts.flatBonus) * mult));
  const maxDmg = Math.max(minDmg, Math.round((opts.baseDiceMax + opts.flatBonus) * mult));
  const avgDmg = (minDmg + maxDmg) / 2;

  return {
    hitChancePct: hasLoS ? Math.round(prob * 100) : 0,
    minDmg,
    maxDmg,
    modifiers,
    isLethal: avgDmg >= target.hp,
    hasLoS,
    resistanceLabel,
    saveLabel: opts.isSaveSpell ? `Salvaguarda ${opts.saveStat || 'DES'} CD ${opts.saveDc || 13}` : undefined,
  };
}

export function resolveAoESaveDamage(
  rawDamage: number,
  saveDc: number,
  targetSaveBonus = 1,
): { damage: number; saved: boolean; roll: number } {
  const roll = rollDie('d20');
  const saved = roll + targetSaveBonus >= saveDc;
  return {
    damage: saved ? Math.max(1, Math.floor(rawDamage / 2)) : rawDamage,
    saved,
    roll,
  };
}

/**
 * DIEGO-06: Normaliza batalha restaurada após F5 garantindo limites válidos e zero textos flutuantes presos.
 */
export function normalizeRehydratedBattle(battle: TacticalState): TacticalState {
  const maxX = Math.max(0, battle.width - 1);
  const maxY = Math.max(0, battle.height - 1);
  const tokens = battle.tokens.map((t) => ({
    ...t,
    x: Math.max(0, Math.min(maxX, t.x)),
    y: Math.max(0, Math.min(maxY, t.y)),
    hp: Math.max(0, Math.min(t.maxHp, t.hp)),
  }));
  const activeTurnIdx =
    battle.turnOrder.length > 0
      ? Math.max(0, Math.min(battle.turnOrder.length - 1, battle.activeTurnIdx))
      : 0;
  return {
    ...battle,
    tokens,
    activeTurnIdx,
    floatingTexts: [],
    introShown: true,
  };
}
