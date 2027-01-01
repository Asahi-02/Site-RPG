import type { VictorySummaryData } from '../../engine/encounterDirector';
import type { Hero } from '../../types/rpg';
import { CrownEmblem, SwordsEmblem } from '../icons/UiEmblems';
import { Modal } from '../ui/Modal';

interface VictorySummaryModalProps {
  data: VictorySummaryData | null;
  hero: Hero;
  onEquipItem?: (itemId: string) => void;
  onOpenLevelUp: () => void;
  onContinue: () => void;
}

export function VictorySummaryModal({
  data,
  hero,
  onEquipItem,
  onOpenLevelUp,
  onContinue,
}: VictorySummaryModalProps) {
  if (!data) return null;
  const xpPct = Math.min(100, Math.round((hero.xp / Math.max(1, hero.nextLevelXp)) * 100));

  return (
    <Modal
      open={Boolean(data)}
      onClose={onContinue}
      title={data.wasBoss ? 'Vitória de Chefe!' : 'Vitória no Combate!'}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-3.5 p-5 text-[var(--text-ink)]">
        <div className="flex items-center justify-center gap-2 text-center">
          {data.wasBoss ? (
            <CrownEmblem size={20} className="text-[#f2c96b]" />
          ) : (
            <SwordsEmblem size={18} className="text-[#f2c96b]" />
          )}
          <h3 className="font-display text-xl text-[var(--border-brass-bright)]">
            {data.enemyName} Derrotado
          </h3>
        </div>

        {/* Barra de XP animada */}
        <div className="rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-heading font-bold uppercase text-amber-300">
              +{data.xpGain} XP
            </span>
            <span className="text-[11px] text-[var(--text-sub)]">
              Nível {hero.level} • {hero.xp}/{hero.nextLevelXp} XP
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/55">
            <div
              className="h-full bg-gradient-to-r from-[#b88628] via-[#f2c96b] to-[#fde68a] transition-all duration-700"
              style={{ width: `${data.pendingLevelUps > 0 ? 100 : xpPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
            <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Ouro</span>
            <strong className="font-heading text-sm text-amber-300">+{data.goldGain} PO</strong>
          </div>
          <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2">
            <span className="block text-[9.5px] uppercase text-[var(--text-faint)]">Missões</span>
            <strong className="font-heading text-sm text-emerald-300">
              {data.questsUpdated.length > 0 ? `${data.questsUpdated.length} atualizada(s)` : 'Em curso'}
            </strong>
          </div>
        </div>

        {data.questsUpdated.length > 0 && (
          <div className="rounded border border-emerald-500/45 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-100">
            <strong className="font-heading block text-[10px] uppercase text-emerald-300">
              Progresso de Missão
            </strong>
            <span>{data.questsUpdated.join(' • ')}</span>
          </div>
        )}

        {data.lootItems.length > 0 && (
          <div className="flex flex-col gap-1.5 rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] p-3 text-xs">
            <strong className="font-heading text-[10px] uppercase text-[var(--border-brass-bright)]">
              Espólios Recolhidos
            </strong>
            {data.lootItems.map((it) => (
              <div key={it.id} className="flex items-center justify-between gap-2 rounded bg-[var(--bg-scroll)] px-2.5 py-1.5">
                <span className="font-bold">{it.name}</span>
                {it.slot && onEquipItem && (
                  <button
                    type="button"
                    onClick={() => onEquipItem(it.id)}
                    className="btn-brass font-heading min-h-[34px] cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase"
                  >
                    Equipar direto
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {data.companionReaction && (
          <p className="rounded border border-[var(--border-faint)] bg-black/30 px-3 py-2 text-xs italic text-[var(--text-sub)]">
            {data.companionReaction}
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          {data.pendingLevelUps > 0 && (
            <button
              type="button"
              onClick={onOpenLevelUp}
              className="btn-brass font-heading min-h-[44px] flex-1 cursor-pointer rounded px-4 py-2 text-xs font-bold uppercase"
            >
              Subir de Nível ({data.pendingLevelUps})
            </button>
          )}
          <button
            type="button"
            onClick={onContinue}
            className={`font-heading min-h-[44px] flex-1 cursor-pointer rounded px-4 py-2 text-xs font-bold uppercase ${
              data.pendingLevelUps > 0
                ? 'border border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-ink)]'
                : 'btn-brass'
            }`}
          >
            Voltar à Crônica
          </button>
        </div>
      </div>
    </Modal>
  );
}
