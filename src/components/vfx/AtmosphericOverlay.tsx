import { useMemo } from 'react';
import type { AnimationIntensity } from '../../types/expansion';
import type { WeatherType } from '../../types/rpg';

interface AtmosphericOverlayProps {
  weather: WeatherType;
  hpRatio: number;
  animationIntensity?: AnimationIntensity;
  bossBanner?: { name: string; title: string } | null;
  chapterBanner?: string | null;
  rareLootReveal?: { name: string; rarity: string } | null;
  levelUpPillar?: boolean;
  onDismissBanner?: () => void;
}

export function AtmosphericOverlay({
  weather,
  hpRatio,
  animationIntensity = 'balanced',
  bossBanner,
  chapterBanner,
  rareLootReveal,
  levelUpPillar = false,
  onDismissBanner,
}: AtmosphericOverlayProps) {
  const particleCount =
    animationIntensity === 'reduced' ? 0 : animationIntensity === 'balanced' ? 12 : 24;

  const particles = useMemo(() => {
    const glyph =
      weather === 'Tempestade'
        ? '|'
        : weather === 'Neve'
          ? '•'
          : weather === 'Nevoeiro'
            ? '·'
            : '✦';
    return Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      left: `${(i * 37) % 100}%`,
      delay: `${(i * 0.45) % 6}s`,
      duration: `${weather === 'Tempestade' ? 1.4 : 4.5 + (i % 4)}s`,
      glyph,
      opacity: weather === 'Tempestade' ? 0.35 : 0.22,
    }));
  }, [weather, particleCount]);

  return (
    <>
      {/* Partículas atmosféricas de fundo */}
      {particles.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
        >
          {particles.map((p) => (
            <span
              key={p.id}
              style={{
                left: p.left,
                top: '-24px',
                opacity: p.opacity,
                animation: `particleFall ${p.duration} linear ${p.delay} infinite`,
              }}
              className="absolute text-xs text-amber-100"
            >
              {p.glyph}
            </span>
          ))}
        </div>
      )}

      {/* Vinheta de Baixa Vida (PV < 25%) */}
      {hpRatio > 0 && hpRatio < 0.25 && (
        <div aria-hidden="true" className="low-hp-vignette" />
      )}

      {/* Pilar de Luz Dourada de Level Up */}
      {levelUpPillar && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-1/2 z-40 w-40 -translate-x-1/2 bg-gradient-to-t from-transparent via-amber-300/35 to-amber-100/60 blur-xl animate-pulse"
        />
      )}

      {/* Cartão Cinemático de Capítulo */}
      {chapterBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4">
          <div className="chapter-banner rounded-md border border-[var(--border-brass-bright)] bg-black/85 px-6 py-3 text-center shadow-2xl">
            <span className="font-heading block text-[10px] tracking-[0.22em] uppercase text-[var(--border-brass-bright)]">
              ❖ Novo Capítulo ❖
            </span>
            <h3 className="font-display text-lg text-[var(--text-ink)] sm:text-xl">
              {chapterBanner}
            </h3>
          </div>
        </div>
      )}

      {/* Cartão Cinemático de Chefe */}
      {bossBanner && (
        <div
          onClick={onDismissBanner}
          role="alert"
          className="fixed inset-x-0 top-1/3 z-50 flex cursor-pointer flex-col items-center justify-center border-y-2 border-rose-500/80 bg-gradient-to-r from-transparent via-black/92 to-transparent px-6 py-5 text-center shadow-2xl animate-fade-slide"
        >
          <span className="font-heading text-[11px] font-bold tracking-[0.26em] uppercase text-rose-400">
            ☠ Chefe Encontrado ☠
          </span>
          <h3 className="font-display text-2xl text-amber-200 sm:text-4xl">
            {bossBanner.name}
          </h3>
          <p className="text-xs italic text-stone-300">{bossBanner.title}</p>
        </div>
      )}

      {/* Revelação de Saque Raro / Épico / Lendário */}
      {rareLootReveal && (
        <div
          onClick={onDismissBanner}
          role="status"
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="ornate-frame flex flex-col items-center gap-2 rounded-lg bg-[var(--bg-leather)] px-8 py-6 text-center shadow-2xl animate-crit-pulse">
            <span className="font-heading text-[11px] font-bold tracking-[0.2em] uppercase text-amber-300">
              ✦ Saque {rareLootReveal.rarity} ✦
            </span>
            <strong className="font-display text-2xl text-[var(--text-ink)]">
              {rareLootReveal.name}
            </strong>
            <span className="text-[11px] italic text-[var(--text-sub)]">
              Clique para continuar
            </span>
          </div>
        </div>
      )}
    </>
  );
}
