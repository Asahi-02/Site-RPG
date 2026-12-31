import { useMemo, useState } from 'react';
import { GLOSSARY_TERMS, MANUAL_SECTIONS } from '../../data/achievements';
import { Modal } from '../ui/Modal';

interface AdventurerManualModalProps {
  open: boolean;
  onClose: () => void;
  onOpenPrologue?: () => void;
  onOpenTour?: () => void;
}

const SHORTCUTS = [
  { key: 'Ctrl + Enter', action: 'Enviar ação do pergaminho' },
  { key: 'Ctrl + K', action: 'Abrir Paleta de Comandos' },
  { key: 'ESC', action: 'Abrir Grimório Central / Pausa' },
  { key: 'R', action: 'Rolar D20 rápido' },
  { key: 'M', action: 'Abrir Mapa-Múndi' },
  { key: 'I', action: 'Focar Inventário' },
  { key: '1 – 6', action: 'Acionar habilidade da Action Dock' },
  { key: 'Shift + /', action: 'Abrir esta lista de atalhos' },
  { key: 'Shift + P', action: 'Modo Foto na Arena Tática' },
];

export function AdventurerManualModal({
  open,
  onClose,
  onOpenPrologue,
  onOpenTour,
}: AdventurerManualModalProps) {
  const [tab, setTab] = useState<'manual' | 'simulator' | 'glossary' | 'shortcuts'>('manual');
  const [simStat, setSimStat] = useState(3);
  const [simProf, setSimProf] = useState(2);
  const [simWeapon, setSimWeapon] = useState(1);
  const [simAdv, setSimAdv] = useState(false);
  const [simDc, setSimDc] = useState(14);

  const chancePct = useMemo(() => {
    const bonus = simStat + simProf + simWeapon;
    const needed = simDc - bonus;
    const singleProb = Math.max(0.05, Math.min(0.95, (21 - needed) / 20));
    const finalProb = simAdv ? 1 - (1 - singleProb) * (1 - singleProb) : singleProb;
    return Math.round(finalProb * 100);
  }, [simStat, simProf, simWeapon, simAdv, simDc]);

  return (
    <Modal open={open} onClose={onClose} title="📘 Manual do Aventureiro & Central de Ajuda" maxWidthClass="max-w-3xl">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-faint)] pb-2.5">
          {[
            { id: 'manual' as const, label: 'Enciclopédia' },
            { id: 'simulator' as const, label: 'Simulador D20' },
            { id: 'glossary' as const, label: 'Glossário' },
            { id: 'shortcuts' as const, label: 'Atalhos (Shift+/)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`font-heading cursor-pointer rounded px-3 py-1.5 text-[10.5px] font-bold uppercase ${
                tab === t.id
                  ? 'bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                  : 'border border-[var(--border-faint)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'manual' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.entries(MANUAL_SECTIONS).map(([id, sec]) => (
                <article
                  key={id}
                  className="rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] p-3"
                >
                  <h4 className="font-heading text-xs font-bold text-[var(--border-brass-bright)]">
                    {sec.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-sub)]">
                    {sec.body}
                  </p>
                </article>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {onOpenPrologue && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrologue();
                  }}
                  className="font-heading cursor-pointer rounded border border-emerald-500/60 bg-emerald-950/40 px-3 py-1.5 text-xs font-bold uppercase text-emerald-200"
                >
                  🎓 Reabrir Prólogo Jogável
                </button>
              )}
              {onOpenTour && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTour();
                  }}
                  className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-bold uppercase text-[var(--border-brass-bright)]"
                >
                  ✦ Reabrir Tour Guiado
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'simulator' && (
          <div className="flex flex-col gap-3 rounded-md border border-[var(--border-brass)] bg-[var(--bg-inset)] p-4">
            <p className="text-xs text-[var(--text-sub)]">
              Teste na hora como seus bônus alteram a probabilidade real de vencer uma Classe de Dificuldade (CD):
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <label className="flex flex-col gap-1">
                <span>Atributo: +{simStat}</span>
                <input type="range" min="-1" max="5" value={simStat} onChange={(e) => setSimStat(Number(e.target.value))} />
              </label>
              <label className="flex flex-col gap-1">
                <span>Proficiência: +{simProf}</span>
                <input type="range" min="0" max="4" value={simProf} onChange={(e) => setSimProf(Number(e.target.value))} />
              </label>
              <label className="flex flex-col gap-1">
                <span>Arma/Bônus: +{simWeapon}</span>
                <input type="range" min="0" max="4" value={simWeapon} onChange={(e) => setSimWeapon(Number(e.target.value))} />
              </label>
              <label className="flex flex-col gap-1">
                <span>CD Alvo: {simDc}</span>
                <input type="range" min="6" max="24" value={simDc} onChange={(e) => setSimDc(Number(e.target.value))} />
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-ink)]">
              <input type="checkbox" checked={simAdv} onChange={(e) => setSimAdv(e.target.checked)} className="accent-[var(--gold-primary)]" />
              Rolar com Vantagem (2d20 pega maior)
            </label>
            <div className="rounded border border-[var(--border-brass-bright)] bg-[var(--bg-scroll)] p-3 text-center">
              <span className="font-heading text-xs uppercase text-[var(--text-sub)]">
                Chance de Sucesso (Bônus Total +{simStat + simProf + simWeapon} vs CD {simDc})
              </span>
              <strong className="font-display block text-3xl text-emerald-300">{chancePct}%</strong>
            </div>
          </div>
        )}

        {tab === 'glossary' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {Object.entries(GLOSSARY_TERMS).map(([term, def]) => (
              <div key={term} className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] p-2.5 text-xs">
                <strong className="font-heading text-[var(--border-brass-bright)]">{term}</strong>
                <p className="mt-0.5 text-[var(--text-sub)]">{def}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'shortcuts' && (
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {SHORTCUTS.map((sc) => (
              <div key={sc.key} className="flex items-center justify-between rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs">
                <kbd className="font-heading rounded border border-[var(--border-brass)] bg-[var(--bg-scroll)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--border-brass-bright)]">
                  {sc.key}
                </kbd>
                <span className="text-[var(--text-sub)]">{sc.action}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
