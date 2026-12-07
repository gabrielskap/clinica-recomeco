import { expect, test, type Page } from '@playwright/test';
import { loginAs, switchTo } from './helpers';

const dialog = (page: Page) => page.getByRole('dialog');

test('A · família responde a pré-consulta e a médica revisa', async ({ page }) => {
  await loginAs(page, 'Marina Duarte');
  await page.goto('./#/l/pc-celina-7f3a');
  await page.getByRole('group', { name: /Eu sou/ }).getByLabel('Familiar ou cuidador').check();
  await page.getByLabel(/Seu nome/).fill('Marina Duarte');
  await page.getByLabel(/Vínculo com o paciente/).selectOption('Filha');
  await page.getByRole('button', { name: 'Continuar' }).click();

  // Tenta avançar sem responder: resumo de erros recebe o foco
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('alert')).toContainText('Faltou responder');

  await page.getByLabel(/Qual foi o motivo/).fill('Fratura de fêmur');
  await page.getByLabel(/Hospital onde ficou/).fill('Hospital Fictício Serra Azul');
  await page.getByLabel(/^Data da alta/).fill('2026-12-02');
  await page.getByRole('group', { name: /Tem alergias/ }).getByLabel('Não', { exact: true }).check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByRole('group', { name: /Como está a mobilidade/ }).getByLabel('Anda com andador, bengala ou muleta').check();
  await page.getByRole('group', { name: /Teve alguma queda/ }).getByLabel('Não', { exact: true }).check();
  await page.getByRole('group', { name: /Autonomia/ }).getByLabel('Precisa de alguma ajuda').check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByLabel(/principal preocupação/).fill('Dificuldade para levantar da cadeira');
  await page.getByLabel(/objetivo da família/).fill('Voltar a caminhar em casa');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByRole('group', { name: /Orientação de apoio/ }).getByLabel('Apoio parcial').check();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByRole('heading', { name: 'Revise e envie' })).toBeVisible();
  await page.getByRole('button', { name: 'Enviar respostas' }).click();
  await expect(page.getByRole('heading', { name: 'Respostas recebidas' })).toBeVisible();

  await switchTo(page, 'Helena Prado');
  await page.goto('./#/prontuarios/P001?aba=pre');
  await page.getByRole('button', { name: 'Revisar e incorporar campos' }).click();
  await page.getByRole('button', { name: 'Selecionar respondidos' }).click();
  await page.getByRole('button', { name: /^Incorporar/ }).click();
  await expect(page.getByText(/Revisada por Dra. Helena Prado/)).toBeVisible();
  await expect(page.getByText('incorporado').first()).toBeVisible();
});

test('B · consulta, gravação, IA, evolução e relatório', async ({ page }) => {
  await loginAs(page, 'Helena Prado');
  await page.goto('./#/agenda/sala/A001');
  await page.getByRole('button', { name: 'Entrar na consulta' }).click();
  await page.getByRole('button', { name: 'Confirmar presença do paciente' }).click();
  await page.getByRole('button', { name: 'Registrar autorização' }).click();
  await dialog(page).getByRole('button', { name: 'Registrar autorização' }).click();
  await page.getByRole('button', { name: 'Iniciar gravação' }).click();
  await expect(page.getByText('Gravando (simulado)')).toBeVisible();
  await page.getByRole('button', { name: 'Parar gravação' }).click();
  await page.getByRole('button', { name: 'Encerrar atendimento' }).click();
  await dialog(page).getByRole('button', { name: 'Encerrar atendimento' }).click();
  await expect(page.getByText(/Atendimento encerrado/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Gerar transcrição e resumo' }).click();
  await page.getByRole('button', { name: 'Aprovar resumo' }).click();
  await page.getByRole('button', { name: 'Inserir no prontuário' }).click();
  await expect(page.getByText('Inserido na evolução (rascunho)')).toBeVisible();

  await page.getByRole('textbox', { name: /Motivo do atendimento/ }).fill('Primeira consulta pós-alta (teste).');
  await page.getByRole('textbox', { name: /Achados relatados/ }).fill('Relato fictício.');
  await page.getByRole('textbox', { name: /^Avaliação/ }).fill('Avaliação fictícia.');
  await page.getByRole('textbox', { name: /Plano registrado/ }).fill('Plano fictício.');
  await page.getByRole('button', { name: 'Finalizar e assinar (demo)' }).click();
  await dialog(page).getByRole('button', { name: 'Finalizar e assinar' }).click();
  await expect(page.getByText('Finalizada').first()).toBeVisible();

  await page.goto('./#/prontuarios/P001?aba=docs');
  await page.getByRole('button', { name: 'Relatório' }).click();
  await page.getByRole('button', { name: 'Assinar (simulado)' }).click();
  await dialog(page).getByRole('button', { name: 'Assinar' }).click();
  await page.getByRole('button', { name: 'Liberar documento' }).click();
  await page.getByRole('button', { name: 'Compartilhar no WhatsApp demo' }).click();
  await expect(page.getByText('Compartilhado no WhatsApp demo')).toBeVisible();
});

test('D · pagamento ativa o pacote e repasse é quitado', async ({ page }) => {
  await loginAs(page, 'Rosa Lima');
  await page.goto('./#/financeiro?aba=rec');
  await page.getByRole('row', { name: /C002/ }).getByRole('button', { name: 'Simular pagamento' }).click();
  await dialog(page).getByRole('button', { name: 'Confirmar pagamento' }).click();
  await expect(page.getByRole('row', { name: /C002/ })).toContainText('Pago');

  await page.goto('./#/pacientes/P002?aba=pacotes');
  await expect(page.getByRole('article', { name: /V002/ })).toContainText('Ativo');

  await page.goto('./#/financeiro?aba=rep');
  const r = page.getByRole('row', { name: /R001/ });
  await r.getByRole('checkbox').check();
  await r.getByRole('button', { name: 'Quitar (simulado)' }).click();
  await dialog(page).getByRole('button', { name: 'Quitar' }).click();
  await expect(page.getByRole('row', { name: /R001/ })).toContainText('Pago');

  // baixa duplicada é bloqueada
  await page.goto('./#/financeiro?aba=rec');
  await page.getByRole('row', { name: /C002/ }).getByRole('button', { name: 'Pagar de novo (teste)' }).click();
  await expect(page.getByRole('status')).toContainText('Baixa duplicada bloqueada');
});

test('F · nova versão de formulário, links inválidos e permissões', async ({ page }) => {
  await loginAs(page, 'Beatriz Vale');
  await page.goto('./#/formularios/F001');
  await page.getByRole('button', { name: /Editar \(rascunho da v2\)/ }).click();
  await page.getByLabel('Pergunta 1', { exact: true }).first().fill('Qual foi o motivo da internação? (v2)');
  await page.getByRole('button', { name: 'Publicar v2' }).click();
  await dialog(page).getByRole('button', { name: 'Publicar' }).click();
  await expect(page.getByText('v2', { exact: true })).toBeVisible();

  await page.goto('./#/l/pc-irene-old-91aa');
  await expect(page.getByRole('heading', { name: 'Link expirado' })).toBeVisible();
  await page.goto('./#/l/dc-irene-x9q1');
  await expect(page.getByRole('heading', { name: 'Acesso revogado' })).toBeVisible();

  await switchTo(page, 'Rosa Lima');
  await page.goto('./#/prontuarios');
  await expect(page.getByRole('heading', { name: 'Acesso não permitido' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Prontuários' })).toHaveCount(0);
});

test('teclado: pular para o conteúdo, foco no título e retorno de foco do modal', async ({ page }) => {
  await loginAs(page, 'Beatriz Vale');
  await page.goto('./#/painel');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#conteudo')).toBeFocused();

  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Pacientes' }).click();
  await expect(page.locator('#page-title')).toBeFocused();
  await expect(page).toHaveTitle(/Pacientes · Clínica Recomeço/);

  const novo = page.getByRole('button', { name: 'Novo paciente' });
  await novo.focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(novo).toBeFocused();
});

/** Próximo dia útil (seg–sáb) a partir de amanhã, no fuso de São Paulo. */
function proximoDiaUtil() {
  const hoje = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const d = new Date(hoje);
  do d.setDate(d.getDate() + 1);
  while (d.getDay() === 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('C · agendar fisio do pacote, cancelar e recompor o saldo', async ({ page }) => {
  await loginAs(page, 'Rosa Lima');
  await page.goto('./#/pacientes/P001?aba=pacotes');
  await page.getByRole('button', { name: 'Agendar sessão do pacote' }).click();
  const dlg = dialog(page);
  await dlg.getByLabel(/^Serviço/).selectOption({ label: 'Sessão de fisioterapia · 40 min' });
  await dlg.getByLabel(/^Profissional/).selectOption({ label: 'Lívia Nunes · Fisioterapia' });
  await dlg.getByLabel(/^Data/).fill(proximoDiaUtil());
  await dlg.getByLabel(/^Horário/).fill('10:00');
  await dlg.getByRole('button', { name: 'Agendar e reservar' }).click();
  await expect(dlg).toHaveCount(0);
  const fisio = page.locator('[data-saldo="V001-fisioterapia"]');
  await expect(fisio.locator('td').nth(1)).toHaveText('1'); // reservadas

  await page.getByRole('tab', { name: /Agenda/ }).click();
  await page.getByRole('button', { name: /Detalhes do agendamento de Celina Duarte às 10:00/ }).first().click();
  await dialog(page).getByRole('button', { name: 'Cancelar', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Cancelar agendamento' }).click();
  await expect(dialog(page)).toContainText('Cancelado');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole('tab', { name: /Pacotes e saldo/ }).click();
  await expect(page.locator('[data-saldo="V001-fisioterapia"]').locator('td').nth(1)).toHaveText('0');
});

test('E · converter lead do convênio e agendar pelo assistente', async ({ page }) => {
  await loginAs(page, 'Rosa Lima');
  await page.goto('./#/captacao?aba=conv&conv=W004');
  await page.getByRole('button', { name: 'Converter em paciente' }).click();
  await dialog(page).getByRole('button', { name: 'Criar paciente' }).click();
  await expect(page.getByText(/Convertido em/)).toBeVisible();

  await page.goto('./#/captacao?aba=conv&conv=W005');
  await page.getByRole('button', { name: 'Iniciar assistente de agendamento' }).click();
  const bot = page.getByRole('group', { name: /Assistente guiado/ });
  await bot.getByRole('button', { name: 'Benedito Campos' }).click();
  await bot.getByRole('button', { name: 'Familiar' }).click();
  await bot.getByRole('button', { name: 'Avaliação inicial (avulsa)' }).click();
  await bot.getByRole('button', { name: 'Dra. Helena Prado' }).click();
  await bot.getByRole('button', { name: /·/ }).first().click();
  await bot.getByRole('button', { name: 'Confirmar agendamento' }).click();
  await expect(page.getByRole('log')).toContainText('Agendamento confirmado!');
});
