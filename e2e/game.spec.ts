import { expect, test } from '@playwright/test';

test.describe('Crônicas D20 — Fluxo Completo E2E', () => {
  test('Home -> Wizard -> Exploração -> Árvore de Classe -> Batalha Tática -> Acampamento -> Cidade', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByText(/Um Mestre de RPG Tático no Seu Navegador/i)).toBeVisible();

    // Wizard step 1 -> 2 -> 3 -> 4 -> start
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await page.getByRole('button', { name: /Abrir o Grimório no Slot/i }).click();

    // Exploration mode loaded
    await expect(page.getByText(/O Mestre Narra/i)).toBeVisible();

    // Open Class Tree tab in right drawer
    await page.getByRole('button', { name: 'Árvore', exact: true }).click();
    await expect(page.getByText(/Class Tree —/i)).toBeVisible();

    // Switch to Tactical Battle mode
    await page.getByRole('button', { name: /Batalha/i }).first().click();
    await expect(page.getByText(/SEU TURNO/i)).toBeVisible();

    // Switch to Camp mode
    await page.getByRole('button', { name: /Acampamento/i }).first().click();
    await expect(page.getByText(/Acampamento sob as Estrelas/i)).toBeVisible();

    // Switch to City mode
    await page.getByRole('button', { name: /Cidade/i }).first().click();
    await expect(page.getByText(/Praça do Mercado & Serviços/i)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
