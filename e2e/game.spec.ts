import { expect, test } from '@playwright/test';

test.describe('Crônicas D20 — Fluxo Completo E2E (D&D 5.5e)', () => {
  test('Criação Livre -> Point Buy -> Batalha Tática -> Mãos Flamejantes LANÇAR AGORA -> Árvore Confirmar', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByText(/CRIAÇÃO DE PERSONAGEM/i)).toBeVisible();
    expect(await page.locator('img').count()).toBeGreaterThanOrEqual(6);

    // Verify Point Buy is strictly non-negative and shows remaining budget
    const pbText = await page.getByTestId('point-buy-remaining').textContent();
    expect(pbText).toMatch(/\d+ \/ 27 PONTOS RESTANTES/);
    expect(pbText).not.toContain('-');

    // Step 2 -> 3 -> 4 -> Start Adventure
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Iniciar Aventura/i }).click();

    // Exploration mode loaded
    await expect(page.getByText(/O Mestre Narra/i)).toBeVisible();

    // Switch to Tactical Battle mode
    await page.getByRole('button', { name: /Batalha/i }).first().click();
    await expect(page.getByText(/Encerrar Turno/i)).toBeVisible();

    // Prepare Mãos Flamejantes -> confirm bar -> LANÇAR AGORA
    await page.getByTitle(/Mãos Flamejantes/i).click();
    await expect(page.getByText(/PREPARADO: Mãos Flamejantes/i)).toBeVisible();
    await page.getByRole('button', { name: /LANÇAR AGORA/i }).click();

    // Open Skill Tree tab -> allocate node -> Confirm
    await page.getByRole('button', { name: /Árvore/i }).first().click();
    await expect(page.getByText(/RAMIFICAÇÕES DE CLASSE/i)).toBeVisible();
    await page.getByRole('button', { name: /Olho de Caçador 0\/3/i }).click();
    await page.getByRole('button', { name: /Confirmar/i }).click();

    expect(errors).toEqual([]);
  });
});
