import { useState } from 'react';
import { useParams } from 'react-router';
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Power, Send, Trash2, X } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ESP, ESPS, LINHA, QT } from '@/data/constants';
import type { Answers, Bloco, DemoState, Esp, Linha, QTipo } from '@/data/types';
import { allQ, byId, can, lastV, log, now, usr } from '@/domain/core';
import { fdt } from '@/domain/dates';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, EmptyState, Field, IconButton, Input, Modal, Select, StatusBadge, Textarea, confirmAction, toast } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { openModal, registerModal, type ModalProps } from '../modals';
import { need } from '../shared/actions';
import { QuestionField } from '../externo/QuestionField';
import { TIPO_FORM } from './FormulariosPage';

const draft = (x: DemoState, fid: string) => byId(x.formularios, fid)!.rascunho!;
const mv = <T,>(arr: T[], i: number, d: number) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
};

export function FormularioPage() {
  const { id = '' } = useParams();
  const s = useS();
  const [ver, setVer] = useState<number | null>(null);
  const [novoTipo, setNovoTipo] = useState<Record<number, QTipo>>({});
  const f = byId(s.formularios, id);
  if (!f)
    return (
      <>
        <PageHeader title="Modelo não encontrado" crumbs={[['Formulários', '/formularios'], [id]]} />
        <EmptyState title={`O modelo ${id} não existe.`} />
      </>
    );
  const ex = can(s, 'formularios', 'e');
  const r = f.rascunho;
  const lv = lastV(f);
  const sv = ver ? f.versoes.find((v) => v.v === ver) : null;

  const publicar = () => {
    const err: string[] = [];
    r!.blocos.forEach((b, bi) => {
      if (!b.titulo.trim()) err.push(`Bloco ${bi + 1}: informe o título.`);
      if (!b.perguntas.length) err.push(`Bloco “${b.titulo || bi + 1}”: inclua ao menos uma pergunta.`);
      b.perguntas.forEach((q, qi) => {
        const w = `Bloco “${b.titulo}”, pergunta ${qi + 1}`;
        if (!q.texto.trim()) err.push(`${w}: escreva o texto.`);
        if ((q.tipo === 'unica' || q.tipo === 'multipla') && q.opcoes.length < 2) err.push(`${w}: informe ao menos duas opções.`);
        if (q.tipo === 'lista' && !q.campos.length) err.push(`${w}: informe os campos da lista.`);
      });
    });
    if (!r!.blocos.length) err.push('Inclua ao menos um bloco.');
    if (err.length) return openModal('erros', { titulo: 'Corrija antes de publicar', lista: err });
    confirmAction({
      title: `Publicar versão ${lv.v + 1}?`,
      message: 'Novos links passam a usar esta versão. Links já enviados e respostas históricas continuam com a versão original.',
      confirmLabel: 'Publicar',
      onConfirm: () => {
        act((x) => {
          const F = byId(x.formularios, f.id)!;
          F.versoes.push({ v: lastV(F).v + 1, em: now(x), por: x.ui.user, blocos: JSON.parse(JSON.stringify(F.rascunho!.blocos)) });
          F.rascunho = null;
          log(x, 'Nova versão de formulário publicada', `${F.id} · ${F.nome} · v${lastV(F).v}`);
        });
        toast(`Versão ${lv.v + 1} publicada.`);
      },
    });
  };

  return (
    <>
      <PageHeader
        title={f.nome}
        crumbs={[['Formulários', '/formularios'], [f.nome]]}
        meta={
          <>
            <span className="text-sm text-muted">
              {f.id} · {TIPO_FORM[f.tipo]} · versão publicada v{lv.v}
            </span>
            <StatusBadge status={f.ativo ? 'ativo' : 'inativo'} />
            {r && <Badge tone="warning">Rascunho da v{lv.v + 1}</Badge>}
          </>
        }
        actions={
          ex && (
            <>
              {r ? (
                <>
                  <Button icon={<Eye />} onClick={() => openModal('prev', { blocos: r.blocos, titulo: f.nome + ' · prévia do rascunho' })}>
                    Prévia
                  </Button>
                  <Button variant="primary" icon={<Send />} onClick={publicar}>
                    Publicar v{lv.v + 1}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      confirmAction({
                        title: 'Descartar rascunho?',
                        message: 'As alterações não publicadas serão perdidas.',
                        danger: true,
                        confirmLabel: 'Descartar',
                        onConfirm: () => act((x) => void (byId(x.formularios, f.id)!.rascunho = null)),
                      })
                    }
                  >
                    Descartar rascunho
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    icon={<Pencil />}
                    onClick={() => {
                      if (!need('formularios')) return;
                      act((x) => {
                        const F = byId(x.formularios, f.id)!;
                        F.rascunho = { blocos: JSON.parse(JSON.stringify(lastV(F).blocos)) };
                      });
                    }}
                  >
                    Editar (rascunho da v{lv.v + 1})
                  </Button>
                  <Button icon={<Eye />} onClick={() => openModal('prev', { blocos: lv.blocos, titulo: `${f.nome} · v${lv.v}` })}>
                    Prévia da v{lv.v}
                  </Button>
                </>
              )}
              <Button
                variant={f.ativo ? 'danger' : 'secondary'}
                icon={<Power />}
                onClick={() =>
                  confirmAction({
                    title: f.ativo ? 'Desativar modelo?' : 'Reativar modelo?',
                    message: f.ativo ? 'Novos links e evoluções não poderão usar este modelo. Respostas e registros existentes são preservados.' : 'O modelo volta a ficar disponível.',
                    danger: f.ativo,
                    confirmLabel: f.ativo ? 'Desativar' : 'Reativar',
                    onConfirm: () =>
                      act((x) => {
                        const F = byId(x.formularios, f.id)!;
                        F.ativo = !F.ativo;
                        log(x, F.ativo ? 'Modelo reativado' : 'Modelo desativado', F.id);
                      }),
                  })
                }
              >
                {f.ativo ? 'Desativar modelo' : 'Reativar modelo'}
              </Button>
            </>
          )
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Associação" level={2} />
          <CardBody className="space-y-4">
            {(
              [
                ['esp', 'Especialidades', ESPS.map((e) => [e, ESP[e]])],
                ['linhas', 'Linhas de cuidado', Object.entries(LINHA)],
              ] as Array<['esp' | 'linhas', string, Array<[string, string]>]>
            ).map(([k, l, opts]) => (
              <fieldset key={k}>
                <legend className="mb-2 text-sm font-bold">{l}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {opts.map(([v, lab]) => (
                    <Checkbox
                      key={v}
                      label={lab}
                      disabled={!ex}
                      checked={(f.assoc[k] as string[]).includes(v)}
                      onChange={(e) =>
                        act((x) => {
                          const F = byId(x.formularios, f.id)!;
                          const st = new Set<string>(F.assoc[k]);
                          if (e.target.checked) st.add(v);
                          else st.delete(v);
                          if (k === 'esp') F.assoc.esp = [...st] as Esp[];
                          else F.assoc.linhas = [...st] as Linha[];
                        })
                      }
                    />
                  ))}
                </div>
              </fieldset>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Versões" level={2} />
          <ul className="divide-y divide-line px-5">
            {f.versoes
              .slice()
              .reverse()
              .map((v) => {
                const uses =
                  s.links.filter((l) => l.modelo === f.id && l.versao === v.v).length +
                  s.pesquisas.filter((q) => q.modelo === f.id && q.versao === v.v).length +
                  s.evolucoes.filter((e) => e.modelo === f.id && e.mv === v.v).length;
                return (
                  <li key={v.v} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[15px]">
                    <span>
                      <b>v{v.v}</b> · {fdt(v.em)} · {usr(s, v.por).nome}
                      <span className="block text-[13px] text-muted">
                        {allQ(v.blocos).length} perguntas · {uses} registro(s) usando esta versão
                      </span>
                    </span>
                    <Button size="sm" variant={ver === v.v ? 'soft' : 'secondary'} aria-pressed={ver === v.v} onClick={() => setVer(ver === v.v ? null : v.v)}>
                      {ver === v.v ? 'Ocultar' : 'Ver'}
                    </Button>
                  </li>
                );
              })}
          </ul>
        </Card>
      </div>

      {sv && (
        <Card className="mt-5">
          <CardHeader
            title={`Versão ${sv.v} (somente leitura)`}
            actions={
              <IconButton label="Fechar versão" size="sm" onClick={() => setVer(null)}>
                <X />
              </IconButton>
            }
          />
          <CardBody className="space-y-4">
            {sv.blocos.map((b) => (
              <section key={b.id} className="rounded-lg border border-line bg-surface p-4">
                <h3 className="text-base">
                  {b.titulo} <span className="text-[13px] font-normal text-muted">· {b.linha ? LINHA[b.linha] : 'Bloco geral'}</span>
                </h3>
                <ol className="mt-2 list-decimal space-y-1 pl-6 text-[15px]">
                  {b.perguntas.map((q) => (
                    <li key={q.id}>
                      {q.texto}{' '}
                      <span className="text-[13px] text-muted">
                        ({QT[q.tipo]}
                        {q.obrig ? ', obrigatória' : ''})
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </CardBody>
        </Card>
      )}

      {r && (
        <section aria-labelledby="rasc-h" className="mt-8">
          <h2 id="rasc-h" className="text-xl">
            Rascunho da v{lv.v + 1}
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">Alterações salvas automaticamente no rascunho. Nada muda para os links já enviados.</p>
          <div className="space-y-5">
            {r.blocos.map((b, bi) => (
              <BlocoEditor key={b.id} fid={f.id} b={b} bi={bi} n={r.blocos.length} novoTipo={novoTipo[bi] ?? 'texto'} setNovoTipo={(t) => setNovoTipo({ ...novoTipo, [bi]: t })} />
            ))}
          </div>
          <Button
            className="mt-4"
            icon={<Plus />}
            onClick={() => act((x) => void draft(x, f.id).blocos.push({ id: 'b-' + Math.random().toString(36).slice(2, 6), titulo: 'Novo bloco', linha: null, perguntas: [] }))}
          >
            Adicionar bloco
          </Button>
        </section>
      )}
      {!ex && (
        <Alert tone="info" className="mt-5">
          Seu perfil visualiza os modelos, mas não os edita.
        </Alert>
      )}
    </>
  );
}

function BlocoEditor({ fid, b, bi, n, novoTipo, setNovoTipo }: { fid: string; b: Bloco; bi: number; n: number; novoTipo: QTipo; setNovoTipo: (t: QTipo) => void }) {
  const up = (fn: (blk: Bloco) => void) => act((x) => fn(draft(x, fid).blocos[bi]));
  return (
    <Card as="section" aria-label={`Bloco ${bi + 1}: ${b.titulo}`}>
      <div className="flex flex-wrap items-end gap-3 border-b border-line bg-surface px-5 py-4 rounded-t-[var(--radius-card)]">
        <Field label={`Título do bloco ${bi + 1}`} className="min-w-60 flex-1">
          <Input className="font-bold" value={b.titulo} onChange={(e) => up((blk) => void (blk.titulo = e.target.value))} />
        </Field>
        <Field label="Aplicado a" className="w-full sm:w-60">
          <Select value={b.linha ?? ''} onChange={(e) => up((blk) => void (blk.linha = (e.target.value || null) as Linha | null))}>
            <option value="">Bloco geral (todos)</option>
            {Object.entries(LINHA).map(([k, v]) => (
              <option key={k} value={k}>
                Específico: {v}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex gap-1">
          <IconButton label="Subir bloco" variant="secondary" disabled={bi === 0} onClick={() => act((x) => mv(draft(x, fid).blocos, bi, -1))}>
            <ArrowUp />
          </IconButton>
          <IconButton label="Descer bloco" variant="secondary" disabled={bi === n - 1} onClick={() => act((x) => mv(draft(x, fid).blocos, bi, 1))}>
            <ArrowDown />
          </IconButton>
          <Button
            variant="danger"
            icon={<Trash2 />}
            onClick={() =>
              confirmAction({
                title: 'Remover bloco?',
                message: 'O bloco sai apenas do rascunho; versões publicadas continuam intactas.',
                danger: true,
                confirmLabel: 'Remover',
                onConfirm: () => act((x) => void draft(x, fid).blocos.splice(bi, 1)),
              })
            }
          >
            Remover
          </Button>
        </div>
      </div>
      <ol className="space-y-3 p-5">
        {b.perguntas.map((q, qi) => {
          const uq = (fn: (p: (typeof b.perguntas)[number]) => void) => up((blk) => fn(blk.perguntas[qi]));
          return (
            <li key={q.id} className="rounded-lg border border-line p-4">
              <div className="flex flex-wrap items-end gap-3">
                <Field label={`Pergunta ${qi + 1}`} id={`q-${bi}-${qi}`} className="min-w-60 flex-1">
                  <Input placeholder="Texto da pergunta" value={q.texto} onChange={(e) => uq((p) => void (p.texto = e.target.value))} />
                </Field>
                <Field label="Tipo" className="w-full sm:w-56">
                  <Select
                    value={q.tipo}
                    options={Object.entries(QT)}
                    onChange={(e) =>
                      uq((p) => {
                        p.tipo = e.target.value as QTipo;
                        if ((p.tipo === 'unica' || p.tipo === 'multipla') && p.opcoes.length < 2) p.opcoes = ['Opção 1', 'Opção 2'];
                        if (p.tipo === 'lista' && !p.campos.length) p.campos = ['Item'];
                      })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Checkbox label="Obrigatória" checked={q.obrig} onChange={(e) => uq((p) => void (p.obrig = e.target.checked))} />
                {['sn', 'snna', 'unica', 'multipla', 'data'].includes(q.tipo) && <Checkbox label="Incluir “Não sei”" checked={q.naoSei} onChange={(e) => uq((p) => void (p.naoSei = e.target.checked))} />}
                <span className="flex-1" />
                <IconButton size="sm" label={`Subir pergunta ${qi + 1}`} variant="secondary" disabled={qi === 0} onClick={() => up((blk) => mv(blk.perguntas, qi, -1))}>
                  <ArrowUp />
                </IconButton>
                <IconButton size="sm" label={`Descer pergunta ${qi + 1}`} variant="secondary" disabled={qi === b.perguntas.length - 1} onClick={() => up((blk) => mv(blk.perguntas, qi, 1))}>
                  <ArrowDown />
                </IconButton>
                <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => up((blk) => void blk.perguntas.splice(qi, 1))} aria-label={`Remover pergunta ${qi + 1}`}>
                  Remover
                </Button>
              </div>
              {(q.tipo === 'unica' || q.tipo === 'multipla') && (
                <Field label="Opções (uma por linha)" className="mt-3">
                  <Textarea
                    rows={3}
                    value={q.opcoes.join('\n')}
                    onChange={(e) =>
                      uq(
                        (p) =>
                          void (p.opcoes = e.target.value
                            .split('\n')
                            .map((x) => x.trimStart())
                            .filter((x, i, a) => x || i === a.length - 1)),
                      )
                    }
                  />
                </Field>
              )}
              {q.tipo === 'lista' && (
                <Field label="Campos de cada item (separados por vírgula)" className="mt-3">
                  <Input value={q.campos.join(', ')} onChange={(e) => uq((p) => void (p.campos = e.target.value.split(',').map((x) => x.trim()).filter(Boolean)))} />
                </Field>
              )}
            </li>
          );
        })}
        {!b.perguntas.length && <p className="text-sm text-muted">Nenhuma pergunta neste bloco.</p>}
      </ol>
      <div className="flex flex-wrap items-end gap-3 border-t border-line px-5 py-4">
        <Field label="Tipo da nova pergunta" className="w-full sm:w-56">
          <Select value={novoTipo} onChange={(e) => setNovoTipo(e.target.value as QTipo)} options={Object.entries(QT)} />
        </Field>
        <Button
          icon={<Plus />}
          onClick={() => {
            const rr = getS().formularios.find((x) => x.id === fid)!.rascunho!;
            const ids = new Set(allQ(rr.blocos).map((q) => q.id));
            let k = 1;
            while (ids.has('n' + String(k).padStart(2, '0'))) k++;
            up((blk) =>
              void blk.perguntas.push({
                id: 'n' + String(k).padStart(2, '0'),
                tipo: novoTipo,
                texto: '',
                obrig: false,
                opcoes: novoTipo === 'unica' || novoTipo === 'multipla' ? ['Opção 1', 'Opção 2'] : [],
                naoSei: false,
                campos: novoTipo === 'lista' ? ['Item'] : [],
              }),
            );
            setTimeout(() => document.getElementById(`q-${bi}-${b.perguntas.length}`)?.focus(), 30);
          }}
        >
          Adicionar pergunta
        </Button>
      </div>
    </Card>
  );
}

function PrevModal({ d, onClose }: ModalProps<{ blocos: Bloco[]; titulo: string }>) {
  const [resp, setResp] = useState<Answers>({});
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} size="lg" title={d.titulo} description="Prévia interativa; nada é salvo.">
      <div className="family space-y-8">
        {d.blocos.map((b) => (
          <section key={b.id} aria-label={b.titulo} className="space-y-5">
            <h3 className="border-b border-line pb-2 text-lg">
              {b.titulo} <span className="text-sm font-normal text-muted">· {b.linha ? LINHA[b.linha] : 'Bloco geral'}</span>
            </h3>
            {b.perguntas.map((q) => (
              <QuestionField key={q.id} q={q} prefix={`pv-${b.id}`} value={resp[q.id]} onChange={(v) => setResp({ ...resp, [q.id]: v })} />
            ))}
          </section>
        ))}
      </div>
    </Modal>
  );
}

function ErrosModal({ d, onClose }: ModalProps<{ titulo: string; lista: string[] }>) {
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      title={d.titulo}
      footer={
        <Button variant="primary" onClick={onClose}>
          Entendi
        </Button>
      }
    >
      <Alert tone="danger" title={`${d.lista.length} problema(s) encontrado(s)`}>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {d.lista.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      </Alert>
    </Modal>
  );
}

registerModal('prev', PrevModal);
registerModal('erros', ErrosModal);
