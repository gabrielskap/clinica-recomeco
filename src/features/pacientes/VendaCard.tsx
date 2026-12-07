import { CalendarPlus, FileText, FileSignature, Receipt } from 'lucide-react';
import { useS } from '@/store';
import { ESP, ESPS } from '@/data/constants';
import type { Venda } from '@/data/types';
import { can, cobSt, saldo, vendaSt } from '@/domain/core';
import { brl, fd } from '@/domain/dates';
import { Button, Card, LinkButton, StatusBadge, espDot, cn } from '@/components/ui';
import { openModal } from '../modals';
import { adesao } from './pacModals';
import { abrirNovoAg } from '../agenda/agendaModals';

/** Cartão do pacote vendido com saldo por especialidade. */
export function VendaCard({ v }: { v: Venda }) {
  const s = useS();
  const sl = saldo(s, v.id);
  const st = vendaSt(s, v);
  const ex = can(s, 'pacotes', 'e');
  const cob = s.cobrancas.filter((c) => c.venda === v.id && c.status !== 'cancelado').slice(-1)[0];
  const esps = ESPS.filter((e) => sl[e].c > 0 || sl[e].res + sl[e].con > 0);
  return (
    <Card as="article" aria-labelledby={`venda-${v.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h3 id={`venda-${v.id}`} className="text-base">
            {v.nome} <span className="font-normal text-muted">· {v.id}</span>
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            {brl(v.valor)} · vigência {v.vigencia} dias{v.inicio ? ` · ${fd(v.inicio)} a ${fd(v.fim)}` : ''} · pagador: {v.pagador}
            {v.opcionais.length ? ' · opcionais: ' + v.opcionais.map((e) => ESP[e]).join(', ') : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={st} />
          {cob && (
            <span className="flex items-center gap-1.5 text-sm text-muted">
              Cobrança {cob.id}: <StatusBadge status={cobSt(s, cob)} />
            </span>
          )}
        </div>
      </div>
      <div className="px-5 py-4">
        <div className="overflow-x-auto" role="region" aria-label={`Saldo de sessões do pacote ${v.id}`} tabIndex={0}>
        <table className="data-table">
          <caption className="sr-only">Saldo de sessões do pacote {v.id}</caption>
          <thead>
            <tr>
              <th scope="col">Especialidade</th>
              <th scope="col" className="num">
                Contratadas
              </th>
              <th scope="col" className="num">
                Reservadas
              </th>
              <th scope="col" className="num">
                Concluídas
              </th>
              <th scope="col" className="num">
                Disponíveis
              </th>
              <th scope="col" className="hidden w-[28%] sm:table-cell">
                Uso
              </th>
            </tr>
          </thead>
          <tbody>
            {esps.map((e) => {
              const x = sl[e];
              const w = (n: number) => (x.c ? Math.round((n / x.c) * 100) : 0);
              return (
                <tr key={e} data-saldo={`${v.id}-${e}`}>
                  <th scope="row" className="!bg-transparent !text-[15px] !font-normal !text-ink">
                    <span className="inline-flex items-center gap-2">
                      <span className={cn('size-2 rounded-full', espDot[e])} aria-hidden="true" />
                      {ESP[e]}
                    </span>
                  </th>
                  <td className="num">{x.c}</td>
                  <td className="num">{x.res}</td>
                  <td className="num">{x.con}</td>
                  <td className="num font-bold">{x.disp}</td>
                  <td className="hidden sm:table-cell">
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${x.con} concluídas e ${x.res} reservadas de ${x.c}`}>
                      <span className="bg-success" style={{ width: w(x.con) + '%' }} />
                      <span className="bg-warning/70" style={{ width: w(x.res) + '%' }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <p className="mt-2 hidden gap-4 text-[13px] text-muted sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-success" aria-hidden="true" /> Concluídas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-warning/70" aria-hidden="true" /> Reservadas
          </span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface px-5 py-3 rounded-b-[var(--radius-card)]">
        <Button size="sm" icon={<FileText />} onClick={() => openModal('contrato', { id: v.id })}>
          {v.status === 'proposta' ? 'Ver proposta' : 'Ver contrato de exemplo'}
        </Button>
        {ex && v.status === 'proposta' && (
          <Button size="sm" variant="primary" icon={<FileSignature />} onClick={() => adesao(v.id)}>
            Registrar adesão
          </Button>
        )}
        {v.status === 'aguardando' && can(s, 'financeiro') && (
          <LinkButton size="sm" to="/financeiro?aba=rec" icon={<Receipt />}>
            Ver cobrança
          </LinkButton>
        )}
        {st === 'ativo' && can(s, 'agenda', 'e') && (
          <Button size="sm" variant="primary" icon={<CalendarPlus />} onClick={() => abrirNovoAg({ p: v.paciente, v: v.id })}>
            Agendar sessão do pacote
          </Button>
        )}
        {st === 'aguardando' && (
          <span className="text-[13px] text-muted">
            Agendamento liberado após a ativação (regra: {s.config.ativacao === 'pagamento' ? 'ativa no pagamento' : 'ativa na adesão'}).
          </span>
        )}
      </div>
    </Card>
  );
}
