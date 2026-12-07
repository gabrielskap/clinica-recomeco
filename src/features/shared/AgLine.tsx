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
export function AgLine({ a, showDate }: { a: Agendamento; showDate?: boolean }) {
  const s = useS();
  const p = pac(s, a.paciente);
  const sv = srv(s, a.servico);
  const podeSala = can(s, 'clinico') && ATIVOS.includes(a.status) && (a.prof === me(s).id || can(s, 'agenda', 'e'));
  return (
    <li className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 py-3 pr-1 pl-4', espBar[a.esp])}>
      <div className="w-20 shrink-0">
        {showDate && <div className="text-[13px] text-muted">{fdw(a.data)}</div>}
        <div className="font-bold tabular-nums">{a.hora}</div>
        <div className="text-[12px] text-muted tabular-nums">até {fimHora(a)}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-bold">
          {p.nome} <span className="font-normal text-muted">({a.paciente})</span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          <span>{sv.nome}</span>
          <span aria-hidden="true">·</span>
          <span>{usr(s, a.prof).nome}</span>
          <span aria-hidden="true">·</span>
          <span>{a.venda ? 'Pacote ' + a.venda : 'Avulso'}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden sm:inline-flex">
          <EspBadge esp={a.esp} />
        </span>
        <StatusBadge status={a.status} />
        <Button size="sm" onClick={() => openModal('agDet', { id: a.id })} aria-label={`Detalhes do agendamento de ${p.nome} às ${a.hora}`}>
          Detalhes
        </Button>
        {podeSala && (
          <LinkButton size="sm" variant="primary" to={`/agenda/sala/${a.id}`} icon={<Video />} aria-label={`Abrir sala de ${p.nome} às ${a.hora}`}>
            Abrir sala
          </LinkButton>
        )}
      </div>
    </li>
  );
}
