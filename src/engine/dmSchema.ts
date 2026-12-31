import { z } from 'zod';
import type { DMResponse, DieType, StatKey } from '../types/rpg';
import { clamp } from '../utils/id';

const StatEnum = z.enum(['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR']);
const DieEnum = z.enum(['d4', 'd6', 'd8', 'd10', 'd12', 'd20']);
const ConditionEnum = z.enum(['envenenado', 'sangrando', 'abencoado', 'furtivo', 'atordoado']);
const QuestStatusEnum = z.enum(['ativa', 'concluida', 'falha']);
const RelationEnum = z.enum(['aliado', 'neutro', 'hostil']);
const WeatherEnum = z.enum(['Ensolarado', 'Nevoeiro', 'Tempestade', 'Neve']);
const SkillEnum = z.enum([
  'Furtividade',
  'Percepção',
  'Persuasão',
  'Atletismo',
  'Arcanismo',
  'Sobrevivência',
]);

const SkillCheckSchema = z
  .object({
    stat: z.string().transform((s): StatKey => {
      const upper = s.trim().toUpperCase();
      return StatEnum.options.includes(upper as StatKey) ? (upper as StatKey) : 'DES';
    }),
    label: z.string().min(1).max(80),
    dc: z.coerce
      .number()
      .catch(12)
      .transform((n) => clamp(Math.round(n), 5, 25)),
    reason: z.string().max(180).default('Superar o desafio apresentado.'),
    isCombat: z.boolean().optional().default(false),
    skill: SkillEnum.optional().catch(undefined),
    rollMode: z.enum(['normal', 'advantage', 'disadvantage']).optional().catch('normal'),
  })
  .nullable()
  .optional()
  .default(null);

const RawDMResponseSchema = z.object({
  narration: z
    .string()
    .min(1)
    .max(4000)
    .catch('O pergaminho permanece em silêncio por um instante antes da próxima decisão.'),
  skillCheck: SkillCheckSchema,
  hpDelta: z.coerce
    .number()
    .catch(0)
    .transform((n) => clamp(Math.round(n), -10, 10)),
  xpDelta: z.coerce
    .number()
    .optional()
    .catch(0)
    .transform((n) => clamp(Math.round(n || 0), 0, 500)),
  goldDelta: z.coerce
    .number()
    .optional()
    .catch(0)
    .transform((n) => clamp(Math.round(n || 0), -500, 500)),
  itemAdded: z.string().max(80).nullable().optional().catch(null),
  itemsAdded: z
    .array(z.string().min(1).max(80))
    .max(5)
    .optional()
    .catch([]),
  itemsRemoved: z
    .array(z.string().min(1).max(80))
    .max(5)
    .optional()
    .catch([]),
  codexEntry: z
    .object({
      name: z.string().min(1).max(80),
      note: z.string().min(1).max(260),
    })
    .nullable()
    .optional()
    .catch(null),
  questUpdate: z
    .object({
      title: z.string().min(1).max(90),
      description: z.string().max(240).optional(),
      status: QuestStatusEnum.catch('ativa'),
    })
    .nullable()
    .optional()
    .catch(null),
  npcMet: z
    .object({
      name: z.string().min(1).max(80),
      role: z.string().min(1).max(80),
      relation: RelationEnum.catch('neutro'),
      location: z.string().min(1).max(80),
    })
    .nullable()
    .optional()
    .catch(null),
  enemyEncounter: z
    .object({
      name: z.string().min(1).max(80),
      hp: z.coerce.number().catch(12).transform((n) => clamp(Math.round(n), 4, 120)),
      ac: z.coerce.number().catch(12).transform((n) => clamp(Math.round(n), 8, 22)),
      intent: z.string().max(140).default('Ataque direto'),
      damageDice: z
        .string()
        .transform((d): DieType => (DieEnum.options.includes(d as DieType) ? (d as DieType) : 'd6'))
        .catch('d6'),
      atkBonus: z.coerce.number().optional().catch(2).transform((n) => clamp(Math.round(n ?? 2), 0, 10)),
      xpReward: z.coerce.number().optional().catch(45).transform((n) => clamp(Math.round(n ?? 45), 10, 400)),
      goldReward: z.coerce.number().optional().catch(15).transform((n) => clamp(Math.round(n ?? 15), 0, 300)),
      lootItem: z.string().max(80).optional(),
    })
    .nullable()
    .optional()
    .catch(null),
  conditionAdded: z
    .object({
      type: ConditionEnum,
      label: z.string().max(40).optional(),
      turnsRemaining: z.coerce.number().optional().transform((n) => clamp(Math.round(n ?? 3), 1, 10)),
      description: z.string().max(160).optional(),
    })
    .nullable()
    .optional()
    .catch(null),
  weatherChange: WeatherEnum.nullable().optional().catch(null),
  memoryUpdate: z.string().max(600).optional().catch(undefined),
  suggestions: z.array(z.string().min(1).max(90)).max(4).optional().catch([]),
});

export function stripMarkdownJsonFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function extractGeminiCandidateText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Resposta vazia do serviço Gemini.');
  }
  const data = payload as {
    promptFeedback?: { blockReason?: string };
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  if (data.promptFeedback?.blockReason) {
    throw new Error(`Conteúdo bloqueado pelo filtro de segurança (${data.promptFeedback.blockReason}).`);
  }

  const candidate = data.candidates?.[0];
  if (!candidate) {
    throw new Error('Nenhum candidato retornado pela API Gemini.');
  }

  const text = candidate.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!text) {
    const reason = candidate.finishReason || 'EMPTY';
    throw new Error(`Resposta bloqueada ou vazia (motivo: ${reason}).`);
  }
  return text;
}

export function parseAndValidateDMResponse(rawText: string): DMResponse {
  const cleanJson = stripMarkdownJsonFences(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanJson);
  } catch {
    throw new Error('O Oráculo Gemini retornou um JSON malformado.');
  }

  const validated = RawDMResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error('A resposta da IA não atendeu ao esquema de regras do jogo.');
  }

  const d = validated.data;
  const combinedItems = [
    ...(d.itemsAdded || []),
    ...(d.itemAdded && d.itemAdded.trim() ? [d.itemAdded.trim()] : []),
  ];
  const uniqueItemsAdded = Array.from(new Set(combinedItems.map((s) => s.trim()).filter(Boolean)));

  return {
    narration: d.narration,
    skillCheck: d.skillCheck,
    hpDelta: d.hpDelta,
    xpDelta: d.xpDelta,
    goldDelta: d.goldDelta,
    itemAdded: uniqueItemsAdded[0] ?? null,
    itemsAdded: uniqueItemsAdded,
    itemsRemoved: d.itemsRemoved || [],
    codexEntry: d.codexEntry ?? null,
    questUpdate: d.questUpdate ?? null,
    npcMet: d.npcMet ?? null,
    enemyEncounter: d.enemyEncounter ?? null,
    conditionAdded: d.conditionAdded ?? null,
    weatherChange: d.weatherChange ?? null,
    memoryUpdate: d.memoryUpdate,
    suggestions: d.suggestions || [],
  };
}
