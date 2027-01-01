import { SRD_52_LICENSE_ATTRIBUTION } from '../../data/srd52/types';
import { Modal } from '../ui/Modal';

interface PauseGrimoireModalProps {
  open: boolean;
  onClose: () => void;
  onSaveJson: () => void;
  onExportMd: () => void;
  onUndoTurn: () => void;
  onOpenManual: () => void;
  onOpenAchievements: () => void;
  onOpenDiceVault: () => void;
  onOpenSettings: () => void;
  onBackHome: () => void;
  onOpenSrdCompendium?: () => void;
}

export function PauseGrimoireModal({
  open,
  onClose,
  onSaveJson,
  onExportMd,
  onUndoTurn,
  onOpenManual,
  onOpenAchievements,
  onOpenDiceVault,
  onOpenSettings,
  onBackHome,
  onOpenSrdCompendium,
}: PauseGrimoireModalProps) {
  const actions = [
    ...(onOpenSrdCompendium
      ? [{ label: 'Compêndio Oficial D&D 5.5 (SRD 5.2)', onClick: onOpenSrdCompendium }]
      : []),
    { label: 'Exportar Tomo (.json)', onClick: onSaveJson },
    { label: 'Exportar Conto (.md)', onClick: onExportMd },
    { label: 'Desfazer Último Turno', onClick: onUndoTurn },
    { label: 'Manual do Aventureiro', onClick: onOpenManual },
    { label: 'Conquistas & Hall da Fama', onClick: onOpenAchievements },
    { label: 'Cofre de Dados 3D', onClick: onOpenDiceVault },
    { label: 'Áudio, Acessibilidade & IA', onClick: onOpenSettings },
    { label: 'Voltar ao Salão Inicial', onClick: onBackHome },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Grimório Central — Pausa (ESC)" maxWidthClass="max-w-md">
      <div className="grid grid-cols-1 gap-2 p-5">
        {actions.map((act) => (
          <button
            key={act.label}
            type="button"
            onClick={() => {
              onClose();
              act.onClick();
            }}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2.5 text-left text-xs font-bold uppercase text-[var(--text-ink)] hover:border-[var(--border-brass-bright)] hover:bg-[var(--bg-scroll-card)]"
          >
            {act.label}
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          className="font-heading mt-2 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
        >
          Continuar Crônica
        </button>
        <p className="mt-2 border-t border-[var(--border-faint)] pt-2 text-[9px] leading-relaxed text-[var(--text-faint)]">
          {SRD_52_LICENSE_ATTRIBUTION}
        </p>
      </div>
    </Modal>
  );
}
