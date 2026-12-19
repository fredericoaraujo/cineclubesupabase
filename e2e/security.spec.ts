import { test, expect } from '@playwright/test';

test.describe('Segurança e Controle de Acesso (E2E)', () => {
  test('redireciona visitante não autenticado para /login', async ({ page }) => {
    for (const path of ['/dashboard', '/grupos', '/assistidos', '/privacidade']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('APIs internas retornam 401 sem sessão', async ({ request }) => {
    const searchRes = await request.get('/api/media/search?q=Matrix', { maxRedirects: 0 });
    expect(searchRes.status()).toBe(401);

    const exportRes = await request.get('/api/lgpd/export');
    expect(exportRes.status()).toBe(401);

    const groupRes = await request.post('/api/groups', {
      data: { name: 'Grupo Teste Sem Auth' },
    });
    expect(groupRes.status()).toBe(401);

    const reactionRes = await request.post('/api/reactions', {
      data: { tmdbId: 550, mediaType: 'movie', reaction: 'LOVED', visibility: 'PRIVATE' },
    });
    expect(reactionRes.status()).toBe(401);
  });

  test('headers HTTP de segurança estão presentes na resposta', async ({ request }) => {
    const res = await request.get('/login');
    const headers = res.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });

  test('cadastro bloqueia envio sem aceite LGPD', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Não tem conta\? Cadastre-se/i }).click();

    await page.getByPlaceholder('Nome de exibição').fill('Teste LGPD');
    await page.getByPlaceholder('E-mail').fill('teste-lgpd@exemplo.com');
    await page.getByPlaceholder(/Senha/i).fill('SenhaForte123!');
    await page.getByRole('button', { name: 'Cadastrar' }).click();

    await expect(page.getByText(/aceitar os Termos de Uso/i)).toBeVisible();
  });
});