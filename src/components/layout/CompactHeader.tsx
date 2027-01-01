import { getWeatherDisplayLabel } from '../../data/rules';
import type { GameMode } from '../../types/expansion';
import type { WeatherType, WorldTime } from '../../types/rpg';
import {
  CastleEmblem,
  CogEmblem,
  CoinEmblem,
  FlameEmblem,
  ScrollEmblem,
  SoundEmblem,
  SwordsEmblem,
} from '../icons/UiEmblems';

interface CompactHeaderProps {
  scenarioTitle: string;
  worldTime: WorldTime;
  weather: WeatherType;
  gold: number;
  silver?: number;
  copper?: number;
  gameMode: GameMode;
  suggestedMode?: GameMode | null;
  inCombat?: boolean;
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

const MODE_ITEMS: Array<{ key: GameMode; label: string; tip: string }> = [
  { key: 'exploration', label: 'Exploração', tip: 'Ler a história, investigar pistas e fazer escolhas livres' },
  { key: 'tactical', label: 'Batalha', tip: 'Combate tático visto de cima com grade, movimento e magias' },
  { key: 'camp', label: 'Acampamento', tip: 'Descansar, cozinhar buffs e conversar com companheiros' },
  { key: 'city', label: 'Cidade', tip: 'Mercado, Forja, Alquimia, Templo, Taverna e Contratos' },
];

function ModeIcon({ mode }: { mode: GameMode }) {
  if (mode === 'tactical') return <SwordsEmblem size={13} />;
  if (mode === 'camp') return <FlameEmblem size={13} />;
  if (mode === 'city') return <CastleEmblem size={13} />;
  return <ScrollEmblem size={13} />;
}

export function CompactHeader({
  scenarioTitle,
  worldTime,
  weather,
  gold,
  silver = 0,
  copper = 0,
  gameMode,
  suggestedMode = null,
  inCombat = false,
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
  const weatherLabel = getWeatherDisplayLabel(worldTime, weather);
  return (
    <header className="surface-leather flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[#9d7734] px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.58)]">
      {/* Esquerda: Voltar + Cenário + Relógio/Clima */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onBackHome}
          title="Voltar ao início"
          className="font-heading min-h-[38px] min-w-[38px] shrink-0 cursor-pointer rounded border border-[#9d7734] bg-[#140d07]/90 px-2.5 py-1 text-xs font-bold text-[#e5be67] transition hover:border-[#f2c96b] hover:bg-[#2a1c11] md:min-h-0 md:min-w-0"
        >
          ←
        </button>
        <div className="min-w-0">
          <h2 className="font-heading truncate text-xs font-bold tracking-wide text-[#f2c96b] sm:text-sm">
            {scenarioTitle}
          </h2>
          <span className="block truncate text-[10px] italic text-[#cbb48c]">
            {worldTime} • {weatherLabel} • {oracleLabel}
          </span>
        </div>
      </div>

      {/* Centro: Modos Contextuais (Desktop + Mobile compacto!) */}
      <nav
        aria-label="Modos de jogo"
        className="order-3 grid w-full grid-cols-4 items-center gap-0.5 rounded border border-[#8b6830]/60 bg-[#120b06]/90 p-0.5 md:order-none md:flex md:w-auto md:gap-1"
      >
        {MODE_ITEMS.map((m) => {
          const blockedInCombat = inCombat && (m.key === 'camp' || m.key === 'city');
          const isSuggested = suggestedMode === m.key && gameMode !== m.key && !blockedInCombat;
          return (
            <button
              key={m.key}
              type="button"
              disabled={blockedInCombat}
              title={blockedInCombat ? 'Indisponível durante combate ativo' : isSuggested ? `${m.tip} (Sugerido agora!)` : m.tip}
              onClick={() => onChangeMode(m.key)}
              className={`font-heading relative flex min-h-[38px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded px-1 py-1.5 text-[8.5px] font-bold tracking-tight uppercase transition disabled:cursor-not-allowed disabled:opacity-40 sm:px-2 sm:text-[9.5px] md:min-h-0 md:px-2.5 md:py-1 md:text-[10px] md:tracking-wide ${
                gameMode === m.key
                  ? 'btn-brass'
                  : isSuggested
                    ? 'border border-[#f2c96b]/70 bg-[#2a1c11] text-[#f2c96b]'
                    : 'text-[#cbb48c] hover:bg-[#2a1c11] hover:text-[#f4e8ce]'
              }`}
            >
              <span className="hidden sm:inline-flex">
                <ModeIcon mode={m.key} />
              </span>
              <span className="truncate">{m.key === 'camp' ? 'Acampar' : m.label}</span>
              {isSuggested && (
                <span
                  aria-label="Sugerido agora"
                  className="absolute -top-1 -right-0.5 h-2 w-2 rounded-full bg-amber-400 animate-pulse"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Direita: Ouro, Ctrl+K, Foco, Áudio, Config, Pausa */}
      <div className="flex items-center gap-1.5">
        <span
          title={`Tesouro completo: ${gold} PO (Ouro) • ${silver} PP (Prata) • ${copper} PC (Cobre)`}
          className="font-heading flex cursor-help items-center gap-1.5 rounded border border-[#b98c36]/60 bg-[#23160a]/90 px-2.5 py-1 text-[10.5px] font-bold text-[#f2c96b] shadow-inner"
        >
          <CoinEmblem size={13} className="text-[#e5be67]" />
          <span>{gold} PO</span>
          {(silver > 0 || copper > 0) && (
            <span className="hidden text-[9.5px] font-normal text-[#cbb48c] sm:inline">
              • {silver} PP
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Paleta de Comandos (Ctrl+K)"
          className="font-heading hidden cursor-pointer rounded border border-[#8b6830]/55 bg-[#140d07]/90 px-2 py-1 text-[10px] text-[#cbb48c] hover:border-[#d9ac4e] hover:text-[#f4e8ce] sm:inline-block"
        >
          Ctrl+K
        </button>
        <button
          type="button"
          onClick={onToggleFocus}
          title="Modo Foco / Imersão"
          className={`font-heading hidden cursor-pointer rounded border px-2 py-1 text-[10px] sm:inline-block ${
            focusMode
              ? 'btn-brass'
              : 'border-[#8b6830]/55 bg-[#140d07]/90 text-[#cbb48c] hover:border-[#d9ac4e]'
          }`}
        >
          ⛶
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Desmutar áudio' : 'Mutar áudio'}
          className="flex cursor-pointer items-center justify-center rounded border border-[#8b6830]/55 bg-[#140d07]/90 px-2 py-1 text-[#e5be67] hover:border-[#d9ac4e]"
        >
          <SoundEmblem muted={muted} size={14} />
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Configurações & Oráculo IA"
          className="flex cursor-pointer items-center justify-center rounded border border-[#8b6830]/55 bg-[#140d07]/90 px-2 py-1 text-[#e8d5b3] hover:border-[#d9ac4e]"
        >
          <CogEmblem size={14} />
        </button>
        <button
          type="button"
          onClick={onOpenPause}
          title="Grimório Central / Pausa (ESC)"
          className="btn-brass font-heading min-h-[36px] cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase md:min-h-0"
        >
          Menu
        </button>
      </div>
    </header>
  );
}
