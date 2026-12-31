import { useMemo, useState } from 'react';
import { Modal } from '../ui/Modal';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  run: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  commands: CommandItem[];
  onClose: () => void;
}

export function CommandPaletteModal({ open, commands, onClose }: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
    );
  }, [commands, query]);

  return (
    <Modal open={open} onClose={onClose} title="⌘ Paleta de Comandos (Ctrl+K)" maxWidthClass="max-w-lg">
      <div className="flex flex-col gap-3 p-4">
        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar comando, tela, aba ou ação..."
          className="rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-ink)]"
        />
        <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {filtered.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => {
                onClose();
                setQuery('');
                cmd.run();
              }}
              className="flex cursor-pointer items-center justify-between rounded border border-transparent bg-[var(--bg-inset)] px-3 py-2 text-left text-xs text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]"
            >
              <span className="font-heading font-bold">{cmd.label}</span>
              <span className="text-[10px] uppercase text-[var(--text-faint)]">{cmd.group}</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="py-4 text-center text-xs italic text-[var(--text-faint)]">
              Nenhum comando encontrado.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
