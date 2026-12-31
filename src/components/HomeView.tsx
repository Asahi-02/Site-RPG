import { useRef, useState, type ChangeEvent } from 'react';
import {
  DICE_SKINS,
  HERO_PRESETS,
  SCENARIOS,
  SCENARIO_ORDER,
} from '../data/presets';
import {
  STAT_KEYS,
  calculatePointBuySpent,
  pointBuyCost,
  roll4d6DropLowest,
} from '../data/rules';
import { MAX_SAVE_SLOTS } from '../engine/storage';
import type {
  DiceSkinKey,
  HeroPreset,
  PortraitId,
  SaveSlotMeta,
  ScenarioKey,
  StatKey,
  ThemeKey,
} from '../types/rpg';
import { D20Canvas } from './D20Canvas';
import { HeroPortrait, PORTRAIT_OPTIONS } from './icons/HeroPortrait';
import { ScenarioArt } from './icons/ScenarioArt';

interface HomeViewProps {
  skin: DiceSkinKey;
  theme: ThemeKey;
  homeDemoVal: number;
  homeDemoCaption: string;
  saveSlots: Array<SaveSlotMeta | null>;
  activeSlotIndex: number;
  onSelectSkin: (skin: DiceSkinKey) => void;
  onSelectTheme: (theme: ThemeKey) => void;
  onOpenSettings: () => void;
  onOpenOnboarding: () => void;
  onResumeSlot: (slotIndex: number) => void;
  onDuplicateSlot: (slotIndex: number) => void;
  onDeleteSlot: (slotIndex: number) => void;
  onImportSaveFile: (file: File) => void;
  onDemoRoll: () => void;
  onBeginQuest: (
    scenarioKey: ScenarioKey,
    preset: HeroPreset,
    customText: string,
    targetSlot: number,
    overrides: {
      name: string;
      archetype: string;
      stats: Record<StatKey, number>;
      portraitId: PortraitId;
      portraitUrl?: string;
    },
  ) => void;
}

const THEME_LABELS: Array<{ key: ThemeKey; label: string }> = [
  { key: 'grimoire', label: 'Grimório' },
  { key: 'parchment', label: 'Pergaminho' },
  { key: 'elven', label: 'Floresta Élfica' },
  { key: 'obsidian', label: 'Obsidiana' },
];

export function HomeView({
  skin,
  theme,
  homeDemoVal,
  homeDemoCaption,
  saveSlots,
  activeSlotIndex,
  onSelectSkin,
  onSelectTheme,
  onOpenSettings,
  onOpenOnboarding,
  onResumeSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onImportSaveFile,
  onDemoRoll,
  onBeginQuest,
}: HomeViewProps) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [heroName, setHeroName] = useState(HERO_PRESETS[0].name);
  const [heroArchetype, setHeroArchetype] = useState(HERO_PRESETS[0].archetype);
  const [portraitId, setPortraitId] = useState<PortraitId>(HERO_PRESETS[0].portraitId);
  const [portraitUrl, setPortraitUrl] = useState<string | undefined>(undefined);
  const [stats, setStats] = useState<Record<StatKey, number>>({ ...HERO_PRESETS[0].stats });
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>('general');
  const [customText, setCustomText] = useState('');
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [targetSlot, setTargetSlot] = useState<number>(() => {
    const freeIdx = saveSlots.findIndex((s) => s === null);
    return freeIdx >= 0 ? freeIdx : 0;
  });

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  const latestSave = saveSlots
    .filter((s): s is SaveSlotMeta => s !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const handleSelectPreset = (idx: number) => {
    const p = HERO_PRESETS[idx];
    setPresetIdx(idx);
    setHeroName(p.name);
    setHeroArchetype(p.archetype);
    setPortraitId(p.portraitId);
    setPortraitUrl(undefined);
    setStats({ ...p.stats });
  };

  const handlePortraitUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 140;
        const scale = Math.min(max / img.width, max / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPortraitUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const spent = calculatePointBuySpent(stats);
  const remaining = 27 - spent;

  const adjustStat = (stat: StatKey, delta: number) => {
    setStats((prev) => {
      const cur = prev[stat];
      const next = cur + delta;
      if (next < 8 || next > 15) return prev;
      const newSpent = calculatePointBuySpent({ ...prev, [stat]: next });
      if (delta > 0 && newSpent > 27 && cur >= 8 && cur <= 15 && pointBuyCost(next) > pointBuyCost(cur)) {
        return prev;
      }
      return { ...prev, [stat]: next };
    });
  };

  const handleRoll4d6 = () => {
    const rolled: Record<StatKey, number> = {
      FOR: roll4d6DropLowest(),
      DES: roll4d6DropLowest(),
      CON: roll4d6DropLowest(),
      INT: roll4d6DropLowest(),
      SAB: roll4d6DropLowest(),
      CAR: roll4d6DropLowest(),
    };
    setStats(rolled);
  };

  const handleResetPointBuy = () => {
    setStats({ FOR: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 });
  };

  const handleBegin = () => {
    const preset = HERO_PRESETS[presetIdx] || HERO_PRESETS[0];
    onBeginQuest(scenarioKey, preset, customText, targetSlot, {
      name: heroName.trim() || preset.name,
      archetype: heroArchetype.trim() || preset.archetype,
      stats,
      portraitId,
      portraitUrl,
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-4 pb-12">
      {/* Barra Superior */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] px-4 py-2.5 shadow-lg">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--border-brass-bright)]">
            <svg viewBox="0 0 40 40" width="26" height="26" fill="none" aria-hidden="true">
              <path
                d="M20 3L35 9V20C35 29.5 28.4 35.8 20 38C11.6 35.8 5 29.5 5 20V9L20 3Z"
                stroke="currentColor"
                strokeWidth="1.8"
                fill="rgba(196,154,69,0.14)"
              />
              <path
                d="M20 10V29M13 16H27"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <span className="font-display block text-lg leading-tight text-[var(--border-brass-bright)]">
              Crônicas D20
            </span>
            <span className="block text-xs italic text-[var(--text-sub)]">
              Mestre de RPG Solo
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={theme}
            onChange={(e) => onSelectTheme(e.target.value as ThemeKey)}
            aria-label="Selecionar tema visual"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] font-bold uppercase text-[var(--text-ink)]"
          >
            {THEME_LABELS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenOnboarding}
            title="Guia Rápido"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
          >
            ? Guia
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
          >
            Carregar Tomo
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportSaveFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={onOpenSettings}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
          >
            Oráculo IA
          </button>
          {latestSave && (
            <button
              type="button"
              onClick={() => onResumeSlot(latestSave.slotIndex)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3.5 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
            >
              Continuar ({latestSave.heroName} Nv.{latestSave.level})
            </button>
          )}
        </div>
      </header>

      {/* Hero Banner */}
      <section className="ornate-frame grid grid-cols-1 items-center gap-6 rounded-lg bg-gradient-to-br from-[var(--bg-scroll)] to-[var(--bg-leather)] p-6 md:grid-cols-[1.3fr_300px]">
        <div>
          <div className="font-heading mb-2 text-[11px] tracking-[0.14em] uppercase text-[var(--border-brass-bright)]">
            ❖ Seu Mundo Ainda Não Foi Escrito ❖
          </div>
          <h1 className="font-display mb-3 text-2xl leading-tight text-[var(--text-ink)] sm:text-3xl">
            Um Mestre de RPG no Seu Navegador
          </h1>
          <p className="mb-5 max-w-[54ch] text-base text-[var(--text-sub)]">
            Forje seu herói entre 8 arquétipos, equipe seus 8 espaços de armas e armaduras e escreva
            livremente cada ação. Os desafios são decididos com{' '}
            <strong>poliedros 3D (D4–D20) em tela cheia</strong>, áudio procedural e combate tático.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="#setup-section"
              className="font-heading rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-5 py-2.5 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
            >
              Forjar Nova Jornada
            </a>
            <button
              type="button"
              onClick={onDemoRoll}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-5 py-2.5 text-xs font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
            >
              Testar Dado D20 3D
            </button>
          </div>
        </div>

        <div
          className="flex flex-col items-center gap-2.5 rounded-lg border border-[var(--border-brass)] p-4"
          style={{
            background: 'radial-gradient(circle, rgba(207,162,70,0.12) 0%, var(--bg-inset) 72%)',
          }}
        >
          <D20Canvas size={172} skin={skin} value={homeDemoVal} onClick={onDemoRoll} />
          <div className="flex flex-wrap justify-center gap-1">
            {(Object.entries(DICE_SKINS) as Array<[DiceSkinKey, (typeof DICE_SKINS)[DiceSkinKey]]>).map(
              ([key, def]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectSkin(key)}
                  className={`font-heading cursor-pointer rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase transition ${
                    skin === key
                      ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                      : 'border-[var(--border-brass)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
                  }`}
                >
                  {def.name.split(' ')[0]}
                </button>
              ),
            )}
          </div>
          <p className="font-heading text-center text-xs text-[var(--border-brass-bright)]">
            {homeDemoCaption}
          </p>
        </div>
      </section>

      {/* Painel de 5 Slots de Campanha */}
      <section className="flex flex-col gap-3">
        <div className="font-heading flex items-center gap-3 text-xs tracking-widest uppercase text-[var(--border-brass-bright)]">
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
          <span>❖ Tomos Salvos ({saveSlots.filter(Boolean).length}/{MAX_SAVE_SLOTS}) ❖</span>
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {saveSlots.map((slot, idx) => {
            const isSelectedTarget = targetSlot === idx;
            if (!slot) {
              return (
                <button
                  key={`slot-empty-${idx}`}
                  type="button"
                  onClick={() => setTargetSlot(idx)}
                  className={`flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed p-3 text-center transition ${
                    isSelectedTarget
                      ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)]'
                      : 'border-[var(--border-faint)] bg-[var(--bg-inset)]/60 hover:border-[var(--border-brass)]'
                  }`}
                >
                  <span className="font-heading text-[10px] font-bold uppercase text-[var(--border-brass-bright)]">
                    Slot {idx + 1} • Livre
                  </span>
                  <span className="text-[11px] italic text-[var(--text-faint)]">
                    {isSelectedTarget ? 'Nova jornada será salva aqui' : 'Clique para usar'}
                  </span>
                </button>
              );
            }
            const dateStr = new Date(slot.updatedAt).toLocaleDateString('pt-BR');
            return (
              <div
                key={slot.campaignId}
                className={`flex flex-col justify-between gap-2 rounded-md border bg-[var(--bg-scroll)] p-3 ${
                  activeSlotIndex === idx
                    ? 'border-[var(--border-brass-bright)]'
                    : 'border-[var(--border-brass)]'
                }`}
              >
                <div>
                  <span className="font-heading block text-[9.5px] uppercase text-[var(--border-brass-bright)]">
                    Slot {idx + 1} • {dateStr}
                  </span>
                  <strong className="font-heading block truncate text-xs text-[var(--text-ink)]">
                    {slot.heroName} (Nv.{slot.level})
                  </strong>
                  <span className="block truncate text-[11px] italic text-[var(--text-sub)]">
                    {slot.scenarioTitle}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => onResumeSlot(idx)}
                    className="font-heading flex-1 cursor-pointer rounded bg-[var(--gold-primary)] px-2 py-1 text-[9.5px] font-bold uppercase text-[var(--gold-ink)]"
                  >
                    Carregar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateSlot(idx)}
                    title="Duplicar para slot livre"
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-1.5 py-1 text-[9.5px] text-[var(--text-sub)]"
                  >
                    ⧉
                  </button>
                  {confirmDeleteSlot === idx ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteSlot(idx);
                        setConfirmDeleteSlot(null);
                      }}
                      className="font-heading cursor-pointer rounded bg-rose-700 px-1.5 py-1 text-[9.5px] font-bold uppercase text-white"
                    >
                      Confirmar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSlot(idx)}
                      title="Excluir slot"
                      className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-1.5 py-1 text-[9.5px] text-rose-300"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Escolha do Herói */}
      <section id="setup-section" className="flex flex-col gap-4">
        <div className="font-heading flex items-center gap-3 text-xs tracking-widest uppercase text-[var(--border-brass-bright)]">
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
          <span>❖ I. Escolha ou Forje Seu Herói (8 Arquétipos) ❖</span>
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HERO_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(idx)}
              className={`flex cursor-pointer items-start gap-2.5 rounded-md border bg-[var(--bg-scroll)] p-3 text-left transition hover:-translate-y-0.5 ${
                presetIdx === idx
                  ? 'border-[var(--border-brass-bright)] ring-1 ring-[var(--border-brass-bright)]'
                  : 'border-[var(--border-brass)]'
              }`}
            >
              <HeroPortrait portraitId={preset.portraitId} name={preset.name} size={40} />
              <div className="min-w-0">
                <strong className="font-heading block text-sm text-[var(--border-brass-bright)]">
                  {preset.name}
                </strong>
                <span className="block text-[11px] italic text-[var(--text-sub)]">
                  {preset.archetype}
                </span>
                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-faint)]">
                  {preset.desc}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Customização, Retrato & Editor de Atributos */}
        <div className="ornate-frame grid grid-cols-1 gap-4 rounded-md bg-[var(--bg-scroll)] p-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] tracking-wider uppercase text-[var(--text-sub)]">
                  Nome do Herói
                </span>
                <input
                  type="text"
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] tracking-wider uppercase text-[var(--text-sub)]">
                  Linhagem & Vocação
                </span>
                <input
                  type="text"
                  value={heroArchetype}
                  onChange={(e) => setHeroArchetype(e.target.value)}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-heading text-[11px] tracking-wider uppercase text-[var(--text-sub)]">
                  Brasão / Retrato
                </span>
                <button
                  type="button"
                  onClick={() => portraitInputRef.current?.click()}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  Upload Imagem
                </button>
                <input
                  ref={portraitInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePortraitUpload}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {portraitUrl && (
                  <button
                    type="button"
                    onClick={() => setPortraitUrl(undefined)}
                    title="Remover imagem customizada"
                    className="cursor-pointer rounded border border-amber-300 p-0.5"
                  >
                    <HeroPortrait portraitUrl={portraitUrl} name={heroName} size={36} />
                  </button>
                )}
                {PORTRAIT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => {
                      setPortraitId(opt.id);
                      setPortraitUrl(undefined);
                    }}
                    className={`cursor-pointer rounded p-0.5 transition ${
                      !portraitUrl && portraitId === opt.id
                        ? 'ring-2 ring-[var(--border-brass-bright)]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <HeroPortrait portraitId={opt.id} name={opt.label} size={34} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-heading text-[11px] tracking-wider uppercase text-[var(--text-sub)]">
                Atributos (Point Buy:{' '}
                <strong className={remaining < 0 ? 'text-rose-400' : 'text-[var(--border-brass-bright)]'}>
                  {remaining} pts
                </strong>
                )
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleResetPointBuy}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] uppercase text-[var(--text-sub)]"
                >
                  Base 10
                </button>
                <button
                  type="button"
                  onClick={handleRoll4d6}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  🎲 Rolar 4d6
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {STAT_KEYS.map((stat) => (
                <div
                  key={stat}
                  className="flex flex-col items-center gap-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-1.5"
                >
                  <span className="font-heading text-[10px] font-bold text-[var(--border-brass-bright)]">
                    {stat}
                  </span>
                  <strong className="font-heading text-base font-bold text-[var(--text-ink)]">
                    {stats[stat]}
                  </strong>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => adjustStat(stat, -1)}
                      aria-label={`Reduzir ${stat}`}
                      className="cursor-pointer rounded border border-[var(--border-faint)] px-1.5 text-xs text-[var(--text-sub)] hover:text-[var(--text-ink)]"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStat(stat, 1)}
                      aria-label={`Aumentar ${stat}`}
                      className="cursor-pointer rounded border border-[var(--border-faint)] px-1.5 text-xs text-[var(--text-sub)] hover:text-[var(--text-ink)]"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Escolha do Cenário */}
      <section className="flex flex-col gap-4">
        <div className="font-heading flex items-center gap-3 text-xs tracking-widest uppercase text-[var(--border-brass-bright)]">
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
          <span>❖ II. Escolha o Tomo da Aventura (7 Cenários) ❖</span>
          <span className="h-px flex-1 bg-[var(--border-faint)]" />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {SCENARIO_ORDER.map((key) => {
            const sc = SCENARIOS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setScenarioKey(key)}
                className={`flex cursor-pointer flex-col overflow-hidden rounded-md border bg-[var(--bg-scroll)] text-left transition hover:-translate-y-0.5 ${
                  scenarioKey === key
                    ? 'border-[var(--border-brass-bright)] ring-1 ring-[var(--border-brass-bright)]'
                    : 'border-[var(--border-brass)]'
                }`}
              >
                <div className="flex h-20 items-center justify-center border-b border-[var(--border-faint)] bg-gradient-to-b from-[var(--bg-inset)] to-[var(--bg-leather)] text-[var(--border-brass-bright)]">
                  <ScenarioArt scenarioKey={key} />
                </div>
                <div className="flex flex-col gap-1 p-3.5">
                  <span className="font-heading text-[10px] tracking-widest uppercase text-[var(--border-brass-bright)]">
                    {sc.tag}
                  </span>
                  <strong className="font-heading text-sm text-[var(--text-ink)]">{sc.title}</strong>
                  <p className="text-xs text-[var(--text-sub)]">{sc.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {scenarioKey === 'custom' && (
          <div className="ornate-frame rounded-md bg-[var(--bg-scroll)] p-4 animate-fade-slide">
            <label className="flex flex-col gap-1.5">
              <span className="font-heading text-[11px] tracking-wider uppercase text-[var(--text-sub)]">
                Escreva as leis do seu reino e a cena de abertura
              </span>
              <textarea
                rows={3}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Ex.: Uma abadia fortificada nas montanhas geladas guarda uma espada caída das estrelas..."
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
              />
            </label>
          </div>
        )}

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleBegin}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-7 py-3 text-sm font-bold tracking-wider uppercase text-[var(--gold-ink)] shadow-lg hover:bg-[var(--gold-hover)]"
          >
            Abrir o Grimório no Slot {targetSlot + 1} →
          </button>
        </div>
      </section>
    </div>
  );
}
