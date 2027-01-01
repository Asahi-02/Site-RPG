import { getClassTreeForPreset } from '../data/classTrees';
import { SLOT_DEFS, computeEquipmentTotals } from '../data/items';
import { extractGeminiCandidateText, parseAndValidateDMResponse } from './dmSchema';
import { buildLocalMemorySummary, generateLocalDMResponse } from './localDm';
import type { CampaignState, DMResponse, DMStyle, NarrativeLength, Settings, SlotKey } from '../types/rpg';

export const GEMINI_TIMEOUT_MS = 25_000;

export { generateLocalDMResponse, buildLocalMemorySummary };

const DM_STYLE_INSTRUCTIONS: Record<DMStyle, string> = {
  sombrio: 'Tom: Sombrio / Dark Fantasy. Atmosfera tensa, gótica, perigos reais e descrições sensoriais pesadas.',
  epico: 'Tom: Épico / Heróico. Linguagem grandiosa, gloriosa e inspiradora como uma saga clássica.',
  comico: 'Tom: Cômico / Taverna. Humor medieval espirituoso, personagens excêntricos e ironia leve.',
  brutal: 'Tom: Brutal / Hardcore. Combates cruéis, consequências severas, escassez e sobrevivência tensa.',
};

const LENGTH_INSTRUCTIONS: Record<NarrativeLength, string> = {
  curta: 'Tamanho: Curta / Ágil (1 parágrafo direto de 2-3 frases).',
  media: 'Tamanho: Média / Padrão (2 parágrafos curtos e envolventes).',
  longa: 'Tamanho: Longa / Literária (3 parágrafos ricos em detalhes e diálogo).',
};

function describeEquipmentForPrompt(hero: CampaignState['hero']): string {
  const eq = (Object.entries(hero.equipped) as Array<[SlotKey, CampaignState['hero']['equipped'][SlotKey]]>)
    .filter(([, item]) => Boolean(item))
    .map(([slot, item]) => `${SLOT_DEFS[slot].shortLabel}: ${item!.name}`)
    .join(', ');
  const bag = hero.backpack.map((i) => `${i.name}${i.quantity > 1 ? ` x${i.quantity}` : ''}`).join(', ');
  return `Equipado [${eq || 'nada'}] | Mochila [${bag || 'vazia'}]`;
}

const LITERARY_REGISTER_INSTRUCTIONS: Record<NonNullable<Settings['literaryRegister']>, string> = {
  classico: 'Registro literário: Clássico (prosa medieval tradicional, objetiva e atmosférica).',
  cinematografico: 'Registro literário: Cinematográfico (ritmo ágil, imagens vívidas e enquadramento de cena).',
  poetico: 'Registro literário: Poético (metáforas elegantes, cadência lírica e lirismo épico).',
};

export function buildSystemPrompt(
  state: CampaignState,
  settings: Pick<Settings, 'dmStyle' | 'narrativeLength' | 'instructorMode' | 'literaryRegister'>,
): string {
  const { ac, atkBonus } = computeEquipmentTotals(state.hero);
  const enemyLine = state.activeEnemy
    ? `Inimigo ativo em combate: ${state.activeEnemy.name} (PV ${state.activeEnemy.hp}/${state.activeEnemy.maxHp}, CA ${state.activeEnemy.ac}, intenção: ${state.activeEnemy.intent}).`
    : 'Nenhum inimigo ativo no momento.';
  const conditions = state.hero.conditions.map((c) => c.label).join(', ') || 'nenhuma';
  const quests = state.quests.filter((q) => q.status === 'ativa').map((q) => q.title).join(', ') || 'nenhuma';

  // [099] Unlocked Class Tree talents
  const tree = getClassTreeForPreset(state.hero.presetId);
  const unlockedTalentNames = (state.hero.unlockedTalents || [])
    .map((tid) => tree.nodes.find((n) => n.id === tid)?.name)
    .filter((n): n is string => Boolean(n));
  const talentsLine =
    unlockedTalentNames.length > 0
      ? `Talentos / Habilidades da Árvore de Classe desbloqueados: ${unlockedTalentNames.join(', ')}.`
      : 'Talentos da Árvore de Classe: nenhum ainda.';

  // [168] Reputation & key decisions memory
  const rep = state.reputation;
  const repLine = rep
    ? `Reputação Moral: Honra ${rep.honra}/100, Astúcia ${rep.astucia}/100, Compaixão ${rep.compaixao}/100, Temor ${rep.temor}/100.`
    : '';
  const decisions = (state.decisionsLog || []).slice(-3);
  const decisionsLine =
    decisions.length > 0
      ? `Decisões-chave recentes: ${decisions.map((d) => `${d.title}: "${d.choice}"`).join(' | ')}.`
      : '';

  // [176] Literary register + [140] Instructor mode
  const registerLine = LITERARY_REGISTER_INSTRUCTIONS[settings.literaryRegister || 'cinematografico'];
  const instructorLine = settings.instructorMode
    ? '\nModo Mestre Instrutor ATIVO: ao final da narração, inclua uma dica curta entre parênteses explicando a regra D20 aplicada.'
    : '';

  const heroIdentityParts = [
    state.hero.race,
    state.hero.archetype,
    state.hero.background ? `Antecedente: ${state.hero.background}` : null,
    state.hero.alignment ? `Tendência: ${state.hero.alignment}` : null,
  ].filter(Boolean);
  const backstoryLine = state.hero.backstory
    ? `\nOrigem / Traços do Herói: ${state.hero.backstory.slice(0, 260)}`
    : '';

  return `Você é o Mestre de RPG de uma aventura solo medieval estilo Fablia e D&D 5.5 (SRD 5.2) em Português Brasileiro.
${DM_STYLE_INSTRUCTIONS[settings.dmStyle]}
${LENGTH_INSTRUCTIONS[settings.narrativeLength]}
${registerLine}${instructorLine}
Cenário: ${state.title} | Tempo do Dia: ${state.worldTime} | Clima: ${state.weather}.
Herói: ${state.hero.name} (${heroIdentityParts.join(', ')}, Nível ${state.hero.level}, PV ${state.hero.hp}/${state.hero.maxHp}, CA ${ac}, ATQ +${atkBonus}, Ouro: ${state.hero.currency.gold} PO).${backstoryLine}
Condições ativas: ${conditions}. Missões ativas: ${quests}.
${talentsLine}
${repLine ? `${repLine}\n` : ''}${decisionsLine ? `${decisionsLine}\n` : ''}${describeEquipmentForPrompt(state.hero)}
${enemyLine}
Memória da Campanha: ${state.memory}.
Regras SRD 5.2 ativas: arredondar sempre para baixo; 1 magia com Espaço de Magia por turno; Maestrias de Arma (Cleave/Graze/Nick/Push/Sap/Slow/Topple/Vex); Concentração CD = max(10, floor(dano/2)) máx 30; Exaustão 2024 (-2×nível em D20 Tests, -5ft×nível em Speed); limite de 3 itens sintonizados (4 para Ladino Thief 13+); Bloodied <= 50% PV.

Regras:
1. Considere armas/armaduras equipadas, talentos desbloqueados, reputação, clima, hora do dia e estilo narrativo.
1b. REATIVIDADE DE ORIGEM (OBRIGATÓRIO): Sempre reaja à Espécie (${state.hero.race || 'Humano'}), Classe (${state.hero.archetype}) e Antecedente (${state.hero.background || 'Viajante'}) do herói e inclua pelo menos 1 sugestão em "suggestions" marcada com [Espécie], [Classe] ou [Antecedente].
1c. FAIL FORWARD: Se o jogador falhar em um teste, nunca trave a cena; avance a história com custo/complicação específica do objeto da cena (nunca use texto genérico de "tranca de baú").
2. Quando o herói encontrar ou receber itens, preencha "itemsAdded" (array de nomes). Quando perder, entregar ou gastar itens narrativamente, preencha "itemsRemoved".
3. Se houver desafio (e NÃO for mensagem [ROLAGEM D20]), defina "skillCheck": {"stat":"FOR|DES|CON|INT|SAB|CAR","label":"...","dc":5-25,"reason":"...","isCombat":true|false,"skill":"Furtividade|Percepção|Persuasão|Atletismo|Arcanismo|Sobrevivência"}.
4. Se surgir um inimigo, preencha "enemyEncounter". Use "xpDelta" (0-500), "goldDelta" (-500 a 500) e "hpDelta" (-10 a 10).
5. Pode usar **negrito** e *itálico* leve em português. Use "Nome do NPC: \\"fala...\\"" para falas diretas.
Responda APENAS JSON válido no esquema:
{"narration":"...","skillCheck":null,"hpDelta":0,"xpDelta":0,"goldDelta":0,"itemsAdded":[],"itemsRemoved":[],"codexEntry":null,"questUpdate":null,"npcMet":null,"enemyEncounter":null,"conditionAdded":null,"weatherChange":null,"memoryUpdate":"...","suggestions":["...","...","..."]}`;
}

export function classifyDMError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'Tempo limite excedido (25s) ao contatar o Oráculo Gemini.';
  }
  if (/AbortError|aborted/i.test(msg)) {
    return 'Tempo limite excedido (25s) ao contatar o Oráculo Gemini.';
  }
  if (/HTTP 400/i.test(msg)) {
    return 'Requisição inválida ou chave Gemini incorreta (HTTP 400).';
  }
  if (/HTTP 401|HTTP 403/i.test(msg)) {
    return 'Chave Gemini não autorizada ou bloqueada (HTTP 401/403).';
  }
  if (/HTTP 429/i.test(msg)) {
    return 'Cota da API Gemini esgotada temporariamente (HTTP 429).';
  }
  if (/Failed to fetch|NetworkError|offline/i.test(msg)) {
    return 'Sem conexão com a rede para acessar o Gemini.';
  }
  return msg || 'Falha inesperada no Oráculo Gemini.';
}

export async function callGeminiDM(
  state: CampaignState,
  settings: Settings,
  userText: string,
): Promise<DMResponse> {
  const history = state.messages
    .slice(-10)
    .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
    .join('\n');

  const systemPrompt = buildSystemPrompt(state, settings);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const useProxy = Boolean(settings.proxyUrl && settings.proxyUrl.trim());
    const url = useProxy
      ? settings.proxyUrl.trim()
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          settings.model || 'gemini-2.5-flash',
        )}:generateContent`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (!useProxy) {
      headers['x-goog-api-key'] = settings.apiKey.trim();
    }

    const body = useProxy
      ? {
          model: settings.model || 'gemini-2.5-flash',
          systemPrompt,
          prompt: `Histórico:\n${history}\n\nEntrada: ${userText}`,
        }
      : {
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: `Histórico:\n${history}\n\nEntrada: ${userText}` }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.85 },
        };

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const payload: unknown = await res.json();
    const candidateText = extractGeminiCandidateText(payload);
    return parseAndValidateDMResponse(candidateText);
  } finally {
    clearTimeout(timer);
  }
}

export async function testGeminiConnection(
  apiKey: string,
  model: string,
  proxyUrl?: string,
): Promise<{ ok: boolean; statusText: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const useProxy = Boolean(proxyUrl && proxyUrl.trim());
    const url = useProxy
      ? proxyUrl!.trim()
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model || 'gemini-2.5-flash',
        )}:generateContent`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (!useProxy) {
      if (!apiKey.trim()) {
        return { ok: false, statusText: 'Informe uma chave de API ou URL de proxy.' };
      }
      headers['x-goog-api-key'] = apiKey.trim();
    }

    const body = useProxy
      ? { model, systemPrompt: 'Responda OK', prompt: 'teste' }
      : {
          contents: [{ role: 'user', parts: [{ text: 'Responda apenas: OK' }] }],
          generationConfig: { maxOutputTokens: 8 },
        };

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return { ok: false, statusText: `Chave Inválida (HTTP ${res.status})` };
    }
    if (res.status === 429) {
      return { ok: false, statusText: 'Cota Esgotada (HTTP 429)' };
    }
    if (!res.ok) {
      return { ok: false, statusText: `Erro do Servidor (HTTP ${res.status})` };
    }
    return { ok: true, statusText: `Conectado (${model})` };
  } catch (err) {
    return { ok: false, statusText: `Erro de Rede: ${classifyDMError(err)}` };
  } finally {
    clearTimeout(timer);
  }
}

export async function summarizeCampaignMemory(
  state: CampaignState,
  settings: Settings,
): Promise<string> {
  const canUseAI = Boolean(settings.proxyUrl?.trim() || settings.apiKey?.trim());
  if (!canUseAI) {
    return buildLocalMemorySummary(state);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const recent = state.messages
      .slice(-20)
      .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
      .join('\n');
    const useProxy = Boolean(settings.proxyUrl?.trim());
    const url = useProxy
      ? settings.proxyUrl.trim()
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          settings.model || 'gemini-2.5-flash',
        )}:generateContent`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (!useProxy) headers['x-goog-api-key'] = settings.apiKey.trim();

    const prompt = `Resuma em até 3 frases em Português Brasileiro a memória essencial desta campanha de RPG (aliados, ameaças, itens importantes, local atual e objetivos):\nMemória anterior: ${state.memory}\nEventos recentes:\n${recent}`;
    const body = useProxy
      ? { model: settings.model, systemPrompt: 'Você é um arquivista de RPG.', prompt }
      : {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { maxOutputTokens: 200, temperature: 0.4 },
        };

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return buildLocalMemorySummary(state);
    const json: unknown = await res.json();
    const text = extractGeminiCandidateText(json);
    return text.slice(0, 550) || buildLocalMemorySummary(state);
  } catch {
    return buildLocalMemorySummary(state);
  } finally {
    clearTimeout(timer);
  }
}
