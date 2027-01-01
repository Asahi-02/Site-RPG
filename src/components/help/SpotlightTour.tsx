import { useEffect, useState } from 'react';

interface SpotlightTourProps {
  open: boolean;
  onFinish: () => void;
}

const TOUR_STEPS = [
  { title: 'Passo 1 de 7 — Modos Contextuais', desc: 'Alterne no topo entre Exploração, Batalha Tática, Acampamento e Cidade.' },
  { title: 'Passo 2 de 7 — Pergaminho & Mestre', desc: 'Escreva ações livres ou clique nas sugestões e escolhas com preview de teste.' },
  { title: 'Passo 3 de 7 — Action Dock Inferior', desc: 'Acesso rápido às habilidades (1–6), poções, acampamento, cidade e Dado D20.' },
  { title: 'Passo 4 de 7 — Tabuleiro Tático', desc: 'Ao entrar em combate, mova seu token, use cobertura, flanqueie e detone barris!' },
  { title: 'Passo 5 de 7 — Árvore de Classe', desc: 'Planeje sua build desde o Nv.1 e desbloqueie 2 subclasses exclusivas.' },
  { title: 'Passo 6 de 7 — Cofre de Dados', desc: 'Conclua os 7 cenários para desbloquear todas as skins de dados 3D.' },
  { title: 'Passo 7 de 7 — Menu de Pausa (ESC)', desc: 'Salve, exporte, consulte o Manual do Aventureiro ou abra a Paleta Ctrl+K!' },
];

export function SpotlightTour({ open, onFinish }: SpotlightTourProps) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIdx(0);
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onFinish]);
  if (!open) return null;
  const cur = TOUR_STEPS[idx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tour Guiado"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div className="ornate-frame flex w-full max-w-md flex-col gap-3 rounded-lg bg-[var(--bg-leather)] p-5 shadow-2xl">
        <span className="font-heading text-[10px] font-bold tracking-widest uppercase text-[var(--border-brass-bright)]">
          ✦ Holofote Interativo ✦
        </span>
        <h3 className="font-heading text-base font-bold text-[var(--text-ink)]">{cur.title}</h3>
        <p className="text-sm text-[var(--text-sub)]">{cur.desc}</p>
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => {
              setIdx(0);
              onFinish();
            }}
            className="font-heading cursor-pointer text-[11px] text-[var(--text-faint)] underline"
          >
            Pular Tour
          </button>
          <div className="flex gap-2">
            {idx > 0 && (
              <button
                type="button"
                onClick={() => setIdx((i) => i - 1)}
                className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs uppercase text-[var(--text-sub)]"
              >
                Voltar
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (idx < TOUR_STEPS.length - 1) setIdx((i) => i + 1);
                else {
                  setIdx(0);
                  onFinish();
                }
              }}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              {idx < TOUR_STEPS.length - 1 ? 'Próximo →' : 'Concluir Tour'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
