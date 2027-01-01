import { useState } from 'react';
import { DICE_SKINS } from '../../data/presets';
import { DICE_SKIN_UNLOCKS, SCENARIO_PROGRESSION, renderStars } from '../../data/scenariosMeta';
import { isSkinUnlocked } from '../../engine/metaProgression';
import { DICE_ART } from '../../utils/assets';
import type { MetaProfile } from '../../types/expansion';
import type { DiceSkinKey } from '../../types/rpg';
import { D20Canvas } from '../D20Canvas';
import { DiceEmblem, LockEmblem } from '../icons/UiEmblems';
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
  const [spinMode, setSpinMode] = useState(false);
  const unlocked = isSkinUnlocked(meta, previewKey);
  const info = DICE_SKIN_UNLOCKS[previewKey];
  const curIdx = Math.max(0, skinKeys.indexOf(previewKey));

  const stepPreview = (delta: number) => {
    const nextIdx = (curIdx + delta + skinKeys.length) % skinKeys.length;
    setPreviewKey(skinKeys[nextIdx]);
    setSpinMode(false);
  };

  const heroArt = DICE_ART[previewKey];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="COFRE DE DADOS — ESTOJO DO COLECIONADOR"
      maxWidthClass="max-w-4xl"
    >
      <div className="surface-oak flex flex-col overflow-hidden p-3 text-[#f3e6ca] sm:p-4">
        {/* Estojo de Nogueira com Veludo Carmesim (Ref: ref-02-cofre-estojo-madeira) */}
        <div className="overflow-hidden rounded-lg border-[4px] border-[#6b4823] bg-[#2a0c0e] shadow-[inset_0_0_32px_rgba(0,0,0,0.85),0_18px_38px_rgba(0,0,0,0.7)] ring-2 ring-[#cfa246]/65">
          {/* Pedestal Superior Iluminado por Velas */}
          <div
            className="relative flex flex-col items-center justify-center border-b-2 border-[#a98137] px-5 pt-4 pb-3"
            style={{
              background:
                'radial-gradient(ellipse at 50% 42%, rgba(235,176,72,0.28) 0%, #4d1417 44%, #1e0708 88%)',
            }}
          >
            <div className="flex items-center gap-4 sm:gap-7">
              <button
                type="button"
                aria-label="Skin anterior"
                onClick={() => stepPreview(-1)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#cfa246] bg-[#1e1209]/90 text-xl text-[#f2c96b] shadow-lg transition hover:bg-[#3a2514]"
              >
                ‹
              </button>

              <div className="relative flex flex-col items-center">
                <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-lg border-2 border-[#d9ac4e]/75 bg-black/45 shadow-[0_0_32px_rgba(242,201,107,0.28)]">
                  {heroArt && !spinMode ? (
                    <img
                      src={heroArt}
                      alt={`Prévia da skin ${info?.label || previewKey}`}
                      className={`h-full w-full object-cover ${!unlocked ? 'grayscale opacity-75' : ''}`}
                    />
                  ) : (
                    <D20Canvas
                      size={122}
                      skin={DICE_SKINS[previewKey] ? previewKey : 'obsidian'}
                      value={20}
                      ariaLabel={`Prévia da skin ${info?.label || previewKey}`}
                    />
                  )}
                  {!unlocked && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45">
                      <span className="flex items-center gap-1 rounded border border-[#d9ac4e] bg-[#1c1209]/90 px-2 py-0.5 text-[9.5px] font-bold uppercase text-[#f2c96b]">
                        <LockEmblem size={11} /> Bloqueado
                      </span>
                    </div>
                  )}
                </div>

                {/* Base em Latão & Almofada Carmesim */}
                <div className="-mt-1 h-3 w-36 rounded-full border border-[#cfa246]/70 bg-gradient-to-b from-[#6e1c1c] to-[#2c0909] shadow-xl" />

                {heroArt && (
                  <button
                    type="button"
                    onClick={() => setSpinMode((s) => !s)}
                    className="font-heading mt-1.5 cursor-pointer rounded border border-[#9d7734]/70 bg-[#1c1209]/85 px-2 py-0.5 text-[9px] uppercase text-[#e5be67] hover:border-[#f2c96b]"
                  >
                    {spinMode ? 'Ver Arte de Estúdio' : 'Girar em 3D'}
                  </button>
                )}
              </div>

              <button
                type="button"
                aria-label="Próxima skin"
                onClick={() => stepPreview(1)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#cfa246] bg-[#1e1209]/90 text-xl text-[#f2c96b] shadow-lg transition hover:bg-[#3a2514]"
              >
                ›
              </button>
            </div>

            {/* Placa Entalhada em Pergaminho */}
            <div className="surface-parchment mt-2 flex flex-col items-center gap-0.5 rounded border-2 border-[#b08735] px-6 py-1.5 text-center text-[#24150a]">
              <strong className="font-display flex items-center gap-1.5 text-base tracking-wide uppercase">
                {!unlocked && <LockEmblem size={14} className="text-[#5e411a]" />}
                {info?.label}
              </strong>
              <span
                className={`font-heading rounded-sm px-2 py-px text-[9px] font-bold uppercase ${
                  selectedSkin === previewKey
                    ? 'bg-emerald-800 text-emerald-100'
                    : unlocked
                      ? 'bg-[#6e4a14] text-[#fcebc3]'
                      : 'bg-stone-700 text-stone-200'
                }`}
              >
                {selectedSkin === previewKey
                  ? 'EQUIPADO'
                  : unlocked
                    ? 'DESBLOQUEADO'
                    : 'BLOQUEADO'}
              </span>
              <span className="text-[10.5px] italic text-[#4d3318]">{info?.unlockHint}</span>
            </div>
          </div>

          {/* Bandeja Inferior de Veludo com Correntes & Cadeados de Ferro */}
          <div
            className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 md:grid-cols-5"
            style={{
              background: 'linear-gradient(180deg, #250a0c 0%, #190708 100%)',
            }}
          >
            {skinKeys.map((key) => {
              const sk = DICE_SKIN_UNLOCKS[key];
              const isOpen = isSkinUnlocked(meta, key);
              const isSel = previewKey === key;
              const stars = starsForSkin(key);
              const thumbArt = DICE_ART[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPreviewKey(key);
                    setSpinMode(false);
                  }}
                  className={`relative flex cursor-pointer flex-col items-center gap-1.5 overflow-hidden rounded-md border-2 p-2.5 text-center transition ${
                    isSel
                      ? 'border-[#f4cb6b] bg-[#3b1518] ring-2 ring-[#f4cb6b]/55 shadow-[0_0_16px_rgba(244,203,107,0.3)]'
                      : isOpen
                        ? 'border-[#9d7734] bg-[#2a1113] hover:border-[#cfa246]'
                        : 'border-[#5a4a3c] bg-[#170e0d] opacity-90 hover:border-[#8b7355]'
                  }`}
                >
                  <span className="font-heading line-clamp-2 min-h-[26px] text-[9.5px] leading-tight font-bold uppercase text-[#f2c96b]">
                    {sk.label}
                  </span>

                  <div className="relative flex h-13 w-13 items-center justify-center overflow-hidden rounded border border-[#6e5225]/60 bg-black/55">
                    {thumbArt ? (
                      <img
                        src={thumbArt}
                        alt={sk.label}
                        className={`h-full w-full object-cover ${!isOpen ? 'brightness-90 saturate-75 opacity-85' : ''}`}
                      />
                    ) : (
                      <div className={!isOpen ? 'opacity-85 saturate-75' : ''}>
                        <D20Canvas
                          size={46}
                          skin={DICE_SKINS[key] ? key : 'obsidian'}
                          value={20}
                          ariaLabel={sk.label}
                        />
                      </div>
                    )}

                    {!isOpen && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 64 64"
                        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]"
                      >
                        <line
                          x1="-2"
                          y1="8"
                          x2="66"
                          y2="56"
                          stroke="#7b8490"
                          strokeWidth="5"
                          strokeDasharray="6 2.5"
                        />
                        <line
                          x1="-2"
                          y1="8"
                          x2="66"
                          y2="56"
                          stroke="#cfd6de"
                          strokeWidth="1.2"
                          strokeDasharray="6 2.5"
                          opacity="0.65"
                        />
                        <line
                          x1="66"
                          y1="8"
                          x2="-2"
                          y2="56"
                          stroke="#7b8490"
                          strokeWidth="5"
                          strokeDasharray="6 2.5"
                        />
                        <line
                          x1="66"
                          y1="8"
                          x2="-2"
                          y2="56"
                          stroke="#cfd6de"
                          strokeWidth="1.2"
                          strokeDasharray="6 2.5"
                          opacity="0.65"
                        />
                        <rect
                          x="21"
                          y="28"
                          width="22"
                          height="18"
                          rx="3"
                          fill="#cfa246"
                          stroke="#2e1d08"
                          strokeWidth="2"
                        />
                        <path
                          d="M25 28v-5a7 7 0 0 1 14 0v5"
                          fill="none"
                          stroke="#c0c7d0"
                          strokeWidth="3.2"
                        />
                        <circle cx="32" cy="36" r="2.2" fill="#241608" />
                        <rect x="31" y="36.5" width="2" height="5" fill="#241608" />
                      </svg>
                    )}
                  </div>

                  <span className="text-[9.5px] text-[#f2c96b]">{renderStars(stars)}</span>
                  <span
                    className={`font-heading rounded-sm px-1.5 py-0.5 text-[8.5px] font-bold uppercase ${
                      selectedSkin === key
                        ? 'bg-emerald-800 text-emerald-100'
                        : isOpen
                          ? 'bg-[#3d2914] text-[#f2c96b]'
                          : 'bg-black/60 text-stone-300'
                    }`}
                  >
                    {selectedSkin === key
                      ? 'Equipado'
                      : isOpen
                        ? 'Desbloqueado'
                        : 'Bloqueado'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Rodapé: Coleção + Equipar */}
          <div className="surface-leather flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#a98137] px-5 py-3">
            <span className="font-heading flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#e5be67]">
              <DiceEmblem size={15} />
              Coleção: {meta.unlockedSkins.length} / {skinKeys.length} dados desbloqueados
            </span>
            <button
              type="button"
              disabled={!unlocked || selectedSkin === previewKey}
              onClick={() => unlocked && onSelectSkin(previewKey)}
              className="btn-brass font-heading cursor-pointer rounded px-5 py-2 text-xs font-bold uppercase disabled:cursor-not-allowed disabled:opacity-45"
            >
              {selectedSkin === previewKey ? 'Dado Equipado' : 'Equipar Dado'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
