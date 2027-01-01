import type { ToastMessage } from '../types/rpg';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  const toneMap = {
    info: 'border-[var(--border-brass-bright)] text-[var(--text-ink)]',
    success: 'border-emerald-500/80 text-emerald-100',
    warning: 'border-amber-400/90 text-amber-100',
    error: 'border-[var(--wax-red-bright)] text-rose-100',
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-[116px] right-2 z-[70] flex w-[calc(100%-1rem)] max-w-sm flex-col gap-2 sm:right-4 sm:w-full"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => onDismiss(t.id)}
          className={`pointer-events-auto flex cursor-pointer items-start justify-between gap-2.5 rounded-md border bg-[var(--bg-leather)]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xs animate-fade-slide ${toneMap[t.kind]}`}
        >
          <div className="min-w-0">
            <strong className="font-heading block text-[11px] font-bold tracking-wider uppercase text-[var(--border-brass-bright)]">
              {t.title}
            </strong>
            <span className="block text-xs leading-snug text-[var(--text-ink)]">{t.message}</span>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Fechar notificação"
            className="shrink-0 cursor-pointer text-base leading-none text-[var(--text-sub)] hover:text-[var(--text-ink)]"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
