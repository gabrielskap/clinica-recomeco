import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Entra pelo acesso rápido com o perfil indicado (nome exibido no cartão). */
export async function loginAs(page: Page, nome: string) {
  await page.goto('./#/login');
  await page.evaluate(() => localStorage.clear());
  await page.goto('./#/login');
  await page.getByRole('button', { name: new RegExp(nome) }).click();
  await expect(page.locator('#page-title')).toBeVisible();
}

/** Troca de perfil pelo menu do topo. */
export async function switchTo(page: Page, nome: string) {
  await page.getByRole('button', { name: /Perfil ativo/ }).click();
  await page.getByRole('menuitemradio', { name: new RegExp(nome) }).click();
}

/** Roda o axe (WCAG 2.0/2.1/2.2 A e AA) e falha em violações sérias ou críticas. */
export async function expectAccessible(page: Page, label: string) {
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const resumo = bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`).join('\n');
  expect(bad, `Violações de acessibilidade em ${label}:\n${resumo}`).toEqual([]);
}
