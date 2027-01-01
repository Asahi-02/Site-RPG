import { useState } from 'react';
import { DiceEmblem, ScrollEmblem, SwordsEmblem } from './icons/UiEmblems';
import { Modal } from './ui/Modal';

interface OnboardingModalProps {
  open: boolean;
  onFinish: () => void;
}

const STEPS = [
  {
    title: '1. Pergaminho & Ações Livres',
    icon: ScrollEmblem,
    text: 'Escreva livremente o que seu herói faz no pergaminho (ou use os atalhos rápidos e o microfone). O Mestre narra o desfecho, cria missões, revela NPCs e atualiza o clima e a hora do dia.',
  },
  {
    title: '2. Dado D20 & Poliedros 3D',
    icon: DiceEmblem,
    text: 'Quando um desafio surge, a Câmara 3D exibe o dado (D4 a D20) com modificadores detalhados, Vantagem/Desvantagem, gesto de arrastar para arremessar e barra visual da meta (CD).',
  },
  {
    title: '3. Inventário & Oráculo IA',
    icon: SwordsEmblem,
    text: 'Equipe seus 8 espaços clicando ou arrastando itens da mochila (12 espaços protegidos contra perda), visite o Mercador e, se desejar, conecte sua chave Gemini ou proxy no botão Oráculo IA.',
  },
];

export function OnboardingModal({ open, onFinish }: OnboardingModalProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  return (
    <Modal open={open} onClose={onFinish} title="Guia Rápido — Crônicas D20" maxWidthClass="max-w-md">
      <div className="flex flex-col gap-4 p-5 text-center">
        <div className="flex justify-center text-[var(--border-brass-bright)]">
          <current.icon size={40} />
        </div>
        <h3 className="font-heading text-base font-bold text-[var(--border-brass-bright)]">
          {current.title}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--text-sub)]">{current.text}</p>
        <div className="flex justify-center gap-1.5">
          {STEPS.map((s, idx) => (
            <span
              key={s.title}
              className={`h-1.5 rounded-full transition-all ${
                idx === step ? 'w-6 bg-[var(--border-brass-bright)]' : 'w-2 bg-[var(--border-faint)]'
              }`}
            />
          ))}
        </div>
        <div className="flex justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onFinish}
            className="font-heading cursor-pointer rounded px-3 py-1.5 text-xs uppercase text-[var(--text-sub)] hover:text-[var(--text-ink)]"
          >
            Pular Guia
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              Próximo →
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="font-heading cursor-pointer rounded border border-[var(--border-brass-bright)] bg-[var(--gold-primary)] px-4 py-1.5 text-xs font-bold uppercase text-[var(--gold-ink)]"
            >
              Começar Aventura!
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
