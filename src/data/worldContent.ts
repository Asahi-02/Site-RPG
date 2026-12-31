import type {
  BountyContract,
  Companion,
  FactionState,
  MountDef,
  PetDef,
  ReadableBook,
  VisualPuzzle,
} from '../types/expansion';

export const RECRUITABLE_COMPANIONS: Companion[] = [
  {
    id: 'comp_bram',
    name: 'Bram Escudo-de-Ferro',
    role: 'Escudeiro Leal',
    portraitId: 'knight',
    hp: 16,
    maxHp: 16,
    ac: 15,
    atkBonus: 3,
    damageDice: 'd8',
    affinity: 50,
    behavior: 'proteger',
    recruited: false,
    downed: false,
    comboTag: 'Flanqueio',
    bio: 'Antigo soldado da Guarda Real que jurou proteger viajantes honestos.',
    inventory: ['Poção de Cura Simples'],
  },
  {
    id: 'comp_lira',
    name: 'Lira Voz-de-Prata',
    role: 'Curandeira & Barda',
    portraitId: 'bard',
    hp: 12,
    maxHp: 12,
    ac: 13,
    atkBonus: 2,
    damageDice: 'd6',
    affinity: 50,
    behavior: 'apoio',
    recruited: false,
    downed: false,
    comboTag: 'Inspiração',
    bio: 'Menestrel que conhece atalhos secretos e cânticos restauradores.',
    inventory: ['Antídoto Herbal'],
  },
  {
    id: 'comp_soren',
    name: 'Soren Olho-Sombrio',
    role: 'Batedor das Matas',
    portraitId: 'rogue',
    hp: 13,
    maxHp: 13,
    ac: 14,
    atkBonus: 4,
    damageDice: 'd6',
    affinity: 45,
    behavior: 'agressivo',
    recruited: false,
    downed: false,
    comboTag: 'Veneno',
    bio: 'Rastreador silencioso que sempre encontra armadilhas antes do grupo.',
    inventory: ['Flechas de Caça'],
  },
];

export const PET_CATALOG: PetDef[] = [
  {
    id: 'pet_crow',
    name: 'Corvo Vigia',
    type: 'corvo',
    bonusLabel: '+2 Percepção',
    desc: 'Explora adiante e reduz chance de emboscada noturna.',
  },
  {
    id: 'pet_wolf',
    name: 'Lobo Jovem',
    type: 'lobo',
    bonusLabel: '+2 Sobrevivência',
    desc: 'Auxilia no rastreamento de feras e tesouros ocultos.',
  },
  {
    id: 'pet_cat',
    name: 'Gato Arcano',
    type: 'gato_arcano',
    bonusLabel: '+2 Arcanismo',
    desc: 'Detecta relíquias amaldiçoadas e passagens mágicas.',
  },
];

export const MOUNT_CATALOG: MountDef[] = [
  {
    id: 'mount_horse',
    name: 'Cavalo de Viagem',
    speedBonus: '-30% tempo de viagem',
    bagBonus: 2,
    costGold: 55,
    desc: 'Montaria confiável nas estradas de Valedor.',
  },
  {
    id: 'mount_pony',
    name: 'Pônei de Carga',
    speedBonus: '-15% tempo de viagem',
    bagBonus: 4,
    costGold: 45,
    desc: 'Carrega mantimentos extras e minérios pesados.',
  },
  {
    id: 'mount_wolf',
    name: 'Lobo das Neves',
    speedBonus: '-40% tempo de viagem',
    bagBonus: 3,
    costGold: 120,
    desc: 'Rápido em terreno hostil e intimidador contra bandidos.',
  },
];

export const INITIAL_FACTIONS: FactionState[] = [
  { id: 'guarda', name: 'Guarda Real', reputation: 10, perkLabel: 'Acesso a mapas oficiais' },
  { id: 'guilda', name: 'Guilda dos Mercadores', reputation: 15, perkLabel: 'Descontos de 5%–15%' },
  { id: 'arcano', name: 'Círculo Arcano', reputation: 5, perkLabel: 'Runas e identificação' },
  { id: 'sombras', name: 'Irmandade das Sombras', reputation: 0, perkLabel: 'Mercado Negro' },
];

export const INITIAL_CONTRACTS: BountyContract[] = [
  {
    id: 'bounty_bandits',
    title: 'Limpar a Ponte Velha',
    target: 'Derrote 2 inimigos na Estrada Real',
    rewardGold: 35,
    rewardXp: 70,
    factionId: 'guarda',
    status: 'disponivel',
  },
  {
    id: 'bounty_relic',
    title: 'Selo Roubado da Guilda',
    target: 'Recupere uma relíquia Rara ou superior',
    rewardGold: 55,
    rewardXp: 90,
    factionId: 'guilda',
    status: 'disponivel',
  },
  {
    id: 'bounty_shadows',
    title: 'Recado Sem Assinatura',
    target: 'Converse com 2 NPCs ou conclua 1 Skill Challenge',
    rewardGold: 45,
    rewardXp: 80,
    factionId: 'sombras',
    status: 'disponivel',
  },
];

export const READABLE_BOOKS: ReadableBook[] = [
  {
    id: 'book_valedor',
    title: 'Carta do Capitão da Ponte',
    author: 'Guarnição Real',
    content:
      'Aos viajantes que seguirem para a Torre do Vigia: as luzes azuis não são tochas comuns. Levem aço prateado e jamais acampem sem deixar um vigia de olhos abertos.',
  },
  {
    id: 'book_eclipse',
    title: 'Fragmento do Eclipse',
    author: 'Astrônomo Varen',
    content:
      'Quando três grandes feitos forem selados em sangue e ouro, o portal para o Abismo do Eclipse se abrirá no topo da Cidadela. Apenas os dignos empunharão o Ouro Celestial.',
  },
];

export const TAVERN_RUMORS = [
  'Dizem que o ferreiro esconde um molde de espada rúnica nos fundos da forja.',
  'Na noite sem lua, o Mercado Negro oferece relíquias que nenhum nobre ousa nomear.',
  'Quem vencer 3 cenários desperta o caminho proibido para o Abismo do Eclipse.',
  'Um barril de óleo perto de uma flecha incendiária encerra uma emboscada inteira.',
];

export const SAMPLE_PUZZLE: VisualPuzzle = {
  id: 'puzzle_runes_1',
  title: 'Altar das Três Runas',
  hint: 'Alinhe na ordem da jornada: Aurora (☀) → Espada (⚔) → Lua (🌙).',
  symbols: ['🌙', '☀', '⚔'],
  solution: [1, 2, 0],
  solved: false,
};

export const ENDING_DESCRIPTIONS: Record<string, { label: string; desc: string }> = {
  heroico: { label: 'Final Heróico', desc: 'Você triunfou com honra e se tornou lenda entre o povo.' },
  astuto: { label: 'Final Astuto', desc: 'Sua mente afiada superou o perigo sem derramar sangue à toa.' },
  sombrio: { label: 'Final Sombrio', desc: 'A vitória cobrou um preço alto e o poder oculto agora o acompanha.' },
  tragico: { label: 'Final Trágico', desc: 'Sua jornada terminou nas sombras, inspirando futuros heróis.' },
};
