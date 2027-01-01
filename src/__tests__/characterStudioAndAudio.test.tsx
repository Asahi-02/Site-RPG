import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ClassTreePanel } from '../components/ClassTreePanel';
import { DEFAULT_APPEARANCE } from '../components/character/CharacterAvatarRenderer';
import { CharacterStudio } from '../components/character/CharacterStudio';
import { DiceVaultModal } from '../components/meta/DiceVaultModal';
import { setAdaptiveAudioConfig, switchAdaptiveMusic } from '../engine/adaptiveAudio';
import { createDefaultMetaProfile } from '../engine/metaProgression';

describe('Estúdio Visual, Class Tree, Cofre de Dados & Áudio Adaptativo', () => {
  it('renderiza CharacterStudio e randomiza aparência', () => {
    const onChange = vi.fn();
    render(
      <CharacterStudio
        appearance={DEFAULT_APPEARANCE}
        heroName="Ayla"
        heroArchetype="Arqueira"
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Aparência Aleatória/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Corpo Inteiro/i })).toBeInTheDocument();
  });

  it('renderiza ClassTreePanel e permite alocar em rascunho e confirmar talento', () => {
    const onConfirm = vi.fn();
    render(
      <ClassTreePanel
        presetId="kaelen"
        heroLevel={1}
        talentPoints={2}
        unlockedTalents={[]}
        currentResource={10}
        maxResource={10}
        gold={50}
        onConfirmBuild={onConfirm}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Olho de Caçador 0\/3/i }));
    expect(screen.getByText(/1 PONTOS RESTANTES/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirmar/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('mostra skins bloqueadas no DiceVaultModal mantendo apenas Obsidiana aberta inicialmente', () => {
    render(
      <DiceVaultModal
        open
        meta={createDefaultMetaProfile()}
        selectedSkin="obsidian"
        onSelectSkin={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Desbloqueadas:/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Obsidiana Clássica/i).length).toBeGreaterThanOrEqual(1);
  });

  it('executa funções de áudio adaptativo com segurança em ambiente headless', () => {
    expect(() => setAdaptiveAudioConfig('quiet', false)).not.toThrow();
    expect(() => switchAdaptiveMusic('exploration', false, 0, true)).not.toThrow();
  });
});
