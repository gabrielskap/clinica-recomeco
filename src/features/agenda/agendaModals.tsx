import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Bell, CalendarClock, CheckCircle2, UserX, Video, XCircle } from 'lucide-react';
import { useS, act, getS } from '@/store';
import { ATIVOS, DOW, ESP, ESPS } from '@/data/constants';
import { byId, can, isProf, log, me, now, pac, saldo, srv, today, usr, vendaSt, visPacientes, waSend } from '@/domain/core';
import { addDays, fd, fdt, fdw } from '@/domain/dates';
import { concluirAg, criarAg, fimHora, lembrete, validarAg } from '@/domain/agenda';
import { Alert, Badge, Button, Checkbox, DescriptionList, EspBadge, Field, FormErrorSummary, Input, LinkButton, Modal, Select, StatusBadge, confirmAction, toast } from '@/components/ui';
import { registerModal, openModal, type ModalProps } from '../modals';
import { need } from '../shared/actions';

export interface NovoAgData {
  paciente?: string;
  venda?: string;
  servico?: string;
  prof?: string;
  data?: string;
  hora?: string;
  edit?: string;
  dataBase?: string;
}

/** Abre o modal de novo agendamento já com paciente/pacote quando informados. */
export function abrirNovoAg(o: { p?: string; v?: string; data?: string } = {}) {
  if (!need('agenda')) return;
  const s = getS();
  const pid = o.p || '';
  const v = o.v || (pid ? s.vendas.find((x) => x.paciente === pid && vendaSt(s, x) === 'ativo')?.id : '') || '';
  openModal('novoAg', { paciente: pid, venda: v, servico: '', prof: '', data: o.data && o.data > today(s) ? o.data : addDays(today(s), 1), hora: '09:00' });
}

function NovoAgModal({ d: init, onClose }: ModalProps<NovoAgData>) {
  const s = useS();
  const nav = useNavigate();
  const [d, setD] = useState({ paciente: '', venda: '', servico: '', prof: '', data: '', hora: '09:00', avulso: false, ...init });
  const [errs, setErrs] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const set = (k: string, v: string | boolean) => setD((o) => ({ ...o, [k]: v }));
  const edit = d.edit ? byId(s.agenda, d.edit) : undefined;
  const pid = d.paciente;
  const vs = pid ? s.vendas.filter((v) => v.paciente === pid && vendaSt(s, v) === 'ativo') : [];
  const sv = d.servico ? srv(s, d.servico) : null;
  const profs = s.usuarios.filter((u) => u.esp && u.status === 'ativo' && (!sv || u.esp === sv.esp));
  const sal = d.venda ? saldo(s, d.venda) : null;
  const profU = d.prof ? usr(s, d.prof) : null;
  const req = (k: 'paciente' | 'servico' | 'prof' | 'data' | 'hora', msg: string) => (tried && !d[k] ? msg : null);

  const salvar = () => {
    setTried(true);
    const st = getS();
    if (edit) {
      const err = validarAg(st, { ...d, paciente: edit.paciente, servico: edit.servico, venda: edit.venda, avulso: true }, edit.id);
      if (err.length) return setErrs(err);
      act((x) => {
        const a = byId(x.agenda, edit.id)!;
        const old = `${fd(a.data)} ${a.hora}`;
        a.data = d.data;
        a.hora = d.hora;
        a.prof = d.prof || a.prof;
        a.hist.push({ em: now(x), txt: `Reagendado de ${old} para ${fd(a.data)} ${a.hora} (mesma reserva)`, por: x.ui.user });
        const p = pac(x, a.paciente);
        waSend(x, p.id, `Reagendamento: ${srv(x, a.servico).nome} de ${p.nome} agora em ${fd(a.data)} às ${a.hora}.`);
        log(x, 'Agendamento reagendado', `${a.id} · ${old} → ${fd(a.data)} ${a.hora}`);
      });
      onClose();
      return toast('Reagendado preservando o vínculo e a reserva (sem dupla reserva).');
    }
    const err = validarAg(st, d);
    if (err.length) return setErrs(err);
    let id = '';
    act((x) => {
      const r = criarAg(x, d);
      if (r.ok) id = r.ag.id;
    });
    onClose();
    toast(`Agendamento ${id} criado. Confirmação simulada enviada no WhatsApp demo.`);
    if (location.hash.startsWith('#/agenda')) nav(`/agenda?data=${d.data}`, { replace: true });
  };

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="md"
      title={edit ? `Reagendar ${edit.id}` : 'Novo agendamento'}
      description={edit ? `${pac(s, edit.paciente).nome} · ${srv(s, edit.servico).nome}. A reserva no pacote é mantida.` : 'Agendar reserva uma sessão do pacote; a confirmação é enviada pelo WhatsApp demo.'}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={salvar} icon={<CalendarClock />}>
            {edit ? 'Salvar reagendamento' : 'Agendar e reservar'}
          </Button>
        </>
      }
    >
      <FormErrorSummary errors={errs.map((m) => ({ message: m }))} />
      <div className="space-y-4">
        {!edit && (
          <Field label="Paciente" required error={req('paciente', 'Escolha o paciente.')}>
            <Select
              value={d.paciente}
              onChange={(e) => {
                const p = e.target.value;
                const v = s.vendas.find((x) => x.paciente === p && vendaSt(s, x) === 'ativo')?.id || '';
                setD((o) => ({ ...o, paciente: p, venda: v }));
              }}
            >
              <option value="">Escolha…</option>
              {visPacientes(s).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {!edit && pid && (
          <Field label="Pacote" hint={!vs.length ? 'Nenhum pacote ativo para este paciente; apenas atendimento avulso.' : undefined}>
            <Select value={d.venda} onChange={(e) => set('venda', e.target.value)}>
              <option value="">Sem pacote (avulso/avaliação)</option>
              {vs.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {sal && !edit && (
          <div className="rounded-lg border border-line bg-surface px-4 py-3 text-sm">
            <span className="font-bold">Saldo disponível no pacote: </span>
            {ESPS.filter((e) => sal[e].c).map((e, i) => (
              <span key={e}>
                {i > 0 && ' · '}
                {ESP[e]} <b>{sal[e].disp}</b>/{sal[e].c}
              </span>
            ))}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {!edit && (
            <Field label="Serviço" required error={req('servico', 'Escolha o serviço.')}>
              <Select value={d.servico} onChange={(e) => setD((o) => ({ ...o, servico: e.target.value, prof: '' }))}>
                <option value="">Escolha…</option>
                {s.servicos
                  .filter((x) => x.ativo)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nome} · {x.duracao} min
                    </option>
                  ))}
              </Select>
            </Field>
          )}
          <Field label="Profissional" required error={req('prof', 'Escolha a profissional.')}>
            <Select value={d.prof} onChange={(e) => set('prof', e.target.value)}>
              <option value="">Escolha…</option>
              {profs.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} · {ESP[u.esp!]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data" required error={req('data', 'Informe a data.')}>
            <Input type="date" value={d.data} min={today(s)} onChange={(e) => set('data', e.target.value)} />
          </Field>
          <Field label="Horário" required error={req('hora', 'Informe o horário.')} hint="Horário de São Paulo.">
            <Input type="time" step={300} value={d.hora} onChange={(e) => set('hora', e.target.value)} />
          </Field>
        </div>
        {!edit && !d.venda && d.servico && d.servico !== 'SV4' && (
          <Checkbox label="Confirmo atendimento avulso, fora de pacote" checked={d.avulso} onChange={(e) => set('avulso', e.target.checked)} />
        )}
        {profU?.disp && (
          <p className="text-[13px] text-muted">
            Disponibilidade de {profU.nome}: {profU.disp.dias.map((x) => DOW[x]).join(', ')} · {profU.disp.inicio}–{profU.disp.fim}
          </p>
        )}
      </div>
    </Modal>
  );
}

function AgDetailModal({ d, onClose }: ModalProps<{ id: string }>) {
  const s = useS();
  const a = byId(s.agenda, d.id);
  if (!a) return null;
  const p = pac(s, a.paciente);
  const own = a.prof === me(s).id;
  const ex = can(s, 'agenda', 'e') && (own || !isProf(s));
  const at = ATIVOS.includes(a.status);

  const setSt = (st: 'confirmado' | 'concluido' | 'cancelado' | 'falta') => {
    if (!need('agenda')) return;
    if (st === 'concluido') {
      let r = { ok: false, msg: '' };
      act((x) => {
        r = concluirAg(x, byId(x.agenda, a.id)!);
      });
      return toast(r.msg, r.ok ? 'success' : 'warning');
    }
    if (st === 'confirmado') {
      if (a.status !== 'agendado') return toast('Apenas agendamentos em “Agendado” podem ser confirmados.', 'warning');
      act((x) => {
        const A = byId(x.agenda, a.id)!;
        A.status = 'confirmado';
        A.hist.push({ em: now(x), txt: 'Confirmado', por: x.ui.user });
        log(x, 'Agendamento confirmado', A.id);
      });
      return toast('Agendamento confirmado.');
    }
    if (!at) return toast('Este agendamento não está ativo.', 'warning');
    confirmAction({
      title: st === 'cancelado' ? 'Cancelar agendamento?' : 'Registrar falta?',
      message: `${p.nome} · ${fd(a.data)} ${a.hora}. ${a.venda ? 'A reserva no pacote ' + a.venda + ' será liberada e o histórico mantido.' : 'O histórico será mantido.'}`,
      danger: st === 'cancelado',
      confirmLabel: st === 'cancelado' ? 'Cancelar agendamento' : 'Registrar falta',
      onConfirm: () => {
        act((x) => {
          const A = byId(x.agenda, a.id)!;
          A.status = st;
          A.hist.push({ em: now(x), txt: (st === 'cancelado' ? 'Cancelado' : 'Falta registrada') + (A.venda ? ' · reserva liberada' : ''), por: x.ui.user });
          log(x, st === 'cancelado' ? 'Agendamento cancelado' : 'Falta registrada', `${A.id} · ${pac(x, A.paciente).nome}`);
        });
        toast(st === 'cancelado' ? 'Cancelado. Saldo do pacote recomposto.' : 'Falta registrada. Reserva liberada.');
      },
    });
  };

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="md"
      title={`${srv(s, a.servico).nome} · ${a.id}`}
      description={`${fdw(a.data)} · ${a.hora}–${fimHora(a)} · ${p.nome}`}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        <StatusBadge status={a.status} />
        <EspBadge esp={a.esp} />
        {a.viaAssistente && <Badge tone="info">via assistente</Badge>}
      </div>
      <DescriptionList
        items={[
          [
            'Paciente',
            <>
              <Link to={`/pacientes/${p.id}`} onClick={onClose}>
                {p.nome}
              </Link>{' '}
              ({p.id}) · responsável {p.resp?.nome || '—'}
            </>,
          ],
          ['Profissional', `${usr(s, a.prof).nome} · ${ESP[a.esp]}`],
          ['Data e horário', `${fdw(a.data)} · ${a.hora}–${fimHora(a)} (${a.duracao} min)`],
          ['Pacote', a.venda ? `${a.venda} · ${byId(s.vendas, a.venda)?.nome ?? ''}` : 'Avulso'],
        ]}
      />
      {ex ? (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          {at && can(s, 'clinico') && (
            <LinkButton size="sm" variant="primary" to={`/agenda/sala/${a.id}`} onClick={onClose} icon={<Video />}>
              Entrar na consulta
            </LinkButton>
          )}
          {a.status === 'agendado' && (
            <Button size="sm" icon={<CheckCircle2 />} onClick={() => setSt('confirmado')}>
              Confirmar
            </Button>
          )}
          {at && (
            <>
              <Button size="sm" icon={<CheckCircle2 />} onClick={() => setSt('concluido')}>
                Concluir sessão
              </Button>
              <Button
                size="sm"
                icon={<CalendarClock />}
                onClick={() => openModal('novoAg', { edit: a.id, paciente: a.paciente, venda: a.venda || '', servico: a.servico, prof: a.prof, data: a.data, hora: a.hora })}
              >
                Reagendar
              </Button>
              <Button
                size="sm"
                icon={<Bell />}
                onClick={() => {
                  act((x) => lembrete(x, byId(x.agenda, a.id)!));
                  toast('Lembrete simulado registrado na caixa de mensagens.');
                }}
              >
                Enviar lembrete
              </Button>
              <Button size="sm" icon={<UserX />} onClick={() => setSt('falta')}>
                Registrar falta
              </Button>
              <Button size="sm" variant="danger" icon={<XCircle />} onClick={() => setSt('cancelado')}>
                Cancelar
              </Button>
            </>
          )}
          {a.status === 'concluido' && (
            <Button size="sm" variant="ghost" onClick={() => setSt('concluido')} title="Tenta concluir novamente para demonstrar o bloqueio">
              Concluir de novo (teste de bloqueio)
            </Button>
          )}
        </div>
      ) : (
        <Alert className="mt-5" tone="info">
          Ações disponíveis para a profissional da sessão, operação ou gestão.
        </Alert>
      )}
      <h3 className="mt-6 mb-2 text-base">Histórico</h3>
      <ol className="divide-y divide-line rounded-lg border border-line text-sm">
        {a.hist.map((h, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-2 px-3 py-2">
            <span>{h.txt}</span>
            <span className="text-muted">
              {fdt(h.em)} · {usr(s, h.por).nome}
            </span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

registerModal('novoAg', NovoAgModal);
registerModal('agDet', AgDetailModal);
