interface ContextMenuOption {
  label: string;
  onClick: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  options: ContextMenuOption[];
  onClose: () => void;
}

export function ContextMenu({ x, y, options, onClose }: ContextMenuProps) {
  return (
    <div
      className="fixed inset-0 z-50"
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        role="menu"
        style={{ left: `${Math.min(x, window.innerWidth - 190)}px`, top: `${Math.min(y, window.innerHeight - 200)}px` }}
        className="absolute flex w-44 flex-col gap-0.5 rounded-md border border-[var(--border-brass-bright)] bg-[var(--bg-leather)] p-1 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            role="menuitem"
            onClick={() => {
              opt.onClick();
              onClose();
            }}
            className="font-heading cursor-pointer rounded px-2.5 py-1.5 text-left text-[11px] text-[var(--text-ink)] hover:bg-[var(--bg-scroll-card)] hover:text-[var(--border-brass-bright)]"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
