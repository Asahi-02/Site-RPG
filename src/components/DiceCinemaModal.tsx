import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { fmtMod } from '../data/items';
import { rollDie } from '../data/rules';
import { playSoundCue, playTumbleClick } from '../engine/audio';
import type { DiceRollConfig, DiceRollResult, DiceSkinKey } from '../types/rpg';
import { DICE_ART } from '../utils/assets';
import { D20Canvas, type DiceCanvasHandle } from './D20Canvas';

interface DiceCinemaModalProps {
  rollConfig: DiceRollConfig | null;
  skin: DiceSkinKey;
  fastRoll: boolean;
  onToggleFastRoll: () => void;
  onFinish: (result: DiceRollResult) => void;
  onReroll: () => void;
  onCloseFree: () => void;
}

function StepCard({
  label,
  value,
  sub,
  revealed,
  highlight = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  revealed: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className={`min-w-[96px] rounded-md border px-3 py-2 transition-all duration-300 ${
        revealed
          ? highlight
            ? 'scale-100 border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] opacity-100 shadow-[0_0_16px_rgba(207,162,70,0.25)]'
            : 'scale-100 border-[var(--border-brass-bright)] bg-[var(--bg-inset)] opacity-100'
          : 'translate-y-1 scale-95 border-[var(--border-brass)] bg-[var(--bg-inset)] opacity-35'
      }`}
    >
      <span className="font-heading block text-[10px] tracking-wider uppercase text-[var(--text-sub)]">
        {label}
      </span>
      <strong className="font-heading block text-xl font-bold text-[var(--border-brass-bright)]">
        {value}
      </strong>
      {sub && <span className="block text-[10px] text-[var(--text-faint)]">{sub}</span>}
    </div>
  );
}

export function DiceCinemaModal({
  rollConfig,
  skin,
  fastRoll,
  onToggleFastRoll,
  onFinish,
  onReroll,
  onCloseFree,
}: DiceCinemaModalProps) {
  const diceRef = useRef<DiceCanvasHandle | null>(null);
  const timersRef = useRef<number[]>([]);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<DiceRollResult | null>(null);
  const [flickHint, setFlickHint] = useState(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const triggerRollAnimation = useCallback(
    (res: DiceRollResult, durationMs: number, flickX = 0, flickY = 0) => {
      clearTimers();
      setStage(0);
      const speedFactor = fastRoll ? 0.5 : 1;
      const stepDelay = Math.round(620 * speedFactor);
      const cue = res.isCrit ? 'crit' : res.isFumble ? 'fail' : res.isGood ? 'success' : 'fail';

      diceRef.current?.rollTo(
        res.raw,
        Math.round(durationMs * speedFactor),
        () => {
          setStage(1);
          playSoundCue('step');
          const t2 = window.setTimeout(() => {
            setStage(2);
            playSoundCue('step');
          }, stepDelay);
          const t3 = window.setTimeout(() => {
            setStage(3);
            playSoundCue(cue);
          }, stepDelay * 2);
          timersRef.current.push(t2, t3);
        },
        {
          flickX,
          flickY,
          onBounce: (intensity) => playTumbleClick(intensity),
        },
      );
    },
    [clearTimers, fastRoll],
  );

  useEffect(() => {
    if (!rollConfig) return;
    let cancelled = false;
    const die = rollConfig.dieType || 'd20';
    const roll1 = rollDie(die);
    let roll2: number | undefined;
    let chosen = roll1;

    if (die === 'd20' && rollConfig.rollMode !== 'normal') {
      roll2 = rollDie('d20');
      chosen = rollConfig.rollMode === 'advantage' ? Math.max(roll1, roll2) : Math.min(roll1, roll2);
    }

    const total =
      rollConfig.mode === 'damage' && rollConfig.isCritDamage
        ? chosen * 2 + rollConfig.mod
        : chosen + rollConfig.mod;
    const targetDc = rollConfig.targetDc;

    let verdictLabel =
      rollConfig.mode === 'damage'
        ? `⚔ Dano Causado: ${Math.max(1, total)}${rollConfig.isCritDamage ? ' (CRÍTICO x2!)' : ''}`
        : `Total Final: ${total}`;
    let isGood = true;
    const isCrit = die === 'd20' && chosen === 20;
    const isFumble = die === 'd20' && chosen === 1;

    if (rollConfig.mode === 'death') {
      if (isCrit) {
        verdictLabel = '✦ 20 NATURAL • RENASCIDO COM 1 PV! ✦';
      } else if (isFumble) {
        verdictLabel = '☠ 1 NATURAL • DUAS FALHAS CONTRA A MORTE! ☠';
        isGood = false;
      } else if (chosen >= 10) {
        verdictLabel = `✦ SUCESSO CONTRA A MORTE (${chosen} vs CD 10) ✦`;
      } else {
        verdictLabel = `✖ FALHA CONTRA A MORTE (${chosen} vs CD 10) ✖`;
        isGood = false;
      }
    } else if (die === 'd20') {
      if (isCrit) {
        verdictLabel = '✦ 20 NATURAL • TRIUNFO LENDÁRIO! ✦';
      } else if (isFumble) {
        verdictLabel = '☠ 1 NATURAL • FALHA CRÍTICA! ☠';
        isGood = false;
      } else if (targetDc !== null) {
        if (total >= targetDc) {
          verdictLabel = `✦ SUCESSO! (${total} atingiu CD ${targetDc}) ✦`;
        } else {
          verdictLabel = `✖ FALHA (${total} contra CD ${targetDc}) ✖`;
          isGood = false;
        }
      }
    }

    const res: DiceRollResult = {
      dieType: die,
      raw: chosen,
      rawSecondary: roll2 !== undefined ? (chosen === roll1 ? roll2 : roll1) : undefined,
      rollMode: rollConfig.rollMode,
      mod: rollConfig.mod,
      total,
      targetDc,
      verdictLabel,
      isGood,
      isCrit,
      isFumble,
    };

    setResult(res);
    setStage(0);
    setFlickHint(true);

    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      triggerRollAnimation(res, 1650);
    }, 180);
    timersRef.current.push(startTimer);

    const diceInstance = diceRef.current;
    return () => {
      cancelled = true;
      clearTimers();
      diceInstance?.cancelRoll();
    };
  }, [rollConfig, clearTimers, triggerRollAnimation]);

  const handleSkipAnimation = useCallback(() => {
    if (!result) return;
    clearTimers();
    diceRef.current?.finishImmediate(result.raw);
    setStage(3);
    playSoundCue(result.isCrit ? 'crit' : result.isFumble ? 'fail' : result.isGood ? 'success' : 'fail');
  }, [result, clearTimers]);

  useEffect(() => {
    if (!rollConfig) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (stage < 3) {
          handleSkipAnimation();
        } else if (result) {
          onFinish(result);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!rollConfig.pending && rollConfig.mode !== 'death' && rollConfig.mode !== 'damage') {
          clearTimers();
          diceRef.current?.cancelRoll();
          onCloseFree();
        } else if (stage < 3) {
          handleSkipAnimation();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [rollConfig, stage, result, handleSkipAnimation, onFinish, onCloseFree, clearTimers]);

  if (!rollConfig) return null;

  const isCritRevealed = stage >= 3 && result?.isCrit;
  const isFumbleRevealed = stage >= 3 && result?.isFumble;
  const canCloseFree = !rollConfig.pending && rollConfig.mode !== 'death' && rollConfig.mode !== 'damage';

  const kicker = rollConfig.pending
    ? '❖ Decreto do Mestre • Teste Obrigatório ❖'
    : rollConfig.mode === 'damage'
      ? `❖ Rolagem de Dano (${rollConfig.dieType.toUpperCase()}) ❖`
      : rollConfig.mode === 'death'
        ? '❖ Limiar da Morte • CD 10 ❖'
        : rollConfig.mode === 'home'
          ? '❖ Demonstração do Dado 3D ❖'
          : `❖ Lance Livre de Atributo (${rollConfig.dieType.toUpperCase()}) ❖`;

  const dcLabel =
    rollConfig.mode === 'damage'
      ? rollConfig.enemyName
        ? `Alvo: ${rollConfig.enemyName}`
        : 'Dano de Arma'
      : rollConfig.targetDc !== null
        ? `Meta para Vencer: CD ${rollConfig.targetDc}`
        : 'Rolagem Livre';

  const statusText =
    stage === 0
      ? 'O dado gira pelo salão... (clique para pular ou arraste para arremessar)'
      : stage === 1
        ? `O dado repousa no número ${result?.raw}...`
        : stage === 2
          ? `Somando modificadores (${fmtMod(result?.mod || 0)})...`
          : result?.verdictLabel;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !result) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = null;
    if (Math.hypot(dx, dy) > 28) {
      setFlickHint(false);
      triggerRollAnimation(result, 1500, dx / 40, dy / 40);
    }
  };

  const progressPct =
    result && result.targetDc
      ? Math.max(4, Math.min(100, Math.round((result.total / (result.targetDc + 8)) * 100)))
      : 0;
  const dcMarkerPct =
    result && result.targetDc
      ? Math.max(8, Math.min(92, Math.round((result.targetDc / (result.targetDc + 8)) * 100)))
      : 0;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 backdrop-blur-sm transition-colors animate-fade-slide ${
        isFumbleRevealed
          ? 'bg-[radial-gradient(circle,rgba(140,18,18,0.6),rgba(0,0,0,0.95))]'
          : 'bg-black/92'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={rollConfig.title}
    >
      <div
        className={`ornate-frame flex max-h-[95dvh] w-full max-w-xl flex-col items-center justify-center gap-3 overflow-y-auto rounded-xl px-5 py-5 text-center ${
          isFumbleRevealed ? 'animate-crit-shake border-rose-500' : ''
        } ${isCritRevealed ? 'animate-crit-pulse border-amber-300' : ''}`}
        style={{
          background: isFumbleRevealed
            ? 'radial-gradient(circle at 50% 38%, rgba(200,45,45,0.22), var(--bg-scroll) 72%)'
            : 'radial-gradient(circle at 50% 38%, rgba(207,162,70,0.16), var(--bg-scroll) 70%)',
        }}
      >
        <div className="flex w-full items-center justify-between gap-2 text-[10px]">
          <button
            type="button"
            onClick={onToggleFastRoll}
            className={`font-heading cursor-pointer rounded border px-2 py-0.5 uppercase ${
              fastRoll
                ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
            }`}
          >
            {fastRoll ? 'Modo Rápido (2x) ✓' : 'Modo Rápido (2x)'}
          </button>
          {stage < 3 && (
            <button
              type="button"
              onClick={handleSkipAnimation}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2.5 py-0.5 uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
            >
              Pular Animação ⏭
            </button>
          )}
          {canCloseFree && (
            <button
              type="button"
              onClick={onCloseFree}
              aria-label="Fechar câmara"
              className="cursor-pointer text-lg leading-none text-[var(--text-sub)] hover:text-[var(--text-ink)]"
            >
              ×
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2">
            {DICE_ART[skin] && (
              <img
                src={DICE_ART[skin]}
                alt=""
                aria-hidden="true"
                className="h-7 w-7 rounded object-contain drop-shadow-[0_0_8px_rgba(242,201,107,0.5)]"
              />
            )}
            <span className="font-heading text-[11px] font-bold tracking-[0.15em] uppercase text-[var(--border-brass-bright)]">
              {kicker}
            </span>
          </div>
          <h2 className="font-display text-xl text-[var(--text-ink)] sm:text-2xl">
            {rollConfig.title}
          </h2>
          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="font-heading rounded-full border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3.5 py-0.5 text-xs font-bold tracking-wider uppercase text-[var(--border-brass-bright)]">
              {dcLabel}
            </span>
            {rollConfig.rollMode !== 'normal' && (
              <span
                className={`font-heading rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  rollConfig.rollMode === 'advantage'
                    ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                    : 'border-rose-400 bg-rose-950/70 text-rose-200'
                }`}
              >
                {rollConfig.rollMode === 'advantage' ? 'Vantagem (2d20↑)' : 'Desvantagem (2d20↓)'}
              </span>
            )}
          </div>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onClick={() => {
            if (stage < 3) handleSkipAnimation();
          }}
          className="relative flex touch-none items-center justify-center py-1 select-none"
          title="Arraste para arremessar o dado manualmente"
        >
          <D20Canvas
            ref={diceRef}
            size={216}
            skin={skin}
            dieType={rollConfig.dieType || 'd20'}
            value={result?.raw || (rollConfig.dieType === 'd20' ? 20 : 6)}
            ariaLabel={`Dado ${rollConfig.dieType} 3D em tela cheia`}
          />
          {flickHint && stage === 0 && (
            <span className="pointer-events-none font-heading absolute -bottom-1 rounded bg-black/60 px-2 py-0.5 text-[9px] text-[var(--text-sub)]">
              Arraste p/ arremessar
            </span>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center justify-center gap-2 sm:gap-3">
          <StepCard
            label={`I. ${rollConfig.dieType.toUpperCase()} Puro`}
            value={stage >= 1 ? (result?.raw ?? '—') : '—'}
            sub={
              stage >= 1 && result?.rawSecondary !== undefined
                ? `Descartado: ${result.rawSecondary}`
                : rollConfig.isCritDamage
                  ? 'Dobra p/ Crítico!'
                  : undefined
            }
            revealed={stage >= 1}
          />
          <span
            className={`font-heading text-lg font-bold transition-opacity ${
              stage >= 2 ? 'text-[var(--border-brass-bright)] opacity-100' : 'opacity-30'
            }`}
          >
            +
          </span>
          <StepCard
            label="II. Modificadores"
            value={stage >= 2 ? fmtMod(result?.mod || 0) : '—'}
            revealed={stage >= 2}
          />
          <span
            className={`font-heading text-lg font-bold transition-opacity ${
              stage >= 3 ? 'text-[var(--border-brass-bright)] opacity-100' : 'opacity-30'
            }`}
          >
            =
          </span>
          <StepCard
            label="III. Total Final"
            value={stage >= 3 ? (result?.total ?? '—') : '—'}
            revealed={stage >= 3}
            highlight
          />
        </div>

        {stage >= 2 && rollConfig.modBreakdown.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 animate-fade-slide">
            {rollConfig.modBreakdown.map((b, i) => (
              <span
                key={`${b.label}-${i}`}
                className="font-heading rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] text-[var(--text-sub)]"
              >
                {b.label} <strong className="text-[var(--border-brass-bright)]">{fmtMod(b.value)}</strong>
              </span>
            ))}
          </div>
        )}

        {stage >= 3 && result?.targetDc !== null && result && (
          <div className="flex w-full max-w-md flex-col gap-1 animate-fade-slide">
            <div className="relative h-3 overflow-hidden rounded-full border border-[var(--border-brass)] bg-[var(--bg-inset)]">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${progressPct}%`,
                  background: result.isGood
                    ? 'linear-gradient(90deg, #3c8d53, #d8be73)'
                    : 'linear-gradient(90deg, #8e241d, #d44d42)',
                }}
              />
              <div
                className="absolute top-0 h-full w-0.5 bg-white shadow-[0_0_6px_#fff]"
                style={{ left: `${dcMarkerPct}%` }}
                title={`CD ${result.targetDc}`}
              />
            </div>
            <div className="flex justify-between text-[10px] text-[var(--text-faint)]">
              <span>Total: {result.total}</span>
              <span>Meta: CD {result.targetDc}</span>
            </div>
          </div>
        )}

        <div
          className={`font-heading w-full max-w-md rounded-md border px-4 py-2.5 text-sm font-bold tracking-wider uppercase transition-all ${
            stage < 3
              ? 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
              : result?.isGood
                ? 'border-[var(--border-brass-bright)] bg-[var(--bg-inset)] text-[var(--border-brass-bright)] shadow-[0_0_18px_rgba(207,162,70,0.25)]'
                : 'border-[var(--wax-red-bright)] bg-[var(--bg-inset)] text-[#f0a19a]'
          }`}
        >
          {statusText}
        </div>

        <div className="flex min-h-10 flex-wrap items-center justify-center gap-2.5 pt-1">
          {stage >= 3 && canCloseFree && (
            <button
              type="button"
              onClick={onReroll}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
            >
              Lançar Novamente
            </button>
          )}
          {stage >= 3 && result && (
            <button
              type="button"
              onClick={() => onFinish(result)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-5 py-2.5 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
            >
              {rollConfig.mode === 'home'
                ? 'Voltar ao Salão Inicial'
                : rollConfig.mode === 'damage'
                  ? 'Aplicar Dano →'
                  : rollConfig.mode === 'death'
                    ? 'Registrar Destino →'
                    : rollConfig.pending
                      ? 'Prosseguir para o Desfecho →'
                      : 'Retornar ao Pergaminho'}
            </button>
          )}
        </div>
        {stage >= 3 && !canCloseFree && (
          <span className="text-[10px] italic text-[var(--text-faint)]">
            Pressione Enter ou clique no botão acima para concluir este teste.
          </span>
        )}
      </div>
    </div>
  );
}
