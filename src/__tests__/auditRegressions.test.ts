import { describe, expect, it } from 'vitest';
import { getTalentPassiveBonuses } from '../data/classTrees';
import { BACKGROUNDS_55E, CLASSES_55E, computeStartingAc55e } from '../data/dnd55e';
import { computeEquipmentTotals, getItemProfile } from '../data/items';
import { createCampaignState, HERO_PRESETS } from '../data/presets';
import { ALL_SKILLS, calculatePointBuySpent, fitPointBuyStats } from '../data/rules';
import { buildClassArenaSkills } from '../components/tactical/TacticalArena';
import { applyXpGain } from '../hooks/useCampaignReducer';
import { generateLocalDMResponse } from '../engine/localDm';
import { migrateCampaignState } from '../engine/migrations';
import { createTacticalBattle } from '../engine/tacticalEngine';
import { classifyEnemyKind, resolveEnemyPortraitUrl, resolveHeroPortraitUrl } from '../utils/assets';

describe('Regressões da Auditoria Rigorosa (6 Agentes)', () => {
  it('mantém todas as 18 perícias oficiais do SRD 5.2', () => {
    expect(ALL_SKILLS).toHaveLength(18);
    expect(ALL_SKILLS).toContain('Atuação');
    expect(ALL_SKILLS).toContain('Prestidigitação');
    expect(ALL_SKILLS).toContain('Investigação');
    expect(ALL_SKILLS).toContain('Lidar com Animais');
  });

  it('garante que acessórios comuns não concedam CA indevida (MARINA-01)', () => {
    for (const name of ['Botas de Couro Simples', 'Capuz de Viagem', 'Luvas de Couro', 'Anel de Bronze Simples', 'Manto de Viajante']) {
      const profile = getItemProfile(name);
      expect(profile.ac, `Esperava ac=0 para ${name}`).toBe(0);
    }
    expect(getItemProfile('Armadura de Couro Simples').ac).toBeGreaterThan(0);
    expect(getItemProfile('Escudo de Madeira Simples').ac).toBeGreaterThan(0);
  });

  it('ajusta presets com Point Buy ilegal para no máximo 27 pts (MARINA-03)', () => {
    for (const preset of HERO_PRESETS) {
      const fitted = fitPointBuyStats(preset.stats);
      expect(calculatePointBuySpent(fitted)).toBeLessThanOrEqual(27);
      for (const val of Object.values(fitted)) {
        expect(val).toBeGreaterThanOrEqual(8);
        expect(val).toBeLessThanOrEqual(15);
      }
    }
  });

  it('remove Chuva de Flechas da barra de habilidades de Magos e Guerreiros (MARINA-08)', () => {
    const mageSkills = buildClassArenaSkills('Anão Mago');
    expect(mageSkills.map((s) => s.name)).not.toContain('Chuva de Flechas');
    expect(mageSkills.map((s) => s.name)).toContain('Raio Arcano');

    const warriorSkills = buildClassArenaSkills('Humano Guerreiro');
    expect(warriorSkills.map((s) => s.name)).not.toContain('Chuva de Flechas');
    expect(warriorSkills.map((s) => s.name)).toContain('Golpe Pesado');
  });

  it('evita emboscada forçada ao negociar/perguntar preços e varia narrações de fallback (RAFAEL-04 / RAFAEL-08)', () => {
    const baseState = createCampaignState('port', HERO_PRESETS[0], '');
    const shopReply = generateLocalDMResponse(baseState, 'Pergunto o preço das provisões ao mercador');
    expect(shopReply.enemyEncounter).toBeFalsy();
    expect(shopReply.skillCheck?.isCombat).toBeFalsy();

    const replies = new Set<string>();
    let current = baseState;
    for (let i = 0; i < 6; i += 1) {
      const res = generateLocalDMResponse(current, 'Observo o horizonte em silêncio');
      replies.add(res.narration);
      current = {
        ...current,
        messages: [
          ...current.messages,
          { id: `u-${i}`, role: 'player', text: 'Observo', timestamp: Date.now() },
          { id: `a-${i}`, role: 'dm', text: res.narration, timestamp: Date.now() },
        ],
      };
    }
    expect(replies.size).toBeGreaterThanOrEqual(3);
  });

  it('resolve retratos corretos por espécie, classe e arquétipo inimigo (HELENA-03 / HELENA-04)', () => {
    expect(resolveHeroPortraitUrl({ raceVisual: 'anao', archetype: 'Mago' })).toContain('hero-dwarf-mage.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'anao', archetype: 'Guerreiro' })).toContain('hero-dwarf-warrior.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'orc', archetype: 'Bárbaro' })).toContain('hero-orc-barbarian.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'draconato', archetype: 'Paladino' })).toContain('hero-dragonborn.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'tiefling', archetype: 'Bruxo' })).toContain('hero-tiefling.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'humano', archetype: 'Clérigo', portraitId: 'cleric' })).toContain('hero-cleric-bard.jpg');

    expect(resolveEnemyPortraitUrl('Bucaneiro do Porto')).toContain('enemy-corsair.jpg');
    expect(resolveEnemyPortraitUrl('Goblin Atirador')).toContain('enemy-archer.jpg');
    expect(resolveEnemyPortraitUrl('Esqueleto Guardião')).toContain('enemy-undead.jpg');
    expect(resolveEnemyPortraitUrl('Senhor das Sombras', true)).toContain('enemy-boss.jpg');
  });

  it('preserva activeTacticalBattle e hero.appearance.raceVisual na migração de save (DIEGO-01)', () => {
    const base = createCampaignState('general', HERO_PRESETS[0], '');
    const battle = createTacticalBattle(
      base.hero,
      {
        id: 'e-1',
        name: 'Batedor da Estrada',
        hp: 16,
        maxHp: 16,
        ac: 12,
        intent: 'Ataque',
        damageDice: 'd6',
        atkBonus: 2,
        xpReward: 40,
        goldReward: 15,
      },
      'road',
    );
    const saved = JSON.parse(
      JSON.stringify({
        ...base,
        hero: {
          ...base.hero,
          appearance: { ...(base.hero.appearance || {}), raceVisual: 'anao' },
        },
        activeTacticalBattle: battle,
      }),
    );
    const migrated = migrateCampaignState(saved);
    expect(migrated).not.toBeNull();
    expect(migrated?.activeTacticalBattle?.active).toBe(true);
    expect(migrated?.activeTacticalBattle?.tokens.length).toBe(battle.tokens.length);
    expect(migrated?.hero.appearance?.raceVisual).toBe('anao');
  });

  it('unifica cálculo de CA D&D 5.5e entre criação e ficha em jogo (MARINA-01)', () => {
    const rogueCls = CLASSES_55E.find((c) => c.key === 'ladino')!;
    const stats = { FOR: 8, DES: 16, CON: 12, INT: 14, SAB: 12, CAR: 10 };
    const startAc = computeStartingAc55e(rogueCls, stats, false);
    const campaign = createCampaignState('general', HERO_PRESETS[0], '', {
      archetype: 'Ladino',
      stats,
      equipped: { head: '', armor: 'Gibão de Couro', melee: 'Adaga de Guarda', ranged: '', offhand: '', hands: '', boots: '', relic: '' },
    });
    expect(computeEquipmentTotals(campaign.hero).ac).toBe(startAc);
  });

  it('fornece kit tático próprio para Ladino com Ações Bônus e sem magias AoE grátis (MARINA-02 / MARINA-08)', () => {
    const rogueSkills = buildClassArenaSkills('Elfo Ladino');
    expect(rogueSkills.map((s) => s.name)).toContain('Golpe Furtivo');
    expect(rogueSkills.map((s) => s.name)).not.toContain('Mãos Flamejantes');
    expect(rogueSkills.some((s) => s.costType === 'bonus')).toBe(true);
    expect(buildClassArenaSkills('Anão Bárbaro').some((s) => s.costType === 'bonus')).toBe(true);
    expect(buildClassArenaSkills('Elfo Mago').some((s) => s.costType === 'bonus')).toBe(true);
  });

  it('concede subida de nível ao passar XP suficiente via applyXpGain (MARINA-04)', () => {
    const campaign = createCampaignState('general', HERO_PRESETS[0], '');
    const out = applyXpGain(campaign.hero, 150);
    expect(out.leveledUp).toBe(true);
    expect(out.hero.pendingLevelUps).toBeGreaterThanOrEqual(1);
  });

  it('alinha perícias SRD 5.2 de Ladino, Bárbaro e Soldado (MARINA-09)', () => {
    const rogue = CLASSES_55E.find((c) => c.key === 'ladino')!;
    const barb = CLASSES_55E.find((c) => c.key === 'barbaro')!;
    const soldier = BACKGROUNDS_55E.find((b) => b.key === 'soldado')!;
    expect(rogue.skillLimit).toBe(4);
    expect(rogue.skillChoices.length).toBeGreaterThanOrEqual(10);
    expect(barb.skillChoices).toContain('Intimidação');
    expect(barb.skillChoices).toContain('Natureza');
    expect(soldier.skills).toEqual(['Atletismo', 'Intimidação']);
  });

  it('aplica bônus passivos da árvore de classe como Mãos Leves +2 Furtividade (MARINA-11)', () => {
    const bonuses = getTalentPassiveBonuses('veyra', ['lad_base1'], { lad_base1: 1 });
    expect(bonuses.skillBonuses.Furtividade).toBeGreaterThanOrEqual(2);
  });

  it('classifica feras corretamente, impede respawn de chefe e varia aberturas BG3 (RAFAEL-01 / ARTHUR-01 / ARTHUR-02 / ARTHUR-04)', () => {
    expect(classifyEnemyKind('Lobo Cinzento Alfa')).toBe('beast');
    expect(resolveEnemyPortraitUrl('Lobo Cinzento Alfa')).toContain('enemy-beast.jpg');
    expect(resolveHeroPortraitUrl({ raceVisual: 'meio-orc', archetype: 'Mago', portraitId: 'mage' })).toContain('hero-orc-barbarian.jpg');

    const elf = createCampaignState('general', HERO_PRESETS[0], '', {
      race: 'Elfo',
      archetype: 'Ladino',
      background: 'Sábio',
    });
    const dwarf = createCampaignState('general', HERO_PRESETS[0], '', {
      race: 'Anão',
      archetype: 'Bárbaro',
      background: 'Soldado',
    });
    expect(elf.messages[0].text).not.toBe(dwarf.messages[0].text);
    expect(elf.hero.title).toBe('');
    expect(elf.npcs.some((n) => n.name.includes('Bram'))).toBe(false);

    // Epilogue prevents boss respawn
    const afterBoss = { ...elf, localStage: 'epilogue' as const, bossesDefeatedCount: 1 };
    const epiReply = generateLocalDMResponse(afterBoss, 'Avançar pela estrada');
    expect(epiReply.enemyEncounter).toBeFalsy();
    expect(epiReply.nextLocalStage).toBe('epilogue');

    // Fail Forward on failed D20 test
    const failReply = generateLocalDMResponse(elf, '[ROLAGEM D20] Teste de Furtividade (DES) CD 12: dado=3, total=5 -> FALHA');
    expect(failReply.xpDelta).toBeGreaterThan(0);
    expect(failReply.suggestions?.length).toBeGreaterThan(0);
  });
});
