import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ShieldOff } from 'lucide-react';
import { useS } from '@/store';
import { can, me, perfil } from '@/domain/core';
import { MODS } from '@/data/constants';
import type { ModKey } from '@/data/types';
import { EmptyState, LinkButton } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';

/** Exige login e direciona perfis especiais (família e SaaS) para suas áreas. */
export function RequireAuth({ children, area = 'app' }: { children: ReactNode; area?: 'app' | 'portal' | 'saas' }) {
  const s = useS();
  const loc = useLocation();
  if (!s.ui.logged) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  const u = me(s);
  if (u.perfil === 'familiar' && area !== 'portal') return <Navigate to="/portal" replace />;
  if (u.perfil === 'saas' && area !== 'saas') return <Navigate to="/saas" replace />;
  if (area === 'portal' && u.perfil !== 'familiar') return <Navigate to="/painel" replace />;
  if (area === 'saas' && u.perfil !== 'saas' && !s.config.saas) return <Navigate to="/painel" replace />;
  return <>{children}</>;
}

/** Bloqueia telas de módulos que o perfil não pode ver. */
export function RequireModule({ mod, children }: { mod: ModKey; children: ReactNode }) {
  const s = useS();
  if (!can(s, mod)) return <Forbidden mod={mod} perfilNome={perfil(s).nome} />;
  return <>{children}</>;
}

export function Forbidden({ mod, perfilNome }: { mod: ModKey; perfilNome: string }) {
  return (
    <>
      <PageHeader title="Acesso não permitido" />
      <EmptyState
        icon={<ShieldOff />}
        title={`O perfil “${perfilNome}” não visualiza o módulo “${MODS[mod]}”.`}
        action={
          <LinkButton to="/painel" variant="primary">
            Voltar ao painel
          </LinkButton>
        }
      >
        A gestora pode alterar isso em Administração › Perfis e permissões.
      </EmptyState>
    </>
  );
}

export function NotFound() {
  const loc = useLocation();
  return (
    <>
      <PageHeader title="Página não encontrada" />
      <EmptyState
        title="Este endereço não existe no protótipo."
        action={
          <LinkButton to="/painel" variant="primary">
            Ir para o painel
          </LinkButton>
        }
      >
        <code>{loc.pathname}</code>
      </EmptyState>
    </>
  );
}
