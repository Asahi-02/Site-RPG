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
        } else if (x === 5 && y === 0) terrain = 'water';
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
        if (x === 4 && (y === 2 || y === 5)) terrain = 'pillar';
        else if (x === 5 && y === 4) terrain = 'water';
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
    return { newTerrain: 'fire', bonusDamage: 6, label: '💥 COMBO: Óleo + Fogo! Explosão em chamas (+6)!' };
  }
  if (tile.terrain === 'water' && element === 'raio') {
    return { bonusDamage: 5, label: '⚡ COMBO: Água + Raio! Alvo eletrificado (+5)!' };
  }
  if (tile.terrain === 'poison_cloud' && element === 'fogo') {
    return { newTerrain: 'fire', bonusDamage: 7, label: '☠🔥 COMBO: Veneno + Fogo! Fumaça Tóxica Explosiva (+7)!' };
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

  const heroToken: TacticalToken = {
    id: 'hero',
    name: hero.name,
    team: 'hero',
    role: 'hero',
    x: 1,
    y: 4,
    hp: hero.hp,
    maxHp: hero.maxHp,
    tempHp: 0,
    ac,
    atkBonus: atkBonus + Math.max(0, statMod(hero.stats.FOR)),
    damageDice: weaponDamageDice,
    element: 'fisico',
    moveRange: 4,
    moveLeft: 4,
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
    name: biome === 'ship' ? 'Atirador Corsário' : biome === 'catacombs' ? 'Arqueiro Esqueleto' : 'Batedor Hostil',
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
    log = `⚠ **${enemy.name} entra na FASE 2** e marca uma área vermelha perigosa no tabuleiro!`;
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
      log: `😱 ${enemy.name} entrou em pânico e recuou da luta!`,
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
      log += `${log ? ' ' : ''}👁 Vigília disparou! ${heroTok.name} atingiu ${enemy.name} (-${owDmg} PV)!`;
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
          log: `${log} ☠ ${enemy.name} tombou!`,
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
    log += `${log ? ' ' : ''}♟ ${enemy.name} reposicionou-se na arena.`;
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
