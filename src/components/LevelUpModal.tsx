import { useEffect, useState } from 'react';
import { fmtMod, statMod } from '../data/items';
import { STAT_INFO, STAT_KEYS } from '../data/rules';
import { SRD_CLASSES } from '../data/srd52/classes';
import { canMulticlassInto, type SrdClassId } from '../data/srd52/progression';
import type { Hero, StatKey } from '../types/rpg';
import { Modal } from './ui/Modal';

interface LevelUpModalProps {
  open: boolean;
  hero: Hero;
  onChooseStat: (stat: StatKey, multiclassId?: string) => void;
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
  const [selectedStat, setSelectedStat] = useState<StatKey>('FOR');
  const [selectedMulticlass, setSelectedMulticlass] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSubmitting(false);
      setSelectedMulticlass('');
      const best = [...STAT_KEYS].sort((a, b) => hero.stats[b] - hero.stats[a])[0] || 'FOR';
      setSelectedStat(best);
    }
  }, [open, hero.level, hero.pendingLevelUps, hero.stats]);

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
  const currentClasses: Record<string, number> = {
    ...(hero.multiclassLevels || {}),
    ...(classId ? { [classId]: (hero.multiclassLevels?.[classId] || hero.level) } : {}),
  };
  const eligibleMulticlass = SRD_CLASSES.filter(
    (c) => c.id !== classId && canMulticlassInto(currentClasses, c.id, srdAbilities).allowed,
  );
  const canConfirm = open && hero.pendingLevelUps > 0 && !submitting;

  const handleConfirm = () => {
    if (!canConfirm) return;
    setSubmitting(true);
    onChooseStat(selectedStat, selectedMulticlass || undefined);
    if (hero.pendingLevelUps <= 1) onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Subida de Nível!" maxWidthClass="max-w-lg">
      <div className="flex flex-col gap-4 p-5 text-center">
        <div>
          <p className="font-display text-xl text-[var(--border-brass-bright)]">
            {hero.name} • Nível {hero.level} → {nextLevel}
          </p>
          <p className="mt-1 text-xs text-[var(--text-sub)]">
            Restante(s) para evoluir: <strong>{hero.pendingLevelUps}</strong>
          </p>
        </div>

        {/* Prévia comparativa Nv. X -> Nv. X+1 */}
        <div className="grid grid-cols-3 gap-2 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-2.5 text-[11px]">
          <div>
            <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">PV Máximos</span>
            <strong className="font-heading text-emerald-300">
              {hero.maxHp} → {hero.maxHp + hpBoost}
            </strong>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Talentos</span>
            <strong className="font-heading text-amber-300">
              {hero.talentPoints || 0} → {(hero.talentPoints || 0) + 1} (+1)
            </strong>
          </div>
          <div>
            <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">{selectedStat}</span>
            <strong className="font-heading text-[var(--text-ink)]">
              {hero.stats[selectedStat]} → {Math.min(20, hero.stats[selectedStat] + 1)}
            </strong>
          </div>
        </div>

        {nextLevel === 3 && srdClass && !selectedMulticlass && (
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

        <div className="text-left">
          <span className="font-heading mb-1.5 block text-[10px] font-bold uppercase text-[var(--border-brass-bright)]">
            1. Escolha +1 em um Atributo:
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {STAT_KEYS.map((stat) => {
              const selected = selectedStat === stat;
              return (
                <button
                  key={stat}
                  type="button"
                  onClick={() => setSelectedStat(stat)}
                  className={`flex min-h-[44px] cursor-pointer flex-col items-center gap-0.5 rounded-md border px-2 py-2 transition ${
                    selected
                      ? 'border-[var(--border-brass-bright)] bg-[var(--bg-scroll-card)] ring-2 ring-[#f2c96b]/60'
                      : 'border-[var(--border-brass)] bg-[var(--bg-inset)] hover:border-[var(--border-brass-bright)]'
                  }`}
                >
                  <span className="font-heading text-xs font-bold text-[var(--border-brass-bright)]">
                    {STAT_INFO[stat].name}
                  </span>
                  <span className="font-heading text-sm font-bold text-[var(--text-ink)]">
                    {hero.stats[stat]} → {Math.min(20, hero.stats[stat] + 1)}
                  </span>
                  <span className="text-[10px] text-[var(--text-faint)]">
                    ({fmtMod(statMod(Math.min(20, hero.stats[stat] + 1)))})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Seleção real e clicável de Multiclasse SRD 5.2 (MARINA-01) */}
        <div className="border-t border-[var(--border-faint)] pt-3 text-left">
          <span className="font-heading mb-1.5 block text-[10px] font-bold uppercase text-[var(--border-brass-bright)]">
            2. Progressão de Classe (Multiclasse SRD 5.2 Elegível):
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedMulticlass('')}
              className={`font-heading min-h-[36px] cursor-pointer rounded border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                selectedMulticlass === ''
                  ? 'btn-brass'
                  : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
              }`}
            >
              Continuar ({srdClass?.namePt || hero.archetype})
            </button>
            {eligibleMulticlass.map((c) => {
              const active = selectedMulticlass === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedMulticlass(c.id)}
                  className={`font-heading min-h-[36px] cursor-pointer rounded border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                    active
                      ? 'btn-brass'
                      : 'border-[var(--border-brass)]/60 bg-[var(--bg-inset)] text-[var(--text-ink)] hover:border-[var(--border-brass-bright)]'
                  }`}
                >
                  + {c.namePt}
                </button>
              );
            })}
            {eligibleMulticlass.length === 0 && (
              <span className="text-[10.5px] italic text-[var(--text-faint)]">
                Nenhuma multiclasse adicional atende aos requisitos 13+ atualmente.
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={handleConfirm}
          className="btn-brass font-heading min-h-[44px] w-full cursor-pointer rounded px-4 py-2 text-xs font-bold uppercase disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting
            ? 'Aplicando Evolução...'
            : `Confirmar Nível ${nextLevel} (+1 ${selectedStat}${selectedMulticlass ? ` • +1 ${SRD_CLASSES.find((c) => c.id === selectedMulticlass)?.namePt || selectedMulticlass}` : ''})`}
        </button>
      </div>
    </Modal>
  );
}
