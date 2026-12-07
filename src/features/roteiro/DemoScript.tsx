import { Check, Circle, Eye } from 'lucide-react';
import { useS } from '@/store';
import { useUI } from '@/store/ui';
import { useGoto } from '@/app/useGoto';
import { byId, linkSt } from '@/domain/core';
import { Badge, Button, cn } from '@/components/ui';
import type { DemoState, Esp } from '@/data/types';

interface Item {
  label: string;
  go?: { to: string; u: string; label: string };
  done: boolean;
  manual?: boolean;
  note?: string;
}
interface Step {
  k: string;
  t: string;
  items: Item[];
}

export function scriptSteps(s: DemoState): Step[] {
  const L1 = byId(s.links, 'L001')!;
  const A1 = byId(s.agenda, 'A001')!;
  const evo = (p: string, e: Esp) => s.evolucoes.some((x) => x.paciente === p && x.esp === e && x.status === 'finalizada');
  const agP1 = (e: Esp) => s.agenda.filter((a) => a.paciente === 'P001' && a.esp === e);
  const docP1 = s.documentos.find((d) => d.paciente === 'P001' && d.status === 'liberado' && d.links.some((l) => l.status === 'ativo'));
  const ld = byId(s.leads, 'LD004');
  const c2 = byId(s.cobrancas, 'C002');
  const v2 = byId(s.vendas, 'V002');
  const f1 = byId(s.formularios, 'F001')!;
  return [
    {
      k: 'A',
      t: 'Pré-consulta respondida pela família',
      items: [
        { label: 'Abrir pacote e agendamento de Celina (Operações)', go: { to: '/pacientes/P001?aba=pacotes', u: 'U04', label: 'Ir' }, done: true },
        { label: 'Abrir o link como Marina (familiar)', go: { to: '/l/' + L1.token, u: 'U06', label: 'Abrir link' }, done: linkSt(s, L1) !== 'ativo' || !!L1.rascunho },
        { label: 'Preencher e enviar o questionário', go: { to: '/l/' + L1.token, u: 'U06', label: 'Continuar' }, done: L1.status === 'respondido' },
        { label: 'Revisar como médica e incorporar campos', go: { to: '/prontuarios/P001?aba=pre', u: 'U01', label: 'Revisar' }, done: L1.revisao?.status === 'revisada' },
      ],
    },
    {
      k: 'B',
      t: 'Consulta médica, gravação, evolução e relatório',
      items: [
        { label: 'Abrir a consulta de Celina e confirmar presença', go: { to: '/agenda/sala/A001', u: 'U01', label: 'Abrir sala' }, done: A1.sala.presenca },
        { label: 'Simular autorização e gravação', go: { to: '/agenda/sala/A001', u: 'U01', label: 'Sala' }, done: A1.sala.grav.st === 'encerrada' },
        { label: 'Encerrar: sessão passa de reservada a concluída', go: { to: '/agenda/sala/A001', u: 'U01', label: 'Sala' }, done: A1.status === 'concluido' },
        { label: 'Revisar transcrição/resumo e inserir no prontuário', go: { to: '/agenda/sala/A001', u: 'U01', label: 'Sala' }, done: A1.ia.etapa === 'inserido' },
        { label: 'Finalizar a evolução médica', go: { to: '/agenda/sala/A001', u: 'U01', label: 'Sala' }, done: evo('P001', 'medicina') },
        { label: 'Gerar, liberar e compartilhar relatório', go: { to: '/prontuarios/P001?aba=docs', u: 'U01', label: 'Documentos' }, done: !!docP1 },
        {
          label: 'Abrir o documento pelo link externo',
          go: docP1 ? { to: '/l/' + docP1.links.find((l) => l.status === 'ativo')!.token, u: 'U06', label: 'Abrir' } : undefined,
          note: docP1 ? undefined : 'gere o link antes',
          done: !!docP1 && docP1.links.some((l) => l.acessos > 0),
        },
      ],
    },
    {
      k: 'C',
      t: 'Fisio e fono: agenda, evoluções e repasses',
      items: [
        { label: 'Agendar fisio e fono para Celina (teste conflito às 14:00 com Lívia)', go: { to: '/agenda', u: 'U04', label: 'Agenda' }, done: agP1('fisioterapia').length > 0 && agP1('fonoaudiologia').length > 0 },
        { label: 'Cancelar um agendamento e conferir o saldo recomposto', go: { to: '/pacientes/P001?aba=pacotes', u: 'U04', label: 'Pacote' }, done: s.agenda.some((a) => a.paciente === 'P001' && a.status === 'cancelado') },
        { label: 'Como Lívia: atender e finalizar evolução de fisio', go: { to: '/agenda', u: 'U02', label: 'Agenda de Lívia' }, done: evo('P001', 'fisioterapia') },
        { label: 'Como Clara: atender e finalizar evolução de fono', go: { to: '/agenda', u: 'U03', label: 'Agenda de Clara' }, done: evo('P001', 'fonoaudiologia') },
        { label: 'Ver as duas evoluções na linha do tempo da médica', go: { to: '/prontuarios/P001?aba=tl', u: 'U01', label: 'Linha do tempo' }, done: evo('P001', 'fisioterapia') && evo('P001', 'fonoaudiologia') },
        { label: 'Conferir repasse de cada parceira no financeiro', go: { to: '/financeiro?aba=rep', u: 'U04', label: 'Repasses' }, done: s.repasses.filter((r) => r.paciente === 'P001').length >= 2 },
      ],
    },
    {
      k: 'D',
      t: 'Cobrança e ativação de Osvaldo',
      items: [
        { label: 'Ver totais e simular pagamento do boleto (Operações)', go: { to: '/financeiro?aba=rec', u: 'U04', label: 'Financeiro' }, done: c2?.status === 'pago' },
        { label: 'Conferir pacote ativo e saldo para agendar', go: { to: '/pacientes/P002?aba=pacotes', u: 'U04', label: 'Pacote' }, done: v2?.status === 'ativo' },
        { label: 'Conferir e quitar o repasse de Irene (Lívia, R$ 50)', go: { to: '/financeiro?aba=rep', u: 'U04', label: 'Repasses' }, done: byId(s.repasses, 'R001')?.status === 'pago' },
      ],
    },
    {
      k: 'E',
      t: 'Lead do convênio, assistente e satisfação',
      items: [
        { label: 'Abrir a conversa de Álvaro e converter o lead', go: { to: '/captacao?aba=conv&conv=W004', u: 'U04', label: 'Captação' }, done: !!ld?.paciente },
        {
          label: 'Acompanhar origem e proposta no cadastro',
          go: ld?.paciente ? { to: '/pacientes/' + ld.paciente, u: 'U04', label: 'Cadastro' } : undefined,
          note: ld?.paciente ? undefined : 'após converter',
          done: !!ld?.paciente,
        },
        { label: 'Testar o assistente de agendamento (conversa de Neusa)', go: { to: '/captacao?aba=conv&conv=W005', u: 'U04', label: 'Assistente' }, done: s.agenda.some((a) => a.viaAssistente) },
        { label: 'Gerar e responder uma pesquisa de satisfação', go: { to: '/captacao?aba=pesq', u: 'U04', label: 'Pesquisas' }, done: s.pesquisas.filter((q) => q.status === 'respondida').length > 1 },
      ],
    },
    {
      k: 'F',
      t: 'Versões, links inválidos, acessos e SaaS',
      items: [
        { label: 'Publicar nova versão da pré-consulta', go: { to: '/formularios/F001', u: 'U05', label: 'Editor' }, done: f1.versoes.length > 1 },
        { label: 'Conferir que respostas antigas mantêm a versão 1', go: { to: '/prontuarios/P002?aba=pre', u: 'U01', label: 'Prontuário de Osvaldo' }, done: f1.versoes.length > 1 },
        { label: 'Testar link expirado', go: { to: '/l/pc-irene-old-91aa', u: 'U06', label: 'Abrir' }, done: false, manual: true },
        { label: 'Testar link revogado (documento)', go: { to: '/l/dc-irene-x9q1', u: 'U06', label: 'Abrir' }, done: false, manual: true },
        { label: 'Conferir que Operações só vê dados administrativos', go: { to: '/pacientes/P003', u: 'U04', label: 'Paciente como Operações' }, done: false, manual: true },
        { label: 'No modo SaaS, alternar clínicas e conferir isolamento', go: { to: '/saas', u: 'U07', label: 'Visão SaaS' }, done: false, manual: true },
      ],
    },
  ];
}

export function DemoScript() {
  const s = useS();
  const goto = useGoto();
  const close = () => useUI.getState().set({ scriptOpen: false });
  const steps = scriptSteps(s);
  return (
    <div className="space-y-4">
      {steps.map((st) => {
        const n = st.items.filter((i) => i.done).length;
        const total = st.items.filter((i) => !i.manual).length;
        return (
          <section key={st.k} aria-labelledby={`rt-${st.k}`} className="rounded-xl border border-line">
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
              <h3 id={`rt-${st.k}`} className="text-base">
                <span className="mr-1.5 inline-grid size-6 place-items-center rounded-md bg-primary-soft text-[13px] text-primary" aria-hidden="true">
                  {st.k}
                </span>
                <span className="sr-only">Cenário {st.k}: </span>
                {st.t}
              </h3>
              <Badge tone={n >= total ? 'success' : 'neutral'}>
                <span className="sr-only">Concluídos </span>
                {Math.min(n, total)}/{total}
              </Badge>
            </div>
            <ol className="divide-y divide-line">
              {st.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                  <span
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full',
                      it.done ? 'bg-success text-white' : it.manual ? 'bg-info-soft text-info' : 'border-2 border-line-strong/50 text-transparent',
                    )}
                  >
                    {it.done ? <Check className="size-3.5" aria-hidden="true" /> : it.manual ? <Eye className="size-3.5" aria-hidden="true" /> : <Circle className="size-2" aria-hidden="true" />}
                    <span className="sr-only">{it.done ? 'Concluído:' : it.manual ? 'Verificação visual:' : 'Pendente:'}</span>
                  </span>
                  <span className="min-w-0 flex-1 text-[15px]">{it.label}</span>
                  {it.go ? (
                    <Button
                      size="sm"
                      variant={it.done ? 'ghost' : 'secondary'}
                      onClick={() => {
                        close();
                        goto(it.go!.to, it.go!.u);
                      }}
                      aria-label={`${it.go.label}: ${it.label}`}
                    >
                      {it.go.label}
                    </Button>
                  ) : (
                    <span className="text-[13px] text-muted">{it.note}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      <p className="text-[13px] text-muted">
        Itens com <Eye className="inline size-3.5 align-[-2px] text-info" aria-label="olho" /> são verificações visuais e não mudam registros.
      </p>
    </div>
  );
}
