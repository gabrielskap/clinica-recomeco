import { Video } from 'lucide-react';
import { useS } from '@/store';
import { ATIVOS } from '@/data/constants';
import type { Agendamento } from '@/data/types';
import { can, me, pac, srv, usr } from '@/domain/core';
import { fdw } from '@/domain/dates';
import { fimHora } from '@/domain/agenda';
import { Button, EspBadge, LinkButton, StatusBadge, cn, espBar } from '@/components/ui';
import { openModal } from '../modals';

/** Linha de agendamento usada no painel, ficha do paciente e listas. */
export function AgLine({ a, showDate, variant = 'default' }: { a: Agendamento; showDate?: boolean; variant?: 'default' | 'painel' }) {
  const s = useS();
  const p = pac(s, a.paciente);
  const sv = srv(s, a.servico);
  const profissional = usr(s, a.prof).nome;
  const pacote = a.venda ? 'Pacote ' + a.venda : 'Avulso';
  const podeSala = can(s, 'clinico') && ATIVOS.includes(a.status) && (a.prof === me(s).id || can(s, 'agenda', 'e'));
  const painel = variant === 'painel';
  return (
    <li
      className={
        painel
          ? 'grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 px-4 py-4 sm:gap-x-4 sm:px-5 @min-[35rem]:grid-cols-[auto_minmax(0,1fr)_auto]'
          : cn('flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 py-3 pr-1 pl-4', espBar[a.esp])
      }
    >
      <div className={painel ? 'min-w-16 rounded-lg bg-surface-2 px-2 py-1.5 text-center' : 'w-20 shrink-0'}>
        {showDate && <div className="text-[13px] text-muted">{fdw(a.data)}</div>}
        <div className={cn('font-bold tabular-nums', painel && 'text-lg leading-tight')}>{a.hora}</div>
        <div className="text-[12px] text-muted tabular-nums">até {fimHora(a)}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className={cn('font-bold', painel && 'leading-snug wrap-anywhere')}>
          {p.nome} <span className={cn('font-normal text-muted', painel && 'text-[13px]')}>({a.paciente})</span>
        </div>
        {painel ? (
          <p className="mt-1 text-sm leading-5 text-muted wrap-anywhere">{[sv.nome, profissional, pacote].join(' · ')}</p>
        ) : (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
            <span>{sv.nome}</span>
            <span aria-hidden="true">·</span>
            <span>{profissional}</span>
            <span aria-hidden="true">·</span>
            <span>{pacote}</span>
          </div>
        )}
      </div>
      <div className={cn('flex flex-wrap gap-2', painel ? 'col-span-2 flex-col items-start @min-[35rem]:col-span-1 @min-[35rem]:items-end' : 'items-center')}>
        <div className={painel ? 'flex flex-wrap items-center gap-1.5' : 'contents'}>
          <span className={painel ? 'inline-flex' : 'hidden sm:inline-flex'}>
            <EspBadge esp={a.esp} />
          </span>
          <StatusBadge status={a.status} />
        </div>
        <div className={painel ? 'flex flex-wrap items-center gap-2' : 'contents'}>
          <Button size="sm" onClick={() => openModal('agDet', { id: a.id })} aria-label={`Detalhes do agendamento de ${p.nome} às ${a.hora}`}>
            Detalhes
          </Button>
          {podeSala && (
            <LinkButton
              size="sm"
              variant={painel ? 'soft' : 'primary'}
              to={`/agenda/sala/${a.id}`}
              icon={<Video />}
              aria-label={`Abrir sala de ${p.nome} às ${a.hora}`}
            >
              Abrir sala
            </LinkButton>
          )}
        </div>
      </div>
    </li>
  );
}
