import { useState } from 'react';
import { Link } from 'react-router';
import { Copy, ExternalLink, Link2, Send, XCircle } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ATIVOS, LINHA } from '@/data/constants';
import type { LinkPre } from '@/data/types';
import { byId, can, lastV, linkSt, linkUrl, log, nid, now, pac, srv, today, tok } from '@/domain/core';
import { addDays, fd, fdt } from '@/domain/dates';
import { Alert, Badge, Button, DataTable, Field, FormErrorSummary, Input, LinkButton, Modal, Select, StatusBadge, confirmAction, toast } from '@/components/ui';
import { openModal, registerModal, type ModalProps } from '../modals';
import { copyText, linkWa } from './actions';

/** Tabela de links de pré-consulta (por paciente ou geral). */
export function LinksTable({ links, showPac, caption }: { links: LinkPre[]; showPac?: boolean; caption: string }) {
  const s = useS();
  const clin = can(s, 'clinico');
  return (
    <>
      <DataTable
        caption={caption}
        rows={links}
        rowKey={(l) => l.id}
        columns={[
          {
            header: 'Link',
            cell: (l) => (
              <>
                <code className="text-[13px]">{l.token}</code>
                <div className="text-[13px] text-muted">
                  {l.id}
                  {l.ag ? ' · ' + l.ag : ''}
                </div>
              </>
            ),
          },
          ...(showPac
            ? [{ header: 'Paciente', cell: (l: LinkPre) => <Link to={`/pacientes/${l.paciente}`}>{pac(s, l.paciente).nome}</Link>, sort: (l: LinkPre) => pac(s, l.paciente).nome }]
            : []),
          { header: 'Modelo', cell: (l) => `${byId(s.formularios, l.modelo)?.nome ?? ''} · v${l.versao}` },
          { header: 'Criado', cell: (l) => fdt(l.criadoEm), sort: (l) => l.criadoEm },
          { header: 'Expira', cell: (l) => fd(l.expira), sort: (l) => l.expira },
          {
            header: 'Situação',
            cell: (l) => (
              <div className="space-y-1">
                <StatusBadge status={linkSt(s, l)} />
                {l.status === 'respondido' && (
                  <>
                    <div className="text-[13px] text-muted">
                      {l.respondente?.nome} · {fdt(l.respondidoEm)}
                    </div>
                    {l.revisao?.status === 'aguardando' ? <StatusBadge status="aguardandoRev" /> : <StatusBadge status="revisada" />}
                  </>
                )}
                {l.enviadoWa && <div className="text-[13px] text-muted">WhatsApp demo: {fdt(l.enviadoWa)}</div>}
              </div>
            ),
          },
          {
            header: '',
            noLabel: true,
            cell: (l) => {
              const st = linkSt(s, l);
              return (
                <div className="flex flex-wrap gap-1.5">
                  {st === 'ativo' && (
                    <>
                      <Button size="sm" icon={<Copy />} onClick={() => copyText(linkUrl(l.token))}>
                        Copiar
                      </Button>
                      <Button size="sm" icon={<Send />} onClick={() => linkWa(l.id)}>
                        WhatsApp
                      </Button>
                      <Button size="sm" variant="danger" icon={<XCircle />} onClick={() => revogarLink(l.id)}>
                        Cancelar link
                      </Button>
                    </>
                  )}
                  <LinkButton size="sm" variant="ghost" to={`/l/${l.token}`} icon={<ExternalLink />}>
                    Abrir link
                  </LinkButton>
                  {l.status === 'respondido' && clin && (
                    <LinkButton size="sm" variant="soft" to={`/prontuarios/${l.paciente}?aba=pre`}>
                      Ver no prontuário
                    </LinkButton>
                  )}
                </div>
              );
            },
          },
        ]}
      />
      {!clin && <p className="mt-2 text-[13px] text-muted">Respostas clínicas ocultas para este perfil.</p>}
    </>
  );
}

function revogarLink(id: string) {
  const l = byId(getS().links, id)!;
  confirmAction({
    title: 'Cancelar este link?',
    message: (
      <>
        O link <code>{l.token}</code> deixará de abrir o questionário. O registro e o histórico são preservados.
      </>
    ),
    danger: true,
    confirmLabel: 'Cancelar link',
    onConfirm: () => {
      act((x) => {
        const L = byId(x.links, id)!;
        L.status = 'revogado';
        L.revogadoEm = now(x);
        log(x, 'Link de pré-consulta revogado', `${L.id} · ${pac(x, L.paciente).nome}`);
      });
      toast('Link cancelado. Quem abrir verá a mensagem de link revogado.');
    },
  });
}

export function abrirNovoLink(pid: string) {
  const s = getS();
  const p = pac(s, pid);
  const ms = s.formularios.filter((f) => f.tipo === 'preconsulta' && f.ativo && (!f.assoc.linhas.length || f.assoc.linhas.includes(p.linha)));
  if (!ms.length) return toast('Nenhum modelo ativo de pré-consulta associado a esta linha de cuidado.', 'warning');
  const nx = s.agenda.filter((a) => a.paciente === p.id && ATIVOS.includes(a.status))[0];
  openModal('link', { p: p.id, modelo: ms[0].id, dias: String(s.config.linkDias), ag: nx ? nx.id : '' });
}

function NovoLinkModal({ d: init, onClose }: ModalProps<{ p: string; modelo: string; dias: string; ag: string }>) {
  const s = useS();
  const [d, setD] = useState(init);
  const [err, setErr] = useState<string | null>(null);
  const p = pac(s, d.p);
  const ms = s.formularios.filter((f) => f.tipo === 'preconsulta' && f.ativo);
  const salvar = () => {
    const n = Number(d.dias);
    if (!(n >= 1 && n <= 30)) return setErr('Validade: informe entre 1 e 30 dias.');
    let id = '';
    act((x) => {
      const f = byId(x.formularios, d.modelo)!;
      const l: LinkPre = {
        id: nid(x, 'L'),
        token: tok('pc'),
        paciente: d.p,
        ag: d.ag || null,
        modelo: f.id,
        versao: lastV(f).v,
        status: 'ativo',
        criadoEm: now(x),
        criadoPor: x.ui.user,
        expira: addDays(today(x), n),
        enviadoWa: null,
        respondente: null,
        respostas: null,
        respondidoEm: null,
        rascunho: null,
        revisao: null,
      };
      x.links.push(l);
      id = l.id;
      log(x, 'Link de pré-consulta gerado', `${l.id} · ${pac(x, d.p).nome} · ${f.nome} v${l.versao}`);
    });
    openModal('linkOk', { id });
  };
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Gerar link de pré-consulta · ${p.nome}`}
      description={`Blocos aplicados: geral + ${LINHA[p.linha]}. O link guarda a versão do modelo usada no envio.`}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" icon={<Link2 />} onClick={salvar}>
            Gerar link
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={err ? [{ field: 'lk-dias', message: err }] : []} />
      <div className="space-y-4">
        <Field label="Modelo">
          <Select value={d.modelo} onChange={(e) => setD({ ...d, modelo: e.target.value })} options={ms.map((f) => [f.id, `${f.nome} · v${lastV(f).v}`])} />
        </Field>
        <Field label="Vincular ao agendamento">
          <Select value={d.ag} onChange={(e) => setD({ ...d, ag: e.target.value })}>
            <option value="">Sem agendamento</option>
            {s.agenda
              .filter((a) => a.paciente === p.id && ATIVOS.includes(a.status))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {srv(s, a.servico).nome} · {fd(a.data)} {a.hora}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Validade (dias)" id="lk-dias" hint="Entre 1 e 30 dias." error={err}>
          <Input type="number" min={1} max={30} value={d.dias} onChange={(e) => setD({ ...d, dias: e.target.value })} className="max-w-40" />
        </Field>
      </div>
    </Modal>
  );
}

function LinkOkModal({ d, onClose }: ModalProps<{ id: string }>) {
  const s = useS();
  const l = byId(s.links, d.id);
  if (!l) return null;
  const url = linkUrl(l.token);
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title="Link gerado"
      footer={
        <>
          <Button icon={<Copy />} onClick={() => copyText(url)}>
            Copiar link
          </Button>
          <Button icon={<Send />} onClick={() => linkWa(l.id)} disabled={!!l.enviadoWa}>
            {l.enviadoWa ? 'Enviado no WhatsApp demo' : 'Enviar pelo WhatsApp demo'}
          </Button>
          <LinkButton variant="primary" to={`/l/${l.token}`} onClick={onClose} icon={<ExternalLink />}>
            Abrir link
          </LinkButton>
        </>
      }
    >
      <Alert tone="success" title={`Link ${l.id} ativo até ${fd(l.expira)}`}>
        Versão {l.versao} do modelo. <Badge tone="neutral">token fictício</Badge>
      </Alert>
      <Field label="Endereço navegável" className="mt-4">
        <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
      </Field>
    </Modal>
  );
}

registerModal('link', NovoLinkModal);
registerModal('linkOk', LinkOkModal);
