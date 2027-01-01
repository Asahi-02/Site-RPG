import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackpackFullModal } from './components/BackpackFullModal';
import { ClassTreePanel } from './components/ClassTreePanel';
import { CodexPanel } from './components/CodexPanel';
import { DiceCinemaModal } from './components/DiceCinemaModal';
import { FallenHeroModal } from './components/FallenHeroModal';
import { HeroPanel } from './components/HeroPanel';
import { HomeView, type HeroOverridesPayload } from './components/HomeView';
import { InventoryPanel } from './components/InventoryPanel';
import { KingdomMapModal } from './components/KingdomMapModal';
import { LevelUpModal } from './components/LevelUpModal';
import { MerchantModal } from './components/MerchantModal';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryPane } from './components/StoryPane';
import { ToastContainer } from './components/ToastContainer';
import { SrdCompendiumModal } from './components/srd52/SrdCompendiumModal';
import { CampView } from './components/camp/CampView';
import { CityHubView } from './components/city/CityHubView';
import { WorldAndDungeonMap } from './components/exploration/WorldAndDungeonMap';
import { AdventurerManualModal } from './components/help/AdventurerManualModal';
import { ContextualHintBanner, FirstStepsChecklist } from './components/help/ContextualHelpWidget';
import { PlayablePrologueModal } from './components/help/PlayablePrologueModal';
import { SpotlightTour } from './components/help/SpotlightTour';
import { ActionDock } from './components/layout/ActionDock';
import { CommandPaletteModal, type CommandItem } from './components/layout/CommandPaletteModal';
import { CompactHeader } from './components/layout/CompactHeader';
import { HeroMiniHud } from './components/layout/HeroMiniHud';
import { PauseGrimoireModal } from './components/layout/PauseGrimoireModal';
import { AchievementsModal } from './components/meta/AchievementsModal';
import { DiceVaultModal } from './components/meta/DiceVaultModal';
import { RunRecapModal } from './components/meta/RunRecapModal';
import { SkinUnlockModal } from './components/meta/SkinUnlockModal';
import { NarrativePanelExtras } from './components/narrative/NarrativePanelExtras';
import { ParleyModal } from './components/narrative/ParleyModal';
import { TacticalArena } from './components/tactical/TacticalArena';
import { TrainingArenaModal } from './components/tactical/TrainingArenaModal';
import { VictorySummaryModal } from './components/tactical/VictorySummaryModal';
import { AtmosphericOverlay } from './components/vfx/AtmosphericOverlay';
import { getClassTreeForPreset } from './data/classTrees';
import { computeEquipmentTotals, statMod } from './data/items';
import { HERO_PRESETS, SCENARIOS, createCampaignState } from './data/presets';
import { getProficiencyBonus, inferSkillFromLabel } from './data/rules';
import { DICE_SKIN_UNLOCKS, SCENARIO_PROGRESSION } from './data/scenariosMeta';
import { getSpellDisplayNamePt } from './data/srd52/spells';
import { srdMonsterToActiveEnemy } from './engine/srd52/bestiary';
import { setAdaptiveAudioConfig, switchAdaptiveMusic } from './engine/adaptiveAudio';
import { playSoundCue } from './engine/audio';
import {
  callGeminiDM,
  classifyDMError,
  generateLocalDMResponse,
  summarizeCampaignMemory,
} from './engine/dm';
import { idbSet } from './engine/indexedDb';
import {
  incrementAchievementProgress,
  loadMetaProfile,
  recordScenarioVictory,
  saveMetaProfile,
} from './engine/metaProgression';
import {
  deleteCampaignSlot,
  duplicateCampaignSlot,
  findFirstFreeSlot,
  getActiveSlotIndex,
  listSaveSlots,
  loadCampaignFromSlot,
  parseAndValidateImportedTome,
  saveCampaignToSlot,
  setActiveSlotIndex,
} from './engine/storage';
import { normalizeRehydratedBattle } from './engine/tacticalEngine';
import {
  createEncounterBattle,
  getCompanionVictoryLine,
  matchesEnemyName,
  type VictorySummaryData,
} from './engine/encounterDirector';
import { applyXpGain, useCampaignReducer } from './hooks/useCampaignReducer';
import { useSettings } from './hooks/useSettings';
import type {
  CombatViewMode,
  EmotionalTone,
  GameMode,
  MetaProfile,
  TacticalState,
} from './types/expansion';
import type {
  CampaignState,
  DiceRollConfig,
  DiceRollModifierBreakdown,
  DiceRollResult,
  DiceSkinKey,
  HeroPreset,
  MapNode,
  PendingBackpackOverflow,
  RollMode,
  SaveSlotMeta,
  ScenarioKey,
  SkillCheck,
  SlotKey,
  StatKey,
  ToastMessage,
} from './types/rpg';
import { exportCampaignAsJson, exportStoryAsMarkdown } from './utils/export';
import { generateId } from './utils/id';

type ViewMode = 'home' | 'game';
type SideTab = 'hero' | 'inventory' | 'tree' | 'codex' | 'map';
type MobileTab = 'story' | SideTab;

export default function App() {
  const [view, setView] = useState<ViewMode>(() => {
    try {
      const saved = sessionStorage.getItem('cronicas_d20_active_session_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { view?: ViewMode };
        if (parsed.view === 'game') return 'game';
      }
    } catch {
      // ignore
    }
    return 'home';
  });
  const [gameMode, setGameMode] = useState<GameMode>(() => {
    try {
      const saved = sessionStorage.getItem('cronicas_d20_active_session_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { gameMode?: GameMode };
        if (parsed.gameMode) return parsed.gameMode;
      }
    } catch {
      // ignore
    }
    return 'exploration';
  });
  const [combatViewMode, setCombatViewMode] = useState<CombatViewMode>('tactical');
  const [sideTab, setSideTab] = useState<SideTab>('hero');
  const [treeModalOpen, setTreeModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('story');
  const [sideCollapsed, setSideCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [selectedTone, setSelectedTone] = useState<EmotionalTone>('diplomatico');

  const [saveSlots, setSaveSlots] = useState<Array<SaveSlotMeta | null>>(() => listSaveSlots());
  const [activeSlot, setActiveSlot] = useState<number>(() => getActiveSlotIndex());
  const { settings, updateSettings, cycleSkin } = useSettings();
  const [meta, setMeta] = useState<MetaProfile>(() => loadMetaProfile());

  const [store, dispatch] = useCampaignReducer(
    () => loadCampaignFromSlot(getActiveSlotIndex()) || createCampaignState(),
  );
  const state = store.campaign;

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // [CRIT-05] Persiste view/gameMode no sessionStorage para sobreviver a F5 (inclusive em combate!)
  useEffect(() => {
    try {
      if (view === 'game') {
        sessionStorage.setItem(
          'cronicas_d20_active_session_v1',
          JSON.stringify({ view, gameMode }),
        );
      } else {
        sessionStorage.removeItem('cronicas_d20_active_session_v1');
      }
    } catch {
      // ignore
    }
  }, [view, gameMode]);

  const [actionInput, setActionInput] = useState('');
  const [isNarrating, setIsNarrating] = useState(false);
  const [aiFallbackReason, setAiFallbackReason] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [merchantOpen, setMerchantOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [diceVaultOpen, setDiceVaultOpen] = useState(false);
  const [unlockSkinCelebration, setUnlockSkinCelebration] = useState<DiceSkinKey | null>(null);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [trainingArenaOpen, setTrainingArenaOpen] = useState(false);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [srdCompendiumOpen, setSrdCompendiumOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [runRecapOpen, setRunRecapOpen] = useState(false);
  const [lastUnlockedSkinLabel, setLastUnlockedSkinLabel] = useState<string | null>(null);
  const [veteranCandidate, setVeteranCandidate] = useState<CampaignState['hero'] | null>(null);

  const [tacticalBattle, setTacticalBattle] = useState<TacticalState | null>(() =>
    state.activeTacticalBattle?.active ? normalizeRehydratedBattle(state.activeTacticalBattle) : null,
  );
  const [pendingParleyEnemy, setPendingParleyEnemy] = useState<CampaignState['activeEnemy']>(null);
  const [victorySummary, setVictorySummary] = useState<VictorySummaryData | null>(null);
  const [bossBanner, setBossBanner] = useState<{ name: string; title: string } | null>(null);
  const [chapterBanner, setChapterBanner] = useState<string | null>(null);
  const [rareLootReveal, setRareLootReveal] = useState<{ name: string; rarity: string } | null>(null);
  const [levelUpPillar, setLevelUpPillar] = useState(false);
  const [restTransition, setRestTransition] = useState(false);
  const [waxSealTitle, setWaxSealTitle] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastAddedItemId, setLastAddedItemId] = useState<string | null>(null);
  const [lastEquippedSlot, setLastEquippedSlot] = useState<SlotKey | null>(null);
  const [lastRoll, setLastRoll] = useState<DiceRollResult | null>(null);
  const [homeDemoVal, setHomeDemoVal] = useState(20);
  const [homeDemoCaption, setHomeDemoCaption] = useState('Toque no dado para rolar o destino');
  const [rollMode, setRollMode] = useState<RollMode>('normal');
  const [rollConfig, setRollConfig] = useState<DiceRollConfig | null>(null);
  const [backpackOverflowQueue, setBackpackOverflowQueue] = useState<PendingBackpackOverflow[]>([]);
  const backpackOverflow = backpackOverflowQueue[0] ?? null;
  const [mobileBadges, setMobileBadges] = useState<{ inventory: boolean; codex: boolean }>({
    inventory: false,
    codex: false,
  });

  const pushToast = useCallback((kind: ToastMessage['kind'], title: string, message: string) => {
    setToasts((prev) => {
      // Deduplica avisos idênticos já visíveis (evita empilhamento em Mochila Cheia)
      if (prev.some((t) => t.title === title && t.message === message)) return prev;
      const id = generateId();
      window.setTimeout(() => {
        setToasts((cur) => cur.filter((t) => t.id !== id));
      }, 5500);
      return [...prev.slice(-2), { id, kind, title, message }];
    });
  }, []);

  const persistMeta = useCallback(
    (outcome: {
      profile: MetaProfile;
      newlyUnlockedSkins: string[];
      newlyUnlockedAchievements: string[];
    }) => {
      setMeta(outcome.profile);
      saveMetaProfile(outcome.profile);
      if (outcome.newlyUnlockedAchievements.length > 0) {
        pushToast(
          'success',
          'Conquista Desbloqueada!',
          outcome.newlyUnlockedAchievements.join(', '),
        );
      }
      if (outcome.newlyUnlockedSkins.length > 0) {
        const firstSkin = outcome.newlyUnlockedSkins[0] as DiceSkinKey;
        setUnlockSkinCelebration(firstSkin);
        setLastUnlockedSkinLabel(DICE_SKIN_UNLOCKS[firstSkin]?.label || firstSkin);
      }
    },
    [pushToast],
  );

  const markTutorialStep = useCallback(
    (step: 'createHero' | 'firstRoll' | 'equipItem' | 'winBattle' | 'unlockTalent') => {
      setMeta((prev) => {
        if (prev.tutorialChecklist?.[step]) return prev;
        const next: MetaProfile = {
          ...prev,
          tutorialChecklist: { ...prev.tutorialChecklist, [step]: true },
        };
        saveMetaProfile(next);
        return next;
      });
    },
    [],
  );

  const handleBackHome = useCallback(() => {
    try {
      sessionStorage.removeItem('cronicas_d20_active_session_v1');
    } catch {
      // ignore
    }
    setView('home');
  }, []);

  // Adaptive audio sync
  useEffect(() => {
    setAdaptiveAudioConfig(
      settings.audioProfile || 'full',
      settings.hapticsEnabled !== false,
    );
    if (view === 'game') {
      switchAdaptiveMusic(
        gameMode,
        Boolean(state.activeEnemy && state.activeEnemy.maxHp >= 24),
        settings.masterVolume * settings.ambientVolume * 0.45,
        settings.muted,
      );
    } else {
      switchAdaptiveMusic('exploration', false, 0, true);
    }
  }, [
    view,
    gameMode,
    state.activeEnemy,
    settings.audioProfile,
    settings.hapticsEnabled,
    settings.masterVolume,
    settings.ambientVolume,
    settings.muted,
  ]);

  // Process pure side effects emitted by reducer outside StrictMode updaters
  useEffect(() => {
    if (store.effects.length === 0) return;
    store.effects.forEach((eff) => {
      switch (eff.type) {
        case 'sound':
          playSoundCue(eff.cue);
          if (eff.cue === 'fanfare') {
            setLevelUpPillar(true);
            window.setTimeout(() => setLevelUpPillar(false), 1800);
          }
          break;
        case 'highlightAdded':
          setLastAddedItemId(eff.itemId);
          break;
        case 'highlightEquipped':
          setLastEquippedSlot(eff.slot);
          break;
        case 'toast':
          if (/mochila cheia/i.test(eff.title)) break;
          pushToast(eff.kind, eff.title, eff.message);
          break;
        case 'mobileBadge':
          if (eff.tab === 'inventory' && mobileTab !== 'inventory') {
            setMobileBadges((b) => ({ ...b, inventory: true }));
          }
          if (eff.tab === 'codex' && mobileTab !== 'codex') {
            setMobileBadges((b) => ({ ...b, codex: true }));
          }
          break;
        case 'backpackFull':
          setBackpackOverflowQueue((q) => {
            const exists = q.some((x) => x.pendingItem.id === eff.pendingItem.id);
            if (exists) return q;
            return [
              ...q,
              {
                pendingItem: eff.pendingItem,
                source: eff.source,
                unequipSlot: eff.unequipSlot,
              },
            ];
          });
          break;
      }
    });
    dispatch({ type: 'CLEAR_EFFECTS' });
  }, [store.effects, dispatch, pushToast, mobileTab]);

  // Persist active campaign to localStorage + IndexedDB backup
  useEffect(() => {
    if (view !== 'game') return;
    saveCampaignToSlot(activeSlot, state);
    setSaveSlots(listSaveSlots());
    void idbSet(`slot_${activeSlot}`, state);
  }, [state, activeSlot, view]);

  const mutateCampaign = useCallback(
    (updater: (prev: CampaignState) => CampaignState) => {
      dispatch({ type: 'PATCH_CAMPAIGN', updater });
    },
    [dispatch],
  );

  const launchTacticalForEnemy = useCallback(
    (enemy: NonNullable<CampaignState['activeEnemy']>) => {
      setPendingParleyEnemy(null);
      const prog = SCENARIO_PROGRESSION[state.scenarioKey] || SCENARIO_PROGRESSION.general;
      const battle = createEncounterBattle(state, enemy);
      setTacticalBattle(battle);
      mutateCampaign((prev) => ({
        ...prev,
        activeEnemy: enemy,
        activeTacticalBattle: battle,
        encounterDirector: {
          activeEncounterId: battle.encounterId,
          sourceEnemyId: enemy.id,
          enemyName: enemy.name,
          isBoss: battle.isBossEncounter,
          parleyResolved: true,
        },
      }));
      setGameMode('tactical');
      if (battle.isBossEncounter) {
        setBossBanner({ name: enemy.name, title: prog.bossTitle || 'Guardião do Cenário' });
        window.setTimeout(() => setBossBanner(null), 3200);
      }
    },
    [state, mutateCampaign],
  );

  // Auto-open optional Parley (ARTHUR-01 / CLARA-02) whenever a NEW activeEnemy spawns — even if an old battle exists!
  const lastEnemyIdRef = useRef<string | null>(null);
  useEffect(() => {
    const enemy = state.activeEnemy;
    if (!enemy) {
      lastEnemyIdRef.current = null;
      setPendingParleyEnemy(null);
      return;
    }
    if (lastEnemyIdRef.current !== enemy.id) {
      lastEnemyIdRef.current = enemy.id;
      const activeSameEnemy =
        state.activeTacticalBattle?.active &&
        (state.activeTacticalBattle.sourceEnemyId === enemy.id ||
          (state.activeTacticalBattle.sourceEnemyName &&
            matchesEnemyName(state.activeTacticalBattle.sourceEnemyName, enemy.name)));
      if (activeSameEnemy) {
        setTacticalBattle(normalizeRehydratedBattle(state.activeTacticalBattle!));
        setGameMode('tactical');
        return;
      }
      // Never silently hijack a new boss/enemy with an old stale battle!
      setPendingParleyEnemy(enemy);
    }
  }, [state.activeEnemy, state.activeTacticalBattle]);

  // Auto TTS for new DM messages if enabled
  const lastSpokenIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!settings.ttsAuto || view !== 'game') return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const lastDm = [...state.messages].reverse().find((m) => m.role === 'dm');
    if (lastDm && lastDm.isNew && lastSpokenIdRef.current !== lastDm.id) {
      lastSpokenIdRef.current = lastDm.id;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(lastDm.text.replace(/\*/g, ''));
      utter.lang = 'pt-BR';
      window.speechSynthesis.speak(utter);
    }
  }, [state.messages, settings.ttsAuto, view]);

  const resolveDM = useCallback(
    async (userText: string, snapshot?: typeof state) => {
      const current = snapshot || stateRef.current;
      setIsNarrating(true);
      const canUseAI = Boolean(settings.proxyUrl.trim() || settings.apiKey.trim());

      try {
        if (canUseAI) {
          const response = await callGeminiDM(current, settings, userText);
          setAiFallbackReason(null);
          dispatch({ type: 'APPLY_DM_RESPONSE', response });
        } else {
          const response = generateLocalDMResponse(current, userText, selectedTone);
          dispatch({ type: 'APPLY_DM_RESPONSE', response });
        }

        if (current.turnCount > 0 && current.turnCount % 15 === 0) {
          const summary = await summarizeCampaignMemory(current, settings);
          dispatch({ type: 'UPDATE_MEMORY', memory: summary });
          pushToast('info', 'Memória Condensada', 'Resumo automático do pergaminho atualizado.');
        }
      } catch (err) {
        const reason = classifyDMError(err);
        setAiFallbackReason(reason);
        pushToast('warning', 'Mestre Local assumiu o turno', `${reason} Continuando localmente.`);
        const fallback = generateLocalDMResponse(current, userText, selectedTone);
        dispatch({ type: 'APPLY_DM_RESPONSE', response: fallback });
      } finally {
        setIsNarrating(false);
      }
    },
    [settings, dispatch, pushToast, selectedTone],
  );

  const handleSubmitAction = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isNarrating || stateRef.current.hero.hp <= 0) return;
      setActionInput('');
      dispatch({ type: 'PUSH_PLAYER_MESSAGE', text });
      // RAFAEL-09: dynamic reputation reaction based on player's chosen tone & action
      const repDeltaKey: 'honra' | 'astucia' | 'compaixao' | 'temor' | null =
        selectedTone === 'ameacador' || /intimid|amea[cç]|saquear/i.test(text)
          ? 'temor'
          : selectedTone === 'sarcastico' || /mentir|blef|furtiv|esgueir/i.test(text)
            ? 'astucia'
            : /ajudar|curar|poupar|socorr/i.test(text)
              ? 'compaixao'
              : selectedTone === 'diplomatico' && /persuad|negoci|saud|honr/i.test(text)
                ? 'honra'
                : null;
      if (repDeltaKey) {
        mutateCampaign((prev) => {
          const cur = prev.reputation || { honra: 50, astucia: 50, compaixao: 50, temor: 20 };
          return {
            ...prev,
            reputation: { ...cur, [repDeltaKey]: Math.min(100, (cur[repDeltaKey] || 50) + 2) },
          };
        });
      }
      const predicted = {
        ...stateRef.current,
        turnCount: stateRef.current.turnCount + 1,
        messages: [
          ...stateRef.current.messages,
          { id: 'tmp', role: 'player' as const, text, timestamp: Date.now() },
        ],
      };
      await resolveDM(text, predicted);
    },
    [dispatch, isNarrating, mutateCampaign, resolveDM, selectedTone],
  );

  const openDiceRoll = useCallback(
    (opts: {
      mode: 'home' | 'game' | 'death';
      stat: StatKey;
      pending?: SkillCheck | null;
      overrideMode?: RollMode;
    }) => {
      const hero = stateRef.current.hero;
      const { atkBonus } = computeEquipmentTotals(hero);
      const breakdown: DiceRollModifierBreakdown[] = [];

      if (opts.mode === 'home') {
        breakdown.push({ label: 'DES', value: 3 });
        setRollConfig({
          mode: 'home',
          dieType: 'd20',
          stat: 'DES',
          pending: null,
          mod: 3,
          modBreakdown: breakdown,
          isCombatRoll: false,
          rollMode: 'normal',
          targetDc: 13,
          title: 'Disparo de Arqueiro',
          nonce: Date.now(),
        });
        return;
      }

      if (opts.mode === 'death') {
        setRollConfig({
          mode: 'death',
          dieType: 'd20',
          stat: 'MORTE',
          pending: null,
          mod: 0,
          modBreakdown: [],
          isCombatRoll: false,
          rollMode: 'normal',
          targetDc: 10,
          title: 'Teste de Resistência contra a Morte',
          nonce: Date.now(),
        });
        return;
      }

      const sMod = statMod(hero.stats[opts.stat] || 10);
      breakdown.push({ label: opts.stat, value: sMod });
      let totalMod = sMod;

      const isCombat = Boolean(
        opts.pending?.isCombat ||
          (opts.pending && /ataque|disparo|investida|arco|espada|golpe/i.test(opts.pending.label)),
      );
      if (isCombat && atkBonus > 0) {
        totalMod += atkBonus;
        breakdown.push({ label: 'Arma', value: atkBonus });
      }

      const inferredSkill =
        opts.pending?.skill || (opts.pending ? inferSkillFromLabel(opts.pending.label) : null);
      if (inferredSkill && hero.proficiencies.includes(inferredSkill)) {
        const pb = getProficiencyBonus(hero.level);
        totalMod += pb;
        breakdown.push({ label: `Prof. ${inferredSkill}`, value: pb });
      }

      if (hero.conditions.some((c) => c.type === 'abencoado')) {
        totalMod += 2;
        breakdown.push({ label: 'Bênção', value: 2 });
      }

      if (stateRef.current.abilityBuffActive?.atkBonus && isCombat) {
        const ab = stateRef.current.abilityBuffActive.atkBonus;
        totalMod += ab;
        breakdown.push({ label: 'Habilidade', value: ab });
      }

      let effectiveRollMode: RollMode = opts.overrideMode || opts.pending?.rollMode || rollMode;
      if (
        hero.conditions.some((c) => c.type === 'furtivo') ||
        stateRef.current.abilityBuffActive?.advantage
      ) {
        if (effectiveRollMode === 'normal') effectiveRollMode = 'advantage';
      } else if (
        hero.conditions.some((c) => c.type === 'envenenado' || c.type === 'atordoado') &&
        effectiveRollMode === 'normal'
      ) {
        effectiveRollMode = 'disadvantage';
      }

      setRollConfig({
        mode: 'game',
        dieType: 'd20',
        stat: opts.stat,
        pending: opts.pending || null,
        mod: totalMod,
        modBreakdown: breakdown,
        isCombatRoll: isCombat,
        rollMode: effectiveRollMode,
        targetDc: opts.pending ? opts.pending.dc : null,
        title: opts.pending ? `${opts.pending.label} (${opts.stat})` : `Teste de ${opts.stat}`,
        nonce: Date.now(),
      });
    },
    [rollMode],
  );

  const handleFinishCinema = useCallback(
    async (res: DiceRollResult) => {
      const cfg = rollConfig;
      setRollConfig(null);
      if (!cfg || !res) return;

      if (res.dieType === 'd20') {
        let nextMeta = { ...meta, stats: { ...meta.stats, totalD20Rolled: meta.stats.totalD20Rolled + 1 } };
        let outcome = incrementAchievementProgress(nextMeta, 'roll_10', 1);
        outcome = incrementAchievementProgress(outcome.profile, 'roll_50', 1);
        if (res.isCrit) {
          outcome = incrementAchievementProgress(
            { ...outcome.profile, stats: { ...outcome.profile.stats, totalCrits: outcome.profile.stats.totalCrits + 1 } },
            'crit_5',
            1,
          );
          outcome = incrementAchievementProgress(outcome.profile, 'crit_1', 1);
        }
        if (res.isFumble) {
          outcome = incrementAchievementProgress(
            { ...outcome.profile, stats: { ...outcome.profile.stats, totalFumbles: outcome.profile.stats.totalFumbles + 1 } },
            'fumble_3',
            1,
          );
        }
        nextMeta = {
          ...outcome.profile,
          tutorialChecklist: { ...outcome.profile.tutorialChecklist, firstRoll: true },
        };
        persistMeta({ ...outcome, profile: nextMeta });
      }

      if (cfg.mode === 'home') {
        setHomeDemoVal(res.raw);
        setHomeDemoCaption(res.verdictLabel);
        return;
      }

      if (cfg.mode === 'death') {
        dispatch({ type: 'RECORD_DEATH_SAVE', raw: res.raw });
        return;
      }

      if (cfg.mode === 'damage') {
        dispatch({
          type: 'APPLY_DAMAGE_TO_ENEMY',
          damage: Math.max(1, res.total),
          isCrit: Boolean(cfg.isCritDamage),
        });
        return;
      }

      setLastRoll(res);
      dispatch({
        type: 'APPLY_ROLL_RECORD',
        clearPending: Boolean(cfg.pending),
        entry: {
          id: generateId(),
          label: cfg.pending?.label || `Teste de ${cfg.stat}`,
          stat: cfg.stat,
          dieType: res.dieType,
          raw: res.raw,
          rawSecondary: res.rawSecondary,
          rollMode: res.rollMode,
          mod: res.mod,
          total: res.total,
          targetDc: res.targetDc,
          verdictLabel: res.verdictLabel,
          isGood: res.isGood,
          timestamp: Date.now(),
        },
      });

      const currentEnemy = stateRef.current.activeEnemy;
      if (currentEnemy && cfg.isCombatRoll) {
        if (res.isGood || res.isCrit) {
          const { weaponDamageDice, atkBonus } = computeEquipmentTotals(stateRef.current.hero);
          const statB = statMod(
            stateRef.current.hero.stats[cfg.stat === 'DES' ? 'DES' : 'FOR'] || 10,
          );
          setRollConfig({
            mode: 'damage',
            dieType: weaponDamageDice,
            stat: 'DANO',
            pending: null,
            mod: Math.max(0, statB) + atkBonus,
            modBreakdown: [
              { label: cfg.stat, value: Math.max(0, statB) },
              ...(atkBonus > 0 ? [{ label: 'Arma', value: atkBonus }] : []),
            ],
            isCombatRoll: true,
            rollMode: 'normal',
            targetDc: null,
            isCritDamage: res.isCrit,
            enemyName: currentEnemy.name,
            title: `Dano contra ${currentEnemy.name}`,
            nonce: Date.now(),
          });
          return;
        }
        dispatch({ type: 'ENEMY_COUNTER_ATTACK' });
        return;
      }

      if (cfg.pending?.label === 'Tentar Fugir do Combate') {
        dispatch({ type: 'FLEE_COMBAT', success: res.isGood });
        return;
      }

      if (cfg.pending) {
        const outcome = res.isCrit
          ? 'CRÍTICO 20'
          : res.isFumble
            ? 'FALHA CRÍTICA'
            : res.isGood
              ? 'SUCESSO'
              : 'FALHA';
        await resolveDM(
          `[ROLAGEM D20] Teste de ${cfg.pending.label} (${cfg.stat}) CD ${cfg.pending.dc}: dado=${res.raw}, total=${res.total} -> ${outcome}`,
          { ...stateRef.current, pendingCheck: null },
        );
      }
    },
    [rollConfig, dispatch, resolveDM, meta, persistMeta],
  );

  const handleBeginQuest = (
    scenarioKey: ScenarioKey,
    preset: HeroPreset,
    customText: string,
    targetSlot: number,
    overrides: HeroOverridesPayload,
  ) => {
    const fresh = createCampaignState(scenarioKey, preset, customText, overrides);
    setActiveSlot(targetSlot);
    setActiveSlotIndex(targetSlot);
    saveCampaignToSlot(targetSlot, fresh);
    setSaveSlots(listSaveSlots());
    dispatch({ type: 'LOAD_CAMPAIGN', campaign: fresh });
    updateSettings({ ambientSound: SCENARIOS[scenarioKey].suggestedAmbient });
    setLastAddedItemId(null);
    setLastEquippedSlot(null);
    setLastRoll(null);
    setAiFallbackReason(null);
    setTacticalBattle(null);
    setGameMode('exploration');
    setSelectedTone('diplomatico');
    setSideTab('hero');
    setMobileTab('story');
    setView('game');
    markTutorialStep('createHero');
    const prog = SCENARIO_PROGRESSION[scenarioKey] || SCENARIO_PROGRESSION.general;
    setWaxSealTitle(prog.chapterTitle);
    window.setTimeout(() => setWaxSealTitle(null), 1600);
    setChapterBanner(prog.chapterTitle);
    window.setTimeout(() => setChapterBanner(null), 3200);
  };

  const handleResumeSlot = (slotIndex: number) => {
    const loaded = loadCampaignFromSlot(slotIndex);
    if (!loaded) {
      pushToast('warning', 'Slot Vazio', 'Nenhuma campanha encontrada nesse slot.');
      return;
    }
    setActiveSlot(slotIndex);
    setActiveSlotIndex(slotIndex);
    dispatch({ type: 'LOAD_CAMPAIGN', campaign: loaded });
    setTacticalBattle(
      loaded.activeTacticalBattle?.active
        ? normalizeRehydratedBattle(loaded.activeTacticalBattle)
        : null,
    );
    setGameMode(loaded.activeTacticalBattle?.active ? 'tactical' : 'exploration');
    setMobileTab('story');
    setView('game');
  };

  const handleDuplicateSlot = (slotIndex: number) => {
    const free = findFirstFreeSlot(saveSlots);
    if (saveSlots[free] !== null) {
      pushToast('warning', 'Sem Slots Livres', 'Exclua um slot antigo antes de duplicar.');
      return;
    }
    duplicateCampaignSlot(slotIndex, free);
    setSaveSlots(listSaveSlots());
    pushToast('success', 'Tomo Duplicado', `Cópia criada no Slot ${free + 1}.`);
  };

  const handleDeleteSlot = (slotIndex: number) => {
    deleteCampaignSlot(slotIndex);
    setSaveSlots(listSaveSlots());
    pushToast('info', 'Slot Removido', `Campanha do Slot ${slotIndex + 1} excluída.`);
  };

  const handleImportSaveFile = async (file: File) => {
    try {
      const text = await file.text();
      const res = parseAndValidateImportedTome(text);
      if (!res.ok) {
        pushToast('error', 'Importação Falhou', res.error);
        return;
      }
      const target = view === 'game' ? activeSlot : findFirstFreeSlot(listSaveSlots());
      setActiveSlot(target);
      saveCampaignToSlot(target, res.state);
      setSaveSlots(listSaveSlots());
      dispatch({ type: 'LOAD_CAMPAIGN', campaign: res.state });
      setView('game');
      pushToast('success', 'Tomo Carregado!', `"${res.state.hero.name}" restaurado no Slot ${target + 1}.`);
    } catch {
      pushToast('error', 'Erro ao Ler Arquivo', 'Selecione um arquivo .json válido.');
    }
  };

  const handleRegenerate = async () => {
    const lastAction = stateRef.current.lastActionText;
    if (!lastAction || isNarrating) return;
    dispatch({ type: 'PREPARE_REGENERATE' });
    await resolveDM(lastAction, stateRef.current);
  };

  const handleTravel = async (node: MapNode) => {
    dispatch({ type: 'TRAVEL_TO_NODE', nodeId: node.id });
    setMapOpen(false);
    setChapterBanner(`Viagem — ${node.name}`);
    window.setTimeout(() => setChapterBanner(null), 2400);
    await handleSubmitAction(`Viajar até ${node.name} (${node.description})`);
  };

  const handleBattleEnd = (outcome: 'victory' | 'defeat' | 'fled', summaryText: string) => {
    if (outcome === 'victory') {
      const battleRef = tacticalBattle;
      const expectedBossName = battleRef?.sourceEnemyName || stateRef.current.activeEnemy?.name || '';
      const defeatedTokens = (battleRef?.tokens || []).filter((t) => t.team === 'enemy' && t.hp <= 0);
      const defeatedNames = defeatedTokens.map((t) => t.name);
      // Credit boss victory STRICTLY when the actual boss token/encounter was defeated (ARTHUR-01 / CLARA-02)
      const wasBoss = Boolean(
        battleRef?.isBossEncounter ||
          defeatedTokens.some((t) => t.isBoss || (expectedBossName && matchesEnemyName(t.name, expectedBossName) && t.maxHp >= 24)),
      );
      const enemiesSlain = battleRef?.enemiesDefeated || defeatedTokens.length || 1;
      const xpGain = enemiesSlain * 45 + (wasBoss ? 80 : 0);
      const goldGain = enemiesSlain * 18 + (wasBoss ? 60 : 0);
      const primaryEnemyName =
        (wasBoss && expectedBossName) ||
        defeatedNames[0] ||
        stateRef.current.activeEnemy?.name ||
        'Inimigo';
      const questsUpdated: string[] = [];
      let nextPendingLevelUps = stateRef.current.hero.pendingLevelUps;
      const compReaction = getCompanionVictoryLine(stateRef.current, primaryEnemyName, wasBoss);

      mutateCampaign((prev) => {
        const xpOut = applyXpGain(prev.hero, xpGain);
        nextPendingLevelUps = xpOut.hero.pendingLevelUps;
        const nextBestiary = [...prev.bestiary];
        const namesToCredit = new Set<string>(defeatedNames);
        if (battleRef?.sourceEnemyName && battleRef.isBossEncounter && wasBoss) {
          namesToCredit.add(battleRef.sourceEnemyName);
        }
        namesToCredit.forEach((ename) => {
          const existing = nextBestiary.find((b) => matchesEnemyName(b.name, ename));
          if (existing) {
            existing.victories = (existing.victories || 0) + 1;
          } else {
            nextBestiary.push({
              id: generateId(),
              name: ename,
              ac: 12,
              damageObserved: '1d6',
              victories: 1,
            });
          }
        });
        const nextQuests = wasBoss
          ? prev.quests.map((q) => {
              if (q.status === 'ativa') {
                questsUpdated.push(q.title);
                return { ...q, status: 'concluida' as const };
              }
              return q;
            })
          : prev.quests;
        const cleanedConditions = xpOut.hero.conditions.filter((c) => c.type !== 'furtivo');
        const nextFlags = wasBoss
          ? Array.from(
              new Set([
                ...(prev.consequenceFlags || []),
                `venceu_chefe_${primaryEnemyName.toLowerCase().replace(/\s+/g, '_')}`,
              ]),
            )
          : prev.consequenceFlags;
        return {
          ...prev,
          activeEnemy: null,
          activeTacticalBattle: null,
          encounterDirector: null,
          consequenceFlags: nextFlags,
          localStage: wasBoss ? 'epilogue' : 'exploration',
          enemiesDefeated: (prev.enemiesDefeated || 0) + enemiesSlain,
          bossesDefeatedCount: (prev.bossesDefeatedCount || 0) + (wasBoss ? 1 : 0),
          bestiary: nextBestiary,
          quests: nextQuests,
          suggestions: wasBoss
            ? ['Procurar pistas sobre o próximo cenário', 'Visitar a Cidade', 'Descansar no Acampamento']
            : ['Investigar os despojos da área', 'Seguir em frente pela estrada', 'Descansar no Acampamento'],
          hero: {
            ...xpOut.hero,
            conditions: cleanedConditions,
            rageActive: false,
            rageTurnsLeft: 0,
            classResource: xpOut.hero.maxClassResource ?? classTree.maxResourceBase,
            classAbility: xpOut.hero.classAbility
              ? { ...xpOut.hero.classAbility, charges: xpOut.hero.classAbility.maxCharges }
              : null,
            currency: { ...xpOut.hero.currency, gold: xpOut.hero.currency.gold + goldGain },
          },
          decisionsLog: [
            ...(prev.decisionsLog || []),
            {
              id: generateId(),
              title: wasBoss ? `Vitória de Chefe em ${prev.title}` : `Batalha Vencida em ${prev.title}`,
              choice: `${summaryText} (+${xpGain} XP, +${goldGain} PO).`,
              timestamp: Date.now(),
              worldTime: prev.worldTime,
            },
          ],
          messages: [
            ...prev.messages,
            {
              id: generateId(),
              role: 'system',
              text: `${summaryText} (+${xpGain} XP, +${goldGain} PO • Recurso recuperado!)${xpOut.leveledUp ? ' Subida de nível disponível!' : ''}`,
              timestamp: Date.now(),
            },
          ],
        };
      });

      setVictorySummary({
        enemyName: primaryEnemyName,
        wasBoss,
        xpGain,
        goldGain,
        lootItems: [],
        questsUpdated,
        companionReaction: compReaction,
        pendingLevelUps: nextPendingLevelUps,
      });

      let metaOut = incrementAchievementProgress(
        {
          ...meta,
          stats: {
            ...meta.stats,
            enemiesSlain: meta.stats.enemiesSlain + enemiesSlain,
            totalGoldEarned: meta.stats.totalGoldEarned + goldGain,
            bossesDefeated: meta.stats.bossesDefeated + (wasBoss ? 1 : 0),
          },
        },
        'first_blood',
        enemiesSlain,
      );
      if (wasBoss) {
        metaOut = recordScenarioVictory(
          metaOut.profile,
          stateRef.current.scenarioKey,
          stateRef.current.difficulty || 'padrao',
          {
            heroName: stateRef.current.hero.name,
            title: stateRef.current.hero.title,
            archetype: stateRef.current.hero.archetype,
            scenarioTitle: stateRef.current.title,
            level: stateRef.current.hero.level,
            difficulty: stateRef.current.difficulty || 'padrao',
            endingType: 'heroico',
          },
        );
        setVeteranCandidate(stateRef.current.hero);
        setRunRecapOpen(true);
      }
      persistMeta({
        ...metaOut,
        profile: {
          ...metaOut.profile,
          tutorialChecklist: { ...metaOut.profile.tutorialChecklist, winBattle: true },
        },
      });
      setTacticalBattle(null);
      setGameMode('exploration');
    } else if (outcome === 'fled') {
      mutateCampaign((prev) => ({
        ...prev,
        activeEnemy: null,
        activeTacticalBattle: null,
        suggestions: ['Investigar rota alternativa', 'Esconder-se nos arredores', 'Seguir viagem'],
        messages: [
          ...prev.messages,
          { id: generateId(), role: 'system', text: `${summaryText}`, timestamp: Date.now() },
        ],
      }));
      setTacticalBattle(null);
      setGameMode('exploration');
    } else {
      setTacticalBattle(null);
      setGameMode('exploration');
      mutateCampaign((prev) => ({
        ...prev,
        activeEnemy: null,
        activeTacticalBattle: null,
        heroFallen: true,
        hero: {
          ...prev.hero,
          hp: 0,
          deathSaves: { successes: 0, failures: 0, stabilized: false },
        },
        messages: [
          ...prev.messages,
          {
            id: generateId(),
            role: 'system',
            text: `${prev.hero.name} tombou em combate! Você pode despertar no Acampamento ou iniciar uma nova jornada.`,
            timestamp: Date.now(),
          },
        ],
      }));
    }
  };

  const classTree = useMemo(
    () => getClassTreeForPreset(state.hero.presetId),
    [state.hero.presetId],
  );
  const unlockedActiveTalents = useMemo(
    () =>
      classTree.nodes.filter(
        (n) => (state.hero.unlockedTalents || []).includes(n.id) && n.shape !== 'passive',
      ),
    [classTree, state.hero.unlockedTalents],
  );
  const quickConsumables = useMemo(
    () => state.hero.backpack.filter((i) => i.consumable),
    [state.hero.backpack],
  );

  const handleUseTalent = useCallback(
    (node: (typeof unlockedActiveTalents)[number]) => {
      const curRes = state.hero.classResource ?? classTree.maxResourceBase;
      if (curRes < node.resourceCost) {
        pushToast('warning', 'Recurso Insuficiente', `${node.name} exige ${node.resourceCost} ${classTree.resourceType}.`);
        return;
      }
      mutateCampaign((prev) => ({
        ...prev,
        hero: { ...prev.hero, classResource: Math.max(0, (prev.hero.classResource ?? classTree.maxResourceBase) - node.resourceCost) },
        messages: [
          ...prev.messages,
          { id: generateId(), role: 'system', text: `✦ ${prev.hero.name} ativou **${node.name}**! (${node.description})`, timestamp: Date.now() },
        ],
      }));
      playSoundCue('fanfare');
    },
    [state.hero.classResource, classTree, mutateCampaign, pushToast],
  );

  // Command Palette items (Ctrl+K)
  const commandItems = useMemo<CommandItem[]>(
    () => [
      { id: 'mode_exp', label: 'Ir para Exploração (Pergaminho)', group: 'Modos', run: () => setGameMode('exploration') },
      { id: 'mode_tac', label: 'Abrir Batalha Tática', group: 'Modos', run: () => setGameMode('tactical') },
      { id: 'mode_camp', label: 'Ir para Acampamento', group: 'Modos', run: () => setGameMode('camp') },
      { id: 'mode_city', label: 'Ir para Cidade / Forja / Taverna', group: 'Modos', run: () => setGameMode('city') },
      { id: 'tab_hero', label: 'Aba: Herói & Atributos', group: 'Painéis', run: () => setSideTab('hero') },
      { id: 'tab_inv', label: 'Aba: Inventário', group: 'Painéis', run: () => setSideTab('inventory') },
      { id: 'tab_tree', label: 'Aba: Árvore de Classe', group: 'Painéis', run: () => setSideTab('tree') },
      { id: 'tab_codex', label: 'Aba: Códice & Quests', group: 'Painéis', run: () => setSideTab('codex') },
      { id: 'tab_map', label: 'Aba: Mapa-Múndi & Masmorra', group: 'Painéis', run: () => setSideTab('map') },
      { id: 'roll', label: 'Rolar Dado D20', group: 'Ação', run: () => openDiceRoll({ mode: 'game', stat: 'DES', pending: stateRef.current.pendingCheck }) },
      { id: 'vault', label: 'Abrir Cofre de Dados', group: 'Meta', run: () => setDiceVaultOpen(true) },
      { id: 'ach', label: 'Conquistas & Hall da Fama', group: 'Meta', run: () => setAchievementsOpen(true) },
      { id: 'manual', label: 'Manual do Aventureiro', group: 'Ajuda', run: () => setManualOpen(true) },
      { id: 'export_md', label: 'Exportar Conto (.md)', group: 'Arquivo', run: () => exportStoryAsMarkdown(stateRef.current) },
      { id: 'export_json', label: 'Exportar Tomo (.json)', group: 'Arquivo', run: () => exportCampaignAsJson(stateRef.current) },
    ],
    [openDiceRoll],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((o) => !o);
        return;
      }
      if (e.shiftKey && (e.key === '?' || e.key === '/')) {
        e.preventDefault();
        setManualOpen(true);
        return;
      }
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        if (treeModalOpen) {
          e.preventDefault();
          setTreeModalOpen(false);
          return;
        }
        if (view === 'game' && !rollConfig && !settingsOpen && !merchantOpen && !mapOpen && !levelUpOpen && !onboardingOpen && !backpackOverflow && !diceVaultOpen && !achievementsOpen && !trainingArenaOpen && !prologueOpen && !tourOpen && !manualOpen && !commandPaletteOpen && !runRecapOpen) {
          setPauseOpen((o) => !o);
        }
        return;
      }
      if (view !== 'game') return;
      if (rollConfig || settingsOpen || pauseOpen || commandPaletteOpen || manualOpen || backpackOverflow) return;

      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (actionInput.trim() && !isNarrating) {
          e.preventDefault();
          void handleSubmitAction(actionInput);
        }
        return;
      }

      if (isTyping) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        openDiceRoll({ mode: 'game', stat: stateRef.current.pendingCheck?.stat || 'DES', pending: stateRef.current.pendingCheck });
      } else if (lower === 'm') {
        e.preventDefault();
        setSideTab('map');
        setMobileTab('map');
      } else if (lower === 'i') {
        e.preventDefault();
        setSideTab('inventory');
        setMobileTab('inventory');
      } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const t = unlockedActiveTalents[Number(e.key) - 1];
        if (t) handleUseTalent(t);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    rollConfig,
    settingsOpen,
    merchantOpen,
    mapOpen,
    levelUpOpen,
    onboardingOpen,
    backpackOverflow,
    diceVaultOpen,
    achievementsOpen,
    trainingArenaOpen,
    prologueOpen,
    tourOpen,
    manualOpen,
    treeModalOpen,
    pauseOpen,
    commandPaletteOpen,
    runRecapOpen,
    actionInput,
    isNarrating,
    handleSubmitAction,
    openDiceRoll,
    unlockedActiveTalents,
    handleUseTalent,
  ]);

  const hasCloudOracle = Boolean(settings.proxyUrl.trim() || settings.apiKey.trim());
  const oracleLabel = !hasCloudOracle
    ? 'Mestre Local'
    : aiFallbackReason
      ? 'Fallback Local'
      : settings.proxyUrl.trim()
        ? 'Proxy IA'
        : `Gemini`;

  const activeObjective = state.quests.find((q) => q.status === 'ativa')?.title;

  return (
    <>
      {view === 'home' ? (
        <HomeView
          skin={settings.skin}
          theme={settings.theme}
          meta={meta}
          homeDemoVal={homeDemoVal}
          homeDemoCaption={homeDemoCaption}
          saveSlots={saveSlots}
          activeSlotIndex={activeSlot}
          veteranCandidate={veteranCandidate}
          onSelectSkin={(skin) => updateSettings({ skin })}
          onSelectTheme={(theme) => updateSettings({ theme })}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenOnboarding={() => setManualOpen(true)}
          onOpenDiceVault={() => setDiceVaultOpen(true)}
          onOpenPrologue={() => setPrologueOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onOpenTrainingArena={() => setTrainingArenaOpen(true)}
          onOpenSrdCompendium={() => setSrdCompendiumOpen(true)}
          onResumeSlot={handleResumeSlot}
          onDuplicateSlot={handleDuplicateSlot}
          onDeleteSlot={handleDeleteSlot}
          onImportSaveFile={handleImportSaveFile}
          onDemoRoll={() => openDiceRoll({ mode: 'home', stat: 'DES' })}
          onBeginQuest={handleBeginQuest}
        />
      ) : (
        <div className="mx-auto flex h-[100dvh] w-full max-w-[1440px] flex-col gap-2 overflow-hidden p-2 sm:p-3">
          <CompactHeader
            scenarioTitle={state.title}
            worldTime={state.worldTime}
            weather={state.weather}
            gold={state.hero.currency.gold}
            silver={state.hero.currency.silver}
            copper={state.hero.currency.copper}
            gameMode={gameMode}
            suggestedMode={
              state.activeEnemy || tacticalBattle?.active
                ? 'tactical'
                : state.hero.hp / Math.max(1, state.hero.maxHp) < 0.55
                  ? 'camp'
                  : state.hero.currency.gold >= 40 && state.messages.length > 4
                    ? 'city'
                    : 'exploration'
            }
            inCombat={Boolean(state.activeEnemy || tacticalBattle?.active)}
            muted={settings.muted}
            focusMode={focusMode}
            oracleLabel={oracleLabel}
            onChangeMode={(m) => {
              const inFight = Boolean(state.activeEnemy || tacticalBattle?.active);
              if (inFight && (m === 'camp' || m === 'city')) {
                pushToast('warning', 'Ação Bloqueada', 'Conclua ou fuja do combate antes de acampar ou ir à cidade.');
                return;
              }
              if (m === 'tactical') {
                const currentEnemy = stateRef.current.activeEnemy;
                const staleForNewEnemy =
                  tacticalBattle &&
                  currentEnemy &&
                  tacticalBattle.sourceEnemyId !== currentEnemy.id;
                if (staleForNewEnemy && currentEnemy) {
                  setPendingParleyEnemy(currentEnemy);
                  return;
                }
                if (!tacticalBattle) {
                  const sc = SCENARIOS[state.scenarioKey] || SCENARIOS.general;
                  const demoEnemy = currentEnemy || {
                    id: state.trackedContractId ? `contract_${state.trackedContractId}` : generateId(),
                    name: state.trackedContractId === 'bounty_bandits' ? sc.enemies[0]?.name || 'Bandido da Estrada' : 'Batedor da Estrada',
                    hp: 16,
                    maxHp: 16,
                    ac: 12,
                    intent: 'Ataque furtivo',
                    damageDice: 'd6' as const,
                    atkBonus: 2,
                    xpReward: 40,
                    goldReward: 15,
                  };
                  const created = createEncounterBattle(stateRef.current, demoEnemy);
                  setTacticalBattle(created);
                  mutateCampaign((prev) => ({
                    ...prev,
                    activeTacticalBattle: created,
                    encounterDirector: {
                      activeEncounterId: created.encounterId,
                      sourceEnemyId: demoEnemy.id,
                      enemyName: demoEnemy.name,
                      isBoss: created.isBossEncounter,
                    },
                  }));
                }
              }
              setGameMode(m);
              setMobileTab('story');
            }}
            onToggleMute={() => updateSettings({ muted: !settings.muted })}
            onToggleFocus={() => setFocusMode((f) => !f)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPause={() => setPauseOpen(true)}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onBackHome={handleBackHome}
          />

          {gameMode !== 'tactical' && (
            <HeroMiniHud
              hero={state.hero}
              activeObjective={activeObjective}
              onClickHero={() => {
                setSideTab('hero');
                setMobileTab('hero');
              }}
            />
          )}

          {/* Layout Principal */}
          <main
            className={`grid min-h-0 flex-1 grid-cols-1 gap-2.5 ${
              focusMode || sideCollapsed
                ? 'lg:grid-cols-1'
                : 'lg:grid-cols-[minmax(0,1.4fr)_minmax(360px,430px)]'
            }`}
          >
            {/* Coluna Esquerda: Modo Contextual */}
            <div className={`${mobileTab === 'story' ? 'flex' : 'hidden'} relative min-h-0 min-w-0 flex-col gap-2 lg:flex`}>
              {!focusMode && (
                <button
                  type="button"
                  onClick={() => setSideCollapsed((c) => !c)}
                  title={sideCollapsed ? 'Expandir painel lateral' : 'Recolher painel lateral'}
                  className="font-heading hidden cursor-pointer items-center self-end rounded border border-[var(--border-faint)] bg-[var(--bg-leather)] px-2 py-0.5 text-[9.5px] text-[var(--text-sub)] hover:border-[var(--border-brass)] lg:inline-flex"
                >
                  {sideCollapsed ? '← Mostrar Painel' : 'Recolher Painel →'}
                </button>
              )}

              {gameMode === 'camp' ? (
                <div className="flex min-h-0 flex-1 flex-col gap-2">
                  <ContextualHintBanner
                    hintKey="camp"
                    dismissedHints={meta.dismissedHints}
                    onDismiss={(k) => {
                      const next = { ...meta, dismissedHints: Array.from(new Set([...meta.dismissedHints, k])) };
                      setMeta(next);
                      saveMetaProfile(next);
                    }}
                  />
                  <CampView
                    state={state}
                    unlockedFrames={meta.unlockedFrames}
                    showApprovalSpoilers={Boolean(settings.showCampApprovalSpoilers)}
                    onShortRest={() => dispatch({ type: 'REST_SHORT' })}
                    onLongRest={() => {
                      setRestTransition(true);
                      window.setTimeout(() => setRestTransition(false), 1200);
                      dispatch({ type: 'REST_LONG' });
                    }}
                  onCookBuff={(buffLabel, heal, effect) => {
                    dispatch({
                      type: 'APPLY_COOK_BUFF',
                      buffLabel,
                      heal,
                      bonusMaxHp: effect?.bonusMaxHp ?? (buffLabel.toLowerCase().includes('vital') ? 2 : 0),
                      tempHp: effect?.tempHp,
                      saveConBonus: effect?.saveConBonus,
                      perceptionAdv: effect?.perceptionAdv,
                    });
                    persistMeta(incrementAchievementProgress(meta, 'camp_cook', 1));
                    pushToast('success', 'Refeição Pronta', `${buffLabel} aplicado (+${heal} PV).`);
                  }}
                  onSelectCompanion={(companionId) => {
                    mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, companionId } }));
                    if (companionId) persistMeta(incrementAchievementProgress(meta, 'companion_join', 1));
                  }}
                  onSelectPet={(petId) => mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, petId } }))}
                  onBuyMount={(mountId, cost) => {
                    if (state.hero.currency.gold < cost) return;
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        mountId,
                        currency: { ...prev.hero.currency, gold: prev.hero.currency.gold - cost },
                      },
                    }));
                    pushToast('success', 'Montaria Adquirida!', 'Velocidade e espaço aprimorados.');
                  }}
                  onUpdateAppearance={(appearance) =>
                    mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, appearance } }))
                  }
                  onDepositItem={(item) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, backpack: prev.hero.backpack.filter((b) => b.id !== item.id) },
                      stash: [...(prev.stash || []), item],
                    }));
                  }}
                  onWithdrawItem={(item) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      stash: (prev.stash || []).filter((s) => s.id !== item.id),
                      hero: { ...prev.hero, backpack: [...prev.hero.backpack, item] },
                    }));
                  }}
                  onSharpenGear={() => {
                    const weapon = state.hero.equipped.melee || state.hero.equipped.ranged;
                    if (weapon) {
                      dispatch({ type: 'SHARPEN_ITEM', itemId: weapon.id, isEquipped: true, slot: weapon.slot || undefined });
                    }
                  }}
                  onCampTraining={() => {
                    mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, xp: prev.hero.xp + 15 } }));
                    pushToast('success', 'Treino Noturno', '+15 XP ganhos na fogueira!');
                  }}
                  onLogMessage={(text) =>
                    mutateCampaign((prev) => ({
                      ...prev,
                      messages: [...prev.messages, { id: generateId(), role: 'system', text, timestamp: Date.now() }],
                    }))
                  }
                  onTriggerAmbush={() => {
                    const ambushEnemy = {
                      id: generateId(),
                      name: 'Assaltante Noturno',
                      hp: 14,
                      maxHp: 14,
                      ac: 12,
                      intent: 'Emboscada na fogueira',
                      damageDice: 'd6' as const,
                      atkBonus: 2,
                      xpReward: 40,
                      goldReward: 16,
                    };
                    const ambushBattle = createEncounterBattle(stateRef.current, ambushEnemy, {
                      biomeOverride: 'road',
                      darkDungeon: true,
                      isBossOverride: false,
                    });
                    setTacticalBattle(ambushBattle);
                    mutateCampaign((prev) => ({ ...prev, activeTacticalBattle: ambushBattle }));
                    setGameMode('tactical');
                  }}
                  onReturnExploration={() => setGameMode('exploration')}
                />
                </div>
              ) : gameMode === 'city' ? (
                <div className="flex min-h-0 flex-1 flex-col gap-2">
                  <ContextualHintBanner
                    hintKey="city"
                    dismissedHints={meta.dismissedHints}
                    onDismiss={(k) => {
                      const next = { ...meta, dismissedHints: Array.from(new Set([...meta.dismissedHints, k])) };
                      setMeta(next);
                      saveMetaProfile(next);
                    }}
                  />
                  <CityHubView
                  state={state}
                  villageLevel={meta.villageLevel}
                  onSpendGold={(amount) => {
                    if (stateRef.current.hero.currency.gold < amount) {
                      pushToast('warning', 'Ouro Insuficiente', `Necessário ${amount} PO.`);
                      return false;
                    }
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, currency: { ...prev.hero.currency, gold: prev.hero.currency.gold - amount } },
                    }));
                    return true;
                  }}
                  onEarnGold={(amount) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, currency: { ...prev.hero.currency, gold: prev.hero.currency.gold + amount } },
                    }));
                    persistMeta({
                      ...incrementAchievementProgress(meta, 'rich_100', amount),
                    });
                  }}
                  onAddCraftedItem={(itemName, qty = 1) => {
                    dispatch({ type: 'ADD_ITEM', name: itemName, announce: true, overrides: { quantity: qty } });
                    persistMeta(incrementAchievementProgress(meta, 'craft_first', 1));
                  }}
                  onConsumeMaterial={(name, qty) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      materials: { ...(prev.materials || {}), [name]: Math.max(0, (prev.materials?.[name] || 0) - qty) },
                    }));
                  }}
                  onApplyRune={(itemId, label, atk, ac) => {
                    mutateCampaign((prev) => {
                      const nextEq = { ...prev.hero.equipped };
                      (Object.keys(nextEq) as SlotKey[]).forEach((slot) => {
                        if (nextEq[slot]?.id === itemId) {
                          nextEq[slot] = {
                            ...nextEq[slot]!,
                            atk: nextEq[slot]!.atk + atk,
                            ac: nextEq[slot]!.ac + ac,
                            enchantment: { label, atkBonus: atk, acBonus: ac, turnsRemaining: 99 },
                          };
                        }
                      });
                      return { ...prev, hero: { ...prev.hero, equipped: nextEq } };
                    });
                  }}
                  onDismantleItem={(item) => {
                    dispatch({ type: 'DROP_ITEM', bagItemId: item.id });
                    mutateCampaign((prev) => ({
                      ...prev,
                      materials: { ...(prev.materials || {}), 'Ferro Bruto': (prev.materials?.['Ferro Bruto'] || 0) + 1 },
                    }));
                    pushToast('info', 'Item Desmontado', `+1 Ferro Bruto obtido de ${item.name}.`);
                  }}
                  onTempleHeal={() => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, hp: prev.hero.maxHp, conditions: [] },
                    }));
                  }}
                  onRespecTalents={() => {
                    if (state.hero.currency.gold < 25) return;
                    const refunded = (state.hero.unlockedTalents || []).length;
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: {
                        ...prev.hero,
                        currency: { ...prev.hero.currency, gold: prev.hero.currency.gold - 25 },
                        unlockedTalents: [],
                        talentPoints: (prev.hero.talentPoints || 0) + refunded,
                      },
                    }));
                    pushToast('info', 'Respec Concluído', `${refunded} ponto(s) devolvidos à Árvore de Classe.`);
                  }}
                  onInvestVillage={() => {
                    const nextMeta = { ...meta, villageLevel: meta.villageLevel + 1 };
                    setMeta(nextMeta);
                    saveMetaProfile(nextMeta);
                  }}
                  onTavernWin={() => persistMeta(incrementAchievementProgress(meta, 'tavern_win', 1))}
                  onUpgradeItem={(itemId) => {
                    mutateCampaign((prev) => {
                      const nextEq = { ...prev.hero.equipped };
                      (Object.keys(nextEq) as SlotKey[]).forEach((slot) => {
                        const it = nextEq[slot];
                        if (it?.id === itemId) {
                          const isArmor = it.ac > 0 && it.atk === 0;
                          nextEq[slot] = {
                            ...it,
                            atk: isArmor ? it.atk : it.atk + 1,
                            ac: isArmor ? it.ac + 1 : it.ac,
                            name: /\+\d/.test(it.name) ? it.name.replace(/\+(\d)/, (_, n) => `+${Math.min(3, Number(n) + 1)}`) : `${it.name} +1`,
                          };
                        }
                      });
                      return { ...prev, hero: { ...prev.hero, equipped: nextEq } };
                    });
                  }}
                  onExpandBag={(capacity) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, bagCapacity: capacity },
                    }));
                  }}
                  onBuybackItem={(item, price) => {
                    if (stateRef.current.hero.currency.gold < price) {
                      pushToast('warning', 'Ouro Insuficiente', `Recompra custa ${price} PO.`);
                      return;
                    }
                    mutateCampaign((prev) => ({
                      ...prev,
                      buyback: (prev.buyback || []).filter((b) => b.id !== item.id),
                      hero: {
                        ...prev.hero,
                        currency: { ...prev.hero.currency, gold: prev.hero.currency.gold - price },
                        backpack: [...prev.hero.backpack, item],
                      },
                    }));
                    pushToast('success', 'Item Recomprado', `${item.name} voltou para a mochila.`);
                  }}
                  onTurnInTrophy={(trophyName) => {
                    mutateCampaign((prev) => ({
                      ...prev,
                      trophies: (prev.trophies || []).filter((t) => t !== trophyName),
                      hero: {
                        ...prev.hero,
                        xp: prev.hero.xp + 60,
                        currency: { ...prev.hero.currency, gold: prev.hero.currency.gold + 45 },
                      },
                    }));
                    pushToast('success', 'Troféu Entregue!', `${trophyName} trocado por +45 PO e +60 XP.`);
                  }}
                  onReturnExploration={() => setGameMode('exploration')}
                  onLogMessage={(text) =>
                    mutateCampaign((prev) => ({
                      ...prev,
                      messages: [...prev.messages, { id: generateId(), role: 'system', text, timestamp: Date.now() }],
                    }))
                  }
                  onAcceptContract={(contractId, title, acceptedAtDefeated) =>
                    dispatch({ type: 'ACCEPT_CONTRACT', contractId, title, acceptedAtDefeated })
                  }
                  onTrackContract={(contractId) =>
                    dispatch({ type: 'TRACK_CONTRACT', contractId })
                  }
                  onClaimContract={(contractId, title, rewardGold, rewardXp, factionId) =>
                    dispatch({
                      type: 'CLAIM_CONTRACT_REWARD',
                      contractId,
                      title,
                      rewardGold,
                      rewardXp,
                      factionId,
                    })
                  }
                />
                </div>
              ) : gameMode === 'tactical' && tacticalBattle ? (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
                  <ContextualHintBanner
                    hintKey="tactical"
                    dismissedHints={meta.dismissedHints}
                    onDismiss={(k) => {
                      const next = { ...meta, dismissedHints: Array.from(new Set([...meta.dismissedHints, k])) };
                      setMeta(next);
                      saveMetaProfile(next);
                    }}
                  />
                  <div className="surface-leather flex shrink-0 items-center justify-between gap-2 rounded-md border border-[#8b6830]/60 px-2.5 py-1">
                    <span className="font-heading text-[10px] font-bold uppercase text-[#e5be67]">
                      Modo de Combate
                    </span>
                    <div className="flex items-center gap-1">
                      {(['split', 'tactical', 'narrative'] as CombatViewMode[]).map((vm) => (
                        <button
                          key={vm}
                          type="button"
                          onClick={() => setCombatViewMode(vm)}
                          className={`font-heading min-h-[32px] cursor-pointer rounded px-2.5 py-1 text-[10px] uppercase md:min-h-0 md:py-0.5 ${
                            combatViewMode === vm
                              ? 'btn-brass font-bold'
                              : 'border border-[#6d5029] bg-[#1e140c] text-[#cbb48c] hover:text-[#f4e8ce]'
                          }`}
                        >
                          {vm === 'split' ? 'Dividido' : vm === 'tactical' ? 'Mapa' : 'Texto'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {combatViewMode !== 'narrative' && (
                    <TacticalArena
                      battle={tacticalBattle}
                      heroArchetype={state.hero.archetype}
                      heroRaceVisual={state.hero.appearance?.raceVisual}
                      heroLevel={state.hero.level}
                      heroBackground={state.hero.background}
                      heroOriginFeat={state.hero.originFeat}
                      heroRangedWeaponName={state.hero.equipped.ranged?.name}
                      heroCantrips={state.hero.cantrips}
                      heroLevel1Spells={state.hero.level1Spells}
                      heroRagesRemaining={state.hero.ragesRemaining ?? 0}
                      heroConditions={state.hero.conditions.map((c) => c.label)}
                      heroSpellSlots={state.hero.spellSlots}
                      onConsumeRage={() =>
                        mutateCampaign((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            rageActive: true,
                            rageTurnsLeft: 10,
                            ragesRemaining: Math.max(0, (prev.hero.ragesRemaining ?? 0) - 1),
                          },
                        }))
                      }
                      onSecondWindUsed={() =>
                        mutateCampaign((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, secondWindUsed: true },
                        }))
                      }
                      onConsumeCondition={(labelPart) =>
                        mutateCampaign((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            conditions: prev.hero.conditions.filter(
                              (c) => !c.label.toLowerCase().includes(labelPart.toLowerCase()),
                            ),
                          },
                        }))
                      }
                      onHeroHeal={(amount) =>
                        mutateCampaign((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            hp: Math.min(prev.hero.maxHp, prev.hero.hp + amount),
                          },
                        }))
                      }
                      onConsumeSpellSlot={(lvl) =>
                        mutateCampaign((prev) => {
                          if (!prev.hero.spellSlots?.[lvl]) return prev;
                          const cur = prev.hero.spellSlots[lvl];
                          return {
                            ...prev,
                            hero: {
                              ...prev.hero,
                              spellSlots: {
                                ...prev.hero.spellSlots,
                                [lvl]: { ...cur, used: Math.min(cur.max, cur.used + 1) },
                              },
                            },
                          };
                        })
                      }
                      combatViewMode={combatViewMode}
                      animationIntensity={settings.animationIntensity}
                      onChangeViewMode={setCombatViewMode}
                      onUpdateBattle={(next, log) => {
                        setTacticalBattle(next);
                        const heroTok = next.tokens.find((t) => t.id === 'hero');
                        const leadEnemy = next.tokens.find((t) => t.team === 'enemy' && t.hp > 0);
                        mutateCampaign((prev) => {
                          const synced = {
                            ...prev,
                            activeTacticalBattle: next.active ? { ...next, floatingTexts: [] } : null,
                            hero: heroTok ? { ...prev.hero, hp: Math.max(0, Math.min(prev.hero.maxHp, heroTok.hp)) } : prev.hero,
                            activeEnemy:
                              prev.activeEnemy && leadEnemy
                                ? { ...prev.activeEnemy, hp: leadEnemy.hp }
                                : prev.activeEnemy,
                            ...(log
                              ? {
                                  messages: [
                                    ...prev.messages,
                                    { id: generateId(), role: 'system' as const, text: log, timestamp: Date.now() },
                                  ],
                                }
                              : {}),
                          };
                          setActiveSlotIndex(activeSlot);
                          saveCampaignToSlot(activeSlot, synced);
                          return synced;
                        });
                      }}
                      onOpenDiceRoll={() =>
                        openDiceRoll({ mode: 'game', stat: state.pendingCheck?.stat || 'DES', pending: state.pendingCheck })
                      }
                      onLootCollected={(gold, label) => {
                        mutateCampaign((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, currency: { ...prev.hero.currency, gold: prev.hero.currency.gold + gold } },
                        }));
                        if (label && /raro|lâmina|anel/i.test(label)) {
                          setRareLootReveal({ name: label, rarity: 'Raro' });
                        }
                      }}
                      onBattleEnd={handleBattleEnd}
                    />
                  )}
                  {combatViewMode !== 'tactical' && (
                    <div className="min-h-[240px] flex-1">
                      <StoryPane
                        state={state}
                        inTacticalMode
                        actionInput={actionInput}
                        setActionInput={setActionInput}
                        isNarrating={isNarrating}
                        canUndo={store.undoStack.length > 0}
                        typewriterEnabled={settings.typewriterEnabled}
                        fontScale={settings.fontScale}
                        rollMode={rollMode}
                        onChangeRollMode={setRollMode}
                        onChangeFontScale={(fontScale) => updateSettings({ fontScale })}
                        onSubmitAction={handleSubmitAction}
                        onRollPending={() =>
                          state.pendingCheck && openDiceRoll({ mode: 'game', stat: state.pendingCheck.stat, pending: state.pendingCheck })
                        }
                        onUndoTurn={() => dispatch({ type: 'UNDO_TURN' })}
                        onRegenerate={handleRegenerate}
                        onOpenMap={() => setMapOpen(true)}
                        onOpenMerchant={() => setGameMode('city')}
                        onRestShort={() => setGameMode('camp')}
                        onUseAbility={() => dispatch({ type: 'USE_CLASS_ABILITY' })}
                        onCombatAttack={() => setCombatViewMode('tactical')}
                        onCombatFlee={() => openDiceRoll({ mode: 'game', stat: 'DES', pending: { stat: 'DES', label: 'Tentar Fugir do Combate', dc: 12, reason: 'Escapar.' } })}
                        onMessagesSeen={() => dispatch({ type: 'MARK_MESSAGES_SEEN' })}
                        onExportMarkdown={() => exportStoryAsMarkdown(state)}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <StoryPane
                    state={state}
                    actionInput={actionInput}
                    setActionInput={setActionInput}
                    isNarrating={isNarrating}
                    canUndo={store.undoStack.length > 0}
                    typewriterEnabled={settings.typewriterEnabled}
                    fontScale={settings.fontScale}
                    rollMode={rollMode}
                    onChangeRollMode={setRollMode}
                    onChangeFontScale={(fontScale) => updateSettings({ fontScale })}
                    onSubmitAction={handleSubmitAction}
                    onRollPending={() => {
                      if (state.pendingCheck) {
                        openDiceRoll({ mode: 'game', stat: state.pendingCheck.stat, pending: state.pendingCheck });
                      }
                    }}
                    onUndoTurn={() => dispatch({ type: 'UNDO_TURN' })}
                    onRegenerate={handleRegenerate}
                    onOpenMap={() => {
                      setSideTab('map');
                      setMobileTab('map');
                    }}
                    onOpenMerchant={() => setGameMode('city')}
                    onRestShort={() => setGameMode('camp')}
                    onUseAbility={() => dispatch({ type: 'USE_CLASS_ABILITY' })}
                    onCombatAttack={() => setGameMode('tactical')}
                    onCombatFlee={() =>
                      openDiceRoll({
                        mode: 'game',
                        stat: 'DES',
                        pending: { stat: 'DES', label: 'Tentar Fugir do Combate', dc: 12, reason: 'Escapar.', skill: 'Furtividade' },
                      })
                    }
                    onMessagesSeen={() => dispatch({ type: 'MARK_MESSAGES_SEEN' })}
                    onExportMarkdown={() => exportStoryAsMarkdown(state)}
                    onToggleFavorite={(messageId) =>
                      mutateCampaign((prev) => {
                        const cur = prev.favoritedMessageIds || [];
                        return {
                          ...prev,
                          favoritedMessageIds: cur.includes(messageId)
                            ? cur.filter((id) => id !== messageId)
                            : [...cur, messageId],
                        };
                      })
                    }
                    onStartSkillChallenge={() =>
                      mutateCampaign((prev) => ({
                        ...prev,
                        activeSkillChallenge: {
                          id: generateId(),
                          title: 'Cena de Tensão',
                          successes: 0,
                          failures: 0,
                          requiredSuccesses: 3,
                          maxFailures: 2,
                          active: true,
                        },
                      }))
                    }
                    onResolveSkillChallengeStep={(success) =>
                      mutateCampaign((prev) => {
                        const sc = prev.activeSkillChallenge;
                        if (!sc) return prev;
                        const s = sc.successes + (success ? 1 : 0);
                        const f = sc.failures + (success ? 0 : 1);
                        const done = s >= sc.requiredSuccesses || f >= sc.maxFailures;
                        const won = s >= sc.requiredSuccesses;
                        return {
                          ...prev,
                          activeSkillChallenge: done ? null : { ...sc, successes: s, failures: f },
                          hero: won ? { ...prev.hero, xp: prev.hero.xp + 40 } : prev.hero,
                          messages: done
                            ? [
                                ...prev.messages,
                                {
                                  id: generateId(),
                                  role: 'system',
                                  text: won
                                    ? 'Cena de Tensão vencida! (+40 XP)'
                                    : 'Cena de Tensão perdida! As consequências recaem sobre você.',
                                  timestamp: Date.now(),
                                },
                              ]
                            : prev.messages,
                        };
                      })
                    }
                  />
                  <NarrativePanelExtras
                    reputation={{
                      honra: state.reputation?.honra ?? 50,
                      astucia: state.reputation?.astucia ?? 50,
                      compaixao: state.reputation?.compaixao ?? 50,
                      temor: state.reputation?.temor ?? 20,
                    }}
                    selectedTone={selectedTone}
                    onSelectTone={setSelectedTone}
                    onSendToneAction={handleSubmitAction}
                    onRumorUnlocked={(rumor) => pushToast('info', 'Rumor Anotado', rumor)}
                    onPuzzleSolved={() => {
                      mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, xp: prev.hero.xp + 50 } }));
                      persistMeta(incrementAchievementProgress(meta, 'puzzle_solved', 1));
                    }}
                  />
                </>
              )}
            </div>

            {/* Painel Lateral Organizado por Abas */}
            {!focusMode && !sideCollapsed && (
              <aside className={`${mobileTab !== 'story' ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-col gap-2 overflow-hidden lg:flex`}>
                <div className="hidden shrink-0 grid-cols-5 gap-1 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] p-1 lg:grid">
                  {([
                    { id: 'hero', label: 'Herói' },
                    { id: 'inventory', label: 'Mochila' },
                    { id: 'tree', label: 'Árvore' },
                    { id: 'codex', label: 'Códice' },
                    { id: 'map', label: 'Mapa' },
                  ] as Array<{ id: SideTab; label: string }>).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSideTab(tab.id);
                        if (tab.id === 'tree') setTreeModalOpen(true);
                      }}
                      className={`font-heading relative cursor-pointer rounded px-1.5 py-1.5 text-[10px] font-bold uppercase transition ${
                        sideTab === tab.id
                          ? 'btn-brass'
                          : 'text-[var(--text-sub)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      {tab.label}
                      {tab.id === 'tree' && (state.hero.talentPoints || 0) > 0 && (
                        <span
                          aria-label={`${state.hero.talentPoints} ponto(s) de habilidade disponível`}
                          className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[8.5px] font-bold text-black animate-pulse"
                        >
                          {state.hero.talentPoints}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  {(sideTab === 'hero' || mobileTab === 'hero') && (
                    <div className={`${sideTab === 'hero' ? 'block' : 'hidden lg:hidden'} ${mobileTab === 'hero' ? '!block' : ''}`}>
                      <HeroPanel
                        hero={state.hero}
                        skin={settings.skin}
                        lastRoll={lastRoll}
                        rollHistory={state.rollHistory}
                        inCombat={Boolean(state.activeEnemy)}
                        onCycleSkin={cycleSkin}
                        onRollStat={(stat) =>
                          openDiceRoll({ mode: 'game', stat: state.pendingCheck ? state.pendingCheck.stat : stat, pending: state.pendingCheck })
                        }
                        onRollDeathSave={() => openDiceRoll({ mode: 'death', stat: 'FOR' })}
                        onUseAbility={() => dispatch({ type: 'USE_CLASS_ABILITY' })}
                        onRestShort={() => dispatch({ type: 'REST_SHORT' })}
                        onRestLong={() => dispatch({ type: 'REST_LONG' })}
                        onOpenLevelUp={() => setLevelUpOpen(true)}
                        onToggleInspiration={() =>
                          mutateCampaign((prev) => ({
                            ...prev,
                            hero: {
                              ...prev.hero,
                              heroicInspiration: !prev.hero.heroicInspiration,
                            },
                          }))
                        }
                        onClearConcentration={() =>
                          mutateCampaign((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, concentratingOn: null },
                          }))
                        }
                      />
                    </div>
                  )}

                  {(sideTab === 'inventory' || mobileTab === 'inventory') && (
                    <div className={`${sideTab === 'inventory' ? 'block' : 'hidden lg:hidden'} ${mobileTab === 'inventory' ? '!block' : ''}`}>
                      <InventoryPanel
                        hero={state.hero}
                        lastAddedItemId={lastAddedItemId}
                        lastEquippedSlot={lastEquippedSlot}
                        onUnequip={(slot) => dispatch({ type: 'UNEQUIP_SLOT', slot })}
                        onEquipFromBag={(bagItemId, targetSlot) => {
                          dispatch({ type: 'EQUIP_FROM_BAG', bagItemId, targetSlot });
                          markTutorialStep('equipItem');
                        }}
                        onAddItem={(name, announce = true, overrides) => dispatch({ type: 'ADD_ITEM', name, announce, overrides })}
                        onConsumeItem={(bagItemId) => dispatch({ type: 'CONSUME_ITEM', bagItemId })}
                        onDropItem={(bagItemId) => dispatch({ type: 'DROP_ITEM', bagItemId })}
                        onUseInScene={(itemName) => {
                          setActionInput(`Usar ${itemName} na cena atual`);
                          setMobileTab('story');
                        }}
                        onSharpenItem={(itemId, isEquipped, slot) => dispatch({ type: 'SHARPEN_ITEM', itemId, isEquipped, slot })}
                        onEditForgedItem={(itemId, isEquipped, name, desc, slot) =>
                          dispatch({ type: 'EDIT_FORGED_ITEM', itemId, isEquipped, name, desc, slot })
                        }
                        onOpenMerchant={() => setGameMode('city')}
                        onChangeAmmo={(activeAmmo) =>
                          mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, activeAmmo } }))
                        }
                        inCombat={Boolean(state.activeEnemy)}
                      />
                    </div>
                  )}

                  {(sideTab === 'tree' || mobileTab === 'tree') && (
                    <div className={`space-y-2 ${sideTab === 'tree' ? 'block' : 'hidden lg:hidden'} ${mobileTab === 'tree' ? '!block' : ''}`}>
                      <div className="surface-parchment flex flex-col gap-3 rounded-md border-2 border-[#a98137] p-4 text-center text-[#26170b]">
                        <span className="font-heading text-[10px] font-bold tracking-[0.16em] uppercase text-[#7c531b]">
                          ❖ Pergaminho de Talentos ❖
                        </span>
                        <h4 className="font-display text-lg text-[#26170b]">
                          Árvore de {classTree.className}
                        </h4>
                        <p className="text-xs text-[#4f361e]">
                          <strong>{state.hero.talentPoints ?? 0}</strong> ponto(s) disponível(is) •{' '}
                          <strong>{(state.hero.unlockedTalents || []).length}</strong> talento(s) desbloqueado(s).
                        </p>
                        <button
                          type="button"
                          onClick={() => setTreeModalOpen(true)}
                          className="btn-brass font-heading cursor-pointer rounded px-4 py-2 text-xs font-bold uppercase"
                        >
                          Abrir Árvore Completa
                        </button>
                      </div>
                    </div>
                  )}

                  {(sideTab === 'codex' || mobileTab === 'codex') && (
                    <div className={`${sideTab === 'codex' ? 'block' : 'hidden lg:hidden'} ${mobileTab === 'codex' ? '!block' : ''}`}>
                      <CodexPanel
                        memory={state.memory}
                        codex={state.codex}
                        quests={state.quests}
                        npcs={state.npcs}
                        bestiary={state.bestiary}
                        notes={state.notes}
                        decisionsLog={state.decisionsLog}
                        consequenceFlags={state.consequenceFlags}
                        factionReputation={state.factionReputation}
                        onExportSave={() => exportCampaignAsJson(state)}
                        onImportSaveFile={handleImportSaveFile}
                        onAddQuest={(title, description) => dispatch({ type: 'ADD_QUEST', title, description })}
                        onUpdateQuestStatus={(questId, status) => dispatch({ type: 'UPDATE_QUEST_STATUS', questId, status })}
                        onAddNpc={(name, role, relation, location) => dispatch({ type: 'ADD_NPC', name, role, relation, location })}
                        onAddNote={(title, body) => dispatch({ type: 'ADD_NOTE', title, body })}
                        onUpdateNote={(noteId, title, body) => dispatch({ type: 'UPDATE_NOTE', noteId, title, body })}
                        onDeleteNote={(noteId) => dispatch({ type: 'DELETE_NOTE', noteId })}
                        onOpenSrdCompendium={() => setSrdCompendiumOpen(true)}
                        onAddDecision={(title, choice) =>
                          mutateCampaign((prev) => ({
                            ...prev,
                            decisionsLog: [
                              { id: generateId(), title, choice, timestamp: Date.now(), worldTime: prev.worldTime },
                              ...(prev.decisionsLog || []),
                            ],
                          }))
                        }
                      />
                    </div>
                  )}

                  {(sideTab === 'map' || mobileTab === 'map') && (
                    <div className={`ornate-frame rounded-md bg-[var(--bg-scroll)] p-3 ${sideTab === 'map' ? 'block' : 'hidden lg:hidden'} ${mobileTab === 'map' ? '!block' : ''}`}>
                      <WorldAndDungeonMap
                        nodes={state.mapNodes}
                        discoveredNodeIds={state.discoveredNodeIds}
                        collectedNodeIds={state.collectedNodeIds}
                        dungeonRooms={state.dungeonRooms}
                        trackedContractId={state.trackedContractId}
                        dexMod={statMod(state.hero.stats.DES)}
                        hasLockpickProf={
                          state.hero.proficiencies.includes('Prestidigitação') ||
                          /ladin|assass/i.test(state.hero.archetype || '')
                        }
                        mapPins={state.mapPins}
                        inCombat={Boolean(state.activeEnemy)}
                        inCity={gameMode === 'city'}
                        onTravel={handleTravel}
                        onAddPin={(pin) =>
                          mutateCampaign((prev) => ({
                            ...prev,
                            mapPins: [...(prev.mapPins || []), pin],
                          }))
                        }
                        onGatherReward={(mat, qty, msg, nodeId) => {
                          if (nodeId) {
                            dispatch({
                              type: 'COLLECT_MAP_NODE',
                              nodeId,
                              material: mat,
                              qty,
                              note: msg,
                            });
                          } else {
                            mutateCampaign((prev) => ({
                              ...prev,
                              materials: { ...(prev.materials || {}), [mat]: (prev.materials?.[mat] || 0) + qty },
                            }));
                          }
                          pushToast('success', 'Coleta', msg);
                        }}
                        onUpdateDungeonRooms={(rooms) =>
                          mutateCampaign((prev) => ({ ...prev, dungeonRooms: rooms }))
                        }
                        onDungeonTrapDamage={(damage, msg) => {
                          mutateCampaign((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, hp: Math.max(0, prev.hero.hp - damage) },
                            messages: [
                              ...prev.messages,
                              { id: generateId(), role: 'system', text: msg, timestamp: Date.now() },
                            ],
                          }));
                          pushToast('warning', 'Armadilha!', msg);
                        }}
                        onDungeonShrineHeal={(heal, msg) => {
                          mutateCampaign((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, hp: Math.min(prev.hero.maxHp, prev.hero.hp + heal) },
                            messages: [
                              ...prev.messages,
                              { id: generateId(), role: 'loot', text: msg, timestamp: Date.now() },
                            ],
                          }));
                          pushToast('success', 'Santuário', msg);
                        }}
                        onTriggerDungeonBoss={() => {
                          const prog = SCENARIO_PROGRESSION[state.scenarioKey] || SCENARIO_PROGRESSION.general;
                          const sc = SCENARIOS[state.scenarioKey] || SCENARIOS.general;
                          const bossEnemy = state.activeEnemy || {
                            id: `boss_${state.scenarioKey}`,
                            name: sc.boss.name,
                            hp: sc.boss.hp,
                            maxHp: sc.boss.hp,
                            ac: sc.boss.ac,
                            intent: sc.boss.intent,
                            damageDice: sc.boss.damageDice,
                            atkBonus: sc.boss.atkBonus ?? 4,
                            xpReward: sc.boss.xpReward ?? 120,
                            goldReward: sc.boss.goldReward ?? 60,
                            lootItem: sc.boss.lootItem,
                          };
                          void prog;
                          mutateCampaign((prev) => ({ ...prev, activeEnemy: bossEnemy }));
                          setGameMode('exploration');
                          setMobileTab('story');
                        }}
                      />
                    </div>
                  )}
                </div>
                <FirstStepsChecklist checklist={meta.tutorialChecklist} />
              </aside>
            )}
          </main>

          {/* Action Dock Inferior (oculta durante batalha tática para evitar barra duplicada) */}
          {gameMode !== 'tactical' && (
            <ActionDock
              unlockedActiveTalents={unlockedActiveTalents}
              consumables={quickConsumables}
              talentPoints={state.hero.talentPoints ?? 0}
              onQuickAction={handleSubmitAction}
              onUseTalent={handleUseTalent}
              onUsePotion={(item) => dispatch({ type: 'CONSUME_ITEM', bagItemId: item.id })}
              onRollD20={() =>
                openDiceRoll({ mode: 'game', stat: state.pendingCheck?.stat || 'DES', pending: state.pendingCheck })
              }
              onOpenCamp={() => setGameMode('camp')}
              onOpenCity={() => setGameMode('city')}
              onOpenTree={() => setTreeModalOpen(true)}
            />
          )}

          {/* Bottom Tab Bar Mobile (DIEGO-11 / CLARA-06: sincronizada com o modo ativo!) */}
          <nav aria-label="Navegação mobile" className="relative z-40 grid shrink-0 grid-cols-6 gap-0.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] p-1 lg:hidden">
            {([
              { id: 'story', label: gameMode === 'tactical' ? 'Batalha' : gameMode === 'camp' ? 'Acampar' : gameMode === 'city' ? 'Cidade' : 'Texto', badge: Boolean(tacticalBattle?.active) && mobileTab !== 'story' },
              { id: 'hero', label: 'Herói', badge: state.hero.pendingLevelUps > 0 },
              { id: 'inventory', label: 'Mochila', badge: mobileBadges.inventory },
              { id: 'tree', label: 'Árvore', badge: (state.hero.talentPoints || 0) > 0 },
              { id: 'codex', label: 'Códice', badge: mobileBadges.codex },
              { id: 'map', label: 'Mapa', badge: Boolean(state.trackedContractId) },
            ] as Array<{ id: MobileTab; label: string; badge: boolean }>).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileTab(item.id);
                  if (item.id !== 'story') setSideTab(item.id);
                  if (item.id === 'inventory') setMobileBadges((b) => ({ ...b, inventory: false }));
                  if (item.id === 'codex') setMobileBadges((b) => ({ ...b, codex: false }));
                  if (item.id === 'tree') setTreeModalOpen(true);
                }}
                className={`font-heading relative flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded px-1 py-1.5 text-[9.5px] font-bold uppercase ${
                  mobileTab === item.id ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]' : 'text-[var(--text-sub)]'
                }`}
              >
                {item.label}
                {item.badge && <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-amber-300" />}
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* Efeitos Atmosféricos & Banners */}
      <AtmosphericOverlay
        weather={state.weather}
        hpRatio={view === 'game' ? state.hero.hp / Math.max(1, state.hero.maxHp) : 1}
        animationIntensity={settings.animationIntensity}
        bossBanner={bossBanner}
        chapterBanner={chapterBanner}
        rareLootReveal={rareLootReveal}
        levelUpPillar={levelUpPillar}
        restTransition={restTransition}
        waxSealTitle={waxSealTitle}
        onDismissBanner={() => {
          setBossBanner(null);
          setRareLootReveal(null);
        }}
      />

      {/* Modais Globais */}
      <DiceCinemaModal
        rollConfig={rollConfig}
        skin={settings.skin}
        fastRoll={settings.fastRoll}
        onToggleFastRoll={() => updateSettings({ fastRoll: !settings.fastRoll })}
        onFinish={handleFinishCinema}
        onReroll={() => rollConfig && setRollConfig({ ...rollConfig, nonce: Date.now() })}
        onCloseFree={() => setRollConfig(null)}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={(patch) => {
          updateSettings(patch);
          setAiFallbackReason(null);
        }}
        onClearApiKey={() => {
          updateSettings({ apiKey: '', proxyUrl: '' });
          setAiFallbackReason(null);
        }}
      />

      <BackpackFullModal
        overflow={backpackOverflow}
        queueCount={backpackOverflowQueue.length}
        backpack={state.hero.backpack}
        onReplace={(dropItemId) => {
          if (!backpackOverflow) return;
          dispatch({
            type: 'REPLACE_BACKPACK_ITEM',
            dropItemId,
            incomingItem: backpackOverflow.pendingItem,
            unequipSlot: backpackOverflow.unequipSlot,
            source: backpackOverflow.source,
          });
          setBackpackOverflowQueue((q) => q.slice(1));
          setToasts((cur) => cur.filter((t) => !/mochila cheia/i.test(t.title)));
        }}
        onCancel={() => {
          setBackpackOverflowQueue((q) => q.slice(1));
          setToasts((cur) => cur.filter((t) => !/mochila cheia/i.test(t.title)));
        }}
      />

      <FallenHeroModal
        open={state.heroFallen}
        heroName={state.hero.name}
        gold={state.hero.currency.gold}
        onWakeAtCamp={() => dispatch({ type: 'WAKE_AT_CAMP' })}
        onRestartJourney={handleBackHome}
      />

      <LevelUpModal
        open={levelUpOpen}
        hero={state.hero}
        onChooseStat={(stat, multiclassId) => {
          dispatch({ type: 'APPLY_LEVEL_UP', stat, multiclassId });
          persistMeta(incrementAchievementProgress(meta, 'level_3', 1));
        }}
        onClose={() => setLevelUpOpen(false)}
      />

      <MerchantModal
        open={merchantOpen}
        hero={state.hero}
        onClose={() => setMerchantOpen(false)}
        onBuy={(name, costGold, quantity, rarity, desc) => dispatch({ type: 'BUY_ITEM', name, costGold, quantity, rarity, desc })}
        onSell={(bagItemId) => dispatch({ type: 'SELL_ITEM', bagItemId })}
      />

      <KingdomMapModal
        open={mapOpen}
        title={state.title}
        nodes={state.mapNodes}
        onClose={() => setMapOpen(false)}
        onTravel={handleTravel}
      />

      <OnboardingModal
        open={onboardingOpen}
        onFinish={() => {
          setOnboardingOpen(false);
          updateSettings({ onboardingSeen: true });
        }}
      />

      {treeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 backdrop-blur-xs sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Árvore de Habilidades"
          onClick={() => setTreeModalOpen(false)}
        >
          <div
            className="relative max-h-[94dvh] w-full max-w-6xl overflow-y-auto rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTreeModalOpen(false)}
              aria-label="Fechar árvore de habilidades"
              className="btn-wax absolute top-3 right-3 z-30 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-lg font-bold"
            >
              ×
            </button>
            <ClassTreePanel
              presetId={state.hero.presetId}
              heroLevel={state.hero.level}
              heroName={state.hero.name}
              talentPoints={state.hero.talentPoints ?? 0}
              unlockedTalents={state.hero.unlockedTalents ?? []}
              talentRanks={state.hero.talentRanks}
              currentResource={state.hero.classResource ?? classTree.maxResourceBase}
              maxResource={state.hero.maxClassResource ?? classTree.maxResourceBase}
              gold={state.hero.currency.gold}
              expanded
              onConfirmBuild={(nextUnlocked, nextRanks, spentDelta) => {
                const bonusMaxRes = classTree.nodes.reduce((sum, n) => {
                  const r = nextRanks[n.id] || 0;
                  if (r <= 0) return sum;
                  return /\+2.*(?:Mana|Foco|Vigor|Energia|recurso)/i.test(n.description)
                    ? sum + r * 2
                    : sum;
                }, 0);
                const nextMaxResource = classTree.maxResourceBase + bonusMaxRes;
                mutateCampaign((prev) => {
                  const oldMax = prev.hero.maxClassResource ?? classTree.maxResourceBase;
                  const gain = Math.max(0, nextMaxResource - oldMax);
                  const curRes = prev.hero.classResource ?? oldMax;
                  return {
                    ...prev,
                    hero: {
                      ...prev.hero,
                      talentPoints: Math.max(0, (prev.hero.talentPoints || 0) - spentDelta),
                      unlockedTalents: nextUnlocked,
                      talentRanks: nextRanks,
                      maxClassResource: nextMaxResource,
                      classResource: Math.min(nextMaxResource, curRes + gain),
                    },
                  };
                });
                const achOut = incrementAchievementProgress(meta, 'skill_tree_3', spentDelta);
                persistMeta({
                  ...achOut,
                  profile: {
                    ...achOut.profile,
                    tutorialChecklist: { ...achOut.profile.tutorialChecklist, unlockTalent: true },
                  },
                });
                pushToast('success', 'Árvore Atualizada!', `${spentDelta} ponto(s) confirmado(s).`);
              }}
              onUnlockTalent={(node) => {
                mutateCampaign((prev) => {
                  const extraMax = /\+2.*(?:Mana|Foco|Vigor|Energia|recurso)/i.test(node.description) ? 2 : 0;
                  const oldMax = prev.hero.maxClassResource ?? classTree.maxResourceBase;
                  const nextMax = oldMax + extraMax;
                  return {
                    ...prev,
                    hero: {
                      ...prev.hero,
                      talentPoints: Math.max(0, (prev.hero.talentPoints || 0) - node.costPoints),
                      unlockedTalents: Array.from(new Set([...(prev.hero.unlockedTalents || []), node.id])),
                      maxClassResource: nextMax,
                      classResource: Math.min(nextMax, (prev.hero.classResource ?? oldMax) + extraMax),
                    },
                  };
                });
                const achOut = incrementAchievementProgress(meta, 'skill_tree_3', 1);
                persistMeta({
                  ...achOut,
                  profile: {
                    ...achOut.profile,
                    tutorialChecklist: { ...achOut.profile.tutorialChecklist, unlockTalent: true },
                  },
                });
                pushToast('success', 'Talento Desbloqueado!', node.name);
              }}
              onRespec={() => {
                if (state.hero.currency.gold < 25) return;
                const refunded = (state.hero.unlockedTalents || []).length;
                mutateCampaign((prev) => ({
                  ...prev,
                  hero: {
                    ...prev.hero,
                    currency: { ...prev.hero.currency, gold: prev.hero.currency.gold - 25 },
                    unlockedTalents: [],
                    talentPoints: (prev.hero.talentPoints || 0) + refunded,
                  },
                }));
              }}
            />
          </div>
        </div>
      )}

      <DiceVaultModal
        open={diceVaultOpen}
        meta={meta}
        selectedSkin={settings.skin}
        onSelectSkin={(skin) => updateSettings({ skin })}
        onClose={() => setDiceVaultOpen(false)}
      />

      <SkinUnlockModal
        skinKey={runRecapOpen ? null : unlockSkinCelebration}
        onEquipNow={(skin) => updateSettings({ skin })}
        onClose={() => setUnlockSkinCelebration(null)}
      />

      {/* ARTHUR-01 / CLARA-02: Parley estilo Baldur's Gate 3 */}
      {pendingParleyEnemy && view === 'game' && (
        <ParleyModal
          enemy={pendingParleyEnemy}
          hero={state.hero}
          hasExistingBattle={Boolean(tacticalBattle?.active)}
          existingBattleEnemyName={tacticalBattle?.sourceEnemyName}
          onResolvePeaceful={(res) => {
            const wasBoss = pendingParleyEnemy.maxHp >= 24;
            const enemyName = pendingParleyEnemy.name;
            mutateCampaign((prev) => {
              const xpOut = applyXpGain(prev.hero, res.xpGain);
              const nextFac = {
                guarda: 50,
                guilda: 50,
                arcano: 50,
                sombras: 30,
                ...(prev.factionReputation || {}),
              };
              nextFac[res.factionId] = Math.max(-100, Math.min(100, nextFac[res.factionId] + 10));
              const nextBestiary = [...prev.bestiary];
              const bIdx = nextBestiary.findIndex((b) => matchesEnemyName(b.name, enemyName));
              if (bIdx >= 0) nextBestiary[bIdx] = { ...nextBestiary[bIdx], victories: nextBestiary[bIdx].victories + 1 };
              const nextQuests = wasBoss
                ? prev.quests.map((q) => (q.status === 'ativa' ? { ...q, status: 'concluida' as const } : q))
                : prev.quests;
              const prevFlags = prev.consequenceFlags || [];
              return {
                ...prev,
                activeEnemy: null,
                activeTacticalBattle: null,
                encounterDirector: null,
                bestiary: nextBestiary,
                quests: nextQuests,
                consequenceFlags: prevFlags.includes(res.flag) ? prevFlags : [...prevFlags, res.flag],
                factionReputation: nextFac,
                localStage: wasBoss ? 'epilogue' : 'exploration',
                bossesDefeatedCount: (prev.bossesDefeatedCount || 0) + (wasBoss ? 1 : 0),
                reputation: {
                  ...(prev.reputation || { honra: 50, astucia: 50, compaixao: 50, temor: 20 }),
                  [res.repKey]: Math.min(
                    100,
                    ((prev.reputation || { honra: 50, astucia: 50, compaixao: 50, temor: 20 })[res.repKey] || 50) + 10,
                  ),
                },
                decisionsLog: [
                  ...(prev.decisionsLog || []),
                  {
                    id: generateId(),
                    title: `Parley: ${enemyName}`,
                    choice: res.goldSpent
                      ? `Pagou ${res.goldSpent} PO para encerrar o impasse.`
                      : `${res.label} bem-sucedida (${res.roll}+${res.mod}=${res.total} vs CD ${res.dc}).`,
                    timestamp: Date.now(),
                    worldTime: prev.worldTime,
                  },
                ],
                hero: {
                  ...xpOut.hero,
                  currency: {
                    ...xpOut.hero.currency,
                    gold: Math.max(0, xpOut.hero.currency.gold - (res.goldSpent || 0)),
                  },
                },
                messages: [
                  ...prev.messages,
                  {
                    id: generateId(),
                    role: 'system',
                    text: `${res.label}: ${enemyName} cedeu passagem sem combate! (+${res.xpGain} XP${res.goldSpent ? `, -${res.goldSpent} PO` : ''}).`,
                    timestamp: Date.now(),
                  },
                ],
              };
            });
            setTacticalBattle(null);
            setPendingParleyEnemy(null);
            pushToast('success', 'Encontro Resolvido!', `${res.label} funcionou contra ${enemyName}.`);
          }}
          onStartCombat={() => launchTacticalForEnemy(pendingParleyEnemy)}
          onKeepExistingBattle={() => {
            setPendingParleyEnemy(null);
            setGameMode('tactical');
          }}
        />
      )}

      {/* CLARA-08: Resumo Pós-Combate Acionável */}
      <VictorySummaryModal
        data={victorySummary}
        hero={state.hero}
        onEquipItem={(itemId) => dispatch({ type: 'EQUIP_FROM_BAG', bagItemId: itemId })}
        onOpenLevelUp={() => {
          setVictorySummary(null);
          setLevelUpOpen(true);
        }}
        onContinue={() => setVictorySummary(null)}
      />

      <AchievementsModal
        open={achievementsOpen}
        meta={meta}
        activeTitle={state.hero.title}
        onSelectTitle={(title) => mutateCampaign((prev) => ({ ...prev, hero: { ...prev.hero, title } }))}
        onImportProfile={(next) => {
          setMeta(next);
          saveMetaProfile(next);
        }}
        onClose={() => setAchievementsOpen(false)}
      />

      <TrainingArenaModal
        open={trainingArenaOpen}
        hero={state.hero}
        onClose={() => setTrainingArenaOpen(false)}
      />

      <PlayablePrologueModal
        open={prologueOpen}
        onComplete={() => {
          setPrologueOpen(false);
          pushToast('success', 'Prólogo Concluído!', 'Você está pronto para sua jornada épica.');
        }}
        onClose={() => setPrologueOpen(false)}
      />

      <SpotlightTour
        open={tourOpen}
        onFinish={() => {
          setTourOpen(false);
          updateSettings({ onboardingSeen: true });
        }}
      />

      <AdventurerManualModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onOpenPrologue={() => setPrologueOpen(true)}
        onOpenTour={() => setTourOpen(true)}
      />

      <PauseGrimoireModal
        open={pauseOpen}
        onClose={() => setPauseOpen(false)}
        onSaveJson={() => exportCampaignAsJson(state)}
        onExportMd={() => exportStoryAsMarkdown(state)}
        onUndoTurn={() => dispatch({ type: 'UNDO_TURN' })}
        onOpenManual={() => setManualOpen(true)}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onOpenDiceVault={() => setDiceVaultOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onBackHome={handleBackHome}
        onOpenSrdCompendium={() => setSrdCompendiumOpen(true)}
      />

      <SrdCompendiumModal
        open={srdCompendiumOpen}
        inGame={view === 'game'}
        heroArchetype={state.hero.archetype}
        heroSpellSlots={state.hero.spellSlots}
        onClose={() => setSrdCompendiumOpen(false)}
        onSpawnMonster={(monster) => {
          const enemy = srdMonsterToActiveEnemy(monster);
          mutateCampaign((prev) => ({
            ...prev,
            activeEnemy: enemy,
            bestiary: prev.bestiary.some((b) => b.name.toLowerCase() === enemy.name.toLowerCase())
              ? prev.bestiary
              : [
                  { id: generateId(), name: enemy.name, ac: enemy.ac, damageObserved: `1${enemy.damageDice}`, victories: 0 },
                  ...prev.bestiary,
                ],
          }));
          if (view === 'home') {
            pushToast('warning', `Encontro: ${enemy.name}`, `ND ${monster.cr} • CA ${enemy.ac} • PV ${enemy.hp} preparado.`);
          } else {
            pushToast('warning', `Inimigo Invocado: ${enemy.name}`, `CA ${enemy.ac} • PV ${enemy.hp} (${monster.xp} XP) entrou em cena!`);
          }
        }}
        onCastSpell={(spell) => {
          const pt = getSpellDisplayNamePt(spell);
          const circleLabel = spell.level === 0 ? 'Truque' : `Círculo ${spell.level}`;
          const schoolPtMap: Record<string, string> = {
            Abjuration: 'Abjuração',
            Conjuration: 'Conjuração',
            Divination: 'Adivinhação',
            Enchantment: 'Encantamento',
            Evocation: 'Evocação',
            Illusion: 'Ilusão',
            Necromancy: 'Necromancia',
            Transmutation: 'Transmutação',
          };
          const schoolPt = schoolPtMap[spell.school] || spell.school;
          const rangeMetric = spell.range.replace(/(\d+)\s*(?:feet|foot|ft\.?)/gi, (_, n) => {
            const meters = Math.round(Number(n) * 0.3 * 2) / 2;
            return `${meters} m`;
          });
          if (view === 'game') {
            mutateCampaign((prev) => {
              const prevSlots = prev.hero.spellSlots;
              const nextSlots =
                spell.level > 0 && prevSlots?.[spell.level]
                  ? {
                      ...prevSlots,
                      [spell.level]: {
                        ...prevSlots[spell.level],
                        used: Math.min(prevSlots[spell.level].max, prevSlots[spell.level].used + 1),
                      },
                    }
                  : prevSlots;
              return {
                ...prev,
                hero: {
                  ...prev.hero,
                  ...(spell.concentration ? { concentratingOn: pt } : {}),
                  spellSlots: nextSlots,
                },
                messages: [
                  ...prev.messages,
                  {
                    id: generateId(),
                    role: 'system',
                    text: `Conjuração SRD 5.2: ${pt} (${circleLabel} • ${schoolPt}${spell.concentration ? ' • Concentração' : ''} • ${rangeMetric})`,
                    timestamp: Date.now(),
                  },
                ],
              };
            });
          }
          pushToast(
            'info',
            `Magia: ${pt}`,
            `${circleLabel} • ${spell.school}${spell.concentration ? ' • Concentração' : ''} (${spell.range}).`,
          );
        }}
      />

      <CommandPaletteModal
        open={commandPaletteOpen}
        commands={commandItems}
        onClose={() => setCommandPaletteOpen(false)}
      />

      <RunRecapModal
        open={runRecapOpen}
        campaign={state}
        unlockedSkinLabel={lastUnlockedSkinLabel}
        onStartNextAct={(nextKey) => {
          setRunRecapOpen(false);
          const preset = HERO_PRESETS.find((p) => p.id === state.hero.presetId) || HERO_PRESETS[0];
          const nextSlot = findFirstFreeSlot(saveSlots);
          handleBeginQuest(nextKey, preset, '', nextSlot, {
            name: state.hero.name,
            title: state.hero.title,
            race: state.hero.race,
            archetype: state.hero.archetype,
            background: state.hero.background,
            alignment: state.hero.alignment,
            backstory: state.hero.backstory,
            appearance: state.hero.appearance,
            stats: state.hero.stats,
            portraitId: state.hero.portraitId || 'archer',
            proficiencies: state.hero.proficiencies,
            equipped: Object.fromEntries(
              Object.entries(state.hero.equipped).map(([k, v]) => [k, v?.name || '']),
            ) as Record<SlotKey, string>,
            startingGold: state.hero.currency.gold,
            difficulty: state.difficulty || 'padrao',
            veteranHero: state.hero,
          });
        }}
        onContinueVeteran={() => {
          setRunRecapOpen(false);
          handleBackHome();
        }}
        onBackHome={() => {
          setRunRecapOpen(false);
          handleBackHome();
        }}
        onClose={() => setRunRecapOpen(false)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
