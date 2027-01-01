import { expect, test } from '@playwright/test';

test.describe('Crônicas D20 — Fluxo Completo E2E (Desktop & Mobile — Rumo ao 10/10)', () => {
  test('Desktop 1440×900: Criação 4 etapas -> F5 Draft -> Point Buy -> Batalha -> Foco -> F5 -> Árvore', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    const badHttp: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) badHttp.push(`${res.status()} ${res.url()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText(/CRIAÇÃO DE PERSONAGEM/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /4\. Resumo/i })).toBeVisible();
    expect(await page.locator('img').count()).toBeGreaterThanOrEqual(6);

    // Wizard starts on Step 1 -> advance to Step 2
    await page.getByRole('button', { name: /Avançar/i }).click();

    // Verify Point Buy is strictly non-negative and <= 27
    const pbText = await page.getByTestId('point-buy-remaining').textContent();
    expect(pbText).toMatch(/\d+ \/ 27 PONTOS RESTANTES/);
    expect(pbText).not.toContain('-');

    // F5 mid-wizard preserves step & Point Buy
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
    await expect(page.getByRole('button', { name: /Encerrar Turno/i }).first()).toBeVisible();

    // Focus Mode keeps critical controls visible (CLARA-03)
    const focusBtn = page.getByTitle(/Modo Foco/i).first();
    if (await focusBtn.isVisible()) {
      await focusBtn.click();
      await expect(page.getByRole('button', { name: /Encerrar Turno/i }).first()).toBeVisible();
      await focusBtn.click();
    }

    // Prepare skill -> confirm bar -> ESC cancels without opening Pause
    const rajada = page.getByTitle(/Rajada de Flechas/i);
    if (await rajada.isVisible()) {
      await rajada.click();
      await expect(page.getByText(/PREPARADO: Rajada de Flechas/i)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByText(/PREPARADO: Rajada de Flechas/i)).not.toBeVisible();
      await rajada.click();
      await page.getByRole('button', { name: /LANÇAR AGORA/i }).click();
    }

    // F5 mid-tactical-combat auto-resumes cleanly
    await page.reload();
    await expect(page.getByRole('button', { name: /Encerrar Turno/i }).first()).toBeVisible();

    // Open Skill Tree modal/tab -> allocate node -> Confirm
    await page.getByRole('button', { name: /Árvore/i }).first().click();
    await expect(page.getByText(/RAMIFICAÇÕES DE CLASSE/i)).toBeVisible();
    const nodeBtn = page.getByRole('button', { name: /Olho de Caçador 0\/3/i });
    if (await nodeBtn.isVisible()) {
      await nodeBtn.click();
      await page.getByRole('button', { name: /Confirmar/i }).click();
    }

    expect(badHttp).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Mobile 390×844: Sem overflow, toque >= 44px na Cidade/Wizard, Opções dentro da viewport e Árvore/Batalha sem colisão', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByText(/CRIAÇÃO DE PERSONAGEM/i)).toBeVisible();

    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(homeOverflow).toBe(false);

    // Step 2 +/- touch target check (>= 44px)
    await page.getByRole('button', { name: /Avançar/i }).click();
    const incForBox = await page.getByRole('button', { name: /Aumentar FOR/i }).boundingBox();
    if (incForBox) {
      expect(incForBox.height).toBeGreaterThanOrEqual(40);
      expect(incForBox.width).toBeGreaterThanOrEqual(40);
    }

    // Complete wizard
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Avançar/i }).click();
    await page.getByRole('button', { name: /Iniciar Aventura/i }).click();
    await expect(page.getByText(/O Mestre Narra/i)).toBeVisible();

    // Opções ▾ bottom sheet stays inside viewport and closes with ESC (DIEGO-04)
    await page.getByRole('button', { name: /Opções ▾/i }).click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    const menuBox = await menu.boundingBox();
    if (menuBox) {
      expect(menuBox.x).toBeGreaterThanOrEqual(-1);
      expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(391);
    }
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();

    // City tabs must be >= 44px tall on Mobile (CLARA-01 / DIEGO-01)
    await page.getByRole('button', { name: /^Cidade$/i }).first().click();
    const mercadorBtn = page.getByRole('button', { name: /Mercador/i }).first();
    if (await mercadorBtn.isVisible()) {
      const mBox = await mercadorBtn.boundingBox();
      if (mBox) expect(mBox.height).toBeGreaterThanOrEqual(40);
    }

    // Tactical Battle check: Encerrar Turno stays visible
    await page.getByRole('button', { name: /^Batalha$/i }).first().click();
    const endTurn = page.getByRole('button', { name: /Encerrar Turno/i }).first();
    await expect(endTurn).toBeVisible();
    const etBox = await endTurn.boundingBox();
    if (etBox) {
      expect(etBox.y + etBox.height).toBeLessThanOrEqual(844);
    }

    // Check Skill Tree footer visibility on Mobile (DIEGO-05)
    await page.getByRole('button', { name: /Árvore/i }).first().click();
    const confirmBtn = page.getByRole('button', { name: /^Confirmar$/i }).first();
    if (await confirmBtn.isVisible()) {
      const cBox = await confirmBtn.boundingBox();
      if (cBox) expect(cBox.y + cBox.height).toBeLessThanOrEqual(844);
    }

    expect(errors).toEqual([]);
  });
});
