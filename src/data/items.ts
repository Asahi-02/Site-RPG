import type {
  Currency,
  DieType,
  Hero,
  InventoryItem,
  ItemCategory,
  ItemIconKey,
  ItemRarity,
  SlotKey,
} from '../types/rpg';
import { generateId } from '../utils/id';

export const MAX_BAG_SLOTS = 12;

export interface SlotDef {
  label: string;
  shortLabel: string;
  ghostIcon: ItemIconKey;
  tone: 'armor' | 'weapon' | 'relic';
}

export const SLOT_DEFS: Record<SlotKey, SlotDef> = {
  head: { label: 'Cabeça / Elmo', shortLabel: 'Cabeça', ghostIcon: 'hood', tone: 'armor' },
  armor: { label: 'Armadura / Torso', shortLabel: 'Armadura', ghostIcon: 'armor', tone: 'armor' },
  melee: { label: 'Arma Principal / Mão', shortLabel: 'Arma', ghostIcon: 'melee', tone: 'weapon' },
  ranged: { label: 'Arco / Alcance', shortLabel: 'Arco', ghostIcon: 'ranged', tone: 'weapon' },
  offhand: {
    label: 'Adaga / Secundária',
    shortLabel: 'Secundária',
    ghostIcon: 'dagger',
    tone: 'weapon',
  },
  hands: {
    label: 'Mãos / Braçadeiras',
    shortLabel: 'Mãos',
    ghostIcon: 'hands',
    tone: 'armor',
  },
  boots: { label: 'Pés / Botas', shortLabel: 'Botas', ghostIcon: 'boots', tone: 'armor' },
  relic: { label: 'Relíquia / Anel', shortLabel: 'Relíquia', ghostIcon: 'relic', tone: 'relic' },
};

export const SLOT_ORDER: SlotKey[] = [
  'head',
  'armor',
  'melee',
  'ranged',
  'offhand',
  'hands',
  'boots',
  'relic',
];

export const RARITY_META: Record<
  ItemRarity,
  { label: string; border: string; badgeBg: string; badgeText: string; valueMult: number }
> = {
  comum: {
    label: 'Comum',
    border: 'border-[var(--border-brass)]',
    badgeBg: 'bg-stone-700/80',
    badgeText: 'text-stone-200',
    valueMult: 1,
  },
  incomum: {
    label: 'Incomum',
    border: 'border-emerald-500/80',
    badgeBg: 'bg-emerald-900/85',
    badgeText: 'text-emerald-200',
    valueMult: 1.8,
  },
  raro: {
    label: 'Raro',
    border: 'border-[#d9ac4e]/90 shadow-[0_0_8px_rgba(217,172,78,0.22)]',
    badgeBg: 'bg-[#3b2912]/90',
    badgeText: 'text-[#f2d084]',
    valueMult: 3.2,
  },
  epico: {
    label: 'Épico',
    border: 'border-purple-400/90',
    badgeBg: 'bg-purple-900/85',
    badgeText: 'text-purple-200',
    valueMult: 5.5,
  },
  lendario: {
    label: 'Lendário',
    border: 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35)]',
    badgeBg: 'bg-amber-900/90',
    badgeText: 'text-amber-200',
    valueMult: 9,
  },
};

export interface CatalogItemDef {
  name: string;
  category: Exclude<ItemCategory, 'all'>;
  rarity: ItemRarity;
  value: number;
  quantity?: number;
  desc?: string;
}

export const BASIC_ARMORY_CATALOG: CatalogItemDef[] = [
  { name: 'Capuz de Couro Simples', category: 'armor', rarity: 'comum', value: 8 },
  { name: 'Elmo de Ferro Simples', category: 'armor', rarity: 'comum', value: 18 },
  { name: 'Elmo da Guarda Real', category: 'armor', rarity: 'incomum', value: 45 },
  { name: 'Roupa de Couro Simples', category: 'armor', rarity: 'comum', value: 15 },
  { name: 'Cota de Malha Simples', category: 'armor', rarity: 'comum', value: 40 },
  { name: 'Armadura de Placas Antiga', category: 'armor', rarity: 'raro', value: 120 },
  { name: 'Espada Simples', category: 'weapon', rarity: 'comum', value: 16 },
  { name: 'Espada Longa de Prata', category: 'weapon', rarity: 'raro', value: 95 },
  { name: 'Martelo de Guerra', category: 'weapon', rarity: 'incomum', value: 42 },
  { name: 'Machado de Batalha', category: 'weapon', rarity: 'incomum', value: 38 },
  { name: 'Arco Simples', category: 'weapon', rarity: 'comum', value: 18 },
  { name: 'Arco Longo Élfico', category: 'weapon', rarity: 'raro', value: 110 },
  { name: 'Adaga Simples', category: 'weapon', rarity: 'comum', value: 8 },
  { name: 'Adaga Sombria', category: 'weapon', rarity: 'incomum', value: 34 },
  { name: 'Escudo de Madeira Simples', category: 'armor', rarity: 'comum', value: 12 },
  { name: 'Escudo do Leão', category: 'armor', rarity: 'incomum', value: 36 },
  { name: 'Braçadeiras de Couro Simples', category: 'armor', rarity: 'comum', value: 10 },
  { name: 'Botas de Couro Simples', category: 'armor', rarity: 'comum', value: 10 },
  { name: 'Botas Élficas Leves', category: 'armor', rarity: 'raro', value: 78 },
  { name: 'Anel de Bronze Simples', category: 'relic', rarity: 'comum', value: 14 },
  { name: 'Amuleto Solar', category: 'relic', rarity: 'raro', value: 90 },
  { name: 'Poção de Cura Simples', category: 'potion', rarity: 'comum', value: 15, quantity: 1 },
  {
    name: 'Elixir Maior de Vitalidade',
    category: 'potion',
    rarity: 'incomum',
    value: 35,
    quantity: 1,
    desc: 'Restaura +10 PV quando consumido.',
  },
  {
    name: 'Flechas de Caça',
    category: 'weapon',
    rarity: 'comum',
    value: 6,
    quantity: 10,
    desc: 'Aljava de flechas balanceadas para arco.',
  },
  {
    name: 'Pedra de Amolar',
    category: 'relic',
    rarity: 'comum',
    value: 12,
    quantity: 1,
    desc: 'Afia uma arma ou reforça armadura (+1 bônus temporário).',
  },
  {
    name: 'Tocha Simples',
    category: 'relic',
    rarity: 'comum',
    value: 3,
    quantity: 1,
  },
];

export const MERCHANT_STOCK: CatalogItemDef[] = [
  { name: 'Poção de Cura Simples', category: 'potion', rarity: 'comum', value: 15, quantity: 1 },
  {
    name: 'Elixir Maior de Vitalidade',
    category: 'potion',
    rarity: 'incomum',
    value: 35,
    quantity: 1,
  },
  { name: 'Flechas de Caça', category: 'weapon', rarity: 'comum', value: 8, quantity: 20 },
  { name: 'Pedra de Amolar', category: 'relic', rarity: 'comum', value: 12, quantity: 1 },
  { name: 'Espada Longa de Prata', category: 'weapon', rarity: 'raro', value: 95 },
  { name: 'Arco Longo Élfico', category: 'weapon', rarity: 'raro', value: 110 },
  { name: 'Machado de Batalha', category: 'weapon', rarity: 'incomum', value: 38 },
  { name: 'Cota de Malha Reforçada', category: 'armor', rarity: 'incomum', value: 58 },
  { name: 'Armadura de Placas Antiga', category: 'armor', rarity: 'raro', value: 120 },
  { name: 'Escudo do Leão', category: 'armor', rarity: 'incomum', value: 36 },
  { name: 'Botas Élficas Leves', category: 'armor', rarity: 'raro', value: 78 },
  { name: 'Amuleto Solar', category: 'relic', rarity: 'raro', value: 90 },
  { name: 'Anel do Guardião', category: 'relic', rarity: 'epico', value: 165 },
  { name: 'Lâmina Rúnica de Valedor', category: 'weapon', rarity: 'lendario', value: 260 },
];

export function statMod(score = 10): number {
  return Math.floor((score - 10) / 2);
}

export function fmtMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function detectRarityFromName(name: string): ItemRarity {
  const n = name.toLowerCase();
  if (/lend[aá]ri|valedor|ignis|solar|rei sem coroa|estelar|divin/.test(n)) return 'lendario';
  if (/guardi[aã]o|arcano|sombri[ao].*mestre|obsidiana|drag[aã]o|[eé]pic/.test(n)) return 'epico';
  if (/[eé]lfic|r[uú]nic|prata|placas|real|maior|sagrado|amuleto solar/.test(n)) return 'raro';
  if (/refor[cç]ad|ferrada|guerra|batalha|le[aã]o|mestre|fino|ca[cç]a/.test(n)) return 'incomum';
  return 'comum';
}

export function detectWeaponDamageDice(name: string): DieType {
  const n = name.toLowerCase();
  if (/espada longa|r[uú]nic|montante|lend[aá]ri/.test(n)) return 'd12';
  if (/martelo|machado|alabarda|ma[cç]a de guerra/.test(n)) return 'd10';
  if (/espada|sabre|lan[cç]a|cajado|l[aâ]mina|ma[cç]a|ala[uú]de/.test(n)) return 'd8';
  if (/arco|besta|funda/.test(n)) return 'd6';
  if (/adaga|punhal/.test(n)) return 'd4';
  return 'd6';
}

export function isItemStackable(name: string): boolean {
  const n = name.toLowerCase();
  return /po[cç][aã]o|elixir|frasco|erva|b[aá]lsamo|vinho|flecha|virote|pedra de amolar|tocha/.test(
    n,
  );
}

export function getItemProfile(rawName: string): Omit<InventoryItem, 'id'> {
  const name = String(rawName || '').trim() || 'Item Desconhecido';
  const n = name.toLowerCase();
  const rarity = detectRarityFromName(name);
  const rarityMult = RARITY_META[rarity].valueMult;

  if (/flecha|virote|muni[cç][aã]o/.test(n)) {
    return {
      name,
      slot: null,
      icon: 'arrows',
      bonusText: 'Munição',
      ac: 0,
      atk: 0,
      consumable: false,
      stackable: true,
      quantity: 10,
      rarity,
      desc: 'Munição empilhável para arcos e bestas.',
      value: 6,
    };
  }

  if (/pedra de amolar|reparo/.test(n)) {
    return {
      name,
      slot: null,
      icon: 'whetstone',
      bonusText: '+1 Afiação',
      ac: 0,
      atk: 0,
      consumable: true,
      stackable: true,
      quantity: 1,
      rarity,
      desc: 'Use para afiar uma arma (+1 ATQ) ou reforçar armadura (+1 CA) por 5 turnos.',
      value: 12,
    };
  }

  if (/po[cç][aã]o|elixir|frasco|erva|b[aá]lsamo|vinho/.test(n)) {
    const isGreater = /maior|suprem|grand|real/.test(n);
    const heal = isGreater ? 10 : 6;
    return {
      name,
      slot: null,
      icon: 'potion',
      bonusText: `+${heal} PV`,
      ac: 0,
      atk: 0,
      consumable: true,
      stackable: true,
      quantity: 1,
      rarity: isGreater ? 'incomum' : rarity,
      healAmount: heal,
      desc: `Item consumível que restaura +${heal} PV de vitalidade.`,
      value: isGreater ? 35 : 15,
    };
  }

  if (/ala[uú]de|flauta|harpa|instrumento/.test(n)) {
    return {
      name,
      slot: 'offhand',
      icon: 'instrument',
      bonusText: 'ATQ +1',
      ac: 0,
      atk: 1,
      consumable: false,
      quantity: 1,
      rarity,
      damageDice: 'd6',
      durability: 100,
      maxDurability: 100,
      desc: 'Instrumento bárdico que canaliza magia inspiradora.',
      value: Math.round(18 * rarityMult),
    };
  }

  if (/arco|besta|funda/.test(n)) {
    const atk =
      rarity === 'lendario'
        ? 4
        : rarity === 'epico'
          ? 3
          : /longo|ca[cç]a|r[uú]nic|[eé]lfico/.test(n)
            ? 2
            : 1;
    return {
      name,
      slot: 'ranged',
      icon: 'ranged',
      bonusText: `ATQ +${atk}`,
      ac: 0,
      atk,
      consumable: false,
      quantity: 1,
      rarity,
      damageDice: detectWeaponDamageDice(name),
      durability: 100,
      maxDurability: 100,
      desc: 'Arma de combate à distância para o espaço de Arco.',
      value: Math.round(20 * rarityMult),
    };
  }

  if (/adaga|punhal|escudo|broquel|tocha|aljava|grim[oó]rio/.test(n)) {
    const isShield = /escudo|broquel/.test(n);
    const isTorch = /tocha/.test(n);
    const isBook = /grim[oó]rio/.test(n);
    const ac = isShield ? (rarity === 'incomum' ? 2 : rarity === 'raro' ? 3 : 1) : 0;
    const atk = isShield ? 0 : isTorch || isBook ? 0 : rarity === 'incomum' ? 2 : 1;
    return {
      name,
      slot: isTorch ? null : 'offhand',
      icon: isShield ? 'shield' : isTorch ? 'torch' : isBook ? 'scroll' : 'dagger',
      bonusText: isShield ? `CA +${ac}` : isTorch ? 'Luz' : isBook ? 'Sabedoria' : `ATQ +${atk}`,
      ac,
      atk,
      consumable: false,
      stackable: isTorch,
      quantity: 1,
      rarity,
      damageDice: isShield || isTorch || isBook ? undefined : 'd4',
      durability: isTorch ? undefined : 100,
      maxDurability: isTorch ? undefined : 100,
      desc: isShield
        ? 'Proteção equipada na mão secundária.'
        : isTorch
          ? 'Ilumina masmorras escuras e afasta feras.'
          : isBook
            ? 'Tomo de estudos arcanos e rituais antigos.'
            : 'Arma leve ou utilitário da mão secundária.',
      value: Math.round((isTorch ? 3 : 14) * rarityMult),
    };
  }

  if (/espada|sabre|martelo|machado|lan[cç]a|cajado|ma[cç]a|l[aâ]mina/.test(n)) {
    const isAxe = /machado/.test(n);
    const isHammer = /martelo|ma[cç]a/.test(n);
    const atk =
      rarity === 'lendario'
        ? 4
        : rarity === 'epico'
          ? 3
          : /longa|guerra|r[uú]nic|prata|batalha/.test(n)
            ? 2
            : 1;
    return {
      name,
      slot: 'melee',
      icon: isAxe ? 'axe' : isHammer ? 'hammer' : 'melee',
      bonusText: `ATQ +${atk}`,
      ac: 0,
      atk,
      consumable: false,
      quantity: 1,
      rarity,
      damageDice: detectWeaponDamageDice(name),
      durability: 100,
      maxDurability: 100,
      desc: 'Arma principal equipada no espaço de Espada.',
      value: Math.round(22 * rarityMult),
    };
  }

  if (/bota|greva|sapato|sand[aá]lia/.test(n)) {
    const ac = rarity === 'raro' || rarity === 'epico' || rarity === 'lendario' ? 2 : rarity === 'incomum' ? 1 : 0;
    return {
      name,
      slot: 'boots',
      icon: 'boots',
      bonusText: ac > 0 ? `CA +${ac}` : 'Mobilidade',
      ac,
      atk: 0,
      consumable: false,
      quantity: 1,
      rarity,
      durability: 100,
      maxDurability: 100,
      desc: 'Calçado de marcha para o espaço de Botas (itens comuns não empilham CA no D&D 5.5e).',
      value: Math.round(12 * rarityMult),
    };
  }

  if (/elmo|capuz|capacete|coroa|tiara|chap[eé]u/.test(n)) {
    const isHood = /capuz|chap[eé]u/.test(n);
    const ac = isHood && rarity === 'comum' ? 0 : rarity === 'incomum' || rarity === 'raro' ? 2 : 1;
    return {
      name,
      slot: 'head',
      icon: isHood ? 'hood' : 'head',
      bonusText: ac > 0 ? `CA +${ac}` : 'Vestimenta',
      ac,
      atk: 0,
      consumable: false,
      quantity: 1,
      rarity,
      durability: 100,
      maxDurability: 100,
      desc: 'Proteção equipada no espaço de Cabeça / Elmo.',
      value: Math.round(14 * rarityMult),
    };
  }

  if (
    /armadura|roupa de couro|gib[aã]o|cota|manto|t[uú]nica|peitoral|coura[cç]a|couro/.test(n) &&
    !/bota|capuz|luva|bra[cç]adeira|manopla/.test(n)
  ) {
    const isCloth = /manto|t[uú]nica/.test(n) && rarity === 'comum';
    const ac = isCloth
      ? 0
      : rarity === 'lendario'
        ? 5
        : /placas/.test(n)
          ? 4
          : /malha|a[cç]o|refor[cç]ad/.test(n)
            ? 3
            : 2;
    return {
      name,
      slot: 'armor',
      icon: 'armor',
      bonusText: ac > 0 ? `CA +${ac}` : 'Traje Arcano',
      ac,
      atk: 0,
      consumable: false,
      quantity: 1,
      rarity,
      durability: 100,
      maxDurability: 100,
      desc: isCloth
        ? 'Veste leve sem armadura (CA base = 10 + DES no D&D 5.5e).'
        : 'Vestimenta protetora equipada no espaço de Armadura.',
      value: Math.round(24 * rarityMult),
    };
  }

  if (/luva|manopla|bra[cç]adeira/.test(n)) {
    const ac = rarity === 'comum' ? 0 : 1;
    return {
      name,
      slot: 'hands',
      icon: 'hands',
      bonusText: ac > 0 ? `CA +${ac}` : 'Aderência',
      ac,
      atk: 0,
      consumable: false,
      quantity: 1,
      rarity,
      durability: 100,
      maxDurability: 100,
      desc: 'Proteção para punhos e mãos de aventureiro (itens comuns não empilham CA no D&D 5.5e).',
      value: Math.round(12 * rarityMult),
    };
  }

  if (
    /anel|amuleto|medalh[aã]o|colar|talism[aã]|selo|c[aá]lice|chave|b[uú]ssola|rel[ií]quia|escama|s[ií]mbolo/.test(
      n,
    )
  ) {
    const isRing = /anel/.test(n);
    const ac = rarity === 'epico' || rarity === 'lendario' ? 2 : rarity === 'comum' ? 0 : 1;
    return {
      name,
      slot: 'relic',
      icon: isRing ? 'ring' : 'relic',
      bonusText: ac > 0 ? `CA +${ac}` : 'Foco / Amuleto',
      ac,
      atk: 0,
      consumable: false,
      quantity: 1,
      rarity,
      desc: 'Relíquia, joia ou amuleto equipado no espaço de Relíquia.',
      value: Math.round(20 * rarityMult),
    };
  }

  return {
    name,
    slot: null,
    icon: 'bag',
    bonusText: 'Mochila',
    ac: 0,
    atk: 0,
    consumable: false,
    quantity: 1,
    rarity,
    desc: 'Item geral guardado no alforje da mochila.',
    value: Math.round(8 * rarityMult),
  };
}

export function createItem(
  rawName: string,
  overrides: Partial<Omit<InventoryItem, 'id'>> = {},
): InventoryItem {
  const profile = getItemProfile(rawName);
  const item: InventoryItem = {
    id: generateId(),
    ...profile,
    ...overrides,
  };
  if (overrides.enchantment) {
    item.enchantment = overrides.enchantment;
  }
  return item;
}

export function getItemEffectiveAc(item: InventoryItem | null): number {
  if (!item) return 0;
  if (item.durability !== undefined && item.durability <= 0) return Math.max(0, item.ac - 1);
  return item.ac + (item.enchantment?.acBonus || 0);
}

export function getItemEffectiveAtk(item: InventoryItem | null): number {
  if (!item) return 0;
  if (item.durability !== undefined && item.durability <= 0) return Math.max(0, item.atk - 1);
  return item.atk + (item.enchantment?.atkBonus || 0);
}

export function formatItemBonus(item: InventoryItem): string {
  const effAc = getItemEffectiveAc(item);
  const effAtk = getItemEffectiveAtk(item);
  if (item.consumable) {
    return item.healAmount ? `+${item.healAmount} PV` : item.bonusText;
  }
  if (effAtk > 0 && effAc > 0) return `ATQ +${effAtk} • CA +${effAc}`;
  if (effAtk > 0) return `ATQ +${effAtk}`;
  if (effAc > 0) return `CA +${effAc}`;
  return item.bonusText;
}

export function computeEquipmentTotals(
  hero: Pick<Hero, 'stats' | 'equipped' | 'conditions'> & { archetype?: string },
): {
  ac: number;
  atkBonus: number;
  weaponDamageDice: DieType;
} {
  const dex = statMod(hero.stats?.DES || 10);
  const con = statMod(hero.stats?.CON || 10);
  const wis = statMod(hero.stats?.SAB || 10);
  const arch = (hero.archetype || '').toLowerCase();

  // Official D&D 5.5e (SRD 5.2) AC formula — unified with Wizard computeStartingAc55e
  const armorItem = hero.equipped?.armor || null;
  const armorName = (armorItem?.name || '').toLowerCase();
  let ac = 10 + dex;
  if (armorItem && armorName) {
    if (/placas|armadura completa/.test(armorName)) {
      ac = 18;
    } else if (/cota de malha|tala|laminada/.test(armorName)) {
      ac = 16;
    } else if (/meia armadura|peitoral|brunea|escamas/.test(armorName)) {
      ac = 14 + Math.min(2, dex);
    } else if (/couro batido/.test(armorName)) {
      ac = 12 + dex;
    } else if (/couro|gib[aã]o|acolchoada/.test(armorName)) {
      ac = 11 + dex;
    }
    if (armorItem.enchantment?.acBonus) {
      ac += armorItem.enchantment.acBonus;
    }
  } else {
    if (/b[aá]rbar/.test(arch)) ac = 10 + dex + con;
    else if (/mong/.test(arch)) ac = 10 + dex + wis;
  }

  let atkBonus = 0;
  let weaponDamageDice: DieType = 'd4';

  const equippedEntries = Object.entries(hero.equipped || {}) as Array<[SlotKey, InventoryItem | null]>;
  let helmetAcApplied = false;
  equippedEntries.forEach(([slot, item]) => {
    if (!item) return;
    if (slot === 'offhand' && /escudo/i.test(item.name)) {
      ac += 2 + (item.enchantment?.acBonus || 0);
    } else if (slot === 'head' && item.ac > 0 && !helmetAcApplied) {
      // Align Elmo de Ferro card promise (+1 CA) with actual calculation (MARINA-05)
      ac += Math.min(2, item.ac) + (item.enchantment?.acBonus || 0);
      helmetAcApplied = true;
    } else if (slot !== 'armor') {
      if (item.enchantment?.acBonus) ac += item.enchantment.acBonus;
      else if (item.rarity !== 'comum' && (slot === 'relic' || item.icon === 'ring')) {
        ac += Math.min(2, item.ac || 0);
      }
    }
    const effAtk = getItemEffectiveAtk(item);
    if (effAtk >= atkBonus && item.damageDice) {
      weaponDamageDice = item.damageDice;
    }
    atkBonus = Math.max(atkBonus, effAtk);
  });

  if (hero.conditions?.some((c) => c.type === 'abencoado')) {
    ac += 1;
  }

  return { ac, atkBonus, weaponDamageDice };
}

export function getItemCategory(item: Pick<InventoryItem, 'slot' | 'consumable' | 'icon'>): Exclude<ItemCategory, 'all'> {
  if (item.consumable || item.icon === 'potion') return 'potion';
  if (item.slot === 'melee' || item.slot === 'ranged' || item.icon === 'arrows' || item.icon === 'dagger' || item.icon === 'axe' || item.icon === 'hammer') {
    return 'weapon';
  }
  if (item.slot === 'relic' || item.icon === 'relic' || item.icon === 'ring' || item.icon === 'whetstone' || item.icon === 'torch') {
    return 'relic';
  }
  return 'armor';
}

export function normalizeCurrency(currency: Currency): Currency {
  let totalCopper = Math.max(0, Math.round(currency.gold * 100 + currency.silver * 10 + currency.copper));
  const gold = Math.floor(totalCopper / 100);
  totalCopper -= gold * 100;
  const silver = Math.floor(totalCopper / 10);
  const copper = totalCopper - silver * 10;
  return { gold, silver, copper };
}

export function currencyToGoldFloat(currency: Currency): number {
  return currency.gold + currency.silver / 10 + currency.copper / 100;
}

export function formatCurrency(currency: Currency): string {
  const c = normalizeCurrency(currency);
  return `${c.gold} PO • ${c.silver} PP • ${c.copper} PC`;
}

export function getSellValueGold(item: InventoryItem): number {
  return Math.max(1, Math.floor((item.value || 4) * 0.5));
}

export function getItemSoundCue(item: InventoryItem): 'metal' | 'leather' | 'potion' | 'coins' {
  if (item.consumable || item.icon === 'potion') return 'potion';
  const n = item.name.toLowerCase();
  if (/couro|linho|seda|pano|manto|t[uú]nica|capuz|roupa/.test(n)) return 'leather';
  if (/moeda|ouro|c[aá]lice|anel|amuleto|colar|bronze|prata|joia/.test(n)) return 'coins';
  return 'metal';
}
