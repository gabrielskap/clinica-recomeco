import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useS, act } from '@/store';
import { ESP, LINHA, ORIG } from '@/data/constants';
import type { Esp, Linha, Origem } from '@/data/types';
import { byId, fill, lastV, linkUrl, log, nid, now, pac, tok, waSend } from '@/domain/core';
import { brl } from '@/domain/dates';
import { convertLead, valorVenda } from '@/domain/vendas';
import { Alert, Button, Checkbox, Field, FormErrorSummary, Input, Modal, Select, Textarea, toast } from '@/components/ui';
import { registerModal, type ModalProps } from '../modals';
import { OpcionaisBoxes } from '../pacientes/pacModals';

type FErr = { field?: string; message: string };
const fe = (e: FErr[], f: string) => e.find((x) => x.field === f)?.message ?? null;

function LeadModal({ onClose }: ModalProps) {
  const s = useS();
  const [, setSp] = useSearchParams();
  const [d, setD] = useState({ nome: '', idade: '', interlocutor: '', papel: 'Familiar', tel: '', origem: 'busca' as Origem, origemDet: '', resp: 'U04', notas: '' });
  const [errs, setErrs] = useState<FErr[]>([]);
  const set = (k: keyof typeof d, v: string) => setD({ ...d, [k]: v });
  const salvar = () => {
    const e: FErr[] = [];
    if (!d.nome.trim()) e.push({ field: 'ld-nome', message: 'Informe o nome da pessoa a ser atendida.' });
    if (!d.interlocutor.trim()) e.push({ field: 'ld-int', message: 'Informe quem entrou em contato.' });
    if (!/\d{4}/.test(d.tel)) e.push({ field: 'ld-tel', message: 'Informe um telefone com ao menos 4 dígitos.' });
    if (e.length) return setErrs(e);
    let w = '';
    act((x) => {
      const id = nid(x, 'LD');
      const conv = { id: nid(x, 'W'), contato: d.interlocutor, tel: d.tel, paciente: null, lead: id, modo: 'humano' as const, msgs: [{ de: 'sistema' as const, texto: 'Lead cadastrado manualmente.', em: now(x) }] };
      x.conversas.unshift(conv);
      w = conv.id;
      x.leads.unshift({ id, nome: d.nome.trim(), idade: Number(d.idade) || null, interlocutor: d.interlocutor.trim(), papel: d.papel, tel: d.tel, email: '', origem: d.origem, origemDet: d.origemDet, etapa: 'novo', resp: d.resp, notas: d.notas, conv: w, proposta: null, paciente: null, criadoEm: now(x) });
      log(x, 'Lead criado', `${id} · ${d.nome} · ${ORIG[d.origem]}`);
    });
    onClose();
    setSp({ aba: 'conv', conv: w }, { replace: true });
    toast('Lead criado com origem registrada.');
  };
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title="Novo lead"
      description="Contato inicial de quem procurou a clínica. A origem fica registrada para relatórios."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={salvar}>
            Salvar lead
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={errs} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome da pessoa a ser atendida" id="ld-nome" required error={fe(errs, 'ld-nome')}>
          <Input value={d.nome} onChange={(e) => set('nome', e.target.value)} />
        </Field>
        <Field label="Idade">
          <Input type="number" min={0} value={d.idade} onChange={(e) => set('idade', e.target.value)} />
        </Field>
        <Field label="Nome de quem entrou em contato" id="ld-int" required error={fe(errs, 'ld-int')}>
          <Input value={d.interlocutor} onChange={(e) => set('interlocutor', e.target.value)} />
        </Field>
        <Field label="Papel do interlocutor">
          <Select value={d.papel} onChange={(e) => set('papel', e.target.value)} options={['Paciente', 'Familiar', 'Cuidador', 'Outro'].map((x) => [x, x])} />
        </Field>
        <Field label="Telefone (fictício)" id="ld-tel" required error={fe(errs, 'ld-tel')}>
          <Input type="tel" value={d.tel} onChange={(e) => set('tel', e.target.value)} />
        </Field>
        <Field label="Origem" required>
          <Select value={d.origem} onChange={(e) => set('origem', e.target.value)} options={Object.entries(ORIG)} />
        </Field>
        <Field label="Detalhe da origem">
          <Input value={d.origemDet} onChange={(e) => set('origemDet', e.target.value)} />
        </Field>
        <Field label="Responsável">
          <Select value={d.resp} onChange={(e) => set('resp', e.target.value)} options={s.usuarios.filter((u) => ['operacoes', 'gestora'].includes(u.perfil)).map((u) => [u.id, u.nome])} />
        </Field>
        <Field label="Notas operacionais" className="sm:col-span-2">
          <Textarea rows={3} value={d.notas} onChange={(e) => set('notas', e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function PropostaModal({ d: init, onClose }: ModalProps<{ lead: string; catalogo: string; pagador: string; opc: Esp[] }>) {
  const s = useS();
  const [d, setD] = useState(init);
  const l = byId(s.leads, d.lead)!;
  const k = byId(s.catalogo, d.catalogo) ?? s.catalogo[0];
  const val = valorVenda(k, d.opc);
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Enviar proposta · ${l.nome}`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => {
              act((x) => {
                const L = byId(x.leads, d.lead)!;
                const K = byId(x.catalogo, d.catalogo)!;
                L.proposta = { catalogo: K.id, valor: val, opc: d.opc, enviadaEm: now(x), pagador: d.pagador === 'convenio' ? 'Plano Horizonte (exploratório · regras pendentes)' : 'Particular' };
                L.etapa = 'proposta';
                const c = byId(x.conversas, L.conv);
                if (c) c.msgs.push({ de: 'clinica', texto: `Proposta enviada: ${K.nome}, ${brl(val)} (valor ilustrativo), vigência de ${K.vigencia} dias.`, em: now(x), por: x.ui.user });
                log(x, 'Proposta enviada', `${L.id} · ${K.nome} · ${brl(val)}`);
              });
              onClose();
              toast('Proposta registrada e enviada na conversa demo.');
            }}
          >
            Enviar no WhatsApp demo
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Pacote">
          <Select value={d.catalogo} onChange={(e) => setD({ ...d, catalogo: e.target.value, opc: [] })} options={s.catalogo.filter((x) => x.ativo).map((x) => [x.id, x.nome])} />
        </Field>
        <OpcionaisBoxes catId={d.catalogo} value={d.opc} onChange={(opc) => setD({ ...d, opc })} />
        <Field label="Pagador">
          <Select
            value={d.pagador}
            onChange={(e) => setD({ ...d, pagador: e.target.value })}
            options={[
              ['particular', 'Particular'],
              ['convenio', 'Convênio “Plano Horizonte” (exploratório)'],
            ]}
          />
        </Field>
        {d.pagador === 'convenio' && <Alert tone="info">Convênio é registrado apenas como origem/pagador em proposta exploratória. Contratação, faturamento e regras próprias estão pendentes de definição.</Alert>}
        <div className="rounded-lg border border-primary/20 bg-primary-soft px-4 py-3">
          <p className="text-sm text-muted">Valor da proposta</p>
          <p className="text-2xl font-bold tabular-nums">{brl(val)}</p>
          <p className="text-[13px] text-muted">Vigência de {k.vigencia} dias.</p>
        </div>
      </div>
    </Modal>
  );
}

function ConverterModal({ d: init, onClose }: ModalProps<{ lead: string; nome: string; idade: string; linha: Linha; respNome: string; respVinc: string; tel: string; equipe: string[] }>) {
  const s = useS();
  const [d, setD] = useState(init);
  const [errs, setErrs] = useState<FErr[]>([]);
  const l = byId(s.leads, d.lead)!;
  const salvar = () => {
    const e: FErr[] = [];
    if (!d.nome.trim()) e.push({ field: 'cv-nome', message: 'Informe o nome do paciente.' });
    if (e.length) return setErrs(e);
    let res: { id?: string; dup?: string } = {};
    act((x) => {
      const r = convertLead(x, byId(x.leads, d.lead)!, d);
      res = 'dup' in r ? { dup: r.dup.id } : { id: r.id };
    });
    if (res.dup) return setErrs([{ message: `Já existe o cadastro ${res.dup} com este nome. Abra o cadastro existente em vez de duplicar.` }]);
    onClose();
    toast(`Paciente ${res.id} criado a partir do lead, com origem e proposta vinculadas.`);
  };
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title="Converter lead em paciente"
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={salvar}>
            Criar paciente
          </Button>
        </>
      }
    >
      <Alert tone="info" className="mb-4">
        A origem <b>{ORIG[l.origem]}</b> ({l.origemDet}) será copiada para o cadastro{l.proposta ? ' e a proposta vira uma venda em situação “Proposta”' : ''}. A conversão ocorre uma única vez.
      </Alert>
      <FormErrorSummary errors={errs} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome do paciente" id="cv-nome" required error={fe(errs, 'cv-nome')}>
          <Input value={d.nome} onChange={(e) => setD({ ...d, nome: e.target.value })} />
        </Field>
        <Field label="Idade">
          <Input type="number" value={d.idade} onChange={(e) => setD({ ...d, idade: e.target.value })} />
        </Field>
        <Field label="Linha de cuidado" required>
          <Select value={d.linha} onChange={(e) => setD({ ...d, linha: e.target.value as Linha })} options={Object.entries(LINHA)} />
        </Field>
        <Field label="Telefone do paciente (fictício)">
          <Input type="tel" value={d.tel} onChange={(e) => setD({ ...d, tel: e.target.value })} />
        </Field>
        <Field label="Responsável/familiar">
          <Input value={d.respNome} onChange={(e) => setD({ ...d, respNome: e.target.value })} />
        </Field>
        <Field label="Vínculo do responsável">
          <Input value={d.respVinc} onChange={(e) => setD({ ...d, respVinc: e.target.value })} />
        </Field>
      </div>
      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-bold">Equipe vinculada</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.usuarios
            .filter((u) => u.esp && u.status === 'ativo')
            .map((u) => (
              <Checkbox key={u.id} label={u.nome} description={ESP[u.esp!]} checked={d.equipe.includes(u.id)} onChange={(e) => setD({ ...d, equipe: e.target.checked ? [...d.equipe, u.id] : d.equipe.filter((x) => x !== u.id) })} />
            ))}
        </div>
      </fieldset>
    </Modal>
  );
}

function PesqModal({ d, onClose }: ModalProps<{ paciente: string }>) {
  const s = useS();
  const [, setSp] = useSearchParams();
  const [pid, setPid] = useState(d.paciente);
  const f = byId(s.formularios, 'F002')!;
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Gerar pesquisa de satisfação"
      description={`Modelo: Pesquisa de satisfação · v${lastV(f).v}. O link é enviado pela caixa de mensagens demo.`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={() => {
              act((x) => {
                const p = pac(x, pid);
                const F = byId(x.formularios, 'F002')!;
                const q = { id: nid(x, 'Q'), token: tok('ps'), paciente: pid, modelo: 'F002', versao: lastV(F).v, status: 'enviada' as const, enviadaEm: now(x), respondidaEm: null, respondente: null, respostas: null };
                x.pesquisas.unshift(q);
                waSend(x, pid, fill(x.config.msgs.pesquisa, { contato: p.resp?.nome || p.nome, paciente: p.nome, link: linkUrl(q.token) }));
                log(x, 'Pesquisa de satisfação enviada', `${q.id} · ${p.nome}`);
              });
              onClose();
              if (location.hash.startsWith('#/captacao')) setSp({ aba: 'pesq' }, { replace: true });
              toast('Pesquisa enviada no WhatsApp demo. Abra o link para responder.');
            }}
          >
            Gerar e enviar
          </Button>
        </>
      }
    >
      <Field label="Paciente">
        <Select value={pid} onChange={(e) => setPid(e.target.value)} options={s.pacientes.map((p) => [p.id, `${p.id} · ${p.nome}`])} />
      </Field>
    </Modal>
  );
}

registerModal('lead', LeadModal);
registerModal('proposta', PropostaModal);
registerModal('converter', ConverterModal);
registerModal('pesq', PesqModal);
