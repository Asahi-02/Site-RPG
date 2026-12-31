import { useState } from 'react';
import {
  MERCHANT_STOCK,
  RARITY_META,
  currencyToGoldFloat,
  formatCurrency,
  getSellValueGold,
} from '../data/items';
import type { Hero, InventoryItem } from '../types/rpg';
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
    <Modal open={open} onClose={onClose} title="⚖ Mercador da Estrada" maxWidthClass="max-w-xl">
      <div className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2">
          <span className="font-heading text-xs font-bold text-amber-300">
            🪙 Seu Ouro: {formatCurrency(hero.currency)}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTab('buy')}
              className={`font-heading cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                tab === 'buy'
                  ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border border-[var(--border-brass)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
              }`}
            >
              Comprar
            </button>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className={`font-heading cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                tab === 'sell'
                  ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border border-[var(--border-brass)] bg-[var(--bg-scroll)] text-[var(--text-sub)]'
              }`}
            >
              Vender (50%)
            </button>
          </div>
        </div>

        {tab === 'buy' ? (
          <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto pr-1">
            {MERCHANT_STOCK.map((item) => {
              const rarity = RARITY_META[item.rarity];
              const canAfford = goldAvail >= item.value;
              return (
                <li
                  key={item.name}
                  className={`flex items-center justify-between gap-3 rounded border bg-[var(--bg-inset)] px-3 py-2 ${rarity.border}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <strong className="font-heading truncate text-xs text-[var(--text-ink)]">
                        {item.name}
                        {item.quantity && item.quantity > 1 ? ` x${item.quantity}` : ''}
                      </strong>
                      <span className={`rounded px-1.5 py-px text-[9px] font-bold ${rarity.badgeBg} ${rarity.badgeText}`}>
                        {rarity.label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(item.name, item.value, item.quantity, item.rarity, item.desc)}
                    className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {item.value} PO
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto pr-1">
            {hero.backpack.length === 0 ? (
              <li className="py-4 text-center text-xs italic text-[var(--text-faint)]">
                Sua mochila está vazia.
              </li>
            ) : (
              hero.backpack.map((item) => {
                const sellVal = getSellValueGold(item);
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2"
                  >
                    <span className="font-heading truncate text-xs text-[var(--text-ink)]">
                      {item.name}
                      {item.quantity > 1 ? ` x${item.quantity}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSell(item.id)}
                      className="font-heading shrink-0 cursor-pointer rounded border border-emerald-500/70 bg-emerald-950/60 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-200 hover:bg-emerald-900/70"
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
    </Modal>
  );
}
