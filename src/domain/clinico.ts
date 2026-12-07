// Regras clínicas: evoluções, linha do tempo, revisão de pré-consulta e IA simulada (port de 05-views-b.js).
import { AGST, DOCT, ESP } from '@/data/constants';
import type { Agendamento, DemoState, Esp, Evolucao, Paciente } from '@/data/types';
import { allQ, byId, fmtAns, lastV, linkSt, log, me, mVersao, nid, now, pac, srv, usr } from './core';

export const DITADO: Record<string, string> = {
  motivo: 'Consulta de acompanhamento pós-alta solicitada pela família (texto fictício de ditado).',
  historia: 'Familiar relata alta recente e uso de andador; refere dificuldade para levantar da cadeira. Conteúdo simulado.',
  achados: 'Relato de dor leve ao levantar e insegurança na marcha, segundo a filha (simulado).',
  avaliacao: 'Registro de avaliação fictício para demonstração; a decisão é da profissional.',
  plano: 'Plano registrado pela profissional (texto fictício, sem orientação terapêutica).',
  mobilidade: 'Deambula com andador em ambiente interno (relato simulado).',
  funcionalidade: 'Transferência cadeira–pé com ajuda de familiar (texto fictício).',
  evolucao: 'Sessão inicial; parâmetros registrados para comparação (simulado).',
  meta: 'Meta registrada pela profissional (texto fictício).',
  comunicacao: 'Comunicação preservada segundo a família (texto simulado).',
  alimentacao: 'Família não relata engasgos nas refeições (simulado).',
};

/** Evolução do usuário atual para o paciente/atendimento; cria rascunho se `create`. */
export function evoFor(s: DemoState, pid: string, agId: string | null, create: boolean): Evolucao | undefined {
  const u = me(s);
  const esp = u.esp;
  let e = s.evolucoes.find((x) => x.paciente === pid && (agId ? x.ag === agId : !x.ag) && x.esp === esp && x.autor === u.id && (x.status === 'rascunho' || !!agId));
  if (!e && create && esp) {
    const f = s.formularios.find((f) => f.tipo === 'evolucao' && f.ativo && f.assoc.esp.includes(esp));
    if (!f) return undefined;
    e = {
      id: nid(s, 'E'),
      paciente: pid,
      ag: agId,
      esp,
      autor: u.id,
      modelo: f.id,
      mv: lastV(f).v,
      status: 'rascunho',
      campos: {},
      criadoEm: now(s),
      finalizadaEm: null,
      versao: 0,
      assinatura: null,
      adendos: [],
    };
    s.evolucoes.push(e);
  }
  return e;
}

export function evoQuestions(s: DemoState, e: Pick<Evolucao, 'modelo' | 'mv'>) {
  const mv = mVersao(s, e.modelo, e.mv);
  return mv ? allQ(mv.blocos) : [];
}

/** Modelo de evolução para a especialidade (quando ainda não há rascunho). */
export function evoModelFor(s: DemoState, esp: Esp) {
  return s.formularios.find((f) => f.tipo === 'evolucao' && f.ativo && f.assoc.esp.includes(esp));
}

export interface TLItem {
  em: string;
  tipo: 'alta' | 'pacote' | 'pre' | 'atendimento' | 'evolucao' | 'documento';
  esp?: Esp | null;
  titulo: string;
  autor?: string;
  origem: string;
  estado: string;
  det?: Array<[string, string]>;
  detTexto?: string;
}

export function timeline(s: DemoState, p: Paciente): TLItem[] {
  const o: TLItem[] = [];
  if (p.alta?.data) o.push({ em: p.alta.data + 'T12:00', tipo: 'alta', titulo: 'Alta hospitalar', autor: 'Informado no cadastro', origem: p.alta.hospital || '—', estado: 'registrado' });
  s.vendas
    .filter((v) => v.paciente === p.id && v.ativadoEm)
    .forEach((v) => o.push({ em: v.ativadoEm!, tipo: 'pacote', titulo: `Pacote ativado · ${v.nome}`, autor: 'Operação', origem: v.id, estado: 'ativo' }));
  s.links
    .filter((l) => l.paciente === p.id)
    .forEach((l) => {
      o.push({ em: l.criadoEm, tipo: 'pre', titulo: `Link de pré-consulta gerado (${l.id})`, autor: usr(s, l.criadoPor).nome, origem: 'Pré-consulta por link', estado: linkSt(s, l) });
      if (l.respondidoEm)
        o.push({
          em: l.respondidoEm,
          tipo: 'pre',
          titulo: `Pré-consulta respondida por ${l.respondente?.nome}`,
          autor: l.respondente?.nome,
          origem: `${l.id} · v${l.versao}`,
          estado: l.revisao?.status === 'revisada' ? 'revisada' : 'enviada pela família · aguardando revisão',
        });
      if (l.revisao?.status === 'revisada' && l.revisao.em)
        o.push({ em: l.revisao.em, tipo: 'pre', titulo: `Pré-consulta revisada · ${l.revisao.incorporados.length} campo(s) incorporado(s)`, autor: usr(s, l.revisao.por).nome, origem: l.id, estado: 'revisada' });
    });
  s.agenda
    .filter((a) => a.paciente === p.id)
    .forEach((a) =>
      o.push({ em: a.data + 'T' + a.hora, tipo: 'atendimento', esp: a.esp, titulo: `${srv(s, a.servico).nome} · ${AGST[a.status]}`, autor: usr(s, a.prof).nome, origem: a.id + (a.venda ? ' · ' + a.venda : ''), estado: AGST[a.status] }),
    );
  s.evolucoes
    .filter((e) => e.paciente === p.id && e.status === 'finalizada')
    .forEach((e) => {
      const qs = evoQuestions(s, e);
      o.push({
        em: e.finalizadaEm!,
        tipo: 'evolucao',
        esp: e.esp,
        titulo: `Evolução de ${ESP[e.esp]} finalizada`,
        autor: usr(s, e.autor).nome + ' · ' + (byId(s.perfis, usr(s, e.autor).perfil)?.nome || ''),
        origem: e.ag ? 'Atendimento ' + e.ag : 'Registro avulso',
        estado: `finalizada · v${e.versao} · assinatura simulada`,
        det: qs.map((q) => [q.texto, e.campos[q.id] || '—']),
      });
      e.adendos.forEach((ad) => o.push({ em: ad.em, tipo: 'evolucao', esp: e.esp, titulo: `Adendo à evolução ${e.id}`, autor: usr(s, ad.autor).nome, origem: e.id, estado: 'adendo', detTexto: ad.texto }));
    });
  s.documentos
    .filter((d) => d.paciente === p.id)
    .forEach((d) => o.push({ em: d.criadoEm, tipo: 'documento', esp: usr(s, d.autor).esp, titulo: `${DOCT[d.tipo]} · ${d.titulo}`, autor: usr(s, d.autor).nome, origem: d.id, estado: d.status }));
  return o.sort((a, b) => b.em.localeCompare(a.em));
}

/** Incorpora campos selecionados da pré-consulta à anamnese, preservando a resposta original. */
export function revisarPre(s: DemoState, linkId: string, ids: string[]) {
  const l = byId(s.links, linkId)!;
  const p = byId(s.pacientes, l.paciente)!;
  const qs = allQ(mVersao(s, l.modelo, l.versao)!.blocos);
  ids.forEach((id) => {
    const q = qs.find((x) => x.id === id);
    if (!q) return;
    p.anamnese[id] = { texto: q.texto, valor: fmtAns(q, l.respostas?.[id]), origem: `Pré-consulta ${l.id} · v${l.versao} · ${l.respondente?.nome}`, por: s.ui.user, em: now(s) };
  });
  if (ids.includes('g22') && !p.objetivo.informado) p.objetivo.informado = String(l.respostas?.g22 ?? '');
  l.revisao = { status: 'revisada', por: s.ui.user, em: now(s), incorporados: ids };
  p.pendencias = p.pendencias.filter((x) => !/pré-consulta/i.test(x));
  log(s, 'Pré-consulta revisada', `${l.id} · ${p.nome} · ${ids.length} campo(s) incorporado(s)`);
}

export function iaGerar(s: DemoState, a: Agendamento) {
  if (a.ia.etapa !== 'nenhum') return;
  const p = pac(s, a.paciente);
  const prof = usr(s, a.prof).nome;
  const fam = p.resp?.nome || 'Familiar';
  a.ia.transcricao = `[00:00] ${prof}: Bom dia. Quem está conosco hoje?
[00:08] ${fam}: Sou eu, ${p.resp?.vinculo?.toLowerCase() || 'familiar'} de ${p.nome.split(' ')[0]}. Ela está aqui do meu lado.
[00:20] ${prof}: Como foram os dias desde a alta?
[00:26] ${fam}: Ela está usando o andador, mas tem dificuldade para levantar da cadeira.
[01:10] ${prof}: Entendi. Vou registrar e combinamos os próximos passos com a equipe.
[01:40] (fim do trecho fictício)`;
  a.ia.resumo = `Resumo gerado (rascunho, texto fictício):
- Familiar relata uso de andador após a alta.
- Relata dificuldade para levantar da cadeira.
- Profissional registrará evolução e alinhará próximos passos com a equipe.`;
  a.ia.etapa = 'gerado';
  a.hist.push({ em: now(s), txt: 'Transcrição e resumo gerados (IA simulada) · rascunho', por: s.ui.user });
}

/** Campo da evolução que recebe o resumo aprovado. */
export const IA_FIELD: Record<Esp, string> = { medicina: 'historia', fisioterapia: 'evolucao', fonoaudiologia: 'evolucao' };
