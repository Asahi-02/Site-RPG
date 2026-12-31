import { useCallback, useEffect, useRef, useState } from 'react';
import { BackpackFullModal } from './components/BackpackFullModal';
import { CodexPanel } from './components/CodexPanel';
import { DiceCinemaModal } from './components/DiceCinemaModal';
import { FallenHeroModal } from './components/FallenHeroModal';
import { HeroPanel } from './components/HeroPanel';
import { HomeView } from './components/HomeView';
import { InventoryPanel } from './components/InventoryPanel';
import { KingdomMapModal } from './components/KingdomMapModal';
import { LevelUpModal } from './components/LevelUpModal';
import { MerchantModal } from './components/MerchantModal';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryPane } from './components/StoryPane';
import { ToastContainer } from './components/ToastContainer';
import { computeEquipmentTotals, statMod } from './data/items';
import { SCENARIOS, createCampaignState } from './data/presets';
import { getProficiencyBonus, inferSkillFromLabel } from './data/rules';
import { AMBIENT_OPTIONS } from './engine/ambient';
import { playSoundCue } from './engine/audio';
import {
  callGeminiDM,
  classifyDMError,
  generateLocalDMResponse,
  summarizeCampaignMemory,
} from './engine/dm';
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
import { useCampaignReducer } from './hooks/useCampaignReducer';
import { useSettings } from './hooks/useSettings';
import type {
  AmbientSoundKey,
  DiceRollConfig,
  DiceRollModifierBreakdown,
  DiceRollResult,
  HeroPreset,
  MapNode,
  PendingBackpackOverflow,
  PortraitId,
  RollMode,
  SaveSlotMeta,
  ScenarioKey,
  SkillCheck,
  SkillName,
  SlotKey,
  StatKey,
  ThemeKey,
  ToastMessage,
} from './types/rpg';
import { exportCampaignAsJson, exportStoryAsMarkdown } from './utils/export';
import { generateId } from './utils/id';

type ViewMode = 'home' | 'game';
type MobileTab = 'story' | 'hero' | 'inventory' | 'codex';

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [mobileTab, setMobileTab] = useState<MobileTab>('story');
  const [saveSlots, setSaveSlots] = useState<Array<SaveSlotMeta | null>>(() => listSaveSlots());
  const [activeSlot, setActiveSlot] = useState<number>(() => getActiveSlotIndex());
  const { settings, updateSettings, cycleSkin } = useSettings();

  const [store, dispatch] = useCampaignReducer(
    () => loadCampaignFromSlot(getActiveSlotIndex()) || createCampaignState(),
  );
  const state = store.campaign;

  // Always keep fresh ref to avoid stale closures in async DM/dice callbacks
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const [actionInput, setActionInput] = useState('');
  const [isNarrating, setIsNarrating] = useState(false);
  const [aiFallbackReason, setAiFallbackReason] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [merchantOpen, setMerchantOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(() => !settings.onboardingSeen);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastAddedItemId, setLastAddedItemId] = useState<string | null>(null);
  const [lastEquippedSlot, setLastEquippedSlot] = useState<SlotKey | null>(null);
  const [lastRoll, setLastRoll] = useState<DiceRollResult | null>(null);
  const [homeDemoVal, setHomeDemoVal] = useState(20);
  const [homeDemoCaption, setHomeDemoCaption] = useState('Toque no dado para rolar o destino');
  const [rollMode, setRollMode] = useState<RollMode>('normal');
  const [rollConfig, setRollConfig] = useState<DiceRollConfig | null>(null);
  const [backpackOverflow, setBackpackOverflow] = useState<PendingBackpackOverflow | null>(null);
  const [mobileBadges, setMobileBadges] = useState<{ inventory: boolean; codex: boolean }>({
    inventory: false,
    codex: false,
  });

  const pushToast = useCallback((kind: ToastMessage['kind'], title: string, message: string) => {
    const id = generateId();
    setToasts((prev) => [...prev.slice(-3), { id, kind, title, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  // Process pure side effects emitted by reducer outside StrictMode updaters
  useEffect(() => {
    if (store.effects.length === 0) return;
    store.effects.forEach((eff) => {
      switch (eff.type) {
        case 'sound':
          playSoundCue(eff.cue);
          break;
        case 'highlightAdded':
          setLastAddedItemId(eff.itemId);
          break;
        case 'highlightEquipped':
          setLastEquippedSlot(eff.slot);
          break;
        case 'toast':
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
          setBackpackOverflow({
            pendingItem: eff.pendingItem,
            source: eff.source,
            unequipSlot: eff.unequipSlot,
          });
          break;
      }
    });
    dispatch({ type: 'CLEAR_EFFECTS' });
  }, [store.effects, dispatch, pushToast, mobileTab]);

  // Persist active campaign when playing
  useEffect(() => {
    if (view !== 'game') return;
    saveCampaignToSlot(activeSlot, state);
    setSaveSlots(listSaveSlots());
  }, [state, activeSlot, view]);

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
          const response = generateLocalDMResponse(current, userText);
          dispatch({ type: 'APPLY_DM_RESPONSE', response });
        }

        // Auto memory summary every 15 player turns
        if (current.turnCount > 0 && current.turnCount % 15 === 0) {
          const summary = await summarizeCampaignMemory(current, settings);
          dispatch({ type: 'UPDATE_MEMORY', memory: summary });
          pushToast('info', 'Memória Condensada', 'Resumo automático do pergaminho atualizado.');
        }
      } catch (err) {
        const reason = classifyDMError(err);
        setAiFallbackReason(reason);
        pushToast(
          'warning',
          'Mestre Local assumiu o turno',
          `${reason} Continuando localmente.`,
        );
        const fallback = generateLocalDMResponse(current, userText);
        dispatch({ type: 'APPLY_DM_RESPONSE', response: fallback });
      } finally {
        setIsNarrating(false);
      }
    },
    [settings, dispatch, pushToast],
  );

  const handleSubmitAction = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isNarrating || stateRef.current.hero.hp <= 0) return;
      setActionInput('');
      dispatch({ type: 'PUSH_PLAYER_MESSAGE', text });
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
    [dispatch, isNarrating, resolveDM],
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

      const inferredSkill = opts.pending?.skill || (opts.pending ? inferSkillFromLabel(opts.pending.label) : null);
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
      if (hero.conditions.some((c) => c.type === 'furtivo') || stateRef.current.abilityBuffActive?.advantage) {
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

      // Structured combat damage roll on hit!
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

      // Flee check handling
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
    [rollConfig, dispatch, resolveDM],
  );

  const handleBeginQuest = (
    scenarioKey: ScenarioKey,
    preset: HeroPreset,
    customText: string,
    targetSlot: number,
    overrides: {
      name: string;
      race?: string;
      archetype: string;
      background?: string;
      alignment?: string;
      backstory?: string;
      stats: Record<StatKey, number>;
      portraitId: PortraitId;
      portraitUrl?: string;
      proficiencies?: SkillName[];
      equipped?: Record<SlotKey, string>;
      startingGold?: number;
    },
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
    setMobileTab('story');
    setView('game');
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
    await handleSubmitAction(`Viajar até ${node.name} (${node.description})`);
  };

  // Global keyboard shortcuts on desktop
  useEffect(() => {
    if (view !== 'game') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (rollConfig || settingsOpen || merchantOpen || mapOpen || levelUpOpen || onboardingOpen || backpackOverflow) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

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
        openDiceRoll({
          mode: 'game',
          stat: stateRef.current.pendingCheck?.stat || 'DES',
          pending: stateRef.current.pendingCheck,
        });
      } else if (lower === 'm') {
        e.preventDefault();
        setMapOpen(true);
      } else if (lower === 'i') {
        e.preventDefault();
        setMobileTab('inventory');
        document.getElementById('inventory-section')?.focus();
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
    actionInput,
    isNarrating,
    handleSubmitAction,
    openDiceRoll,
  ]);

  const equippedCount = Object.values(state.hero.equipped).filter(Boolean).length;
  const themeOrder: ThemeKey[] = ['grimoire', 'parchment', 'elven', 'obsidian'];
  const themeNames: Record<ThemeKey, string> = {
    grimoire: 'Grimório',
    parchment: 'Pergaminho',
    elven: 'Élfico',
    obsidian: 'Obsidiana',
  };

  const hasCloudOracle = Boolean(settings.proxyUrl.trim() || settings.apiKey.trim());
  const oracleBadgeText = !hasCloudOracle
    ? 'Mestre Local'
    : aiFallbackReason
      ? 'Fallback Local'
      : settings.proxyUrl.trim()
        ? 'Oráculo Proxy'
        : `Oráculo Gemini (${settings.model})`;

  return (
    <>
      {view === 'home' ? (
        <HomeView
          skin={settings.skin}
          theme={settings.theme}
          homeDemoVal={homeDemoVal}
          homeDemoCaption={homeDemoCaption}
          saveSlots={saveSlots}
          activeSlotIndex={activeSlot}
          onSelectSkin={(skin) => updateSettings({ skin })}
          onSelectTheme={(theme) => updateSettings({ theme })}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onResumeSlot={handleResumeSlot}
          onDuplicateSlot={handleDuplicateSlot}
          onDeleteSlot={handleDeleteSlot}
          onImportSaveFile={handleImportSaveFile}
          onDemoRoll={() => openDiceRoll({ mode: 'home', stat: 'DES' })}
          onBeginQuest={handleBeginQuest}
        />
      ) : (
        <div className="mx-auto flex h-[100dvh] w-full max-w-[1380px] flex-col gap-2.5 overflow-hidden p-2.5 sm:p-3.5">
          {/* Header do Jogo */}
          <header className="relative flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] px-3.5 py-2 shadow-lg">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setView('home')}
                className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
              >
                ← Início
              </button>
              <div className="min-w-0">
                <h2 className="font-heading truncate text-sm font-bold text-[var(--border-brass-bright)]">
                  {state.title}
                </h2>
                <p className="truncate text-xs italic text-[var(--text-sub)]">
                  {state.hero.name} • {state.hero.archetype} • Slot {activeSlot + 1}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span
                title={aiFallbackReason || undefined}
                className={`font-heading hidden rounded border px-2.5 py-1 text-[10px] uppercase md:inline-block ${
                  !hasCloudOracle
                    ? 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                    : aiFallbackReason
                      ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                      : 'border-[var(--vital-green)] bg-[var(--bg-inset)] text-[var(--vital-green)]'
                }`}
              >
                {oracleBadgeText}
              </span>

              <button
                type="button"
                onClick={() => setMapOpen(true)}
                title="Abrir Mapa (M)"
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[11px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
              >
                🗺 Mapa
              </button>

              {/* Menu rápido de áudio & ambiente */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAudioMenuOpen((o) => !o)}
                  title="Controle de Áudio e Ambiente"
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[11px] font-bold text-[var(--border-brass-bright)]"
                >
                  {settings.muted ? '🔇' : '🔊'}
                </button>
                {audioMenuOpen && (
                  <div className="absolute right-0 z-40 mt-1.5 flex w-60 flex-col gap-2.5 rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] p-3 shadow-2xl">
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-[10px] font-bold uppercase text-[var(--border-brass-bright)]">
                        Som & Ambiente
                      </span>
                      <button
                        type="button"
                        onClick={() => updateSettings({ muted: !settings.muted })}
                        className="font-heading cursor-pointer rounded border border-[var(--border-brass)] px-2 py-0.5 text-[10px] text-[var(--text-ink)]"
                      >
                        {settings.muted ? 'Desmutar' : 'Mutar'}
                      </button>
                    </div>
                    <label className="flex flex-col gap-0.5 text-[10px] text-[var(--text-sub)]">
                      <span>Volume Global: {Math.round(settings.masterVolume * 100)}%</span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={settings.masterVolume}
                        onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
                        className="accent-[var(--gold-primary)]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-[10px] text-[var(--text-sub)]">
                      <span>Efeitos (SFX): {Math.round(settings.sfxVolume * 100)}%</span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={settings.sfxVolume}
                        onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                        className="accent-[var(--gold-primary)]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-[10px] text-[var(--text-sub)]">
                      <span>Ambiente: {Math.round(settings.ambientVolume * 100)}%</span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={settings.ambientVolume}
                        onChange={(e) => updateSettings({ ambientVolume: Number(e.target.value) })}
                        className="accent-[var(--gold-primary)]"
                      />
                    </label>
                    <select
                      value={settings.ambientSound}
                      onChange={(e) =>
                        updateSettings({ ambientSound: e.target.value as AmbientSoundKey })
                      }
                      aria-label="Som ambiente"
                      className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)]"
                    >
                      {AMBIENT_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <select
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as ThemeKey })}
                aria-label="Tema"
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[10.5px] font-bold uppercase text-[var(--text-ink)]"
              >
                {themeOrder.map((t) => (
                  <option key={t} value={t}>
                    {themeNames[t]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                title="Guia Rápido"
                className="font-heading hidden cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1.5 text-[11px] font-bold text-[var(--border-brass-bright)] sm:inline-block"
              >
                ?
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[11px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
              >
                Oráculo IA
              </button>
            </div>
          </header>

          {/* Navegação Mobile com Badges de Notificação */}
          <nav className="flex shrink-0 overflow-hidden rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] lg:hidden">
            {[
              { id: 'story' as MobileTab, label: 'Pergaminho', badge: false },
              { id: 'hero' as MobileTab, label: 'Herói & D20', badge: false },
              {
                id: 'inventory' as MobileTab,
                label: `Inventário (${equippedCount}+${state.hero.backpack.length})`,
                badge: mobileBadges.inventory,
              },
              { id: 'codex' as MobileTab, label: 'Códice', badge: mobileBadges.codex },
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => {
                  setMobileTab(tabItem.id);
                  if (tabItem.id === 'inventory') {
                    setMobileBadges((b) => ({ ...b, inventory: false }));
                  }
                  if (tabItem.id === 'codex') {
                    setMobileBadges((b) => ({ ...b, codex: false }));
                  }
                }}
                className={`font-heading relative flex-1 cursor-pointer border-b-2 px-2 py-2 text-[11px] font-bold transition ${
                  mobileTab === tabItem.id
                    ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] text-[var(--border-brass-bright)]'
                    : 'border-transparent text-[var(--text-sub)]'
                }`}
              >
                {tabItem.label}
                {tabItem.badge && (
                  <span
                    aria-label="Nova atualização"
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]"
                  />
                )}
              </button>
            ))}
          </nav>

          {/* Layout Principal */}
          <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,440px)]">
            <div className={`${mobileTab === 'story' ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-col lg:flex`}>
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
                    openDiceRoll({
                      mode: 'game',
                      stat: state.pendingCheck.stat,
                      pending: state.pendingCheck,
                    });
                  }
                }}
                onUndoTurn={() => dispatch({ type: 'UNDO_TURN' })}
                onRegenerate={handleRegenerate}
                onOpenMap={() => setMapOpen(true)}
                onOpenMerchant={() => setMerchantOpen(true)}
                onRestShort={() => dispatch({ type: 'REST_SHORT' })}
                onUseAbility={() => dispatch({ type: 'USE_CLASS_ABILITY' })}
                onCombatAttack={() => {
                  const enemy = state.activeEnemy;
                  if (!enemy) return;
                  const ranged = state.hero.equipped.ranged;
                  const melee = state.hero.equipped.melee || state.hero.equipped.offhand;
                  const weapon = melee || ranged;
                  const stat: StatKey = !melee && ranged ? 'DES' : 'FOR';
                  openDiceRoll({
                    mode: 'game',
                    stat,
                    pending: {
                      stat,
                      label: weapon ? `Ataque com ${weapon.name}` : 'Ataque Corpo a Corpo',
                      dc: enemy.ac,
                      reason: `Atingir ${enemy.name} (CA ${enemy.ac}).`,
                      isCombat: true,
                    },
                  });
                }}
                onCombatFlee={() => {
                  openDiceRoll({
                    mode: 'game',
                    stat: 'DES',
                    pending: {
                      stat: 'DES',
                      label: 'Tentar Fugir do Combate',
                      dc: 12,
                      reason: 'Escapar ileso do inimigo atual.',
                      skill: 'Furtividade',
                    },
                  });
                }}
                onMessagesSeen={() => dispatch({ type: 'MARK_MESSAGES_SEEN' })}
                onExportMarkdown={() => exportStoryAsMarkdown(state)}
              />
            </div>

            <aside
              className={`${mobileTab !== 'story' ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-col gap-3 overflow-y-auto overflow-x-hidden pr-0.5 lg:flex`}
            >
              <div className={`${mobileTab === 'hero' ? 'block' : 'hidden'} lg:block`}>
                <HeroPanel
                  hero={state.hero}
                  skin={settings.skin}
                  lastRoll={lastRoll}
                  rollHistory={state.rollHistory}
                  inCombat={Boolean(state.activeEnemy)}
                  onCycleSkin={cycleSkin}
                  onRollStat={(stat) =>
                    openDiceRoll({
                      mode: 'game',
                      stat: state.pendingCheck ? state.pendingCheck.stat : stat,
                      pending: state.pendingCheck,
                    })
                  }
                  onRollDeathSave={() => openDiceRoll({ mode: 'death', stat: 'FOR' })}
                  onUseAbility={() => dispatch({ type: 'USE_CLASS_ABILITY' })}
                  onRestShort={() => dispatch({ type: 'REST_SHORT' })}
                  onRestLong={() => dispatch({ type: 'REST_LONG' })}
                  onOpenLevelUp={() => setLevelUpOpen(true)}
                />
              </div>

              <div className={`${mobileTab === 'inventory' ? 'block' : 'hidden'} lg:block`}>
                <InventoryPanel
                  hero={state.hero}
                  lastAddedItemId={lastAddedItemId}
                  lastEquippedSlot={lastEquippedSlot}
                  onUnequip={(slot) => dispatch({ type: 'UNEQUIP_SLOT', slot })}
                  onEquipFromBag={(bagItemId, targetSlot) =>
                    dispatch({ type: 'EQUIP_FROM_BAG', bagItemId, targetSlot })
                  }
                  onAddItem={(name, announce = true, overrides) =>
                    dispatch({ type: 'ADD_ITEM', name, announce, overrides })
                  }
                  onConsumeItem={(bagItemId) => dispatch({ type: 'CONSUME_ITEM', bagItemId })}
                  onDropItem={(bagItemId) => dispatch({ type: 'DROP_ITEM', bagItemId })}
                  onUseInScene={(itemName) => {
                    setActionInput(`Usar ${itemName} na cena atual`);
                    setMobileTab('story');
                  }}
                  onSharpenItem={(itemId, isEquipped, slot) =>
                    dispatch({ type: 'SHARPEN_ITEM', itemId, isEquipped, slot })
                  }
                  onEditForgedItem={(itemId, isEquipped, name, desc, slot) =>
                    dispatch({ type: 'EDIT_FORGED_ITEM', itemId, isEquipped, name, desc, slot })
                  }
                  onOpenMerchant={() => setMerchantOpen(true)}
                  inCombat={Boolean(state.activeEnemy)}
                />
              </div>

              <div className={`${mobileTab === 'codex' ? 'block' : 'hidden'} lg:block`}>
                <CodexPanel
                  memory={state.memory}
                  codex={state.codex}
                  quests={state.quests}
                  npcs={state.npcs}
                  bestiary={state.bestiary}
                  notes={state.notes}
                  onExportSave={() => exportCampaignAsJson(state)}
                  onImportSaveFile={handleImportSaveFile}
                  onAddQuest={(title, description) =>
                    dispatch({ type: 'ADD_QUEST', title, description })
                  }
                  onUpdateQuestStatus={(questId, status) =>
                    dispatch({ type: 'UPDATE_QUEST_STATUS', questId, status })
                  }
                  onAddNpc={(name, role, relation, location) =>
                    dispatch({ type: 'ADD_NPC', name, role, relation, location })
                  }
                  onAddNote={(title, body) => dispatch({ type: 'ADD_NOTE', title, body })}
                  onUpdateNote={(noteId, title, body) =>
                    dispatch({ type: 'UPDATE_NOTE', noteId, title, body })
                  }
                  onDeleteNote={(noteId) => dispatch({ type: 'DELETE_NOTE', noteId })}
                />
              </div>
            </aside>
          </main>
        </div>
      )}

      {/* Modais */}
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
          setBackpackOverflow(null);
        }}
        onCancel={() => setBackpackOverflow(null)}
      />

      <FallenHeroModal
        open={state.heroFallen}
        heroName={state.hero.name}
        gold={state.hero.currency.gold}
        onWakeAtCamp={() => dispatch({ type: 'WAKE_AT_CAMP' })}
        onRestartJourney={() => {
          setView('home');
        }}
      />

      <LevelUpModal
        open={levelUpOpen}
        hero={state.hero}
        onChooseStat={(stat) => dispatch({ type: 'APPLY_LEVEL_UP', stat })}
        onClose={() => setLevelUpOpen(false)}
      />

      <MerchantModal
        open={merchantOpen}
        hero={state.hero}
        onClose={() => setMerchantOpen(false)}
        onBuy={(name, costGold, quantity, rarity, desc) =>
          dispatch({ type: 'BUY_ITEM', name, costGold, quantity, rarity, desc })
        }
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

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
