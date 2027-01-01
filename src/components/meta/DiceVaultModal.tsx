import { useState } from 'react';
import { DICE_SKINS } from '../../data/presets';
import { DICE_SKIN_UNLOCKS, SCENARIO_PROGRESSION, renderStars } from '../../data/scenariosMeta';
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

const VAULT_ORDER: DiceSkinKey[] = [
  'obsidian',
  'steel',
  'ivory',
  'arcane',
  'bone',
  'ruby',
  'emerald',
  'celestial',
  'shattered',
  'luckyGold',
];

function starsForSkin(key: string): number {
  const matched = Object.values(SCENARIO_PROGRESSION).find((s) => s.unlockSkin === key);
  return matched ? matched.stars : key === 'obsidian' ? 1 : 5;
}

export function DiceVaultModal({
  open,
  meta,
  selectedSkin,
  onSelectSkin,
  onClose,
}: DiceVaultModalProps) {
  const skinKeys = VAULT_ORDER.filter((k) => Boolean(DICE_SKIN_UNLOCKS[k]));
  const [previewKey, setPreviewKey] = useState<DiceSkinKey>(selectedSkin || 'obsidian');
  const unlocked = isSkinUnlocked(meta, previewKey);
  const info = DICE_SKIN_UNLOCKS[previewKey];
  const curIdx = Math.max(0, skinKeys.indexOf(previewKey));

  const stepPreview = (delta: number) => {
    const nextIdx = (curIdx + delta + skinKeys.length) % skinKeys.length;
    setPreviewKey(skinKeys[nextIdx]);
  };

  return (
    <Modal open={open} onClose={onClose} title="💎 COFRE DE DADOS" maxWidthClass="max-w-4xl">
      <div className="flex flex-col overflow-hidden bg-[#17100b] text-[#f3e6ca]">
        {/* Pedestal em Arco com D20 3D em Destaque (Ref: Imagem 1) */}
        <div
          className="relative flex flex-col items-center justify-center border-b border-[#cfa246]/60 px-6 pt-5 pb-6"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(207,162,70,0.28) 0%, #2a1c12 48%, #140d08 82%)',
          }}
        >
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-label="Skin anterior"
              onClick={() => stepPreview(-1)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#cfa246]/70 bg-[#23170e] text-lg text-[#f2c96b] hover:bg-[#3a2717]"
            >
              ‹
            </button>
            <div className="relative flex flex-col items-center">
              <div className="rounded-t-full border border-[#cfa246]/45 bg-black/30 px-8 pt-4 pb-2 shadow-[0_0_32px_rgba(207,162,70,0.22)]">
                <D20Canvas
                  size={180}
                  skin={DICE_SKINS[previewKey] ? previewKey : 'obsidian'}
                  value={20}
                  ariaLabel={`Prévia da skin ${info?.label || previewKey}`}
                />
              </div>
              {/* Almofada carmesim */}
              <div className="-mt-2 h-5 w-40 rounded-full border border-[#cfa246]/50 bg-gradient-to-b from-[#6e1c1c] to-[#360b0b] shadow-xl" />
            </div>
            <button
              type="button"
              aria-label="Próxima skin"
              onClick={() => stepPreview(1)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#cfa246]/70 bg-[#23170e] text-lg text-[#f2c96b] hover:bg-[#3a2717]"
            >
              ›
            </button>
          </div>

          {/* Placa de Pergaminho */}
          <div className="mt-3 flex flex-col items-center gap-1 rounded border-2 border-[#cfa246] bg-[#f4e8cc] px-7 py-2 text-center text-[#1f150c] shadow-xl">
            <strong className="font-display text-lg tracking-wide uppercase">
              {unlocked ? info?.label : `🔒 ${info?.label}`}
            </strong>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                selectedSkin === previewKey
                  ? 'bg-emerald-700 text-emerald-100'
                  : unlocked
                    ? 'bg-amber-800 text-amber-100'
                    : 'bg-stone-700 text-stone-200'
              }`}
            >
              {selectedSkin === previewKey ? 'EQUIPADO' : unlocked ? 'DESBLOQUEADO' : 'BLOQUEADO'}
            </span>
            <span className="text-[11px] italic text-[#4d3720]">{info?.unlockHint}</span>
          </div>
        </div>

        {/* Grade Inferior de Skins com Correntes & Cadeado Dourado */}
        <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3 md:grid-cols-5">
          {skinKeys.map((key) => {
            const sk = DICE_SKIN_UNLOCKS[key];
            const isOpen = isSkinUnlocked(meta, key);
            const isSel = previewKey === key;
            const stars = starsForSkin(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPreviewKey(key)}
                className={`relative flex cursor-pointer flex-col items-center gap-1 overflow-hidden rounded-md border-2 p-2.5 text-center transition ${
                  isSel
                    ? 'border-[#f4cb6b] bg-[#2d1f13] ring-2 ring-[#f4cb6b]/55 shadow-[0_0_16px_rgba(244,203,107,0.3)]'
                    : isOpen
                      ? 'border-[#8f6c28] bg-[#20160f] hover:border-[#cfa246]'
                      : 'border-[#4a3e31] bg-[#14110f] opacity-85'
                }`}
              >
                <span className="font-heading line-clamp-1 text-[10px] font-bold uppercase text-[#f2c96b]">
                  {sk.label}
                </span>

                <div className="relative flex h-16 w-16 items-center justify-center rounded-md bg-black/40">
                  <span
                    className={`font-display flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold ${isOpen ? 'border-[#f2c96b] bg-[#2a1d11] text-[#f2c96b]' : 'border-stone-500 bg-stone-900 text-stone-400 grayscale'}`}
                  >
                    20
                  </span>

                  {!isOpen && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 64 64"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <line x1="2" y1="8" x2="62" y2="56" stroke="#858e99" strokeWidth="4.5" strokeDasharray="6 3" />
                      <line x1="62" y1="8" x2="2" y2="56" stroke="#858e99" strokeWidth="4.5" strokeDasharray="6 3" />
                      <rect x="21" y="28" width="22" height="18" rx="3" fill="#cfa246" stroke="#3b260c" strokeWidth="2" />
                      <path d="M25 28v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#aeb6bf" strokeWidth="3" />
                      <circle cx="32" cy="36" r="2.2" fill="#2b1b0a" />
                    </svg>
                  )}
                </div>

                {selectedSkin === key ? (
                  <span className="rounded bg-emerald-800 px-1.5 py-px text-[8px] font-bold uppercase text-emerald-100">
                    Desbloqueado • Equipado
                  </span>
                ) : (
                  <span className="text-[9.5px] text-amber-300">{renderStars(stars)}</span>
                )}
                <span className="line-clamp-1 text-[8.5px] text-[#ccb793]">
                  {isOpen ? 'Pronto para uso' : 'Bloqueado'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Barra Inferior */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#cfa246]/55 bg-[#22160d] px-4 py-2.5 text-xs">
          <span className="font-heading uppercase text-[#ccb793]">
            Coleção: <strong className="text-[#f2c96b]">{meta.unlockedSkins.length} / {skinKeys.length}</strong> dados desbloqueados
          </span>
          <button
            type="button"
            disabled={!unlocked}
            onClick={() => {
              onSelectSkin(previewKey);
              onClose();
            }}
            className="font-heading cursor-pointer rounded border border-[#f8df95] bg-gradient-to-b from-[#e4be63] to-[#b4862d] px-5 py-1.5 text-xs font-bold uppercase text-[#190f05] shadow-lg disabled:opacity-40"
          >
            {selectedSkin === previewKey ? '✓ Dado Equipado' : 'Equipar Dado'}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
