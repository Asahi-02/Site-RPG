import { computeEquipmentTotals } from '../../data/items';
import { getClassTreeForPreset } from '../../data/classTrees';
import type { Hero } from '../../types/rpg';
import { CharacterAvatarRenderer } from '../character/CharacterAvatarRenderer';
import { HeroPortrait } from '../icons/HeroPortrait';

interface HeroMiniHudProps {
  hero: Hero;
  activeObjective?: string;
  onClickHero?: () => void;
}

export function HeroMiniHud({ hero, activeObjective, onClickHero }: HeroMiniHudProps) {
  const { ac } = computeEquipmentTotals(hero);
  const tree = getClassTreeForPreset(hero.presetId);
  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / Math.max(1, hero.maxHp)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((hero.xp / Math.max(1, hero.nextLevelXp)) * 100)));
  const resMax = hero.maxClassResource || tree.maxResourceBase;
  const resCur = hero.classResource ?? resMax;
  const resPct = Math.max(0, Math.min(100, Math.round((resCur / Math.max(1, resMax)) * 100)));

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-faint)] bg-[var(--bg-leather)]/95 px-3 py-1.5 text-xs">
      <button
        type="button"
        onClick={onClickHero}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        {hero.appearance ? (
          <CharacterAvatarRenderer
            appearance={hero.appearance}
            equipped={{
              head: hero.equipped.head?.name,
              armor: hero.equipped.armor?.name,
              melee: hero.equipped.melee?.name,
              ranged: hero.equipped.ranged?.name,
              offhand: hero.equipped.offhand?.name,
            }}
            hpRatio={hero.hp / Math.max(1, hero.maxHp)}
            blessed={hero.conditions.some((c) => c.type === 'abencoado')}
            stealth={hero.conditions.some((c) => c.type === 'furtivo')}
            size={36}
            viewModeOverride="bust"
          />
        ) : (
          <HeroPortrait
            portraitId={hero.portraitId}
            portraitUrl={hero.portraitUrl}
            name={hero.name}
            size={34}
          />
        )}
        <div>
          <strong className="font-heading block text-xs leading-tight text-[var(--border-brass-bright)]">
            {hero.name} <span className="text-[10px] text-[var(--text-sub)]">Nv.{hero.level}</span>
          </strong>
          <div className="mt-0.5 flex items-center gap-2">
            {/* Barra de PV */}
            <div className="flex items-center gap-1">
              <div className="h-2 w-20 overflow-hidden rounded-full bg-black/50">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor: hpPct < 25 ? '#e05656' : '#d94848',
                  }}
                />
              </div>
              <span className="text-[9.5px] font-bold text-rose-200">
                {hero.hp}/{hero.maxHp}
              </span>
            </div>

            {/* Recurso de Classe */}
            <div className="hidden items-center gap-1 sm:flex">
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-black/50">
                <div
                  className="h-full bg-indigo-400 transition-all"
                  style={{ width: `${resPct}%` }}
                />
              </div>
              <span className="text-[9px] text-indigo-200">
                {resCur}/{resMax} {tree.resourceType}
              </span>
            </div>

            {/* XP */}
            <span className="hidden text-[9px] text-amber-200/80 md:inline">XP {xpPct}%</span>
            <span className="font-heading rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-1.5 py-px text-[9.5px] text-[var(--border-brass-bright)]">
              CA {ac}
            </span>
          </div>
        </div>
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        {hero.conditions.map((c) => (
          <span
            key={c.id}
            title={c.description}
            className="rounded border border-amber-400/50 bg-amber-950/50 px-1.5 py-0.5 text-[9.5px] text-amber-200"
          >
            {c.label} ({c.turnsRemaining}t)
          </span>
        ))}
        {activeObjective && (
          <span className="hidden max-w-[260px] truncate rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] italic text-[var(--text-sub)] xl:inline-block">
            ◎ {activeObjective}
          </span>
        )}
      </div>
    </div>
  );
}
