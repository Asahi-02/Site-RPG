import { useState } from 'react';
import {
  MERCHANT_STOCK,
  RARITY_META,
  currencyToGoldFloat,
  formatCurrency,
  getSellValueGold,
} from '../data/items';
import type { Hero, InventoryItem } from '../types/rpg';
import { CoinEmblem } from './icons/UiEmblems';
import { Modal } from './ui/Modal';

interface MerchantModalProps {
  open: boolean;
  hero: Hero;
  onClose: () => void;
  onBuy: (
    name: string,
    costGold: number,
    quantity?: number,
    rarity?: InventoryItem['rarity'],
    desc?: string,
  ) => void;
  onSell: (bagItemId: string) => void;
}

export function MerchantModal({ open, hero, onClose, onBuy, onSell }: MerchantModalProps) {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const goldAvail = currencyToGoldFloat(hero.currency);

  return (
    <Modal open={open} onClose={onClose} title="MERCADOR DA ESTRADA — FÓLIO COMERCIAL" maxWidthClass="max-w-2xl">
      <div className="surface-oak p-3 sm:p-4">
        <div className="surface-parchment flex flex-col gap-3 rounded-md border-[3px] border-[#7c5c2e] p-4 text-[#26170b] shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#8e6d36]/55 pb-2.5">
            <span className="font-heading flex items-center gap-2 rounded border border-[#a98137] bg-[#26170c] px-3 py-1.5 text-xs font-bold text-[#f2c96b]">
              <CoinEmblem size={14} className="text-[#e5be67]" />
              Sua Bolsa: {formatCurrency(hero.currency)}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab('buy')}
                className={`font-heading cursor-pointer rounded px-3 py-1.5 text-[10.5px] font-bold uppercase ${
                  tab === 'buy'
                    ? 'btn-wax'
                    : 'border border-[#8e6d36] bg-[#e5d2a7] text-[#3b2510]'
                }`}
              >
                Comprar
              </button>
              <button
                type="button"
                onClick={() => setTab('sell')}
                className={`font-heading cursor-pointer rounded px-3 py-1.5 text-[10.5px] font-bold uppercase ${
                  tab === 'sell'
                    ? 'btn-brass'
                    : 'border border-[#8e6d36] bg-[#e5d2a7] text-[#3b2510]'
                }`}
              >
                Vender (50%)
              </button>
            </div>
          </div>

          {tab === 'buy' ? (
            <ul className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {MERCHANT_STOCK.map((item) => {
                const rarity = RARITY_META[item.rarity];
                const canAfford = goldAvail >= item.value;
                return (
                  <li
                    key={item.name}
                    className="flex flex-col justify-between gap-2 rounded border-2 border-[#b08e52] bg-[#fdf5e0]/90 p-2.5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <strong className="font-heading text-xs text-[#26170b]">
                          {item.name}
                          {item.quantity && item.quantity > 1 ? ` x${item.quantity}` : ''}
                        </strong>
                        <span
                          className={`shrink-0 rounded px-1.5 py-px text-[8.5px] font-bold uppercase ${rarity.badgeBg} ${rarity.badgeText}`}
                        >
                          {rarity.label}
                        </span>
                      </div>
                      {item.desc && (
                        <span className="mt-0.5 block text-[10.5px] italic text-[#5c3e1f]">
                          {item.desc}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuy(item.name, item.value, item.quantity, item.rarity, item.desc)}
                      className="btn-brass font-heading w-full cursor-pointer rounded py-1 text-[10px] font-bold uppercase disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Comprar • {item.value} PO
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
              {hero.backpack.length === 0 ? (
                <li className="py-6 text-center text-xs italic text-[#6d4f2e]">
                  Sua mochila está vazia.
                </li>
              ) : (
                hero.backpack.map((item) => {
                  const sellVal = getSellValueGold(item);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded border border-[#a7874f] bg-[#fdf5e0]/90 px-3 py-2"
                    >
                      <span className="font-heading truncate text-xs font-bold text-[#26170b]">
                        {item.name}
                        {item.quantity > 1 ? ` x${item.quantity}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSell(item.id)}
                        className="font-heading shrink-0 cursor-pointer rounded border border-emerald-700 bg-emerald-900 px-3 py-1 text-[10px] font-bold uppercase text-emerald-100 hover:bg-emerald-800"
                      >
                        Vender (+{sellVal} PO)
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}
