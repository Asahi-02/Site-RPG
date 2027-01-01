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
                <div className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-lg bg-transparent">
                  {heroArt && !spinMode ? (
                    <img
                      src={heroArt}
                      alt={`Prévia da skin ${info?.label || previewKey}`}
                      className={`h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)] ${!unlocked ? 'brightness-90 opacity-90' : ''}`}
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
                    <span className="pointer-events-none absolute top-1 right-1 flex items-center gap-0.5 rounded border border-[#d9ac4e]/85 bg-[#1c1209]/92 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-[#f2c96b] shadow">
                      <LockEmblem size={10} /> Bloqueado
                    </span>
                  )}
                </div>

                {/* Base em Latão & Almofada Carmesim */}
                <div className="-mt-1 h-3 w-36 rounded-full border border-[#cfa246]/70 bg-gradient-to-b from-[#6e1c1c] to-[#2c0909] shadow-xl" />

                {heroArt && (
                  <button
                    type="button"
                    onClick={() => setSpinMode((s) => !s)}
                    className="font-heading mt-1.5 min-h-[44px] cursor-pointer rounded border border-[#9d7734]/70 bg-[#1c1209]/85 px-3 py-1 text-[9.5px] uppercase text-[#e5be67] hover:border-[#f2c96b] md:min-h-0"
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

            {/* Placa Entalhada em Nogueira & Latão (HELENA-02: coesa com veludo + word-spacing limpo) */}
            <div className="surface-leather mt-2 flex flex-col items-center gap-0.5 rounded border-2 border-[#cfa246] px-6 py-2 text-center text-[#f4e8ce] shadow-lg">
              <strong className="font-heading flex items-center gap-1.5 text-base tracking-normal uppercase [word-spacing:0.14em] text-[#f2c96b]">
                {!unlocked && <LockEmblem size={14} className="text-[#d9ac4e]" />}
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
              <span className="text-[10.5px] italic text-[#cbb48c]">{info?.unlockHint}</span>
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
                  className={`relative flex h-full min-h-[156px] cursor-pointer flex-col items-center justify-between gap-1.5 overflow-hidden rounded-md border-2 p-2.5 text-center transition ${
                    isSel
                      ? 'border-[#f4cb6b] bg-[#3b1518] ring-2 ring-[#f4cb6b]/55 shadow-[0_0_16px_rgba(244,203,107,0.3)]'
                      : isOpen
                        ? 'border-[#9d7734] bg-[#2a1113] hover:border-[#cfa246]'
                        : 'border-[#5a4a3c] bg-[#170e0d] opacity-90 hover:border-[#8b7355]'
                  }`}
                >
                  <span className="font-heading line-clamp-2 flex min-h-[28px] items-center justify-center text-[9.5px] leading-tight font-bold uppercase [word-spacing:0.08em] text-[#f2c96b]">
                    {sk.label}
                  </span>

                  <div className="relative flex h-14 w-14 items-center justify-center overflow-visible rounded bg-transparent">
                    {thumbArt ? (
                      <img
                        src={thumbArt}
                        alt={sk.label}
                        className={`h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${!isOpen ? 'brightness-90 opacity-90' : ''}`}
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
                      <>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 64 64"
                          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
                        >
                          <line x1="2" y1="10" x2="22" y2="2" stroke="#8a929c" strokeWidth="2.8" strokeDasharray="4 2" />
                          <line x1="42" y1="2" x2="62" y2="20" stroke="#8a929c" strokeWidth="2.8" strokeDasharray="4 2" />
                          <line x1="2" y1="44" x2="20" y2="62" stroke="#8a929c" strokeWidth="2.8" strokeDasharray="4 2" />
                          <line x1="44" y1="62" x2="62" y2="42" stroke="#8a929c" strokeWidth="2.8" strokeDasharray="4 2" />
                        </svg>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#cfa246] bg-[#1b120b]/95 text-[#f2c96b] shadow"
                        >
                          <LockEmblem size={9} />
                        </span>
                      </>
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
