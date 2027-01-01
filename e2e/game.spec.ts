import { expect, test } from '@playwright/test';

test.describe('Crônicas D20 — Fluxo Completo E2E (D&D 5.5e)', () => {
  test('Criação Livre (Passo 1) -> F5 Draft -> Point Buy -> Batalha Tática -> F5 -> ESC Cascade -> Árvore Confirmar', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText(/CRIAÇÃO DE PERSONAGEM/i)).toBeVisible();
    expect(await page.locator('img').count()).toBeGreaterThanOrEqual(6);

    // Wizard starts on Step 1 (LUCAS-01) -> advance to Step 2 (Point Buy lives on Step 2)
    await page.getByRole('button', { name: /Avançar/i }).click();

    // Verify Point Buy is strictly non-negative and shows remaining budget
    const pbText = await page.getByTestId('point-buy-remaining').textContent();
    expect(pbText).toMatch(/\d+ \/ 27 PONTOS RESTANTES/);
    expect(pbText).not.toContain('-');

    // F5 mid-wizard preserves step & Point Buy (DIEGO-02)
    await page.reload();
    await expect(page.getByTestId('point-buy-remaining')).toBeVisible();

    // Step 2 -> Step 3 -> Step 4 -> Start Adventure
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Iniciar Aventura/i }).click();

    // Exploration mode loaded
    await expect(page.getByText(/O Mestre Narra/i)).toBeVisible();

    // Switch to Tactical Battle mode
    await page.getByRole('button', { name: /Batalha/i }).first().click();
    await expect(page.getByText(/Encerrar Turno/i)).toBeVisible();

    // Prepare Rajada de Flechas (Patrulheiro kit!) -> confirm bar -> ESC cancels without opening Pause (DIEGO-05)
    await page.getByTitle(/Rajada de Flechas/i).click();
    await expect(page.getByText(/PREPARADO: Rajada de Flechas/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText(/PREPARADO: Rajada de Flechas/i)).not.toBeVisible();

    // Prepare again -> LANÇAR AGORA
    await page.getByTitle(/Rajada de Flechas/i).click();
    await page.getByRole('button', { name: /LANÇAR AGORA/i }).click();

    // F5 mid-tactical-combat auto-resumes with arena intact (DIEGO-01)
    await page.reload();
    await expect(page.getByText(/Encerrar Turno/i)).toBeVisible();

    // Open Skill Tree modal/tab -> allocate node -> Confirm
    await page.getByRole('button', { name: /Árvore/i }).first().click();
    await expect(page.getByText(/RAMIFICAÇÕES DE CLASSE/i)).toBeVisible();
    await page.getByRole('button', { name: /Olho de Caçador 0\/3/i }).click();
    await page.getByRole('button', { name: /Confirmar/i }).click();

    // Mobile viewport horizontal overflow check (DIEGO-06 / DIEGO-07)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
