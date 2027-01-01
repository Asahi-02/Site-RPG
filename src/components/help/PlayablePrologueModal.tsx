import { useState } from 'react';
import { rollDie } from '../../data/rules';
import { Modal } from '../ui/Modal';

interface PlayablePrologueModalProps {
  open: boolean;
  onComplete: () => void;
  onClose: () => void;
}

const STEPS = [
  {
    title: 'Passo 1 — Explorar o Acampamento',
    story:
      'Você desperta próximo às muralhas de Valedor. Um brilho metálico surge sob um carvalho antigo.',
    choice: 'Investigar o brilho (PER +2)',
    lesson: 'Dica: Escreva ações livres ou use os botões rápidos no rodapé.',
  },
  {
    title: 'Passo 2 — Equipar Sua Arma',
    story:
      'Você encontra uma Adaga de Guarda bem afiada. Equipá-la aumenta seu bônus de ataque e o dado de dano.',
    choice: 'Equipar Adaga de Guarda',
    lesson: 'Dica: No jogo, arraste itens da Mochila para os slots ou clique em Equipar.',
  },
  {
    title: 'Passo 3 — Rolar o D20 e Atacar no Tabuleiro',
    story:
      'Um Goblin batedor salta da mata! Posicione-se para flanquear e role o D20 contra a CA 11 dele.',
    choice: 'Rolar D20 e Golpear!',
    lesson: 'Dica: Ataques somam D20 + Atributo + Arma + Proficiência + Flanqueio.',
  },
];

export function PlayablePrologueModal({ open, onComplete, onClose }: PlayablePrologueModalProps) {
  const [step, setStep] = useState(0);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const cur = STEPS[step];

  const handleAction = () => {
    if (step === 2) {
      const r = Math.max(12, rollDie('d20'));
      setLastRoll(r);
      setFinished(true);
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <Modal open={open} onClose={onClose} title="Prólogo Jogável — O Teste do Novato" maxWidthClass="max-w-lg">
      <div className="flex flex-col gap-4 p-5">
        {!finished ? (
          <>
            <div className="flex gap-1">
              {STEPS.map((st, idx) => (
                <div
                  key={st.title}
                  className={`h-1.5 flex-1 rounded-full ${
                    idx <= step ? 'bg-[var(--gold-primary)]' : 'bg-[var(--bg-inset)]'
                  }`}
                />
              ))}
            </div>
            <h3 className="font-heading text-base font-bold text-[var(--border-brass-bright)]">
              {cur.title}
            </h3>
            <p className="text-sm text-[var(--text-ink)]">{cur.story}</p>
            <p className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs italic text-[var(--text-sub)]">
              {cur.lesson}
            </p>
            <button
              type="button"
              onClick={handleAction}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-2.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              {cur.choice} →
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="font-display text-4xl text-amber-300">D20: {lastRoll}</span>
            <h3 className="font-heading text-base font-bold text-emerald-300">
              Sucesso! Goblin derrotado (+25 XP)
            </h3>
            <p className="text-xs text-[var(--text-sub)]">
              Você dominou exploração, equipamento, mapa tático e rolagem D20! Está pronto para
              escrever sua própria lenda.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setFinished(false);
                onComplete();
              }}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-5 py-2 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              Começar Minha Aventura →
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
