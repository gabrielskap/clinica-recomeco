import { useState } from 'react';
import { useParams } from 'react-router';
import { CheckCircle2, Circle, Copy, ExternalLink, LogIn, PhoneOff, ShieldCheck, Sparkles, Square, UserCheck, Video, VideoOff } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ATIVOS, ESP } from '@/data/constants';
import { byId, can, isProf, linkUrl, log, me, now, pac, saldo, seesPac, srv, usr } from '@/domain/core';
import { fdt, fdw } from '@/domain/dates';
import { concluirAg } from '@/domain/agenda';
import { IA_FIELD, evoFor, iaGerar } from '@/domain/clinico';
import { Alert, Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, LinkButton, Skeleton, StatusBadge, Textarea, confirmAction, toast, cn } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { copyText } from '../shared/actions';
import { EvoEditor, PreResumo } from '../clinico/clinicoComponents';
import type { Agendamento } from '@/data/types';

const upd = (id: string, fn: (a: Agendamento) => void) => act((x) => fn(byId(x.agenda, id)!));

export function SalaPage() {
  const { id = '' } = useParams();
  const s = useS();
  const a = byId(s.agenda, id);
  if (!a)
    return (
      <>
        <PageHeader title="Agendamento não encontrado" crumbs={[['Agenda', '/agenda'], [id]]} />
        <EmptyState title={`O agendamento ${id} não existe.`} action={<LinkButton to="/agenda">Voltar à agenda</LinkButton>} />
      </>
    );
  const p = pac(s, a.paciente);
  if (!seesPac(s, p.id))
    return (
      <>
        <PageHeader title="Sem acesso" crumbs={[['Agenda', '/agenda'], [id]]} />
        <EmptyState title="Paciente não vinculado ao seu usuário." />
      </>
    );
  const clin = can(s, 'clinico');
  const sl = a.sala;
  const at = ATIVOS.includes(a.status);
  const own = a.prof === me(s).id || !isProf(s);
  const sal = a.venda ? saldo(s, a.venda)[a.esp] : null;

  const entrar = () =>
    upd(a.id, (A) => {
      A.sala.profIn = true;
      if (A.status === 'agendado' || A.status === 'confirmado') {
        A.status = 'atendimento';
        A.hist.push({ em: now(getS()), txt: 'Profissional entrou na sala · em atendimento', por: getS().ui.user });
      }
    });
  const presenca = () => {
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      A.sala.presenca = true;
      A.sala.pacIn = true;
      A.hist.push({ em: now(x), txt: 'Presença do paciente/familiar confirmada', por: x.ui.user });
      log(x, 'Presença confirmada', `${A.id} · ${pac(x, A.paciente).nome}`);
    });
    toast('Presença confirmada.');
  };
  const gravAut = () =>
    confirmAction({
      title: 'Registrar autorização de gravação',
      message: (
        <>
          Confirme que o paciente ou familiar autorizou a gravação desta consulta. <b>Simulação:</b> nenhum áudio ou vídeo é capturado.
        </>
      ),
      confirmLabel: 'Registrar autorização',
      onConfirm: () =>
        act((x) => {
          const A = byId(x.agenda, a.id)!;
          A.sala.grav.aut = true;
          A.hist.push({ em: now(x), txt: 'Autorização de gravação registrada (simulada)', por: x.ui.user });
        }),
    });
  const gravIni = () =>
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      A.sala.grav.st = 'gravando';
      A.sala.grav.ini = now(x);
      A.hist.push({ em: now(x), txt: 'Gravação iniciada (simulada)', por: x.ui.user });
    });
  const gravFim = () =>
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      A.sala.grav.st = 'encerrada';
      A.sala.grav.fim = now(x);
      A.hist.push({ em: now(x), txt: 'Gravação finalizada (simulada)', por: x.ui.user });
    });
  const encerrar = () => {
    if (a.status === 'concluido') return toast('Atendimento já encerrado. Conclusão duplicada bloqueada.', 'warning');
    confirmAction({
      title: 'Encerrar atendimento?',
      message: `A sessão ${a.id} será marcada como concluída${a.venda ? ` e a reserva no pacote ${a.venda} vira consumo (uma única vez)` : ''}.${sl.grav.st === 'gravando' ? ' A gravação em andamento será finalizada.' : ''}`,
      confirmLabel: 'Encerrar atendimento',
      onConfirm: () => {
        let r = { ok: false, msg: '' };
        act((x) => {
          const A = byId(x.agenda, a.id)!;
          if (A.sala.grav.st === 'gravando') {
            A.sala.grav.st = 'encerrada';
            A.sala.grav.fim = now(x);
          }
          r = concluirAg(x, A);
          if (r.ok) {
            A.sala.fim = now(x);
            A.sala.profIn = false;
            A.sala.pacIn = false;
          }
        });
        toast(r.ok ? 'Atendimento encerrado. Sessão concluída.' : r.msg, r.ok ? 'success' : 'warning');
      },
    });
  };

  const tile = (on: boolean, nome: string, sub: string, rec?: boolean) => (
    <div
      className={cn(
        'relative grid aspect-video max-h-60 place-items-center rounded-xl p-4 text-center',
        on ? 'bg-gradient-to-br from-[#1e3a8a] to-[#1d4ed8] text-white' : 'border border-dashed border-line-strong/50 bg-surface text-muted',
      )}
    >
      {rec && (
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-danger px-2.5 py-0.5 text-[13px] font-bold text-white">
          <span className="size-2 animate-pulse rounded-full bg-white" aria-hidden="true" /> Gravando (simulado)
        </span>
      )}
      <div>
        {on ? <Video className="mx-auto mb-2 size-7 opacity-80" aria-hidden="true" /> : <VideoOff className="mx-auto mb-2 size-7" aria-hidden="true" />}
        <p className="font-bold">{nome}</p>
        <p className={cn('text-[13px]', on ? 'text-white/80' : 'text-muted')}>{sub}</p>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        title={`${srv(s, a.servico).nome} · ${p.nome}`}
        crumbs={[['Agenda', '/agenda'], [`${p.nome} · ${a.id}`]]}
        description={`${fdw(a.data)} às ${a.hora} · ${a.duracao} min · ${usr(s, a.prof).nome}${sal ? ` · saldo de ${ESP[a.esp]}: ${sal.disp} disponível(is)` : ''}`}
        actions={
          clin && (
            <LinkButton to={`/prontuarios/${p.id}`} icon={<ExternalLink />}>
              Prontuário completo
            </LinkButton>
          )
        }
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Sala virtual · Google Meet (simulado)" description={`meet.example.invalid/${a.id.toLowerCase()}-demo · nenhuma chamada real é feita.`} actions={<StatusBadge status={a.status} />} />
          <CardBody className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Participantes">
              {tile(sl.profIn, usr(s, a.prof).nome, sl.profIn ? 'na sala' : 'fora da sala', sl.grav.st === 'gravando')}
              {tile(sl.pacIn, `${p.resp?.nome || p.nome} / ${p.nome}`, sl.presenca ? 'presença confirmada' : sl.pacIn ? 'na sala' : 'aguardando entrada')}
            </div>
            {at && own && (
              <div className="flex flex-wrap gap-2">
                {!sl.profIn && (
                  <Button variant="primary" icon={<LogIn />} onClick={entrar}>
                    Entrar na consulta
                  </Button>
                )}
                {!sl.presenca && (
                  <Button icon={<UserCheck />} onClick={presenca}>
                    Confirmar presença do paciente
                  </Button>
                )}
                <Button size="sm" variant="ghost" icon={<Copy />} onClick={() => copyText(linkUrl(sl.token))}>
                  Copiar link do paciente
                </Button>
                <LinkButton size="sm" variant="ghost" to={`/l/${sl.token}`} icon={<ExternalLink />}>
                  Abrir como paciente
                </LinkButton>
              </div>
            )}
            <section aria-labelledby="grav-h" className="rounded-xl border border-line p-4">
              <h3 id="grav-h" className="text-base">
                Gravação (simulada)
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                {sl.grav.aut ? <Badge tone="success">Autorização registrada</Badge> : <Badge tone="warning">Sem autorização</Badge>}
                <span className="text-muted">
                  {sl.grav.st === 'gravando'
                    ? 'Gravando desde ' + (sl.grav.ini ?? '').slice(11)
                    : sl.grav.st === 'encerrada'
                      ? `Gravada de ${(sl.grav.ini ?? '').slice(11)} a ${(sl.grav.fim ?? '').slice(11)}`
                      : 'Não iniciada'}
                </span>
              </div>
              {at && own && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {!sl.grav.aut && (
                    <Button size="sm" icon={<ShieldCheck />} onClick={gravAut}>
                      Registrar autorização
                    </Button>
                  )}
                  {sl.grav.aut && sl.grav.st === 'nao' && (
                    <Button size="sm" icon={<Circle className="fill-danger text-danger" />} onClick={gravIni} disabled={!sl.profIn} title={sl.profIn ? undefined : 'Entre na consulta primeiro'}>
                      Iniciar gravação
                    </Button>
                  )}
                  {sl.grav.st === 'gravando' && (
                    <Button size="sm" variant="danger" icon={<Square />} onClick={gravFim}>
                      Parar gravação
                    </Button>
                  )}
                  <Button size="sm" variant="danger-solid" icon={<PhoneOff />} onClick={encerrar} className="ml-auto">
                    Encerrar atendimento
                  </Button>
                </div>
              )}
              {sl.grav.aut && sl.grav.st === 'nao' && !sl.profIn && at && own && <p className="mt-2 text-[13px] text-muted">Entre na consulta para iniciar a gravação.</p>}
            </section>
            {a.status === 'concluido' && (
              <Alert tone="success" title={`Atendimento encerrado${sl.fim ? ' em ' + fdt(sl.fim) : ''}.`}>
                {a.venda && sal && `Sessão consumida no pacote ${a.venda} (${ESP[a.esp]}: ${sal.con} concluída(s), ${sal.res} reservada(s), ${sal.disp} disponível(is)).`}
              </Alert>
            )}
          </CardBody>
        </Card>
        {clin && <IaPanel a={a} own={own} />}
      </div>
      {clin ? (
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Card>
            <CardHeader title="Pré-consulta e anamnese" />
            <CardBody>
              <PreResumo p={p} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={`Evolução · ${me(s).esp ? ESP[me(s).esp!] : 'leitura'}`} />
            <CardBody>
              <EvoEditor pid={p.id} agId={a.id} agEsp={a.esp} />
            </CardBody>
          </Card>
        </div>
      ) : (
        <Alert tone="info" className="mt-5">
          Conteúdo clínico (pré-consulta e evolução) oculto para este perfil.
        </Alert>
      )}
    </>
  );
}

function IaPanel({ a, own }: { a: Agendamento; own: boolean }) {
  const s = useS();
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const ia = a.ia;
  const et = ia.etapa;
  const ok = a.status === 'concluido' && a.sala.grav.st === 'encerrada';
  const resumo = draft ?? ia.resumo;
  const locked = et === 'aprovado' || et === 'inserido' || !own;
  const steps: Array<[string, boolean]> = [
    ['Gerar', et !== 'nenhum'],
    ['Revisar/editar', ['editado', 'aprovado', 'inserido'].includes(et)],
    ['Aprovar', ['aprovado', 'inserido'].includes(et)],
    ['Inserir no prontuário', et === 'inserido'],
  ];
  const gerar = () => {
    setLoading(true);
    setTimeout(() => {
      act((x) => iaGerar(x, byId(x.agenda, a.id)!));
      setLoading(false);
      toast('Transcrição e resumo gerados (IA simulada).', 'info');
    }, 900);
  };
  const salvar = () => {
    upd(a.id, (A) => {
      A.ia.resumo = resumo;
      A.ia.etapa = 'editado';
    });
    setDraft(null);
    toast('Edição do resumo salva.');
  };
  const aprovar = () => {
    if (!resumo.trim()) return toast('O resumo está vazio.', 'warning');
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      A.ia.resumo = resumo;
      A.ia.etapa = 'aprovado';
      A.ia.aprovadoPor = x.ui.user;
      A.ia.aprovadoEm = now(x);
      log(x, 'Resumo de IA aprovado', `${A.id} · ${pac(x, A.paciente).nome}`);
    });
    setDraft(null);
  };
  const inserir = () => {
    let msg = '';
    act((x) => {
      const A = byId(x.agenda, a.id)!;
      if (A.ia.etapa !== 'aprovado') return void (msg = 'Aprove o resumo antes de inserir.');
      const e = evoFor(x, A.paciente, A.id, true);
      if (!e) return void (msg = 'Seu perfil não registra evolução.');
      if (e.status !== 'rascunho') return void (msg = 'A evolução já foi finalizada; use um adendo.');
      const fld = IA_FIELD[e.esp];
      e.campos[fld] = ((e.campos[fld] || '') + (e.campos[fld] ? '\n' : '') + A.ia.resumo).trim();
      A.ia.etapa = 'inserido';
      log(x, 'Resumo inserido no prontuário', `${A.id} → ${e.id} (rascunho)`);
    });
    toast(msg || 'Resumo aprovado inserido no rascunho da evolução.', msg ? 'warning' : 'success');
  };
  return (
    <Card>
      <CardHeader title="Transcrição e resumo · IA simulada" description="A simulação organiza texto fictício. Revisão, edição e aprovação são da profissional, em passos separados." actions={<Sparkles className="size-5 text-primary" aria-hidden="true" />} />
      <CardBody className="space-y-4">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Etapas">
          {steps.map(([l, on], i) => (
            <li key={l} className={cn('flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-bold', on ? 'border-success/30 bg-success-soft text-success' : 'border-line text-muted')}>
              {on ? <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" /> : <span className="grid size-4 shrink-0 place-items-center rounded-full border border-current text-[10px]">{i + 1}</span>}
              <span>
                {l}
                <span className="sr-only">{on ? ' — concluída' : ' — pendente'}</span>
              </span>
            </li>
          ))}
        </ol>
        {!ok && <p className="text-sm text-muted">Disponível depois de gravar e encerrar o atendimento.</p>}
        {ok && et === 'nenhum' && own && (
          <Button variant="primary" icon={<Sparkles />} onClick={gerar} loading={loading}>
            {loading ? 'Gerando transcrição…' : 'Gerar transcrição e resumo'}
          </Button>
        )}
        {loading && (
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {et !== 'nenhum' && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-1.5 text-sm font-bold" id={`tr-${a.id}`}>
                Transcrição fictícia (somente leitura)
              </p>
              <div className="max-h-64 overflow-auto rounded-lg border border-line bg-surface p-3 text-[14px] whitespace-pre-wrap" tabIndex={0} role="region" aria-labelledby={`tr-${a.id}`}>
                {ia.transcricao}
              </div>
            </div>
            <div>
              <Field label={`Resumo · rascunho${locked && et !== 'gerado' && et !== 'editado' ? ' (aprovado)' : ''}`}>
                <Textarea rows={8} value={resumo} disabled={locked} onChange={(e) => setDraft(e.target.value)} />
              </Field>
              <div className="mt-2 flex flex-wrap gap-2">
                {own && (et === 'gerado' || et === 'editado') && (
                  <>
                    <Button size="sm" onClick={salvar}>
                      Salvar edição
                    </Button>
                    <Button size="sm" variant="primary" onClick={aprovar}>
                      Aprovar resumo
                    </Button>
                  </>
                )}
                {own && et === 'aprovado' && (
                  <Button size="sm" variant="primary" onClick={inserir}>
                    Inserir no prontuário
                  </Button>
                )}
                {et === 'inserido' && <Badge tone="success">Inserido na evolução (rascunho)</Badge>}
              </div>
              {ia.aprovadoPor && (
                <p className="mt-2 text-[13px] text-muted">
                  Aprovado por {usr(s, ia.aprovadoPor).nome} em {fdt(ia.aprovadoEm)}
                </p>
              )}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
