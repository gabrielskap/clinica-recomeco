import { Pencil, Power, UserPlus } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ATIVOS, CAND_ETAPAS, DOW, ESP } from '@/data/constants';
import type { Esp, Usuario } from '@/data/types';
import { byId, can, log, nid, now, usr } from '@/domain/core';
import { brl, hm2m } from '@/domain/dates';
import { Button, Card, CardBody, Checkbox, DataTable, Field, Input, Kanban, StatusBadge, UrlTabs, confirmAction, toast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { SimpleFormModal } from '../shared/SimpleFormModal';

const PERFIL_ESP: Record<Esp, string> = { medicina: 'medica', fisioterapia: 'fisio', fonoaudiologia: 'fono' };
const VINCULOS = ['Parceira (PJ)', 'Parceiro (PJ)', 'Equipe própria', 'Autônomo(a)'];

function toggle(u: Usuario) {
  const fut = getS().agenda.filter((a) => a.prof === u.id && ATIVOS.includes(a.status)).length;
  const ativo = u.status === 'ativo';
  confirmAction({
    title: ativo ? 'Desativar parceiro?' : 'Reativar parceiro?',
    message: ativo
      ? `${u.nome} não poderá receber novos agendamentos. O histórico, evoluções e repasses são preservados.${fut ? ` Há ${fut} agendamento(s) ativo(s) que permanecem até serem concluídos ou remarcados.` : ''}`
      : `${u.nome} volta a aceitar agendamentos.`,
    danger: ativo,
    confirmLabel: ativo ? 'Desativar' : 'Reativar',
    onConfirm: () =>
      act((x) => {
        const U = byId(x.usuarios, u.id)!;
        U.status = ativo ? 'inativo' : 'ativo';
        log(x, ativo ? 'Parceiro desativado' : 'Parceiro reativado', U.nome);
      }),
  });
}

function moverCand(id: string, to: string) {
  const c = byId(getS().candidatos, id)!;
  if (to === 'ativo')
    return confirmAction({
      title: 'Ativar parceiro?',
      message: `${c.nome} vira parceiro ativo de ${ESP[c.esp]}, com usuário e repasse padrão de R$ 50 (editável).`,
      confirmLabel: 'Ativar parceiro',
      onConfirm: () => {
        act((x) => {
          const C = byId(x.candidatos, id)!;
          const u: Usuario = {
            id: nid(x, 'U'),
            nome: C.nome,
            perfil: PERFIL_ESP[C.esp],
            esp: C.esp,
            vinculo: 'Parceiro (PJ)',
            status: 'ativo',
            repasse: 50,
            email: C.email || 'novo@example.invalid',
            disp: { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '17:00' },
            equipes: ['Pós-alta geriátrico'],
          };
          x.usuarios.push(u);
          C.etapa = 'ativo';
          C.user = u.id;
          log(x, 'Candidato ativado como parceiro', `${C.nome} → ${u.id}`);
        });
        toast('Parceiro ativado com usuário criado.');
      },
    });
  act((x) => {
    const C = byId(x.candidatos, id)!;
    C.etapa = to;
    log(x, 'Recrutamento: etapa alterada', `${C.nome} → ${CAND_ETAPAS[to]}`);
  });
}

export function ParceirosPage() {
  const s = useS();
  const ex = can(s, 'parceiros', 'e');
  const profs = s.usuarios.filter((u) => u.esp);
  const ord = Object.keys(CAND_ETAPAS);
  return (
    <>
      <PageHeader title="Parceiros e RH" description="Cenário de clínica própria: parceiros adicionados sem cobrança por login." />
      <UrlTabs
        label="Seções de parceiros"
        tabs={[
          {
            value: 'lista',
            label: 'Parceiros e equipe',
            content: (
              <>
                {ex && (
                  <div className="mb-4 flex justify-end">
                    <Button variant="primary" icon={<UserPlus />} onClick={() => openModal('par', { esp: 'fisioterapia', vinculo: 'Parceira (PJ)', repasse: '50' })}>
                      Adicionar parceiro
                    </Button>
                  </div>
                )}
                <Card>
                  <DataTable
                    caption="Profissionais e parceiros"
                    rows={profs}
                    rowKey={(u) => u.id}
                    columns={[
                      {
                        header: 'Profissional',
                        cell: (u) => (
                          <>
                            <b>{u.nome}</b>
                            <div className="text-[13px] text-muted">{u.email}</div>
                          </>
                        ),
                        sort: (u) => u.nome,
                      },
                      { header: 'Especialidade', cell: (u) => ESP[u.esp!] },
                      { header: 'Vínculo', cell: (u) => u.vinculo },
                      { header: 'Repasse', cell: (u) => (u.repasse ? brl(u.repasse) + '/sessão' : 'Não se aplica') },
                      { header: 'Concluídas', num: true, cell: (u) => s.agenda.filter((a) => a.prof === u.id && a.status === 'concluido').length },
                      { header: 'Agendadas', num: true, cell: (u) => s.agenda.filter((a) => a.prof === u.id && ATIVOS.includes(a.status)).length },
                      { header: 'Situação', cell: (u) => <StatusBadge status={u.status} /> },
                      {
                        header: '',
                        noLabel: true,
                        cell: (u) =>
                          ex && (
                            <div className="flex flex-wrap gap-1.5">
                              <Button size="sm" icon={<Pencil />} onClick={() => openModal('par', { id: u.id, nome: u.nome, esp: u.esp, vinculo: u.vinculo, repasse: String(u.repasse), email: u.email })}>
                                Editar
                              </Button>
                              <Button size="sm" variant={u.status === 'ativo' ? 'danger' : 'secondary'} icon={<Power />} onClick={() => toggle(u)}>
                                {u.status === 'ativo' ? 'Desativar' : 'Reativar'}
                              </Button>
                            </div>
                          ),
                      },
                    ]}
                  />
                </Card>
              </>
            ),
          },
          {
            value: 'recrut',
            label: 'Recrutamento',
            count: s.candidatos.filter((c) => c.etapa !== 'ativo').length,
            content: (
              <>
                {ex && (
                  <div className="mb-4 flex justify-end">
                    <Button variant="primary" icon={<UserPlus />} onClick={() => openModal('cand', { esp: 'fisioterapia' })}>
                      Novo candidato
                    </Button>
                  </div>
                )}
                <Kanban
                  label="Funil de recrutamento"
                  columns={Object.entries(CAND_ETAPAS)}
                  items={s.candidatos}
                  colOf={(c) => c.etapa}
                  keyOf={(c) => c.id}
                  titleOf={(c) => c.nome}
                  targets={(c) => (ex && c.etapa !== 'ativo' ? ord.filter((o) => o !== c.etapa) : [])}
                  onMove={(c, to) => moverCand(c.id, to)}
                  render={(c) => (
                    <>
                      <p className="font-bold">{c.nome}</p>
                      <p className="text-[13px] text-muted">
                        {ESP[c.esp]} · {c.email}
                      </p>
                      {c.notas && <p className="mt-1 text-[13px]">{c.notas}</p>}
                      {c.user && <p className="mt-1 text-[13px] text-success">Usuário {c.user} criado</p>}
                    </>
                  )}
                />
              </>
            ),
          },
          {
            value: 'disp',
            label: 'Disponibilidade',
            content: (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {profs.map((u) => (
                  <Card key={u.id}>
                    <CardBody className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base">{u.nome}</h3>
                          <p className="text-sm text-muted">{ESP[u.esp!]}</p>
                        </div>
                        {u.status !== 'ativo' && <StatusBadge status="inativo" />}
                      </div>
                      <fieldset>
                        <legend className="mb-2 text-sm font-bold">Dias de atendimento</legend>
                        <div className="flex flex-wrap gap-x-4 gap-y-2">
                          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                            <Checkbox
                              key={d}
                              label={DOW[d]}
                              disabled={!ex}
                              checked={!!u.disp?.dias.includes(d)}
                              onChange={(e) => {
                                act((x) => {
                                  const U = byId(x.usuarios, u.id)!;
                                  const st = new Set(U.disp!.dias);
                                  if (e.target.checked) st.add(d);
                                  else st.delete(d);
                                  U.disp!.dias = [...st].sort();
                                });
                                toast('Disponibilidade atualizada.');
                              }}
                            />
                          ))}
                        </div>
                      </fieldset>
                      <div className="grid grid-cols-2 gap-3">
                        {(['inicio', 'fim'] as const).map((k) => (
                          <Field key={k} label={k === 'inicio' ? 'Das' : 'Até'}>
                            <Input
                              type="time"
                              disabled={!ex}
                              value={u.disp?.[k] ?? ''}
                              onChange={(e) => {
                                const o = { ...u.disp!, [k]: e.target.value };
                                if (hm2m(o.inicio) >= hm2m(o.fim)) return toast('O início deve ser antes do fim.', 'warning');
                                act((x) => void (byId(x.usuarios, u.id)!.disp = o));
                              }}
                            />
                          </Field>
                        ))}
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

function ParModal({ d, onClose }: ModalProps<Record<string, string>>) {
  const ed = !!d.id;
  return (
    <SimpleFormModal
      title={ed ? `Editar ${d.nome}` : 'Adicionar parceiro'}
      description="Sem cobrança por login no cenário de clínica própria."
      initial={d}
      onClose={onClose}
      fields={[
        ...(ed ? [] : [{ name: 'nome', label: 'Nome completo', required: true }]),
        { name: 'esp', label: 'Especialidade', type: 'select', options: Object.entries(ESP), half: true },
        { name: 'vinculo', label: 'Vínculo', type: 'select', options: VINCULOS.map((x) => [x, x] as [string, string]), half: true },
        { name: 'repasse', label: 'Repasse por sessão concluída (R$)', type: 'number', half: true },
        { name: 'email', label: 'E-mail', type: 'email', hint: 'Use example.invalid.', half: true },
      ]}
      validate={(x) => {
        const e = [];
        if (!ed && (x.nome || '').trim().split(/\s+/).length < 2) e.push({ field: 'nome', message: 'Informe nome e sobrenome.' });
        if (!(Number(x.repasse) >= 0)) e.push({ field: 'repasse', message: 'Repasse deve ser zero ou maior.' });
        if (x.email && !/^\S+@\S+\.\S+$/.test(x.email)) e.push({ field: 'email', message: 'E-mail inválido.' });
        return e;
      }}
      onSubmit={(x) => {
        act((st) => {
          if (ed) {
            const U = usr(st, x.id);
            Object.assign(U, { esp: x.esp, vinculo: x.vinculo, repasse: Number(x.repasse), email: x.email || U.email });
            log(st, 'Parceiro editado', U.nome);
          } else {
            const u: Usuario = {
              id: nid(st, 'U'),
              nome: x.nome.trim(),
              perfil: PERFIL_ESP[x.esp as Esp],
              esp: x.esp as Esp,
              vinculo: x.vinculo,
              status: 'ativo',
              repasse: Number(x.repasse),
              email: x.email || 'novo@example.invalid',
              disp: { dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '17:00' },
              equipes: ['Pós-alta geriátrico'],
            };
            st.usuarios.push(u);
            log(st, 'Parceiro adicionado', `${u.id} · ${u.nome} · ${ESP[u.esp!]}`);
          }
        });
        onClose();
        toast(ed ? 'Parceiro atualizado.' : 'Parceiro adicionado.');
      }}
    />
  );
}

function CandModal({ d, onClose }: ModalProps<Record<string, string>>) {
  return (
    <SimpleFormModal
      title="Novo candidato"
      initial={d}
      onClose={onClose}
      fields={[
        { name: 'nome', label: 'Nome', required: true },
        { name: 'esp', label: 'Especialidade', type: 'select', options: Object.entries(ESP), half: true },
        { name: 'email', label: 'E-mail', type: 'email', hint: 'Use example.invalid.', half: true },
        { name: 'notas', label: 'Notas', type: 'textarea' },
      ]}
      onSubmit={(x) => {
        act((st) => {
          st.candidatos.push({ id: nid(st, 'CD'), nome: x.nome.trim(), esp: x.esp as Esp, etapa: 'interessado', email: x.email || '', notas: x.notas || '', em: now(st) });
          log(st, 'Candidato cadastrado', x.nome);
        });
        onClose();
        toast('Candidato cadastrado.');
      }}
    />
  );
}

registerModal('par', ParModal);
registerModal('cand', CandModal);
