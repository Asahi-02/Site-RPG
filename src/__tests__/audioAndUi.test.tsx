import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RichNarration } from '../components/RichNarration';
import { Modal } from '../components/ui/Modal';
import { getAudioContext, resetAudioContextForTest } from '../engine/audio';

describe('Áudio Singleton, Markdown Seguro e Acessibilidade de Modais', () => {
  it('reutiliza uma única instância singleton de AudioContext e chama resume quando suspenso', () => {
    resetAudioContextForTest();
    const resumeSpy = vi.fn().mockResolvedValue(undefined);
    let createdCount = 0;

    class MockAudioContext {
      state = 'suspended';
      sampleRate = 44100;
      currentTime = 0;
      resume = resumeSpy;
      constructor() {
        createdCount += 1;
      }
    }

    vi.stubGlobal('AudioContext', MockAudioContext);
    const ctx1 = getAudioContext();
    const ctx2 = getAudioContext();
    expect(ctx1).toBe(ctx2);
    expect(createdCount).toBe(1);
    expect(resumeSpy).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });

  it('renderiza Markdown básico com segurança sem dangerouslySetInnerHTML', () => {
    const { container } = render(
      <RichNarration text='Você vê **o Dragão** e *uma sombra*. "Pare aí!"' />,
    );
    expect(container.querySelector('strong')?.textContent).toBe('o Dragão');
    expect(container.querySelector('em')?.textContent).toBe('uma sombra');
    expect(screen.getByText('"Pare aí!"')).toBeInTheDocument();
  });

  it('fecha o Modal ao pressionar Escape e expõe role="dialog" e aria-labelledby', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Título de Teste">
        <button type="button">Botão Interno</button>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
