import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SrdCompendiumModal } from '../components/srd52/SrdCompendiumModal';
import { SRD_52_LICENSE_ATTRIBUTION } from '../data/srd52/types';

describe('SrdCompendiumModal UI', () => {
  it('renders spells search, switches to bestiary and shows exact CC-BY-4.0 license', () => {
    const onSpawn = vi.fn();
    const onCast = vi.fn();
    render(
      <SrdCompendiumModal
        open={true}
        onClose={() => {}}
        onSpawnMonster={onSpawn}
        onCastSpell={onCast}
      />,
    );

    expect(screen.getByText(/Compêndio Oficial D&D 5.5/i)).toBeInTheDocument();
    expect(screen.getByText(SRD_52_LICENSE_ATTRIBUTION)).toBeInTheDocument();

    const search = screen.getByPlaceholderText(/Buscar no SRD 5.2/i);
    fireEvent.change(search, { target: { value: 'Fireball' } });
    expect(screen.getByText('Bola de Fogo')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Conjurar/i })[0]);
    expect(onCast).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Bestiário/i }));
    fireEvent.change(search, { target: { value: 'Knight' } });
    expect(screen.getByText('Knight')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Iniciar Encontro/i })[0]);
    expect(onSpawn).toHaveBeenCalledTimes(1);
  });
});
