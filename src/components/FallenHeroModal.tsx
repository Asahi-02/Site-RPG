import { Modal } from './ui/Modal';

interface FallenHeroModalProps {
  open: boolean;
  heroName: string;
  gold: number;
  onWakeAtCamp: () => void;
  onRestartJourney: () => void;
}

export function FallenHeroModal({
  open,
  heroName,
  gold,
  onWakeAtCamp,
  onRestartJourney,
}: FallenHeroModalProps) {
  const penalty = Math.floor(gold * 0.25);

  return (
    <Modal
      open={open}
      title="☠ Herói Caído em Batalha"
      maxWidthClass="max-w-md"
      closeOnBackdrop={false}
      closeOnEsc={false}
    >
      <div className="flex flex-col gap-4 p-5 text-center">
        <p className="font-display text-2xl text-rose-400">{heroName} Tombou</p>
        <p className="text-sm leading-relaxed text-[var(--text-sub)]">
          As sombras envolveram sua visão após três falhas nos testes contra a morte. Ainda assim,
          o destino permite escolher como esta lenda continua:
        </p>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onWakeAtCamp}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2.5 text-xs font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
          >
            Despertar no Acampamento (50% PV • -{penalty} PO)
          </button>
          <button
            type="button"
            onClick={onRestartJourney}
            className="font-heading cursor-pointer rounded border border-rose-500/70 bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-bold uppercase text-rose-200 hover:border-rose-400"
          >
            Iniciar Nova Jornada
          </button>
        </div>
      </div>
    </Modal>
  );
}
