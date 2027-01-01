import type { InventoryItem } from '../../types/rpg';
import type { TalentNode } from '../../types/expansion';
import {
  CastleEmblem,
  DiceEmblem,
  EyeEmblem,
  FlameEmblem,
  PotionEmblem,
  SearchEmblem,
} from '../icons/UiEmblems';

interface ActionDockProps {
  unlockedActiveTalents: TalentNode[];
  consumables: InventoryItem[];
  onQuickAction: (actionText: string) => void;
  onUseTalent: (node: TalentNode) => void;
  onUsePotion: (item: InventoryItem) => void;
  onRollD20: () => void;
  onOpenCamp: () => void;
  onOpenCity: () => void;
}

export function ActionDock({
  unlockedActiveTalents,
  consumables,
  onQuickAction,
  onUseTalent,
  onUsePotion,
  onRollD20,
  onOpenCamp,
  onOpenCity,
}: ActionDockProps) {
  return (
    <div className="surface-leather flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[#9d7734] px-2.5 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.45)]">
      {/* Ações rápidas */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onQuickAction('Olhar ao redor com atenção')}
          className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#8b6830]/65 bg-[#160f08]/90 px-2.5 py-1 text-[10px] uppercase text-[#efe0c4] transition hover:border-[#d9ac4e]"
        >
          <EyeEmblem size={12} className="text-[#e5be67]" /> Observar
        </button>
        <button
          type="button"
          onClick={() => onQuickAction('Investigar pistas e segredos')}
          className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#8b6830]/65 bg-[#160f08]/90 px-2.5 py-1 text-[10px] uppercase text-[#efe0c4] transition hover:border-[#d9ac4e]"
        >
          <SearchEmblem size={12} className="text-[#e5be67]" /> Investigar
        </button>
        <button
          type="button"
          onClick={onOpenCamp}
          className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#9e622a]/70 bg-[#23140a]/90 px-2.5 py-1 text-[10px] uppercase text-amber-200 transition hover:border-[#f2b35e]"
        >
          <FlameEmblem size={12} className="text-amber-400" /> Acampamento
        </button>
        <button
          type="button"
          onClick={onOpenCity}
          className="font-heading flex cursor-pointer items-center gap-1.5 rounded border border-[#4e7a5d]/70 bg-[#132018]/90 px-2.5 py-1 text-[10px] uppercase text-emerald-200 transition hover:border-emerald-400"
        >
          <CastleEmblem size={12} className="text-emerald-300" /> Cidade
        </button>
      </div>

      {/* Slots 1-6 Habilidades */}
      <div className="hidden items-center gap-1 lg:flex">
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const talent = unlockedActiveTalents[idx];
          return (
            <button
              key={idx}
              type="button"
              disabled={!talent}
              onClick={() => talent && onUseTalent(talent)}
              title={
                talent
                  ? `${talent.name}: ${talent.description}`
                  : `Slot ${idx + 1} (Desbloqueie na Árvore de Classe)`
              }
              className={`font-heading relative flex h-8 w-8 cursor-pointer items-center justify-center rounded border text-[10px] font-bold transition ${
                talent
                  ? 'border-[#e5be67] bg-gradient-to-b from-[#332212] to-[#1a1108] text-[#f4cb6b] shadow-inner hover:scale-105'
                  : 'cursor-default border-[#5c4524]/45 bg-[#120b06]/70 text-[#7d6847]'
              }`}
            >
              <span className="absolute top-0 left-0.5 text-[7px] opacity-75">{idx + 1}</span>
              {talent ? talent.name.slice(0, 2).toUpperCase() : '·'}
            </button>
          );
        })}
      </div>

      {/* Cinto Rápido de Poções + D20 */}
      <div className="flex items-center gap-1.5">
        {consumables.slice(0, 2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onUsePotion(item)}
            title={`Usar ${item.name} (x${item.quantity})`}
            className="font-heading flex cursor-pointer items-center gap-1 rounded border border-emerald-500/55 bg-[#102418]/90 px-2.5 py-1 text-[10px] text-emerald-200 transition hover:border-emerald-300"
          >
            <PotionEmblem size={12} className="text-emerald-300" />
            {item.name.split(' ')[0]} x{item.quantity}
          </button>
        ))}
        <button
          type="button"
          onClick={onRollD20}
          className="btn-brass font-heading flex cursor-pointer items-center gap-1.5 rounded px-3.5 py-1.5 text-[11px] font-bold uppercase"
        >
          <DiceEmblem size={14} /> D20 (R)
        </button>
      </div>
    </div>
  );
}
