import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { CheckCircle2, Copy, Download, ExternalLink, FileSignature, Link2, Save, Send, Unlock, XCircle } from 'lucide-react';
import { useS, act } from '@/store';
import { DOCT } from '@/data/constants';
import type { Documento } from '@/data/types';
import { byId, fill, linkUrl, log, me, now, pac, seesPac, tok, usr, waSend } from '@/domain/core';
import { fdt } from '@/domain/dates';
import { Alert, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, LinkButton, Modal, StatusBadge, Textarea, confirmAction, toast, cn } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { copyText } from '../shared/actions';

const FLUXO: Array<[Documento['status'], string]> = [
  ['rascunho', 'Rascunho'],
  ['assinado', 'Assinado (simulado)'],
  ['liberado', 'Liberado'],
];

function novoLinkDoc(s: Parameters<Parameters<typeof act>[0]>[0], doc: Documento) {
  const l = { token: tok('dc'), status: 'ativo' as const, em: now(s), acessos: 0 };
  doc.links.push(l);
  doc.hist.push({ em: now(s), por: s.ui.user, txt: 'Link individual gerado' });
  return l;
}

export function exportTxt(doc: Documento, quando: string) {
  return `DEMONSTRAÇÃO · SEM VALIDADE\n${'—'.repeat(30)}\n${doc.conteudo}\n${'—'.repeat(30)}\nSituação: ${doc.status} · ${doc.id} · exportado em ${fdt(quando)}\nDEMONSTRAÇÃO · SEM VALIDADE`;
}

export function DocumentoPage() {
  const { id = '' } = useParams();
  const s = useS();
  const d = byId(s.documentos, id);
  const [tit, setTit] = useState(d?.titulo ?? '');
  const [txt, setTxt] = useState(d?.conteudo ?? '');
  useEffect(() => {
    if (d) {
      setTit(d.titulo);
      setTxt(d.conteudo);
    }
    // recarrega só ao trocar de documento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d?.id]);
  if (!d)
    return (
      <>
        <PageHeader title="Documento não encontrado" crumbs={[['Documentos', '/documentos'], [id]]} />
        <EmptyState title={`O documento ${id} não existe.`} />
      </>
    );
  if (!seesPac(s, d.paciente))
    return (
      <>
        <PageHeader title="Sem acesso" crumbs={[['Documentos', '/documentos'], [id]]} />
        <EmptyState title="Sem acesso a este paciente." />
      </>
    );
  const p = pac(s, d.paciente);
  const own = d.autor === me(s).id;
  const idx = FLUXO.findIndex((f) => f[0] === d.status);
  const upd = (fn: (doc: Documento, x: Parameters<Parameters<typeof act>[0]>[0]) => void) => act((x) => fn(byId(x.documentos, d.id)!, x));

  const salvar = () => {
    upd((doc, x) => {
      doc.titulo = tit;
      doc.conteudo = txt;
      doc.hist.push({ em: now(x), por: x.ui.user, txt: 'Rascunho editado' });
    });
    toast('Rascunho salvo.');
  };
  const assinar = () =>
    confirmAction({
      title: 'Assinar documento (simulado)?',
      message: 'A assinatura é apenas demonstrativa e não tem validade. Após assinar, o conteúdo fica bloqueado.',
      confirmLabel: 'Assinar',
      onConfirm: () => {
        upd((doc, x) => {
          doc.titulo = tit;
          doc.conteudo = /DEMONSTRAÇÃO · SEM VALIDADE/.test(txt) ? txt : 'DEMONSTRAÇÃO · SEM VALIDADE\n' + txt;
          doc.status = 'assinado';
          doc.hist.push({ em: now(x), por: x.ui.user, txt: 'Assinado (simulado)' });
          log(x, 'Documento assinado (simulado)', `${doc.id} · ${pac(x, doc.paciente).nome}`);
        });
        toast('Documento assinado (simulado).');
      },
    });
  const liberar = () => {
    upd((doc, x) => {
      doc.status = 'liberado';
      doc.hist.push({ em: now(x), por: x.ui.user, txt: 'Liberado' });
      log(x, 'Documento liberado', `${doc.id} · ${DOCT[doc.tipo]} · ${pac(x, doc.paciente).nome}`);
    });
    toast('Documento liberado. Gere um link individual para compartilhar.');
  };
  const gerarLink = () => {
    upd((doc, x) => void novoLinkDoc(x, doc));
    toast('Link individual gerado.');
  };
  const compartilhar = () => {
    upd((doc, x) => {
      let l = doc.links.find((y) => y.status === 'ativo');
      if (!l) l = novoLinkDoc(x, doc);
      const P = pac(x, doc.paciente);
      waSend(x, P.id, fill(x.config.msgs.documento, { contato: P.resp?.nome || P.nome, documento: doc.titulo, paciente: P.nome, link: linkUrl(l.token) }));
      doc.hist.push({ em: now(x), por: x.ui.user, txt: 'Compartilhado no WhatsApp demo' });
      log(x, 'Documento compartilhado', `${doc.id} · ${P.nome} · WhatsApp demo`);
    });
    toast('Compartilhamento registrado na caixa de mensagens demo.');
  };
  const revogar = (i: number) => {
    const l = d.links[i];
    confirmAction({
      title: 'Revogar link?',
      message: (
        <>
          Quem abrir <code>{l.token}</code> verá que o acesso foi revogado.
        </>
      ),
      danger: true,
      confirmLabel: 'Revogar',
      onConfirm: () => {
        upd((doc, x) => {
          const L = doc.links[i];
          L.status = 'revogado';
          L.revogadoEm = now(x);
          doc.hist.push({ em: now(x), por: x.ui.user, txt: 'Link revogado' });
          log(x, 'Link de documento revogado', `${doc.id} · ${L.token}`);
        });
        toast('Link revogado.');
      },
    });
  };

  return (
    <>
      <PageHeader
        title={`${DOCT[d.tipo]} · ${p.nome}`}
        crumbs={[
          ['Prontuário', `/prontuarios/${p.id}?aba=docs`],
          [`${DOCT[d.tipo]} ${d.id}`],
        ]}
        meta={
          <>
            <span className="text-sm text-muted">
              {d.id} · autora {usr(s, d.autor).nome}
            </span>
            <StatusBadge status={d.status} />
          </>
        }
        actions={
          <Button icon={<Download />} onClick={() => openModal('docExp', { id: d.id })}>
            Pré-visualizar exportação
          </Button>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title={d.status === 'rascunho' && own ? 'Conteúdo (rascunho editável)' : 'Conteúdo'} />
          <CardBody>
            {d.status === 'rascunho' && own ? (
              <div className="space-y-4">
                <Field label="Título">
                  <Input value={tit} onChange={(e) => setTit(e.target.value)} />
                </Field>
                <Field label="Conteúdo">
                  <Textarea rows={16} value={txt} onChange={(e) => setTxt(e.target.value)} className="font-sans" />
                </Field>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button icon={<Save />} onClick={salvar}>
                    Salvar rascunho
                  </Button>
                  <Button variant="primary" icon={<FileSignature />} onClick={assinar}>
                    Assinar (simulado)
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="doc-paper">{d.conteudo}</div>
                {d.status === 'rascunho' && <p className="mt-2 text-[13px] text-muted">Somente a autora edita o rascunho.</p>}
              </>
            )}
          </CardBody>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title="Fluxo do documento" />
            <CardBody>
              <ol className="grid gap-2 sm:grid-cols-3">
                {FLUXO.map(([k, l], i) => (
                  <li
                    key={k}
                    aria-current={i === idx ? 'step' : undefined}
                    className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold', i <= idx ? 'border-success/30 bg-success-soft text-success' : 'border-line text-muted')}
                  >
                    {i <= idx ? <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> : <span className="grid size-4 shrink-0 place-items-center rounded-full border border-current text-[10px]">{i + 1}</span>}
                    {l}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                {d.status === 'assinado' && own && (
                  <Button variant="primary" icon={<Unlock />} onClick={liberar}>
                    Liberar documento
                  </Button>
                )}
                {d.status === 'liberado' && (
                  <>
                    <Button icon={<Link2 />} onClick={gerarLink}>
                      Gerar link individual
                    </Button>
                    <Button variant="primary" icon={<Send />} onClick={compartilhar}>
                      Compartilhar no WhatsApp demo
                    </Button>
                  </>
                )}
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Links de visualização" />
            <CardBody>
              {d.links.length ? (
                <ul className="divide-y divide-line">
                  {d.links.map((l, i) => (
                    <li key={l.token} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="text-[13px]">{l.token}</code>
                          <StatusBadge status={l.status} />
                        </div>
                        <p className="mt-0.5 text-[13px] text-muted">
                          criado {fdt(l.em)}
                          {l.revogadoEm ? ' · revogado ' + fdt(l.revogadoEm) : ''} · {l.acessos || 0} acesso(s)
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {l.status === 'ativo' ? (
                          <>
                            <Button size="sm" icon={<Copy />} onClick={() => copyText(linkUrl(l.token))}>
                              Copiar
                            </Button>
                            <LinkButton size="sm" variant="ghost" to={`/l/${l.token}`} icon={<ExternalLink />}>
                              Abrir link
                            </LinkButton>
                            <Button size="sm" variant="danger" icon={<XCircle />} onClick={() => revogar(i)}>
                              Revogar
                            </Button>
                          </>
                        ) : (
                          <LinkButton size="sm" variant="ghost" to={`/l/${l.token}`}>
                            Testar link
                          </LinkButton>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Nenhum link gerado. Libere o documento para gerar.</p>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Histórico" />
            <ol className="divide-y divide-line px-5 text-sm">
              {d.hist.map((h, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <span>{h.txt}</span>
                  <span className="text-muted">
                    {fdt(h.em)} · {usr(s, h.por).nome}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function DocExpModal({ d, onClose }: ModalProps<{ id: string }>) {
  const s = useS();
  const doc = byId(s.documentos, d.id);
  if (!doc) return null;
  const txt = exportTxt(doc, s.baseDate + 'T' + new Date().toTimeString().slice(0, 5));
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title="Exportação (simulada)"
      description="Download real desativado no ambiente de demonstração. Use “Copiar texto” para levar o conteúdo fictício."
      footer={
        <>
          <Button icon={<Copy />} onClick={() => copyText(txt, 'Texto copiado.')}>
            Copiar texto
          </Button>
          <Button variant="primary" onClick={onClose}>
            Fechar
          </Button>
        </>
      }
    >
      <Alert tone="warning" className="mb-4">
        Documento de demonstração sem validade.
      </Alert>
      <div className="doc-paper">{txt}</div>
    </Modal>
  );
}
registerModal('docExp', DocExpModal);
