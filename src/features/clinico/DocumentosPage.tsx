import { useS } from '@/store';
import { seesPac } from '@/domain/core';
import { Card } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { DocList } from '../shared/DocList';

export function DocumentosPage() {
  const s = useS();
  const ds = s.documentos.filter((d) => seesPac(s, d.paciente));
  return (
    <>
      <PageHeader
        title="Documentos"
        description="Receita, atestado, laudo e relatório com modelos, assinatura simulada, liberação e links individuais. Todo documento exportado traz “DEMONSTRAÇÃO · SEM VALIDADE”."
      />
      <Card>
        <DocList docs={ds} caption="Documentos clínicos" />
      </Card>
    </>
  );
}
