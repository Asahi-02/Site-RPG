import type { AchievementDef } from '../types/expansion';

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  { id: 'first_blood', name: 'Primeiro Sangue', desc: 'Derrote seu primeiro inimigo.', category: 'combate', target: 1, titleReward: 'o Bravo' },
  { id: 'slayer_10', name: 'Flagelo dos Monstros', desc: 'Derrote 10 inimigos no total.', category: 'combate', target: 10 },
  { id: 'slayer_25', name: 'Lâmina Implacável', desc: 'Derrote 25 inimigos no total.', category: 'combate', target: 25, titleReward: 'o Implacável' },
  { id: 'boss_first', name: 'Matador de Chefes', desc: 'Derrote um chefe de cenário.', category: 'combate', target: 1, frameUnlock: 'prata' },
  { id: 'boss_3', name: 'Terror dos Tiramos', desc: 'Derrote 3 chefes.', category: 'combate', target: 3, titleReward: 'o Matador de Dragões' },
  { id: 'flank_master', name: 'Mestre do Flanqueio', desc: 'Realize um ataque flanqueado na arena.', category: 'combate', target: 1 },
  { id: 'combo_element', name: 'Alquimista Tático', desc: 'Ative um combo elemental no tabuleiro.', category: 'combate', target: 1 },
  { id: 'crit_kill', name: 'Golpe Fulminante', desc: 'Cause um acerto crítico em combate.', category: 'combate', target: 1 },

  { id: 'first_quest', name: 'Cronista Iniciante', desc: 'Conclua sua primeira missão.', category: 'exploracao', target: 1 },
  { id: 'win_road', name: 'Herói de Valedor', desc: 'Conclua Estrada Real de Valedor.', category: 'exploracao', target: 1, skinUnlock: 'steel' },
  { id: 'win_tavern', name: 'Sombra da Estalagem', desc: 'Conclua Taverna da Névoa Rubra.', category: 'exploracao', target: 1, skinUnlock: 'ivory' },
  { id: 'win_port', name: 'Corsário da Liberdade', desc: 'Conclua Porto dos Corsários.', category: 'exploracao', target: 1, skinUnlock: 'emerald' },
  { id: 'win_citadel', name: 'Olhar das Estrelas', desc: 'Conclua A Cidadela Sem Estrelas.', category: 'exploracao', target: 1, skinUnlock: 'arcane', frameUnlock: 'runas_elficas' },
  { id: 'win_catacombs', name: 'Quebrador de Criptas', desc: 'Conclua Catacumbas do Rei Sem Coroa.', category: 'exploracao', target: 1, skinUnlock: 'bone' },
  { id: 'win_dragon', name: 'Ladrão do Wyrm', desc: 'Conclua O Tesouro de Ignis.', category: 'exploracao', target: 1, skinUnlock: 'ruby', frameUnlock: 'ouro_draconico' },
  { id: 'win_eclipse', name: 'Soberano do Eclipse', desc: 'Conclua o Endgame Abismo do Eclipse.', category: 'exploracao', target: 1, skinUnlock: 'celestial', titleReward: 'o Celestial' },

  { id: 'level_3', name: 'Veterano', desc: 'Alcance o Nível 3 com um herói.', category: 'heroi', target: 3 },
  { id: 'level_5', name: 'Campeão do Reino', desc: 'Alcance o Nível 5.', category: 'heroi', target: 5 },
  { id: 'craft_first', name: 'Mão na Forja', desc: 'Forje ou prepare um item na bancada.', category: 'heroi', target: 1 },
  { id: 'rich_100', name: 'Bolso Cheio', desc: 'Acumule 100 PO em ouro.', category: 'heroi', target: 100 },
  { id: 'rich_500', name: 'Magnata da Estrada', desc: 'Acumule 500 PO ao longo da conta.', category: 'heroi', target: 500, titleReward: 'o Dourado' },
  { id: 'companion_join', name: 'Espadas Irmãs', desc: 'Recrute um companheiro.', category: 'heroi', target: 1 },
  { id: 'camp_cook', name: 'Chef da Fogueira', desc: 'Cozinhe uma refeição no acampamento.', category: 'heroi', target: 1 },
  { id: 'skill_tree_3', name: 'Discípulo da Ordem', desc: 'Desbloqueie 3 talentos na Class Tree.', category: 'heroi', target: 3 },

  { id: 'roll_10', name: 'Aprendiz da Sorte', desc: 'Role 10 dados D20.', category: 'dados', target: 10 },
  { id: 'roll_50', name: 'Mestre dos Dados', desc: 'Role 50 dados D20.', category: 'dados', target: 50 },
  { id: 'crit_1', name: 'Estrela Dourada', desc: 'Role seu primeiro 20 natural.', category: 'dados', target: 1 },
  { id: 'crit_5', name: 'Abençoado pelo Destino', desc: 'Role 5 vezes 20 natural.', category: 'dados', target: 5, skinUnlock: 'luckyGold' },

  { id: 'fumble_3', name: 'Destino Partido', desc: 'Sobreviva a 3 falhas críticas (1 natural).', category: 'segredo', target: 3, skinUnlock: 'shattered' },
  { id: 'tavern_win', name: 'Rei dos Dados', desc: 'Vença uma aposta nos Dados do Rei.', category: 'segredo', target: 1 },
  { id: 'puzzle_solved', name: 'Mente Rúnica', desc: 'Resolva um enigma visual.', category: 'segredo', target: 1 },
  { id: 'nightmare_win', name: 'Imortal', desc: 'Conclua qualquer cenário no modo Pesadelo.', category: 'segredo', target: 1, titleReward: 'o Imortal' },
];

export const GLOSSARY_TERMS: Record<string, string> = {
  CA: 'Classe de Armadura: quanto maior, mais difícil para inimigos acertarem você.',
  CD: 'Classe de Dificuldade: valor que seu dado + bônus precisa atingir para ter sucesso.',
  PV: 'Pontos de Vida: sua vitalidade. Ao chegar em 0, você entra em Testes contra a Morte.',
  ATQ: 'Bônus de Ataque: somado ao seu D20 ao tentar acertar um inimigo.',
  AoE: 'Área de Efeito: habilidades que atingem várias casas do tabuleiro de uma só vez.',
  Vantagem: 'Você rola 2 dados D20 e fica com o MAIOR resultado.',
  Desvantagem: 'Você rola 2 dados D20 e fica com o MENOR resultado.',
  Flanqueio: 'Cercar um inimigo pelo lado oposto garante +2 ATQ ou Vantagem.',
};

export const TRANSITION_TIPS = [
  'Dica Tática: Empurre inimigos para óleo em chamas ou espinhos para dano bônus!',
  'Dica: Equipar uma Tocha amplia o raio de visão em masmorras escuras.',
  'Dica: Cada cenário concluído desbloqueia uma nova skin exclusiva de dado D20 3D.',
  'Dica: Atinja 3 cenários concluídos para abrir o Endgame Abismo do Eclipse.',
  'Dica: Pressione Ctrl+K a qualquer momento para abrir a Busca Global Rápida.',
  'Dica: Pechinche com o mercador usando Carisma para pagar até 25% menos.',
];

export const MANUAL_SECTIONS = {
  d20: {
    title: 'Como Funciona o D20',
    body: 'Quase todo desafio em Crônicas D20 soma: Dado D20 + Modificador do Atributo + Bônus de Proficiência (se tiver a perícia) + Bônus de Arma/Bênção. Um 20 natural é sempre Sucesso Crítico; um 1 natural é Falha Crítica.',
  },
  combate: {
    title: 'Combate Tático Top-Down',
    body: 'Na Arena 10×8, clique em casas azuis para se mover e em inimigos nas casas vermelhas para atacar. Usar árvores/pilares concede Meia Cobertura (+2 CA). Terreno Elevado dá +2 em ataques à distância. Flanquear concede vantagem tática!',
  },
  atributos: {
    title: 'Atributos & Perícias',
    body: 'FOR (corpo a corpo/Atletismo), DES (CA/arcos/Furtividade), CON (PV/descanso), INT (Arcanismo/investigação), SAB (Percepção/Sobrevivência) e CAR (Persuasão/barganha).',
  },
  equipamento: {
    title: 'Equipamentos, Conjuntos & Forja',
    body: 'Você possui 8 espaços equipáveis reativos ao seu Paper-Doll visual. Use o Ferreiro para forjar itens, aplicar Runas, desmontar sobras em materiais ou melhorar armas (+1/+2/+3).',
  },
  descanso: {
    title: 'Descanso, Acampamento & Morte',
    body: 'Descanso Curto recupera 1d6+CON PV. Descanso Longo no Acampamento permite cozinhar buffs, conversar com companheiros, treinar e cuidar dos equipamentos — atenção à vigia noturna! Se PV chegar a 0, role 3 sucessos antes de 3 falhas (CD 10).',
  },
};

export const CHANGELOG_ENTRIES = [
  {
    version: 'v3.0.0',
    date: 'Dez/2026',
    notes: [
      'Tabuleiro Tático Top-Down 10×8 com IA por papel, LoS, cobertura, combos elementais e chefes multifase.',
      'Estúdio Visual de Personagem (Paper-Doll em camadas SVG reativo ao equipamento) e exportação PNG.',
      'Class Tree interativa com 8 árvores, 16 subclasses e recurso único por classe.',
      'Meta-progressão de cenários (1★ a 7★ Endgame) com desbloqueio progressivo das skins de dado.',
      'Acampamento interativo, Companheiros, Mapa-Múndi com Fog of War, Hub de Cidade, Forja/Alquimia e PWA offline.',
    ],
  },
];
