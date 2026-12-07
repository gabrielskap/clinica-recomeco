import { useState } from 'react';
import { useNavigate } from 'react-router';
import { FileSignature, Save, UserPlus } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ESP, LINHA, ORIG } from '@/data/constants';
import type { Esp, Linha, Origem, Paciente } from '@/data/types';
import { byId, can, log, nid, now, pac, today } from '@/domain/core';
import { brl } from '@/domain/dates';
import { contratoTexto, criarVenda, registrarAdesao, valorVenda } from '@/domain/vendas';
import { Alert, Button, Checkbox, Field, FormErrorSummary, Input, Modal, Select, toast } from '@/components/ui';
import { openModal, registerModal, type ModalProps } from '../modals';
import { need } from '../shared/actions';

type FErr = { field: string; message: string };
const fe = (errs: FErr[], f: string) => errs.find((e) => e.field === f)?.message ?? null;

interface PacForm {
  id?: string;
  nome: string;
  idade: string;
  linha: Linha;
  origem: Origem;
  origemDet: string;
  tel: string;
  email: string;
  respNome: string;
  vinc: string;
  respTel: string;
  respEmail: string;
  hospital: string;
  motivo: string;
  internacao: string;
  altaData: string;
  equipe: string[];
}

export function abrirPac(id?: string) {
  if (!need('pacientes')) return;
  if (!id) return openModal('pac', { linha: 'fratura', origem: 'hospital', equipe: ['U01'], vinc: 'Filha' });
  const p = pac(getS(), id);
  openModal('pac', {
    id: p.id,
    nome: p.nome,
    idade: String(p.idade ?? ''),
    linha: p.linha,
    origem: p.origem,
    origemDet: p.origemDet,
    tel: p.contato?.tel,
    email: p.contato?.email,
    respNome: p.resp?.nome,
    vinc: p.resp?.vinculo,
    respTel: p.resp?.tel,
    respEmail: p.resp?.email,
    hospital: p.alta?.hospital,
    motivo: p.alta?.motivo,
    internacao: p.alta?.internacao,
    altaData: p.alta?.data,
    equipe: [...p.equipe],
  });
}

function PacModal({ d: init, onClose }: ModalProps<Partial<PacForm>>) {
  const s = useS();
  const nav = useNavigate();
  const [d, setD] = useState<PacForm>({
    nome: '',
    idade: '',
    linha: 'fratura',
    origem: 'hospital',
    origemDet: '',
    tel: '',
    email: '',
    respNome: '',
    vinc: 'Filha',
    respTel: '',
    respEmail: '',
    hospital: '',
    motivo: '',
    internacao: '',
    altaData: '',
    equipe: [],
    ...Object.fromEntries(Object.entries(init).map(([k, v]) => [k, v ?? ''])),
  } as PacForm);
  const [errs, setErrs] = useState<FErr[]>([]);
  const ed = !!d.id;
  const clin = can(s, 'clinico');
  const set = <K extends keyof PacForm>(k: K, v: PacForm[K]) => setD((o) => ({ ...o, [k]: v }));

  const salvar = () => {
    const e: FErr[] = [];
    const chk = (f: string, msg: string, ok: boolean) => !ok && e.push({ field: f, message: msg });
    chk('pac-nome', 'Nome completo: informe nome e sobrenome.', d.nome.trim().split(/\s+/).length >= 2);
    chk('pac-idade', 'Idade: informe um número entre 60 e 120 (linha geriátrica).', Number(d.idade) >= 60 && Number(d.idade) <= 120);
    if (d.email) chk('pac-email', 'E-mail do paciente: use um endereço válido.', /^\S+@\S+\.\S+$/.test(d.email));
    chk('pac-respNome', 'Responsável: informe o nome.', !!d.respNome.trim());
    chk('pac-respTel', 'Telefone do responsável: informe ao menos 8 dígitos.', (d.respTel.match(/\d/g) || []).length >= 8);
    if (d.respEmail) chk('pac-respEmail', 'E-mail do responsável: use um endereço válido.', /^\S+@\S+\.\S+$/.test(d.respEmail));
    chk('pac-altaData', 'Data da alta: informe uma data que não esteja no futuro.', !!d.altaData && d.altaData <= today(s));
    if (d.internacao && d.altaData) chk('pac-internacao', 'Data da internação deve ser anterior à alta.', d.internacao <= d.altaData);
    if (!d.equipe.length) e.push({ field: 'pac-equipe', message: 'Equipe: vincule ao menos um profissional.' });
    if (!ed && s.pacientes.some((p) => p.nome.toLowerCase() === d.nome.trim().toLowerCase()))
      e.push({ field: 'pac-nome', message: 'Já existe paciente com este nome. Verifique para não duplicar o cadastro.' });
    if (e.length) return setErrs(e);
    let id = d.id || '';
    act((x) => {
      let p = d.id ? byId(x.pacientes, d.id) : undefined;
      if (!p) {
        p = {
          id: nid(x, 'P'),
          anamnese: {},
          anexos: [],
          pendencias: ['Enviar pré-consulta'],
          objetivo: { informado: '', revisado: '', por: null, em: null },
          resumo: '',
          criadoEm: now(x),
          lead: null,
          alta: { hospital: '', motivo: '', internacao: '', data: '' },
        } as unknown as Paciente;
        x.pacientes.push(p);
      }
      Object.assign(p, {
        nome: d.nome.trim(),
        idade: Number(d.idade),
        linha: d.linha,
        origem: d.origem,
        origemDet: d.origemDet,
        contato: { tel: d.tel, email: d.email },
        resp: { nome: d.respNome, vinculo: d.vinc || 'Familiar', tel: d.respTel, email: d.respEmail },
        equipe: d.equipe,
      });
      p.alta = { ...p.alta, hospital: d.hospital, internacao: d.internacao, data: d.altaData };
      if (clin || !ed) p.alta.motivo = d.motivo;
      id = p.id;
      log(x, ed ? 'Cadastro de paciente editado' : 'Paciente cadastrado', `${p.id} · ${p.nome} · origem ${ORIG[p.origem]}`);
    });
    onClose();
    toast(ed ? 'Cadastro atualizado.' : `Paciente ${id} cadastrado.`);
    if (!ed) nav(`/pacientes/${id}`);
  };

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={ed ? `Editar cadastro ${d.id}` : 'Novo paciente'}
      description="Dados fictícios. Use e-mails terminados em example.invalid."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" icon={ed ? <Save /> : <UserPlus />} onClick={salvar}>
            {ed ? 'Salvar alterações' : 'Cadastrar paciente'}
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={errs} />
      <fieldset className="space-y-4">
        <legend className="mb-3 text-base font-bold">Paciente</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome completo" id="pac-nome" required error={fe(errs, 'pac-nome')}>
            <Input autoComplete="off" value={d.nome} onChange={(e) => set('nome', e.target.value)} />
          </Field>
          <Field label="Idade" id="pac-idade" required hint="Linha geriátrica: 60 a 120 anos." error={fe(errs, 'pac-idade')}>
            <Input type="number" inputMode="numeric" min={0} value={d.idade} onChange={(e) => set('idade', e.target.value)} />
          </Field>
          <Field label="Telefone (fictício)">
            <Input type="tel" autoComplete="off" value={d.tel} onChange={(e) => set('tel', e.target.value)} />
          </Field>
          <Field label="E-mail" id="pac-email" error={fe(errs, 'pac-email')}>
            <Input type="email" autoComplete="off" value={d.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label="Linha de cuidado" required>
            <Select value={d.linha} onChange={(e) => set('linha', e.target.value as Linha)} options={Object.entries(LINHA)} />
          </Field>
          <Field label="Origem" required>
            <Select value={d.origem} onChange={(e) => set('origem', e.target.value as Origem)} options={Object.entries(ORIG)} />
          </Field>
        </div>
        <Field label="Detalhe da origem" hint="Ex.: nome do hospital que indicou, campanha ou convênio.">
          <Input value={d.origemDet} onChange={(e) => set('origemDet', e.target.value)} />
        </Field>
      </fieldset>

      <fieldset className="mt-6 space-y-4 border-t border-line pt-5">
        <legend className="sr-only">Responsável ou familiar</legend>
        <p className="text-base font-bold" aria-hidden="true">
          Responsável / familiar
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do responsável" id="pac-respNome" required error={fe(errs, 'pac-respNome')}>
            <Input value={d.respNome} onChange={(e) => set('respNome', e.target.value)} />
          </Field>
          <Field label="Vínculo">
            <Select value={d.vinc} onChange={(e) => set('vinc', e.target.value)} options={['Filha', 'Filho', 'Cônjuge', 'Neta', 'Neto', 'Cuidador(a)', 'Outro'].map((x) => [x, x])} />
          </Field>
          <Field label="Telefone do responsável (fictício)" id="pac-respTel" required error={fe(errs, 'pac-respTel')}>
            <Input type="tel" value={d.respTel} onChange={(e) => set('respTel', e.target.value)} />
          </Field>
          <Field label="E-mail do responsável" id="pac-respEmail" error={fe(errs, 'pac-respEmail')}>
            <Input type="email" value={d.respEmail} onChange={(e) => set('respEmail', e.target.value)} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="mt-6 space-y-4 border-t border-line pt-5">
        <legend className="sr-only">Dados da alta</legend>
        <p className="text-base font-bold" aria-hidden="true">
          Dados da alta
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hospital (fictício)">
            <Input value={d.hospital} onChange={(e) => set('hospital', e.target.value)} />
          </Field>
          {clin || !ed ? (
            <Field label="Motivo da alta">
              <Input value={d.motivo} onChange={(e) => set('motivo', e.target.value)} />
            </Field>
          ) : (
            <p className="self-end pb-3 text-[13px] text-muted">Motivo da alta: oculto para este perfil.</p>
          )}
          <Field label="Data da internação" id="pac-internacao" error={fe(errs, 'pac-internacao')}>
            <Input type="date" value={d.internacao} onChange={(e) => set('internacao', e.target.value)} />
          </Field>
          <Field label="Data da alta" id="pac-altaData" required error={fe(errs, 'pac-altaData')}>
            <Input type="date" max={today(s)} value={d.altaData} onChange={(e) => set('altaData', e.target.value)} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="mt-6 border-t border-line pt-5" aria-describedby={fe(errs, 'pac-equipe') ? 'pac-equipe-err' : undefined}>
        <legend className="mb-3 text-base font-bold">
          Equipe vinculada <span className="font-normal text-muted">(obrigatório)</span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2" id="pac-equipe" tabIndex={-1}>
          {s.usuarios
            .filter((u) => u.esp && u.status === 'ativo')
            .map((u) => (
              <Checkbox
                key={u.id}
                label={u.nome}
                description={ESP[u.esp!]}
                checked={d.equipe.includes(u.id)}
                onChange={(e) => set('equipe', e.target.checked ? [...d.equipe, u.id] : d.equipe.filter((x) => x !== u.id))}
              />
            ))}
        </div>
        {fe(errs, 'pac-equipe') && (
          <p id="pac-equipe-err" className="mt-2 text-sm font-bold text-danger">
            {fe(errs, 'pac-equipe')}
          </p>
        )}
      </fieldset>
    </Modal>
  );
}

/** Caixas de opcionais do pacote (usadas em venda e proposta). */
export function OpcionaisBoxes({ catId, value, onChange }: { catId: string; value: Esp[]; onChange: (v: Esp[]) => void }) {
  const s = useS();
  const k = byId(s.catalogo, catId);
  if (!k) return null;
  const op = k.itens.filter((i) => i.opcional);
  return (
    <div className="space-y-3">
      <p className="text-sm">
        <span className="font-bold">Composição: </span>
        {k.itens
          .filter((i) => !i.opcional)
          .map((i) => `${i.qtd} × ${ESP[i.esp]}`)
          .join(' + ')}
      </p>
      {op.map((i) => (
        <Checkbox
          key={i.esp}
          label={`Incluir opcional: ${i.qtd} × ${ESP[i.esp]}`}
          description={`+ ${brl(i.precoOpc)}`}
          checked={value.includes(i.esp)}
          onChange={(e) => onChange(e.target.checked ? [...value, i.esp] : value.filter((x) => x !== i.esp))}
        />
      ))}
    </div>
  );
}

export function abrirVenda(pid: string) {
  if (!need('pacotes')) return;
  const s = getS();
  const p = pac(s, pid);
  const k = s.catalogo.find((x) => x.linha === p.linha && x.ativo) || s.catalogo[0];
  openModal('venda', { paciente: p.id, catalogo: k.id, opc: k.itens.filter((i) => i.opcional).map((i) => i.esp), pagador: 'Particular' });
}

function VendaModal({ d: init, onClose }: ModalProps<{ paciente: string; catalogo: string; opc: Esp[]; pagador: string }>) {
  const s = useS();
  const [d, setD] = useState(init);
  const k = byId(s.catalogo, d.catalogo)!;
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Nova venda · ${pac(s, d.paciente).nome}`}
      description="A venda guarda a composição e o valor contratados, mesmo após edições no catálogo."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => {
              let id = '';
              act((x) => {
                id = criarVenda(x, d.paciente, byId(x.catalogo, d.catalogo)!, d.opc, d.pagador).id;
              });
              onClose();
              toast(`Proposta ${id} criada. Registre a adesão para gerar a cobrança.`);
            }}
          >
            Criar proposta
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Pacote do catálogo">
          <Select
            value={d.catalogo}
            onChange={(e) => {
              const nk = byId(s.catalogo, e.target.value)!;
              setD({ ...d, catalogo: nk.id, opc: nk.itens.filter((i) => i.opcional).map((i) => i.esp) });
            }}
            options={s.catalogo.filter((x) => x.ativo).map((x) => [x.id, `${x.nome} · ${brl(x.preco)}`])}
          />
        </Field>
        <OpcionaisBoxes catId={d.catalogo} value={d.opc} onChange={(opc) => setD({ ...d, opc })} />
        <Field label="Pagador">
          <Select
            value={d.pagador}
            onChange={(e) => setD({ ...d, pagador: e.target.value })}
            options={[
              ['Particular', 'Particular'],
              ['Plano Horizonte (exploratório · regras pendentes)', 'Convênio “Plano Horizonte” (exploratório)'],
            ]}
          />
        </Field>
        <div className="rounded-lg border border-primary/20 bg-primary-soft px-4 py-3">
          <p className="text-sm text-muted">Valor contratado</p>
          <p className="text-2xl font-bold tabular-nums">{brl(valorVenda(k, d.opc))}</p>
          <p className="text-[13px] text-muted">Vigência de {k.vigencia} dias a partir da ativação.</p>
        </div>
      </div>
    </Modal>
  );
}

export function adesao(vId: string, onDone?: () => void) {
  if (!need('pacotes')) return;
  let r = { ok: false, msg: '' };
  act((x) => {
    r = registrarAdesao(x, vId);
  });
  toast(r.msg, r.ok ? 'success' : 'warning');
  if (r.ok) onDone?.();
}

function ContratoModal({ d, onClose }: ModalProps<{ id: string }>) {
  const s = useS();
  const v = byId(s.vendas, d.id);
  if (!v) return null;
  const prop = v.status === 'proposta';
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={`${prop ? 'Proposta' : 'Contrato de exemplo'} · ${v.id}`}
      description="Documento fictício, sem validade jurídica."
      footer={
        <>
          <Button onClick={onClose}>Fechar</Button>
          {prop && can(s, 'pacotes', 'e') && (
            <Button variant="primary" icon={<FileSignature />} onClick={() => adesao(v.id, onClose)}>
              Registrar aceite e adesão (simulado)
            </Button>
          )}
        </>
      }
    >
      {prop && (
        <Alert tone="info" className="mb-4">
          Ao registrar a adesão, um boleto fictício é emitido e o pacote fica {s.config.ativacao === 'pagamento' ? 'aguardando pagamento' : 'ativo'}.
        </Alert>
      )}
      <div className="doc-paper">{contratoTexto(s, v)}</div>
    </Modal>
  );
}

registerModal('pac', PacModal);
registerModal('venda', VendaModal);
registerModal('contrato', ContratoModal);
