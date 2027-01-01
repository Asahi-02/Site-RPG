import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCampaignState, HERO_PRESETS } from '../data/presets';
import {
  buildSystemPrompt,
  callGeminiDM,
  classifyDMError,
  generateLocalDMResponse,
} from '../engine/dm';
import {
  extractGeminiCandidateText,
  parseAndValidateDMResponse,
  stripMarkdownJsonFences,
} from '../engine/dmSchema';
import { DEFAULT_SETTINGS } from '../hooks/useSettings';

describe('Mestre Local, Schema Zod e Cliente Gemini (dm.ts)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('remove cercas Markdown de JSON retornado pela IA', () => {
    const wrapped = '```json\n{"narration":"Olá, herói","hpDelta":0}\n```';
    expect(stripMarkdownJsonFences(wrapped)).toBe('{"narration":"Olá, herói","hpDelta":0}');
  });

  it('sanitiza limites extremos e valida campos com Zod', () => {
    const raw = JSON.stringify({
      narration: 'Um golpe colossal ecoa pela câmara.',
      hpDelta: -999,
      xpDelta: 9999,
      goldDelta: 800,
      skillCheck: { stat: 'for', label: 'Teste de Força', dc: 99, reason: 'Segurar o portão' },
      itemAdded: 'Elmo Dourado',
      itemsAdded: ['Poção de Cura Simples', 'Chave Antiga'],
      itemsRemoved: ['Tocha Simples'],
    });

    const parsed = parseAndValidateDMResponse(raw);
    expect(parsed.hpDelta).toBe(-10);
    expect(parsed.xpDelta).toBe(500);
    expect(parsed.goldDelta).toBe(500);
    expect(parsed.skillCheck?.stat).toBe('FOR');
    expect(parsed.skillCheck?.dc).toBe(25);
    expect(parsed.itemsAdded).toEqual(['Poção de Cura Simples', 'Chave Antiga', 'Elmo Dourado']);
    expect(parsed.itemsRemoved).toEqual(['Tocha Simples']);
  });

  it('trata candidates vazio ou bloqueado por segurança', () => {
    expect(() => extractGeminiCandidateText({ candidates: [] })).toThrow(/Nenhum candidato/);
    expect(() =>
      extractGeminiCandidateText({ promptFeedback: { blockReason: 'SAFETY' } }),
    ).toThrow(/segurança/);
  });

  it('envia chave Gemini no header x-goog-api-key e nunca na URL', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ narration: 'Cena testada.', hpDelta: 0 }) }],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const state = createCampaignState('general', HERO_PRESETS[0]);
    const res = await callGeminiDM(
      state,
      { ...DEFAULT_SETTINGS, apiKey: 'AIzaTestSecretKey' },
      'Olhar ao redor',
    );

    expect(res.narration).toBe('Cena testada.');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOpts] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).not.toContain('key=');
    expect((calledOpts.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'AIzaTestSecretKey',
    );
    expect(calledOpts.signal).toBeInstanceOf(AbortSignal);
  });

  it('classifica erros HTTP e AbortError de forma legível em pt-BR', () => {
    expect(classifyDMError(new Error('HTTP 400'))).toContain('400');
    expect(classifyDMError(new Error('HTTP 429'))).toContain('429');
    expect(classifyDMError(new Error('AbortError'))).toContain('25s');
    expect(classifyDMError(new Error('Failed to fetch'))).toContain('Sem conexão');
  });

  it('progride pela máquina de estados no Mestre Local', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    const r1 = generateLocalDMResponse({ ...base, localStage: 'exploration', localStageProgress: 1 }, 'Avançar');
    expect(r1.nextLocalStage).toBe('encounter');

    const rCombat = generateLocalDMResponse(
      { ...base, localStage: 'merchant', localStageProgress: 3 },
      'Avançar pela estrada',
    );
    expect(rCombat.nextLocalStage).toBe('combat');
    expect(rCombat.enemyEncounter?.name).toBeTruthy();

    const rBoss = generateLocalDMResponse(
      { ...base, localStage: 'combat', localStageProgress: 5 },
      'Desafiar o inimigo',
    );
    expect(rBoss.nextLocalStage).toBe('boss');
    expect(rBoss.enemyEncounter?.name).toContain('Malakor');
  });

  it('injeta talentos, registro literário, modo instrutor e decisões no systemPrompt', () => {
    const base = createCampaignState('general', HERO_PRESETS[0]);
    base.hero.unlockedTalents = ['arc_base_1'];
    base.reputation = { honra: 80, astucia: 40, compaixao: 65, temor: 10 };
    base.decisionsLog = [
      { id: 'd1', title: 'Ponte', choice: 'Poupou o guarda', timestamp: Date.now(), worldTime: 'Tarde' },
    ];
    const prompt = buildSystemPrompt(base, {
      dmStyle: 'epico',
      narrativeLength: 'media',
      instructorMode: true,
      literaryRegister: 'poetico',
    });
    expect(prompt).toContain('Modo Mestre Instrutor ATIVO');
    expect(prompt).toContain('Poético');
    expect(prompt).toContain('Honra 80/100');
    expect(prompt).toContain('Poupou o guarda');
    expect(prompt).toContain('Talentos');
  });
});
