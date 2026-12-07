import { useState } from 'react';
import { Link2, Lock, Plus, Save, Zap } from 'lucide-react';
import { useS, act } from '@/store';
import { ESP, MODS, MOD_KEYS } from '@/data/constants';
import type { Esp, ModKey } from '@/data/types';
import { byId, can, fdtSafe, log, nid, now, usr } from './adminUtils';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, DataTable, Field, Input, Select, StatusBadge, Textarea, UrlTabs, toast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { SimpleFormModal } from '../shared/SimpleFormModal';
import { Modal } from '@/components/ui';

const MSG_LABEL: Record<string, string> = {
  confirmacao: 'Confirmação de agendamento',
  lembrete: 'Lembrete',
  preconsulta: 'Envio de pré-consulta',
  documento: 'Compartilhamento de documento',
  pesquisa: 'Pesquisa de satisfação',
};

export function AdminPage() {
  const s = useS();
  const ex = can(s, 'admin', 'e');
  const [perfSel, setPerfSel] = useState(s.perfis[0].id);
  const [msgs, setMsgs] = useState({ ...s.config.msgs });
  const sel = byId(s.perfis, perfSel) ?? s.perfis[0];

  const setPerm = (m: ModKey, k: 'v' | 'e', v: boolean) => {
    if (!ex) return;
    act((x) => {
      const p = byId(x.perfis, sel.id)!;
      p.perms[m][k] = v;
      if (k === 'e' && v) p.perms[m].v = true;
      if (k === 'v' && !v) p.perms[m].e = false;
      log(x, 'Permissão alterada', `${p.nome} · ${MODS[m]} · ${k === 'v' ? 'visualizar' : 'executar'}: ${v ? 'sim' : 'não'}`);
    });
  };

  const perfis = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Perfil" className="w-full sm:w-80">
          <Select value={sel.id} onChange={(e) => setPerfSel(e.target.value)} options={s.perfis.map((p) => [p.id, p.nome])} />
        </Field>
        {ex && (
          <Button icon={<Plus />} onClick={() => openModal('perf', { base: 'operacoes', onCreated: setPerfSel })}>
            Novo perfil
          </Button>
        )}
      </div>
      <Card>
        <div className="overflow-x-auto" role="region" aria-label={`Permissões de ${sel.nome}`} tabIndex={0}>
          <table className="data-table">
            <caption className="sr-only">Permissões do perfil {sel.nome}</caption>
            <thead>
              <tr>
                <th scope="col">Módulo</th>
                <th scope="col" className="text-center">
                  Visualizar
                </th>
                <th scope="col" className="text-center">
                  Executar ações
                </th>
              </tr>
            </thead>
            <tbody>
              {MOD_KEYS.map((m) => {
                const lock = sel.id === 'gestora' && m === 'admin';
                return (
                  <tr key={m}>
                    <th scope="row" className="!bg-transparent !text-[15px] !font-normal !whitespace-normal !text-ink">
                      {MODS[m]}
                      {lock && <Lock className="ml-1.5 inline size-3.5 text-muted" aria-label="travado" />}
                    </th>
                    {(['v', 'e'] as const).map((k) => (
                      <td key={k} className="text-center">
                        <input
                          type="checkbox"
                          className="size-5 cursor-pointer accent-primary disabled:cursor-not-allowed"
                          aria-label={`${MODS[m]}: ${k === 'v' ? 'visualizar' : 'executar ações'}`}
                          checked={sel.perms[m][k]}
                          disabled={!ex || lock}
                          onChange={(e) => setPerm(m, k, e.target.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-[13px] text-muted">
        Permissões valem na navegação, nas ações e nos dados exibidos. Na configuração inicial, Operações não visualiza conteúdo clínico. A permissão de administração da gestora fica travada para evitar perda de acesso.
      </p>
    </div>
  );

  const usuarios = (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Vincule profissionais a pacientes e equipes para limitar o que cada um vê.</p>
        {ex && (
          <Button variant="primary" icon={<Plus />} onClick={() => openModal('user', { perfil: 'operacoes' })}>
            Novo usuário
          </Button>
        )}
      </div>
      <Card>
        <DataTable
          caption="Usuários e vínculos"
          rows={s.usuarios}
          rowKey={(u) => u.id}
          columns={[
            {
              header: 'Usuário',
              cell: (u) => (
                <>
                  <b>{u.nome}</b>
                  <div className="text-[13px] text-muted">
                    {u.id} · {u.email}
                  </div>
                </>
              ),
              sort: (u) => u.nome,
            },
            {
              header: 'Perfil',
              cell: (u) => (
                <Select
                  aria-label={`Perfil de ${u.nome}`}
                  className="min-w-48"
                  value={u.perfil}
                  disabled={!ex || u.id === s.ui.user}
                  options={s.perfis.map((p) => [p.id, p.nome])}
                  onChange={(e) =>
                    act((x) => {
                      const U = usr(x, u.id);
                      U.perfil = e.target.value;
                      log(x, 'Perfil de usuário alterado', `${U.nome} → ${byId(x.perfis, e.target.value)!.nome}`);
                    })
                  }
                />
              ),
            },
            { header: 'Equipes', cell: (u) => (u.equipes || []).join(', ') || '—' },
            {
              header: 'Pacientes vinculados',
              cell: (u) => {
                const pv = u.perfil === 'familiar' ? u.pacientes || [] : s.pacientes.filter((p) => p.equipe.includes(u.id)).map((p) => p.id);
                return pv.join(', ') || (['gestora', 'operacoes'].includes(u.perfil) ? 'Todos (por perfil)' : '—');
              },
            },
            { header: 'Situação', cell: (u) => <StatusBadge status={u.status} /> },
            {
              header: '',
              noLabel: true,
              cell: (u) =>
                ex &&
                (u.esp || u.perfil === 'familiar') && (
                  <Button size="sm" icon={<Link2 />} onClick={() => openModal('vinc', { id: u.id })}>
                    Vínculos
                  </Button>
                ),
            },
          ]}
        />
      </Card>
    </>
  );

  const servicos = (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">A consulta médica de 20 minutos é o cenário padrão; a duração é parametrizável por serviço.</p>
        {ex && (
          <Button variant="primary" icon={<Plus />} onClick={() => openModal('sv', { esp: 'medicina', duracao: '20', preco: '150' })}>
            Novo serviço
          </Button>
        )}
      </div>
      <Card>
        <DataTable
          caption="Serviços"
          rows={s.servicos}
          rowKey={(x) => x.id}
          columns={[
            {
              header: 'Serviço',
              cell: (x) => (
                <>
                  {x.nome}
                  <div className="text-[13px] text-muted">{x.id}</div>
                </>
              ),
            },
            { header: 'Especialidade', cell: (x) => ESP[x.esp] },
            {
              header: 'Duração (min)',
              cell: (x) => (
                <Input
                  type="number"
                  min={10}
                  step={5}
                  className="max-w-28"
                  aria-label={`Duração de ${x.nome} em minutos`}
                  disabled={!ex}
                  defaultValue={x.duracao}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (!(n >= 10)) {
                      e.target.value = String(x.duracao);
                      return toast('Duração mínima de 10 minutos.', 'warning');
                    }
                    if (n === x.duracao) return;
                    act((st) => {
                      byId(st.servicos, x.id)!.duracao = n;
                      log(st, 'Serviço alterado', `${x.nome} · duração`);
                    });
                    toast('Serviço atualizado.');
                  }}
                />
              ),
            },
            {
              header: 'Preço avulso (R$)',
              cell: (x) => (
                <Input
                  type="number"
                  min={0}
                  className="max-w-32"
                  aria-label={`Preço avulso de ${x.nome}`}
                  disabled={!ex}
                  defaultValue={x.preco}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (!(n >= 0) || n === x.preco) return;
                    act((st) => {
                      byId(st.servicos, x.id)!.preco = n;
                      log(st, 'Serviço alterado', `${x.nome} · preço`);
                    });
                    toast('Serviço atualizado.');
                  }}
                />
              ),
            },
            {
              header: 'Ativo',
              cell: (x) => (
                <Checkbox
                  label={x.ativo ? 'Sim' : 'Não'}
                  aria-label={`${x.nome} ativo`}
                  checked={x.ativo}
                  disabled={!ex}
                  onChange={(e) =>
                    act((st) => {
                      byId(st.servicos, x.id)!.ativo = e.target.checked;
                      log(st, 'Serviço alterado', `${x.nome} · ativo`);
                    })
                  }
                />
              ),
            },
          ]}
        />
      </Card>
      <p className="mt-3 text-[13px] text-muted">Nova duração vale para novos agendamentos; agendamentos existentes mantêm a duração reservada. Preços e vigência de pacotes ficam no Catálogo.</p>
    </>
  );

  const mensagens = (
    <Card>
      <CardHeader title="Modelos de mensagens do WhatsApp demo" level={3} description="Variáveis: {contato} {paciente} {servico} {data} {hora} {profissional} {link} {sala} {documento}" />
      <CardBody className="space-y-4">
        {Object.keys(MSG_LABEL).map((k) => (
          <Field key={k} label={MSG_LABEL[k]}>
            <Textarea rows={2} disabled={!ex} value={msgs[k as keyof typeof msgs]} onChange={(e) => setMsgs({ ...msgs, [k]: e.target.value })} />
          </Field>
        ))}
        {ex && (
          <Button
            variant="primary"
            icon={<Save />}
            onClick={() => {
              act((x) => {
                x.config.msgs = { ...msgs };
                log(x, 'Modelos de mensagem atualizados', '');
              });
              toast('Modelos salvos.');
            }}
          >
            Salvar modelos
          </Button>
        )}
      </CardBody>
    </Card>
  );

  const integ = (
    <Card>
      <CardHeader title="Integrações" level={3} description="Nenhuma credencial é armazenada. Todas as ações ocorrem localmente neste navegador." />
      <ul className="divide-y divide-line px-5">
        {s.config.integ.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-bold">{i.nome}</p>
              <p className="mt-0.5 flex items-center gap-2 text-[13px] text-muted">
                <Badge tone="info">{i.estado}</Badge>
                {i.teste && <span>Último teste: {fdtSafe(i.teste)}</span>}
              </p>
            </div>
            <Button
              size="sm"
              icon={<Zap />}
              onClick={() => {
                act((x) => {
                  const I = x.config.integ.find((y) => y.id === i.id)!;
                  I.teste = now(x);
                  log(x, 'Teste de integração (simulado)', I.nome);
                });
                toast(`${i.nome}: resposta simulada OK. Nenhuma chamada externa foi feita.`);
              }}
            >
              Testar (simulado)
            </Button>
          </li>
        ))}
      </ul>
      <CardBody className="border-t border-line">
        <Checkbox
          label="Exibir “Visão futura · SaaS” (modo demonstrativo independente)"
          description="Cobrança por login: desativada no cenário de clínica própria."
          checked={s.config.saas}
          disabled={!ex}
          onChange={(e) => act((x) => void (x.config.saas = e.target.checked))}
        />
      </CardBody>
    </Card>
  );

  return (
    <>
      <PageHeader title="Administração" description="Perfis, acessos, serviços, mensagens e integrações simuladas." />
      {!ex && (
        <Alert tone="info" className="mb-5">
          Seu perfil pode visualizar, mas não alterar a administração.
        </Alert>
      )}
      <UrlTabs
        label="Seções da administração"
        tabs={[
          { value: 'perfis', label: 'Perfis e permissões', content: perfis },
          { value: 'usuarios', label: 'Usuários e vínculos', content: usuarios },
          { value: 'servicos', label: 'Serviços', content: servicos },
          { value: 'msgs', label: 'Mensagens', content: mensagens },
          { value: 'integ', label: 'Integrações demo', content: integ },
        ]}
      />
    </>
  );
}

function PerfModal({ d, onClose }: ModalProps<{ base: string; onCreated?: (id: string) => void }>) {
  const s = useS();
  return (
    <SimpleFormModal
      title="Novo perfil"
      initial={{ nome: '', base: d.base }}
      onClose={onClose}
      submitLabel="Criar perfil"
      fields={[
        { name: 'nome', label: 'Nome do perfil', required: true },
        { name: 'base', label: 'Copiar permissões de', type: 'select', options: s.perfis.map((p) => [p.id, p.nome]) },
      ]}
      onSubmit={(x) => {
        const id = 'pf' + Date.now().toString(36);
        act((st) => {
          st.perfis.push({ id, nome: x.nome.trim(), perms: JSON.parse(JSON.stringify(byId(st.perfis, x.base)!.perms)) });
          log(st, 'Perfil criado', x.nome);
        });
        d.onCreated?.(id);
        onClose();
        toast('Perfil criado.');
      }}
    />
  );
}

function UserModal({ d, onClose }: ModalProps<Record<string, string>>) {
  const s = useS();
  return (
    <SimpleFormModal
      title="Novo usuário"
      initial={{ nome: '', email: '', equipe: '', ...d }}
      onClose={onClose}
      submitLabel="Criar"
      fields={[
        { name: 'nome', label: 'Nome', required: true },
        { name: 'email', label: 'E-mail', type: 'email', required: true, hint: 'Use example.invalid.' },
        { name: 'perfil', label: 'Perfil', type: 'select', options: s.perfis.filter((p) => p.id !== 'saas').map((p) => [p.id, p.nome]), half: true },
        { name: 'equipe', label: 'Equipe', half: true },
      ]}
      validate={(x) => (x.email && !/^\S+@\S+\.\S+$/.test(x.email) ? [{ field: 'email', message: 'Informe um e-mail válido.' }] : [])}
      onSubmit={(x) => {
        const esp = ({ medica: 'medicina', fisio: 'fisioterapia', fono: 'fonoaudiologia' } as Record<string, Esp>)[x.perfil] ?? null;
        act((st) => {
          st.usuarios.push({
            id: nid(st, 'U'),
            nome: x.nome.trim(),
            perfil: x.perfil,
            esp,
            vinculo: 'Equipe própria',
            status: 'ativo',
            repasse: 0,
            email: x.email,
            disp: { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '17:00' },
            equipes: x.equipe ? [x.equipe] : [],
            pacientes: [],
          });
          log(st, 'Usuário criado', x.nome);
        });
        onClose();
        toast('Usuário criado.');
      }}
    />
  );
}

function VincModal({ d, onClose }: ModalProps<{ id: string }>) {
  const s = useS();
  const u = usr(s, d.id);
  const fam = u.perfil === 'familiar';
  const [pacs, setPacs] = useState<string[]>(fam ? [...(u.pacientes || [])] : s.pacientes.filter((p) => p.equipe.includes(u.id)).map((p) => p.id));
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Vínculos · ${u.nome}`}
      description={fam ? 'Pacientes cujos links este familiar pode acessar.' : 'Pacientes atendidos por esta profissional (equipe do paciente).'}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => {
              act((x) => {
                const U = usr(x, u.id);
                if (fam) U.pacientes = pacs;
                else
                  x.pacientes.forEach((p) => {
                    const has = p.equipe.includes(U.id);
                    const want = pacs.includes(p.id);
                    if (want && !has) p.equipe.push(U.id);
                    if (!want && has) p.equipe = p.equipe.filter((y) => y !== U.id);
                  });
                log(x, 'Vínculos atualizados', `${U.nome} · ${pacs.join(', ') || 'nenhum'}`);
              });
              onClose();
              toast('Vínculos salvos.');
            }}
          >
            Salvar vínculos
          </Button>
        </>
      }
    >
      <fieldset className="space-y-3">
        <legend className="sr-only">Pacientes vinculados</legend>
        {s.pacientes.map((p) => (
          <Checkbox key={p.id} label={`${p.id} · ${p.nome}`} checked={pacs.includes(p.id)} onChange={(e) => setPacs(e.target.checked ? [...pacs, p.id] : pacs.filter((x) => x !== p.id))} />
        ))}
      </fieldset>
    </Modal>
  );
}

function SvModal({ d, onClose }: ModalProps<Record<string, string>>) {
  return (
    <SimpleFormModal
      title="Novo serviço"
      initial={{ nome: '', ...d }}
      onClose={onClose}
      submitLabel="Criar"
      fields={[
        { name: 'nome', label: 'Nome', required: true },
        { name: 'esp', label: 'Especialidade', type: 'select', options: Object.entries(ESP) },
        { name: 'duracao', label: 'Duração (min)', type: 'number', half: true, hint: 'Mínimo de 10 minutos.' },
        { name: 'preco', label: 'Preço avulso (R$)', type: 'number', half: true },
      ]}
      validate={(x) => (!(Number(x.duracao) >= 10) ? [{ field: 'duracao', message: 'Duração mínima de 10 minutos.' }] : [])}
      onSubmit={(x) => {
        act((st) => {
          st.servicos.push({ id: nid(st, 'SV'), nome: x.nome.trim(), esp: x.esp as Esp, duracao: Number(x.duracao), preco: Number(x.preco) || 0, ativo: true });
          log(st, 'Serviço criado', x.nome);
        });
        onClose();
        toast('Serviço criado.');
      }}
    />
  );
}

registerModal('perf', PerfModal);
registerModal('user', UserModal);
registerModal('vinc', VincModal);
registerModal('sv', SvModal);
