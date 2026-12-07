// Ações reutilizadas por várias telas.
import { act, getS } from '@/store';
import { can, byId, fill, linkSt, linkUrl, log, now, pac, waSend } from '@/domain/core';
import { toast } from '@/components/ui';
import type { ModKey } from '@/data/types';

/** Garante permissão de edição; avisa quando não tem. */
export function need(mod: ModKey): boolean {
  if (can(getS(), mod, 'e')) return true;
  toast('Seu perfil não tem permissão para executar esta ação neste módulo.', 'warning');
  return false;
}

export function copyText(txt: string, label = 'Link copiado.') {
  const fallback = () => toast('Copie manualmente: ' + txt, 'info');
  try {
    navigator.clipboard.writeText(txt).then(() => toast(label), fallback);
  } catch {
    fallback();
  }
}

export function linkWa(id: string) {
  const s = getS();
  if (!can(s, 'pacientes', 'e') && !can(s, 'clinico', 'e')) return void need('pacientes');
  const l = byId(s.links, id);
  if (!l || linkSt(s, l) !== 'ativo') return toast('Este link não está ativo.', 'warning');
  act((d) => {
    const L = byId(d.links, id)!;
    const p = pac(d, L.paciente);
    waSend(d, p.id, fill(d.config.msgs.preconsulta, { contato: p.resp?.nome || p.nome, paciente: p.nome, link: linkUrl(L.token) }));
    L.enviadoWa = now(d);
    log(d, 'Link de pré-consulta enviado', `${L.id} · ${p.nome} · WhatsApp demo`);
  });
  toast('Link enviado na caixa de mensagens demo (sem envio real).');
}
