import { describe, expect, it } from 'vitest';
import { produce } from 'immer';
import { seed } from '@/data/seed';
import type { DemoState } from '@/data/types';
import { byId, can, cobSt, fmtAns, linkSt, saldo, visPacientes } from './core';
import { concluirAg, conflito, criarAg, validarAg } from './agenda';
import { convertLead, registrarAdesao, valorVenda } from './vendas';
import { revisarPre, evoFor } from './clinico';
import { addDays, dow } from './dates';

// Segunda-feira; os testes usam datas futuras para não depender da hora atual.
const BASE = '2026-12-07';
const amanha = addDays(BASE, 1);
const fresh = () => seed(BASE);
const run = <T,>(s: DemoState, fn: (d: DemoState) => T): [DemoState, T] => {
  let out!: T;
  const n = produce(s, (d) => {
    out = fn(d);
  });
  return [n, out];
};

describe('datas', () => {
  it('calcula dia da semana e soma dias', () => {
    expect(dow(BASE)).toBe(1);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('saldo de pacotes', () => {
  it('conta contratadas, reservadas, concluídas e disponíveis', () => {
    const s = fresh();
    const sl = saldo(s, 'V003');
    // V003: 4 fisio; A003 concluída, A006 confirmada (reservada), A007 falta (liberada)
    expect(sl.fisioterapia).toEqual({ c: 4, res: 1, con: 1, disp: 2 });
    expect(sl.medicina).toEqual({ c: 2, res: 0, con: 1, disp: 1 });
  });
  it('valor da venda soma opcionais escolhidos', () => {
    const k = byId(fresh().catalogo, 'K01')!;
    expect(valorVenda(k, [])).toBe(650);
    expect(valorVenda(k, ['fonoaudiologia'])).toBe(760);
  });
});

describe('agenda', () => {
  it('detecta conflito da profissional e do paciente', () => {
    const s = fresh();
    const c = conflito(s, 'U02', 'P003', BASE, '14:10', 40);
    expect(c.some((x) => x.includes('Conflito de agenda da profissional'))).toBe(true);
    expect(c.some((x) => x.includes('Conflito de agenda do paciente'))).toBe(true);
  });
  it('bloqueia agendamento sem pacote nem confirmação de avulso', () => {
    const err = validarAg(fresh(), { paciente: 'P001', servico: 'SV2', prof: 'U02', data: amanha, hora: '09:00' });
    expect(err.join(' ')).toMatch(/Pacote: escolha um pacote/);
  });
  it('bloqueia profissional de outra especialidade e fora da disponibilidade', () => {
    const s = fresh();
    expect(validarAg(s, { paciente: 'P001', servico: 'SV2', prof: 'U03', data: amanha, hora: '09:00', venda: 'V001' }).join(' ')).toMatch(/escolha uma profissional dessa especialidade/);
    const domingo = addDays(BASE, 6);
    expect(validarAg(s, { paciente: 'P001', servico: 'SV2', prof: 'U02', data: domingo, hora: '09:00', venda: 'V001' }).join(' ')).toMatch(/não atende/);
  });
  it('pacote aguardando pagamento não aceita agendamento', () => {
    const err = validarAg(fresh(), { paciente: 'P002', servico: 'SV1', prof: 'U01', data: amanha, hora: '09:00', venda: 'V002' });
    expect(err.join(' ')).toMatch(/só pacotes ativos/);
  });
  it('criar reserva sessão e enviar confirmação na conversa', () => {
    const s0 = fresh();
    const msgs0 = byId(s0.conversas, 'W001')!.msgs.length;
    const [s1, r] = run(s0, (d) => criarAg(d, { paciente: 'P001', servico: 'SV2', prof: 'U02', data: amanha, hora: '09:00', venda: 'V001' }));
    expect(r.ok).toBe(true);
    expect(saldo(s1, 'V001').fisioterapia.res).toBe(1);
    expect(byId(s1.conversas, 'W001')!.msgs.length).toBe(msgs0 + 1);
  });
  it('concluir consome a reserva, gera repasse e bloqueia baixa duplicada', () => {
    const [s1, r1] = run(fresh(), (d) => concluirAg(d, byId(d.agenda, 'A006')!));
    expect(r1.ok).toBe(true);
    expect(s1.repasses.filter((r) => r.ag === 'A006')).toHaveLength(1);
    const [s2, r2] = run(s1, (d) => concluirAg(d, byId(d.agenda, 'A006')!));
    expect(r2.ok).toBe(false);
    expect(s2.repasses.filter((r) => r.ag === 'A006')).toHaveLength(1);
    expect(saldo(s2, 'V003').fisioterapia.con).toBe(2);
  });
});

describe('vendas e leads', () => {
  it('adesão emite cobrança e deixa aguardando pagamento; segunda adesão é bloqueada', () => {
    const [s1, v] = run(fresh(), (d) => {
      const k = byId(d.catalogo, 'K01')!;
      d.vendas.push({ ...byId(d.vendas, 'V001')!, id: 'V900', status: 'proposta', adesaoEm: null, ativadoEm: null, inicio: null, fim: null, valor: valorVenda(k, []) });
      return registrarAdesao(d, 'V900');
    });
    expect(v.ok).toBe(true);
    expect(byId(s1.vendas, 'V900')!.status).toBe('aguardando');
    expect(s1.cobrancas.some((c) => c.venda === 'V900' && c.status === 'pendente')).toBe(true);
    const [, v2] = run(s1, (d) => registrarAdesao(d, 'V900'));
    expect(v2.ok).toBe(false);
  });
  it('converte lead uma única vez, preservando origem e criando venda da proposta', () => {
    const [s1, p] = run(fresh(), (d) => convertLead(d, byId(d.leads, 'LD004')!, { nome: 'Álvaro Brito', linha: 'ic' }));
    expect('id' in p && p.origem).toBe('convenio');
    const pid = byId(s1.leads, 'LD004')!.paciente!;
    expect(s1.vendas.some((v) => v.paciente === pid && v.status === 'proposta')).toBe(true);
    const [s2] = run(s1, (d) => convertLead(d, byId(d.leads, 'LD004')!, { nome: 'Álvaro Brito', linha: 'ic' }));
    expect(s2.pacientes.length).toBe(s1.pacientes.length);
  });
  it('impede duplicar paciente com o mesmo nome', () => {
    const [, r] = run(fresh(), (d) => convertLead(d, byId(d.leads, 'LD005')!, { nome: 'Celina Duarte', linha: 'fratura' }));
    expect('dup' in r).toBe(true);
  });
});

describe('status e permissões', () => {
  it('link vencido aparece como expirado e cobrança vencida como vencido', () => {
    const s = fresh();
    expect(linkSt(s, byId(s.links, 'L004')!)).toBe('expirado');
    expect(linkSt(s, byId(s.links, 'L001')!)).toBe('ativo');
    const c = { ...byId(s.cobrancas, 'C002')!, venc: addDays(BASE, -1) };
    expect(cobSt(s, c)).toBe('vencido');
  });
  it('operações não vê conteúdo clínico; profissional vê só a própria equipe', () => {
    const s = fresh();
    const ops = { ...s, ui: { user: 'U04', logged: true } };
    expect(can(ops, 'clinico')).toBe(false);
    expect(can(ops, 'financeiro', 'e')).toBe(true);
    const med = produce(s, (d) => {
      d.ui.user = 'U01';
      byId(d.pacientes, 'P002')!.equipe = ['U02'];
    });
    expect(visPacientes(med).map((p) => p.id)).toEqual(['P001', 'P003']);
  });
});

describe('clínico', () => {
  it('revisão incorpora campos e mantém a resposta original', () => {
    const [s1] = run(
      produce(fresh(), (d) => void (d.ui.user = 'U01')),
      (d) => revisarPre(d, 'L002', ['g01', 'g22']),
    );
    const p = byId(s1.pacientes, 'P002')!;
    expect(p.anamnese.g01.valor).toBe('Descompensação de insuficiência cardíaca');
    expect(byId(s1.links, 'L002')!.revisao?.status).toBe('revisada');
    expect(byId(s1.links, 'L002')!.respostas?.g01).toBe('Descompensação de insuficiência cardíaca');
  });
  it('cria rascunho de evolução com o modelo da especialidade', () => {
    const [s1, e] = run(
      produce(fresh(), (d) => void (d.ui.user = 'U02')),
      (d) => evoFor(d, 'P001', null, true),
    );
    expect(e?.modelo).toBe('F004');
    expect(s1.evolucoes.some((x) => x.id === e?.id && x.status === 'rascunho')).toBe(true);
  });
  it('formata respostas por tipo', () => {
    expect(fmtAns({ tipo: 'multipla' }, ['A', 'B'])).toBe('A, B');
    expect(fmtAns({ tipo: 'data' }, '2026-12-01')).toBe('01/12/2026');
    expect(fmtAns({ tipo: 'lista' }, [['x', 'y']])).toBe('x · y');
    expect(fmtAns({ tipo: 'texto' }, '')).toBe('—');
  });
});
