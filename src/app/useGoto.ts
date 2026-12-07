import { useNavigate } from 'react-router';
import { act, getS } from '@/store';
import { me } from '@/domain/core';
import { toast } from '@/components/ui';

/** Troca o perfil ativo (e marca como logado) e navega para a rota indicada. */
export function useGoto() {
  const nav = useNavigate();
  return (to: string, userId?: string) => {
    if (userId) {
      const changed = getS().ui.user !== userId;
      act((s) => {
        s.ui.user = userId;
        s.ui.logged = true;
      });
      if (changed) {
        const u = me(getS());
        toast(`Perfil ativo: ${u.nome}`, 'info');
      }
    }
    nav(to);
    window.scrollTo(0, 0);
  };
}
