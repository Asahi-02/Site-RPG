import { describe, expect, it } from 'vitest';
import { getItemProfile } from '../data/items';
import { createCampaignState, HERO_PRESETS } from '../data/presets';
import { ALL_SKILLS, calculatePointBuySpent, fitPointBuyStats } from '../data/rules';
import { buildClassArenaSkills } from '../components/tactical/TacticalArena';
import { generateLocalDMResponse } from '../engine/localDm';
import { migrateCampaignState } from '../engine/migrations';
import { createTacticalBattle } from '../engine/tacticalEngine';
import { resolveEnemyPortraitUrl, resolveHeroPortraitUrl } from '../utils/assets';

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
});
