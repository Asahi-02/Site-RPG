import { DICE_SKIN_UNLOCKS } from '../../data/scenariosMeta';
import type { DiceSkinKey } from '../../types/rpg';
import { D20Canvas } from '../D20Canvas';
import { Modal } from '../ui/Modal';

interface SkinUnlockModalProps {
  skinKey: DiceSkinKey | null;
  onEquipNow: (skin: DiceSkinKey) => void;
  onClose: () => void;
}

export function SkinUnlockModal({ skinKey, onEquipNow, onClose }: SkinUnlockModalProps) {
  const info = skinKey ? DICE_SKIN_UNLOCKS[skinKey] : null;
  return (
    <Modal open={Boolean(skinKey)} onClose={onClose} title="✦ Nova Skin de Dado Desbloqueada!" maxWidthClass="max-w-md">
      {skinKey && info && (
        <div className="flex flex-col items-center gap-3 p-6 text-center animate-crit-pulse">
          <D20Canvas size={180} skin={skinKey} value={20} ariaLabel={`Skin ${info.label}`} />
          <h3 className="font-display text-2xl text-[var(--border-brass-bright)]">{info.label}</h3>
          <p className="text-xs italic text-[var(--text-sub)]">{info.unlockHint}</p>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs uppercase text-[var(--text-sub)]"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={() => {
                onEquipNow(skinKey);
                onClose();
              }}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              Equipar Novo Dado Agora!
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
