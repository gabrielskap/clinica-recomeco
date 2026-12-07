import { useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { STATUS } from '@/data/constants';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, ChoiceGroup, EmptyState, EspBadge, Field, Input, Progress, Select, StatCard, StatusBadge, Textarea, confirmAction, toast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';

/** Catálogo visual dos componentes (disponível só em desenvolvimento). */
export function ComponentesPage() {
  const [radio, setRadio] = useState('Sim');
  return (
    <>
      <PageHeader title="Catálogo de componentes" description="Referência visual do sistema de design: fundo branco, azul clínico, foco visível e contraste AA." />
      <div className="space-y-6">
        <Card>
          <CardHeader title="Botões" />
          <CardBody className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Plus />}>
              Primário
            </Button>
            <Button>Secundário</Button>
            <Button variant="soft">Suave</Button>
            <Button variant="ghost">Fantasma</Button>
            <Button variant="danger">Perigo</Button>
            <Button variant="danger-solid">Perigo sólido</Button>
            <Button size="sm">Pequeno</Button>
            <Button loading>Carregando</Button>
            <Button disabled>Desabilitado</Button>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Situações e especialidades" />
          <CardBody className="flex flex-wrap gap-2">
            {Object.keys(STATUS).map((k) => (
              <StatusBadge key={k} status={k} />
            ))}
            <EspBadge esp="medicina" />
            <EspBadge esp="fisioterapia" />
            <EspBadge esp="fonoaudiologia" />
            <Badge tone="warning">Ambiente de demonstração</Badge>
          </CardBody>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Consultas de hoje" value={4} hint="1 concluída" icon={<CalendarDays />} to="/agenda" />
          <StatCard label="A receber" value="R$ 620,00" tone="info" />
          <StatCard label="Vencido" value="R$ 0,00" tone="danger" />
        </div>
        <Card>
          <CardHeader title="Formulários" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome" required hint="Nome e sobrenome.">
              <Input placeholder="Ex.: Celina Duarte" />
            </Field>
            <Field label="Com erro" error="Informe um telefone válido.">
              <Input defaultValue="123" />
            </Field>
            <Field label="Seleção">
              <Select options={[['a', 'Opção A'], ['b', 'Opção B']]} />
            </Field>
            <Field label="Texto longo">
              <Textarea rows={2} />
            </Field>
            <Checkbox label="Caixa de seleção" description="Com descrição auxiliar." />
            <ChoiceGroup legend="Escolha única" name="demo-radio" type="radio" options={['Sim', 'Não', 'Não sei']} value={radio} onChange={(v) => setRadio(v as string)} />
          </CardBody>
        </Card>
        <div className="grid gap-3">
          <Alert tone="info" title="Informação">
            Mensagem informativa.
          </Alert>
          <Alert tone="success">Operação concluída.</Alert>
          <Alert tone="warning">Atenção a este ponto.</Alert>
          <Alert tone="danger">Algo deu errado.</Alert>
        </div>
        <Progress value={60} label="Progresso de exemplo" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => toast('Aviso de exemplo.')}>Mostrar aviso</Button>
          <Button onClick={() => confirmAction({ title: 'Confirmar ação?', message: 'Exemplo de confirmação.', onConfirm: () => toast('Confirmado.') })}>Abrir confirmação</Button>
        </div>
        <EmptyState title="Estado vazio" icon={<CalendarDays />}>
          Texto explicando o que fazer.
        </EmptyState>
      </div>
    </>
  );
}
