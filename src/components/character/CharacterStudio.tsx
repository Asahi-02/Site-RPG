import { useState } from 'react';
import { DiceEmblem } from '../icons/UiEmblems';
import type {
  AvatarBackdrop,
  AvatarBeardStyle,
  AvatarBodyType,
  AvatarExpression,
  AvatarFacialDetail,
  AvatarRaceVisual,
  CharacterAppearance,
  PortraitFrameKey,
} from '../../types/expansion';
import {
  CharacterAvatarRenderer,
  HAIR_COLORS,
  HAIR_STYLE_NAMES,
  SKIN_TONES,
} from './CharacterAvatarRenderer';

interface CharacterStudioProps {
  appearance: CharacterAppearance;
  equipped?: {
    head?: string | null;
    armor?: string | null;
    melee?: string | null;
    ranged?: string | null;
    offhand?: string | null;
  };
  unlockedFrames?: PortraitFrameKey[];
  heroName?: string;
  heroArchetype?: string;
  onChange: (next: CharacterAppearance) => void;
  compact?: boolean;
}

const RACES_VIS: Array<{ key: AvatarRaceVisual; label: string }> = [
  { key: 'humano', label: 'Humano' },
  { key: 'elfo', label: 'Elfo' },
  { key: 'anao', label: 'Anão' },
  { key: 'meio-orc', label: 'Meio-Orc' },
  { key: 'draconato', label: 'Draconato' },
  { key: 'tiefling', label: 'Tiefling' },
];

const EXPRESSIONS: Array<{ key: AvatarExpression; label: string }> = [
  { key: 'determinado', label: 'Determinado' },
  { key: 'sombrio', label: 'Sombrio' },
  { key: 'sereno', label: 'Sereno' },
  { key: 'ladino', label: 'Sorriso Ladino' },
  { key: 'feroz', label: 'Feroz' },
];

const BACKDROPS: Array<{ key: AvatarBackdrop; label: string }> = [
  { key: 'bosque', label: 'Bosque' },
  { key: 'fortaleza', label: 'Fortaleza' },
  { key: 'taverna', label: 'Taverna' },
  { key: 'noite_estrelada', label: 'Noite Estrelada' },
  { key: 'caverna_brasas', label: 'Caverna de Brasas' },
];

const FACIAL_DETAILS: Array<{ key: AvatarFacialDetail; label: string }> = [
  { key: 'none', label: 'Nenhum' },
  { key: 'cicatriz', label: 'Cicatriz' },
  { key: 'tatuagem_runica', label: 'Tatuagem Rúnica' },
  { key: 'sardas', label: 'Sardas' },
  { key: 'pintura_guerra', label: 'Pintura de Guerra' },
  { key: 'tapa_olho', label: 'Tapa-olho' },
  { key: 'olhos_arcanos', label: 'Olhos Arcanos' },
];

const BEARDS: Array<{ key: AvatarBeardStyle; label: string }> = [
  { key: 'none', label: 'Sem Barba' },
  { key: 'trancada', label: 'Trançada Anã' },
  { key: 'cavanhaque', label: 'Cavanhaque' },
  { key: 'cerrada', label: 'Cerrada' },
  { key: 'bigode', label: 'Bigode' },
];

const FRAMES: Array<{ key: PortraitFrameKey; label: string }> = [
  { key: 'bronze', label: 'Bronze' },
  { key: 'prata', label: 'Prata' },
  { key: 'ouro_draconico', label: 'Ouro Dracônico' },
  { key: 'runas_elficas', label: 'Runas Élficas' },
];

export function CharacterStudio({
  appearance,
  equipped = {},
  unlockedFrames = ['bronze'],
  heroName = 'Herói',
  heroArchetype = 'Aventureiro',
  onChange,
  compact = false,
}: CharacterStudioProps) {
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const randomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    onChange({
      ...appearance,
      raceVisual: pick(RACES_VIS).key,
      bodyType: pick<AvatarBodyType>(['equilibrado', 'esguio', 'robusto']),
      expression: pick(EXPRESSIONS).key,
      skinTone: pick(SKIN_TONES),
      hairStyle: Math.floor(Math.random() * HAIR_STYLE_NAMES.length),
      hairColor: pick(HAIR_COLORS),
      beardStyle: pick(BEARDS).key,
      facialDetail: pick(FACIAL_DETAILS).key,
      backdrop: pick(BACKDROPS).key,
      cloakColor: pick(['#6d1f1b', '#1b4332', '#1d3557', '#4a1d4f', '#5c4028']),
      primaryColor: pick(['#4e3322', '#2c3e50', '#3d2c2e', '#1f3a34']),
    });
  };

  const buildVisualPrompt = () =>
    `Retrato medieval de fantasia de ${heroName}, ${appearance.raceVisual} ${heroArchetype}, expressão ${appearance.expression}, corpo ${appearance.bodyType}, pele ${appearance.skinTone}, cabelo ${HAIR_STYLE_NAMES[appearance.hairStyle]} (${appearance.hairColor}), barba ${appearance.beardStyle}, detalhe facial ${appearance.facialDetail}, capa ${appearance.cloakColor}, fundo ${appearance.backdrop}, estilo pintura a óleo épica.`;

  const copyPrompt = async () => {
    const prompt = buildVisualPrompt();
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedMsg('Prompt visual copiado!');
      window.setTimeout(() => setCopiedMsg(null), 3000);
    } catch {
      setCopiedMsg('Prompt pronto no console.');
      window.setTimeout(() => setCopiedMsg(null), 3000);
    }
  };

  const exportCardPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#1b120b';
    ctx.fillRect(0, 0, 480, 600);
    ctx.strokeStyle = '#cfa246';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, 448, 568);
    ctx.fillStyle = '#f3e6ca';
    ctx.font = 'bold 28px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(heroName, 240, 80);
    ctx.fillStyle = '#cfa246';
    ctx.font = '18px Georgia';
    ctx.fillText(`${appearance.raceVisual.toUpperCase()} • ${heroArchetype}`, 240, 114);
    ctx.fillStyle = appearance.skinTone;
    ctx.beginPath();
    ctx.arc(240, 260, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cfa246';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ccb793';
    ctx.font = '16px Georgia';
    ctx.fillText(`Expressão: ${appearance.expression} | Cabelo: ${HAIR_STYLE_NAMES[appearance.hairStyle]}`, 240, 420);
    ctx.fillText(`Fundo: ${appearance.backdrop} | Moldura: ${appearance.frameKey}`, 240, 452);
    ctx.fillStyle = '#f2c96b';
    ctx.font = 'bold 14px Georgia';
    ctx.fillText('CRÔNICAS D20 — CARTÃO DE PERSONAGEM', 240, 540);
    const link = document.createElement('a');
    link.download = `cartao-${heroName.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setCopiedMsg('Cartão PNG exportado!');
    window.setTimeout(() => setCopiedMsg(null), 3000);
  };

  return (
    <div className={`grid gap-4 ${compact ? 'grid-cols-1 md:grid-cols-[190px_1fr]' : 'grid-cols-1 lg:grid-cols-[240px_1fr]'}`}>
      {/* Preview Paper-Doll */}
      <div className="flex flex-col items-center gap-2.5 rounded-lg border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3.5">
        <CharacterAvatarRenderer
          appearance={appearance}
          equipped={equipped}
          size={compact ? 156 : 196}
        />
        <div className="flex w-full gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...appearance, viewMode: 'bust' })}
            className={`font-heading flex-1 cursor-pointer rounded px-2 py-1 text-[10px] font-bold uppercase ${
              appearance.viewMode === 'bust'
                ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'border border-[var(--border-faint)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
            }`}
          >
            Busto
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...appearance, viewMode: 'full' })}
            className={`font-heading flex-1 cursor-pointer rounded px-2 py-1 text-[10px] font-bold uppercase ${
              appearance.viewMode === 'full'
                ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'border border-[var(--border-faint)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
            }`}
          >
            Corpo Inteiro
          </button>
        </div>
        <button
          type="button"
          onClick={randomize}
          className="font-heading inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] px-3 py-1.5 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]"
        >
          <DiceEmblem size={13} /> Aparência Aleatória
        </button>
        <div className="flex w-full gap-1.5">
          <button
            type="button"
            onClick={copyPrompt}
            className="font-heading flex-1 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1 text-[9.5px] uppercase text-[var(--text-sub)]"
          >
            Copiar Prompt
          </button>
          <button
            type="button"
            onClick={exportCardPng}
            className="font-heading flex-1 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1 text-[9.5px] uppercase text-[var(--text-sub)]"
          >
            PNG
          </button>
        </div>
        {copiedMsg && (
          <span className="text-[10.5px] font-bold text-emerald-300">{copiedMsg}</span>
        )}
      </div>

      {/* Controles */}
      <div className="flex flex-col gap-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Raça Visual</span>
            <select
              value={appearance.raceVisual}
              onChange={(e) => onChange({ ...appearance, raceVisual: e.target.value as AvatarRaceVisual })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              {RACES_VIS.map((r) => (
                <option key={r.key} value={r.key}>{r.label}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Silhueta</span>
            <select
              value={appearance.bodyType}
              onChange={(e) => onChange({ ...appearance, bodyType: e.target.value as AvatarBodyType })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              <option value="equilibrado">Equilibrado</option>
              <option value="esguio">Esguio</option>
              <option value="robusto">Robusto</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Expressão</span>
            <select
              value={appearance.expression}
              onChange={(e) => onChange({ ...appearance, expression: e.target.value as AvatarExpression })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              {EXPRESSIONS.map((ex) => (
                <option key={ex.key} value={ex.key}>{ex.label}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Estilo de Cabelo</span>
            <select
              value={appearance.hairStyle}
              onChange={(e) => onChange({ ...appearance, hairStyle: Number(e.target.value) })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              {HAIR_STYLE_NAMES.map((n, i) => (
                <option key={n} value={i}>{n}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Barba / Bigode</span>
            <select
              value={appearance.beardStyle}
              onChange={(e) => onChange({ ...appearance, beardStyle: e.target.value as AvatarBeardStyle })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              {BEARDS.map((b) => (
                <option key={b.key} value={b.key}>{b.label}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Detalhe Facial</span>
            <select
              value={appearance.facialDetail}
              onChange={(e) => onChange({ ...appearance, facialDetail: e.target.value as AvatarFacialDetail })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[var(--text-ink)]"
            >
              {FACIAL_DETAILS.map((d) => (
                <option key={d.key} value={d.key}>{d.label}</option>
              ))}
            </select>
          </label>
        </div>

        {/* Tom de Pele & Cabelo */}
        <div className="flex flex-col gap-1.5">
          <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Tom de Pele</span>
          <div className="flex flex-wrap gap-1.5">
            {SKIN_TONES.map((tone) => (
              <button
                key={tone}
                type="button"
                aria-label={`Pele ${tone}`}
                onClick={() => onChange({ ...appearance, skinTone: tone })}
                style={{ backgroundColor: tone }}
                className={`h-6 w-6 cursor-pointer rounded-full border ${
                  appearance.skinTone === tone ? 'ring-2 ring-[var(--border-brass-bright)]' : 'border-black/40'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Cor do Cabelo (12 cores)</span>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Cabelo ${color}`}
                onClick={() => onChange({ ...appearance, hairColor: color })}
                style={{ backgroundColor: color }}
                className={`h-6 w-6 cursor-pointer rounded-full border ${
                  appearance.hairColor === color ? 'ring-2 ring-[var(--border-brass-bright)]' : 'border-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Roupa</span>
            <input
              type="color"
              value={appearance.primaryColor}
              onChange={(e) => onChange({ ...appearance, primaryColor: e.target.value })}
              className="h-8 w-full cursor-pointer rounded border border-[var(--border-brass)] bg-transparent"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Detalhes</span>
            <input
              type="color"
              value={appearance.secondaryColor}
              onChange={(e) => onChange({ ...appearance, secondaryColor: e.target.value })}
              className="h-8 w-full cursor-pointer rounded border border-[var(--border-brass)] bg-transparent"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Capa/Manto</span>
            <input
              type="color"
              value={appearance.cloakColor}
              onChange={(e) => onChange({ ...appearance, cloakColor: e.target.value })}
              className="h-8 w-full cursor-pointer rounded border border-[var(--border-brass)] bg-transparent"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Fundo</span>
            <select
              value={appearance.backdrop}
              onChange={(e) => onChange({ ...appearance, backdrop: e.target.value as AvatarBackdrop })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[var(--text-ink)]"
            >
              {BACKDROPS.map((b) => (
                <option key={b.key} value={b.key}>{b.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-[var(--text-sub)]">
            <input
              type="checkbox"
              checked={appearance.hideHelmet}
              onChange={(e) => onChange({ ...appearance, hideHelmet: e.target.checked })}
              className="accent-[var(--gold-primary)]"
            />
            Ocultar elmo visualmente (manter rosto/cabelo visíveis)
          </label>

          <label className="flex items-center gap-1.5">
            <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Moldura:</span>
            <select
              value={appearance.frameKey}
              onChange={(e) => onChange({ ...appearance, frameKey: e.target.value as PortraitFrameKey })}
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[var(--text-ink)]"
            >
              {FRAMES.map((f) => {
                const unlocked = unlockedFrames.includes(f.key);
                return (
                  <option key={f.key} value={f.key} disabled={!unlocked}>
                    {f.label} {unlocked ? '' : '(Bloqueada)'}
                  </option>
                );
              })}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
