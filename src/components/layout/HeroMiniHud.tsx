import { computeEquipmentTotals } from '../../data/items';
import { getClassTreeForPreset } from '../../data/classTrees';
import type { Hero } from '../../types/rpg';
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
    <div className="surface-leather flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-md border border-[#8b6830]/75 px-3 py-1.5 text-xs shadow-md">
      <button
        type="button"
        onClick={onClickHero}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        <HeroPortrait
          portraitId={hero.portraitId}
          portraitUrl={hero.portraitUrl}
          raceVisual={hero.appearance?.raceVisual}
          archetype={hero.archetype}
          name={hero.name}
          size={38}
          rounded="full"
        />
        <div>
          <strong className="font-heading block text-xs leading-tight text-[#f2c96b]">
            {hero.name} <span className="text-[10px] text-[#cbb48c]">Nv.{hero.level}</span>
          </strong>
          <div className="mt-0.5 flex items-center gap-2">
            {/* Barra de PV */}
            <div className="flex items-center gap-1">
              <div className="h-2 w-20 overflow-hidden rounded-full border border-[#5e3a20] bg-black/65">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${hpPct}%`,
                    background:
                      hpPct < 25
                        ? 'linear-gradient(90deg, #b91c1c, #ef4444)'
                        : 'linear-gradient(90deg, #9b2222, #d94a42)',
                  }}
                />
              </div>
              <span className="text-[9.5px] font-bold text-rose-200">
                {hero.hp}/{hero.maxHp}
              </span>
            </div>

            {/* Recurso de Classe */}
            <div className="hidden items-center gap-1 sm:flex">
              <div className="h-1.5 w-14 overflow-hidden rounded-full border border-[#2f4556] bg-black/65">
                <div
                  className="h-full bg-gradient-to-r from-[#3b6e8c] to-[#69b4e6] transition-all"
                  style={{ width: `${resPct}%` }}
                />
              </div>
              <span className="text-[9px] text-sky-200">
                {resCur}/{resMax} {tree.resourceType}
              </span>
            </div>

            {/* XP */}
            <span className="hidden text-[9px] text-[#e5be67]/85 md:inline">XP {xpPct}%</span>
            <span className="font-heading rounded border border-[#9d7734]/70 bg-[#140d07]/90 px-1.5 py-px text-[9.5px] font-bold text-[#f2c96b]">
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
            className="rounded border border-[#cfa246]/55 bg-[#2a1a0b]/90 px-1.5 py-0.5 text-[9.5px] text-[#f2c96b]"
          >
            {c.label} ({c.turnsRemaining}t)
          </span>
        ))}
        {activeObjective && (
          <span className="hidden max-w-[270px] truncate rounded border border-[#8b6830]/50 bg-[#140d07]/85 px-2.5 py-0.5 text-[10px] italic text-[#dfcbab] xl:inline-block">
            Missão: {activeObjective}
          </span>
        )}
      </div>
    </div>
  );
}
