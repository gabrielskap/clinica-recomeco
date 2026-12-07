import { useS } from '@/store';
import { ESP, LINHA } from '@/data/constants';
import { lastV } from '@/domain/core';
import { fd } from '@/domain/dates';
import { Badge, Card, DataTable, LinkButton, StatusBadge } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';

export const TIPO_FORM: Record<string, string> = { preconsulta: 'Pré-consulta', satisfacao: 'Satisfação', evolucao: 'Evolução', outro: 'Outro' };

export function FormulariosPage() {
  const s = useS();
  return (
    <>
      <PageHeader title="Editor de formulários" description="Modelos versionados de pré-consulta, satisfação e evolução. Respostas antigas continuam com a versão usada no envio." />
      <Card>
        <DataTable
          caption="Modelos de formulário"
          rows={s.formularios}
          rowKey={(f) => f.id}
          columns={[
            {
              header: 'Modelo',
              cell: (f) => (
                <>
                  <b>{f.nome}</b>
                  <div className="text-[13px] text-muted">{f.id}</div>
                </>
              ),
              sort: (f) => f.nome,
            },
            { header: 'Tipo', cell: (f) => TIPO_FORM[f.tipo] },
            {
              header: 'Versão publicada',
              cell: (f) => (
                <span className="flex flex-wrap items-center gap-2">
                  v{lastV(f).v} · {fd(lastV(f).em)}
                  {f.rascunho && <Badge tone="warning">rascunho em edição</Badge>}
                </span>
              ),
            },
            {
              header: 'Associação',
              cell: (f) => (
                <span className="text-[13px]">
                  {f.assoc.esp.map((e) => ESP[e]).join(', ') || '—'}
                  {f.assoc.linhas.length > 0 && <span className="block text-muted">{f.assoc.linhas.map((l) => LINHA[l]).join(', ')}</span>}
                </span>
              ),
            },
            { header: 'Situação', cell: (f) => <StatusBadge status={f.ativo ? 'ativo' : 'inativo'} /> },
            {
              header: '',
              noLabel: true,
              cell: (f) => (
                <LinkButton size="sm" to={`/formularios/${f.id}`} aria-label={`Abrir editor de ${f.nome}`}>
                  Abrir editor
                </LinkButton>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}
