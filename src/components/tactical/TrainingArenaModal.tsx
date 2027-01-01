import { useState } from 'react';
import { HERO_PRESETS } from '../../data/presets';
import { createTacticalBattle } from '../../engine/tacticalEngine';
import type { ArenaBiome, TacticalState } from '../../types/expansion';
import type { Enemy, Hero } from '../../types/rpg';
import { createCampaignState } from '../../data/presets';
import { generateId } from '../../utils/id';
import { Modal } from '../ui/Modal';
import { TacticalArena } from './TacticalArena';

interface TrainingArenaModalProps {
  open: boolean;
  hero?: Hero;
  onClose: () => void;
}

const DUMMY_ENEMIES: Array<{ label: string; enemy: Enemy; biome: ArenaBiome }> = [
  {
    label: 'Bandido da Estrada',
    biome: 'road',
    enemy: {
      id: 'tr_bandit',
      name: 'Bandido da Estrada',
      hp: 16,
      maxHp: 16,
      ac: 12,
      intent: 'Golpe de espada curta',
      damageDice: 'd6',
      atkBonus: 2,
      xpReward: 0,
      goldReward: 0,
    },
  },
  {
    label: 'Golem de Pedra (Bruto)',
    biome: 'citadel',
    enemy: {
      id: 'tr_golem',
      name: 'Golem de Pedra',
      hp: 26,
      maxHp: 26,
      ac: 14,
      intent: 'Punho sísmico',
      damageDice: 'd8',
      atkBonus: 3,
      xpReward: 0,
      goldReward: 0,
    },
  },
  {
    label: 'Wyrm de Treino (Chefe)',
    biome: 'lava',
    enemy: {
      id: 'tr_wyrm',
      name: 'Simulacro de Ignis',
      hp: 34,
      maxHp: 34,
      ac: 15,
      intent: 'Sopro de brasas',
      damageDice: 'd12',
      atkBonus: 4,
      xpReward: 0,
      goldReward: 0,
    },
  },
];

export function TrainingArenaModal({ open, hero, onClose }: TrainingArenaModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [log, setLog] = useState<string>('Escolha um oponente e teste combos, cobertura e magias sem risco!');
  const [battle, setBattle] = useState<TacticalState>(() => {
    const baseHero = hero || createCampaignState('general', HERO_PRESETS[0]).hero;
    const preset = DUMMY_ENEMIES[0];
    return createTacticalBattle(baseHero, { ...preset.enemy, id: generateId() }, preset.biome);
  });

  const resetBattle = (idx: number) => {
    setSelectedIdx(idx);
    const baseHero = hero || createCampaignState('general', HERO_PRESETS[0]).hero;
    const preset = DUMMY_ENEMIES[idx];
    setBattle(createTacticalBattle(baseHero, { ...preset.enemy, id: generateId() }, preset.biome));
    setLog(`Simulação iniciada contra ${preset.label}.`);
  };

  return (
    <Modal open={open} onClose={onClose} title="⚔ Arena de Treino — Simulador Tático" maxWidthClass="max-w-5xl">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {DUMMY_ENEMIES.map((en, idx) => (
              <button
                key={en.label}
                type="button"
                onClick={() => resetBattle(idx)}
                className={`font-heading cursor-pointer rounded border px-3 py-1 text-[10.5px] font-bold uppercase ${
                  selectedIdx === idx
                    ? 'border-[var(--border-brass-bright)] bg-[var(--gold-primary)] text-[var(--gold-ink)]'
                    : 'border-[var(--border-brass)] bg-[var(--bg-inset)] text-[var(--text-sub)]'
                }`}
              >
                {en.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => resetBattle(selectedIdx)}
            className="font-heading cursor-pointer rounded border border-[var(--border-brass)] bg-[var(--bg-inset)] px-3 py-1 text-[10px] uppercase text-[var(--border-brass-bright)]"
          >
            ↻ Reiniciar Simulação
          </button>
        </div>

        <div className="min-w-0 max-w-full overflow-x-auto">
          <TacticalArena
            battle={battle}
            heroArchetype={hero?.archetype}
            combatViewMode="tactical"
            onChangeViewMode={() => undefined}
            onUpdateBattle={(next, msg) => {
              setBattle(next);
              if (msg) setLog(msg);
            }}
            onBattleEnd={(_, summary) => setLog(summary)}
          />
        </div>

        <div className="rounded border border-[var(--border-faint)] bg-[var(--bg-inset)] px-3 py-2 text-xs italic text-[var(--text-sub)]">
          {log}
        </div>
      </div>
    </Modal>
  );
}
