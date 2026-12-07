import type { AgStatus, DocTipo, Esp, Etapa, Linha, ModKey, Origem, QTipo, VendaStatus } from './types';

export const STORAGE_KEY = 'recomeco_posalta_demo_v2';
export const TZ = 'America/Sao_Paulo';
export const APP_NAME = 'Clínica Recomeço';

export const ESP: Record<Esp, string> = { medicina: 'Medicina', fisioterapia: 'Fisioterapia', fonoaudiologia: 'Fonoaudiologia' };
export const ESPS = Object.keys(ESP) as Esp[];
export const LINHA: Record<Linha, string> = { fratura: 'Fratura de fêmur', ic: 'Insuficiência cardíaca', avc: 'Pós-AVC' };
export const ORIG: Record<Origem, string> = {
  hospital: 'Indicação de hospital',
  busca: 'Busca online',
  campanha: 'Campanha',
  convenio: 'Convênio',
  outro: 'Outro',
};
export const ETAPA: Record<Etapa, string> = {
  novo: 'Novo contato',
  conversa: 'Em conversa',
  proposta: 'Proposta enviada',
  convertido: 'Convertido',
  encerrado: 'Encerrado',
};
export const AGST: Record<AgStatus, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  atendimento: 'Em atendimento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  falta: 'Falta',
};
export const ATIVOS: AgStatus[] = ['agendado', 'confirmado', 'atendimento'];
export const MODS: Record<ModKey, string> = {
  painel: 'Painel',
  captacao: 'Captação e WhatsApp',
  pacientes: 'Pacientes e cadastros',
  agenda: 'Agenda e teleatendimento',
  clinico: 'Conteúdo clínico (prontuário, pré-consulta, evoluções, documentos)',
  pacotes: 'Pacotes e catálogo',
  formularios: 'Editor de formulários',
  financeiro: 'Financeiro',
  parceiros: 'RH e parceiros',
  admin: 'Administração e acessos',
  auditoria: 'Histórico de ações',
};
export const MOD_KEYS = Object.keys(MODS) as ModKey[];
export const QT: Record<QTipo, string> = {
  sn: 'Sim/Não',
  snna: 'Sim/Não/Não se aplica',
  texto: 'Texto aberto',
  unica: 'Escolha única',
  multipla: 'Múltipla escolha',
  data: 'Data',
  lista: 'Lista repetível',
};
export const DOCT: Record<DocTipo, string> = { receita: 'Receita', atestado: 'Atestado', laudo: 'Laudo', relatorio: 'Relatório' };
export const VST: Record<VendaStatus, string> = {
  proposta: 'Proposta',
  aguardando: 'Aguardando pagamento',
  ativo: 'Ativo',
  encerrado: 'Vigência encerrada',
  cancelado: 'Cancelado',
};
export const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const DOWL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const CAND_ETAPAS: Record<string, string> = {
  interessado: 'Interessado',
  entrevista: 'Entrevista',
  documentacao: 'Documentação',
  ativo: 'Ativo',
};

/** Status → rótulo e tom visual. Usado por <StatusBadge>. */
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary';
export const STATUS: Record<string, { label: string; tone: Tone }> = {
  ...Object.fromEntries(Object.entries(AGST).map(([k, v]) => [k, { label: v, tone: 'neutral' as Tone }])),
  ...Object.fromEntries(Object.entries(VST).map(([k, v]) => [k, { label: v, tone: 'neutral' as Tone }])),
  agendado: { label: 'Agendado', tone: 'neutral' },
  confirmado: { label: 'Confirmado', tone: 'info' },
  atendimento: { label: 'Em atendimento', tone: 'primary' },
  concluido: { label: 'Concluído', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
  falta: { label: 'Falta', tone: 'danger' },
  ativo: { label: 'Ativo', tone: 'success' },
  pago: { label: 'Pago', tone: 'success' },
  respondido: { label: 'Respondido', tone: 'info' },
  revisada: { label: 'Revisada', tone: 'success' },
  finalizada: { label: 'Finalizada', tone: 'success' },
  liberado: { label: 'Liberado', tone: 'success' },
  pendente: { label: 'Pendente', tone: 'warning' },
  aguardando: { label: 'Aguardando pagamento', tone: 'warning' },
  aguardandoRev: { label: 'Aguardando revisão', tone: 'warning' },
  apagar: { label: 'A pagar', tone: 'warning' },
  vencido: { label: 'Vencido', tone: 'danger' },
  revogado: { label: 'Revogado', tone: 'danger' },
  expirado: { label: 'Expirado', tone: 'danger' },
  rascunho: { label: 'Rascunho', tone: 'warning' },
  assinado: { label: 'Assinado', tone: 'info' },
  proposta: { label: 'Proposta', tone: 'info' },
  encerrado: { label: 'Encerrado', tone: 'neutral' },
  respondida: { label: 'Respondida', tone: 'success' },
  enviada: { label: 'Enviada', tone: 'info' },
  inativo: { label: 'Inativo', tone: 'danger' },
  convertido: { label: 'Convertido', tone: 'success' },
};
