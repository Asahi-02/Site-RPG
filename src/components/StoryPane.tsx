import { useEffect, useRef, useState, type FormEvent } from 'react';
import { WEATHER_META, WORLD_TIME_META } from '../data/rules';
import type { CampaignState, FontScale, RollMode } from '../types/rpg';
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
  onChangeRollMode,
  onChangeFontScale,
  onSubmitAction,
  onRollPending,
  onUndoTurn,
  onRegenerate,
  onOpenMap,
  onOpenMerchant,
  onRestShort,
  onUseAbility,
  onCombatAttack,
  onCombatFlee,
  onMessagesSeen,
  onExportMarkdown,
  onToggleFavorite,
}: StoryPaneProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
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
    if (!clean || isNarrating) return;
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

  const visibleMessages = searchQuery.trim()
    ? state.messages.filter((m) => m.text.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : state.messages;

  const fontClass =
    fontScale === 'sm' ? 'prose-story-sm' : fontScale === 'lg' ? 'prose-story-lg' : 'prose-story-md';

  const quickActions = [
    { label: 'Olhar ao redor', onClick: () => setActionInput('Olhar ao redor com atenção') },
    { label: 'Investigar', onClick: () => setActionInput('Investigar pistas no local') },
    { label: 'Conversar', onClick: () => setActionInput('Conversar com quem estiver próximo') },
    { label: 'Descansar', onClick: onRestShort, disabled: Boolean(state.activeEnemy) },
    { label: 'Abrir Mapa', onClick: onOpenMap },
    { label: 'Mercador', onClick: onOpenMerchant, disabled: Boolean(state.activeEnemy) },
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

        <div className="flex flex-wrap items-center gap-1">
          <div className="flex overflow-hidden rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] text-[10px]">
            {(['sm', 'md', 'lg'] as FontScale[]).map((s, idx) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeFontScale(s)}
                title={`Tamanho da fonte: ${idx === 0 ? 'Pequena' : idx === 1 ? 'Média' : 'Grande'}`}
                className={`font-heading cursor-pointer px-1.5 py-0.5 font-bold ${
                  fontScale === s
                    ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                    : 'text-[var(--text-sub)] hover:text-[var(--text-ink)]'
                }`}
              >
                {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            title="Buscar no histórico"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:text-[var(--border-brass-bright)]"
          >
            🔎
          </button>
          <button
            type="button"
            onClick={onUndoTurn}
            disabled={!canUndo || isNarrating}
            title="Desfazer último turno (até 5 turnos)"
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:border-[var(--border-brass-bright)] disabled:opacity-40"
          >
            ↶ Desfazer
          </button>
          <button
            type="button"
            onClick={onExportMarkdown}
            title="Exportar crônica como conto em Markdown (.md)"
            className="font-heading hidden cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] font-bold uppercase text-[var(--border-brass-bright)] sm:inline-block"
          >
            .md
          </button>
        </div>
      </div>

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

      {state.activeEnemy && (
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
        className={`flex flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-4 sm:px-6 ${fontClass}`}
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
                          {speakingMsgId === msg.id ? '⏹ Parar' : '🔊 Ouvir'}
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
              return (
                <div
                  key={msg.id}
                  className="font-heading self-center rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3.5 py-1 text-center text-[11px] text-[var(--text-sub)] animate-fade-slide"
                >
                  {msg.text}
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className="font-heading self-center rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3.5 py-1.5 text-center text-xs font-bold text-[var(--border-brass-bright)] animate-fade-slide"
              >
                {msg.text}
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

      {/* Sugestões do Mestre */}
      {state.suggestions?.length > 0 && (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto px-3.5 pb-1.5">
          {state.suggestions.map((sug, i) => (
            <button
              key={`${sug}-${i}`}
              type="button"
              onClick={() => setActionInput(sug)}
              className="shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll-card)] px-2.5 py-1 text-xs text-[var(--text-sub)] transition hover:border-[var(--border-brass-bright)] hover:text-[var(--text-ink)]"
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      {/* Atalhos Rápidos */}
      <div className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-[var(--border-faint)] bg-[var(--bg-inset)]/70 px-3.5 py-1.5">
        {quickActions.map((qa) => (
          <button
            key={qa.label}
            type="button"
            disabled={qa.disabled}
            onClick={qa.onClick}
            className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-sub)] hover:border-[var(--border-brass-bright)] hover:text-[var(--border-brass-bright)] disabled:opacity-40"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* Formulário de Ação */}
      <form
        onSubmit={handleFormSubmit}
        className="flex shrink-0 gap-2 border-t border-[var(--border-brass)] bg-[var(--bg-leather)] px-3.5 py-2.5"
      >
        <input
          id="action-input"
          type="text"
          value={actionInput}
          onChange={(e) => setActionInput(e.target.value)}
          placeholder="Inscreva sua ação... (Ctrl+Enter para enviar)"
          autoComplete="off"
          required
          disabled={state.hero.hp <= 0}
          className="min-w-0 flex-1 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)] outline-none focus:border-[var(--border-brass-bright)] disabled:opacity-50"
        />
        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoiceDictation}
            title="Ditar ação por voz (pt-BR)"
            aria-label="Ditar ação por voz"
            className={`shrink-0 cursor-pointer rounded border px-2.5 py-2 text-sm ${
              isListening
                ? 'border-rose-400 bg-rose-900/70 text-rose-100 animate-pulse'
                : 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-sub)] hover:border-[var(--border-brass-bright)]'
            }`}
          >
            🎤
          </button>
        )}
        <button
          type="submit"
          disabled={isNarrating || state.hero.hp <= 0}
          className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)] disabled:opacity-50"
        >
          {isNarrating ? 'Narrando...' : 'Agir'}
        </button>
      </form>
    </section>
  );
}
