import type { AvatarRaceVisual } from '../types/expansion';
import type { PortraitId, SkillName, SlotKey, StatKey } from '../types/rpg';
import { statMod } from './items';

export interface Species55e {
  key: string;
  name: string;
  visualRace: AvatarRaceVisual;
  speedMeters: number;
  darkvision: boolean;
  hpPerLevelBonus: number;
  traits: string[];
  roleHint: string;
}

export interface EquipmentPackage55e {
  id: string;
  label: string;
  desc: string;
  equipped: Partial<Record<SlotKey, string>>;
}

export interface Class55e {
  key: string;
  name: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryStats: StatKey[];
  roleBadges: string[];
  skillLimit: number;
  skillChoices: SkillName[];
  recommendedPointBuy: Record<StatKey, number>; // All strictly sum to 27 pts!
  equipmentPackages: EquipmentPackage55e[];
  isCaster: boolean;
  cantrips: string[];
  level1Spells: string[];
  treePresetId: string;
  portraitId: PortraitId;
  baseAcHint: string;
}

export interface Background55e {
  key: string;
  name: string;
  originFeat: string;
  originFeatDesc: string;
  hpBonusFlat: number;
  eligibleStats: [StatKey, StatKey, StatKey];
  skills: [SkillName, SkillName];
}

export const SPECIES_55E: Species55e[] = [
  {
    key: 'humano',
    name: 'Humano',
    visualRace: 'humano',
    speedMeters: 9,
    darkvision: false,
    hpPerLevelBonus: 0,
    traits: ['Versátil', 'Inspiração Heroica'],
    roleHint: 'Flexível',
  },
  {
    key: 'elfo',
    name: 'Elfo',
    visualRace: 'elfo',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 0,
    traits: ['Linhagem Élfica', 'Visão no Escuro', 'Transe'],
    roleHint: 'Ágil / Arcano',
  },
  {
    key: 'anao',
    name: 'Anão',
    visualRace: 'anao',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 1,
    traits: ['Resiliência Anã', 'Tenacidade (+1 PV/nível)'],
    roleHint: 'Tanque',
  },
  {
    key: 'halfling',
    name: 'Halfling',
    visualRace: 'humano',
    speedMeters: 9,
    darkvision: false,
    hpPerLevelBonus: 0,
    traits: ['Sortudo', 'Corajoso'],
    roleHint: 'Furtivo',
  },
  {
    key: 'draconato',
    name: 'Draconato',
    visualRace: 'draconato',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 0,
    traits: ['Arma de Sopro', 'Resistência Elemental'],
    roleHint: 'Ofensivo',
  },
  {
    key: 'gnomo',
    name: 'Gnomo',
    visualRace: 'elfo',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 0,
    traits: ['Astúcia Gnômica', 'Visão no Escuro'],
    roleHint: 'Místico',
  },
  {
    key: 'orc',
    name: 'Orc',
    visualRace: 'meio-orc',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 0,
    traits: ['Resistência Implacável', 'Adrenalina'],
    roleHint: 'Bruto',
  },
  {
    key: 'golias',
    name: 'Golias',
    visualRace: 'meio-orc',
    speedMeters: 10.5,
    darkvision: false,
    hpPerLevelBonus: 0,
    traits: ['Deslocamento 10,5m', 'Ancestralidade Gigante', 'Forma Grande (Nv.5)'],
    roleHint: 'Vanguarda',
  },
  {
    key: 'tiefling',
    name: 'Tiefling',
    visualRace: 'tiefling',
    speedMeters: 9,
    darkvision: true,
    hpPerLevelBonus: 0,
    traits: ['Legado Infernal', 'Resistência a Fogo'],
    roleHint: 'Arcano',
  },
];

// Verified 27-pt cost arrays:
// 15(9) + 14(7) + 13(5) + 12(4) + 10(2) + 8(0) = 27
// 15(9) + 13(5) + 12(4) + 12(4) + 10(2) + 10(2) = 26 -> 15(9)+13(5)+13(5)+12(4)+10(2)+10(2) = 27
export const CLASSES_55E: Class55e[] = [
  {
    key: 'guerreiro',
    name: 'Guerreiro',
    hitDie: 10,
    primaryStats: ['FOR', 'CON'],
    roleBadges: ['Tanque', 'Corpo a Corpo'],
    skillLimit: 2,
    skillChoices: ['Atletismo', 'Percepção', 'Sobrevivência', 'Persuasão'],
    recommendedPointBuy: { FOR: 15, DES: 12, CON: 14, INT: 8, SAB: 13, CAR: 10 },
    equipmentPackages: [
      { id: 'g1', label: 'Espada Longa + Escudo', desc: 'Equilíbrio entre defesa e ataque.', equipped: { melee: 'Espada Longa de Prata', offhand: 'Escudo de Madeira Simples', armor: 'Cota de Malha' } },
      { id: 'g2', label: 'Machado Grande', desc: 'Alto dano bruto em duas mãos.', equipped: { melee: 'Machado de Batalha', armor: 'Cota de Malha' } },
    ],
    isCaster: false,
    cantrips: [],
    level1Spells: [],
    treePresetId: 'torvin',
    portraitId: 'knight',
    baseAcHint: 'Armadura Média/Pesada + Escudo',
  },
  {
    key: 'patrulheiro',
    name: 'Patrulheiro (Arqueiro)',
    hitDie: 10,
    primaryStats: ['DES', 'SAB'],
    roleBadges: ['Dano à Distância', 'Furtividade'],
    skillLimit: 3,
    skillChoices: ['Atletismo', 'Furtividade', 'Intuição', 'Investigação', 'Lidar com Animais', 'Natureza', 'Percepção', 'Sobrevivência'],
    recommendedPointBuy: { FOR: 10, DES: 15, CON: 13, INT: 8, SAB: 14, CAR: 12 },
    equipmentPackages: [
      { id: 'p1', label: 'Arco Longo + Adaga', desc: 'Precisão à distância e reserva ágil.', equipped: { ranged: 'Arco Curto de Caça', melee: 'Adaga de Guarda', armor: 'Gibão de Couro' } },
      { id: 'p2', label: 'Duas Espadas Curtas', desc: 'Estilo ágil corpo a corpo.', equipped: { melee: 'Espada Curta', offhand: 'Adaga de Guarda', armor: 'Gibão de Couro' } },
    ],
    isCaster: true,
    cantrips: ['Orientação'],
    level1Spells: ['Marca do Caçador', 'Curar Ferimentos'],
    treePresetId: 'kaelen',
    portraitId: 'archer',
    baseAcHint: 'Couro + DES',
  },
  {
    key: 'mago',
    name: 'Mago',
    hitDie: 6,
    primaryStats: ['INT', 'CON'],
    roleBadges: ['Controle Arcano', 'AoE'],
    skillLimit: 2,
    skillChoices: ['Arcanismo', 'História', 'Intuição', 'Investigação', 'Medicina', 'Religião'],
    recommendedPointBuy: { FOR: 8, DES: 14, CON: 13, INT: 15, SAB: 12, CAR: 10 },
    equipmentPackages: [
      { id: 'm1', label: 'Cajado Rúnico + Grimório', desc: 'Foco arcano clássico.', equipped: { melee: 'Cajado de Carvalho', armor: 'Manto de Viajante' } },
      { id: 'm2', label: 'Adaga Cerimonial', desc: 'Leve para conjuração rápida.', equipped: { melee: 'Adaga de Guarda', armor: 'Manto de Viajante' } },
    ],
    isCaster: true,
    cantrips: ['Raio de Fogo', 'Mãos Mágicas', 'Luz'],
    level1Spells: ['Mãos Flamejantes', 'Escudo Arcano', 'Mísseis Mágicos'],
    treePresetId: 'elyndra',
    portraitId: 'mage',
    baseAcHint: '10 + DES (Escudo Arcano +5)',
  },
  {
    key: 'ladino',
    name: 'Ladino',
    hitDie: 8,
    primaryStats: ['DES', 'INT'],
    roleBadges: ['Furtividade', 'Crítico'],
    skillLimit: 4,
    skillChoices: [
      'Acrobacia',
      'Atletismo',
      'Enganação',
      'Furtividade',
      'Intimidação',
      'Intuição',
      'Investigação',
      'Percepção',
      'Persuasão',
      'Prestidigitação',
      'Atuação',
    ],
    recommendedPointBuy: { FOR: 8, DES: 15, CON: 12, INT: 14, SAB: 13, CAR: 10 },
    equipmentPackages: [
      { id: 'l1', label: 'Adagas + Arco Curto', desc: 'Execução furtiva e emboscadas.', equipped: { melee: 'Adaga de Guarda', ranged: 'Arco Curto de Caça', armor: 'Gibão de Couro' } },
      { id: 'l2', label: 'Sabre Leve + Capa', desc: 'Duelista ágil.', equipped: { melee: 'Espada Curta', armor: 'Gibão de Couro' } },
    ],
    isCaster: false,
    cantrips: [],
    level1Spells: [],
    treePresetId: 'veyra',
    portraitId: 'rogue',
    baseAcHint: 'Couro + DES',
  },
  {
    key: 'paladino',
    name: 'Paladino',
    hitDie: 10,
    primaryStats: ['FOR', 'CAR'],
    roleBadges: ['Tanque', 'Suporte'],
    skillLimit: 2,
    skillChoices: ['Atletismo', 'Persuasão', 'Percepção', 'Arcanismo'],
    recommendedPointBuy: { FOR: 15, DES: 10, CON: 13, INT: 8, SAB: 12, CAR: 14 },
    equipmentPackages: [
      { id: 'pa1', label: 'Espada Longa + Escudo Real', desc: 'Bastião sagrado.', equipped: { melee: 'Espada Longa de Prata', offhand: 'Escudo de Madeira Simples', armor: 'Cota de Malha' } },
      { id: 'pa2', label: 'Martelo de Guerra', desc: 'Golpe divino pesado.', equipped: { melee: 'Martelo de Guerra', armor: 'Cota de Malha' } },
    ],
    isCaster: true,
    cantrips: ['Luz'],
    level1Spells: ['Bênção', 'Curar Ferimentos'],
    treePresetId: 'paladin',
    portraitId: 'paladin',
    baseAcHint: 'Armadura Pesada + Escudo',
  },
  {
    key: 'barbaro',
    name: 'Bárbaro',
    hitDie: 12,
    primaryStats: ['FOR', 'CON'],
    roleBadges: ['Tanque', 'Dano Bruto'],
    skillLimit: 2,
    skillChoices: ['Atletismo', 'Intimidação', 'Lidar com Animais', 'Natureza', 'Percepção', 'Sobrevivência'],
    recommendedPointBuy: { FOR: 15, DES: 13, CON: 14, INT: 8, SAB: 12, CAR: 10 },
    equipmentPackages: [
      { id: 'ba1', label: 'Machado de Batalha (Sem Armadura)', desc: 'Defesa Sem Armadura (10+DES+CON) e fúria implacável.', equipped: { melee: 'Machado de Batalha' } },
      { id: 'ba2', label: 'Martelo + Arco Curto', desc: 'Impacto devastador.', equipped: { melee: 'Martelo de Guerra', ranged: 'Arco Curto de Caça' } },
    ],
    isCaster: false,
    cantrips: [],
    level1Spells: [],
    treePresetId: 'barbarian',
    portraitId: 'barbarian',
    baseAcHint: '10 + DES + CON (sem armadura)',
  },
  {
    key: 'bardo',
    name: 'Bardo',
    hitDie: 8,
    primaryStats: ['CAR', 'DES'],
    roleBadges: ['Suporte', 'Controle'],
    skillLimit: 3,
    skillChoices: ['Persuasão', 'Percepção', 'Furtividade', 'Arcanismo', 'Sobrevivência'],
    recommendedPointBuy: { FOR: 8, DES: 14, CON: 12, INT: 10, SAB: 13, CAR: 15 },
    equipmentPackages: [
      { id: 'bd1', label: 'Rapieira + Couro', desc: 'Dança de lâminas e baladas.', equipped: { melee: 'Espada Curta', armor: 'Gibão de Couro' } },
      { id: 'bd2', label: 'Adaga + Arco Leve', desc: 'Versatilidade inspiradora.', equipped: { melee: 'Adaga de Guarda', ranged: 'Arco Curto de Caça', armor: 'Gibão de Couro' } },
    ],
    isCaster: true,
    cantrips: ['Zombaria Perversa', 'Luz'],
    level1Spells: ['Palavra Curativa', 'Onda de Choque'],
    treePresetId: 'cedric',
    portraitId: 'bard',
    baseAcHint: 'Couro + DES',
  },
  {
    key: 'clerigo',
    name: 'Clérigo',
    hitDie: 8,
    primaryStats: ['SAB', 'CON'],
    roleBadges: ['Suporte', 'Cura'],
    skillLimit: 2,
    skillChoices: ['Percepção', 'Persuasão', 'Arcanismo', 'Sobrevivência'],
    recommendedPointBuy: { FOR: 12, DES: 10, CON: 14, INT: 8, SAB: 15, CAR: 13 },
    equipmentPackages: [
      { id: 'cl1', label: 'Maça + Escudo Sagrado', desc: 'Guardião da vida.', equipped: { melee: 'Martelo de Guerra', offhand: 'Escudo de Madeira Simples', armor: 'Cota de Malha' } },
      { id: 'cl2', label: 'Cajado Benfeito', desc: 'Conjurador radiante.', equipped: { melee: 'Cajado de Carvalho', armor: 'Cota de Malha' } },
    ],
    isCaster: true,
    cantrips: ['Chama Sagrada', 'Orientação'],
    level1Spells: ['Curar Ferimentos', 'Bênção'],
    treePresetId: 'miriam',
    portraitId: 'cleric',
    baseAcHint: 'Armadura Média + Escudo',
  },
  {
    key: 'feiticeiro',
    name: 'Feiticeiro',
    hitDie: 6,
    primaryStats: ['CAR', 'CON'],
    roleBadges: ['Dano Arcano', 'AoE'],
    skillLimit: 2,
    skillChoices: ['Arcanismo', 'Persuasão', 'Percepção'],
    recommendedPointBuy: { FOR: 8, DES: 14, CON: 13, INT: 10, SAB: 12, CAR: 15 },
    equipmentPackages: [
      { id: 'fe1', label: 'Adaga Arcana + Manto', desc: 'Magia inata explosiva.', equipped: { melee: 'Adaga de Guarda', armor: 'Manto de Viajante' } },
      { id: 'fe2', label: 'Cajado Brilhante', desc: 'Foco de metamagia.', equipped: { melee: 'Cajado de Carvalho', armor: 'Manto de Viajante' } },
    ],
    isCaster: true,
    cantrips: ['Raio de Fogo', 'Prestidigitação'],
    level1Spells: ['Mãos Flamejantes', 'Escudo Arcano'],
    treePresetId: 'feiticeiro',
    portraitId: 'mage',
    baseAcHint: '10 + DES (Escudo Arcano)',
  },
  {
    key: 'bruxo',
    name: 'Bruxo',
    hitDie: 8,
    primaryStats: ['CAR', 'CON'],
    roleBadges: ['Controle', 'Sombrio'],
    skillLimit: 2,
    skillChoices: ['Arcanismo', 'Persuasão', 'Furtividade', 'Percepção'],
    recommendedPointBuy: { FOR: 8, DES: 13, CON: 14, INT: 12, SAB: 10, CAR: 15 },
    equipmentPackages: [
      { id: 'br1', label: 'Adaga Pactuada + Couro', desc: 'Energia sobrenatural.', equipped: { melee: 'Adaga de Guarda', armor: 'Gibão de Couro' } },
      { id: 'br2', label: 'Cajado do Pacto', desc: 'Canaliza Rajada Mística.', equipped: { melee: 'Cajado de Carvalho', armor: 'Gibão de Couro' } },
    ],
    isCaster: true,
    cantrips: ['Rajada Mística', 'Toque Gélido'],
    level1Spells: ['Bruxaria', 'Onda de Choque'],
    treePresetId: 'bruxo',
    portraitId: 'cleric',
    baseAcHint: 'Couro + DES',
  },
  {
    key: 'druida',
    name: 'Druida',
    hitDie: 8,
    primaryStats: ['SAB', 'CON'],
    roleBadges: ['Controle', 'Forma Selvagem'],
    skillLimit: 2,
    skillChoices: ['Arcanismo', 'Percepção', 'Sobrevivência'],
    recommendedPointBuy: { FOR: 8, DES: 12, CON: 14, INT: 13, SAB: 15, CAR: 10 },
    equipmentPackages: [
      { id: 'dr1', label: 'Foice + Escudo + Couro', desc: 'Guardião da natureza.', equipped: { melee: 'Adaga de Guarda', offhand: 'Escudo de Madeira Simples', armor: 'Gibão de Couro' } },
      { id: 'dr2', label: 'Cajado Druídico', desc: 'Canaliza forças elementais.', equipped: { melee: 'Cajado de Carvalho', armor: 'Gibão de Couro' } },
    ],
    isCaster: true,
    cantrips: ['Orientação', 'Chama Sagrada'],
    level1Spells: ['Curar Ferimentos', 'Falar com Animais'],
    treePresetId: 'miriam',
    portraitId: 'cleric',
    baseAcHint: 'Couro + Escudo + DES',
  },
  {
    key: 'monge',
    name: 'Monge',
    hitDie: 8,
    primaryStats: ['DES', 'SAB'],
    roleBadges: ['Mobilidade', 'Corpo a Corpo'],
    skillLimit: 2,
    skillChoices: ['Atletismo', 'Furtividade', 'Percepção'],
    recommendedPointBuy: { FOR: 12, DES: 15, CON: 13, INT: 10, SAB: 14, CAR: 8 },
    equipmentPackages: [
      { id: 'mo1', label: 'Lança + Adagas', desc: 'Artes marciais e Foco.', equipped: { melee: 'Adaga de Guarda', armor: 'Manto de Viajante' } },
      { id: 'mo2', label: 'Bordão de Carvalho', desc: 'Combate acrobático.', equipped: { melee: 'Cajado de Carvalho', armor: 'Manto de Viajante' } },
    ],
    isCaster: false,
    cantrips: [],
    level1Spells: [],
    treePresetId: 'veyra',
    portraitId: 'rogue',
    baseAcHint: '10 + DES + SAB (sem armadura)',
  },
];

export const BACKGROUNDS_55E: Background55e[] = [
  {
    key: 'soldado',
    name: 'Soldado',
    originFeat: 'Atacante Selvagem',
    originFeatDesc: 'Rola dano da arma duas vezes e escolhe o maior (1/turno).',
    hpBonusFlat: 0,
    eligibleStats: ['FOR', 'DES', 'CON'],
    skills: ['Atletismo', 'Intimidação'],
  },
  {
    key: 'sabio',
    name: 'Sábio',
    originFeat: 'Iniciado em Magia',
    originFeatDesc: 'Concede 2 truques extras e 1 magia de nível 1 gratuita.',
    hpBonusFlat: 0,
    eligibleStats: ['CON', 'INT', 'SAB'],
    skills: ['Arcanismo', 'Percepção'],
  },
  {
    key: 'criminoso',
    name: 'Criminoso',
    originFeat: 'Alerta',
    originFeatDesc: 'Soma Proficiência na Iniciativa e evita surpresas.',
    hpBonusFlat: 0,
    eligibleStats: ['DES', 'CON', 'INT'],
    skills: ['Furtividade', 'Persuasão'],
  },
  {
    key: 'acolito',
    name: 'Acólito',
    originFeat: 'Curandeiro',
    originFeatDesc: 'Poções e curas restauram +2 PV adicionais.',
    hpBonusFlat: 0,
    eligibleStats: ['INT', 'SAB', 'CAR'],
    skills: ['Arcanismo', 'Persuasão'],
  },
  {
    key: 'nobre',
    name: 'Nobre',
    originFeat: 'Habilidoso',
    originFeatDesc: 'Concede proficiência adicional e +15 PO iniciais.',
    hpBonusFlat: 0,
    eligibleStats: ['FOR', 'INT', 'CAR'],
    skills: ['Persuasão', 'Percepção'],
  },
  {
    key: 'forasteiro',
    name: 'Forasteiro',
    originFeat: 'Vigoroso',
    originFeatDesc: '+2 PV máximos por nível desde o Nível 1!',
    hpBonusFlat: 2,
    eligibleStats: ['FOR', 'CON', 'SAB'],
    skills: ['Sobrevivência', 'Atletismo'],
  },
];

export function applyBackgroundBonuses(
  baseStats: Record<StatKey, number>,
  bg: Background55e,
  mode: '2_1' | '1_1_1',
  primaryBoost?: StatKey,
  secondaryBoost?: StatKey,
): Record<StatKey, number> {
  const bonuses: Record<StatKey, number> = { FOR: 0, DES: 0, CON: 0, INT: 0, SAB: 0, CAR: 0 };
  if (mode === '1_1_1') {
    bg.eligibleStats.forEach((s) => {
      bonuses[s] += 1;
    });
  } else {
    const p = primaryBoost && bg.eligibleStats.includes(primaryBoost) ? primaryBoost : bg.eligibleStats[0];
    const s =
      secondaryBoost && bg.eligibleStats.includes(secondaryBoost) && secondaryBoost !== p
        ? secondaryBoost
        : bg.eligibleStats.find((k) => k !== p) || bg.eligibleStats[1];
    bonuses[p] += 2;
    bonuses[s] += 1;
  }
  return {
    FOR: baseStats.FOR + bonuses.FOR,
    DES: baseStats.DES + bonuses.DES,
    CON: baseStats.CON + bonuses.CON,
    INT: baseStats.INT + bonuses.INT,
    SAB: baseStats.SAB + bonuses.SAB,
    CAR: baseStats.CAR + bonuses.CAR,
  };
}

export function computeStartingHp55e(
  cls: Class55e,
  species: Species55e,
  bg: Background55e,
  totalStats: Record<StatKey, number>,
): number {
  return Math.max(6, cls.hitDie + statMod(totalStats.CON) + species.hpPerLevelBonus + bg.hpBonusFlat);
}

export function computeStartingAc55e(
  cls: Class55e,
  totalStats: Record<StatKey, number>,
  hasShield: boolean,
): number {
  const dex = statMod(totalStats.DES);
  const con = statMod(totalStats.CON);
  let ac = 10 + dex;
  if (cls.key === 'barbaro') ac = 10 + dex + con;
  else if (cls.key === 'guerreiro' || cls.key === 'paladino' || cls.key === 'clerigo') ac = 16;
  else if (cls.key === 'patrulheiro' || cls.key === 'ladino' || cls.key === 'bardo' || cls.key === 'bruxo') ac = 11 + dex;
  if (hasShield) ac += 2;
  return ac;
}
