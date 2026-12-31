import type { ClassAbility, Enemy } from '../types/rpg';

interface CombatBannerProps {
  enemy: Enemy;
  classAbility: ClassAbility | null;
  onAttack: () => void;
  onUseAbility: () => void;
  onFlee: () => void;
}

export function CombatBanner({
  enemy,
  classAbility,
  onAttack,
  onUseAbility,
  onFlee,
}: CombatBannerProps) {
  const hpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100)));

  return (
    <div className="mx-3 mt-2.5 flex shrink-0 flex-col gap-2 rounded-md border border-[var(--wax-red-bright)] bg-gradient-to-r from-[#2e1110] via-[var(--bg-inset)] to-[#2e1110] px-3.5 py-2.5 shadow-lg animate-fade-slide">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="font-heading block text-[9.5px] font-bold tracking-widest uppercase text-rose-300">
            ⚔ Combate Ativo
          </span>
          <strong className="font-heading block truncate text-sm text-[var(--text-ink)]">
            {enemy.name}
          </strong>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-heading rounded border border-[var(--border-brass)] bg-black/40 px-2 py-0.5 text-[var(--border-brass-bright)]">
            CA {enemy.ac}
          </span>
          <span className="font-heading rounded border border-rose-500/60 bg-black/40 px-2 py-0.5 text-rose-200">
            PV {enemy.hp}/{enemy.maxHp}
          </span>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full border border-rose-500/50 bg-black/50">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${hpPct}%`,
            background: 'linear-gradient(90deg, #8e241d, #e04f43)',
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs italic text-rose-200/90">
          Intenção: <strong>{enemy.intent}</strong> ({enemy.damageDice})
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onAttack}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--gold-ink)] hover:bg-[var(--gold-hover)]"
          >
            ⚔ Atacar
          </button>
          {classAbility && (
            <button
              type="button"
              onClick={onUseAbility}
              disabled={classAbility.charges <= 0}
              className="font-heading cursor-pointer rounded border border-sky-400/70 bg-[var(--bg-scroll)] px-2.5 py-1 text-[10px] font-bold uppercase text-sky-200 disabled:opacity-40"
            >
              ✦ {classAbility.name} ({classAbility.charges})
            </button>
          )}
          <button
            type="button"
            onClick={onFlee}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-sub)] hover:text-[var(--text-ink)]"
          >
            Fugir
          </button>
        </div>
      </div>
    </div>
  );
}
