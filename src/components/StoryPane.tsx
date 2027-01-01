import { useEffect, useRef, useState, type FormEvent } from 'react';
import { statMod } from '../data/items';
import { buildExclusiveApproach } from '../data/bg3Narrative';
import { WEATHER_META, WORLD_TIME_META } from '../data/rules';
import type { CampaignState, FontScale, RollMode, StatKey } from '../types/rpg';
import { CombatBanner } from './CombatBanner';
import { ScenarioArt } from './icons/ScenarioArt';
import { RichNarration } from './RichNarration';

interface StoryPaneProps {
  state: CampaignState;
  actionInput: string;
  setActionInput: (val: string) => void;
  isNarrating: boolean;
  canUndo: boolean;
  typewriterEnabled: boolean;
  fontScale: FontScale;
  rollMode: RollMode;
  inTacticalMode?: boolean;
  onChangeRollMode: (mode: RollMode) => void;
  onChangeFontScale: (scale: FontScale) => void;
  onSubmitAction: (text: string) => void;
  onRollPending: () => void;
  onUndoTurn: () => void;
  onRegenerate: () => void;
  onOpenMap: () => void;
  onOpenMerchant: () => void;
  onRestShort: () => void;
  onUseAbility: () => void;
  onCombatAttack: () => void;
  onCombatFlee: () => void;
  onMessagesSeen: () => void;
  onExportMarkdown: () => void;
  onToggleFavorite?: (messageId: string) => void;
  onStartSkillChallenge?: () => void;
  onResolveSkillChallengeStep?: (success: boolean) => void;
}

function inferChoiceCheckBadge(text: string, heroStats: Record<StatKey, number>): string | null {
  let stat: StatKey | null = null;
  let dc = 12;
  if (/persuad|convers|barganh|negoci|convenc|intimid/i.test(text)) {
    stat = 'CAR';
    dc = 13;
  } else if (/esgui|furtiv|silênci|escond|desvi|fug/i.test(text)) {
    stat = 'DES';
    dc = 12;
  } else if (/investig|examin|l[eê]r|runa|decifr/i.test(text)) {
    stat = 'INT';
    dc = 12;
  } else if (/olhar|percep|observ|ouv|rastre/i.test(text)) {
    stat = 'SAB';
    dc = 12;
  } else if (/forç|empurr|arromb|ergu|escal/i.test(text)) {
    stat = 'FOR';
    dc = 13;
  }
  if (!stat) return null;
  const mod = statMod(heroStats[stat]);
  const pct = Math.max(5, Math.min(95, (21 - dc + mod) * 5));
  return `[${stat} • CD ${dc} • ${pct}%]`;
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function StoryPane({
  state,
  actionInput,
  setActionInput,
  isNarrating,
  canUndo,
  typewriterEnabled,
  fontScale,
  rollMode,
  inTacticalMode = false,
  onChangeRollMode,
  onChangeFontScale,
  onSubmitAction,
  onRollPending,
  onUndoTurn,
  onRegenerate,
  onOpenMap: _onOpenMap,
  onOpenMerchant: _onOpenMerchant,
  onRestShort,
  onUseAbility,
  onCombatAttack,
  onCombatFlee,
  onMessagesSeen,
  onExportMarkdown,
  onToggleFavorite,
  onStartSkillChallenge,
  onResolveSkillChallengeStep,
}: StoryPaneProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showMechLog, setShowMechLog] = useState(true);
  const [mobileQuickOpen, setMobileQuickOpen] = useState(false);
  const [expandedRollId, setExpandedRollId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecInstance | null>(null);

  const timeMeta = WORLD_TIME_META[state.worldTime] || WORLD_TIME_META.Tarde;
  const weatherMeta = WEATHER_META[state.weather] || WEATHER_META.Ensolarado;
  const lastDmIndex = [...state.messages].map((m) => m.role).lastIndexOf('dm');

  useEffect(() => {
    const el = scrollRef.current;
    if (el && !searchQuery) {
      el.scrollTop = el.scrollHeight;
    }
  }, [state.messages.length, isNarrating, searchQuery]);

  useEffect(() => {
    if (!optionsOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc, true);
    return () => window.removeEventListener('keydown', onEsc, true);
  }, [optionsOpen]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distance > 140);
  };

  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = actionInput.trim();
    if (isNarrating) return;
    if (!clean) {
      setActionError('Escreva uma ação livre ou clique em uma das sugestões acima antes de agir.');
      return;
    }
    setActionError(null);
    onSubmitAction(clean);
  };

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
    );

  const toggleVoiceDictation = () => {
    if (!speechSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecInstance;
        webkitSpeechRecognition?: new () => SpeechRecInstance;
      };
      const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!Ctor) return;
      const rec = new Ctor();
      rec.lang = 'pt-BR';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setActionInput(actionInput ? `${actionInput} ${transcript}` : transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const toggleSpeak = (msgId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*/g, '').replace(/\*/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-BR';
    utter.rate = 0.98;
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const baseMessages = showMechLog
    ? state.messages
    : state.messages.filter((m) => m.role !== 'system' || /^(Viagem|Descanso|Ato|Vitória|Derrota)/i.test(m.text.trim()));
  const visibleMessages = searchQuery.trim()
    ? baseMessages.filter((m) => m.text.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : baseMessages;

  const fontClass =
    fontScale === 'sm' ? 'prose-story-sm' : fontScale === 'lg' ? 'prose-story-lg' : 'prose-story-md';

  const quickActions = [
    { label: 'Olhar ao redor', onClick: () => setActionInput('Olhar ao redor com atenção') },
    { label: 'Investigar', onClick: () => setActionInput('Investigar pistas no local') },
    { label: 'Conversar', onClick: () => setActionInput('Conversar com quem estiver próximo') },
    { label: 'Descansar', onClick: onRestShort, disabled: Boolean(state.activeEnemy) },
  ];

  return (
    <section className="ornate-frame relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-md bg-[var(--bg-scroll)]">
      {/* Banner da Cena com Hora e Clima */}
      <div
        className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-faint)] bg-gradient-to-r px-3.5 py-2 ${timeMeta.gradient}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded border border-[var(--border-brass)] bg-[var(--bg-leather)] text-[var(--border-brass-bright)]">
            <ScenarioArt scenarioKey={state.scenarioKey} width={50} height={32} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-faint)]">
              <span className="font-heading tracking-widest uppercase">Crônica em Curso</span>
              <span>•</span>
              <span title="Hora do dia">
                {timeMeta.icon} {state.worldTime}
              </span>
              <span>•</span>
              <span title="Clima atual">
                {weatherMeta.icon} {weatherMeta.label}
              </span>
            </div>
            <h3 className="font-heading truncate text-sm font-bold text-[var(--text-ink)]">
              {state.title}
            </h3>
          </div>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHelpOpen((h) => !h)}
            title="Ajuda rápida do Pergaminho"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10.5px] font-bold text-[var(--border-brass-bright)]"
          >
            ?
          </button>
          <button
            type="button"
            onClick={() => setOptionsOpen((o) => !o)}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
          >
            Opções ▾
          </button>
          {optionsOpen && (
            <div className="absolute top-8 right-0 z-30 flex w-48 flex-col gap-1.5 rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] p-2.5 text-xs shadow-2xl">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading text-[10px] uppercase text-[var(--text-sub)]">Fonte</span>
                <div className="flex overflow-hidden rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] text-[10px]">
                  {(['sm', 'md', 'lg'] as FontScale[]).map((s, idx) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onChangeFontScale(s)}
                      className={`font-heading cursor-pointer px-1.5 py-0.5 font-bold ${
                        fontScale === s
                          ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                          : 'text-[var(--text-sub)]'
                      }`}
                    >
                      {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMechLog((v) => !v);
                  setOptionsOpen(false);
                }}
                className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-left text-[10px] uppercase text-[var(--text-ink)]"
              >
                {showMechLog ? '✓ ' : ''}Log Mecânico
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((o) => !o);
                  setOptionsOpen(false);
                }}
                className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-left text-[10px] uppercase text-[var(--text-ink)]"
              >
                Buscar no Log
              </button>
              <button
                type="button"
                disabled={!canUndo || isNarrating}
                onClick={() => {
                  onUndoTurn();
                  setOptionsOpen(false);
                }}
                className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-left text-[10px] uppercase text-[var(--text-ink)] disabled:opacity-40"
              >
                ↶ Desfazer Turno
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportMarkdown();
                  setOptionsOpen(false);
                }}
                className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-left text-[10px] uppercase text-[var(--border-brass-bright)]"
              >
                Exportar Conto (.md)
              </button>
              {onStartSkillChallenge && !state.activeSkillChallenge?.active && (
                <button
                  type="button"
                  onClick={() => {
                    onStartSkillChallenge();
                    setOptionsOpen(false);
                  }}
                  className="font-heading cursor-pointer rounded border border-amber-500/50 bg-amber-950/35 px-2 py-1 text-left text-[10px] uppercase text-amber-200"
                >
                  Cena de Tensão
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {helpOpen && (
        <div className="border-b border-[var(--border-faint)] bg-[var(--bg-inset)] px-3.5 py-2 text-[11px] text-[var(--text-sub)]">
          Escreva qualquer ação livre ou clique nas sugestões com preview de teste (<code>[CAR • CD 13]</code>). Passe o mouse em termos sublinhados como <strong>CA</strong>, <strong>CD</strong> ou <strong>PV</strong> para ver o glossário.
        </div>
      )}

      {/* [135] Alerta Preventivo Inteligente */}
      {((state.hero.hp > 0 && state.hero.hp / Math.max(1, state.hero.maxHp) < 0.2) ||
        (Boolean(state.activeEnemy) && !state.hero.equipped.melee && !state.hero.equipped.ranged)) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-amber-500/50 bg-amber-950/40 px-3.5 py-1.5 text-[11px] text-amber-200">
          {state.hero.hp / Math.max(1, state.hero.maxHp) < 0.2 && (
            <span>Atenção: PV crítico ({state.hero.hp}/{state.hero.maxHp}). Use uma poção ou recue antes de arriscar!</span>
          )}
          {Boolean(state.activeEnemy) && !state.hero.equipped.melee && !state.hero.equipped.ranged && (
            <span>Você está desarmado em combate! Equipe uma arma na Mochila.</span>
          )}
        </div>
      )}

      {/* [139] Dica educativa após 2 falhas seguidas */}
      {state.rollHistory.length >= 2 &&
        state.rollHistory.slice(0, 2).every((r) => !r.isGood) && (
          <div className="shrink-0 border-b border-sky-500/40 bg-sky-950/35 px-3.5 py-1 text-[10.5px] text-sky-200">
            Dica: Após falhas seguidas, tente mudar de abordagem usando sua perícia proficiente, equipamento aprimorado ou Vantagem (Furtivo/Flanqueio).
          </div>
        )}

      {/* [166] Skill Challenge / Cena de Tensão */}
      {state.activeSkillChallenge?.active && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-brass-bright)] bg-indigo-950/40 px-3.5 py-2 text-xs">
          <div>
            <strong className="font-heading text-[10.5px] uppercase text-indigo-200">
              {state.activeSkillChallenge.title}
            </strong>
            <span className="ml-2 text-[11px] text-emerald-300">
              Sucessos: {'●'.repeat(state.activeSkillChallenge.successes)}
              {'○'.repeat(Math.max(0, state.activeSkillChallenge.requiredSuccesses - state.activeSkillChallenge.successes))}
            </span>
            <span className="ml-2 text-[11px] text-rose-300">
              Falhas: {'●'.repeat(state.activeSkillChallenge.failures)}
              {'○'.repeat(Math.max(0, state.activeSkillChallenge.maxFailures - state.activeSkillChallenge.failures))}
            </span>
          </div>
          {onResolveSkillChallengeStep && (
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => onResolveSkillChallengeStep(true)}
                className="cursor-pointer rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white"
              >
                + Sucesso
              </button>
              <button
                type="button"
                onClick={() => onResolveSkillChallengeStep(false)}
                className="cursor-pointer rounded bg-rose-700 px-2 py-0.5 text-[10px] font-bold text-white"
              >
                + Falha
              </button>
            </div>
          )}
        </div>
      )}

      {searchOpen && (
        <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border-faint)] bg-[var(--bg-inset)] px-3.5 py-2 animate-fade-slide">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar trechos do pergaminho..."
            className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1 text-xs text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)]"
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            className="font-heading cursor-pointer text-xs text-[var(--text-sub)] hover:text-[var(--text-ink)]"
          >
            Fechar
          </button>
        </div>
      )}

      {state.activeEnemy && !inTacticalMode && (
        <CombatBanner
          enemy={state.activeEnemy}
          classAbility={state.hero.classAbility}
          onAttack={onCombatAttack}
          onUseAbility={onUseAbility}
          onFlee={onCombatFlee}
        />
      )}

      {/* Histórico */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={`flex flex-1 flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-8 sm:px-6 ${fontClass}`}
      >
        {visibleMessages.length === 0 ? (
          <p className="text-center text-sm italic text-[var(--text-faint)]">
            Nenhum trecho encontrado para “{searchQuery}”.
          </p>
        ) : (
          visibleMessages.map((msg) => {
            const isLastDm =
              !searchQuery && msg.role === 'dm' && state.messages[lastDmIndex]?.id === msg.id;

            if (msg.role === 'dm') {
              return (
                <div
                  key={msg.id}
                  className="max-w-[74ch] self-start rounded border border-[var(--border-faint)] border-l-[3px] border-l-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] px-4 py-3.5 animate-fade-slide"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="font-heading text-[11px] font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
                      ❖ O Mestre Narra
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(msg.id)}
                          title="Favoritar cena"
                          className={`cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] ${
                            state.favoritedMessageIds?.includes(msg.id)
                              ? 'text-amber-300'
                              : 'text-[var(--text-faint)]'
                          }`}
                        >
                          {state.favoritedMessageIds?.includes(msg.id) ? '★' : '☆'}
                        </button>
                      )}
                      {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                        <button
                          type="button"
                          onClick={() => toggleSpeak(msg.id, msg.text)}
                          title="Ouvir narração em voz alta (pt-BR)"
                          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[9.5px] text-[var(--text-sub)] hover:text-[var(--border-brass-bright)]"
                        >
                          {speakingMsgId === msg.id ? 'Parar' : 'Ouvir'}
                        </button>
                      )}
                      {isLastDm && state.lastActionText && !isNarrating && (
                        <button
                          type="button"
                          onClick={onRegenerate}
                          title="Gerar nova resposta para o último turno"
                          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[9.5px] text-[var(--text-sub)] hover:text-[var(--border-brass-bright)]"
                        >
                          ↻ Regenerar
                        </button>
                      )}
                    </div>
                  </div>
                  <RichNarration
                    text={msg.text}
                    typewriter={Boolean(typewriterEnabled && msg.isNew && isLastDm)}
                    onFinishTyping={onMessagesSeen}
                    highlightQuery={searchQuery}
                  />
                  {/* [161] Caixas destacadas de diálogo direto de NPC */}
                  {msg.text
                    .split('\n')
                    .map((line) => line.trim().match(/^([A-ZÀ-Ú][^:]{1,28}):\s*[“"](.+)[”"]$/))
                    .filter((m): m is RegExpMatchArray => Boolean(m))
                    .map((m, di) => (
                      <div
                        key={`npc-dlg-${di}`}
                        className="mt-2 flex items-start gap-2.5 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)]/85 px-3 py-2 text-xs"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] font-bold text-[var(--border-brass-bright)]">
                          {m[1].charAt(0)}
                        </span>
                        <div>
                          <strong className="font-heading block text-[10.5px] uppercase text-[var(--border-brass-bright)]">
                            {m[1]}
                          </strong>
                          <span className="italic text-[var(--text-ink)]">“{m[2]}”</span>
                        </div>
                      </div>
                    ))}
                </div>
              );
            }

            if (msg.role === 'player') {
              return (
                <div
                  key={msg.id}
                  className="max-w-[72ch] self-end rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2.5 italic text-[var(--text-ink)] animate-fade-slide"
                >
                  “{msg.text}”
                </div>
              );
            }

            if (msg.role === 'loot') {
              return (
                <div
                  key={msg.id}
                  className="font-heading self-center rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-4 py-1.5 text-center text-xs font-bold tracking-wide text-[var(--border-brass-bright)] animate-loot"
                >
                  {msg.text}
                </div>
              );
            }

            if (msg.role === 'system') {
              const isSceneBreak = /^(Viagem|Descanso|Ato|Vitória|Derrota)/i.test(msg.text.trim());
              if (isSceneBreak) {
                return (
                  <div
                    key={msg.id}
                    className="font-heading flex items-center gap-2.5 py-1 text-[10.5px] tracking-wider uppercase text-[var(--border-brass-bright)] animate-fade-slide"
                  >
                    <span className="h-px flex-1 bg-[var(--border-faint)]" />
                    <span className="text-center">
                      {msg.text} • {state.worldTime}
                    </span>
                    <span className="h-px flex-1 bg-[var(--border-faint)]" />
                  </div>
                );
              }
              return (
                <div
                  key={msg.id}
                  className="font-heading self-center rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3.5 py-1 text-center text-[11px] text-[var(--text-sub)] animate-fade-slide"
                >
                  <RichNarration text={msg.text} highlightQuery={searchQuery} />
                </div>
              );
            }

            return (
              <div key={msg.id} className="self-center text-center animate-fade-slide">
                <button
                  type="button"
                  onClick={() => setExpandedRollId((cur) => (cur === msg.id ? null : msg.id))}
                  title="Clique para ver a fórmula detalhada"
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3.5 py-1.5 text-xs font-bold text-[var(--border-brass-bright)]"
                >
                  <RichNarration text={msg.text} highlightQuery={searchQuery} />
                </button>
                {expandedRollId === msg.id && (
                  <p className="mt-1 text-[10px] italic text-[var(--text-sub)]">
                    Fórmula D20: dado + modificador de atributo + arma/proficiência + bônus situacionais (flanqueio/bênção).
                  </p>
                )}
              </div>
            );
          })
        )}

        {isNarrating && (
          <div className="max-w-[60ch] self-start rounded border border-[var(--border-brass)] bg-[var(--bg-scroll-card)]/90 px-4 py-3 animate-fade-slide">
            <span className="font-heading inline-flex items-center gap-2 text-xs italic text-[var(--border-brass-bright)] animate-quill">
              ❖ O Mestre inscreve o destino no pergaminho...
            </span>
          </div>
        )}
      </div>

      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="font-heading absolute right-4 bottom-28 z-20 cursor-pointer rounded-full border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] px-3 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] shadow-lg"
        >
          ↓ Última cena
        </button>
      )}

      {/* Banner de Teste Obrigatório */}
      {state.pendingCheck && (
        <div className="mx-3 mb-2 flex shrink-0 flex-wrap items-center gap-3 rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3.5 py-2.5 animate-fade-slide">
          <div
            className="font-heading flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#ffd796]/45 text-[11px] font-bold text-[#f9ebd2]"
            style={{
              background: 'radial-gradient(circle at 35% 35%, var(--wax-red-bright), var(--wax-red))',
            }}
          >
            D20
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-heading block text-[10px] font-bold tracking-wider uppercase text-[var(--border-brass-bright)]">
              Decreto do Mestre • Teste {state.pendingCheck.isCombat ? 'de Combate' : 'de Perícia'}
            </span>
            <strong className="block text-sm text-[var(--text-ink)]">
              {state.pendingCheck.label} ({state.pendingCheck.stat}) • CD {state.pendingCheck.dc}
            </strong>
            <span className="block text-xs text-[var(--text-sub)]">
              {state.pendingCheck.reason}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={rollMode}
              onChange={(e) => onChangeRollMode(e.target.value as RollMode)}
              aria-label="Modo de rolagem"
              className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-1.5 py-1.5 text-[10px] text-[var(--text-ink)]"
            >
              <option value="normal">Normal</option>
              <option value="advantage">Vantagem (2d20↑)</option>
              <option value="disadvantage">Desvantagem (2d20↓)</option>
            </select>
            <button
              type="button"
              onClick={onRollPending}
              className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3.5 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
            >
              Lançar D20
            </button>
          </div>
        </div>
      )}

      {/* Sugestões do Mestre com Preview de Teste [163] + Opção Exclusiva de Classe/Raça [164] */}
      {state.suggestions?.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-1.5 px-3.5 pb-1.5">
          {state.suggestions.map((sug, i) => {
            const badge = inferChoiceCheckBadge(sug, state.hero.stats);
            return (
              <div
                key={`${sug}-${i}`}
                className="flex shrink-0 items-stretch overflow-hidden rounded border border-[var(--border-brass)] bg-[var(--bg-scroll-card)] transition hover:border-[var(--border-brass-bright)]"
              >
                <button
                  type="button"
                  disabled={isNarrating || state.hero.hp <= 0}
                  onClick={() => {
                    setActionError(null);
                    onSubmitAction(sug);
                  }}
                  title="Clique para executar esta ação diretamente"
                  className="min-h-[44px] cursor-pointer px-2.5 py-1 text-left text-xs text-[var(--text-sub)] transition hover:text-[var(--text-ink)] disabled:opacity-45 md:min-h-0"
                >
                  {sug}
                  {badge && (
                    <span className="ml-1.5 text-[9.5px] font-bold text-[var(--border-brass-bright)]">
                      {badge}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setActionInput(sug);
                    document.getElementById('action-input')?.focus();
                  }}
                  title="Editar texto desta sugestão antes de enviar"
                  aria-label={`Editar sugestão: ${sug}`}
                  className="flex min-h-[44px] min-w-[32px] cursor-pointer items-center justify-center border-l border-[var(--border-faint)] bg-[var(--bg-inset)]/60 px-1.5 text-[10px] text-[var(--text-faint)] transition hover:text-[var(--border-brass-bright)] md:min-h-0"
                >
                  ✎
                </button>
              </div>
            );
          })}
          {(() => {
            const excl = buildExclusiveApproach(state.scenarioKey, state.hero);
            return (
              <button
                type="button"
                disabled={isNarrating || state.hero.hp <= 0}
                onClick={() => {
                  setActionError(null);
                  onSubmitAction(excl.actionText);
                }}
                title="Executar abordagem exclusiva da sua Espécie / Classe / Antecedente"
                className="min-h-[44px] shrink-0 cursor-pointer rounded border border-[#cfa246] bg-[#2a1d10]/85 px-2.5 py-1 text-xs font-bold text-[#f3d48b] transition hover:border-[#f5d88d] disabled:opacity-45 md:min-h-0"
              >
                ✦ {excl.label}
              </button>
            );
          })()}
        </div>
      )}

      {/* Atalhos Rápidos (recolhíveis no mobile para >= 50% de área de leitura!) */}
      <div className="shrink-0 border-t border-[var(--border-faint)] bg-[var(--bg-inset)]/70 px-3 py-1">
        <button
          type="button"
          onClick={() => setMobileQuickOpen((o) => !o)}
          className="font-heading min-h-[32px] w-full cursor-pointer text-left text-[10px] font-bold uppercase text-[var(--border-brass-bright)] md:hidden"
        >
          {mobileQuickOpen ? '▾ Ocultar Atalhos' : '▸ Atalhos Rápidos'}
        </button>
        <div className={`${mobileQuickOpen ? 'mt-1 flex' : 'hidden'} flex-wrap gap-1.5 md:flex`}>
          {quickActions.map((qa) => (
            <button
              key={qa.label}
              type="button"
              disabled={qa.disabled}
              onClick={() => {
                qa.onClick();
                setMobileQuickOpen(false);
              }}
              className="font-heading min-h-[36px] shrink-0 cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2.5 py-1 text-[10px] font-bold text-[var(--text-sub)] hover:border-[var(--border-brass-bright)] hover:text-[var(--border-brass-bright)] disabled:opacity-40 md:min-h-[28px]"
            >
              {qa.label}
            </button>
          ))}
        </div>
      </div>

      {/* Formulário de Ação */}
      <form
        onSubmit={handleFormSubmit}
        noValidate
        className="flex shrink-0 flex-col gap-1 border-t border-[var(--border-brass)] bg-[var(--bg-leather)] px-3.5 py-2.5"
      >
        <div className="flex gap-2">
          <input
            id="action-input"
            type="text"
            value={actionInput}
            onChange={(e) => {
              setActionInput(e.target.value);
              if (actionError) setActionError(null);
            }}
            placeholder="Sua ação... (Ctrl+Enter)"
            autoComplete="off"
            disabled={state.hero.hp <= 0}
            className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)] disabled:opacity-50"
          />
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceDictation}
              title="Ditar ação por voz (pt-BR)"
              aria-label="Ditar ação por voz"
              className={`min-h-[44px] shrink-0 cursor-pointer rounded border px-2.5 py-2 text-sm md:min-h-0 ${
                isListening
                  ? 'border-rose-400 bg-rose-900/70 text-rose-100 animate-pulse'
                  : 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass-bright)]'
              }`}
            >
              Voz
            </button>
          )}
          <button
            type="submit"
            disabled={isNarrating || state.hero.hp <= 0}
            className="font-heading min-h-[44px] shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)] disabled:opacity-50 md:min-h-0"
          >
            {isNarrating ? 'Narrando...' : 'Agir'}
          </button>
        </div>
        {actionError && (
          <p role="alert" className="text-[11px] font-medium text-amber-300">
            {actionError}
          </p>
        )}
      </form>
    </section>
  );
}
