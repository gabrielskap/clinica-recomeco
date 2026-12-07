import { ChevronRight, ClipboardList, FileText, MessageSquareHeart, Video } from 'lucide-react';
import { Link } from 'react-router';
import { useS } from '@/store';
import { ATIVOS, DOCT } from '@/data/constants';
import { firstName, linkSt, me, pac, srv } from '@/domain/core';
import { fdw } from '@/domain/dates';
import { useDocumentTitle } from '@/components/layout/PageHeader';
import { Alert, Badge, Card, EmptyState, cn } from '@/components/ui';

export function PortalPage() {
  useDocumentTitle('Portal da família');
  const s = useS();
  const u = me(s);
  const pids = u.pacientes || [];
  const items: Array<{ titulo: string; sub: string; token: string; ativo: boolean; icon: typeof Video }> = [];
  const LST: Record<string, string> = { ativo: 'aguardando sua resposta', respondido: 'respondida', expirado: 'expirado', revogado: 'cancelado' };
  pids.forEach((pid) => {
    const p = pac(s, pid);
    s.links.filter((l) => l.paciente === pid).forEach((l) => items.push({ titulo: `Pré-consulta de ${p.nome}`, sub: `${l.id} · ${LST[linkSt(s, l)]}`, token: l.token, ativo: linkSt(s, l) === 'ativo', icon: ClipboardList }));
    s.agenda
      .filter((a) => a.paciente === pid && ATIVOS.includes(a.status))
      .forEach((a) => items.push({ titulo: `Sala da consulta · ${srv(s, a.servico).nome}`, sub: `${fdw(a.data)} às ${a.hora}`, token: a.sala.token, ativo: true, icon: Video }));
    s.documentos
      .filter((d) => d.paciente === pid && d.status === 'liberado')
      .forEach((d) => d.links.forEach((l) => items.push({ titulo: `${DOCT[d.tipo]} · ${d.titulo}`, sub: l.status === 'ativo' ? 'disponível' : 'acesso revogado', token: l.token, ativo: l.status === 'ativo', icon: FileText })));
    s.pesquisas
      .filter((q) => q.paciente === pid)
      .forEach((q) => items.push({ titulo: 'Pesquisa de satisfação', sub: q.status === 'respondida' ? 'respondida' : 'aguardando resposta', token: q.token, ativo: q.status !== 'respondida', icon: MessageSquareHeart }));
  });
  return (
    <div className="family">
      <h1 id="page-title" tabIndex={-1} className="text-[30px] tracking-tight">
        Olá, {firstName(u.nome)}
      </h1>
      <Alert tone="info" className="mt-4 mb-6 text-[16px]">
        Na vida real, cada acesso chega por um link individual no WhatsApp. Para a apresentação, os links de <b>{pids.map((p) => pac(s, p).nome).join(', ')}</b> estão reunidos aqui.
      </Alert>
      {items.length ? (
        <Card>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.token}>
                <Link to={`/l/${i.token}`} className="group flex min-h-20 items-center gap-4 px-5 py-4 text-ink no-underline hover:bg-surface hover:text-ink">
                  <span className={cn('grid size-12 shrink-0 place-items-center rounded-xl [&_svg]:size-6', i.ativo ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted')} aria-hidden="true">
                    <i.icon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold group-hover:text-primary">{i.titulo}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-[15px] text-muted">
                      {i.ativo ? <Badge tone="primary">{i.sub}</Badge> : i.sub}
                    </span>
                  </span>
                  <ChevronRight className="size-6 text-muted group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState title="Nenhum link disponível." />
      )}
    </div>
  );
}
