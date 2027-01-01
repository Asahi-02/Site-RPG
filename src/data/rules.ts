import type {
  ConditionType,
  DieType,
  SkillName,
  StatKey,
  WeatherType,
  WorldTime,
} from '../types/rpg';

export const STAT_KEYS: StatKey[] = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];

export const STAT_INFO: Record<StatKey, { name: string; tooltip: string }> = {
  FOR: {
    name: 'Força',
    tooltip: 'Influencia ataques corpo a corpo, dano físico, Atletismo e feitos de bravura.',
  },
  DES: {
    name: 'Destreza',
    tooltip: 'Influencia CA (defesa), ataques à distância, Furtividade e reflexos ágeis.',
  },
  CON: {
    name: 'Constituição',
    tooltip: 'Influencia Pontos de Vida máximos, cura em Descanso Curto e resistência física.',
  },
  INT: {
    name: 'Inteligência',
    tooltip: 'Influencia Arcanismo, decifrar runas, investigação lógica e memória histórica.',
  },
  SAB: {
    name: 'Sabedoria',
    tooltip: 'Influencia Percepção de emboscadas, Sobrevivência e intuição sobre perigos.',
  },
  CAR: {
    name: 'Carisma',
    tooltip: 'Influencia Persuasão, negociação com mercadores, liderança e artes bárdicas.',
  },
};

export const SKILL_TO_STAT: Record<SkillName, StatKey> = {
  Acrobacia: 'DES',
  Arcanismo: 'INT',
  Atletismo: 'FOR',
  Atuação: 'CAR',
  Enganação: 'CAR',
  Furtividade: 'DES',
  História: 'INT',
  Intimidação: 'CAR',
  Intuição: 'SAB',
  Investigação: 'INT',
  'Lidar com Animais': 'SAB',
  Medicina: 'SAB',
  Natureza: 'INT',
  Percepção: 'SAB',
  Persuasão: 'CAR',
  Prestidigitação: 'DES',
  Religião: 'INT',
  Sobrevivência: 'SAB',
};

export const ALL_SKILLS: SkillName[] = [
  'Acrobacia',
  'Arcanismo',
  'Atletismo',
  'Atuação',
  'Enganação',
  'Furtividade',
  'História',
  'Intimidação',
  'Intuição',
  'Investigação',
  'Lidar com Animais',
  'Medicina',
  'Natureza',
  'Percepção',
  'Persuasão',
  'Prestidigitação',
  'Religião',
  'Sobrevivência',
];

export function getProficiencyBonus(level: number): number {
  if (level >= 9) return 4;
  if (level >= 5) return 3;
  return 2;
}

export function getNextLevelXp(level: number): number {
  return 100 * level + (level - 1) * 50;
}

export function inferSkillFromLabel(label: string): SkillName | null {
  const l = label.toLowerCase();
  if (/furtiv|esgueir|esconder|sil[eê]ncio/.test(l)) return 'Furtividade';
  if (/acrob|equil[ií]brio|cambalhota/.test(l)) return 'Acrobacia';
  if (/percep|emboscada|vigiar|observar|procurar|ouvir/.test(l)) return 'Percepção';
  if (/investig|pista|dedu[cç]|decifrar/.test(l)) return 'Investigação';
  if (/hist[oó]ri|lenda|linhagem/.test(l)) return 'História';
  if (/intui[cç]|blef|mentira/.test(l)) return 'Intuição';
  if (/intimid|amea[cç]/.test(l)) return 'Intimidação';
  if (/engan|disfar[cç]|mentir/.test(l)) return 'Enganação';
  if (/persuas|negoci|convenc|diplom|convers/.test(l)) return 'Persuasão';
  if (/atlet|escalar|empurr|saltar|for[cç]a|correr/.test(l)) return 'Atletismo';
  if (/arcan|runa|magi|feiti[cç]|grim[oó]rio|selo/.test(l)) return 'Arcanismo';
  if (/natureza|bot[aâ]nic|planta/.test(l)) return 'Natureza';
  if (/religi|altar|deus|prece/.test(l)) return 'Religião';
  if (/medicin|curativ|ferimento/.test(l)) return 'Medicina';
  if (/sobreviv|rastros|trilha|acamp|bosque|ca[cç]a/.test(l)) return 'Sobrevivência';
  return null;
}

export const CONDITION_META: Record<
  ConditionType,
  { label: string; icon: string; tone: string; description: string; dotDamage?: number }
> = {
  envenenado: {
    label: 'Envenenado',
    icon: 'V',
    tone: 'text-lime-300 border-lime-500/70 bg-lime-950/60',
    description: 'Desvantagem em testes e sofre 1 PV de dano por turno.',
    dotDamage: 1,
  },
  sangrando: {
    label: 'Sangrando',
    icon: 'S',
    tone: 'text-rose-300 border-rose-500/70 bg-rose-950/60',
    description: 'Ferimento aberto: sofre 1 PV de dano no início de cada turno.',
    dotDamage: 1,
  },
  abencoado: {
    label: 'Abençoado',
    icon: '✦',
    tone: 'text-amber-200 border-amber-400/80 bg-amber-950/60',
    description: '+1 na CA e +2 em testes de perícia e ataques.',
  },
  furtivo: {
    label: 'Furtivo',
    icon: '◐',
    tone: 'text-sky-200 border-sky-400/75 bg-sky-950/60',
    description: 'Oculto nas sombras: concede Vantagem no próximo teste ou ataque.',
  },
  atordoado: {
    label: 'Atordoado',
    icon: '!',
    tone: 'text-yellow-200 border-yellow-500/75 bg-yellow-950/60',
    description: 'Desorientado: recebe Desvantagem nas rolagens.',
  },
};

export const WORLD_TIME_ORDER: WorldTime[] = ['Amanhecer', 'Tarde', 'Crepúsculo', 'Noite'];

export function getWorldTimePhase(time: WorldTime): {
  phrase: string;
  isNight: boolean;
  isTwilight: boolean;
  blackMarketOpen: boolean;
} {
  if (time === 'Amanhecer') return { phrase: 'ao Amanhecer', isNight: false, isTwilight: false, blackMarketOpen: false };
  if (time === 'Tarde') return { phrase: 'pela Tarde', isNight: false, isTwilight: false, blackMarketOpen: false };
  if (time === 'Crepúsculo') return { phrase: 'ao Crepúsculo', isNight: false, isTwilight: true, blackMarketOpen: true };
  return { phrase: 'à Noite', isNight: true, isTwilight: false, blackMarketOpen: true };
}

export const WORLD_TIME_META: Record<WorldTime, { icon: string; gradient: string }> = {
  Amanhecer: {
    icon: 'Amanhecer',
    gradient: 'from-amber-900/35 via-[var(--bg-inset)] to-[var(--bg-scroll-card)]',
  },
  Tarde: {
    icon: 'Tarde',
    gradient: 'from-[var(--bg-inset)] to-[var(--bg-scroll-card)]',
  },
  Crepúsculo: {
    icon: 'Crepúsculo',
    gradient: 'from-orange-950/45 via-[var(--bg-inset)] to-[var(--bg-scroll-card)]',
  },
  Noite: {
    icon: 'Noite',
    gradient: 'from-indigo-950/55 via-[var(--bg-inset)] to-[var(--bg-scroll-card)]',
  },
};

export function advanceWorldTime(current: WorldTime, steps = 1): WorldTime {
  const idx = WORLD_TIME_ORDER.indexOf(current);
  const next = ((idx < 0 ? 1 : idx) + steps) % WORLD_TIME_ORDER.length;
  return WORLD_TIME_ORDER[next];
}

export const WEATHER_OPTIONS: WeatherType[] = ['Ensolarado', 'Nevoeiro', 'Tempestade', 'Neve'];

export const WEATHER_META: Record<
  WeatherType,
  { icon: string; label: string; ambientSuggestion: 'off' | 'forest' | 'rain' | 'tavern' | 'dungeon' }
> = {
  Ensolarado: { icon: 'Sol', label: 'Ensolarado', ambientSuggestion: 'forest' },
  Nevoeiro: { icon: 'Névoa', label: 'Nevoeiro', ambientSuggestion: 'dungeon' },
  Tempestade: { icon: 'Tempestade', label: 'Tempestade', ambientSuggestion: 'rain' },
  Neve: { icon: 'Neve', label: 'Neve', ambientSuggestion: 'forest' },
};

export function normalizeWeatherForTime(
  time: WorldTime,
  weather: WeatherType,
): { label: string; iconKey: 'sun' | 'moon' | 'fog' | 'storm' | 'snow' } {
  if (weather === 'Ensolarado') {
    if (time === 'Noite') return { label: 'Céu Estrelado', iconKey: 'moon' };
    if (time === 'Crepúsculo') return { label: 'Céu Limpo', iconKey: 'sun' };
    return { label: 'Ensolarado', iconKey: 'sun' };
  }
  if (weather === 'Nevoeiro') return { label: 'Nevoeiro', iconKey: 'fog' };
  if (weather === 'Tempestade') return { label: 'Tempestade', iconKey: 'storm' };
  return { label: 'Neve', iconKey: 'snow' };
}

export function getWeatherDisplayLabel(time: WorldTime, weather: WeatherType): string {
  return normalizeWeatherForTime(time, weather).label;
}

export function rollDie(dieType: DieType): number {
  const sides = Number(dieType.slice(1)) || 20;
  return Math.floor(Math.random() * sides) + 1;
}

export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;
export const POINT_BUY_BUDGET = 27;

const POINT_BUY_TABLE: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export function clampPointBuyScore(score: number): number {
  if (!Number.isFinite(score)) return POINT_BUY_MIN;
  return Math.max(POINT_BUY_MIN, Math.min(POINT_BUY_MAX, Math.round(score)));
}

export function pointBuyCost(score: number): number {
  const clamped = clampPointBuyScore(score);
  return POINT_BUY_TABLE[clamped] ?? 0;
}

export function pointBuyNextStepCost(score: number): number | null {
  const clamped = clampPointBuyScore(score);
  if (clamped >= POINT_BUY_MAX) return null;
  return pointBuyCost(clamped + 1) - pointBuyCost(clamped);
}

export function normalizePointBuyStats(stats: Record<StatKey, number>): Record<StatKey, number> {
  return {
    FOR: clampPointBuyScore(stats.FOR),
    DES: clampPointBuyScore(stats.DES),
    CON: clampPointBuyScore(stats.CON),
    INT: clampPointBuyScore(stats.INT),
    SAB: clampPointBuyScore(stats.SAB),
    CAR: clampPointBuyScore(stats.CAR),
  };
}

export function fitPointBuyStats(stats: Record<StatKey, number>): Record<StatKey, number> {
  const next = normalizePointBuyStats(stats);
  while (calculatePointBuySpent(next) > POINT_BUY_BUDGET) {
    let pick: StatKey | null = null;
    for (const k of STAT_KEYS) {
      if (next[k] > POINT_BUY_MIN) {
        if (pick === null || next[k] < next[pick]) {
          pick = k;
        }
      }
    }
    if (!pick) break;
    next[pick] -= 1;
  }
  return next;
}

export function resetPointBuyStats(): Record<StatKey, number> {
  return { FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8 };
}

export function calculatePointBuySpent(stats: Record<StatKey, number>): number {
  return STAT_KEYS.reduce((acc, k) => acc + pointBuyCost(stats[k]), 0);
}

export function calculatePointBuyRemaining(stats: Record<StatKey, number>): number {
  return Math.max(0, POINT_BUY_BUDGET - calculatePointBuySpent(stats));
}

export function canIncrementPointBuy(stats: Record<StatKey, number>, stat: StatKey): boolean {
  const cur = clampPointBuyScore(stats[stat]);
  const stepCost = pointBuyNextStepCost(cur);
  if (stepCost === null) return false;
  return calculatePointBuyRemaining(stats) >= stepCost;
}

export function roll4d6DropLowest(): number {
  const rolls = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 6) + 1).sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}
