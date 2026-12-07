// Consultas e regras puras sobre o estado da demonstração (port de 02-core.js).
// Funções que recebem `s` não dependem de React e podem ser testadas isoladamente.
import { ATIVOS, ESPS } from '@/data/constants';
import { linkUrl } from '@/data/seed';
import type {
  Answer,
  Bloco,
  Cobranca,
  Conversa,
  DemoState,
  Esp,
  Formulario,
  LinkPre,
  ModKey,
  MsgDe,
  Pergunta,
  Usuario,
  Venda,
} from '@/data/types';
import { addDays, fd, spParts } from './dates';

export const today = (s: DemoState) => s.baseDate;
export const now = (s: DemoState) => today(s) + 'T' + spParts().time;
export const rel = (s: DemoState, n: number) => addDays(s.baseDate, n);

export function byId<T extends { id: string | number }>(arr: T[], id: string | number | null | undefined): T | undefined {
  return arr.find((x) => x.id === id);
}
export const pac = (s: DemoState, id: string | null | undefined) =>
  byId(s.pacientes, id) ?? ({ nome: '(paciente)', id: id ?? '' } as unknown as DemoState['pacientes'][number]);
export const usr = (s: DemoState, id: string | null | undefined): Usuario =>
  byId(s.usuarios, id) ?? ({ nome: '—', id: id ?? '' } as Usuario);
export const srv = (s: DemoState, id: string | null | undefined) =>
  byId(s.servicos, id) ?? ({ nome: '—', id: '', esp: 'medicina', duracao: 0, preco: 0, ativo: false } as DemoState['servicos'][number]);
export const me = (s: DemoState) => usr(s, s.ui.user);
export const perfil = (s: DemoState) => byId(s.perfis, me(s).perfil) ?? s.perfis[0];

/** Primeiro nome para saudação ("Dra. Helena Prado" → "Helena"). */
export function firstName(nome: string): string {
  const p = nome.split(' ');
  return p[0].startsWith('Dr') && p.length > 1 ? p[1] : p[0];
}
export function initials(nome: string): string {
  return nome
    .replace(/^Dra?\.\s/, '')
    .split(' ')
    .filter(Boolean)
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function can(s: DemoState, mod: ModKey, act: 'v' | 'e' = 'v'): boolean {
  const p = perfil(s);
  return !!(p.perms[mod] && p.perms[mod][act]);
}
export function isProf(s: DemoState): boolean {
  const u = me(s);
  return ['medica', 'fisio', 'fono'].includes(u.perfil) || (!!u.esp && u.perfil !== 'familiar');
}
export function visPacientes(s: DemoState) {
  const u = me(s);
  if (isProf(s)) return s.pacientes.filter((p) => p.equipe.includes(u.id));
  return s.pacientes;
}
export const seesPac = (s: DemoState, id: string) => visPacientes(s).some((p) => p.id === id);

export function linkSt(s: DemoState, l: Pick<LinkPre, 'status' | 'expira'>): 'ativo' | 'respondido' | 'revogado' | 'expirado' {
  if (l.status === 'ativo' && l.expira < today(s)) return 'expirado';
  return l.status;
}
export function cobSt(s: DemoState, c: Cobranca): Cobranca['status'] | 'vencido' {
  if (c.status === 'pendente' && c.venc < today(s)) return 'vencido';
  return c.status;
}
export function vendaSt(s: DemoState, v: Venda): Venda['status'] {
  if (v.status === 'ativo' && v.fim && v.fim < today(s)) return 'encerrado';
  return v.status;
}
export interface SaldoEsp {
  c: number;
  res: number;
  con: number;
  disp: number;
}
/** Saldo de sessões por especialidade: contratadas, reservadas, concluídas e disponíveis. */
export function saldo(s: DemoState, vId: string): Record<Esp, SaldoEsp> {
  const v = byId(s.vendas, vId);
  const o = {} as Record<Esp, SaldoEsp>;
  ESPS.forEach((e) => {
    const ags = s.agenda.filter((a) => a.venda === vId && a.esp === e);
    const c = v?.composicao[e] || 0;
    const res = ags.filter((a) => ATIVOS.includes(a.status)).length;
    const con = ags.filter((a) => a.status === 'concluido').length;
    o[e] = { c, res, con, disp: c - res - con };
  });
  return o;
}
export function vendaComSaldo(s: DemoState, pid: string, esp: Esp) {
  return s.vendas.find((v) => v.paciente === pid && vendaSt(s, v) === 'ativo' && saldo(s, v.id)[esp].disp > 0);
}
export const convPac = (s: DemoState, pid: string) => s.conversas.find((c) => c.paciente === pid);

/** Registra uma linha na auditoria (muta o rascunho do immer). */
export function log(s: DemoState, acao: string, det: string) {
  s.audit.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), em: now(s), por: s.ui.user, acao, det });
}
/** Próximo ID sequencial ("P" → "P004"). Muta o contador. */
export function nid(s: DemoState, p: string): string {
  s.seq[p] = s.seq[p] || 1;
  const n = s.seq[p]++;
  return p + String(n).padStart(3, '0');
}
export const tok = (p: string) => p + '-' + Math.random().toString(36).slice(2, 6) + Math.random().toString(36).slice(2, 6);
export const fill = (tpl: string, o: Record<string, string | undefined>) => tpl.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);

/** Adiciona mensagem na conversa do paciente (ou do lead), criando a conversa se preciso. */
export function waSend(s: DemoState, pid: string | null, texto: string, de: MsgDe = 'clinica', leadConv?: string): Conversa {
  let c = leadConv ? byId(s.conversas, leadConv) : pid ? convPac(s, pid) : undefined;
  if (!c) {
    const p = pac(s, pid);
    c = {
      id: nid(s, 'W'),
      contato: p.resp?.nome || p.nome,
      tel: p.resp?.tel || p.contato?.tel || '',
      paciente: pid,
      lead: null,
      modo: 'humano',
      msgs: [],
    };
    s.conversas.unshift(c);
  }
  c.msgs.push({ de, texto, em: now(s), por: de === 'clinica' ? s.ui.user : null });
  return c;
}

export function mVersao(s: DemoState, fid: string, v: number) {
  const f = byId(s.formularios, fid);
  return f && (f.versoes.find((x) => x.v === v) || f.versoes[f.versoes.length - 1]);
}
export const lastV = (f: Formulario) => f.versoes[f.versoes.length - 1];
export const allQ = (blocos: Bloco[]) => blocos.flatMap((b) => b.perguntas.map((q) => ({ bloco: b.titulo, ...q })));

export function fmtAns(q: Pick<Pergunta, 'tipo'>, v: Answer | undefined | null): string {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '—';
  if (q.tipo === 'lista') return (v as string[][]).map((r) => r.filter(Boolean).join(' · ')).join('\n') || '—';
  if (Array.isArray(v)) return v.join(', ');
  if (q.tipo === 'data') return v === 'Não sei' ? 'Não sei' : fd(v);
  return String(v);
}

export { linkUrl };
