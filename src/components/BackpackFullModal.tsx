import { formatItemBonus } from '../data/items';
import type { InventoryItem, PendingBackpackOverflow } from '../types/rpg';
import { ItemIcon } from './icons/ItemIcon';
import { Modal } from './ui/Modal';

interface BackpackFullModalProps {
  overflow: PendingBackpackOverflow | null;
  queueCount?: number;
  backpack: InventoryItem[];
  onReplace: (dropItemId: string) => void;
  onCancel: () => void;
}

export function BackpackFullModal({
  overflow,
  queueCount = 0,
  backpack,
  onReplace,
  onCancel,
}: BackpackFullModalProps) {
  return (
    <Modal
      open={Boolean(overflow)}
      onClose={onCancel}
      title={`Mochila Cheia (12 / 12 Espaços)${queueCount > 1 ? ` • +${queueCount - 1} na fila` : ''}`}
      maxWidthClass="max-w-lg"
    >
      {overflow && (
        <div className="flex flex-col gap-3 p-5 text-sm">
          <div className="flex items-center gap-3 rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] p-3">
            <ItemIcon iconKey={overflow.pendingItem.icon} tone="bag" size="sm" />
            <div className="min-w-0">
              <span className="font-heading block text-[10px] uppercase text-[var(--border-brass-bright)]">
                Novo Item Aguardando Espaço
              </span>
              <strong className="font-heading block truncate text-sm text-[var(--text-ink)]">
                {overflow.pendingItem.name} ({formatItemBonus(overflow.pendingItem)})
              </strong>
            </div>
          </div>

          <p className="text-xs text-[var(--text-sub)]">
            Para evitar perda acidental de equipamentos, escolha qual item da mochila deseja{' '}
            <strong>descartar e substituir</strong>, ou cancele a operação:
          </p>

          <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {backpack.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onReplace(item.id)}
                className="flex cursor-pointer items-center gap-2 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2 text-left transition hover:border-rose-400 hover:bg-rose-950/35"
              >
                <ItemIcon iconKey={item.icon} tone="bag" size="sm" />
                <div className="min-w-0 flex-1">
                  <strong className="font-heading block truncate text-[11px] text-[var(--text-ink)]">
                    {item.name}
                  </strong>
                  <span className="block text-[10px] text-rose-300">Substituir este</span>
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-sub)] hover:text-[var(--text-ink)]"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
