import { useRef, useState } from 'react';
import {
  DICE_SKINS,
  HERO_PRESETS,
  SCENARIOS,
  SCENARIO_ORDER,
} from '../data/presets';
import { fmtMod, statMod } from '../data/items';
import { STAT_KEYS } from '../data/rules';
import {
  DICE_SKIN_UNLOCKS,
  DIFFICULTY_MODIFIERS,
  SCENARIO_PROGRESSION,
  renderStars,
} from '../data/scenariosMeta';
import {
  createDefaultMetaProfile,
  isScenarioUnlocked,
  isSkinUnlocked,
} from '../engine/metaProgression';
import { MAX_SAVE_SLOTS } from '../engine/storage';
import type {
  ArenaBiome,
  CharacterAppearance,
  DifficultyMode,
  MetaProfile,
} from '../types/expansion';
import type {
  CampaignState,
  DiceSkinKey,
  HeroPreset,
  PortraitId,
  SaveSlotMeta,
  ScenarioKey,
  SkillName,
  SlotKey,
  StatKey,
  ThemeKey,
} from '../types/rpg';
import { generateId } from '../utils/id';
import { CharacterSheetCreator, type CharacterDraft } from './CharacterSheetCreator';
import { ClassTreePanel } from './ClassTreePanel';
import { D20Canvas } from './D20Canvas';
import {
  CharacterAvatarRenderer,
  DEFAULT_APPEARANCE,
} from './character/CharacterAvatarRenderer';
import { CharacterStudio } from './character/CharacterStudio';
import { Dnd55eCreatorWizard } from './character/Dnd55eCreatorWizard';
import { ScenarioArt } from './icons/ScenarioArt';

type HomeTab = 'hall' | 'sheet';
type WizardStep = 1 | 2 | 3 | 4;

export interface HeroOverridesPayload {
  name: string;
  race?: string;
  archetype: string;
  background?: string;
  alignment?: string;
  backstory?: string;
  appearance?: CharacterAppearance;
  stats: Record<StatKey, number>;
  portraitId: PortraitId;
  portraitUrl?: string;
  proficiencies: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
  difficulty?: DifficultyMode;
  veteranHero?: CampaignState['hero'];
  customScenarioMeta?: CampaignState['customScenarioMeta'];
}

interface HomeViewProps {
  skin: DiceSkinKey;
  theme: ThemeKey;
  meta?: MetaProfile;
  homeDemoVal: number;
  homeDemoCaption: string;
  saveSlots: Array<SaveSlotMeta | null>;
  activeSlotIndex: number;
  veteranCandidate?: CampaignState['hero'] | null;
  onSelectSkin: (skin: DiceSkinKey) => void;
  onSelectTheme: (theme: ThemeKey) => void;
  onOpenSettings: () => void;
  onOpenOnboarding: () => void;
  onOpenDiceVault?: () => void;
  onOpenPrologue?: () => void;
  onOpenAchievements?: () => void;
  onOpenTrainingArena?: () => void;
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
    overrides: HeroOverridesPayload,
  ) => void;
}

const THEME_LABELS: Array<{ key: ThemeKey; label: string }> = [
  { key: 'grimoire', label: 'Grimório' },
  { key: 'parchment', label: 'Pergaminho' },
  { key: 'elven', label: 'Floresta Élfica' },
  { key: 'obsidian', label: 'Obsidiana' },
];

const WIZARD_STEPS: Array<{ step: WizardStep; label: string }> = [
  { step: 1, label: '1. Aparência & Nome' },
  { step: 2, label: '2. Classe & Atributos' },
  { step: 3, label: '3. Cenário & Dificuldade' },
  { step: 4, label: '4. Resumo e Partir' },
];

function createDraftFromPreset(idx: number): CharacterDraft {
  const p = HERO_PRESETS[idx] || HERO_PRESETS[0];
  const raceGuess = p.archetype.split(' ')[0] || 'Humano';
  const race = [
    'Humano',
    'Elfo',
    'Anão',
    'Meio-Elfo',
    'Halfling',
    'Draconato',
    'Tiefling',
    'Gnomo',
  ].includes(raceGuess)
    ? raceGuess
    : 'Humano';

  const raceVisual =
    race === 'Elfo' || race === 'Meio-Elfo'
      ? 'elfo'
      : race === 'Anão'
        ? 'anao'
        : race === 'Draconato'
          ? 'draconato'
          : race === 'Tiefling'
            ? 'tiefling'
            : 'humano';

  return {
    id: generateId(),
    presetIdx: idx,
    name: p.name,
    race,
    archetype: p.archetype,
    background: 'Aventureiro da Estrada',
    alignment: 'Neutro e Bom',
    backstory: '',
    portraitId: p.portraitId,
    portraitUrl: undefined,
    appearance: {
      ...DEFAULT_APPEARANCE,
      raceVisual,
      beardStyle: raceVisual === 'anao' ? 'trancada' : 'none',
    },
    stats: { ...p.stats },
    proficiencies: [...p.proficiencies],
    equipped: { ...p.equipped },
    startingGold: p.startingGold,
  };
}

export function HomeView({
  skin,
  theme,
  meta,
  homeDemoVal,
  homeDemoCaption,
  saveSlots,
  activeSlotIndex,
  veteranCandidate,
  onSelectSkin,
  onSelectTheme,
  onOpenSettings,
  onOpenOnboarding,
  onOpenDiceVault,
  onOpenPrologue,
  onOpenAchievements,
  onOpenTrainingArena,
  onResumeSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onImportSaveFile,
  onDemoRoll,
  onBeginQuest,
}: HomeViewProps) {
  const effectiveMeta = meta || createDefaultMetaProfile();
  const [activeTab, setActiveTab] = useState<HomeTab>('hall');
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);
  const [showWizardTree, setShowWizardTree] = useState(false);
  const [draft, setDraft] = useState<CharacterDraft>(() => createDraftFromPreset(0));
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>('general');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('padrao');
  const [useVeteran, setUseVeteran] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customStars, setCustomStars] = useState(2);
  const [customBiome, setCustomBiome] = useState<ArenaBiome>('road');
  const [customBoss, setCustomBoss] = useState('Senhor das Sombras');
  const [customLocs, setCustomLocs] = useState(['Vila Fronteiriça', 'Bosque Nebuloso', 'Cidadela Perdida']);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [targetSlot, setTargetSlot] = useState<number>(() => {
    const freeIdx = saveSlots.findIndex((s) => s === null);
    return freeIdx >= 0 ? freeIdx : 0;
  });

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const latestSave = saveSlots
    .filter((s): s is SaveSlotMeta => s !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const handleSelectPreset = (idx: number) => {
    setDraft(createDraftFromPreset(idx));
  };

  const handleBegin = () => {
    const preset = HERO_PRESETS[draft.presetIdx] || HERO_PRESETS[0];
    onBeginQuest(scenarioKey, preset, customText, targetSlot, {
      name: draft.name.trim() || preset.name,
      race: draft.race.trim() || undefined,
      archetype: draft.archetype.trim() || preset.archetype,
      background: draft.background.trim() || undefined,
      alignment: draft.alignment.trim() || undefined,
      backstory: draft.backstory.trim() || undefined,
      appearance: draft.appearance,
      stats: draft.stats,
      portraitId: draft.portraitId,
      portraitUrl: draft.portraitUrl,
      proficiencies: draft.proficiencies,
      equipped: draft.equipped,
      startingGold: draft.startingGold,
      difficulty,
      veteranHero: useVeteran && veteranCandidate ? veteranCandidate : undefined,
      customScenarioMeta:
        scenarioKey === 'custom'
          ? {
              stars: customStars,
              biome: customBiome,
              bossName: customBoss.trim() || 'Senhor das Sombras',
              locations: customLocs.filter((l) => l.trim().length > 0),
            }
          : undefined,
    });
  };

  const openCreatorTab = () => {
    setActiveTab('sheet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedScenarioTitle =
    scenarioKey === 'custom' ? 'Reino Forjado' : SCENARIOS[scenarioKey].title;

  const currentPreset = HERO_PRESETS[draft.presetIdx] || HERO_PRESETS[0];
  const scenarioProg = SCENARIO_PROGRESSION[scenarioKey] || SCENARIO_PROGRESSION.general;
  const diffDef = DIFFICULTY_MODIFIERS[difficulty];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-4 pb-12">
      {/* Barra Superior Compacta */}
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
              Mestre de RPG Solo • Edição Tática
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

      {/* Navegação Principal por Abas */}
      <nav
        aria-label="Navegação inicial"
        className="flex flex-wrap gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] p-1.5 shadow-md"
      >
        <button
          type="button"
          onClick={() => setActiveTab('hall')}
          className={`font-heading flex-1 cursor-pointer rounded px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition ${
            activeTab === 'hall'
              ? 'border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] text-[var(--border-brass-bright)] shadow-inner'
              : 'border border-transparent text-[var(--text-sub)] hover:text-[var(--text-ink)]'
          }`}
        >
          🏰 Salão Inicial & Wizard de Aventura
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sheet')}
          className={`font-heading flex-1 cursor-pointer rounded px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition ${
            activeTab === 'sheet'
              ? 'border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)] shadow'
              : 'border border-[var(--border-faint)] bg-[var(--bg-inset)]/70 text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]'
          }`}
        >
          ⚔ Forja de Ficha de Personagem
        </button>
      </nav>

      {activeTab === 'sheet' ? (
        <CharacterSheetCreator
          draft={draft}
          onChangeDraft={setDraft}
          onApplyPreset={handleSelectPreset}
          unlockedFrames={effectiveMeta.unlockedFrames}
          onUseAndChooseScenario={() => {
            setActiveTab('hall');
            setWizardStep(3);
            window.setTimeout(() => {
              document.getElementById('wizard-section')?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
          onStartAdventureNow={handleBegin}
          selectedScenarioTitle={selectedScenarioTitle}
          targetSlot={targetSlot}
        />
      ) : (
        <>
          {/* Hero Banner + Vitrine de Dado */}
          <section className="ornate-frame grid grid-cols-1 items-center gap-6 rounded-lg bg-gradient-to-br from-[var(--bg-scroll)] to-[var(--bg-leather)] p-6 md:grid-cols-[1.35fr_300px]">
            <div>
              <div className="font-heading mb-2 text-[11px] tracking-[0.14em] uppercase text-[var(--border-brass-bright)]">
                ❖ 100% Gratuito Offline • Opcional com Oráculo Gemini ❖
              </div>
              <h1 className="font-display mb-3 text-2xl leading-tight text-[var(--text-ink)] sm:text-3xl">
                Um Mestre de RPG Tático no Seu Navegador
              </h1>
              <p className="mb-4 max-w-[58ch] text-sm text-[var(--text-sub)] sm:text-base">
                Crie seu personagem em camadas vivas, domine o tabuleiro tático visto de cima,
                evolua sua Árvore de Classe e conquiste os <strong>7 cenários</strong> para
                desbloquear todas as <strong>skins de dados 3D</strong>.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('wizard-section')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
                >
                  Iniciar Wizard
                </button>
                <button
                  type="button"
                  onClick={openCreatorTab}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
                >
                  ⚔ Forja Completa
                </button>
                {onOpenPrologue && (
                  <button
                    type="button"
                    onClick={onOpenPrologue}
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-bold uppercase text-emerald-300 hover:border-emerald-400"
                  >
                    🎓 Prólogo (3 min)
                  </button>
                )}
                {onOpenTrainingArena && (
                  <button
                    type="button"
                    onClick={onOpenTrainingArena}
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-bold uppercase text-sky-300 hover:border-sky-400"
                  >
                    ⚔ Arena de Treino
                  </button>
                )}
                {onOpenAchievements && (
                  <button
                    type="button"
                    onClick={onOpenAchievements}
                    className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-bold uppercase text-amber-200 hover:border-amber-300"
                  >
                    🏆 Conquistas ({effectiveMeta.unlockedAchievements.length})
                  </button>
                )}
              </div>
            </div>

            <div
              className="flex flex-col items-center gap-2 rounded-lg border border-[var(--border-brass)] p-4"
              style={{
                background: 'radial-gradient(circle, rgba(207,162,70,0.12) 0%, var(--bg-inset) 72%)',
              }}
            >
              <D20Canvas size={160} skin={skin} value={homeDemoVal} onClick={onDemoRoll} />
              <div className="flex flex-wrap justify-center gap-1">
                {(Object.keys(DICE_SKIN_UNLOCKS) as DiceSkinKey[]).slice(0, 6).map((key) => {
                  const unlocked = isSkinUnlocked(effectiveMeta, key);
                  const label = DICE_SKINS[key]?.name?.split(' ')[0] || key;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? `Equipar ${DICE_SKIN_UNLOCKS[key].label}`
                          : `🔒 ${DICE_SKIN_UNLOCKS[key].unlockHint}`
                      }
                      onClick={() => unlocked && onSelectSkin(key)}
                      className={`font-heading rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase transition ${
                        skin === key
                          ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                          : unlocked
                            ? 'cursor-pointer border-[var(--border-brass)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
                            : 'cursor-not-allowed border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-faint)] opacity-60'
                      }`}
                    >
                      {unlocked ? '' : '🔒 '}
                      {label}
                    </button>
                  );
                })}
              </div>
              {onOpenDiceVault && (
                <button
                  type="button"
                  onClick={onOpenDiceVault}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  💎 Cofre de Dados ({effectiveMeta.unlockedSkins.length}/{Object.keys(DICE_SKIN_UNLOCKS).length})
                </button>
              )}
              <p className="font-heading text-center text-[11px] text-[var(--border-brass-bright)]">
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
                      className={`flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed p-3 text-center transition ${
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

          {/* Criação Livre D&D 5.5e (Fluxo Padrão — Ref: Imagem 2) */}
          <section id="wizard-section" className="flex flex-col gap-3">
            <Dnd55eCreatorWizard
              unlockedFrames={effectiveMeta.unlockedFrames}
              onStartWithHero={(payload) => {
                onBeginQuest(scenarioKey, payload.preset, customText, targetSlot, {
                  name: payload.name,
                  race: payload.race,
                  archetype: payload.archetype,
                  background: payload.background,
                  alignment: payload.alignment,
                  backstory: payload.backstory,
                  appearance: payload.appearance,
                  stats: payload.stats,
                  portraitId: payload.portraitId,
                  proficiencies: payload.proficiencies,
                  equipped: payload.equipped,
                  startingGold: payload.startingGold,
                  difficulty,
                  veteranHero: useVeteran && veteranCandidate ? veteranCandidate : undefined,
                  customScenarioMeta:
                    scenarioKey === 'custom'
                      ? {
                          stars: customStars,
                          biome: customBiome,
                          bossName: customBoss.trim() || 'Senhor das Sombras',
                          locations: customLocs.filter((l) => l.trim().length > 0),
                        }
                      : undefined,
                });
              }}
            />
          </section>

          {/* Wizard Detalhado de Cenário & Dificuldade */}
          <section id="scenario-wizard-section" className="ornate-frame flex flex-col gap-4 rounded-lg bg-[var(--bg-scroll)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-faint)] pb-3">
              <div>
                <span className="font-heading text-[10px] font-bold tracking-[0.14em] uppercase text-[var(--border-brass-bright)]">
                  ❖ Wizard de Nova Aventura ❖
                </span>
                <h2 className="font-display text-xl text-[var(--text-ink)]">
                  Prepare Sua Jornada em 4 Passos
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WIZARD_STEPS.map((st) => (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => setWizardStep(st.step)}
                    className={`font-heading cursor-pointer rounded-full border px-3 py-1 text-[10.5px] font-bold uppercase transition ${
                      wizardStep === st.step
                        ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                        : wizardStep > st.step
                          ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                          : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                    }`}
                  >
                    {wizardStep > st.step ? '✓ ' : ''}
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {wizardStep === 1 && (
              <div className="flex flex-col gap-4 animate-fade-slide">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="font-heading text-[10.5px] uppercase text-[var(--text-sub)]">
                      Nome do Herói
                    </span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-heading text-[10.5px] uppercase text-[var(--text-sub)]">
                      Antecedente / Vocação
                    </span>
                    <input
                      type="text"
                      value={draft.background}
                      onChange={(e) => setDraft({ ...draft, background: e.target.value })}
                      className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
                    />
                  </label>
                </div>
                <CharacterStudio
                  appearance={draft.appearance || DEFAULT_APPEARANCE}
                  equipped={draft.equipped}
                  unlockedFrames={effectiveMeta.unlockedFrames}
                  heroName={draft.name}
                  heroArchetype={draft.archetype}
                  onChange={(appearance) => setDraft({ ...draft, appearance })}
                  compact
                />
              </div>
            )}

            {wizardStep === 2 && (
              <div className="flex flex-col gap-4 animate-fade-slide">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {HERO_PRESETS.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(idx)}
                      className={`flex cursor-pointer flex-col gap-1 rounded-md border p-3 text-left transition hover:-translate-y-0.5 ${
                        draft.presetIdx === idx
                          ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] ring-1 ring-[var(--border-brass-bright)]'
                          : 'border-[var(--border-faint)] bg-[var(--bg-inset)] hover:border-[var(--border-brass)]'
                      }`}
                    >
                      <strong className="font-heading text-xs text-[var(--border-brass-bright)]">
                        {p.name}
                      </strong>
                      <span className="text-[11px] font-bold text-[var(--text-ink)]">
                        {p.archetype}
                      </span>
                      <span className="line-clamp-2 text-[10px] text-[var(--text-sub)]">
                        {p.desc}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
                  <div className="flex flex-wrap gap-1.5 text-[10.5px]">
                    {STAT_KEYS.map((k) => (
                      <span
                        key={k}
                        className="font-heading rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[var(--text-ink)]"
                      >
                        {k} {draft.stats[k]} ({fmtMod(statMod(draft.stats[k]))})
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowWizardTree((v) => !v)}
                      className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)]"
                    >
                      {showWizardTree ? 'Ocultar Class Tree' : 'Ver Árvore da Classe'}
                    </button>
                    <button
                      type="button"
                      onClick={openCreatorTab}
                      className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-1 text-[10px] uppercase text-[var(--text-sub)]"
                    >
                      Editar Atributos (PB / 4d6)
                    </button>
                  </div>
                </div>

                {showWizardTree && (
                  <ClassTreePanel
                    presetId={currentPreset.id}
                    heroLevel={1}
                    talentPoints={0}
                    unlockedTalents={[]}
                    currentResource={10}
                    maxResource={10}
                    gold={draft.startingGold}
                    previewOnly
                  />
                )}
              </div>
            )}

            {wizardStep === 3 && (
              <div className="flex flex-col gap-4 animate-fade-slide">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {SCENARIO_ORDER.map((key) => {
                    const sc = SCENARIOS[key];
                    const prog = SCENARIO_PROGRESSION[key] || SCENARIO_PROGRESSION.general;
                    const unlocked = isScenarioUnlocked(effectiveMeta, key);
                    const completed = effectiveMeta.completedScenarios.includes(key);
                    const bestDiff = effectiveMeta.bestDifficultyByScenario[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && setScenarioKey(key)}
                        className={`flex flex-col overflow-hidden rounded-md border bg-[var(--bg-inset)] text-left transition ${
                          !unlocked
                            ? 'cursor-not-allowed border-[var(--border-faint)] opacity-55'
                            : scenarioKey === key
                              ? 'cursor-pointer border-[var(--border-brass-bright)] ring-1 ring-[var(--border-brass-bright)]'
                              : 'cursor-pointer border-[var(--border-brass)] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="relative flex h-20 items-center justify-center border-b border-[var(--border-faint)] bg-gradient-to-b from-[var(--bg-inset)] to-[var(--bg-leather)] text-[var(--border-brass-bright)]">
                          <ScenarioArt scenarioKey={key} />
                          <span className="font-heading absolute top-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] text-amber-300">
                            {renderStars(prog.stars)}
                          </span>
                          {completed && (
                            <span className="font-heading absolute top-1.5 left-1.5 rounded bg-emerald-800/90 px-1.5 py-0.5 text-[9px] font-bold text-emerald-100">
                              ✓ {bestDiff ? DIFFICULTY_MODIFIERS[bestDiff].label : 'Vencido'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 p-3">
                          <span className="font-heading text-[9.5px] uppercase text-[var(--border-brass-bright)]">
                            {unlocked ? `Nv. rec. ${prog.recommendedLevel} • ${sc.tag}` : `🔒 Exige ${prog.requiredCompletions} cenários`}
                          </span>
                          <strong className="font-heading text-xs text-[var(--text-ink)]">
                            {sc.title}
                          </strong>
                          <p className="line-clamp-2 text-[11px] text-[var(--text-sub)]">{sc.desc}</p>
                          <span className="mt-1 text-[9.5px] text-amber-200/80">
                            🎲 Desbloqueia: {prog.unlockSkinLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Dificuldade */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {(Object.keys(DIFFICULTY_MODIFIERS) as DifficultyMode[]).map((dk) => {
                    const d = DIFFICULTY_MODIFIERS[dk];
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => setDifficulty(dk)}
                        className={`flex cursor-pointer flex-col gap-0.5 rounded-md border p-2.5 text-left ${
                          difficulty === dk
                            ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)]'
                            : 'border-[var(--border-faint)] bg-[var(--bg-inset)]'
                        }`}
                      >
                        <strong className="font-heading text-xs text-[var(--border-brass-bright)]">
                          {d.permadeath ? '☠ ' : ''}
                          {d.label}
                        </strong>
                        <span className="text-[10.5px] text-[var(--text-sub)]">{d.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Editor Avançado de Cenário Customizado */}
                {scenarioKey === 'custom' && (
                  <div className="grid grid-cols-1 gap-3 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-4 md:grid-cols-2">
                    <label className="flex flex-col gap-1 md:col-span-2">
                      <span className="font-heading text-[10.5px] uppercase text-[var(--text-sub)]">
                        Premissa & Cena de Abertura
                      </span>
                      <textarea
                        rows={2}
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        placeholder="Ex.: Uma abadia fortificada nas montanhas geladas guarda uma espada caída das estrelas..."
                        className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-3 py-2 text-sm text-[var(--text-ink)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
                        Dificuldade (1★–5★)
                      </span>
                      <select
                        value={customStars}
                        onChange={(e) => setCustomStars(Number(e.target.value))}
                        className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
                      >
                        {[1, 2, 3, 4, 5].map((s) => (
                          <option key={s} value={s}>{renderStars(s)} ({s}★)</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
                        Bioma da Arena Tática
                      </span>
                      <select
                        value={customBiome}
                        onChange={(e) => setCustomBiome(e.target.value as ArenaBiome)}
                        className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
                      >
                        <option value="road">Estrada / Ponte</option>
                        <option value="tavern">Taverna</option>
                        <option value="citadel">Cidadela de Pedra</option>
                        <option value="catacombs">Catacumbas</option>
                        <option value="ship">Convés de Navio</option>
                        <option value="lava">Caverna de Lava</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
                        Chefe Final
                      </span>
                      <input
                        type="text"
                        value={customBoss}
                        onChange={(e) => setCustomBoss(e.target.value)}
                        className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">
                        3 Locais (separados por vírgula)
                      </span>
                      <input
                        type="text"
                        value={customLocs.join(', ')}
                        onChange={(e) => setCustomLocs(e.target.value.split(',').map((s) => s.trim()))}
                        className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-1.5 text-xs text-[var(--text-ink)]"
                      />
                    </label>
                  </div>
                )}

                {veteranCandidate && (
                  <label className="flex cursor-pointer items-center gap-2 rounded border border-amber-400/60 bg-amber-950/30 p-3 text-xs text-amber-200">
                    <input
                      type="checkbox"
                      checked={useVeteran}
                      onChange={(e) => setUseVeteran(e.target.checked)}
                      className="accent-[var(--gold-primary)]"
                    />
                    <strong>Importar Herói Veterano (NG+):</strong> Levar {veteranCandidate.name} (Nv.{veteranCandidate.level}) com seus equipamentos e talentos para este cenário!
                  </label>
                )}
              </div>
            )}

            {wizardStep === 4 && (
              <div className="grid grid-cols-1 gap-4 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-4 md:grid-cols-[180px_1fr] animate-fade-slide">
                <div className="flex justify-center">
                  <CharacterAvatarRenderer
                    appearance={draft.appearance || DEFAULT_APPEARANCE}
                    equipped={draft.equipped}
                    size={156}
                    viewModeOverride="bust"
                  />
                </div>
                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl text-[var(--border-brass-bright)]">
                      {useVeteran && veteranCandidate ? veteranCandidate.name : draft.name}
                    </h3>
                    <p className="text-sm text-[var(--text-ink)]">
                      {draft.race} • {draft.archetype} • {selectedScenarioTitle} ({renderStars(scenarioProg.stars)})
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-sub)]">
                      Dificuldade: <strong>{diffDef.label}</strong> • Chefe:{' '}
                      <strong>{scenarioKey === 'custom' ? customBoss : scenarioProg.bossName}</strong> •
                      Recompensa de Skin: <strong>{scenarioProg.unlockSkinLabel}</strong>
                    </p>
                    <p className="mt-1 text-[11px] italic text-emerald-300">
                      ❖ Funciona 100% grátis offline com o Mestre Local. Você pode ativar o Oráculo Gemini a qualquer momento em Configurações.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBegin}
                      className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-6 py-3 text-sm font-bold tracking-wider uppercase text-[var(--gold-ink)] shadow-lg hover:bg-[var(--gold-hover)]"
                    >
                      Abrir o Grimório no Slot {targetSlot + 1} →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Rodapé do Wizard */}
            <div className="flex items-center justify-between border-t border-[var(--border-faint)] pt-3">
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep((s) => Math.max(1, s - 1) as WizardStep)}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-sub)] disabled:opacity-40"
              >
                ← Voltar
              </button>
              {wizardStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => Math.min(4, s + 1) as WizardStep)}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-5 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
                >
                  Próximo Passo →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBegin}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-5 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
                >
                  Partir Agora →
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
