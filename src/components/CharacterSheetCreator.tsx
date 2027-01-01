import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  BASIC_ARMORY_CATALOG,
  SLOT_DEFS,
  SLOT_ORDER,
  computeEquipmentTotals,
  createItem,
  fmtMod,
  getItemProfile,
  statMod,
} from '../data/items';
import { HERO_PRESETS } from '../data/presets';
import {
  ALL_SKILLS,
  SKILL_TO_STAT,
  STAT_INFO,
  STAT_KEYS,
  calculatePointBuyRemaining,
  calculatePointBuySpent,
  canIncrementPointBuy,
  clampPointBuyScore,
  pointBuyCost,
  pointBuyNextStepCost,
  resetPointBuyStats,
  roll4d6DropLowest,
} from '../data/rules';
import {
  ALIGNMENTS,
  BACKGROUNDS,
  MEDIEVAL_NAMES,
  RACES,
  STANDARD_ARRAY,
  deleteCharacterSheet,
  exportCharacterSheetJson,
  listSavedSheets,
  parseCharacterSheetJson,
  saveCharacterSheet,
} from '../engine/characterSheets';
import type {
  HeroPreset,
  InventoryItem,
  PortraitId,
  SavedCharacterSheet,
  SkillName,
  SlotKey,
  StatKey,
} from '../types/rpg';
import { generateId } from '../utils/id';
import type { CharacterAppearance, PortraitFrameKey } from '../types/expansion';
import { encodeHeroBuildCode, decodeHeroBuildCode } from '../engine/metaProgression';
import { ClassTreePanel } from './ClassTreePanel';
import { CharacterStudio } from './character/CharacterStudio';
import { DEFAULT_APPEARANCE } from './character/CharacterAvatarRenderer';
import {
  BookOpenEmblem,
  CoinEmblem,
  DiceEmblem,
  PaletteEmblem,
  SaveEmblem,
} from './icons/UiEmblems';
import { HeroPortrait, PORTRAIT_OPTIONS } from './icons/HeroPortrait';

export interface CharacterDraft {
  id: string;
  presetIdx: number;
  name: string;
  race: string;
  archetype: string;
  background: string;
  alignment: string;
  backstory: string;
  portraitId: PortraitId;
  portraitUrl?: string;
  appearance: CharacterAppearance;
  stats: Record<StatKey, number>;
  proficiencies: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
}

interface CharacterSheetCreatorProps {
  draft: CharacterDraft;
  onChangeDraft: (next: CharacterDraft) => void;
  onApplyPreset: (idx: number) => void;
  onUseAndChooseScenario: () => void;
  onStartAdventureNow: () => void;
  selectedScenarioTitle: string;
  targetSlot: number;
  unlockedFrames?: PortraitFrameKey[];
}

export function CharacterSheetCreator({
  draft,
  onChangeDraft,
  onApplyPreset,
  onUseAndChooseScenario,
  onStartAdventureNow,
  selectedScenarioTitle,
  targetSlot,
  unlockedFrames = ['bronze'],
}: CharacterSheetCreatorProps) {
  const [savedSheets, setSavedSheets] = useState<SavedCharacterSheet[]>(() => listSavedSheets());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [buildCodeInput, setBuildCodeInput] = useState('');
  const [showTreePreview, setShowTreePreview] = useState(false);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);
  const sheetImportRef = useRef<HTMLInputElement | null>(null);

  const preset: HeroPreset = HERO_PRESETS[draft.presetIdx] || HERO_PRESETS[0];
  const spent = calculatePointBuySpent(draft.stats);
  const remaining = calculatePointBuyRemaining(draft.stats);

  const slotOptions = useMemo(() => {
    const map = {} as Record<SlotKey, string[]>;
    SLOT_ORDER.forEach((slot) => {
      const compat = BASIC_ARMORY_CATALOG.filter((c) => getItemProfile(c.name).slot === slot).map(
        (c) => c.name,
      );
      const current = draft.equipped[slot];
      const presetItem = preset.equipped[slot];
      map[slot] = Array.from(new Set([presetItem, current, ...compat].filter(Boolean)));
    });
    return map;
  }, [draft.equipped, preset]);

  const previewEquipped = useMemo(() => {
    const eq = {} as Record<SlotKey, InventoryItem | null>;
    SLOT_ORDER.forEach((slot) => {
      const itemName = draft.equipped[slot];
      eq[slot] = itemName ? createItem(itemName) : null;
    });
    return eq;
  }, [draft.equipped]);

  const { ac, atkBonus, weaponDamageDice } = useMemo(
    () =>
      computeEquipmentTotals({
        stats: draft.stats,
        equipped: previewEquipped,
        conditions: [],
      }),
    [draft.stats, previewEquipped],
  );

  const conBonus = Math.max(0, statMod(draft.stats.CON));
  const maxHp = 12 + conBonus * 2;
  const initiative = statMod(draft.stats.DES);
  const passivePerception =
    10 + statMod(draft.stats.SAB) + (draft.proficiencies.includes('Percepção') ? 2 : 0);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 4000);
  };

  const adjustStat = (stat: StatKey, delta: number) => {
    const cur = clampPointBuyScore(draft.stats[stat]);
    if (delta > 0) {
      if (!canIncrementPointBuy(draft.stats, stat)) return;
      onChangeDraft({ ...draft, stats: { ...draft.stats, [stat]: cur + 1 } });
    } else {
      if (cur <= 8) return;
      onChangeDraft({ ...draft, stats: { ...draft.stats, [stat]: cur - 1 } });
    }
  };

  const applyStandardArray = () => {
    const priorityByPreset: StatKey[] =
      preset.id === 'kaelen' || preset.id === 'veyra'
        ? ['DES', 'SAB', 'CON', 'INT', 'FOR', 'CAR']
        : preset.id === 'elyndra'
          ? ['INT', 'DES', 'SAB', 'CON', 'CAR', 'FOR']
          : preset.id === 'cedric'
            ? ['CAR', 'DES', 'INT', 'CON', 'SAB', 'FOR']
            : preset.id === 'miriam'
              ? ['SAB', 'CON', 'CAR', 'FOR', 'INT', 'DES']
              : ['FOR', 'CON', 'SAB', 'CAR', 'DES', 'INT'];

    const nextStats = { ...draft.stats };
    priorityByPreset.forEach((stat, i) => {
      nextStats[stat] = STANDARD_ARRAY[i];
    });
    onChangeDraft({ ...draft, stats: nextStats });
    notify('Array Padrão (15, 14, 13, 12, 10, 8) aplicado conforme o arquétipo!');
  };

  const handleRoll4d6 = () => {
    onChangeDraft({
      ...draft,
      stats: {
        FOR: roll4d6DropLowest(),
        DES: roll4d6DropLowest(),
        CON: roll4d6DropLowest(),
        INT: roll4d6DropLowest(),
        SAB: roll4d6DropLowest(),
        CAR: roll4d6DropLowest(),
      },
    });
    notify('Novos atributos rolados com 4d6 (descartando o menor)!');
  };

  const handleRandomName = () => {
    const name = MEDIEVAL_NAMES[Math.floor(Math.random() * MEDIEVAL_NAMES.length)];
    onChangeDraft({ ...draft, name });
  };

  const toggleProficiency = (skill: SkillName) => {
    const exists = draft.proficiencies.includes(skill);
    if (exists) {
      onChangeDraft({
        ...draft,
        proficiencies: draft.proficiencies.filter((s) => s !== skill),
      });
      return;
    }
    if (draft.proficiencies.length >= 3) {
      notify('Escolha até 3 perícias proficientes (remova uma antes de adicionar outra).');
      return;
    }
    onChangeDraft({
      ...draft,
      proficiencies: [...draft.proficiencies, skill],
    });
  };

  const handlePortraitUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 160;
        const scale = Math.min(max / img.width, max / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          onChangeDraft({ ...draft, portraitUrl: canvas.toDataURL('image/jpeg', 0.82) });
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const buildSheetPayload = (): SavedCharacterSheet => ({
    id: draft.id || generateId(),
    presetId: preset.id,
    name: draft.name.trim() || preset.name,
    race: draft.race.trim() || 'Humano',
    archetype: draft.archetype.trim() || preset.archetype,
    background: draft.background.trim() || 'Aventureiro da Estrada',
    alignment: draft.alignment.trim() || 'Neutro e Bom',
    backstory: draft.backstory.trim(),
    portraitId: draft.portraitId,
    portraitUrl: draft.portraitUrl,
    stats: { ...draft.stats },
    proficiencies: [...draft.proficiencies],
    equipped: { ...draft.equipped },
    startingGold: draft.startingGold,
    updatedAt: Date.now(),
  });

  const handleSaveToLibrary = () => {
    const payload = buildSheetPayload();
    const updated = saveCharacterSheet(payload);
    setSavedSheets(updated);
    onChangeDraft({ ...draft, id: payload.id });
    notify(`Ficha "${payload.name}" salva na Biblioteca!`);
  };

  const handleLoadSheet = (sheet: SavedCharacterSheet) => {
    const idx = Math.max(
      0,
      HERO_PRESETS.findIndex((p) => p.id === sheet.presetId),
    );
    onChangeDraft({
      id: sheet.id,
      presetIdx: idx,
      name: sheet.name,
      race: sheet.race,
      archetype: sheet.archetype,
      background: sheet.background,
      alignment: sheet.alignment,
      backstory: sheet.backstory,
      portraitId: sheet.portraitId,
      portraitUrl: sheet.portraitUrl,
      appearance: draft.appearance || DEFAULT_APPEARANCE,
      stats: { ...sheet.stats },
      proficiencies: [...sheet.proficiencies],
      equipped: { ...sheet.equipped },
      startingGold: sheet.startingGold,
    });
    notify(`Ficha "${sheet.name}" carregada para edição.`);
  };

  const handleDeleteSheet = (id: string) => {
    const updated = deleteCharacterSheet(id);
    setSavedSheets(updated);
    setConfirmDeleteId(null);
    notify('Ficha removida da Biblioteca.');
  };

  const handleImportSheet = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const text = await file.text();
      const parsed = parseCharacterSheetJson(text);
      if (!parsed.ok) {
        notify(parsed.error);
        return;
      }
      const updated = saveCharacterSheet(parsed.sheet);
      setSavedSheets(updated);
      handleLoadSheet(parsed.sheet);
    } catch {
      notify('Erro ao ler o arquivo JSON da ficha.');
    }
  };

  const handleCopyBuildCode = async () => {
    const code = encodeHeroBuildCode({
      name: draft.name,
      race: draft.race,
      archetype: draft.archetype,
      presetId: preset.id,
      stats: draft.stats,
      talents: [],
      appearance: draft.appearance,
    });
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      notify('Código da build (CD20-...) copiado!');
    } catch {
      setBuildCodeInput(code);
      notify('Código gerado no campo abaixo.');
    }
  };

  const handleImportBuildCode = () => {
    const decoded = decodeHeroBuildCode(buildCodeInput);
    if (!decoded) {
      notify('Código inválido. Use um código começando com CD20-.');
      return;
    }
    const idx = Math.max(0, HERO_PRESETS.findIndex((p) => p.id === decoded.presetId));
    onChangeDraft({
      ...draft,
      presetIdx: idx,
      name: decoded.name,
      race: decoded.race || draft.race,
      archetype: decoded.archetype || draft.archetype,
      stats: decoded.stats,
      appearance: { ...DEFAULT_APPEARANCE, ...draft.appearance, ...(decoded.appearance || {}) },
    });
    setBuildCodeInput('');
    notify(`Build de "${decoded.name}" importada!`);
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-slide">
      {/* Cabeçalho da Aba */}
      <div className="ornate-frame flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gradient-to-r from-[var(--bg-scroll)] via-[var(--bg-scroll-card)] to-[var(--bg-leather)] p-5">
        <div>
          <span className="font-heading text-[10.5px] font-bold tracking-[0.14em] uppercase text-[var(--border-brass-bright)]">
            ❖ Forja de Heróis • Edição Completa ❖
          </span>
          <h2 className="font-display text-2xl text-[var(--text-ink)] sm:text-3xl">
            Criação de Ficha de Personagem
          </h2>
          <p className="mt-1 max-w-[66ch] text-sm text-[var(--text-sub)]">
            Molde cada detalhe do seu aventureiro: raça, antecedente, tendência, história de origem,
            retrato, atributos, perícias e os 8 equipamentos iniciais — salve na biblioteca ou parta
            direto para a crônica.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => sheetImportRef.current?.click()}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-[11px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
          >
            Importar Ficha (.json)
          </button>
          <input
            ref={sheetImportRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportSheet}
          />
          <button
            type="button"
            onClick={() => exportCharacterSheetJson(buildSheetPayload())}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-[11px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
          >
            Exportar Ficha (.json)
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] px-4 py-2.5 text-sm font-bold text-[var(--border-brass-bright)] animate-fade-slide"
        >
          ✦ {feedback}
        </div>
      )}

      {/* Biblioteca de Fichas Salvas */}
      <section className="ornate-frame flex flex-col gap-3 rounded-lg bg-[var(--bg-scroll)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
            <BookOpenEmblem size={13} /> Biblioteca de Fichas Salvas ({savedSheets.length})
          </h3>
          <button
            type="button"
            onClick={handleSaveToLibrary}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1 text-[10.5px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
          >
            + Salvar Ficha Atual
          </button>
        </div>
        {savedSheets.length === 0 ? (
          <p className="text-xs italic text-[var(--text-faint)]">
            Nenhuma ficha salva ainda. Personalize abaixo e clique em “Salvar Ficha Atual” para
            reutilizar este personagem em outras campanhas.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {savedSheets.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2.5"
              >
                <HeroPortrait
                  portraitId={s.portraitId}
                  portraitUrl={s.portraitUrl}
                  name={s.name}
                  size={38}
                />
                <div className="min-w-0 flex-1">
                  <strong className="font-heading block truncate text-xs text-[var(--text-ink)]">
                    {s.name}
                  </strong>
                  <span className="block truncate text-[10.5px] italic text-[var(--text-sub)]">
                    {s.race} • {s.archetype}
                  </span>
                  <div className="mt-1 flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleLoadSheet(s)}
                      className="font-heading cursor-pointer rounded bg-[var(--gold-primary)] px-2 py-0.5 text-[9.5px] font-bold uppercase text-[var(--gold-ink)]"
                    >
                      Carregar
                    </button>
                    {confirmDeleteId === s.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteSheet(s.id)}
                        className="font-heading cursor-pointer rounded bg-rose-700 px-2 py-0.5 text-[9.5px] font-bold uppercase text-white"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="font-heading cursor-pointer rounded border border-[var(--border-faint)] px-1.5 py-0.5 text-[9.5px] text-rose-300"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Grid Principal: Editor (Esquerda) + Preview ao Vivo (Direita) */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_370px]">
        <div className="flex flex-col gap-5">
          {/* 1. Arquétipo Base */}
          <section className="ornate-frame flex flex-col gap-3 rounded-lg bg-[var(--bg-scroll)] p-5">
            <h3 className="font-heading text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
              I. Arquétipo Base (8 Classes Prontas)
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {HERO_PRESETS.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onApplyPreset(idx);
                    notify(`Molde "${p.name} — ${p.archetype}" carregado.`);
                  }}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-md border bg-[var(--bg-inset)] p-2.5 text-left transition hover:-translate-y-0.5 ${
                    draft.presetIdx === idx
                      ? 'border-[var(--border-brass-bright)] ring-1 ring-[var(--border-brass-bright)]'
                      : 'border-[var(--border-brass)]'
                  }`}
                >
                  <HeroPortrait portraitId={p.portraitId} name={p.name} size={36} />
                  <div className="min-w-0">
                    <strong className="font-heading block truncate text-xs text-[var(--border-brass-bright)]">
                      {p.name}
                    </strong>
                    <span className="block truncate text-[10.5px] italic text-[var(--text-sub)]">
                      {p.archetype}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Identidade, Origem & Retrato */}
          <section className="ornate-frame flex flex-col gap-4 rounded-lg bg-[var(--bg-scroll)] p-5">
            <h3 className="font-heading text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
              II. Identidade, Linhagem & História
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                  Nome do Herói
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => onChangeDraft({ ...draft, name: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    title="Gerar nome medieval aleatório"
                    aria-label="Gerar nome medieval aleatório"
                    className="font-heading inline-flex shrink-0 cursor-pointer items-center justify-center rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-2 text-xs text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
                  >
                    <DiceEmblem size={14} />
                  </button>
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                  Raça / Linhagem
                </span>
                <select
                  value={RACES.includes(draft.race) ? draft.race : '__custom__'}
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      onChangeDraft({ ...draft, race: e.target.value });
                    }
                  }}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                >
                  {RACES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                  Classe / Vocação
                </span>
                <input
                  type="text"
                  value={draft.archetype}
                  onChange={(e) => onChangeDraft({ ...draft, archetype: e.target.value })}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                  Antecedente
                </span>
                <select
                  value={draft.background}
                  onChange={(e) => onChangeDraft({ ...draft, background: e.target.value })}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                >
                  {BACKGROUNDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                  Tendência / Alinhamento
                </span>
                <select
                  value={draft.alignment}
                  onChange={(e) => onChangeDraft({ ...draft, alignment: e.target.value })}
                  className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                >
                  {ALIGNMENTS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-heading text-[11px] uppercase text-[var(--text-sub)]">
                História de Origem, Personalidade & Juramento
              </span>
              <textarea
                rows={4}
                value={draft.backstory}
                onChange={(e) => onChangeDraft({ ...draft, backstory: e.target.value })}
                placeholder="Ex.: Ex-guarda de uma fortaleza caída, busca redenção recuperando uma relíquia perdida antes do solstício..."
                className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
              />
            </label>

            {/* Retrato */}
            <div className="rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)]/60 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-heading inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-[var(--border-brass-bright)]">
                  <PaletteEmblem size={13} /> Estúdio Visual (Retrato & Paper-Doll Vivo)
                </span>
                <button
                  type="button"
                  onClick={() => setShowTreePreview((v) => !v)}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  {showTreePreview ? 'Ocultar Árvore da Classe' : 'Ver Árvore da Classe'}
                </button>
              </div>
              <CharacterStudio
                appearance={draft.appearance || DEFAULT_APPEARANCE}
                equipped={draft.equipped}
                unlockedFrames={unlockedFrames}
                heroName={draft.name}
                heroArchetype={draft.archetype}
                onChange={(appearance) => onChangeDraft({ ...draft, appearance })}
                compact
              />
            </div>

            {showTreePreview && (
              <ClassTreePanel
                presetId={preset.id}
                heroLevel={1}
                talentPoints={0}
                unlockedTalents={[]}
                currentResource={10}
                maxResource={10}
                gold={draft.startingGold}
                previewOnly
              />
            )}

            {/* Retrato Brasão / Upload */}
            <div className="flex flex-wrap items-center gap-4 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
              <HeroPortrait
                portraitId={draft.portraitId}
                portraitUrl={draft.portraitUrl}
                name={draft.name}
                size={68}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)]">
                    Retrato / Brasão
                  </span>
                  <button
                    type="button"
                    onClick={() => portraitInputRef.current?.click()}
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                  >
                    Upload Imagem
                  </button>
                  {draft.portraitUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeDraft({ ...draft, portraitUrl: undefined })}
                      className="font-heading cursor-pointer text-[10px] text-rose-300 underline"
                    >
                      Remover Imagem
                    </button>
                  )}
                  <input
                    ref={portraitInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePortraitUpload}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PORTRAIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      onClick={() =>
                        onChangeDraft({ ...draft, portraitId: opt.id, portraitUrl: undefined })
                      }
                      className={`cursor-pointer rounded p-0.5 transition ${
                        !draft.portraitUrl && draft.portraitId === opt.id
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
          </section>

          {/* 3. Atributos */}
          <section className="ornate-frame flex flex-col gap-4 rounded-lg bg-[var(--bg-scroll)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
                  III. Atributos Principais
                </h3>
                <span className="text-xs text-[var(--text-sub)]">
                  Point Buy restante:{' '}
                  <strong className={spent > 27 ? 'text-rose-400' : 'text-[var(--border-brass-bright)]'}>
                    {remaining} / 27 pts
                  </strong>{' '}
                  (gasto: {spent}
                  {spent > 27 ? ' • acima do limite Point Buy' : ''})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onChangeDraft({
                      ...draft,
                      stats: resetPointBuyStats(),
                    })
                  }
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)]"
                >
                  Resetar (8)
                </button>
                <button
                  type="button"
                  onClick={applyStandardArray}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
                >
                  Array Padrão
                </button>
                <button
                  type="button"
                  onClick={handleRoll4d6}
                  className="font-heading inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
                >
                  <DiceEmblem size={12} /> Rolar 4d6
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {STAT_KEYS.map((stat) => {
                const val = draft.stats[stat];
                const info = STAT_INFO[stat];
                return (
                  <div
                    key={stat}
                    className="flex flex-col gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-heading block text-xs font-bold text-[var(--border-brass-bright)]">
                          {info.name} ({stat})
                        </span>
                        <span className="text-[10.5px] text-[var(--text-faint)]">
                          Custo PB: {pointBuyCost(val)}
                          {pointBuyNextStepCost(val) !== null ? ` • Próx: +${pointBuyNextStepCost(val)}` : ' • Máx'}
                        </span>
                      </div>
                      <span className="font-heading rounded border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] px-2 py-0.5 text-sm font-bold text-[var(--border-brass-bright)]">
                        {fmtMod(statMod(val))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => adjustStat(stat, -1)}
                        aria-label={`Diminuir ${stat}`}
                        className="cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-1 text-sm font-bold text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
                      >
                        −
                      </button>
                      <strong className="font-heading text-2xl font-bold text-[var(--text-ink)]">
                        {val}
                      </strong>
                      <button
                        type="button"
                        onClick={() => adjustStat(stat, 1)}
                        aria-label={`Aumentar ${stat}`}
                        className="cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-1 text-sm font-bold text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--text-sub)]">
                      {info.tooltip}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Perícias & Equipamento Inicial */}
          <section className="ornate-frame flex flex-col gap-4 rounded-lg bg-[var(--bg-scroll)] p-5">
            <div>
              <h3 className="font-heading text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
                IV. Perícias Proficientes ({draft.proficiencies.length}/3)
              </h3>
              <p className="text-xs text-[var(--text-sub)]">
                Perícias escolhidas recebem o bônus de proficiência (+2 no nível 1).
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_SKILLS.map((skill) => {
                const active = draft.proficiencies.includes(skill);
                const linked = SKILL_TO_STAT[skill];
                const total = statMod(draft.stats[linked]) + (active ? 2 : 0);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleProficiency(skill)}
                    className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left transition ${
                      active
                        ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] text-[var(--text-ink)]'
                        : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass)]'
                    }`}
                  >
                    <div>
                      <strong className="font-heading block text-xs">
                        {active ? '✦ ' : '○ '}
                        {skill}
                      </strong>
                      <span className="text-[10px] text-[var(--text-faint)]">Base: {linked}</span>
                    </div>
                    <span className="font-heading text-sm font-bold text-[var(--border-brass-bright)]">
                      {fmtMod(total)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[var(--border-faint)] pt-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-xs font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
                  V. Equipamento Inicial (8 Espaços) & Ouro
                </h3>
                <label className="flex items-center gap-2 text-xs text-[var(--text-sub)]">
                  <span className="font-heading inline-flex items-center gap-1 uppercase">
                    <CoinEmblem size={13} className="text-amber-300" /> Ouro Inicial:
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={draft.startingGold}
                    onChange={(e) =>
                      onChangeDraft({
                        ...draft,
                        startingGold: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-20 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-center font-bold text-amber-300"
                  />
                  <span>PO</span>
                </label>
              </div>
              {(() => {
                const isArcaneOrLight = /mag|feiti|brux|ladin|bard/i.test(draft.archetype);
                const armorProf = getItemProfile(draft.equipped.armor || '');
                const offhandName = draft.equipped.offhand || '';
                const hasHeavyArmor =
                  armorProf.slot === 'armor' && /placas|malha|cota|coura[cç]a pesada/i.test(draft.equipped.armor || '');
                const hasShield = /escudo/i.test(offhandName);
                if (!isArcaneOrLight || (!hasHeavyArmor && !hasShield)) return null;
                return (
                  <p className="mb-3 rounded border border-amber-500/50 bg-amber-950/40 px-3 py-1.5 text-[11px] text-amber-200">
                    Aviso de proficiência: <strong>{draft.archetype}</strong> normalmente não tem proficiência em{' '}
                    {hasHeavyArmor && hasShield ? 'armadura pesada ou escudo' : hasHeavyArmor ? 'armadura pesada' : 'escudo'}{' '}
                    (impõe desvantagem em ataques e impede conjurar magias no D&amp;D 5.5e).
                  </p>
                );
              })()}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SLOT_ORDER.map((slot) => (
                  <label key={slot} className="flex flex-col gap-1">
                    <span className="font-heading text-[10px] font-bold uppercase text-[var(--text-sub)]">
                      {SLOT_DEFS[slot].label}
                    </span>
                    <select
                      value={draft.equipped[slot]}
                      onChange={(e) =>
                        onChangeDraft({
                          ...draft,
                          equipped: { ...draft.equipped, [slot]: e.target.value },
                        })
                      }
                      className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-ink)]"
                    >
                      {slotOptions[slot].map((itemName) => (
                        <option key={itemName} value={itemName}>
                          {itemName}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Coluna Direita: Ficha ao Vivo (Sticky) */}
        <aside className="ornate-frame flex flex-col gap-3.5 rounded-lg bg-gradient-to-b from-[var(--bg-scroll-card)] to-[var(--bg-scroll)] p-5 xl:sticky xl:top-4">
          <div className="text-center">
            <span className="font-heading text-[10px] font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
              ❖ Prévia da Ficha ❖
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
            <HeroPortrait
              portraitId={draft.portraitId}
              portraitUrl={draft.portraitUrl}
              name={draft.name}
              size={64}
            />
            <div className="min-w-0">
              <h4 className="font-display truncate text-lg text-[var(--border-brass-bright)]">
                {draft.name || preset.name}
              </h4>
              <p className="truncate text-xs text-[var(--text-ink)]">
                {draft.race} • {draft.archetype}
              </p>
              <p className="truncate text-[11px] italic text-[var(--text-sub)]">
                {draft.background} • {draft.alignment}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2">
              <span className="font-heading block text-[9.5px] uppercase text-[var(--text-faint)]">
                PV Máx
              </span>
              <strong className="font-heading text-lg text-rose-300">{maxHp}</strong>
            </div>
            <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2">
              <span className="font-heading block text-[9.5px] uppercase text-[var(--text-faint)]">
                CA
              </span>
              <strong className="font-heading text-lg text-[var(--border-brass-bright)]">
                {ac}
              </strong>
            </div>
            <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2">
              <span className="font-heading block text-[9.5px] uppercase text-[var(--text-faint)]">
                ATQ / Dano
              </span>
              <strong className="font-heading text-sm text-emerald-300">
                {fmtMod(atkBonus)} ({weaponDamageDice})
              </strong>
            </div>
            <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-1.5">
              <span className="font-heading block text-[9px] uppercase text-[var(--text-faint)]">
                Iniciativa
              </span>
              <strong className="font-heading text-sm text-[var(--text-ink)]">
                {fmtMod(initiative)}
              </strong>
            </div>
            <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-1.5">
              <span className="font-heading block text-[9px] uppercase text-[var(--text-faint)]">
                Percepção
              </span>
              <strong className="font-heading text-sm text-[var(--text-ink)]">
                {passivePerception}
              </strong>
            </div>
            <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-1.5">
              <span className="font-heading block text-[9px] uppercase text-[var(--text-faint)]">
                Ouro
              </span>
              <strong className="font-heading text-sm text-amber-300">
                {draft.startingGold} PO
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1 text-center">
            {STAT_KEYS.map((stat) => (
              <div
                key={stat}
                className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] py-1"
              >
                <span className="font-heading block text-[9px] text-[var(--border-brass-bright)]">
                  {stat}
                </span>
                <strong className="font-heading block text-xs text-[var(--text-ink)]">
                  {draft.stats[stat]}
                </strong>
                <span className="block text-[9px] text-[var(--text-faint)]">
                  {fmtMod(statMod(draft.stats[stat]))}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-xs">
            <strong className="font-heading block text-[10px] uppercase text-sky-200">
              ✦ Habilidade de Classe: {preset.classAbility.name}
            </strong>
            <span className="text-[11px] text-[var(--text-sub)]">
              {preset.classAbility.description}
            </span>
          </div>

          {draft.backstory.trim() && (
            <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-xs italic text-[var(--text-sub)]">
              “{draft.backstory.slice(0, 180)}
              {draft.backstory.length > 180 ? '...' : ''}”
            </div>
          )}

          <div className="flex flex-col gap-1.5 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5">
            <span className="font-heading text-[9.5px] font-bold uppercase text-[var(--border-brass-bright)]">
              Código Compartilhável (Build)
            </span>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={buildCodeInput}
                onChange={(e) => setBuildCodeInput(e.target.value)}
                placeholder="Cole CD20-..."
                className="min-w-0 flex-1 rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-1 text-[10px] text-[var(--text-ink)]"
              />
              <button
                type="button"
                onClick={handleImportBuildCode}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2 py-1 text-[9.5px] uppercase text-[var(--text-ink)]"
              >
                Usar
              </button>
              <button
                type="button"
                onClick={handleCopyBuildCode}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] px-2 py-1 text-[9.5px] uppercase text-[var(--border-brass-bright)]"
              >
                Copiar
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleSaveToLibrary}
              className="font-heading inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
            >
              <SaveEmblem size={13} /> Salvar na Biblioteca
            </button>
            <button
              type="button"
              onClick={onUseAndChooseScenario}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll-card)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
            >
              Usar Ficha & Escolher Cenário →
            </button>
            <button
              type="button"
              onClick={onStartAdventureNow}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2.5 text-xs font-bold uppercase text-[var(--gold-ink)] shadow-lg hover:bg-[var(--gold-hover)]"
            >
              Iniciar em “{selectedScenarioTitle}” (Slot {targetSlot + 1})
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
