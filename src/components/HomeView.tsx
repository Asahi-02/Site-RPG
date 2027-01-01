import { useEffect, useRef, useState } from 'react';
import {
  DICE_SKINS,
  HERO_PRESETS,
  SCENARIOS,
  SCENARIO_ORDER,
} from '../data/presets';
import { fitPointBuyStats } from '../data/rules';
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
import { loadCampaignFromSlot, MAX_SAVE_SLOTS } from '../engine/storage';
import { exportCampaignAsJson } from '../utils/export';
import { SRD_52_LICENSE_ATTRIBUTION } from '../data/srd52/types';
import { DICE_ART, HOME_BACKDROP } from '../utils/assets';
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
import { D20Canvas } from './D20Canvas';
import { DEFAULT_APPEARANCE } from './character/CharacterAvatarRenderer';
import { Dnd55eCreatorWizard } from './character/Dnd55eCreatorWizard';
import { ScenarioArt } from './icons/ScenarioArt';
import {
  BookOpenEmblem,
  CastleEmblem,
  DiceEmblem,
  LockEmblem,
  ShieldEmblem,
  SwordsEmblem,
  TrophyEmblem,
} from './icons/UiEmblems';

type HomeTab = 'hall' | 'sheet';

export interface HeroOverridesPayload {
  name: string;
  title?: string;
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
  expertises?: SkillName[];
  equipped: Record<SlotKey, string>;
  startingGold: number;
  maxHp?: number;
  difficulty?: DifficultyMode;
  originFeat?: string;
  cantrips?: string[];
  level1Spells?: string[];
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
  onOpenSrdCompendium?: () => void;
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
    stats: fitPointBuyStats({ ...p.stats }),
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
  onOpenSrdCompendium,
  onResumeSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onImportSaveFile,
  onDemoRoll,
  onBeginQuest,
}: HomeViewProps) {
  const effectiveMeta = meta || createDefaultMetaProfile();
  const [activeTab, setActiveTab] = useState<HomeTab>('hall');
  const [draft, setDraft] = useState<CharacterDraft>(() => createDraftFromPreset(0));
  const [scenarioKey, setScenarioKey] = useState<ScenarioKey>('general');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('padrao');
  const [useVeteran, setUseVeteran] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customStars, setCustomStars] = useState(2);
  const [customBiome, setCustomBiome] = useState<ArenaBiome>('road');
  const [customBoss, setCustomBoss] = useState('Senhor das Sombras');
  const [customLocs, setCustomLocs] = useState([
    'Vila Fronteiriça',
    'Bosque Nebuloso',
    'Cidadela Perdida',
  ]);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<number | null>(null);
  const [confirmOverwritePayload, setConfirmOverwritePayload] = useState<{
    slotIndex: number;
    run: () => void;
  } | null>(null);
  const [targetSlot, setTargetSlot] = useState<number>(() => {
    const freeIdx = saveSlots.findIndex((s) => s === null);
    return freeIdx >= 0 ? freeIdx : 0;
  });

  // DIEGO-03: resync targetSlot whenever saveSlots change (e.g. after delete or F5 with 5/5 full)
  useEffect(() => {
    setTargetSlot((cur) => {
      if (cur < 0 || cur >= saveSlots.length) {
        const freeIdx = saveSlots.findIndex((s) => s === null);
        return freeIdx >= 0 ? freeIdx : 0;
      }
      if (saveSlots[cur] !== null) {
        const freeIdx = saveSlots.findIndex((s) => s === null);
        if (freeIdx >= 0) return freeIdx;
      }
      return cur;
    });
  }, [saveSlots]);

  const requestStartInSlot = (slotIdx: number, run: () => void) => {
    if (saveSlots[slotIdx] !== null) {
      setConfirmOverwritePayload({ slotIndex: slotIdx, run });
      return;
    }
    run();
  };

  const importInputRef = useRef<HTMLInputElement | null>(null);

  // DIEGO-07: preload all 10 dice vault studio sprites on Home mount so DiceVaultModal opens instantaneously
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    Object.values(DICE_ART).forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  const latestSave = saveSlots
    .filter((s): s is SaveSlotMeta => s !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];

  const handleSelectPreset = (idx: number) => {
    setDraft(createDraftFromPreset(idx));
  };

  const handleBegin = () => {
    const preset = HERO_PRESETS[draft.presetIdx] || HERO_PRESETS[0];
    requestStartInSlot(targetSlot, () =>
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
      }),
    );
  };

  const selectedScenarioTitle =
    scenarioKey === 'custom' ? 'Reino Forjado' : SCENARIOS[scenarioKey].title;
  const diffDef = DIFFICULTY_MODIFIERS[difficulty];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1380px] flex-col gap-5 overflow-x-clip px-4 py-4 pb-14 sm:px-6">
      {/* Barra Superior da Mesa do Mestre */}
      <header className="surface-leather flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#9d7734] px-4 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d9ac4e] bg-[#140d07] text-[#e5be67] shadow-inner">
            <ShieldEmblem size={24} />
          </span>
          <div>
            <span className="font-display block text-lg leading-tight tracking-wide text-[#f2c96b]">
              Crônicas D20
            </span>
            <span className="block text-xs italic text-[#cbb48c]">
              Mesa do Mestre • RPG Solo Edição D&amp;D 5.5e
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={theme}
            onChange={(e) => onSelectTheme(e.target.value as ThemeKey)}
            aria-label="Selecionar tema visual"
            className="font-heading cursor-pointer rounded border border-[#9d7734] bg-[#140d08] px-2.5 py-1.5 text-[11px] font-bold uppercase text-[#f4e8ce]"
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
            className="font-heading min-h-[36px] cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-2.5 py-1.5 text-[11px] font-bold text-[#e5be67] hover:border-[#f2c96b] md:min-h-0"
          >
            ? Guia
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="font-heading min-h-[36px] cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-3 py-1.5 text-[11px] font-bold uppercase text-[#f4e8ce] hover:border-[#f2c96b] md:min-h-0"
          >
            Importar Save (.json)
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
            className="font-heading min-h-[36px] cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-3 py-1.5 text-[11px] font-bold uppercase text-[#f4e8ce] hover:border-[#f2c96b] md:min-h-0"
          >
            Oráculo IA
          </button>
          {latestSave && (
            <button
              type="button"
              onClick={() => onResumeSlot(latestSave.slotIndex)}
              className="font-heading min-h-[36px] cursor-pointer rounded border border-[#d9ac4e] bg-[#2a1c11] px-3.5 py-1.5 text-[11px] font-bold uppercase text-[#f2c96b] hover:bg-[#3a2616] md:min-h-0"
            >
              Continuar ({latestSave.heroName} Nv.{latestSave.level})
            </button>
          )}
        </div>
      </header>

      {/* Navegação Principal por Abas */}
      <nav
        aria-label="Navegação inicial"
        className="surface-leather grid grid-cols-1 gap-2 rounded-md border border-[#8b6830] p-1.5 shadow-md sm:grid-cols-2"
      >
        <button
          type="button"
          onClick={() => setActiveTab('hall')}
          className={`font-heading flex min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition md:min-h-0 ${
            activeTab === 'hall'
              ? 'border border-[#d9ac4e] bg-[#2e1f12] text-[#f2c96b] shadow-inner'
              : 'border border-transparent text-[#cbb48c] hover:text-[#f4e8ce]'
          }`}
        >
          <CastleEmblem size={15} /> Modo Guiado (4 Passos) • Mesa &amp; Cenários
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sheet')}
          className={`font-heading flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition md:min-h-0 ${
            activeTab === 'sheet'
              ? 'border border-[#d9ac4e] bg-[#2e1f12] text-[#f2c96b] shadow-inner'
              : 'border border-[#8b6830]/50 bg-[#140d07]/60 text-[#e5be67] hover:border-[#d9ac4e]'
          }`}
        >
          <SwordsEmblem size={15} /> Folha Completa / Biblioteca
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
            window.setTimeout(() => {
              document.getElementById('scenario-section')?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
          onStartAdventureNow={handleBegin}
          selectedScenarioTitle={selectedScenarioTitle}
          targetSlot={targetSlot}
        />
      ) : (
        <>
          {/* Hero Banner Ilustrado — Mesa do Mestre (Ref: ref-01-mesa-do-mestre-hub) */}
          <section className="ornate-frame relative overflow-hidden rounded-lg">
            <img
              src={HOME_BACKDROP}
              alt="Mesa de madeira iluminada por velas com mapa, dados e lampião"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0e0804]/92 via-[#120b06]/78 to-[#0e0804]/85"
            />
            <div className="relative grid grid-cols-1 items-center gap-6 p-6 md:grid-cols-[1.35fr_290px] lg:p-8">
              <div>
                <div className="font-heading mb-2 text-[11px] tracking-[0.18em] uppercase text-[#e5be67]">
                  ❖ Gratuito Offline • Opcional com Oráculo Gemini ❖
                </div>
                <h1 className="font-display mb-3 text-2xl leading-tight text-[#f9eed6] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-4xl">
                  Crônicas D20: A Mesa do Mestre
                </h1>
                <p className="mb-5 max-w-[56ch] text-sm text-[#e0cca8] drop-shadow sm:text-base">
                  Forje seu herói no fólio D&amp;D 5.5e, comande batalhas táticas vistas de cima,
                  evolua sua Árvore de Habilidades e conquiste os <strong>7 cenários oficiais</strong> (+ Reino Autoral) para
                  quebrar as correntes das <strong>skins de D20</strong>.
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('wizard-section')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="btn-brass font-heading flex cursor-pointer items-center gap-2 rounded px-5 py-2.5 text-xs font-bold uppercase"
                  >
                    <BookOpenEmblem size={14} /> Criar Herói &amp; Jogar
                  </button>
                  {onOpenPrologue && (
                    <button
                      type="button"
                      onClick={onOpenPrologue}
                      className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#568f68] bg-[#13261a]/90 px-4 py-2 text-xs font-bold uppercase text-emerald-200 hover:border-emerald-300"
                    >
                      Prólogo (3 min)
                    </button>
                  )}
                  {onOpenTrainingArena && (
                    <button
                      type="button"
                      onClick={onOpenTrainingArena}
                      className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#547b99] bg-[#12202c]/90 px-4 py-2 text-xs font-bold uppercase text-sky-200 hover:border-sky-300"
                    >
                      <SwordsEmblem size={13} /> Arena de Treino
                    </button>
                  )}
                  {onOpenAchievements && (
                    <button
                      type="button"
                      onClick={onOpenAchievements}
                      className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#9d7734] bg-[#1f150c]/90 px-4 py-2 text-xs font-bold uppercase text-[#f2c96b] hover:border-[#f2c96b]"
                    >
                      <TrophyEmblem size={13} /> Conquistas ({effectiveMeta.unlockedAchievements.length})
                    </button>
                  )}
                </div>
              </div>

              {/* Pedestal de Dado em Destaque */}
              <div className="flex flex-col items-center gap-2.5 rounded-lg border border-[#8b6830]/55 bg-[#140d08]/92 p-4 shadow-[0_14px_32px_rgba(0,0,0,0.75)]">
                {DICE_ART[skin] ? (
                  <button
                    type="button"
                    onClick={onDemoRoll}
                    aria-label="Rolar dado de demonstração"
                    className="group relative cursor-pointer overflow-hidden rounded-md border border-[#d9ac4e]/60 shadow-[0_0_24px_rgba(207,162,70,0.22)]"
                  >
                    <img
                      src={DICE_ART[skin]}
                      alt={`Dado D20 ${DICE_SKINS[skin]?.name || skin}`}
                      className="h-36 w-36 object-cover transition duration-300 group-hover:scale-105"
                    />
                  </button>
                ) : (
                  <D20Canvas size={144} skin={skin} value={homeDemoVal} onClick={onDemoRoll} />
                )}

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
                            : DICE_SKIN_UNLOCKS[key].unlockHint
                        }
                        onClick={() => unlocked && onSelectSkin(key)}
                        className={`font-heading flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase transition ${
                          skin === key
                            ? 'btn-brass'
                            : unlocked
                              ? 'cursor-pointer border-[#9d7734] bg-[#2a1c11] text-[#dfcbab]'
                              : 'cursor-not-allowed border-[#524334] bg-[#140d08] text-[#8a765c] opacity-65'
                        }`}
                      >
                        {!unlocked && <LockEmblem size={8} />}
                        {label}
                      </button>
                    );
                  })}
                  {Object.keys(DICE_SKIN_UNLOCKS).length > 6 && onOpenDiceVault && (
                    <button
                      type="button"
                      onClick={onOpenDiceVault}
                      className="font-heading cursor-pointer rounded-full border border-[#8b6830] bg-[#1b120b] px-2 py-0.5 text-[9px] font-bold uppercase text-[#e5be67] hover:border-[#f2c96b]"
                    >
                      +{Object.keys(DICE_SKIN_UNLOCKS).length - 6} no Cofre
                    </button>
                  )}
                </div>

                {onOpenDiceVault && (
                  <button
                    type="button"
                    onClick={onOpenDiceVault}
                    className="font-heading flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded border border-[#a98137]/80 bg-[#23170d] px-3.5 py-1 text-[10px] font-bold uppercase text-[#e5be67] hover:border-[#f2c96b] md:min-h-0"
                  >
                    <DiceEmblem size={13} /> Cofre de Dados ({effectiveMeta.unlockedSkins.length}/
                    {Object.keys(DICE_SKIN_UNLOCKS).length})
                  </button>
                )}
                <p className="font-heading text-center text-[10px] text-[#e5be67]">
                  {homeDemoCaption}
                </p>
              </div>
            </div>
          </section>

          {/* Slots de Campanha */}
          <section className="flex flex-col gap-2.5">
            <div className="font-heading flex items-center gap-3 text-xs tracking-[0.16em] uppercase text-[#e5be67]">
              <span className="h-px flex-1 bg-[#8b6830]/45" />
              <span>❖ Tomos Salvos ({saveSlots.filter(Boolean).length}/{MAX_SAVE_SLOTS}) ❖</span>
              <span className="h-px flex-1 bg-[#8b6830]/45" />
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
                      className={`surface-leather flex min-h-[82px] cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed p-3 text-center transition ${
                        isSelectedTarget
                          ? 'border-[#f2c96b] shadow-[0_0_12px_rgba(242,201,107,0.22)]'
                          : 'border-[#7c5c2e]/60 hover:border-[#cfa246]'
                      }`}
                    >
                      <span className="font-heading text-[10px] font-bold uppercase text-[#e5be67]">
                        Slot {idx + 1} • Livre
                      </span>
                      <span className="text-[11px] italic text-[#b59f79]">
                        {isSelectedTarget ? 'Nova jornada será salva aqui' : 'Clique para selecionar'}
                      </span>
                    </button>
                  );
                }
                const dateStr = new Date(slot.updatedAt).toLocaleDateString('pt-BR');
                return (
                  <div
                    key={slot.campaignId}
                    className={`ornate-brass-card flex flex-col justify-between gap-2 rounded-md p-3 ${
                      activeSlotIndex === idx ? 'ring-1 ring-[#f2c96b]' : ''
                    }`}
                  >
                    <div>
                      <span className="font-heading block text-[9.5px] uppercase text-[#e5be67]">
                        Slot {idx + 1} • {dateStr}
                      </span>
                      <strong className="font-heading block truncate text-xs text-[#f4e8ce]">
                        {slot.heroName} (Nv.{slot.level})
                      </strong>
                      <span className="block truncate text-[11px] italic text-[#cbb48c]">
                        {slot.scenarioTitle}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => onResumeSlot(idx)}
                        className="btn-brass font-heading flex-1 cursor-pointer rounded px-2 py-1 text-[9.5px] font-bold uppercase"
                      >
                        Carregar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSlot(idx)}
                        title="Duplicar para slot livre"
                        aria-label="Duplicar slot"
                        className="font-heading min-h-[44px] min-w-[44px] cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-1.5 py-1 text-[10px] text-[#cbb48c] md:min-h-0 md:min-w-0 md:text-[9.5px]"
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
                          className="btn-wax font-heading min-h-[44px] min-w-[44px] cursor-pointer rounded px-2 py-1 text-[10px] font-bold uppercase md:min-h-0 md:min-w-0 md:px-1.5 md:text-[9.5px]"
                        >
                          OK
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlot(idx)}
                          title="Excluir slot"
                          aria-label="Excluir slot"
                          className="font-heading min-h-[44px] min-w-[44px] cursor-pointer rounded border border-[#8b6830] bg-[#140d08] px-2 py-1 text-sm text-rose-300 md:min-h-0 md:min-w-0 md:px-1.5 md:text-[9.5px]"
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

          {/* Seletor Ilustrado dos 7 Cenários + Dificuldade */}
          <section id="scenario-section" className="surface-leather ornate-frame flex flex-col gap-4 rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8b6830]/45 pb-2.5">
              <div>
                <span className="font-heading text-[10px] font-bold tracking-[0.18em] uppercase text-[#e5be67]">
                  ❖ Escolha Seu Destino ❖
                </span>
                <h2 className="font-display text-xl text-[#f4e8ce]">
                  Cenários e Dificuldade da Campanha
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(DIFFICULTY_MODIFIERS) as DifficultyMode[]).map((dk) => {
                  const d = DIFFICULTY_MODIFIERS[dk];
                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => setDifficulty(dk)}
                      className={`font-heading min-h-[36px] cursor-pointer rounded border px-3 py-1 text-[10px] font-bold uppercase transition md:min-h-0 ${
                        difficulty === dk
                          ? 'btn-brass'
                          : 'border-[#7c5c2e]/70 bg-[#140d08] text-[#cbb48c] hover:border-[#cfa246]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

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
                    className={`group flex flex-col overflow-hidden rounded-md border text-left transition ${
                      !unlocked
                        ? 'cursor-not-allowed border-[#4a3b2c] bg-[#140f0b] opacity-60'
                        : scenarioKey === key
                          ? 'cursor-pointer border-[#f2c96b] bg-[#2a1c11] ring-2 ring-[#f2c96b]/60 shadow-[0_0_20px_rgba(242,201,107,0.22)]'
                          : 'cursor-pointer border-[#8b6830] bg-[#1c130b] hover:-translate-y-0.5 hover:border-[#d9ac4e]'
                    }`}
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#8b6830]/50 bg-[#160f09]">
                      <ScenarioArt
                        scenarioKey={key}
                        cover
                        eager={SCENARIO_ORDER.indexOf(key) < 4}
                        className="border-0 transition duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 ${
                          key === 'citadel' || key === 'catacombs'
                            ? 'bg-gradient-to-t from-[#120b06]/65 via-transparent to-[#120b06]/20'
                            : 'bg-gradient-to-t from-[#120b06]/82 via-transparent to-[#120b06]/30'
                        }`}
                      />
                      <span className="font-heading absolute top-2 right-2 rounded border border-[#a98137]/60 bg-black/75 px-1.5 py-0.5 text-[9.5px] text-[#f2c96b]">
                        {renderStars(prog.stars)}
                      </span>
                      {completed && (
                        <span className="font-heading absolute top-2 left-2 rounded border border-emerald-400/60 bg-emerald-950/90 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200">
                          ✓ {bestDiff ? DIFFICULTY_MODIFIERS[bestDiff].label : 'Vencido'}
                        </span>
                      )}
                      {!unlocked && (
                        <span className="font-heading absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[9.5px] text-[#d9c49d]">
                          <LockEmblem size={10} /> Exige {prog.requiredCompletions} vitórias
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 p-3">
                      <span className="font-heading text-[9.5px] uppercase text-[#e5be67]">
                        Nv. rec. {prog.recommendedLevel} • {sc.tag}
                      </span>
                      <strong className="font-heading text-xs text-[#f4e8ce]">{sc.title}</strong>
                      <p className="line-clamp-2 text-[11px] text-[#cbb48c]">{sc.desc}</p>
                      <span className="mt-1 flex items-center gap-1 text-[9.5px] text-[#f2c96b]/85">
                        <DiceEmblem size={10} /> Desbloqueia: {prog.unlockSkinLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {scenarioKey === 'custom' && (
              <div className="grid grid-cols-1 gap-3 rounded-md border border-[#9d7734] bg-[#140d08]/90 p-4 md:grid-cols-2">
                <label className="flex flex-col gap-1 md:col-span-2">
                  <span className="font-heading text-[10.5px] uppercase text-[#cbb48c]">
                    Premissa &amp; Cena de Abertura
                  </span>
                  <textarea
                    rows={2}
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Ex.: Uma abadia fortificada nas montanhas geladas guarda uma espada caída das estrelas..."
                    className="rounded border border-[#8b6830] bg-[#1f150c] px-3 py-2 text-sm text-[#f4e8ce]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[10px] uppercase text-[#cbb48c]">
                    Dificuldade (1★–5★)
                  </span>
                  <select
                    value={customStars}
                    onChange={(e) => setCustomStars(Number(e.target.value))}
                    className="rounded border border-[#8b6830] bg-[#1f150c] px-2 py-1.5 text-xs text-[#f4e8ce]"
                  >
                    {[1, 2, 3, 4, 5].map((s) => (
                      <option key={s} value={s}>
                        {renderStars(s)} ({s}★)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[10px] uppercase text-[#cbb48c]">
                    Bioma da Arena Tática
                  </span>
                  <select
                    value={customBiome}
                    onChange={(e) => setCustomBiome(e.target.value as ArenaBiome)}
                    className="rounded border border-[#8b6830] bg-[#1f150c] px-2 py-1.5 text-xs text-[#f4e8ce]"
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
                  <span className="font-heading text-[10px] uppercase text-[#cbb48c]">
                    Chefe Final
                  </span>
                  <input
                    type="text"
                    value={customBoss}
                    onChange={(e) => setCustomBoss(e.target.value)}
                    className="rounded border border-[#8b6830] bg-[#1f150c] px-2 py-1.5 text-xs text-[#f4e8ce]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-heading text-[10px] uppercase text-[#cbb48c]">
                    3 Locais (separados por vírgula)
                  </span>
                  <input
                    type="text"
                    value={customLocs.join(', ')}
                    onChange={(e) =>
                      setCustomLocs(e.target.value.split(',').map((s) => s.trim()))
                    }
                    className="rounded border border-[#8b6830] bg-[#1f150c] px-2 py-1.5 text-xs text-[#f4e8ce]"
                  />
                </label>
              </div>
            )}

            {veteranCandidate && (
              <label className="flex cursor-pointer items-center gap-2 rounded border border-[#d9ac4e]/60 bg-[#2a1c0d] p-3 text-xs text-[#f2c96b]">
                <input
                  type="checkbox"
                  checked={useVeteran}
                  onChange={(e) => setUseVeteran(e.target.checked)}
                />
                <strong>Importar Herói Veterano (NG+):</strong> Levar {veteranCandidate.name} (Nv.
                {veteranCandidate.level}) com seus equipamentos e talentos para este cenário!
              </label>
            )}
          </section>

          {/* ÚNICO Wizard de Criação Livre D&D 5.5e (Fólio Aberto) */}
          <section id="wizard-section" className="flex flex-col gap-3">
            <Dnd55eCreatorWizard
              unlockedFrames={effectiveMeta.unlockedFrames}
              scenarioLabel={selectedScenarioTitle}
              difficultyLabel={diffDef.label}
              targetSlot={targetSlot}
              onStartWithHero={(payload) => {
                requestStartInSlot(targetSlot, () =>
                  onBeginQuest(scenarioKey, payload.preset, customText, targetSlot, {
                    name: payload.name,
                    title: payload.title,
                    race: payload.race,
                    archetype: payload.archetype,
                    background: payload.background,
                    alignment: payload.alignment,
                    backstory: payload.backstory,
                    appearance: payload.appearance,
                    stats: payload.stats,
                    portraitId: payload.portraitId,
                    proficiencies: payload.proficiencies,
                    expertises: payload.expertises,
                    equipped: payload.equipped,
                    startingGold: payload.startingGold,
                    maxHp: payload.maxHp,
                    originFeat: payload.originFeat,
                    cantrips: payload.cantrips,
                    level1Spells: payload.level1Spells,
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
                  }),
                );
              }}
            />
          </section>
        </>
      )}

      {/* Modal de Confirmação de Sobrescrita de Slot Ocupado (DIEGO-03) */}
      {confirmOverwritePayload && saveSlots[confirmOverwritePayload.slotIndex] && (() => {
        const existing = saveSlots[confirmOverwritePayload.slotIndex]!;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar substituição de tomo salvo"
          >
            <div className="ornate-frame flex w-full max-w-md flex-col gap-3 rounded-lg bg-[var(--bg-scroll)] p-5 text-[var(--text-ink)]">
              <span className="font-heading text-[10px] font-bold tracking-[0.16em] uppercase text-amber-400">
                Slot {confirmOverwritePayload.slotIndex + 1} Ocupado
              </span>
              <h3 className="font-display text-lg text-[var(--border-brass-bright)]">
                Substituir Campanha Salva?
              </h3>
              <div className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
                <strong className="font-heading block text-[#f4e8ce]">
                  {existing.heroName} (Nível {existing.level})
                </strong>
                <span className="block text-[#cbb48c]">{existing.scenarioTitle}</span>
                <span className="text-[10px] text-[#9f8967]">
                  Última sessão: {new Date(existing.updatedAt).toLocaleString('pt-BR')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const full = loadCampaignFromSlot(confirmOverwritePayload.slotIndex);
                  if (full) exportCampaignAsJson(full);
                }}
                className="font-heading min-h-[44px] cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/40 px-3 py-2 text-[10.5px] font-bold uppercase text-emerald-200 hover:border-emerald-300"
              >
                Exportar Backup JSON antes de substituir
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOverwritePayload(null)}
                  className="font-heading min-h-[44px] flex-1 cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-[10.5px] font-bold uppercase text-[var(--text-sub)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const run = confirmOverwritePayload.run;
                    setConfirmOverwritePayload(null);
                    run();
                  }}
                  className="btn-wax font-heading min-h-[44px] flex-1 cursor-pointer rounded px-3 py-2 text-[10.5px] font-bold uppercase"
                >
                  Substituir Slot {confirmOverwritePayload.slotIndex + 1}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Rodapé Legal Obrigatório CC-BY-4.0 (SRD 5.2 p. 1) */}
      <footer className="ornate-frame mt-2 flex flex-col gap-2 rounded-md bg-[#160f09]/92 px-4 py-3 text-[10px] text-[#b59f79]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-[#e5be67]">
            Crônicas D20 • Motor D&amp;D 5.5 (SRD 5.2)
          </span>
          {onOpenSrdCompendium && (
            <button
              type="button"
              onClick={onOpenSrdCompendium}
              className="btn-brass font-heading cursor-pointer rounded px-2.5 py-1 text-[9.5px] font-bold uppercase"
            >
              Compêndio SRD 5.2
            </button>
          )}
        </div>
        <p className="leading-relaxed text-[#cbb48c]/85">{SRD_52_LICENSE_ATTRIBUTION}</p>
      </footer>
    </div>
  );
}
