/**
 * All 12 Official SRD 5.2 Classes & 12 Subclasses (Levels 1-20),
 * 10 Metamagic Options, 28 Eldritch Invocations (verbatim pp. 72-74),
 * and Wizard Spellbook copying rules.
 */

import type { SrdClassId } from './progression';
import type { SrdAbility, SrdSkill } from './types';

export interface SrdClassLevelRow {
  level: number;
  pb: number;
  features: string[];
  classData?: Record<string, number | string>;
  spellSlots?: readonly number[];
  cantrips?: number;
  preparedSpells?: number;
}

export interface SrdSubclassDef {
  id: string;
  classId: SrdClassId;
  nameEn: string;
  namePt: string;
  featuresByLevel: Record<number, string[]>;
}

export interface SrdClassDef {
  id: SrdClassId;
  nameEn: string;
  namePt: string;
  hitDie: 6 | 8 | 10 | 12;
  primaryAbilities: SrdAbility[];
  savingThrows: [SrdAbility, SrdAbility];
  skillCount: number;
  skillChoices: SrdSkill[];
  weapons: string;
  armorTraining: string;
  startingEquipmentA: string;
  startingGoldB: number;
  spellcastingAbility: SrdAbility | null;
  isFullCaster: boolean;
  isHalfCaster: boolean;
  isPactCaster: boolean;
  subclass: SrdSubclassDef;
  levels: SrdClassLevelRow[];
}

export interface SrdMetamagicOption {
  id: string;
  nameEn: string;
  namePt: string;
  cost: number;
  stackableWithOther: boolean;
  summaryPt: string;
}

export interface SrdEldritchInvocation {
  id: string;
  nameEn: string;
  namePt: string;
  levelReq: number;
  prereq?: string;
  repeatable?: boolean;
  summaryPt: string;
}

const pbFor = (lv: number): number => (lv <= 4 ? 2 : lv <= 8 ? 3 : lv <= 12 ? 4 : lv <= 16 ? 5 : 6);

const FULL_SLOTS: readonly (readonly number[])[] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const HALF_SLOTS: readonly (readonly number[])[] = [
  [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];

function makeLevels(
  featureMap: Record<number, string[]>,
  opts?: {
    slots?: readonly (readonly number[])[];
    cantrips?: number[];
    prepared?: number[];
    dataFn?: (lv: number) => Record<string, number | string>;
  },
): SrdClassLevelRow[] {
  return Array.from({ length: 20 }, (_, i) => {
    const lv = i + 1;
    return {
      level: lv,
      pb: pbFor(lv),
      features: featureMap[lv] ?? [],
      classData: opts?.dataFn?.(lv),
      spellSlots: opts?.slots?.[i],
      cantrips: opts?.cantrips?.[i],
      preparedSpells: opts?.prepared?.[i],
    };
  });
}

/** Exact 10 Metamagic Options (SRD 5.2 pp. 66-67). */
export const SRD_METAMAGIC_OPTIONS: readonly SrdMetamagicOption[] = [
  { id: 'careful_spell', nameEn: 'Careful Spell', namePt: 'Magia Cuidadosa', cost: 1, stackableWithOther: false, summaryPt: 'Protege até CAR criaturas (sucesso automático no save, sem dano se metade).' },
  { id: 'distant_spell', nameEn: 'Distant Spell', namePt: 'Magia Distante', cost: 1, stackableWithOther: false, summaryPt: 'Dobra o alcance (5+ ft) ou transforma Toque em 30 ft.' },
  { id: 'empowered_spell', nameEn: 'Empowered Spell', namePt: 'Magia Potencializada', cost: 1, stackableWithOther: true, summaryPt: 'Rerrola até mod CAR dados de dano (combinável com outra Metamagia).' },
  { id: 'extended_spell', nameEn: 'Extended Spell', namePt: 'Magia Estendida', cost: 1, stackableWithOther: false, summaryPt: 'Dobra duração (máx 24h); Vantagem em Concentração.' },
  { id: 'heightened_spell', nameEn: 'Heightened Spell', namePt: 'Magia Elevada', cost: 2, stackableWithOther: false, summaryPt: 'Impõe Desvantagem ao save de um alvo contra a magia.' },
  { id: 'quickened_spell', nameEn: 'Quickened Spell', namePt: 'Magia Acelerada', cost: 2, stackableWithOther: false, summaryPt: 'Muda conjuração de Action para Bonus Action (bloqueia outra magia 1+ no turno).' },
  { id: 'seeking_spell', nameEn: 'Seeking Spell', namePt: 'Magia Perseguidora', cost: 1, stackableWithOther: true, summaryPt: 'Rerrola o d20 de um ataque mágico que errou (combinável).' },
  { id: 'subtle_spell', nameEn: 'Subtle Spell', namePt: 'Magia Sutil', cost: 1, stackableWithOther: false, summaryPt: 'Conjura sem componentes V, S ou M (sem custo/consumo).' },
  { id: 'transmuted_spell', nameEn: 'Transmuted Spell', namePt: 'Magia Transmutada', cost: 1, stackableWithOther: false, summaryPt: 'Troca tipo de dano entre Acid, Cold, Fire, Lightning, Poison, Thunder.' },
  { id: 'twinned_spell', nameEn: 'Twinned Spell', namePt: 'Magia Duplicada', cost: 1, stackableWithOther: false, summaryPt: 'Aumenta em +1 o nível efetivo de uma magia escalável por alvo adicional.' },
] as const;

/** Complete SRD 5.2 Eldritch Invocation Options (pp. 72-74). */
export const SRD_ELDRITCH_INVOCATIONS: readonly SrdEldritchInvocation[] = [
  { id: 'agonizing_blast', nameEn: 'Agonizing Blast', namePt: 'Explosão Agonizante', levelReq: 2, prereq: 'Warlock cantrip that deals damage', repeatable: true, summaryPt: 'Soma mod CAR no dano de um truque de Bruxo escolhido.' },
  { id: 'armor_of_shadows', nameEn: 'Armor of Shadows', namePt: 'Armadura das Sombras', levelReq: 1, summaryPt: 'Conjura Mage Armor em si sem gastar slot.' },
  { id: 'ascendant_step', nameEn: 'Ascendant Step', namePt: 'Passo Ascendente', levelReq: 5, summaryPt: 'Conjura Levitate em si sem gastar slot.' },
  { id: 'devils_sight', nameEn: "Devil's Sight", namePt: 'Visão Diabólica', levelReq: 2, summaryPt: 'Vê normalmente em escuridão mágica/não-mágica até 120 ft.' },
  { id: 'devouring_blade', nameEn: 'Devouring Blade', namePt: 'Lâmina Devoradora', levelReq: 12, prereq: 'Thirsting Blade', summaryPt: 'Concede 2 ataques extras em vez de 1 com a arma do pacto.' },
  { id: 'eldritch_mind', nameEn: 'Eldritch Mind', namePt: 'Mente Mística', levelReq: 1, summaryPt: 'Vantagem em testes de CON para manter Concentração.' },
  { id: 'eldritch_smite', nameEn: 'Eldritch Smite', namePt: 'Destruição Mística', levelReq: 5, prereq: 'Pact of the Blade', summaryPt: '1/turno: gasta slot de Pacto para +1d8 (+1d8/nível) Força e Prone.' },
  { id: 'eldritch_spear', nameEn: 'Eldritch Spear', namePt: 'Lança Mística', levelReq: 2, prereq: 'Warlock cantrip 10+ ft', repeatable: true, summaryPt: 'Aumenta o alcance do truque em +30 × nível de Bruxo ft.' },
  { id: 'fiendish_vigor', nameEn: 'Fiendish Vigor', namePt: 'Vigor Infernal', levelReq: 2, summaryPt: 'Conjura False Life sem slot obtendo sempre o valor máximo de PV Temp.' },
  { id: 'gaze_of_two_minds', nameEn: 'Gaze of Two Minds', namePt: 'Olhar de Duas Mentes', levelReq: 5, summaryPt: 'Percebe pelos sentidos de outra criatura e conjura através dela.' },
  { id: 'gift_of_the_depths', nameEn: 'Gift of the Depths', namePt: 'Dádiva das Profundezas', levelReq: 5, summaryPt: 'Respira sob água, Swim Speed = Speed, Water Breathing 1/Long Rest.' },
  { id: 'gift_of_the_protectors', nameEn: 'Gift of the Protectors', namePt: 'Dádiva dos Protetores', levelReq: 9, prereq: 'Pact of the Tome', summaryPt: 'Salva criatura inscrita no Livro em 1 PV ao cair a 0 (1/Long Rest).' },
  { id: 'investment_of_the_chain_master', nameEn: 'Investment of the Chain Master', namePt: 'Investimento do Mestre das Correntes', levelReq: 5, prereq: 'Pact of the Chain', summaryPt: 'Buffa familiar (voo/nado, ataque Bonus Action, resistência).' },
  { id: 'lessons_of_the_first_ones', nameEn: 'Lessons of the First Ones', namePt: 'Lições dos Primeiros', levelReq: 2, repeatable: true, summaryPt: 'Ganha um Origin Feat à escolha.' },
  { id: 'lifedrinker', nameEn: 'Lifedrinker', namePt: 'Sorvedor de Vida', levelReq: 9, prereq: 'Pact of the Blade', summaryPt: '1/turno: +1d6 dano (Necrótico/Psíquico/Radiante) e cura com Hit Die.' },
  { id: 'mask_of_many_faces', nameEn: 'Mask of Many Faces', namePt: 'Máscara de Muitas Faces', levelReq: 2, summaryPt: 'Conjura Disguise Self sem gastar slot.' },
  { id: 'master_of_myriad_forms', nameEn: 'Master of Myriad Forms', namePt: 'Mestre de Miríades de Formas', levelReq: 5, summaryPt: 'Conjura Alter Self sem gastar slot.' },
  { id: 'misty_visions', nameEn: 'Misty Visions', namePt: 'Visões Nebulosas', levelReq: 2, summaryPt: 'Conjura Silent Image sem gastar slot.' },
  { id: 'one_with_shadows', nameEn: 'One with Shadows', namePt: 'Uno com as Sombras', levelReq: 5, summaryPt: 'Em Meia-Luz/Escuridão, conjura Invisibility em si sem slot.' },
  { id: 'otherworldly_leap', nameEn: 'Otherworldly Leap', namePt: 'Salto Sobrenatural', levelReq: 2, summaryPt: 'Conjura Jump em si sem gastar slot.' },
  { id: 'pact_of_the_blade', nameEn: 'Pact of the Blade', namePt: 'Pacto da Lâmina', levelReq: 1, summaryPt: 'Conjura/vincula arma usando CAR para ataque e dano (Necrótico/Psíquico/Radiante).' },
  { id: 'pact_of_the_chain', nameEn: 'Pact of the Chain', namePt: 'Pacto da Corrente', levelReq: 1, summaryPt: 'Find Familiar sem slot com formas especiais (Imp, Pseudodragon, Quasit, etc.).' },
  { id: 'pact_of_the_tome', nameEn: 'Pact of the Tome', namePt: 'Pacto do Tomo', levelReq: 1, summaryPt: 'Livro das Sombras com 3 truques e 2 rituais de nível 1.' },
  { id: 'repelling_blast', nameEn: 'Repelling Blast', namePt: 'Explosão Repulsiva', levelReq: 2, prereq: 'Warlock cantrip that deals damage', repeatable: true, summaryPt: 'Empurra alvo Grande ou menor até 10 ft ao acertar.' },
  { id: 'thirsting_blade', nameEn: 'Thirsting Blade', namePt: 'Lâmina Sedenta', levelReq: 5, prereq: 'Pact of the Blade', summaryPt: 'Concede Extra Attack com a arma do pacto.' },
  { id: 'visions_of_distant_realms', nameEn: 'Visions of Distant Realms', namePt: 'Visões de Reinos Distantes', levelReq: 9, summaryPt: 'Conjura Arcane Eye sem gastar slot.' },
  { id: 'whispers_of_the_grave', nameEn: 'Whispers of the Grave', namePt: 'Sussurros da Tumba', levelReq: 7, summaryPt: 'Conjura Speak with Dead sem gastar slot.' },
  { id: 'witch_sight', nameEn: 'Witch Sight', namePt: 'Visão de Bruxa', levelReq: 15, summaryPt: 'Truesight com alcance de 30 ft.' },
] as const;

/** Wizard Spellbook copying cost (SRD 5.2 p. 77): 2 hours and 50 GP per spell level. */
export function computeSpellbookCopyCost(spellLevel: number, isMatchingSchool = false): { hours: number; goldCost: number } {
  const lv = Math.max(1, Math.trunc(spellLevel));
  const factor = isMatchingSchool ? 0.5 : 1; // Evoker Savant halves time & cost for Evocation
  return {
    hours: Math.max(1, Math.floor(lv * 2 * factor)),
    goldCost: Math.max(1, Math.floor(lv * 50 * factor)),
  };
}

/** All 12 Official SRD 5.2 Classes & 12 Subclasses (pp. 28-82). */
export const SRD_CLASSES: readonly SrdClassDef[] = [
  {
    id: 'barbarian', nameEn: 'Barbarian', namePt: 'Bárbaro', hitDie: 12,
    primaryAbilities: ['STR'], savingThrows: ['STR', 'CON'], skillCount: 2,
    skillChoices: ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'],
    weapons: 'Simple and Martial weapons', armorTraining: 'Light and Medium armor and Shields',
    startingEquipmentA: "Greataxe, 4 Handaxes, Explorer's Pack, 15 GP", startingGoldB: 75,
    spellcastingAbility: null, isFullCaster: false, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'path_of_the_berserker', classId: 'barbarian', nameEn: 'Path of the Berserker', namePt: 'Caminho do Berserker',
      featuresByLevel: { 3: ['Frenzy'], 6: ['Mindless Rage'], 10: ['Retaliation'], 14: ['Intimidating Presence'] },
    },
    levels: makeLevels({
      1: ['Rage', 'Unarmored Defense', 'Weapon Mastery'], 2: ['Danger Sense', 'Reckless Attack'],
      3: ['Barbarian Subclass', 'Primal Knowledge'], 4: ['Ability Score Improvement'],
      5: ['Extra Attack', 'Fast Movement'], 6: ['Subclass Feature'], 7: ['Feral Instinct', 'Instinctive Pounce'],
      8: ['Ability Score Improvement'], 9: ['Brutal Strike'], 10: ['Subclass Feature'],
      11: ['Relentless Rage'], 12: ['Ability Score Improvement'], 13: ['Improved Brutal Strike'],
      14: ['Subclass Feature'], 15: ['Persistent Rage'], 16: ['Ability Score Improvement'],
      17: ['Improved Brutal Strike'], 18: ['Indomitable Might'], 19: ['Epic Boon'], 20: ['Primal Champion'],
    }, {
      dataFn: (lv) => ({
        rages: lv === 20 ? 'Unlimited' : lv >= 17 ? 6 : lv >= 12 ? 5 : lv >= 6 ? 4 : lv >= 3 ? 3 : 2,
        rageDamage: lv >= 16 ? 4 : lv >= 9 ? 3 : 2,
        weaponMasteries: lv >= 10 ? 4 : lv >= 4 ? 3 : 2,
      }),
    }),
  },
  {
    id: 'bard', nameEn: 'Bard', namePt: 'Bardo', hitDie: 8,
    primaryAbilities: ['CHA'], savingThrows: ['DEX', 'CHA'], skillCount: 3,
    skillChoices: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'perception', 'performance', 'persuasion', 'sleight_of_hand', 'stealth'],
    weapons: 'Simple weapons', armorTraining: 'Light armor',
    startingEquipmentA: "Leather Armor, 2 Daggers, Musical Instrument, Entertainer's Pack, 19 GP", startingGoldB: 90,
    spellcastingAbility: 'CHA', isFullCaster: true, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'college_of_lore', classId: 'bard', nameEn: 'College of Lore', namePt: 'Colégio do Conhecimento',
      featuresByLevel: { 3: ['Bonus Proficiencies', 'Cutting Words'], 6: ['Magical Discoveries'], 14: ['Peerless Skill'] },
    },
    levels: makeLevels({
      1: ['Bardic Inspiration', 'Spellcasting'], 2: ['Expertise', 'Jack of All Trades'], 3: ['Bard Subclass'],
      4: ['Ability Score Improvement'], 5: ['Font of Inspiration'], 6: ['Subclass Feature'],
      7: ['Countercharm'], 8: ['Ability Score Improvement'], 9: ['Expertise'], 10: ['Magical Secrets'],
      11: [], 12: ['Ability Score Improvement'], 13: [], 14: ['Subclass Feature'], 15: [],
      16: ['Ability Score Improvement'], 17: [], 18: ['Superior Inspiration'], 19: ['Epic Boon'], 20: ['Words of Creation'],
    }, {
      slots: FULL_SLOTS,
      cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      dataFn: (lv) => ({ bardicDie: lv >= 15 ? 'd12' : lv >= 10 ? 'd10' : lv >= 5 ? 'd8' : 'd6' }),
    }),
  },
  {
    id: 'cleric', nameEn: 'Cleric', namePt: 'Clérigo', hitDie: 8,
    primaryAbilities: ['WIS'], savingThrows: ['WIS', 'CHA'], skillCount: 2,
    skillChoices: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
    weapons: 'Simple weapons', armorTraining: 'Light and Medium armor and Shields',
    startingEquipmentA: "Chain Shirt, Shield, Mace, Holy Symbol, Priest's Pack, 7 GP", startingGoldB: 110,
    spellcastingAbility: 'WIS', isFullCaster: true, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'life_domain', classId: 'cleric', nameEn: 'Life Domain', namePt: 'Domínio da Vida',
      featuresByLevel: { 3: ['Disciple of Life', 'Life Domain Spells', 'Preserve Life'], 6: ['Blessed Healer'], 17: ['Supreme Healing'] },
    },
    levels: makeLevels({
      1: ['Spellcasting', 'Divine Order'], 2: ['Channel Divinity'], 3: ['Cleric Subclass'],
      4: ['Ability Score Improvement'], 5: ['Sear Undead'], 6: ['Subclass Feature'], 7: ['Blessed Strikes'],
      8: ['Ability Score Improvement'], 9: [], 10: ['Divine Intervention'], 11: [],
      12: ['Ability Score Improvement'], 13: [], 14: ['Improved Blessed Strikes'], 15: [],
      16: ['Ability Score Improvement'], 17: ['Subclass Feature'], 18: [], 19: ['Epic Boon'], 20: ['Greater Divine Intervention'],
    }, {
      slots: FULL_SLOTS,
      cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
      prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      dataFn: (lv) => ({ channelDivinity: lv >= 18 ? 4 : lv >= 6 ? 3 : lv >= 2 ? 2 : 0 }),
    }),
  },
  {
    id: 'druid', nameEn: 'Druid', namePt: 'Druida', hitDie: 8,
    primaryAbilities: ['WIS'], savingThrows: ['INT', 'WIS'], skillCount: 2,
    skillChoices: ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'],
    weapons: 'Simple weapons', armorTraining: 'Light armor and Shields',
    startingEquipmentA: "Leather Armor, Shield, Sickle, Druidic Focus, Explorer's Pack, Herbalism Kit, 9 GP", startingGoldB: 50,
    spellcastingAbility: 'WIS', isFullCaster: true, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'circle_of_the_land', classId: 'druid', nameEn: 'Circle of the Land', namePt: 'Círculo da Terra',
      featuresByLevel: { 3: ['Circle of the Land Spells', "Land's Aid"], 6: ['Natural Recovery'], 10: ["Nature's Ward"], 14: ["Nature's Sanctuary"] },
    },
    levels: makeLevels({
      1: ['Spellcasting', 'Druidic', 'Primal Order'], 2: ['Wild Shape', 'Wild Companion'], 3: ['Druid Subclass'],
      4: ['Ability Score Improvement'], 5: ['Wild Resurgence'], 6: ['Subclass Feature'], 7: ['Elemental Fury'],
      8: ['Ability Score Improvement'], 9: [], 10: ['Subclass Feature'], 11: [],
      12: ['Ability Score Improvement'], 13: [], 14: ['Subclass Feature'], 15: ['Improved Elemental Fury'],
      16: ['Ability Score Improvement'], 17: [], 18: ['Beast Spells'], 19: ['Epic Boon'], 20: ['Archdruid'],
    }, {
      slots: FULL_SLOTS,
      cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      dataFn: (lv) => ({ wildShapeUses: lv >= 17 ? 4 : lv >= 6 ? 3 : lv >= 2 ? 2 : 0 }),
    }),
  },
  {
    id: 'fighter', nameEn: 'Fighter', namePt: 'Guerreiro', hitDie: 10,
    primaryAbilities: ['STR', 'DEX'], savingThrows: ['STR', 'CON'], skillCount: 2,
    skillChoices: ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'],
    weapons: 'Simple and Martial weapons', armorTraining: 'Light, Medium, and Heavy armor and Shields',
    startingEquipmentA: "Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer's Pack, 4 GP", startingGoldB: 155,
    spellcastingAbility: null, isFullCaster: false, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'champion', classId: 'fighter', nameEn: 'Champion', namePt: 'Campeão',
      featuresByLevel: { 3: ['Improved Critical', 'Remarkable Athlete'], 7: ['Additional Fighting Style'], 10: ['Heroic Warrior'], 15: ['Superior Critical'], 18: ['Survivor (Heroic Rally)'] },
    },
    levels: makeLevels({
      1: ['Fighting Style', 'Second Wind', 'Weapon Mastery'], 2: ['Action Surge', 'Tactical Mind'],
      3: ['Fighter Subclass'], 4: ['Ability Score Improvement'], 5: ['Extra Attack', 'Tactical Shift'],
      6: ['Ability Score Improvement'], 7: ['Subclass Feature'], 8: ['Ability Score Improvement'],
      9: ['Indomitable', 'Tactical Master'], 10: ['Subclass Feature'], 11: ['Two Extra Attacks'],
      12: ['Ability Score Improvement'], 13: ['Indomitable (2 uses)', 'Studied Attacks'],
      14: ['Ability Score Improvement'], 15: ['Subclass Feature'], 16: ['Ability Score Improvement'],
      17: ['Action Surge (2 uses)', 'Indomitable (3 uses)'], 18: ['Subclass Feature'],
      19: ['Epic Boon'], 20: ['Three Extra Attacks'],
    }, {
      dataFn: (lv) => ({
        secondWind: lv >= 10 ? 4 : lv >= 4 ? 3 : 2,
        weaponMasteries: lv >= 16 ? 6 : lv >= 10 ? 5 : lv >= 4 ? 4 : 3,
      }),
    }),
  },
  {
    id: 'monk', nameEn: 'Monk', namePt: 'Monge', hitDie: 8,
    primaryAbilities: ['DEX', 'WIS'], savingThrows: ['STR', 'DEX'], skillCount: 2,
    skillChoices: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'],
    weapons: 'Simple weapons and Martial weapons with Light property', armorTraining: 'None',
    startingEquipmentA: "Spear, 5 Daggers, Artisan's Tools or Musical Instrument, Explorer's Pack, 11 GP", startingGoldB: 50,
    spellcastingAbility: null, isFullCaster: false, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'warrior_of_the_open_hand', classId: 'monk', nameEn: 'Warrior of the Open Hand', namePt: 'Guerreiro da Mão Aberta',
      featuresByLevel: { 3: ['Open Hand Technique'], 6: ['Wholeness of Body'], 11: ['Fleet Step'], 17: ['Quivering Palm'] },
    },
    levels: makeLevels({
      1: ['Martial Arts', 'Unarmored Defense'], 2: ["Monk's Focus", 'Unarmored Movement', 'Uncanny Metabolism'],
      3: ['Deflect Attacks', 'Monk Subclass'], 4: ['Ability Score Improvement', 'Slow Fall'],
      5: ['Extra Attack', 'Stunning Strike'], 6: ['Empowered Strikes', 'Subclass Feature'],
      7: ['Evasion'], 8: ['Ability Score Improvement'], 9: ['Acrobatic Movement'],
      10: ['Heightened Focus', 'Self-Restoration'], 11: ['Subclass Feature'], 12: ['Ability Score Improvement'],
      13: ['Deflect Energy'], 14: ['Disciplined Survivor'], 15: ['Perfect Focus'],
      16: ['Ability Score Improvement'], 17: ['Subclass Feature'], 18: ['Superior Defense'],
      19: ['Epic Boon'], 20: ['Body and Mind'],
    }, {
      dataFn: (lv) => ({
        martialArtsDie: lv >= 17 ? 'd12' : lv >= 11 ? 'd10' : lv >= 5 ? 'd8' : 'd6',
        focusPoints: lv >= 2 ? lv : 0,
      }),
    }),
  },
  {
    id: 'paladin', nameEn: 'Paladin', namePt: 'Paladino', hitDie: 10,
    primaryAbilities: ['STR', 'CHA'], savingThrows: ['WIS', 'CHA'], skillCount: 2,
    skillChoices: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'],
    weapons: 'Simple and Martial weapons', armorTraining: 'Light, Medium, and Heavy armor and Shields',
    startingEquipmentA: "Chain Mail, Shield, Longsword, 6 Javelins, Holy Symbol, Priest's Pack, 9 GP", startingGoldB: 150,
    spellcastingAbility: 'CHA', isFullCaster: false, isHalfCaster: true, isPactCaster: false,
    subclass: {
      id: 'oath_of_devotion', classId: 'paladin', nameEn: 'Oath of Devotion', namePt: 'Juramento de Devoção',
      featuresByLevel: { 3: ['Oath of Devotion Spells', 'Sacred Weapon'], 7: ['Aura of Devotion'], 15: ['Smite of Protection'], 20: ['Holy Nimbus'] },
    },
    levels: makeLevels({
      1: ['Lay on Hands', 'Spellcasting', 'Weapon Mastery'], 2: ['Fighting Style', "Paladin's Smite"],
      3: ['Channel Divinity', 'Paladin Subclass'], 4: ['Ability Score Improvement'],
      5: ['Extra Attack', 'Faithful Steed'], 6: ['Aura of Protection'], 7: ['Subclass Feature'],
      8: ['Ability Score Improvement'], 9: ['Abjure Foes'], 10: ['Aura of Courage'],
      11: ['Radiant Strikes'], 12: ['Ability Score Improvement'], 13: [],
      14: ['Restoring Touch'], 15: ['Subclass Feature'], 16: ['Ability Score Improvement'],
      17: [], 18: ['Aura Expansion'], 19: ['Epic Boon'], 20: ['Subclass Feature'],
    }, {
      slots: HALF_SLOTS,
      prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
      dataFn: (lv) => ({ channelDivinity: lv >= 11 ? 3 : lv >= 3 ? 2 : 0 }),
    }),
  },
  {
    id: 'ranger', nameEn: 'Ranger', namePt: 'Patrulheiro', hitDie: 10,
    primaryAbilities: ['DEX', 'WIS'], savingThrows: ['STR', 'DEX'], skillCount: 3,
    skillChoices: ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'],
    weapons: 'Simple and Martial weapons', armorTraining: 'Light and Medium armor and Shields',
    startingEquipmentA: "Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Druidic Focus, Explorer's Pack, 7 GP", startingGoldB: 150,
    spellcastingAbility: 'WIS', isFullCaster: false, isHalfCaster: true, isPactCaster: false,
    subclass: {
      id: 'hunter', classId: 'ranger', nameEn: 'Hunter', namePt: 'Caçador',
      featuresByLevel: { 3: ["Hunter's Lore", "Hunter's Prey"], 7: ['Defensive Tactics'], 11: ["Superior Hunter's Prey"], 15: ["Superior Hunter's Defense"] },
    },
    levels: makeLevels({
      1: ['Spellcasting', 'Favored Enemy', 'Weapon Mastery'], 2: ['Deft Explorer', 'Fighting Style'],
      3: ['Ranger Subclass'], 4: ['Ability Score Improvement'], 5: ['Extra Attack'],
      6: ['Roving'], 7: ['Subclass Feature'], 8: ['Ability Score Improvement'],
      9: ['Expertise'], 10: ['Tireless'], 11: ['Subclass Feature'], 12: ['Ability Score Improvement'],
      13: ['Relentless Hunter'], 14: ["Nature's Veil"], 15: ['Subclass Feature'],
      16: ['Ability Score Improvement'], 17: ['Precise Hunter'], 18: ['Feral Senses'],
      19: ['Epic Boon'], 20: ['Foe Slayer'],
    }, {
      slots: HALF_SLOTS,
      prepared: [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15],
      dataFn: (lv) => ({ favoredEnemyUses: lv >= 17 ? 6 : lv >= 13 ? 5 : lv >= 9 ? 4 : lv >= 5 ? 3 : 2 }),
    }),
  },
  {
    id: 'rogue', nameEn: 'Rogue', namePt: 'Ladino', hitDie: 8,
    primaryAbilities: ['DEX'], savingThrows: ['DEX', 'INT'], skillCount: 4,
    skillChoices: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight_of_hand', 'stealth'],
    weapons: 'Simple weapons and Martial weapons with Finesse or Light', armorTraining: 'Light armor',
    startingEquipmentA: "Leather Armor, 2 Daggers, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves' Tools, Burglar's Pack, 8 GP", startingGoldB: 100,
    spellcastingAbility: null, isFullCaster: false, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'thief', classId: 'rogue', nameEn: 'Thief', namePt: 'Ladrão',
      featuresByLevel: { 3: ['Fast Hands', 'Second-Story Work'], 9: ['Supreme Sneak'], 13: ['Use Magic Device (+1 Attunement)'], 17: ["Thief's Reflexes"] },
    },
    levels: makeLevels({
      1: ['Expertise', 'Sneak Attack', "Thieves' Cant", 'Weapon Mastery'], 2: ['Cunning Action'],
      3: ['Rogue Subclass', 'Steady Aim'], 4: ['Ability Score Improvement'],
      5: ['Cunning Strike', 'Uncanny Dodge'], 6: ['Expertise'], 7: ['Evasion', 'Reliable Talent'],
      8: ['Ability Score Improvement'], 9: ['Subclass Feature'], 10: ['Ability Score Improvement'],
      11: ['Improved Cunning Strike'], 12: ['Ability Score Improvement'], 13: ['Subclass Feature'],
      14: ['Devious Strikes'], 15: ['Slippery Mind'], 16: ['Ability Score Improvement'],
      17: ['Subclass Feature'], 18: ['Elusive'], 19: ['Epic Boon'], 20: ['Stroke of Luck'],
    }, {
      dataFn: (lv) => ({ sneakAttackDice: `${Math.ceil(lv / 2)}d6` }),
    }),
  },
  {
    id: 'sorcerer', nameEn: 'Sorcerer', namePt: 'Feiticeiro', hitDie: 6,
    primaryAbilities: ['CHA'], savingThrows: ['CON', 'CHA'], skillCount: 2,
    skillChoices: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'],
    weapons: 'Simple weapons', armorTraining: 'None',
    startingEquipmentA: "Spear, 2 Daggers, Arcane Focus, Dungeoneer's Pack, 28 GP", startingGoldB: 50,
    spellcastingAbility: 'CHA', isFullCaster: true, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'draconic_sorcery', classId: 'sorcerer', nameEn: 'Draconic Sorcery', namePt: 'Feitiçaria Dracônica',
      featuresByLevel: { 3: ['Draconic Resilience', 'Draconic Spells'], 6: ['Elemental Affinity'], 14: ['Dragon Wings'], 18: ['Dragon Companion'] },
    },
    levels: makeLevels({
      1: ['Spellcasting', 'Innate Sorcery'], 2: ['Font of Magic', 'Metamagic'], 3: ['Sorcerer Subclass'],
      4: ['Ability Score Improvement'], 5: ['Sorcerous Restoration'], 6: ['Subclass Feature'],
      7: ['Sorcery Incarnate'], 8: ['Ability Score Improvement'], 9: [], 10: ['Metamagic'],
      11: [], 12: ['Ability Score Improvement'], 13: [], 14: ['Subclass Feature'], 15: [],
      16: ['Ability Score Improvement'], 17: ['Metamagic'], 18: ['Subclass Feature'], 19: ['Epic Boon'], 20: ['Arcane Apotheosis'],
    }, {
      slots: FULL_SLOTS,
      cantrips: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
      prepared: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      dataFn: (lv) => ({ sorceryPoints: lv >= 2 ? lv : 0 }),
    }),
  },
  {
    id: 'warlock', nameEn: 'Warlock', namePt: 'Bruxo', hitDie: 8,
    primaryAbilities: ['CHA'], savingThrows: ['WIS', 'CHA'], skillCount: 2,
    skillChoices: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'],
    weapons: 'Simple weapons', armorTraining: 'Light armor',
    startingEquipmentA: "Leather Armor, Sickle, 2 Daggers, Arcane Focus, Book, Scholar's Pack, 15 GP", startingGoldB: 100,
    spellcastingAbility: 'CHA', isFullCaster: false, isHalfCaster: false, isPactCaster: true,
    subclass: {
      id: 'fiend_patron', classId: 'warlock', nameEn: 'Fiend Patron', namePt: 'Patrono Ínfero',
      featuresByLevel: { 3: ["Dark One's Blessing", 'Fiend Spells'], 6: ["Dark One's Own Luck"], 10: ['Fiendish Resilience'], 14: ['Hurl Through Hell'] },
    },
    levels: makeLevels({
      1: ['Eldritch Invocations', 'Pact Magic'], 2: ['Magical Cunning'], 3: ['Warlock Subclass'],
      4: ['Ability Score Improvement'], 5: [], 6: ['Subclass Feature'], 7: [],
      8: ['Ability Score Improvement'], 9: ['Contact Patron'], 10: ['Subclass Feature'],
      11: ['Mystic Arcanum (Level 6)'], 12: ['Ability Score Improvement'], 13: ['Mystic Arcanum (Level 7)'],
      14: ['Subclass Feature'], 15: ['Mystic Arcanum (Level 8)'], 16: ['Ability Score Improvement'],
      17: ['Mystic Arcanum (Level 9)'], 18: [], 19: ['Epic Boon'], 20: ['Eldritch Master'],
    }, {
      cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      prepared: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
      dataFn: (lv) => ({
        pactSlots: lv >= 17 ? 4 : lv >= 11 ? 3 : lv >= 2 ? 2 : 1,
        pactSlotLevel: lv >= 9 ? 5 : lv >= 7 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : 1,
        invocations: lv >= 18 ? 10 : lv >= 15 ? 9 : lv >= 12 ? 8 : lv >= 9 ? 7 : lv >= 7 ? 6 : lv >= 5 ? 5 : lv >= 2 ? 3 : 1,
      }),
    }),
  },
  {
    id: 'wizard', nameEn: 'Wizard', namePt: 'Mago', hitDie: 6,
    primaryAbilities: ['INT'], savingThrows: ['INT', 'WIS'], skillCount: 2,
    skillChoices: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'],
    weapons: 'Simple weapons', armorTraining: 'None',
    startingEquipmentA: "2 Daggers, Arcane Focus, Robe, Spellbook, Scholar's Pack, 5 GP", startingGoldB: 55,
    spellcastingAbility: 'INT', isFullCaster: true, isHalfCaster: false, isPactCaster: false,
    subclass: {
      id: 'evoker', classId: 'wizard', nameEn: 'Evoker', namePt: 'Evocador',
      featuresByLevel: { 3: ['Evocation Savant', 'Potent Cantrip'], 6: ['Sculpt Spells'], 10: ['Empowered Evocation'], 14: ['Overchannel'] },
    },
    levels: makeLevels({
      1: ['Spellcasting', 'Ritual Adept', 'Arcane Recovery'], 2: ['Scholar'], 3: ['Wizard Subclass'],
      4: ['Ability Score Improvement'], 5: ['Memorize Spell'], 6: ['Subclass Feature'], 7: [],
      8: ['Ability Score Improvement'], 9: [], 10: ['Subclass Feature'], 11: [],
      12: ['Ability Score Improvement'], 13: [], 14: ['Subclass Feature'], 15: [],
      16: ['Ability Score Improvement'], 17: [], 18: ['Spell Mastery'], 19: ['Epic Boon'], 20: ['Signature Spells'],
    }, {
      slots: FULL_SLOTS,
      cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
      prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
    }),
  },
] as const;

export function getClassById(id: SrdClassId): SrdClassDef | undefined {
  return SRD_CLASSES.find((c) => c.id === id);
}
