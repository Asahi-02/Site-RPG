import { fmtMod, statMod } from '../data/items';
import { STAT_INFO, STAT_KEYS } from '../data/rules';
import { SRD_CLASSES } from '../data/srd52/classes';
import { canMulticlassInto, type SrdClassId } from '../data/srd52/progression';
import type { Hero, StatKey } from '../types/rpg';
import { Modal } from './ui/Modal';

interface LevelUpModalProps {
  open: boolean;
  hero: Hero;
  onChooseStat: (stat: StatKey) => void;
  onClose: () => void;
}

function resolveHeroSrdClassId(hero: Hero): SrdClassId | null {
  const key = (hero.classKey || hero.archetype || '').toLowerCase();
  if (key.includes('guerr') || key.includes('fight')) return 'fighter';
  if (key.includes('arque') || key.includes('patrulh') || key.includes('rang')) return 'ranger';
  if (key.includes('mag') || key.includes('wiz')) return 'wizard';
  if (key.includes('ladin') || key.includes('rogu')) return 'rogue';
  if (key.includes('palad')) return 'paladin';
  if (key.includes('barb')) return 'barbarian';
  if (key.includes('bard')) return 'bard';
  if (key.includes('cler') || key.includes('clér')) return 'cleric';
  if (key.includes('druid')) return 'druid';
  if (key.includes('monge') || key.includes('monk')) return 'monk';
  if (key.includes('feitic') || key.includes('sorc')) return 'sorcerer';
  if (key.includes('brux') || key.includes('warl')) return 'warlock';
  return null;
}

export function LevelUpModal({ open, hero, onChooseStat, onClose }: LevelUpModalProps) {
  const hpBoost = 4 + Math.max(1, statMod(hero.stats.CON));
  const nextLevel = hero.level + 1;
  const classId = resolveHeroSrdClassId(hero);
  const srdClass = classId ? SRD_CLASSES.find((c) => c.id === classId) || null : null;
  const srdAbilities = {
    STR: hero.stats.FOR,
    DEX: hero.stats.DES,
    CON: hero.stats.CON,
    INT: hero.stats.INT,
    WIS: hero.stats.SAB,
    CHA: hero.stats.CAR,
  };
  const currentClasses = classId ? { [classId]: hero.level } : {};
  const eligibleMulticlass = SRD_CLASSES.filter(
    (c) => c.id !== classId && canMulticlassInto(currentClasses, c.id, srdAbilities).allowed,
  ).slice(0, 5);

  return (
    <Modal open={open} onClose={onClose} title="★ Subida de Nível!" maxWidthClass="max-w-md">
      <div className="flex flex-col gap-4 p-5 text-center">
        <p className="font-display text-xl text-[var(--border-brass-bright)]">
          {hero.name} → Nível {nextLevel}
        </p>
        <p className="text-sm text-[var(--text-sub)]">
          Sua bravura rendeu <strong>+{hpBoost} PV máximos</strong> e cura imediata! Escolha qual
          atributo receberá <strong>+1 ponto</strong>:
        </p>

        {nextLevel === 3 && srdClass && (
          <div className="rounded-md border border-[#cfa246] bg-[#2a1c0d] p-2.5 text-left text-[11px] text-[#f4e8ce]">
            <strong className="font-heading block text-[10px] uppercase tracking-wider text-[#f2c96b]">
              Subclasse SRD 5.2 Desbloqueada (Nv. 3)
            </strong>
            <span>
              <strong>{srdClass.subclass.namePt}</strong> ({srdClass.subclass.nameEn})
            </span>
            {srdClass.subclass.featuresByLevel[3]?.length > 0 && (
              <p className="mt-0.5 text-[10px] text-[#cbb48c]">
                Recursos: {srdClass.subclass.featuresByLevel[3].join(', ')}.
              </p>
            )}
          </div>
        )}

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

        {eligibleMulticlass.length > 0 && (
          <p className="border-t border-[var(--border-faint)] pt-2 text-[10px] text-[var(--text-faint)]">
            <strong className="font-heading uppercase text-[var(--border-brass-bright)]">
              Multiclasse SRD 5.2 Elegível:{' '}
            </strong>
            {eligibleMulticlass.map((c) => c.namePt).join(' • ')}
          </p>
        )}
      </div>
    </Modal>
  );
}
