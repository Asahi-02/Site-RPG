import type { AmmoType, CraftingRecipe, ItemSetDef, RuneDef } from '../types/expansion';

export const MATERIAL_CATALOG = [
  'Ferro Bruto',
  'Couro Curtido',
  'Erva Vermelha',
  'Frasco Vazio',
  'Madeira Antiga',
  'Essência Arcana',
  'Óleo Mineral',
  'Ração Seca',
];

export const ITEM_SETS: ItemSetDef[] = [
  {
    id: 'valedor_guard',
    name: 'Guarda de Valedor',
    keywords: ['guarda real', 'valedor', 'leão'],
    bonus2: '+1 CA e +5 PV máximos',
    bonus4: '+2 ATQ e imunidade a Sangramento',
  },
  {
    id: 'elven_whisper',
    name: 'Sussurro Élfico',
    keywords: ['élfico', 'élfica', 'élficas'],
    bonus2: '+2 Furtividade e +1 movimento',
    bonus4: 'Vantagem no primeiro ataque da batalha',
  },
  {
    id: 'shadow_guild',
    name: 'Irmandade das Sombras',
    keywords: ['sombria', 'sombrio', 'corvo'],
    bonus2: '+2 dano contra alvos flanqueados',
    bonus4: 'Crítico expandido em 19–20 natural',
  },
];

export const RUNES_CATALOG: RuneDef[] = [
  {
    id: 'rune_fire',
    name: 'Runa da Brasa',
    element: 'fogo',
    atkBonus: 1,
    acBonus: 0,
    desc: 'Adiciona +1 ATQ elemental de Fogo.',
  },
  {
    id: 'rune_frost',
    name: 'Runa da Geada',
    element: 'gelo',
    atkBonus: 1,
    acBonus: 0,
    desc: 'Adiciona +1 ATQ de Gelo e desacelera inimigos.',
  },
  {
    id: 'rune_storm',
    name: 'Runa da Tempestade',
    element: 'raio',
    atkBonus: 2,
    acBonus: 0,
    desc: 'Adiciona +2 ATQ de Raio contra alvos molhados.',
  },
  {
    id: 'rune_aegis',
    name: 'Runa do Bastião',
    element: 'sagrado',
    atkBonus: 0,
    acBonus: 1,
    desc: 'Adiciona +1 CA sagrada à peça.',
  },
];

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'forge_silver_sword',
    name: 'Espada Longa de Prata',
    kind: 'forge',
    materials: { 'Ferro Bruto': 2, 'Essência Arcana': 1 },
    resultItem: 'Espada Longa de Prata',
    rarity: 'raro',
    desc: 'Lâmina reluzente eficaz contra mortos-vivos e feras.',
  },
  {
    id: 'forge_elven_bow',
    name: 'Arco Longo Élfico',
    kind: 'forge',
    materials: { 'Madeira Antiga': 2, 'Couro Curtido': 1 },
    resultItem: 'Arco Longo Élfico',
    rarity: 'raro',
    desc: 'Arco balanceado com alcance e precisão superiores.',
  },
  {
    id: 'forge_plate_armor',
    name: 'Armadura de Placas Antiga',
    kind: 'forge',
    materials: { 'Ferro Bruto': 3, 'Couro Curtido': 2 },
    resultItem: 'Armadura de Placas Antiga',
    rarity: 'raro',
    desc: 'Proteção pesada digna dos cavaleiros da aurora.',
  },
  {
    id: 'alch_greater_potion',
    name: 'Elixir Maior de Vitalidade',
    kind: 'alchemy',
    materials: { 'Erva Vermelha': 2, 'Frasco Vazio': 1 },
    resultItem: 'Elixir Maior de Vitalidade',
    rarity: 'incomum',
    desc: 'Restaura +10 PV imediatamente.',
  },
  {
    id: 'alch_oil_bomb',
    name: 'Bomba Alquímica de Óleo',
    kind: 'alchemy',
    materials: { 'Óleo Mineral': 1, 'Frasco Vazio': 1 },
    resultItem: 'Bomba Alquímica de Óleo',
    rarity: 'incomum',
    desc: 'Explode em área incendiando óleo e causando dano de fogo.',
  },
  {
    id: 'alch_antidote',
    name: 'Antídoto Herbal',
    kind: 'alchemy',
    materials: { 'Erva Vermelha': 1, 'Frasco Vazio': 1 },
    resultItem: 'Antídoto Herbal',
    rarity: 'comum',
    desc: 'Purifica veneno e sangramento imediatamente.',
  },
  {
    id: 'cook_traveler_stew',
    name: 'Ensopado do Viajante',
    kind: 'cooking',
    materials: { 'Ração Seca': 1, 'Erva Vermelha': 1 },
    resultItem: 'Ensopado do Viajante',
    rarity: 'incomum',
    desc: 'Concede +2 PV máximos reais e cura +2 PV até o próximo Descanso Longo.',
    buffLabel: '+2 PV Máx',
  },
  {
    id: 'cook_hearty_bread',
    name: 'Pão de Guerra Quente',
    kind: 'cooking',
    materials: { 'Ração Seca': 1 },
    resultItem: 'Pão de Guerra Quente',
    rarity: 'comum',
    desc: 'Recupera +4 PV e concede +4 PV Temporários para o próximo combate.',
    buffLabel: '+4 PV Temp.',
  },
  {
    id: 'cook_herbal_broth',
    name: 'Caldo de Ervas da Mata',
    kind: 'cooking',
    materials: { 'Erva Vermelha': 1 },
    resultItem: 'Caldo de Ervas da Mata',
    rarity: 'comum',
    desc: 'Restaura +2 PV e garante +1 em testes de Constituição até descansar.',
    buffLabel: '+1 CON (Saves)',
  },
  {
    id: 'cook_watch_tea',
    name: 'Chá da Vigília Estelar',
    kind: 'cooking',
    materials: { 'Erva Vermelha': 1 },
    resultItem: 'Chá da Vigília Estelar',
    rarity: 'incomum',
    desc: 'Restaura +2 PV e concede Vantagem em Percepção na vigília.',
    buffLabel: 'Vant. Percepção',
  },
];

export const AMMO_TYPES: Record<AmmoType, { label: string; bonusDmg: number; element: string; desc: string }> = {
  normal: { label: 'Flecha Comum', bonusDmg: 0, element: 'Perfurante', desc: 'Sem custo extra.' },
  incendiaria: { label: 'Flecha Incendiária', bonusDmg: 2, element: 'Fogo', desc: 'Incendeia poças de óleo.' },
  perfurante: { label: 'Flecha Perfurante', bonusDmg: 2, element: 'Perfurante', desc: 'Ignora +2 CA de armadura.' },
  gelo: { label: 'Flecha de Gelo', bonusDmg: 1, element: 'Gelo', desc: 'Reduz movimento do alvo.' },
};

export const AFFIX_PREFIXES = ['Afiada', 'Reluzente', 'Sombria', 'Antiga', 'Vigorosa', 'Arcana'];
export const AFFIX_SUFFIXES = ['do Vento', 'da Aurora', 'de Ignis', 'do Guardião', 'da Lua'];

export function generateProceduralAffixName(baseName: string): string {
  const pre = AFFIX_PREFIXES[Math.floor(Math.random() * AFFIX_PREFIXES.length)];
  const suf = AFFIX_SUFFIXES[Math.floor(Math.random() * AFFIX_SUFFIXES.length)];
  return `${baseName} ${pre} ${suf}`;
}

export const LEGENDARY_PASSIVES: Record<string, string> = {
  'Lâmina Rúnica de Valedor': 'Primeiro ataque de cada combate possui Vantagem e +3 de dano radiante.',
  'Anel do Guardião': 'Ao iniciar combate, concede +5 PV Temporários.',
  'Amuleto Solar': 'Imune a cegueira e +2 contra mortos-vivos.',
};

export const BAG_EXPANSION_TIERS = [
  { capacity: 12, label: 'Alforje Básico', costGold: 0 },
  { capacity: 16, label: 'Mochila de Couro Reforçada', costGold: 35 },
  { capacity: 20, label: 'Alforje de Expedição', costGold: 80 },
  { capacity: 24, label: 'Sacola Dimensional Arcana', costGold: 160 },
];
