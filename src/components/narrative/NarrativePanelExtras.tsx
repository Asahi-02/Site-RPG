import { useState } from 'react';
import { READABLE_BOOKS, SAMPLE_PUZZLE, TAVERN_RUMORS } from '../../data/worldContent';
import type { EmotionalTone, ReputationValues } from '../../types/expansion';
import { Modal } from '../ui/Modal';

interface NarrativePanelExtrasProps {
  reputation: ReputationValues;
  selectedTone: EmotionalTone;
  onSelectTone: (tone: EmotionalTone) => void;
  onSendToneAction?: (text: string) => void;
  onRumorUnlocked?: (rumor: string) => void;
  onPuzzleSolved?: () => void;
}

const TONE_BUTTONS: Array<{ key: EmotionalTone; label: string }> = [
  { key: 'diplomatico', label: 'Diplomático' },
  { key: 'ameacador', label: 'Ameaçador' },
  { key: 'sarcastico', label: 'Sarcástico' },
  { key: 'cauteloso', label: 'Cauteloso' },
];

export function NarrativePanelExtras({
  reputation,
  selectedTone,
  onSelectTone,
  onRumorUnlocked,
  onPuzzleSolved,
}: NarrativePanelExtrasProps) {
  const [bookOpen, setBookOpen] = useState(false);
  const [puzzleOpen, setPuzzleOpen] = useState(false);
  const [puzzleInput, setPuzzleInput] = useState<number[]>([]);
  const [puzzleStatus, setPuzzleStatus] = useState<string>('');
  const [rumorText, setRumorText] = useState<string | null>(null);

  const puzzle = SAMPLE_PUZZLE;

  const handleRuneClick = (idx: number) => {
    const next = [...puzzleInput, idx];
    setPuzzleInput(next);
    if (next.length === puzzle.solution.length) {
      const ok = puzzle.solution.every((v, i) => v === next[i]);
      if (ok) {
        setPuzzleStatus('✓ Runas alinhadas! A passagem secreta se abriu (+50 XP)!');
        onPuzzleSolved?.();
      } else {
        setPuzzleStatus('✕ Sequência incorreta. As runas se apagam — tente novamente.');
        setPuzzleInput([]);
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[10.5px]">
      {/* Tons emocionais (seleciona a postura da próxima ação sem gastar o turno) */}
      <div className="flex flex-wrap items-center gap-1">
        <span className="font-heading mr-0.5 text-[9px] uppercase text-[var(--text-faint)]">
          Tom:
        </span>
        {TONE_BUTTONS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={selectedTone === t.key}
            title={`Definir tom ${t.label} para sua próxima ação`}
            onClick={() => onSelectTone(t.key)}
            className={`font-heading min-h-[32px] cursor-pointer rounded border px-2 py-0.5 text-[9.5px] uppercase transition md:min-h-0 ${
              selectedTone === t.key
                ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] font-bold text-[var(--border-brass-bright)]'
                : 'border-[var(--border-faint)] bg-[var(--bg-scroll)] text-[var(--text-sub)] hover:border-[var(--border-brass)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Reputação compacta + Extras interativos */}
      <div className="flex flex-wrap items-center gap-2 text-[9.5px]">
        <span className="text-amber-200" title="Honra / Astúcia / Compaixão / Temor">
          <span title="Reputação Moral: Honra, Astúcia, Compaixão e Temor (0–100)">
            Honra {reputation.honra} • Astúcia {reputation.astucia} • Compaixão {reputation.compaixao} • Temor {reputation.temor}
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            const r = TAVERN_RUMORS[Math.floor(Math.random() * TAVERN_RUMORS.length)];
            setRumorText(r);
            onRumorUnlocked?.(r);
          }}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] px-2 py-0.5 text-[var(--border-brass-bright)]"
        >
          Rumor
        </button>
        <button
          type="button"
          onClick={() => setBookOpen(true)}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] px-2 py-0.5 text-[var(--text-ink)]"
        >
          Livros
        </button>
        <button
          type="button"
          onClick={() => setPuzzleOpen(true)}
          className="font-heading cursor-pointer rounded border border-[var(--border-faint)] px-2 py-0.5 text-purple-200"
        >
          ᛟ Enigma
        </button>
      </div>

      {rumorText && (
        <div className="w-full rounded border border-amber-500/40 bg-amber-950/30 px-2.5 py-1 text-[11px] italic text-amber-100">
          “{rumorText}”
        </div>
      )}

      {/* Modal de Livros & Cartas Legíveis */}
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title="Cartas & Tomos Antigos" maxWidthClass="max-w-lg">
        <div className="flex flex-col gap-3 p-5">
          {READABLE_BOOKS.map((b) => (
            <article key={b.id} className="rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] p-3.5">
              <h4 className="font-display text-base text-[var(--border-brass-bright)]">{b.title}</h4>
              <span className="text-[10.5px] italic text-[var(--text-faint)]">Autor: {b.author}</span>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-ink)]">{b.content}</p>
            </article>
          ))}
        </div>
      </Modal>

      {/* Modal de Enigma Visual de Runas */}
      <Modal open={puzzleOpen} onClose={() => setPuzzleOpen(false)} title={`ᛟ ${puzzle.title}`} maxWidthClass="max-w-md">
        <div className="flex flex-col items-center gap-4 p-5 text-center">
          <p className="text-xs italic text-[var(--text-sub)]">Pista: {puzzle.hint}</p>
          <div className="flex gap-2.5">
            {puzzle.symbols.map((sym, idx) => (
              <button
                key={sym}
                type="button"
                onClick={() => handleRuneClick(idx)}
                className="font-display flex h-14 w-14 cursor-pointer items-center justify-center rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] text-2xl text-amber-300 hover:bg-[var(--bg-scroll-card)]"
              >
                {sym}
              </button>
            ))}
          </div>
          <span className="text-xs text-[var(--text-sub)]">
            Sequência: {puzzleInput.map((i) => puzzle.symbols[i]).join(' ') || '—'}
          </span>
          {puzzleStatus && <p className="text-xs font-bold text-emerald-300">{puzzleStatus}</p>}
        </div>
      </Modal>
    </div>
  );
}
