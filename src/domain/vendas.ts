// Regras de pacotes, vendas, adesão e conversão de leads (port de 04-views-a.js).
import { ESPS, ORIG } from '@/data/constants';
import type { Catalogo, DemoState, Esp, Lead, Paciente, Venda } from '@/data/types';
import { addDays, brl, fd } from './dates';
import { byId, log, nid, now, pac, today, waSend } from './core';

export const valorVenda = (k: Catalogo, opc: Esp[]) => k.preco + k.itens.filter((i) => i.opcional && opc.includes(i.esp)).reduce((t, i) => t + i.precoOpc, 0);

export function criarVenda(s: DemoState, pid: string, k: Catalogo, opc: Esp[], pagador?: string): Venda {
  const comp = {} as Record<Esp, number>;
  k.itens.forEach((i) => {
    if (!i.opcional || opc.includes(i.esp)) comp[i.esp] = (comp[i.esp] || 0) + i.qtd;
  });
  ESPS.forEach((e) => (comp[e] = comp[e] || 0));
  const v: Venda = {
    id: nid(s, 'V'),
    paciente: pid,
    catalogo: k.id,
    nome: k.nome,
    composicao: comp,
    opcionais: opc,
    valor: valorVenda(k, opc),
    vigencia: k.vigencia,
    status: 'proposta',
    criadoEm: now(s),
    adesaoEm: null,
    ativadoEm: null,
    inicio: null,
    fim: null,
    pagador: pagador || 'Particular',
  };
  s.vendas.push(v);
  log(s, 'Proposta/venda criada', `${v.id} · ${pac(s, pid).nome} · ${k.nome} · ${brl(v.valor)}`);
  return v;
}

export function ativarVenda(s: DemoState, v: Venda) {
  if (v.status === 'ativo') return;
  v.status = 'ativo';
  v.ativadoEm = now(s);
  v.inicio = today(s);
  v.fim = addDays(today(s), v.vigencia);
  const p = byId(s.pacientes, v.paciente);
  if (p) p.pendencias = p.pendencias.filter((x) => !/pagamento/i.test(x));
  log(s, 'Pacote ativado', `${v.id} · ${pac(s, v.paciente).nome} · vigência até ${fd(v.fim)}`);
}

/** Registra aceite/adesão, emite cobrança simulada e ativa conforme a regra configurada. */
export function registrarAdesao(s: DemoState, vId: string): { ok: boolean; msg: string } {
  const v = byId(s.vendas, vId);
  if (!v) return { ok: false, msg: 'Venda não encontrada.' };
  if (v.status !== 'proposta') return { ok: false, msg: 'Adesão já registrada para esta venda.' };
  v.adesaoEm = now(s);
  const c = {
    id: nid(s, 'C'),
    paciente: v.paciente,
    venda: v.id,
    valor: v.valor,
    venc: addDays(today(s), s.config.vencDias),
    status: 'pendente' as const,
    nn: 'ASAAS-SIM-' + String(Math.floor(Math.random() * 900000 + 100000)),
    criadoEm: now(s),
    pagoEm: null,
    hist: [{ em: now(s), txt: 'Boleto emitido (Asaas · Simulado)' }],
  };
  s.cobrancas.push(c);
  if (s.config.ativacao === 'adesao') ativarVenda(s, v);
  else v.status = 'aguardando';
  const p = pac(s, v.paciente);
  waSend(s, p.id, `Adesão registrada para ${v.nome}. Boleto fictício (Asaas · Simulado) de ${brl(v.valor)} com vencimento em ${fd(c.venc)}.`);
  log(s, 'Adesão registrada', `${v.id} · ${p.nome} · cobrança ${c.id}`);
  return { ok: true, msg: `Adesão registrada. Cobrança ${c.id} emitida (simulada).` };
}

export interface ConvertInput {
  nome: string;
  idade?: number | string | null;
  linha: Paciente['linha'];
  tel?: string;
  respNome?: string;
  respVinc?: string;
  equipe?: string[];
}

/** Converte lead em paciente uma única vez, preservando origem e transformando a proposta em venda. */
export function convertLead(s: DemoState, l: Lead, d: ConvertInput): Paciente | { dup: Paciente } {
  if (l.paciente) return byId(s.pacientes, l.paciente)!;
  const dup = s.pacientes.find((p) => p.nome.trim().toLowerCase() === d.nome.trim().toLowerCase());
  if (dup) return { dup };
  const id = nid(s, 'P');
  const p: Paciente = {
    id,
    nome: d.nome.trim(),
    idade: Number(d.idade) || null,
    linha: d.linha,
    origem: l.origem,
    origemDet: l.origemDet,
    contato: { tel: d.tel || l.tel, email: l.email || '' },
    resp: d.respNome ? { nome: d.respNome, vinculo: d.respVinc || 'Familiar', tel: l.tel, email: l.email || '' } : null,
    equipe: d.equipe && d.equipe.length ? d.equipe : ['U01'],
    alta: { hospital: '', motivo: '', internacao: '', data: '' },
    resumo: '',
    objetivo: { informado: '', revisado: '', por: null, em: null },
    pendencias: ['Completar dados da alta', 'Enviar pré-consulta'],
    anamnese: {},
    anexos: [],
    criadoEm: now(s),
    lead: l.id,
  };
  s.pacientes.push(p);
  l.paciente = id;
  l.etapa = 'convertido';
  const c = byId(s.conversas, l.conv);
  if (c) {
    c.paciente = id;
    c.msgs.push({ de: 'sistema', texto: `Lead ${l.id} convertido em paciente ${id}. Origem preservada: ${ORIG[l.origem]}.`, em: now(s) });
  }
  if (l.proposta) {
    const k = byId(s.catalogo, l.proposta.catalogo);
    if (k) criarVenda(s, id, k, l.proposta.opc || [], l.proposta.pagador);
  }
  log(s, 'Lead convertido em paciente', `${l.id} → ${id} · ${p.nome} · origem ${ORIG[l.origem]}`);
  return p;
}

export function contratoTexto(s: DemoState, v: Venda): string {
  const p = pac(s, v.paciente);
  const prop = v.status === 'proposta';
  const comp = ESPS.filter((e) => v.composicao[e])
    .map((e) => `${v.composicao[e]} sessão(ões) de ${{ medicina: 'Medicina', fisioterapia: 'Fisioterapia', fonoaudiologia: 'Fonoaudiologia' }[e]}`)
    .join('; ');
  return `${prop ? 'PROPOSTA COMERCIAL' : 'CONTRATO DE ADESÃO'} — MODELO DE DEMONSTRAÇÃO

Contratada: Clínica Recomeço | Pós-Alta (marca fictícia)
Paciente: ${p.nome} (${p.id})
Responsável: ${p.resp ? p.resp.nome + ' (' + p.resp.vinculo + ')' : '—'}
Origem do cadastro: ${ORIG[p.origem]}

Pacote: ${v.nome} (${v.id})
Composição contratada: ${comp}
Valor: ${brl(v.valor)}
Pagador: ${v.pagador}
Vigência: ${v.vigencia} dias a partir da ativação${v.inicio ? ` (${fd(v.inicio)} a ${fd(v.fim)})` : ''}
Regra de ativação: ${s.config.ativacao === 'pagamento' ? 'após confirmação do pagamento' : 'na adesão'}

As sessões são agendadas conforme disponibilidade. Agendamento reserva sessão; conclusão consome; cancelamento ou falta libera a reserva (regra de demonstração).

${v.adesaoEm ? 'Aceite registrado (simulado) em ' + v.adesaoEm.replace('T', ' ') : 'Aguardando aceite.'}

Documento fictício, sem validade jurídica.`;
}
