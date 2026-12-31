import { useState } from 'react';
import { DICE_SKINS } from '../../data/presets';
import { DICE_SKIN_UNLOCKS } from '../../data/scenariosMeta';
import { isSkinUnlocked } from '../../engine/metaProgression';
import type { MetaProfile } from '../../types/expansion';
import type { DiceSkinKey } from '../../types/rpg';
import { D20Canvas } from '../D20Canvas';
import { Modal } from '../ui/Modal';

interface DiceVaultModalProps {
  open: boolean;
  meta: MetaProfile;
  selectedSkin: DiceSkinKey;
  onSelectSkin: (skin: DiceSkinKey) => void;
  onClose: () => void;
}

export function DiceVaultModal({
  open,
  meta,
  selectedSkin,
  onSelectSkin,
  onClose,
}: DiceVaultModalProps) {
  const skinKeys = Object.keys(DICE_SKIN_UNLOCKS) as DiceSkinKey[];
  const [previewKey, setPreviewKey] = useState<DiceSkinKey>(selectedSkin || 'obsidian');
  const unlocked = isSkinUnlocked(meta, previewKey);
  const info = DICE_SKIN_UNLOCKS[previewKey];

  return (
    <Modal open={open} onClose={onClose} title="💎 Cofre de Relíquias — Skins de Dado D20" maxWidthClass="max-w-2xl">
      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-[240px_1fr]">
        <div className="flex flex-col items-center gap-2 rounded-lg border border-[var(--border-brass)] bg-[var(--bg-inset)] p-4 text-center">
          <D20Canvas
            size={170}
            skin={DICE_SKINS[previewKey] ? previewKey : 'obsidian'}
            value={20}
            ariaLabel={`Prévia da skin ${info?.label || previewKey}`}
          />
          <strong className="font-heading text-sm text-[var(--border-brass-bright)]">
            {unlocked ? info?.label : `🔒 ${info?.label}`}
          </strong>
          <p className="text-[11px] italic text-[var(--text-sub)]">{info?.unlockHint}</p>
          <span className="rounded bg-[var(--bg-scroll)] px-2 py-0.5 text-[10px] text-[var(--text-faint)]">
            Partículas: {info?.particleStyle}
          </span>
          <button
            type="button"
            disabled={!unlocked}
            onClick={() => {
              onSelectSkin(previewKey);
              onClose();
            }}
            className="font-heading mt-1 w-full cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-2 text-xs font-bold uppercase text-[var(--gold-ink)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {selectedSkin === previewKey
              ? '✓ Equipada'
              : unlocked
                ? 'Equipar Esta Skin'
                : 'Bloqueada'}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-heading text-xs text-[var(--text-sub)]">
            Desbloqueadas: <strong>{meta.unlockedSkins.length}</strong> / {skinKeys.length}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {skinKeys.map((key) => {
              const sk = DICE_SKIN_UNLOCKS[key];
              const isOpen = isSkinUnlocked(meta, key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreviewKey(key)}
                  className={`flex cursor-pointer flex-col gap-0.5 rounded-md border p-2.5 text-left transition ${
                    previewKey === key
                      ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)]'
                      : 'border-[var(--border-faint)] bg-[var(--bg-inset)] hover:border-[var(--border-brass)]'
                  } ${isOpen ? '' : 'opacity-65'}`}
                >
                  <strong className="font-heading text-[11px] text-[var(--text-ink)]">
                    {isOpen ? '✦ ' : '🔒 '}
                    {sk.label}
                  </strong>
                  <span className="line-clamp-2 text-[10px] text-[var(--text-faint)]">
                    {selectedSkin === key ? 'Em uso agora' : sk.unlockHint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
