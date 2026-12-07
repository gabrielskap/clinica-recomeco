import { useSearchParams } from 'react-router';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useS } from '@/store';
import { AGST, DOWL, ESP, ESPS } from '@/data/constants';
import type { Agendamento } from '@/data/types';
import { can, isProf, me, pac, seesPac, srv, today, usr } from '@/domain/core';
import { addDays, dow, fd, fdLong } from '@/domain/dates';
import { fimHora } from '@/domain/agenda';
import { Badge, Button, EmptyState, Field, IconButton, Input, Select, StatusBadge, cn, espBar, espDot } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal } from '../modals';
import { abrirNovoAg } from './agendaModals';

function EventButton({ a, compact }: { a: Agendamento; compact?: boolean }) {
  const s = useS();
  const p = pac(s, a.paciente);
  const prof = usr(s, a.prof).nome;
  const off = a.status === 'cancelado' || a.status === 'falta';
  return (
    <button
      type="button"
      onClick={() => openModal('agDet', { id: a.id })}
      className={cn(
        'w-full rounded-lg border border-l-4 border-line bg-white px-3 py-2 text-left shadow-[var(--shadow-card)] transition-colors hover:border-primary/40 hover:bg-primary-soft/30',
        espBar[a.esp],
        off && 'opacity-60',
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn('font-bold tabular-nums', off && 'line-through')}>{a.hora}</span>
        <span className="sr-only">, {ESP[a.esp]}, </span>
        {!compact && <span className="text-[12px] text-muted tabular-nums">até {fimHora(a)}</span>}
      </div>
      <div className={cn('truncate text-[15px] font-bold', off && 'line-through')}>{p.nome}</div>
      <div className="truncate text-[13px] text-muted">
        {srv(s, a.servico).nome} · {prof.replace('Dra. ', '')}
      </div>
      <div className="mt-1.5">
        <StatusBadge status={a.status} />
      </div>
    </button>
  );
}

export function AgendaPage() {
  const s = useS();
  const [sp, setSp] = useSearchParams();
  const hj = today(s);
  const d = sp.get('data') || hj;
  const visao = sp.get('visao') === 'semana' ? 'semana' : 'dia';
  const fp = sp.has('prof') ? sp.get('prof')! : isProf(s) ? me(s).id : '';
  const fe = sp.get('esp') || '';
  const fs = sp.get('st') || '';
  const set = (o: Record<string, string>) => {
    const n = new URLSearchParams(sp);
    Object.entries(o).forEach(([k, v]) => n.set(k, v));
    setSp(n, { replace: true });
  };
  const flt = (a: Agendamento) => (!fp || a.prof === fp) && (!fe || a.esp === fe) && (!fs || a.status === fs) && seesPac(s, a.paciente);
  const step = visao === 'semana' ? 7 : 1;
  const ini = addDays(d, -((dow(d) + 6) % 7));

  return (
    <>
      <PageHeader
        title="Agenda e teleatendimento"
        description="Horários de São Paulo. Agendar reserva sessão do pacote; concluir consome; cancelar ou falta libera a reserva."
        actions={
          can(s, 'agenda', 'e') && (
            <Button variant="primary" icon={<CalendarPlus />} onClick={() => abrirNovoAg({ data: d })}>
              Novo agendamento
            </Button>
          )
        }
      />
      <div className="mb-5 space-y-4 rounded-[var(--radius-card)] border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Visualização" className="inline-flex rounded-lg border border-line-strong/50 p-0.5">
            {(['dia', 'semana'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={visao === v}
                onClick={() => set({ visao: v })}
                className={cn('min-h-10 rounded-md px-4 text-sm font-bold', visao === v ? 'bg-primary text-white' : 'text-muted hover:text-ink')}
              >
                {v === 'dia' ? 'Dia' : 'Semana'}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <IconButton label={visao === 'semana' ? 'Semana anterior' : 'Dia anterior'} variant="secondary" onClick={() => set({ data: addDays(d, -step) })}>
              <ChevronLeft />
            </IconButton>
            <Button onClick={() => set({ data: hj })} disabled={d === hj}>
              Hoje
            </Button>
            <IconButton label={visao === 'semana' ? 'Próxima semana' : 'Próximo dia'} variant="secondary" onClick={() => set({ data: addDays(d, step) })}>
              <ChevronRight />
            </IconButton>
          </div>
          <h2 className="ml-1 text-lg" aria-live="polite">
            {visao === 'dia' ? (
              <>
                {fdLong(d)}
                {d === hj && (
                  <Badge tone="primary" className="ml-2 align-middle">
                    Hoje
                  </Badge>
                )}
              </>
            ) : (
              `Semana de ${fd(ini).slice(0, 5)} a ${fd(addDays(ini, 6)).slice(0, 5)}`
            )}
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Data">
            <Input type="date" value={d} onChange={(e) => e.target.value && set({ data: e.target.value })} />
          </Field>
          <Field label="Profissional">
            <Select value={fp} onChange={(e) => set({ prof: e.target.value })}>
              <option value="">Todas as profissionais</option>
              {s.usuarios
                .filter((u) => u.esp)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Especialidade">
            <Select value={fe} onChange={(e) => set({ esp: e.target.value })}>
              <option value="">Todas as especialidades</option>
              {ESPS.map((e) => (
                <option key={e} value={e}>
                  {ESP[e]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Situação">
            <Select value={fs} onChange={(e) => set({ st: e.target.value })}>
              <option value="">Todas as situações</option>
              {Object.entries(AGST).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>

      {visao === 'dia' ? (
        (() => {
          const ags = s.agenda.filter((a) => a.data === d && flt(a));
          return (
            <section aria-label={`Atendimentos de ${fdLong(d)}`}>
              <ol className="overflow-hidden rounded-[var(--radius-card)] border border-line">
                {Array.from({ length: 12 }, (_, i) => 7 + i).map((h) => {
                  const hh = String(h).padStart(2, '0');
                  const es = ags.filter((a) => a.hora.slice(0, 2) === hh).sort((a, b) => a.hora.localeCompare(b.hora));
                  return (
                    <li key={hh} className="grid grid-cols-[64px_minmax(0,1fr)] border-t border-line first:border-t-0 sm:grid-cols-[80px_minmax(0,1fr)]">
                      <div className={cn('border-r border-line px-3 py-2.5 text-sm text-muted tabular-nums', d === hj && 'bg-primary-soft/50')}>{hh}:00</div>
                      <div className="min-h-14 p-2">
                        {es.length > 0 && (
                          <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                            {es.map((a) => (
                              <li key={a.id}>
                                <EventButton a={a} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!ags.length && <EmptyState className="mt-4" title="Nenhum atendimento neste dia com os filtros atuais." />}
            </section>
          );
        })()
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(ini, i)).map((x) => {
            const es = s.agenda.filter((a) => a.data === x && flt(a)).sort((a, b) => a.hora.localeCompare(b.hora));
            return (
              <section key={x} aria-labelledby={`dia-${x}`} className={cn('min-h-40 rounded-[var(--radius-card)] border border-line bg-white p-2.5', x === hj && 'border-primary/40 bg-primary-soft/40')}>
                <h3 id={`dia-${x}`} className="mb-2 flex items-center justify-between px-1 text-sm">
                  <span>
                    {DOWL[dow(x)].slice(0, 3)} {fd(x).slice(0, 5)}
                  </span>
                  {x === hj && <Badge tone="primary">Hoje</Badge>}
                </h3>
                {es.length ? (
                  <ul className="space-y-2">
                    {es.map((a) => (
                      <li key={a.id}>
                        <EventButton a={a} compact />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-1 text-[13px] text-muted">Sem atendimentos</p>
                )}
              </section>
            );
          })}
        </div>
      )}
      <ul className="mt-4 flex flex-wrap gap-4 text-[13px] text-muted" aria-label="Legenda de especialidades">
        {ESPS.map((e) => (
          <li key={e} className="inline-flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-sm', espDot[e])} aria-hidden="true" />
            {ESP[e]}
          </li>
        ))}
      </ul>
    </>
  );
}
