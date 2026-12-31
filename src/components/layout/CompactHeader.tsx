import type { GameMode } from '../../types/expansion';
import type { WeatherType, WorldTime } from '../../types/rpg';

interface CompactHeaderProps {
  scenarioTitle: string;
  worldTime: WorldTime;
  weather: WeatherType;
  gold: number;
  gameMode: GameMode;
  muted: boolean;
  focusMode: boolean;
  oracleLabel: string;
  onChangeMode: (mode: GameMode) => void;
  onToggleMute: () => void;
  onToggleFocus: () => void;
  onOpenSettings: () => void;
  onOpenPause: () => void;
  onOpenCommandPalette: () => void;
  onBackHome: () => void;
}

const MODE_ITEMS: Array<{ key: GameMode; label: string; icon: string }> = [
  { key: 'exploration', label: 'Exploração', icon: '📜' },
  { key: 'tactical', label: 'Batalha', icon: '⚔' },
  { key: 'camp', label: 'Acampamento', icon: '🔥' },
  { key: 'city', label: 'Cidade', icon: '🏰' },
];

export function CompactHeader({
  scenarioTitle,
  worldTime,
  weather,
  gold,
  gameMode,
  muted,
  focusMode,
  oracleLabel,
  onChangeMode,
  onToggleMute,
  onToggleFocus,
  onOpenSettings,
  onOpenPause,
  onOpenCommandPalette,
  onBackHome,
}: CompactHeaderProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-leather)] px-3 py-1.5 shadow-lg">
      {/* Esquerda: Voltar + Cenário + Relógio/Clima */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onBackHome}
          title="Voltar ao início"
          className="font-heading shrink-0 cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-1 text-[10.5px] font-bold uppercase text-[var(--border-brass-bright)] hover:border-[var(--border-brass-bright)]"
        >
          ←
        </button>
        <div className="min-w-0">
          <h2 className="font-heading truncate text-xs font-bold text-[var(--border-brass-bright)] sm:text-sm">
            {scenarioTitle}
          </h2>
          <span className="block truncate text-[10px] italic text-[var(--text-sub)]">
            {worldTime} • {weather} • {oracleLabel}
          </span>
        </div>
      </div>

      {/* Centro: Modos Contextuais */}
      <nav aria-label="Modos de jogo" className="hidden items-center gap-1 rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-0.5 md:flex">
        {MODE_ITEMS.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => onChangeMode(m.key)}
            className={`font-heading cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase transition ${
              gameMode === m.key
                ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                : 'text-[var(--text-sub)] hover:text-[var(--text-ink)]'
            }`}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </nav>

      {/* Direita: Ouro, Ctrl+K, Foco, Áudio, Config, Pausa */}
      <div className="flex items-center gap-1.5">
        <span className="font-heading rounded border border-amber-500/40 bg-amber-950/40 px-2 py-1 text-[10.5px] font-bold text-amber-300">
          🪙 {gold}
        </span>
        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Paleta de Comandos (Ctrl+K)"
          className="font-heading hidden cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-[10px] text-[var(--text-sub)] hover:border-[var(--border-brass)] sm:inline-block"
        >
          ⌘K
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          title="Modo Foco / Imersão"
          className={`font-heading hidden cursor-pointer rounded border px-2 py-1 text-[10.5px] sm:inline-block ${
            focusMode
              ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
              : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
          }`}
        >
          ⛶
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Desmutar áudio' : 'Mutar áudio'}
          className="cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--border-brass-bright)]"
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Configurações & Oráculo IA"
          className="cursor-pointer rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-ink)] hover:border-[var(--border-brass)]"
        >
          ⚙
        </button>
        <button
          type="button"
          onClick={onOpenPause}
          title="Grimório Central / Pausa (ESC)"
          className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)]"
        >
          Menu
        </button>
      </div>
    </header>
  );
}
