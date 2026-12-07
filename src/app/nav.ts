import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  FileText,
  Globe,
  HandCoins,
  History,
  LayoutDashboard,
  MessageCircle,
  Package,
  Settings,
  Stethoscope,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { ModKey } from '@/data/types';

export interface NavItem {
  to: string;
  label: string;
  mod: ModKey;
  icon: LucideIcon;
}
export const NAV: Array<{ group: string; items: NavItem[] }> = [
  {
    group: 'Operação',
    items: [
      { to: '/painel', label: 'Painel', mod: 'painel', icon: LayoutDashboard },
      { to: '/captacao', label: 'Captação e WhatsApp', mod: 'captacao', icon: MessageCircle },
      { to: '/pacientes', label: 'Pacientes', mod: 'pacientes', icon: Users },
      { to: '/agenda', label: 'Agenda', mod: 'agenda', icon: CalendarDays },
    ],
  },
  {
    group: 'Clínico',
    items: [
      { to: '/prontuarios', label: 'Prontuários', mod: 'clinico', icon: Stethoscope },
      { to: '/documentos', label: 'Documentos', mod: 'clinico', icon: FileText },
    ],
  },
  {
    group: 'Gestão',
    items: [
      { to: '/pacotes', label: 'Pacotes e catálogo', mod: 'pacotes', icon: Package },
      { to: '/formularios', label: 'Formulários', mod: 'formularios', icon: ClipboardList },
      { to: '/financeiro', label: 'Financeiro', mod: 'financeiro', icon: HandCoins },
      { to: '/parceiros', label: 'Parceiros e RH', mod: 'parceiros', icon: Activity },
      { to: '/admin', label: 'Administração', mod: 'admin', icon: Settings },
      { to: '/auditoria', label: 'Histórico de ações', mod: 'auditoria', icon: History },
    ],
  },
];
export const SAAS_NAV = { to: '/saas', label: 'Visão futura · SaaS', icon: Globe };
export const CHART_ICON = BarChart3;

/** Primeiro segmento da rota → módulo exigido. */
export const ROUTE_MOD: Record<string, ModKey> = {
  painel: 'painel',
  captacao: 'captacao',
  pacientes: 'pacientes',
  preconsultas: 'pacientes',
  agenda: 'agenda',
  prontuarios: 'clinico',
  documentos: 'clinico',
  pacotes: 'pacotes',
  formularios: 'formularios',
  financeiro: 'financeiro',
  parceiros: 'parceiros',
  admin: 'admin',
  auditoria: 'auditoria',
};
