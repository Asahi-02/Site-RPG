import { fmtMod, statMod } from '../data/items';
import { STAT_INFO, STAT_KEYS } from '../data/rules';
import type { Hero, StatKey } from '../types/rpg';
import { Modal } from './ui/Modal';

interface LevelUpModalProps {
  open: boolean;
  hero: Hero;
  onChooseStat: (stat: StatKey) => void;
  onClose: () => void;
}

export function LevelUpModal({ open, hero, onChooseStat, onClose }: LevelUpModalProps) {
  const hpBoost = 4 + Math.max(1, statMod(hero.stats.CON));

  return (
    <Modal open={open} onClose={onClose} title="★ Subida de Nível!" maxWidthClass="max-w-md">
      <div className="flex flex-col gap-4 p-5 text-center">
        <p className="font-display text-xl text-[var(--border-brass-bright)]">
          {hero.name} → Nível {hero.level + 1}
        </p>
        <p className="text-sm text-[var(--text-sub)]">
          Sua bravura rendeu <strong>+{hpBoost} PV máximos</strong> e cura imediata! Escolha qual
          atributo receberá <strong>+1 ponto</strong>:
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {STAT_KEYS.map((stat) => (
            <button
              key={stat}
              type="button"
              onClick={() => {
                onChooseStat(stat);
                if (hero.pendingLevelUps <= 1) onClose();
              }}
              className="flex cursor-pointer flex-col items-center gap-0.5 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] px-2 py-2.5 transition hover:border-[var(--border-brass-bright)] hover:bg-[var(--bg-scroll-card)]"
            >
              <span className="font-heading text-xs font-bold text-[var(--border-brass-bright)]">
                {STAT_INFO[stat].name}
              </span>
              <span className="font-heading text-sm font-bold text-[var(--text-ink)]">
                {hero.stats[stat]} → {Math.min(20, hero.stats[stat] + 1)}
              </span>
              <span className="text-[10px] text-[var(--text-faint)]">
                ({fmtMod(statMod(hero.stats[stat] + 1))})
              </span>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
