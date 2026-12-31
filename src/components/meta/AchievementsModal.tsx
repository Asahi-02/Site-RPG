import { useRef, useState } from 'react';
import { ACHIEVEMENTS_CATALOG, CHANGELOG_ENTRIES } from '../../data/achievements';
import { ENDING_DESCRIPTIONS } from '../../data/worldContent';
import { exportFullProfileJson, importFullProfileJson } from '../../engine/metaProgression';
import type { MetaProfile } from '../../types/expansion';
import { Modal } from '../ui/Modal';

interface AchievementsModalProps {
  open: boolean;
  meta: MetaProfile;
  activeTitle?: string;
  onSelectTitle?: (title: string) => void;
  onImportProfile?: (next: MetaProfile) => void;
  onClose: () => void;
}

export function AchievementsModal({
  open,
  meta,
  activeTitle,
  onSelectTitle,
  onImportProfile,
  onClose,
}: AchievementsModalProps) {
  const [tab, setTab] = useState<'ach' | 'hof' | 'stats' | 'endings' | 'about'>('ach');
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const exportProfile = () => {
    const json = exportFullProfileJson(meta);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cronicas-d20-perfil-global.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Perfil global exportado!');
  };

  return (
    <Modal open={open} onClose={onClose} title="🏆 Conquistas, Hall da Fama & Perfil Global" maxWidthClass="max-w-3xl">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-faint)] pb-2">
          {[
            { id: 'ach' as const, label: `Conquistas (${meta.unlockedAchievements.length}/${ACHIEVEMENTS_CATALOG.length})` },
            { id: 'hof' as const, label: `Hall da Fama (${meta.hallOfFame.length})` },
            { id: 'stats' as const, label: 'Estatísticas & Títulos' },
            { id: 'endings' as const, label: 'Finais' },
            { id: 'about' as const, label: 'Diagnóstico & Changelog' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`font-heading cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold uppercase ${
                tab === t.id
                  ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {msg && <p className="text-xs font-bold text-emerald-300">{msg}</p>}

        {tab === 'ach' && (
          <div className="grid max-h-[55vh] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
            {ACHIEVEMENTS_CATALOG.map((ach) => {
              const unlocked = meta.unlockedAchievements.includes(ach.id);
              const cur = Math.min(ach.target, meta.achievementProgress[ach.id] || (unlocked ? ach.target : 0));
              const pct = Math.round((cur / ach.target) * 100);
              return (
                <div
                  key={ach.id}
                  className={`rounded-md border p-2.5 text-xs ${
                    unlocked
                      ? 'border-amber-400 bg-amber-950/30'
                      : 'border-[var(--border-faint)] bg-[var(--bg-inset)] opacity-80'
                  }`}
                >
                  <div className="flex justify-between gap-2">
                    <strong className="font-heading text-[var(--border-brass-bright)]">
                      {unlocked ? '🏆 ' : '○ '}
                      {ach.name}
                    </strong>
                    <span className="text-[10px] text-[var(--text-faint)]">
                      {cur}/{ach.target}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[var(--text-sub)]">{ach.desc}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/50">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'hof' && (
          <div className="flex flex-col gap-2">
            {meta.hallOfFame.length === 0 ? (
              <p className="py-6 text-center text-xs italic text-[var(--text-faint)]">
                Conclua um cenário para eternizar seu herói no Hall da Fama!
              </p>
            ) : (
              meta.hallOfFame.map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-2 text-xs">
                  <div>
                    <strong className="font-heading text-[var(--border-brass-bright)]">
                      {e.heroName} {e.title || ''} (Nv.{e.level})
                    </strong>
                    <span className="block text-[10.5px] text-[var(--text-sub)]">
                      {e.archetype} • {e.scenarioTitle} ({e.difficulty})
                    </span>
                  </div>
                  <span className="font-heading text-[10px] uppercase text-emerald-300">{e.outcome}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'stats' && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'D20 Rolados', val: meta.stats.totalD20Rolled },
                { label: 'Críticos (20)', val: meta.stats.totalCrits },
                { label: 'Falhas (1)', val: meta.stats.totalFumbles },
                { label: 'Inimigos Abatidos', val: meta.stats.enemiesSlain },
                { label: 'Chefes Vencidos', val: meta.stats.bossesDefeated },
                { label: 'Dano Total', val: meta.stats.totalDamageDealt },
                { label: 'Ouro Ganho', val: meta.stats.totalGoldEarned },
                { label: 'Nível da Vila', val: meta.villageLevel },
              ].map((s) => (
                <div key={s.label} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-center">
                  <span className="block text-[10px] text-[var(--text-faint)]">{s.label}</span>
                  <strong className="font-heading text-lg text-[var(--border-brass-bright)]">{s.val}</strong>
                </div>
              ))}
            </div>
            <div>
              <span className="font-heading mb-1 block text-[10.5px] uppercase text-[var(--border-brass-bright)]">
                Títulos Desbloqueados
              </span>
              <div className="flex flex-wrap gap-1.5">
                {meta.unlockedTitles.map((ti) => (
                  <button
                    key={ti}
                    type="button"
                    onClick={() => onSelectTitle?.(ti)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10.5px] ${
                      activeTitle === ti
                        ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] font-bold text-[var(--gold-ink)]'
                        : 'border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                    }`}
                  >
                    {ti}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'endings' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {Object.entries(ENDING_DESCRIPTIONS).map(([key, end]) => {
              const unlocked = meta.unlockedEndings.includes(key);
              return (
                <div
                  key={key}
                  className={`rounded border p-3 text-xs ${
                    unlocked ? 'border-amber-400 bg-amber-950/30' : 'border-[var(--border-faint)] bg-[var(--bg-inset)] opacity-60'
                  }`}
                >
                  <strong className="font-heading text-[var(--border-brass-bright)]">
                    {unlocked ? '✦ ' : '🔒 '}
                    {end.label}
                  </strong>
                  <p className="mt-0.5 text-[11px] text-[var(--text-sub)]">{end.desc}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'about' && (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportProfile}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-3 py-1.5 text-[10.5px] font-bold uppercase text-[var(--gold-ink)]"
              >
                Exportar Perfil Completo
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-[10.5px] uppercase text-[var(--text-ink)]"
              >
                Importar Perfil
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const imported = importFullProfileJson(await f.text());
                  if (imported) {
                    onImportProfile?.(imported);
                    setMsg('Perfil restaurado com sucesso!');
                  } else {
                    setMsg('Arquivo inválido.');
                  }
                  e.target.value = '';
                }}
              />
            </div>
            {CHANGELOG_ENTRIES.map((cl) => (
              <div key={cl.version} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3">
                <strong className="font-heading text-[var(--border-brass-bright)]">
                  {cl.version} • {cl.date}
                </strong>
                <ul className="mt-1 list-inside list-disc space-y-0.5 text-[11px] text-[var(--text-sub)]">
                  {cl.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
