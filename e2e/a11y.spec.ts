import { test } from '@playwright/test';
import { expectAccessible, loginAs } from './helpers';

const ROTAS_GESTORA = [
  '/painel',
  '/captacao?aba=conv',
  '/captacao?aba=funil',
  '/captacao?aba=pesq',
  '/pacientes',
  '/pacientes/P001?aba=resumo',
  '/pacientes/P001?aba=pacotes',
  '/pacientes/P001?aba=pre',
  '/preconsultas',
  '/agenda',
  '/agenda?visao=semana',
  '/agenda/sala/A001',
  '/prontuarios',
  '/prontuarios/P003?aba=tl',
  '/prontuarios/P002?aba=pre',
  '/documentos',
  '/documentos/D001',
  '/pacotes',
  '/pacotes?aba=catalogo',
  '/formularios',
  '/formularios/F001',
  '/financeiro?aba=rec',
  '/financeiro?aba=rep',
  '/financeiro?aba=res',
  '/financeiro?aba=cfg',
  '/parceiros',
  '/parceiros?aba=recrut',
  '/parceiros?aba=disp',
  '/admin?aba=perfis',
  '/admin?aba=usuarios',
  '/admin?aba=servicos',
  '/auditoria',
  '/saas?aba=central',
  '/saas?aba=clinica',
];

test('login é acessível', async ({ page }) => {
  await page.goto('./#/login');
  await expectAccessible(page, 'login');
});

test('telas da gestora são acessíveis', async ({ page }) => {
  await loginAs(page, 'Beatriz Vale');
  for (const r of ROTAS_GESTORA) {
    await page.goto('./#' + r);
    await page.locator('#page-title').waitFor();
    await expectAccessible(page, r);
  }
});

test('telas da médica (sala e evolução) são acessíveis', async ({ page }) => {
  await loginAs(page, 'Helena Prado');
  for (const r of ['/painel', '/agenda/sala/A001', '/prontuarios/P001?aba=evo']) {
    await page.goto('./#' + r);
    await page.locator('#page-title').waitFor();
    await expectAccessible(page, r);
  }
});

test('telas da família são acessíveis', async ({ page }) => {
  await loginAs(page, 'Marina Duarte');
  for (const r of ['/portal', '/l/pc-celina-7f3a', '/l/pc-irene-old-91aa', '/l/dc-irene-x9q1', '/l/dc-irene-r7k2', '/l/ps-irene-5k3m']) {
    await page.goto('./#' + r);
    await page.locator('#page-title').waitFor();
    await expectAccessible(page, r);
  }
});

test('modais abertos são acessíveis', async ({ page }) => {
  await loginAs(page, 'Beatriz Vale');
  await page.goto('./#/painel');
  await page.getByRole('button', { name: 'Novo agendamento' }).click();
  await page.getByRole('dialog').waitFor();
  await expectAccessible(page, 'modal novo agendamento');
  await page.keyboard.press('Escape');
  await page.goto('./#/pacientes');
  await page.getByRole('button', { name: 'Novo paciente' }).click();
  await page.getByRole('dialog').waitFor();
  await expectAccessible(page, 'modal novo paciente');
});
