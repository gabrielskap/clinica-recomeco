// Regras de agenda (port de 05-views-b.js e 04-views-a.js).
import { AGST, ATIVOS, DOWL, ESP, VST } from '@/data/constants';
import type { Agendamento, DemoState } from '@/data/types';
import { addDays, brl, dow, fd, hm2m, m2hm, spParts } from './dates';
import { byId, fill, linkUrl, log, nid, now, pac, saldo, srv, today, tok, usr, vendaSt, waSend } from './core';

/** Conflitos de horário da profissional e do paciente. */
export function conflito(s: DemoState, prof: string, pid: string | null, data: string, hora: string, dur: number, ignore?: string): string[] {
  const st = hm2m(hora);
  const en = st + dur;
  const out: string[] = [];
  s.agenda.forEach((a) => {
    if (a.id === ignore || a.data !== data || !ATIVOS.includes(a.status)) return;
    const as = hm2m(a.hora);
    const ae = as + a.duracao;
    if (st < ae && as < en) {
      if (a.prof === prof)
        out.push(`Conflito de agenda da profissional: ${usr(s, prof).nome} já atende ${pac(s, a.paciente).nome} das ${a.hora} às ${m2hm(ae)} (${a.id}).`);
      if (pid && a.paciente === pid)
        out.push(`Conflito de agenda do paciente: ${pac(s, pid).nome} já tem ${srv(s, a.servico).nome} das ${a.hora} às ${m2hm(ae)} (${a.id}).`);
    }
  });
  return out;
}

export interface AgInput {
  paciente: string;
  servico: string;
  prof: string;
  data: string;
  hora: string;
  venda?: string | null;
  avulso?: boolean;
  via?: boolean;
}

/** Validação completa de um agendamento. Retorna a lista de erros (vazia = válido). */
export function validarAg(s: DemoState, o: AgInput, editId?: string): string[] {
  const err: string[] = [];
  const sv = srv(s, o.servico);
  const u = usr(s, o.prof);
  const p = byId(s.pacientes, o.paciente);
  if (!p) err.push('Paciente: escolha um paciente.');
  if (!o.servico) err.push('Serviço: escolha o serviço.');
  if (!o.prof) err.push('Profissional: escolha a profissional.');
  if (!o.data || !o.hora) err.push('Data e horário: informe os dois campos.');
  if (err.length) return err;
  if (u.status !== 'ativo') err.push(`${u.nome} está desativada e não recebe novos agendamentos.`);
  if (u.esp !== sv.esp) err.push(`O serviço “${sv.nome}” é de ${ESP[sv.esp]}; escolha uma profissional dessa especialidade.`);
  if (o.data < today(s) || (o.data === today(s) && hm2m(o.hora) < hm2m(spParts().time) - 5)) err.push('Data e horário: não é possível agendar no passado.');
  if (u.disp) {
    if (!u.disp.dias.includes(dow(o.data))) err.push(`Disponibilidade: ${u.nome} não atende às ${DOWL[dow(o.data)].toLowerCase()}s.`);
    else if (hm2m(o.hora) < hm2m(u.disp.inicio) || hm2m(o.hora) + sv.duracao > hm2m(u.disp.fim))
      err.push(`Disponibilidade: ${u.nome} atende das ${u.disp.inicio} às ${u.disp.fim}; a sessão de ${sv.duracao} min não cabe às ${o.hora}.`);
  }
  err.push(...conflito(s, o.prof, o.paciente, o.data, o.hora, sv.duracao, editId));
  if (o.venda) {
    const v = byId(s.vendas, o.venda);
    if (!v) err.push('Pacote não encontrado.');
    else {
      const st = vendaSt(s, v);
      if (v.paciente !== o.paciente) err.push('O pacote escolhido pertence a outro paciente.');
      if (st !== 'ativo') err.push(`Pacote ${v.id} está “${VST[st]}”: só pacotes ativos aceitam agendamento.`);
      else if (o.data < (v.inicio ?? '') || o.data > (v.fim ?? '')) err.push(`A data está fora da vigência do pacote (${fd(v.inicio)} a ${fd(v.fim)}).`);
      const sl = saldo(s, v.id)[sv.esp];
      const ed = editId ? byId(s.agenda, editId) : undefined;
      const mesma = ed && ed.venda === v.id && ed.esp === sv.esp && ATIVOS.includes(ed.status);
      if (!mesma && (!sl || sl.disp <= 0))
        err.push(`Saldo insuficiente: ${v.id} não tem sessões disponíveis de ${ESP[sv.esp]} (contratadas ${sl?.c || 0}, reservadas ${sl?.res || 0}, concluídas ${sl?.con || 0}).`);
    }
  } else if (o.servico !== 'SV4' && !o.avulso) err.push('Pacote: escolha um pacote com saldo ou marque como atendimento avulso.');
  return err;
}

/** Cria o agendamento (reserva sessão do pacote) e envia a confirmação simulada. */
export function criarAg(s: DemoState, o: AgInput): { ok: true; ag: Agendamento } | { ok: false; err: string[] } {
  const err = validarAg(s, o);
  if (err.length) return { ok: false, err };
  const sv = srv(s, o.servico);
  const a: Agendamento = {
    id: nid(s, 'A'),
    paciente: o.paciente,
    prof: o.prof,
    servico: o.servico,
    esp: sv.esp,
    venda: o.venda || null,
    data: o.data,
    hora: o.hora,
    duracao: sv.duracao,
    status: 'agendado',
    viaAssistente: !!o.via,
    hist: [
      {
        em: now(s),
        txt: o.via ? 'Agendado pelo assistente (WhatsApp demo)' : 'Agendado' + (o.venda ? ' · sessão reservada no ' + o.venda : ' · avulso'),
        por: s.ui.user,
      },
    ],
    sala: { token: tok('sl'), profIn: false, pacIn: false, presenca: false, grav: { aut: false, st: 'nao', ini: null, fim: null }, fim: null },
    ia: { etapa: 'nenhum', transcricao: '', resumo: '' },
  };
  s.agenda.push(a);
  const p = pac(s, a.paciente);
  waSend(
    s,
    p.id,
    fill(s.config.msgs.confirmacao, {
      contato: p.resp?.nome || p.nome,
      servico: sv.nome,
      paciente: p.nome,
      data: fd(a.data),
      hora: a.hora,
      profissional: usr(s, a.prof).nome,
    }),
  );
  log(s, 'Agendamento criado', `${a.id} · ${p.nome} · ${sv.nome} · ${fd(a.data)} ${a.hora}`);
  return { ok: true, ag: a };
}

/** Conclui a sessão: converte reserva em consumo e gera repasse da parceira. */
export function concluirAg(s: DemoState, a: Agendamento): { ok: boolean; msg: string } {
  if (a.status === 'concluido') return { ok: false, msg: `Sessão ${a.id} já está concluída. Baixa duplicada bloqueada: o saldo não foi alterado.` };
  if (!ATIVOS.includes(a.status)) return { ok: false, msg: `Sessão ${a.id} está “${AGST[a.status]}” e não pode ser concluída.` };
  a.status = 'concluido';
  a.hist.push({ em: now(s), txt: 'Concluído' + (a.venda ? ' · reserva convertida em consumo' : ''), por: s.ui.user });
  const u = usr(s, a.prof);
  if (u.repasse > 0 && !s.repasses.some((r) => r.ag === a.id)) {
    s.repasses.push({ id: nid(s, 'R'), ag: a.id, prof: u.id, paciente: a.paciente, valor: u.repasse, status: 'apagar', conferido: false, criadoEm: now(s), pagoEm: null });
    log(s, 'Repasse gerado', `${u.nome} · ${brl(u.repasse)} · sessão ${a.id}`);
  }
  log(s, 'Sessão concluída', `${a.id} · ${pac(s, a.paciente).nome} · ${srv(s, a.servico).nome}`);
  return { ok: true, msg: 'Sessão concluída: reserva convertida em consumo.' };
}

/** Próximos horários livres da profissional (para o assistente de agendamento). */
export function slots(s: DemoState, prof: string, dur: number, pid: string | null, n: number): Array<{ data: string; hora: string }> {
  const out: Array<{ data: string; hora: string }> = [];
  const u = usr(s, prof);
  for (let i = 0; i < 10 && out.length < n; i++) {
    const d = addDays(today(s), i);
    if (!u.disp || !u.disp.dias.includes(dow(d))) continue;
    for (let m = hm2m(u.disp.inicio); m + dur <= hm2m(u.disp.fim) && out.length < n; m += 60) {
      const h = m2hm(m);
      if (i === 0 && m <= hm2m(spParts().time)) continue;
      if (!conflito(s, prof, pid, d, h, dur).length) out.push({ data: d, hora: h });
    }
  }
  return out;
}

export function lembrete(s: DemoState, a: Agendamento) {
  const p = pac(s, a.paciente);
  waSend(s, p.id, fill(s.config.msgs.lembrete, { servico: srv(s, a.servico).nome, paciente: p.nome, data: fd(a.data), hora: a.hora, sala: linkUrl(a.sala.token) }));
  a.hist.push({ em: now(s), txt: 'Lembrete enviado (WhatsApp demo)', por: s.ui.user });
}

export const fimHora = (a: Pick<Agendamento, 'hora' | 'duracao'>) => m2hm(hm2m(a.hora) + a.duracao);
