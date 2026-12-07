// Tipos do domínio. Os nomes de campos seguem o protótipo original para facilitar o port.
export type Esp = 'medicina' | 'fisioterapia' | 'fonoaudiologia';
export type Linha = 'fratura' | 'ic' | 'avc';
export type Origem = 'hospital' | 'busca' | 'campanha' | 'convenio' | 'outro';
export type Etapa = 'novo' | 'conversa' | 'proposta' | 'convertido' | 'encerrado';
export type AgStatus = 'agendado' | 'confirmado' | 'atendimento' | 'concluido' | 'cancelado' | 'falta';
export type ModKey =
  | 'painel'
  | 'captacao'
  | 'pacientes'
  | 'agenda'
  | 'clinico'
  | 'pacotes'
  | 'formularios'
  | 'financeiro'
  | 'parceiros'
  | 'admin'
  | 'auditoria';
export type PerfilId = 'gestora' | 'medica' | 'fisio' | 'fono' | 'operacoes' | 'familiar' | 'saas' | (string & {});
export type QTipo = 'sn' | 'snna' | 'texto' | 'unica' | 'multipla' | 'data' | 'lista';
export type DocTipo = 'receita' | 'atestado' | 'laudo' | 'relatorio';
export type VendaStatus = 'proposta' | 'aguardando' | 'ativo' | 'encerrado' | 'cancelado';
export type Answer = string | string[] | string[][];
export type Answers = Record<string, Answer>;

export interface Perm {
  v: boolean;
  e: boolean;
}
export interface Perfil {
  id: PerfilId;
  nome: string;
  perms: Record<ModKey, Perm>;
}
export interface Disponibilidade {
  dias: number[];
  inicio: string;
  fim: string;
}
export interface Usuario {
  id: string;
  nome: string;
  perfil: PerfilId;
  esp: Esp | null;
  vinculo: string;
  status: 'ativo' | 'inativo';
  repasse: number;
  email: string;
  disp?: Disponibilidade;
  equipes?: string[];
  pacientes?: string[];
}
export interface Servico {
  id: string;
  nome: string;
  esp: Esp;
  duracao: number;
  preco: number;
  ativo: boolean;
}
export interface ItemCatalogo {
  esp: Esp;
  qtd: number;
  opcional: boolean;
  precoOpc: number;
}
export interface Catalogo {
  id: string;
  nome: string;
  linha: Linha;
  preco: number;
  vigencia: number;
  ativo: boolean;
  itens: ItemCatalogo[];
}
export interface Contato {
  tel: string;
  email: string;
}
export interface Responsavel {
  nome: string;
  vinculo: string;
  tel: string;
  email: string;
}
export interface AnamneseCampo {
  texto?: string;
  valor: string;
  origem: string;
  por: string;
  em: string;
}
export interface Paciente {
  id: string;
  nome: string;
  idade: number | null;
  linha: Linha;
  origem: Origem;
  origemDet: string;
  contato: Contato;
  resp: Responsavel | null;
  equipe: string[];
  alta: { hospital: string; motivo: string; internacao: string; data: string };
  resumo: string;
  objetivo: { informado: string; revisado: string; por: string | null; em: string | null };
  pendencias: string[];
  anamnese: Record<string, AnamneseCampo>;
  anexos: { nome: string; em: string; por: string }[];
  criadoEm: string;
  lead: string | null;
}
export interface Venda {
  id: string;
  paciente: string;
  catalogo: string;
  nome: string;
  composicao: Record<Esp, number>;
  opcionais: Esp[];
  valor: number;
  vigencia: number;
  status: VendaStatus;
  criadoEm: string;
  adesaoEm: string | null;
  ativadoEm: string | null;
  inicio: string | null;
  fim: string | null;
  pagador: string;
  canceladoEm?: string;
  motivo?: string;
}
export interface HistItem {
  em: string;
  txt: string;
  por?: string | null;
}
export interface Sala {
  token: string;
  profIn: boolean;
  pacIn: boolean;
  presenca: boolean;
  grav: { aut: boolean; st: 'nao' | 'gravando' | 'encerrada'; ini: string | null; fim: string | null };
  fim: string | null;
}
export interface Agendamento {
  id: string;
  paciente: string;
  prof: string;
  servico: string;
  esp: Esp;
  venda: string | null;
  data: string;
  hora: string;
  duracao: number;
  status: AgStatus;
  hist: HistItem[];
  sala: Sala;
  ia: {
    etapa: 'nenhum' | 'gerado' | 'editado' | 'aprovado' | 'inserido';
    transcricao: string;
    resumo: string;
    aprovadoPor?: string;
    aprovadoEm?: string;
  };
  viaAssistente?: boolean;
  motivo?: string;
}
export interface Pergunta {
  id: string;
  tipo: QTipo;
  texto: string;
  obrig: boolean;
  opcoes: string[];
  naoSei: boolean;
  campos: string[];
}
export interface Bloco {
  id: string;
  titulo: string;
  linha: Linha | null;
  perguntas: Pergunta[];
}
export interface Versao {
  v: number;
  em: string;
  por: string;
  blocos: Bloco[];
  nota?: string;
}
export interface Formulario {
  id: string;
  nome: string;
  tipo: 'preconsulta' | 'satisfacao' | 'evolucao' | 'outro';
  assoc: { esp: Esp[]; linhas: Linha[] };
  ativo: boolean;
  versoes: Versao[];
  rascunho: { blocos: Bloco[] } | null;
}
export interface Respondente {
  tipo: 'paciente' | 'familiar' | 'cuidador' | (string & {});
  nome: string;
  vinculo: string;
}
export interface LinkPre {
  id: string;
  token: string;
  paciente: string;
  ag: string | null;
  modelo: string;
  versao: number;
  status: 'ativo' | 'respondido' | 'revogado';
  criadoEm: string;
  criadoPor: string;
  expira: string;
  enviadoWa: string | null;
  respondente: Respondente | null;
  respostas: Answers | null;
  respondidoEm: string | null;
  rascunho: { step: number; respondente: Respondente; resp: Answers; salvoEm?: string } | null;
  revisao: { status: 'aguardando' | 'revisada'; por: string | null; em: string | null; incorporados: string[] } | null;
  revogadoEm?: string;
  motivo?: string;
}
export interface Evolucao {
  id: string;
  paciente: string;
  ag: string | null;
  esp: Esp;
  autor: string;
  modelo: string;
  mv: number;
  status: 'rascunho' | 'finalizada';
  campos: Record<string, string>;
  criadoEm: string;
  finalizadaEm: string | null;
  versao: number;
  assinatura: string | null;
  adendos: { autor: string; em: string; texto: string }[];
}
export interface DocLink {
  token: string;
  status: 'ativo' | 'revogado';
  em: string;
  revogadoEm?: string;
  acessos: number;
}
export interface Documento {
  id: string;
  tipo: DocTipo;
  paciente: string;
  autor: string;
  titulo: string;
  conteudo: string;
  status: 'rascunho' | 'assinado' | 'liberado';
  hist: HistItem[];
  links: DocLink[];
  criadoEm: string;
}
export interface Cobranca {
  id: string;
  paciente: string;
  venda: string;
  valor: number;
  venc: string;
  status: 'pendente' | 'pago' | 'cancelado';
  nn: string;
  criadoEm: string;
  pagoEm: string | null;
  hist: HistItem[];
}
export interface Repasse {
  id: string;
  ag: string;
  prof: string;
  paciente: string;
  valor: number;
  status: 'apagar' | 'pago';
  conferido: boolean;
  criadoEm: string;
  pagoEm: string | null;
}
export interface Proposta {
  catalogo: string;
  valor: number;
  opc?: Esp[];
  enviadaEm: string;
  pagador: string;
}
export interface Lead {
  id: string;
  nome: string;
  idade: number | null;
  interlocutor: string;
  papel: string;
  tel: string;
  email: string;
  origem: Origem;
  origemDet: string;
  etapa: Etapa;
  resp: string;
  notas: string;
  conv: string | null;
  proposta: Proposta | null;
  paciente: string | null;
  criadoEm: string;
}
export type MsgDe = 'contato' | 'clinica' | 'bot' | 'sistema';
export interface Mensagem {
  de: MsgDe;
  texto: string;
  em: string;
  por?: string | null;
}
export interface Conversa {
  id: string;
  contato: string;
  tel: string;
  paciente: string | null;
  lead: string | null;
  modo: 'humano' | 'assistente';
  msgs: Mensagem[];
}
export interface Pesquisa {
  id: string;
  token: string;
  paciente: string;
  modelo: string;
  versao: number;
  status: 'enviada' | 'respondida';
  enviadaEm: string;
  respondidaEm: string | null;
  respondente: string | null;
  respostas: Answers | null;
}
export interface Candidato {
  id: string;
  nome: string;
  esp: Esp;
  etapa: string;
  email: string;
  notas: string;
  em: string;
  user?: string;
}
export interface AuditItem {
  id: number;
  em: string;
  por: string;
  acao: string;
  det: string;
}
export interface Integracao {
  id: string;
  nome: string;
  estado: string;
  teste?: string;
}
export interface Config {
  ativacao: 'pagamento' | 'adesao';
  vencDias: number;
  linkDias: number;
  cobrancaLogin: boolean;
  saas: boolean;
  msgs: Record<'confirmacao' | 'lembrete' | 'preconsulta' | 'documento' | 'pesquisa', string>;
  integ: Integracao[];
}
export interface ClinicaSaas {
  id: string;
  nome: string;
  cor: string;
  plano: string;
  valor: number;
  assinatura: string;
  cobrancas: { em: string; valor: number; status: string }[];
  propria?: boolean;
  usuarios?: { nome: string; papel: string }[];
  pacientes?: { id: string; nome: string; linha: Linha }[];
  prontuarios?: { pac: string; txt: string }[];
  links?: { token: string; pac: string; status: string }[];
  indic?: { consultas: number; pacotes: number };
}
export interface Saas {
  clinica: string;
  clinicas: ClinicaSaas[];
  crm: { id: string; nome: string; contato: string; etapa: string; valor: number }[];
}
export interface DemoState {
  baseDate: string;
  versao: number;
  seq: Record<string, number>;
  perfis: Perfil[];
  usuarios: Usuario[];
  servicos: Servico[];
  catalogo: Catalogo[];
  pacientes: Paciente[];
  vendas: Venda[];
  agenda: Agendamento[];
  formularios: Formulario[];
  links: LinkPre[];
  evolucoes: Evolucao[];
  documentos: Documento[];
  cobrancas: Cobranca[];
  repasses: Repasse[];
  leads: Lead[];
  conversas: Conversa[];
  pesquisas: Pesquisa[];
  candidatos: Candidato[];
  config: Config;
  audit: AuditItem[];
  saas: Saas;
  ui: { user: string; logged: boolean };
}
