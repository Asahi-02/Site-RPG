import { useState } from 'react';
import { LampEmblem } from '../icons/UiEmblems';

const HINT_COPY: Record<string, { title: string; body: string }> = {
  tactical: {
    title: 'Arena Tática (1ª visita)',
    body: 'Casas azuis mostram movimento. Use pilares para cobertura (+2 CA), flanqueie inimigos para +2 ATQ e fique atento às setas tracejadas de intenção e zonas vermelhas!',
  },
  tree: {
    title: 'Árvore de Classe (1ª visita)',
    body: 'Você pode inspecionar qualquer talento futuro desde o Nível 1. Ao subir de nível, invista seus pontos para liberar uma das 2 subclasses exclusivas.',
  },
  camp: {
    title: 'Acampamento (1ª visita)',
    body: 'Cozinhe buffs antes da vigia noturna, recrute companheiros e pets, guarde itens no baú ou abra o Espelho do Aventureiro para mudar o visual do herói.',
  },
  city: {
    title: 'Cidade & Economia (1ª visita)',
    body: 'Use Carisma para pechinchar descontos, aprimore armas até +3 na forja, jogue Dados do Rei na taverna ou expanda sua mochila até 24 espaços!',
  },
};

export function ContextualHintBanner({
  hintKey,
  dismissedHints,
  onDismiss,
}: {
  hintKey: keyof typeof HINT_COPY;
  dismissedHints: string[];
  onDismiss: (key: string) => void;
}) {
  if (dismissedHints.includes(hintKey)) return null;
  const info = HINT_COPY[hintKey];
  if (!info) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-400/60 bg-amber-950/35 px-3 py-2 text-xs text-amber-100">
      <div className="min-w-0 flex-1">
        <strong className="font-heading mr-1.5 inline-flex items-center gap-1 text-[10.5px] uppercase text-amber-300">
          <LampEmblem size={12} className="shrink-0 text-amber-300" />
          {info.title}:
        </strong>
        <span>{info.body}</span>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(hintKey)}
        className="font-heading shrink-0 cursor-pointer rounded border border-amber-400/60 bg-black/30 px-2 py-0.5 text-[10px] uppercase text-amber-200"
      >
        Não mostrar novamente
      </button>
    </div>
  );
}

export function FirstStepsChecklist({
  checklist,
}: {
  checklist: Record<string, boolean>;
}) {
  const [open, setOpen] = useState(false);
  const items = [
    { key: 'createHero', label: 'Criar ou iniciar com um herói' },
    { key: 'firstRoll', label: 'Fazer sua 1ª rolagem D20' },
    { key: 'equipItem', label: 'Equipar ou aprimorar um item' },
    { key: 'winBattle', label: 'Vencer uma batalha tática' },
    { key: 'unlockTalent', label: 'Desbloquear um talento na Árvore' },
  ];
  const doneCount = items.filter((i) => checklist[i.key]).length;
  if (doneCount === items.length) return null;

  return (
    <div className="rounded-md border border-[var(--border-faint)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[10.5px]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="font-heading flex w-full cursor-pointer items-center justify-between font-bold uppercase text-[var(--border-brass-bright)]"
      >
        <span>✦ Primeiros Passos ({doneCount}/{items.length})</span>
        <span>{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="mt-1.5 space-y-0.5 text-[11px]">
          {items.map((it) => (
            <li
              key={it.key}
              className={checklist[it.key] ? 'text-emerald-300 line-through opacity-75' : 'text-[var(--text-sub)]'}
            >
              {checklist[it.key] ? '☑ ' : '☐ '}
              {it.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
