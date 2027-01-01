import type { InventoryItem } from '../../types/rpg';
import type { TalentNode } from '../../types/expansion';
import {
  DiceEmblem,
  PotionEmblem,
} from '../icons/UiEmblems';

interface ActionDockProps {
  unlockedActiveTalents: TalentNode[];
  consumables: InventoryItem[];
  talentPoints?: number;
  onQuickAction: (actionText: string) => void;
  onUseTalent: (node: TalentNode) => void;
  onUsePotion: (item: InventoryItem) => void;
  onRollD20: () => void;
  onOpenCamp: () => void;
  onOpenCity: () => void;
  onOpenTree?: () => void;
}

export function ActionDock({
  unlockedActiveTalents,
  consumables,
  talentPoints = 0,
  onUseTalent,
  onUsePotion,
  onRollD20,
  onOpenTree,
}: ActionDockProps) {
  return (
    <div className="surface-leather flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[#9d7734] px-2.5 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.45)]">
      {/* Habilidades ativas desbloqueadas (oculta slots vazios na exploração) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {unlockedActiveTalents.length > 0 ? (
          unlockedActiveTalents.slice(0, 6).map((talent, idx) => (
            <button
              key={talent.id}
              type="button"
              onClick={() => onUseTalent(talent)}
              title={`${talent.name}: ${talent.description}`}
              className="font-heading relative flex h-9 cursor-pointer items-center gap-1 rounded border border-[#e5be67] bg-gradient-to-b from-[#332212] to-[#1a1108] px-2.5 text-[10px] font-bold text-[#f4cb6b] shadow-inner transition hover:brightness-110"
            >
              <span className="text-[9px] opacity-75">{idx + 1}.</span>
              <span className="max-w-[96px] truncate">{talent.name}</span>
            </button>
          ))
        ) : onOpenTree ? (
          <button
            type="button"
            onClick={onOpenTree}
            className="font-heading min-h-[36px] cursor-pointer rounded border border-[#8b6830]/65 bg-[#1b120b] px-2.5 py-1 text-[10px] font-bold uppercase text-[#e5be67] hover:border-[#f2c96b]"
          >
            Árvore de Classe{talentPoints > 0 ? ` (${talentPoints} pt!)` : ''}
          </button>
        ) : (
          <span className="text-[10px] italic text-[#cbb48c]">
            Cinto rápido • Desbloqueie habilidades na Árvore de Classe
          </span>
        )}
      </div>

      {/* Cinto Rápido de Poções + D20 */}
      <div className="flex items-center gap-1.5">
        {consumables.slice(0, 2).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onUsePotion(item)}
            title={`Usar ${item.name} (x${item.quantity})`}
            className="font-heading flex min-h-[36px] cursor-pointer items-center gap-1 rounded border border-emerald-500/55 bg-[#102418]/90 px-2.5 py-1 text-[10px] text-emerald-200 transition hover:border-emerald-300"
          >
            <PotionEmblem size={12} className="text-emerald-300" />
            {item.name.split(' ')[0]} x{item.quantity}
          </button>
        ))}
        <button
          type="button"
          onClick={onRollD20}
          className="btn-brass font-heading flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded px-3.5 py-1.5 text-[11px] font-bold uppercase"
        >
          <DiceEmblem size={14} /> D20 (R)
        </button>
      </div>
    </div>
  );
}
