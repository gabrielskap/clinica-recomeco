import { act, getS } from '@/store';
import { byId, convPac, log, nid, now, pac, today, usr } from '@/domain/core';
import { addDays, brl, fdt } from '@/domain/dates';
import { ativarVenda } from '@/domain/vendas';
import { confirmAction, toast } from '@/components/ui';
import { need } from '../shared/actions';

export function pagar(id: string) {
  if (!need('financeiro')) return;
  const s = getS();
  const c = byId(s.cobrancas, id)!;
  if (c.status === 'pago') return toast(`Cobrança ${c.id} já foi baixada em ${fdt(c.pagoEm)}. Baixa duplicada bloqueada.`, 'warning');
  if (c.status === 'cancelado') return toast('Cobrança cancelada não pode ser paga.', 'warning');
  confirmAction({
    title: 'Simular pagamento?',
    message: `Baixa única de ${brl(c.valor)} para ${pac(s, c.paciente).nome} (${c.id}).${s.config.ativacao === 'pagamento' ? ' O pacote ' + c.venda + ' será ativado.' : ''}`,
    confirmLabel: 'Confirmar pagamento',
    onConfirm: () => {
      let ativo = '';
      act((x) => {
        const C = byId(x.cobrancas, id)!;
        if (C.status === 'pago') return;
        C.status = 'pago';
        C.pagoEm = now(x);
        C.hist.push({ em: now(x), txt: 'Pagamento confirmado (Asaas · Simulado)' });
        const v = byId(x.vendas, C.venda);
        if (v && x.config.ativacao === 'pagamento' && v.status === 'aguardando') ativarVenda(x, v);
        if (v?.status === 'ativo') ativo = v.id;
        const p = pac(x, C.paciente);
        const cv = convPac(x, p.id);
        if (cv) cv.msgs.push({ de: 'sistema', texto: `Pagamento de ${brl(C.valor)} confirmado (simulado).${v?.status === 'ativo' ? ' Pacote ativo.' : ''}`, em: now(x) });
        log(x, 'Baixa financeira', `${C.id} · ${brl(C.valor)} · ${p.nome}`);
      });
      toast(`Pagamento baixado uma única vez.${ativo ? ' Pacote ' + ativo + ' ativo e disponível para agendar.' : ''}`);
    },
  });
}

export function cancelarCobranca(id: string) {
  const c = byId(getS().cobrancas, id)!;
  confirmAction({
    title: 'Cancelar cobrança?',
    message: `${c.id} · ${brl(c.valor)}. O histórico é mantido.`,
    danger: true,
    confirmLabel: 'Cancelar cobrança',
    onConfirm: () => {
      act((x) => {
        const C = byId(x.cobrancas, id)!;
        C.status = 'cancelado';
        C.hist.push({ em: now(x), txt: 'Cancelada' });
        log(x, 'Cobrança cancelada', C.id);
      });
      toast('Cobrança cancelada.');
    },
  });
}

export function emitirCobranca(vId: string) {
  let cid = '';
  act((x) => {
    const v = byId(x.vendas, vId)!;
    const c = {
      id: nid(x, 'C'),
      paciente: v.paciente,
      venda: v.id,
      valor: v.valor,
      venc: addDays(today(x), x.config.vencDias),
      status: 'pendente' as const,
      nn: 'ASAAS-SIM-' + String(Math.floor(Math.random() * 900000 + 100000)),
      criadoEm: now(x),
      pagoEm: null,
      hist: [{ em: now(x), txt: 'Boleto emitido (Asaas · Simulado)' }],
    };
    x.cobrancas.push(c);
    cid = c.id;
    log(x, 'Cobrança emitida', `${c.id} · ${brl(c.valor)}`);
  });
  toast(`Boleto ${cid} emitido (simulado).`);
}

export function conferirRepasse(id: string, v: boolean) {
  act((x) => {
    const r = byId(x.repasses, id)!;
    r.conferido = v;
    log(x, v ? 'Repasse conferido' : 'Conferência desfeita', r.id);
  });
}

export function quitarRepasse(id: string) {
  if (!need('financeiro')) return;
  const s = getS();
  const r = byId(s.repasses, id)!;
  if (r.status === 'pago') return toast('Repasse já quitado.', 'warning');
  if (!r.conferido) return toast('Marque o repasse como conferido antes de quitar.', 'warning');
  confirmAction({
    title: 'Quitar repasse (simulado)?',
    message: `${usr(s, r.prof).nome} · ${brl(r.valor)} · sessão ${r.ag}.`,
    confirmLabel: 'Quitar',
    onConfirm: () => {
      act((x) => {
        const R = byId(x.repasses, id)!;
        R.status = 'pago';
        R.pagoEm = now(x);
        log(x, 'Repasse quitado', `${R.id} · ${usr(x, R.prof).nome} · ${brl(R.valor)}`);
      });
      toast('Repasse quitado (simulado).');
    },
  });
}

export function quitarConferidos() {
  const ls = getS().repasses.filter((r) => r.status === 'apagar' && r.conferido);
  if (!ls.length) return toast('Nenhum repasse conferido a pagar.', 'warning');
  confirmAction({
    title: 'Quitar repasses conferidos?',
    message: `${ls.length} repasse(s), total ${brl(ls.reduce((t, r) => t + r.valor, 0))}.`,
    confirmLabel: 'Quitar todos',
    onConfirm: () => {
      act((x) => {
        x.repasses
          .filter((r) => r.status === 'apagar' && r.conferido)
          .forEach((r) => {
            r.status = 'pago';
            r.pagoEm = now(x);
            log(x, 'Repasse quitado', `${r.id} · ${usr(x, r.prof).nome} · ${brl(r.valor)}`);
          });
      });
      toast('Repasses conferidos quitados (simulado).');
    },
  });
}
