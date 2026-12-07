import type { ReactNode } from 'react';
import { createHashRouter, Navigate } from 'react-router';
import type { ModKey } from '@/data/types';
import { AppShell, PlainShell } from './AppShell';
import { NotFound, RequireAuth, RequireModule } from './guards';
import { LoginPage } from '@/features/login/LoginPage';
import { PainelPage } from '@/features/painel/PainelPage';
import { CaptacaoPage } from '@/features/captacao/CaptacaoPage';
import { PacientesPage } from '@/features/pacientes/PacientesPage';
import { PacientePage } from '@/features/pacientes/PacientePage';
import { PreconsultasPage } from '@/features/pacientes/PreconsultasPage';
import { AgendaPage } from '@/features/agenda/AgendaPage';
import { SalaPage } from '@/features/agenda/SalaPage';
import { ProntuariosPage } from '@/features/clinico/ProntuariosPage';
import { ProntuarioPage } from '@/features/clinico/ProntuarioPage';
import { DocumentosPage } from '@/features/clinico/DocumentosPage';
import { DocumentoPage } from '@/features/clinico/DocumentoPage';
import { PacotesPage } from '@/features/pacotes/PacotesPage';
import { FormulariosPage } from '@/features/formularios/FormulariosPage';
import { FormularioPage } from '@/features/formularios/FormularioPage';
import { FinanceiroPage } from '@/features/financeiro/FinanceiroPage';
import { ParceirosPage } from '@/features/parceiros/ParceirosPage';
import { AdminPage } from '@/features/admin/AdminPage';
import { AuditoriaPage } from '@/features/auditoria/AuditoriaPage';
import { ExternoPage } from '@/features/externo/ExternoPage';
import { PortalPage } from '@/features/portal/PortalPage';
import { SaasPage } from '@/features/saas/SaasPage';
import { ComponentesPage } from '@/features/dev/ComponentesPage';

const m = (mod: ModKey, el: ReactNode) => <RequireModule mod={mod}>{el}</RequireModule>;

export const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/l/:token',
    element: (
      <PlainShell narrow>
        <ExternoPage />
      </PlainShell>
    ),
  },
  {
    path: '/portal',
    element: (
      <RequireAuth area="portal">
        <PlainShell narrow>
          <PortalPage />
        </PlainShell>
      </RequireAuth>
    ),
  },
  {
    path: '/saas',
    element: (
      <RequireAuth area="saas">
        <PlainShell>
          <SaasPage />
        </PlainShell>
      </RequireAuth>
    ),
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/painel" replace /> },
      { path: 'painel', element: m('painel', <PainelPage />) },
      { path: 'captacao', element: m('captacao', <CaptacaoPage />) },
      { path: 'pacientes', element: m('pacientes', <PacientesPage />) },
      { path: 'pacientes/:id', element: m('pacientes', <PacientePage />) },
      { path: 'preconsultas', element: m('pacientes', <PreconsultasPage />) },
      { path: 'agenda', element: m('agenda', <AgendaPage />) },
      { path: 'agenda/sala/:id', element: m('agenda', <SalaPage />) },
      { path: 'prontuarios', element: m('clinico', <ProntuariosPage />) },
      { path: 'prontuarios/:id', element: m('clinico', <ProntuarioPage />) },
      { path: 'documentos', element: m('clinico', <DocumentosPage />) },
      { path: 'documentos/:id', element: m('clinico', <DocumentoPage />) },
      { path: 'pacotes', element: m('pacotes', <PacotesPage />) },
      { path: 'formularios', element: m('formularios', <FormulariosPage />) },
      { path: 'formularios/:id', element: m('formularios', <FormularioPage />) },
      { path: 'financeiro', element: m('financeiro', <FinanceiroPage />) },
      { path: 'parceiros', element: m('parceiros', <ParceirosPage />) },
      { path: 'admin', element: m('admin', <AdminPage />) },
      { path: 'auditoria', element: m('auditoria', <AuditoriaPage />) },
      ...(import.meta.env.DEV ? [{ path: '_componentes', element: <ComponentesPage /> }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
]);
