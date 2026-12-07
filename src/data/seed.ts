// Base sintética da demonstração. Todos os nomes, contatos e conteúdos clínicos são fictícios.
// Os IDs e tokens são os mesmos do protótipo original para manter o roteiro A–F.
import { addDays, fd, spParts } from '@/domain/dates';
import { MOD_KEYS } from './constants';
import type {
  Agendamento,
  AgStatus,
  Bloco,
  DemoState,
  DocTipo,
  Esp,
  HistItem,
  Mensagem,
  ModKey,
  Perm,
  Pergunta,
  QTipo,
} from './types';

const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));

export function linkUrl(token: string): string {
  let b = '';
  try {
    b = location.href.split('#')[0];
  } catch {
    /* sem location (testes) */
  }
  return b + '#/l/' + token;
}

export function docTxt(tipo: DocTipo, pac: string, prof: string, data: string): string {
  const h = `CLÍNICA RECOMEÇO | PÓS-ALTA — DOCUMENTO DE DEMONSTRAÇÃO\nDEMONSTRAÇÃO · SEM VALIDADE\n\n`;
  const f = `\n\n${prof}\nData: ${fd(data)}\nAssinatura: (simulada para demonstração)\n\nConteúdo fictício, gerado para apresentação do protótipo. Não contém orientação terapêutica.`;
  const b: Record<DocTipo, string> = {
    receita: `RECEITA (MODELO)\nPaciente: ${pac}\n\nItem 1: [conteúdo fictício a ser definido pela profissional]\nItem 2: [conteúdo fictício a ser definido pela profissional]`,
    atestado: `ATESTADO DE COMPARECIMENTO (MODELO)\nAtesto, para fins de demonstração, que ${pac} participou de teleatendimento nesta data.`,
    laudo: `LAUDO (MODELO)\nPaciente: ${pac}\n\nDescrição: [texto fictício de demonstração]\nConclusão: [texto fictício de demonstração]`,
    relatorio: `RELATÓRIO DE ACOMPANHAMENTO PÓS-ALTA (MODELO)\nPaciente: ${pac}\n\nResumo do acompanhamento: [texto fictício]\nAtendimentos realizados: [lista fictícia]\nObservações da equipe: [texto fictício, sem orientação terapêutica]`,
  };
  return h + b[tipo] + f;
}

const q = (id: string, tipo: QTipo, texto: string, o: Partial<Pergunta> = {}): Pergunta => ({
  id,
  tipo,
  texto,
  obrig: false,
  opcoes: [],
  naoSei: false,
  campos: [],
  ...o,
});

export function F001v1(): Bloco[] {
  return [
    {
      id: 'b-geral',
      titulo: 'Bloco geral · alta e situação atual',
      linha: null,
      perguntas: [
        q('g01', 'texto', 'Qual foi o motivo da internação/alta?', { obrig: true }),
        q('g02', 'texto', 'Hospital onde ficou internado(a)', { obrig: true }),
        q('g03', 'data', 'Data da internação', { naoSei: true }),
        q('g04', 'data', 'Data da alta', { obrig: true }),
        q('g05', 'texto', 'Diagnósticos referidos (o que foi informado à família)'),
        q('g06', 'multipla', 'Outras condições de saúde informadas (comorbidades)', {
          opcoes: ['Pressão alta', 'Diabetes', 'Doença nos rins', 'Problema de memória', 'Outra'],
          naoSei: true,
        }),
        q('g07', 'unica', 'Tem alergias conhecidas?', { opcoes: ['Sim', 'Não'], naoSei: true, obrig: true }),
        q('g08', 'texto', 'Se sim, quais alergias?'),
        q('g09', 'lista', 'Medicamentos em uso informados', { campos: ['Nome', 'Dose', 'Frequência'] }),
        q('g10', 'lista', 'Cirurgias realizadas', { campos: ['Cirurgia', 'Data'] }),
        q('g11', 'multipla', 'O que aconteceu desde a alta?', {
          opcoes: ['Nada de diferente', 'Voltou ao pronto-socorro', 'Nova internação', 'Mudança de medicamento pela equipe do hospital'],
          naoSei: true,
        }),
        q('g12', 'unica', 'Como está a mobilidade?', {
          opcoes: ['Anda sem ajuda', 'Anda com andador, bengala ou muleta', 'Anda com ajuda de outra pessoa', 'Não está andando'],
          naoSei: true,
          obrig: true,
        }),
        q('g13', 'sn', 'Teve alguma queda desde a alta?', { naoSei: true, obrig: true }),
        q('g14', 'unica', 'Autonomia nas atividades do dia a dia', {
          opcoes: ['Faz sozinho(a)', 'Precisa de alguma ajuda', 'Precisa de ajuda para quase tudo'],
          obrig: true,
        }),
        q('g15', 'multipla', 'Em que precisa de ajuda?', {
          opcoes: ['Banho', 'Vestir-se', 'Alimentar-se', 'Ir ao banheiro', 'Levantar e sentar', 'Organizar medicamentos'],
        }),
        q('g16', 'multipla', 'Recursos de apoio disponíveis em casa', {
          opcoes: ['Andador', 'Cadeira de rodas', 'Cama hospitalar', 'Barras de apoio', 'Cuidador contratado', 'Nenhum'],
        }),
        q('g17', 'unica', 'Alimentação e deglutição (engolir)', {
          opcoes: ['Sem dificuldade relatada', 'Engasga às vezes', 'Engasga com frequência', 'Usa alimentação adaptada'],
          naoSei: true,
        }),
        q('g18', 'unica', 'Comunicação', { opcoes: ['Sem dificuldade', 'Alguma dificuldade', 'Muita dificuldade'], naoSei: true }),
        q('g19', 'texto', 'Quem é o cuidador principal?'),
        q('g20', 'unica', 'Alguma dificuldade para participar de videochamada?', {
          opcoes: ['Nenhuma', 'Precisa de ajuda de um familiar', 'Não tem celular ou computador adequado', 'Internet instável'],
        }),
        q('g21', 'texto', 'Qual é a principal preocupação hoje?', { obrig: true }),
        q('g22', 'texto', 'Qual o objetivo da família/paciente com a reabilitação?', { obrig: true }),
      ],
    },
    {
      id: 'b-fratura',
      titulo: 'Bloco específico · fratura de fêmur',
      linha: 'fratura',
      perguntas: [
        q('f01', 'data', 'Data da fratura', { naoSei: true }),
        q('f02', 'data', 'Data da cirurgia', { naoSei: true }),
        q('f03', 'unica', 'Orientação de apoio na perna informada à família', {
          opcoes: ['Pode apoiar normalmente', 'Apoio parcial', 'Sem apoio'],
          naoSei: true,
          obrig: true,
        }),
        q('f04', 'unica', 'Dispositivo de marcha em uso', { opcoes: ['Andador', 'Muletas', 'Bengala', 'Nenhum'], naoSei: true }),
        q('f05', 'unica', 'Dor relatada', { opcoes: ['Sem dor', 'Leve', 'Moderada', 'Forte'], naoSei: true }),
        q('f06', 'multipla', 'Dificuldade em transferências', {
          opcoes: ['Levantar da cadeira', 'Deitar ou levantar da cama', 'Usar o vaso sanitário', 'Entrar no carro', 'Nenhuma'],
        }),
      ],
    },
    {
      id: 'b-ic',
      titulo: 'Bloco específico · insuficiência cardíaca',
      linha: 'ic',
      perguntas: [
        q('i01', 'unica', 'Como está desde a alta, segundo a família?', { opcoes: ['Melhor', 'Igual', 'Pior'], naoSei: true, obrig: true }),
        q('i02', 'sn', 'Relata falta de ar?', { naoSei: true }),
        q('i03', 'sn', 'Relata inchaço nas pernas?', { naoSei: true }),
        q('i04', 'texto', 'Quais atividades estão difíceis?'),
      ],
    },
    {
      id: 'b-avc',
      titulo: 'Bloco específico · pós-AVC',
      linha: 'avc',
      perguntas: [
        q('a01', 'data', 'Data do AVC', { naoSei: true }),
        q('a02', 'sn', 'Relata dificuldade de fala?', { naoSei: true, obrig: true }),
        q('a03', 'unica', 'Como está a comunicação?', {
          opcoes: ['Entende e se faz entender', 'Entende, mas tem dificuldade para falar', 'Dificuldade para entender e falar'],
          naoSei: true,
        }),
        q('a04', 'unica', 'Deglutição relatada', { opcoes: ['Sem dificuldade', 'Engasga às vezes', 'Engasga com frequência'], naoSei: true }),
        q('a05', 'unica', 'Mobilidade relatada', {
          opcoes: ['Anda sem ajuda', 'Anda com apoio', 'Usa cadeira de rodas', 'Fica mais na cama'],
          naoSei: true,
        }),
      ],
    },
  ];
}

export function evoModel(esp: Esp): Bloco[] {
  const t = (id: string, texto: string): Pergunta => ({ id, tipo: 'texto', texto, obrig: true, opcoes: [], naoSei: false, campos: [] });
  if (esp === 'medicina')
    return [
      {
        id: 'b-m',
        titulo: 'Evolução médica',
        linha: null,
        perguntas: [t('motivo', 'Motivo do atendimento'), t('historia', 'História'), t('achados', 'Achados relatados'), t('avaliacao', 'Avaliação'), t('plano', 'Plano registrado')],
      },
    ];
  if (esp === 'fisioterapia')
    return [
      {
        id: 'b-f',
        titulo: 'Evolução de fisioterapia',
        linha: null,
        perguntas: [t('mobilidade', 'Mobilidade'), t('funcionalidade', 'Funcionalidade'), t('evolucao', 'Evolução'), t('meta', 'Meta')],
      },
    ];
  return [
    {
      id: 'b-o',
      titulo: 'Evolução de fonoaudiologia',
      linha: null,
      perguntas: [t('comunicacao', 'Comunicação'), t('alimentacao', 'Alimentação/deglutição'), t('evolucao', 'Evolução'), t('meta', 'Meta')],
    },
  ];
}

function perms(v: string, e: string, vOnly = ''): Record<ModKey, Perm> {
  const o = {} as Record<ModKey, Perm>;
  MOD_KEYS.forEach((m) => (o[m] = { v: false, e: false }));
  v.split(' ').filter(Boolean).forEach((m) => (o[m as ModKey].v = true));
  e.split(' ').filter(Boolean).forEach((m) => (o[m as ModKey].e = true));
  vOnly.split(' ').filter(Boolean).forEach((m) => (o[m as ModKey].v = true));
  return o;
}

export function seed(baseDate: string = spParts().date): DemoState {
  const base = baseDate;
  const r = (n: number) => addDays(base, n);
  const t = (n: number, h: string) => r(n) + 'T' + h;
  const disp = { dias: [1, 2, 3, 4, 5, 6], inicio: '08:00', fim: '18:00' };

  const servicos = [
    { id: 'SV1', nome: 'Consulta médica', esp: 'medicina' as Esp, duracao: 20, preco: 180, ativo: true },
    { id: 'SV2', nome: 'Sessão de fisioterapia', esp: 'fisioterapia' as Esp, duracao: 40, preco: 110, ativo: true },
    { id: 'SV3', nome: 'Sessão de fonoaudiologia', esp: 'fonoaudiologia' as Esp, duracao: 40, preco: 120, ativo: true },
    { id: 'SV4', nome: 'Avaliação inicial (avulsa)', esp: 'medicina' as Esp, duracao: 20, preco: 150, ativo: true },
  ];

  const ag = (
    id: string,
    pac: string,
    prof: string,
    sv: string,
    venda: string | null,
    data: string,
    hora: string,
    status: AgStatus,
    hist?: HistItem[],
  ): Agendamento => {
    const s = servicos.find((x) => x.id === sv)!;
    return {
      id,
      paciente: pac,
      prof,
      servico: sv,
      esp: s.esp,
      venda,
      data,
      hora,
      duracao: s.duracao,
      status,
      hist: hist || [{ em: t(-6, '11:40'), txt: 'Agendado', por: 'U04' }],
      sala: {
        token: 'sl-' + id.toLowerCase() + '-' + Math.random().toString(36).slice(2, 6),
        profIn: false,
        pacIn: false,
        presenca: false,
        grav: { aut: false, st: 'nao', ini: null, fim: null },
        fim: null,
      },
      ia: { etapa: 'nenhum', transcricao: '', resumo: '' },
    };
  };

  const m = (de: Mensagem['de'], texto: string, em: string, por?: string): Mensagem => ({ de, texto, em, por: por || null });

  const agenda = [
    ag('A001', 'P001', 'U01', 'SV1', 'V001', r(0), '10:00', 'agendado'),
    ag('A002', 'P003', 'U01', 'SV1', 'V003', r(-15), '09:00', 'concluido', [
      { em: t(-18, '10:00'), txt: 'Agendado', por: 'U04' },
      { em: t(-15, '09:22'), txt: 'Concluído', por: 'U01' },
    ]),
    ag('A003', 'P003', 'U02', 'SV2', 'V003', r(-12), '14:00', 'concluido', [
      { em: t(-15, '10:00'), txt: 'Agendado', por: 'U04' },
      { em: t(-12, '14:45'), txt: 'Concluído', por: 'U02' },
    ]),
    ag('A004', 'P003', 'U03', 'SV3', 'V003', r(-10), '15:00', 'concluido', [
      { em: t(-15, '10:05'), txt: 'Agendado', por: 'U04' },
      { em: t(-10, '15:42'), txt: 'Concluído', por: 'U03' },
    ]),
    ag('A005', 'P003', 'U03', 'SV3', 'V003', r(2), '11:00', 'confirmado', [
      { em: t(-3, '09:00'), txt: 'Agendado', por: 'U04' },
      { em: t(-1, '18:00'), txt: 'Confirmado pelo familiar no WhatsApp demo', por: 'U04' },
    ]),
    ag('A006', 'P003', 'U02', 'SV2', 'V003', r(0), '14:00', 'confirmado', [
      { em: t(-4, '09:00'), txt: 'Agendado', por: 'U04' },
      { em: t(-1, '18:05'), txt: 'Confirmado', por: 'U04' },
    ]),
    ag('A007', 'P003', 'U02', 'SV2', 'V003', r(-8), '10:00', 'falta', [
      { em: t(-11, '09:00'), txt: 'Agendado', por: 'U04' },
      { em: t(-8, '10:20'), txt: 'Falta registrada · reserva liberada', por: 'U02' },
    ]),
  ];
  agenda[1].sala.fim = t(-15, '09:20');
  agenda[1].sala.presenca = true;

  const respP2 = {
    g01: 'Descompensação de insuficiência cardíaca',
    g02: 'Hospital Fictício Vale Verde',
    g03: r(-21),
    g04: r(-12),
    g05: 'Insuficiência cardíaca',
    g06: ['Pressão alta', 'Diabetes'],
    g07: 'Não',
    g09: [
      ['Medicamento fictício A', '1 comprimido', '1x ao dia'],
      ['Medicamento fictício B', '1 comprimido', '2x ao dia'],
    ],
    g10: [],
    g11: ['Nada de diferente'],
    g12: 'Anda sem ajuda',
    g13: 'Não',
    g14: 'Precisa de alguma ajuda',
    g15: ['Banho'],
    g16: ['Barras de apoio'],
    g17: 'Sem dificuldade relatada',
    g18: 'Sem dificuldade',
    g19: 'Paulo (filho) e esposa',
    g20: 'Precisa de ajuda de um familiar',
    g21: 'Ele cansa muito para tomar banho e andar até a cozinha',
    g22: 'Ter mais disposição dentro de casa',
    i01: 'Melhor',
    i02: 'Sim',
    i03: 'Não sei',
    i04: 'Tomar banho em pé, subir o degrau da varanda',
  };
  const respP3 = {
    g01: 'AVC isquêmico',
    g02: 'Hospital Fictício Serra Azul',
    g03: r(-30),
    g04: r(-20),
    g05: 'AVC',
    g06: ['Pressão alta'],
    g07: 'Não',
    g09: [['Medicamento fictício C', '1 comprimido', '1x ao dia']],
    g10: [],
    g11: ['Nada de diferente'],
    g12: 'Anda com ajuda de outra pessoa',
    g13: 'Não',
    g14: 'Precisa de alguma ajuda',
    g15: ['Banho', 'Vestir-se'],
    g16: ['Barras de apoio'],
    g17: 'Engasga às vezes',
    g18: 'Muita dificuldade',
    g19: 'André (filho)',
    g20: 'Precisa de ajuda de um familiar',
    g21: 'Ela tem dificuldade de falar o que quer',
    g22: 'Conversar com a família',
    a01: r(-30),
    a02: 'Sim',
    a03: 'Entende, mas tem dificuldade para falar',
    a04: 'Engasga às vezes',
    a05: 'Anda com apoio',
  };

  const S: DemoState = {
    baseDate: base,
    versao: 2,
    seq: { A: 8, P: 4, V: 4, C: 5, R: 3, E: 4, D: 3, L: 6, LD: 8, W: 7, Q: 2, U: 8, CD: 3, K: 4, F: 6, SV: 5, B: 4, CL: 3 },
    perfis: [
      {
        id: 'gestora',
        nome: 'Gestora da clínica',
        perms: perms(
          'painel captacao pacientes agenda pacotes formularios financeiro parceiros admin auditoria',
          'painel captacao pacientes agenda pacotes formularios financeiro parceiros admin auditoria',
          'clinico',
        ),
      },
      { id: 'medica', nome: 'Médica assistencial', perms: perms('painel pacientes agenda clinico formularios pacotes', 'painel agenda clinico formularios') },
      { id: 'fisio', nome: 'Fisioterapeuta', perms: perms('painel pacientes agenda clinico', 'painel agenda clinico') },
      { id: 'fono', nome: 'Fonoaudióloga', perms: perms('painel pacientes agenda clinico', 'painel agenda clinico') },
      {
        id: 'operacoes',
        nome: 'Operações/RH/Financeiro',
        perms: perms(
          'painel captacao pacientes agenda pacotes formularios financeiro parceiros auditoria',
          'painel captacao pacientes agenda pacotes formularios financeiro parceiros',
        ),
      },
      { id: 'familiar', nome: 'Paciente ou familiar (link)', perms: perms('', '') },
      { id: 'saas', nome: 'Gestora SaaS (modo isolado)', perms: perms('', '') },
    ],
    usuarios: [
      { id: 'U01', nome: 'Dra. Helena Prado', perfil: 'medica', esp: 'medicina', vinculo: 'Equipe própria', status: 'ativo', repasse: 0, email: 'helena.prado@example.invalid', disp: clone(disp), equipes: ['Pós-alta geriátrico'] },
      { id: 'U02', nome: 'Lívia Nunes', perfil: 'fisio', esp: 'fisioterapia', vinculo: 'Parceira (PJ)', status: 'ativo', repasse: 50, email: 'livia.nunes@example.invalid', disp: clone(disp), equipes: ['Pós-alta geriátrico'] },
      { id: 'U03', nome: 'Clara Torres', perfil: 'fono', esp: 'fonoaudiologia', vinculo: 'Parceira (PJ)', status: 'ativo', repasse: 55, email: 'clara.torres@example.invalid', disp: clone(disp), equipes: ['Pós-alta geriátrico'] },
      { id: 'U04', nome: 'Rosa Lima', perfil: 'operacoes', esp: null, vinculo: 'Equipe própria', status: 'ativo', repasse: 0, email: 'rosa.lima@example.invalid', equipes: ['Operação'] },
      { id: 'U05', nome: 'Beatriz Vale', perfil: 'gestora', esp: null, vinculo: 'Equipe própria', status: 'ativo', repasse: 0, email: 'beatriz.vale@example.invalid', equipes: ['Gestão'] },
      { id: 'U06', nome: 'Marina Duarte', perfil: 'familiar', esp: null, vinculo: 'Familiar de P001', status: 'ativo', repasse: 0, email: 'marina.duarte@example.invalid', pacientes: ['P001'] },
      { id: 'U07', nome: 'Gestora SaaS', perfil: 'saas', esp: null, vinculo: 'Plataforma', status: 'ativo', repasse: 0, email: 'saas@example.invalid' },
    ],
    servicos,
    catalogo: [
      {
        id: 'K01',
        nome: 'Pós-alta · Fratura de fêmur',
        linha: 'fratura',
        preco: 650,
        vigencia: 45,
        ativo: true,
        itens: [
          { esp: 'medicina', qtd: 2, opcional: false, precoOpc: 0 },
          { esp: 'fisioterapia', qtd: 4, opcional: false, precoOpc: 0 },
          { esp: 'fonoaudiologia', qtd: 2, opcional: true, precoOpc: 110 },
        ],
      },
      {
        id: 'K02',
        nome: 'Pós-alta · Insuficiência cardíaca',
        linha: 'ic',
        preco: 620,
        vigencia: 30,
        ativo: true,
        itens: [
          { esp: 'medicina', qtd: 2, opcional: false, precoOpc: 0 },
          { esp: 'fisioterapia', qtd: 3, opcional: false, precoOpc: 0 },
          { esp: 'fonoaudiologia', qtd: 1, opcional: false, precoOpc: 0 },
        ],
      },
      {
        id: 'K03',
        nome: 'Pós-alta · AVC',
        linha: 'avc',
        preco: 980,
        vigencia: 60,
        ativo: true,
        itens: [
          { esp: 'medicina', qtd: 2, opcional: false, precoOpc: 0 },
          { esp: 'fisioterapia', qtd: 4, opcional: false, precoOpc: 0 },
          { esp: 'fonoaudiologia', qtd: 4, opcional: false, precoOpc: 0 },
        ],
      },
    ],
    pacientes: [
      {
        id: 'P001',
        nome: 'Celina Duarte',
        idade: 79,
        linha: 'fratura',
        origem: 'hospital',
        origemDet: 'Hospital Fictício Serra Azul',
        contato: { tel: '+55 31 90000-0101', email: 'celina.duarte@example.invalid' },
        resp: { nome: 'Marina Duarte', vinculo: 'Filha', tel: '+55 31 90000-0102', email: 'marina.duarte@example.invalid' },
        equipe: ['U01', 'U02', 'U03'],
        alta: { hospital: 'Hospital Fictício Serra Azul', motivo: 'Fratura de fêmur com correção cirúrgica', internacao: r(-14), data: r(-5) },
        resumo: 'Alta há cinco dias. Usa andador. Família relata dificuldade para levantar da cadeira.',
        objetivo: { informado: 'Voltar a caminhar dentro de casa com segurança', revisado: '', por: null, em: null },
        pendencias: ['Receber pré-consulta respondida pela filha', 'Primeira consulta médica'],
        anamnese: {},
        anexos: [{ nome: 'Resumo de alta (fictício).pdf', em: t(-5, '16:20'), por: 'Marina Duarte' }],
        criadoEm: t(-6, '11:10'),
        lead: null,
      },
      {
        id: 'P002',
        nome: 'Osvaldo Reis',
        idade: 82,
        linha: 'ic',
        origem: 'busca',
        origemDet: 'Busca online por "acompanhamento pós-alta idoso"',
        contato: { tel: '+55 31 90000-0201', email: 'osvaldo.reis@example.invalid' },
        resp: { nome: 'Paulo Reis', vinculo: 'Filho', tel: '+55 31 90000-0202', email: 'paulo.reis@example.invalid' },
        equipe: ['U01', 'U02', 'U03'],
        alta: { hospital: 'Hospital Fictício Vale Verde', motivo: 'Descompensação de insuficiência cardíaca', internacao: r(-21), data: r(-12) },
        resumo: 'Alta há doze dias. Família relata cansaço em atividades em casa.',
        objetivo: { informado: 'Conseguir tomar banho e andar pela casa com menos cansaço', revisado: '', por: null, em: null },
        pendencias: ['Pagamento do pacote', 'Revisar pré-consulta'],
        anamnese: {},
        anexos: [],
        criadoEm: t(-4, '15:00'),
        lead: null,
      },
      {
        id: 'P003',
        nome: 'Irene Lopes',
        idade: 76,
        linha: 'avc',
        origem: 'campanha',
        origemDet: 'Campanha "Recomeço em casa"',
        contato: { tel: '+55 31 90000-0301', email: 'irene.lopes@example.invalid' },
        resp: { nome: 'André Lopes', vinculo: 'Filho', tel: '+55 31 90000-0302', email: 'andre.lopes@example.invalid' },
        equipe: ['U01', 'U02', 'U03'],
        alta: { hospital: 'Hospital Fictício Serra Azul', motivo: 'AVC isquêmico', internacao: r(-30), data: r(-20) },
        resumo: 'Alta há 20 dias. Relata dificuldade de comunicação e precisa de apoio familiar.',
        objetivo: {
          informado: 'Conversar com a família com menos dificuldade',
          revisado: 'Melhorar comunicação funcional com a família e manter mobilidade dentro de casa',
          por: 'U01',
          em: t(-15, '09:25'),
        },
        pendencias: ['Sessão de fonoaudiologia confirmada'],
        anamnese: { g01: { valor: 'AVC isquêmico', origem: 'Pré-consulta L003 · v1', por: 'U01', em: t(-15, '08:50') } },
        anexos: [{ nome: 'Resumo de alta (fictício).pdf', em: t(-19, '10:00'), por: 'André Lopes' }],
        criadoEm: t(-19, '09:00'),
        lead: null,
      },
    ],
    vendas: [
      { id: 'V001', paciente: 'P001', catalogo: 'K01', nome: 'Pós-alta · Fratura de fêmur', composicao: { medicina: 2, fisioterapia: 4, fonoaudiologia: 2 }, opcionais: ['fonoaudiologia'], valor: 760, vigencia: 45, status: 'ativo', criadoEm: t(-6, '11:30'), adesaoEm: t(-6, '12:00'), ativadoEm: t(-4, '09:00'), inicio: r(-4), fim: r(41), pagador: 'Particular' },
      { id: 'V002', paciente: 'P002', catalogo: 'K02', nome: 'Pós-alta · Insuficiência cardíaca', composicao: { medicina: 2, fisioterapia: 3, fonoaudiologia: 1 }, opcionais: [], valor: 620, vigencia: 30, status: 'aguardando', criadoEm: t(-3, '10:00'), adesaoEm: t(-2, '14:00'), ativadoEm: null, inicio: null, fim: null, pagador: 'Particular' },
      { id: 'V003', paciente: 'P003', catalogo: 'K03', nome: 'Pós-alta · AVC', composicao: { medicina: 2, fisioterapia: 4, fonoaudiologia: 4 }, opcionais: [], valor: 980, vigencia: 60, status: 'ativo', criadoEm: t(-19, '09:30'), adesaoEm: t(-19, '10:00'), ativadoEm: t(-18, '08:00'), inicio: r(-18), fim: r(42), pagador: 'Particular' },
    ],
    agenda,
    formularios: [
      { id: 'F001', nome: 'Pré-consulta pós-alta', tipo: 'preconsulta', assoc: { esp: ['medicina', 'fisioterapia', 'fonoaudiologia'], linhas: ['fratura', 'ic', 'avc'] }, ativo: true, versoes: [{ v: 1, em: t(-40, '10:00'), por: 'U05', blocos: F001v1() }], rascunho: null },
      {
        id: 'F002',
        nome: 'Pesquisa de satisfação',
        tipo: 'satisfacao',
        assoc: { esp: [], linhas: [] },
        ativo: true,
        versoes: [
          {
            v: 1,
            em: t(-40, '10:00'),
            por: 'U05',
            blocos: [
              {
                id: 'b-s',
                titulo: 'Sua opinião',
                linha: null,
                perguntas: [
                  { id: 's1', tipo: 'unica', texto: 'De 0 a 10, qual nota você dá ao acompanhamento?', obrig: true, opcoes: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], naoSei: false, campos: [] },
                  { id: 's2', tipo: 'sn', texto: 'Recomendaria a clínica a outra família?', obrig: true, opcoes: [], naoSei: false, campos: [] },
                  { id: 's3', tipo: 'texto', texto: 'Comentário (opcional)', obrig: false, opcoes: [], naoSei: false, campos: [] },
                ],
              },
            ],
          },
        ],
        rascunho: null,
      },
      { id: 'F003', nome: 'Evolução médica', tipo: 'evolucao', assoc: { esp: ['medicina'], linhas: [] }, ativo: true, versoes: [{ v: 1, em: t(-40, '10:00'), por: 'U05', blocos: evoModel('medicina') }], rascunho: null },
      { id: 'F004', nome: 'Evolução de fisioterapia', tipo: 'evolucao', assoc: { esp: ['fisioterapia'], linhas: [] }, ativo: true, versoes: [{ v: 1, em: t(-40, '10:00'), por: 'U05', blocos: evoModel('fisioterapia') }], rascunho: null },
      { id: 'F005', nome: 'Evolução de fonoaudiologia', tipo: 'evolucao', assoc: { esp: ['fonoaudiologia'], linhas: [] }, ativo: true, versoes: [{ v: 1, em: t(-40, '10:00'), por: 'U05', blocos: evoModel('fonoaudiologia') }], rascunho: null },
    ],
    links: [
      { id: 'L001', token: 'pc-celina-7f3a', paciente: 'P001', ag: 'A001', modelo: 'F001', versao: 1, status: 'ativo', criadoEm: t(-1, '09:10'), criadoPor: 'U04', expira: r(6), enviadoWa: t(-1, '09:11'), respondente: null, respostas: null, respondidoEm: null, rascunho: null, revisao: null },
      { id: 'L002', token: 'pc-osvaldo-2b81', paciente: 'P002', ag: null, modelo: 'F001', versao: 1, status: 'respondido', criadoEm: t(-3, '10:30'), criadoPor: 'U04', expira: r(4), enviadoWa: t(-3, '10:31'), respondente: { tipo: 'familiar', nome: 'Paulo Reis', vinculo: 'Filho' }, respostas: respP2, respondidoEm: t(-2, '20:14'), rascunho: null, revisao: { status: 'aguardando', por: null, em: null, incorporados: [] } },
      { id: 'L003', token: 'pc-irene-c4d0', paciente: 'P003', ag: 'A002', modelo: 'F001', versao: 1, status: 'respondido', criadoEm: t(-18, '10:00'), criadoPor: 'U04', expira: r(-11), enviadoWa: t(-18, '10:01'), respondente: { tipo: 'familiar', nome: 'André Lopes', vinculo: 'Filho' }, respostas: respP3, respondidoEm: t(-17, '19:40'), rascunho: null, revisao: { status: 'revisada', por: 'U01', em: t(-15, '08:50'), incorporados: ['g01'] } },
      { id: 'L004', token: 'pc-irene-old-91aa', paciente: 'P003', ag: null, modelo: 'F001', versao: 1, status: 'ativo', criadoEm: t(-29, '10:00'), criadoPor: 'U04', expira: r(-22), enviadoWa: t(-29, '10:00'), respondente: null, respostas: null, respondidoEm: null, rascunho: null, revisao: null },
      { id: 'L005', token: 'pc-osvaldo-rev-55e2', paciente: 'P002', ag: null, modelo: 'F001', versao: 1, status: 'revogado', criadoEm: t(-4, '09:00'), criadoPor: 'U04', expira: r(3), enviadoWa: null, respondente: null, respostas: null, respondidoEm: null, rascunho: null, revisao: null, revogadoEm: t(-4, '09:05'), motivo: 'Gerado com contato errado' },
    ],
    evolucoes: [
      { id: 'E001', paciente: 'P003', ag: 'A002', esp: 'medicina', autor: 'U01', modelo: 'F003', mv: 1, status: 'finalizada', campos: { motivo: 'Primeira consulta pós-alta (texto fictício).', historia: 'Familiar relata alta há cinco dias após AVC. Texto de demonstração.', achados: 'Familiar relata dificuldade para falar e apoio para caminhar.', avaliacao: 'Registro fictício de avaliação para demonstração.', plano: 'Plano registrado pela profissional (conteúdo fictício).' }, criadoEm: t(-15, '09:05'), finalizadaEm: t(-15, '09:24'), versao: 1, assinatura: 'Assinatura simulada · modo demo', adendos: [] },
      { id: 'E002', paciente: 'P003', ag: 'A003', esp: 'fisioterapia', autor: 'U02', modelo: 'F004', mv: 1, status: 'finalizada', campos: { mobilidade: 'Deambula com apoio de familiar (relato fictício).', funcionalidade: 'Transferências com ajuda (texto de demonstração).', evolucao: 'Primeira sessão; sem comparação anterior.', meta: 'Meta registrada pela fisioterapeuta (fictícia).' }, criadoEm: t(-12, '14:05'), finalizadaEm: t(-12, '14:44'), versao: 1, assinatura: 'Assinatura simulada · modo demo', adendos: [] },
      { id: 'E003', paciente: 'P003', ag: 'A004', esp: 'fonoaudiologia', autor: 'U03', modelo: 'F005', mv: 1, status: 'finalizada', campos: { comunicacao: 'Familiar relata dificuldade de expressão (texto fictício).', alimentacao: 'Relato de engasgos ocasionais.', evolucao: 'Primeira sessão; registro de demonstração.', meta: 'Meta registrada pela fonoaudióloga (fictícia).' }, criadoEm: t(-10, '15:05'), finalizadaEm: t(-10, '15:40'), versao: 1, assinatura: 'Assinatura simulada · modo demo', adendos: [{ autor: 'U03', em: t(-9, '10:00'), texto: 'Adendo fictício: família enviou vídeo de demonstração da rotina de refeições.' }] },
    ],
    documentos: [
      { id: 'D001', tipo: 'relatorio', paciente: 'P003', autor: 'U01', titulo: 'Relatório de acompanhamento pós-alta', conteudo: docTxt('relatorio', 'Irene Lopes', 'Dra. Helena Prado', r(-14)), status: 'liberado', hist: [{ em: t(-14, '10:00'), por: 'U01', txt: 'Rascunho criado' }, { em: t(-14, '10:10'), por: 'U01', txt: 'Assinado (simulado)' }, { em: t(-14, '10:12'), por: 'U01', txt: 'Liberado' }, { em: t(-14, '10:13'), por: 'U01', txt: 'Link gerado e compartilhado no WhatsApp demo' }], links: [{ token: 'dc-irene-r7k2', status: 'ativo', em: t(-14, '10:13'), acessos: 1 }], criadoEm: t(-14, '10:00') },
      { id: 'D002', tipo: 'atestado', paciente: 'P003', autor: 'U01', titulo: 'Atestado de comparecimento', conteudo: docTxt('atestado', 'Irene Lopes', 'Dra. Helena Prado', r(-15)), status: 'liberado', hist: [{ em: t(-15, '09:30'), por: 'U01', txt: 'Rascunho criado' }, { em: t(-15, '09:31'), por: 'U01', txt: 'Assinado (simulado)' }, { em: t(-15, '09:32'), por: 'U01', txt: 'Liberado' }, { em: t(-13, '08:00'), por: 'U01', txt: 'Link revogado (enviado ao contato errado)' }], links: [{ token: 'dc-irene-x9q1', status: 'revogado', em: t(-15, '09:32'), revogadoEm: t(-13, '08:00'), acessos: 0 }], criadoEm: t(-15, '09:30') },
    ],
    cobrancas: [
      { id: 'C001', paciente: 'P001', venda: 'V001', valor: 760, venc: r(-3), status: 'pago', nn: 'ASAAS-SIM-000101', criadoEm: t(-6, '12:00'), pagoEm: t(-4, '09:00'), hist: [{ em: t(-6, '12:00'), txt: 'Boleto emitido (Asaas · Simulado)' }, { em: t(-4, '09:00'), txt: 'Pagamento confirmado (simulado)' }] },
      { id: 'C002', paciente: 'P002', venda: 'V002', valor: 620, venc: r(3), status: 'pendente', nn: 'ASAAS-SIM-000102', criadoEm: t(-2, '14:00'), pagoEm: null, hist: [{ em: t(-2, '14:00'), txt: 'Boleto emitido (Asaas · Simulado)' }] },
      { id: 'C003', paciente: 'P003', venda: 'V003', valor: 980, venc: r(-17), status: 'pago', nn: 'ASAAS-SIM-000099', criadoEm: t(-19, '10:00'), pagoEm: t(-18, '08:00'), hist: [{ em: t(-19, '10:00'), txt: 'Boleto emitido (Asaas · Simulado)' }, { em: t(-18, '08:00'), txt: 'Pagamento confirmado (simulado)' }] },
      { id: 'C004', paciente: 'P002', venda: 'V002', valor: 620, venc: r(-1), status: 'cancelado', nn: 'ASAAS-SIM-000100', criadoEm: t(-3, '10:00'), pagoEm: null, hist: [{ em: t(-3, '10:00'), txt: 'Boleto emitido (Asaas · Simulado)' }, { em: t(-2, '13:55'), txt: 'Cancelado: dados do pagador corrigidos' }] },
    ],
    repasses: [
      { id: 'R001', ag: 'A003', prof: 'U02', paciente: 'P003', valor: 50, status: 'apagar', conferido: false, criadoEm: t(-12, '14:45'), pagoEm: null },
      { id: 'R002', ag: 'A004', prof: 'U03', paciente: 'P003', valor: 55, status: 'pago', conferido: true, criadoEm: t(-10, '15:42'), pagoEm: t(-5, '17:00') },
    ],
    leads: [
      { id: 'LD004', nome: 'Álvaro Brito', idade: 80, interlocutor: 'Álvaro Brito', papel: 'Paciente', tel: '+55 31 90000-0401', email: 'alvaro.brito@example.invalid', origem: 'convenio', origemDet: 'Convênio fictício "Plano Horizonte"', etapa: 'proposta', resp: 'U04', notas: 'Recebeu alta após internação por insuficiência cardíaca. Pergunta se o plano cobre. Convênio em análise exploratória.', conv: 'W004', proposta: { catalogo: 'K02', valor: 620, enviadaEm: t(-1, '16:00'), pagador: 'Plano Horizonte (exploratório · regras pendentes)' }, paciente: null, criadoEm: t(-2, '10:15') },
      { id: 'LD005', nome: 'Benedito Campos', idade: 85, interlocutor: 'Neusa Campos', papel: 'Filha', tel: '+55 31 90000-0501', email: 'neusa.campos@example.invalid', origem: 'busca', origemDet: 'Busca online', etapa: 'novo', resp: 'U04', notas: '', conv: 'W005', proposta: null, paciente: null, criadoEm: t(0, '08:40') },
      { id: 'LD006', nome: 'Jorge Amaral', idade: 78, interlocutor: 'Sílvia Amaral', papel: 'Esposa', tel: '+55 31 90000-0601', email: 'silvia.amaral@example.invalid', origem: 'campanha', origemDet: 'Campanha "Recomeço em casa"', etapa: 'conversa', resp: 'U04', notas: 'Quer saber sobre fisioterapia após AVC.', conv: 'W006', proposta: null, paciente: null, criadoEm: t(-1, '11:00') },
      { id: 'LD007', nome: 'Teresa Gomes', idade: 88, interlocutor: 'Teresa Gomes', papel: 'Paciente', tel: '+55 31 90000-0701', email: 'teresa.gomes@example.invalid', origem: 'outro', origemDet: 'Indicação de vizinha', etapa: 'encerrado', resp: 'U04', notas: 'Optou por atendimento presencial perto de casa.', conv: null, proposta: null, paciente: null, criadoEm: t(-9, '10:00') },
    ],
    conversas: [
      { id: 'W001', contato: 'Marina Duarte', tel: '+55 31 90000-0102', paciente: 'P001', lead: null, modo: 'humano', msgs: [m('contato', 'Bom dia! A minha mãe Celina teve alta ontem e o hospital indicou vocês.', t(-6, '10:50')), m('clinica', 'Bom dia, Marina! Sou a Rosa, da Clínica Recomeço. Vou te explicar como funciona o acompanhamento.', t(-6, '10:55'), 'U04'), m('sistema', 'Pagamento do pacote confirmado (simulado).', t(-4, '09:00')), m('clinica', 'Marina, segue o link da pré-consulta da Celina: ' + linkUrl('pc-celina-7f3a'), t(-1, '09:11'), 'U04'), m('clinica', 'Lembrete: consulta médica de Celina hoje às 10:00 com Dra. Helena Prado.', t(0, '07:30'), 'U04')] },
      { id: 'W002', contato: 'Paulo Reis', tel: '+55 31 90000-0202', paciente: 'P002', lead: null, modo: 'humano', msgs: [m('contato', 'Oi, encontrei vocês pesquisando na internet. Meu pai teve alta da internação do coração.', t(-4, '14:30')), m('clinica', 'Olá, Paulo! Posso te enviar a proposta do pacote pós-alta?', t(-4, '14:40'), 'U04'), m('sistema', 'Boleto emitido (Asaas · Simulado) · vencimento ' + fd(r(3)), t(-2, '14:00')), m('contato', 'Respondi o questionário ontem à noite.', t(-1, '08:00'))] },
      { id: 'W003', contato: 'André Lopes', tel: '+55 31 90000-0302', paciente: 'P003', lead: null, modo: 'humano', msgs: [m('clinica', 'André, o relatório da Irene está disponível no link individual.', t(-14, '10:13'), 'U01'), m('clinica', 'Confirmando a sessão de fonoaudiologia em ' + fd(r(2)) + ' às 11:00.', t(-1, '17:55'), 'U04'), m('contato', 'Confirmado, obrigado!', t(-1, '18:00'))] },
      { id: 'W004', contato: 'Álvaro Brito', tel: '+55 31 90000-0401', paciente: null, lead: 'LD004', modo: 'humano', msgs: [m('contato', 'Boa tarde. Sou do Plano Horizonte e recebi o contato de vocês. Tive alta faz uma semana.', t(-2, '10:15')), m('bot', 'Olá! Sou o assistente de demonstração da Clínica Recomeço. Posso ajudar a entender o acompanhamento pós-alta ou agendar um horário.', t(-2, '10:15')), m('clinica', 'Seu Álvaro, aqui é a Rosa. O convênio ainda está em avaliação conosco; posso enviar a proposta particular enquanto isso?', t(-2, '10:40'), 'U04'), m('contato', 'Pode mandar sim.', t(-2, '11:02')), m('clinica', 'Proposta enviada: Pós-alta · Insuficiência cardíaca, R$ 620 (valor ilustrativo).', t(-1, '16:00'), 'U04')] },
      { id: 'W005', contato: 'Neusa Campos', tel: '+55 31 90000-0501', paciente: null, lead: 'LD005', modo: 'assistente', msgs: [m('contato', 'Olá, meu pai Benedito saiu do hospital. Vocês atendem por vídeo?', t(0, '08:40')), m('bot', 'Olá, Neusa! Atendemos por videochamada. Quer que eu ajude a agendar uma avaliação?', t(0, '08:40'))] },
      { id: 'W006', contato: 'Sílvia Amaral', tel: '+55 31 90000-0601', paciente: null, lead: 'LD006', modo: 'humano', msgs: [m('contato', 'Vi o anúncio sobre recuperação em casa. Meu marido teve AVC.', t(-1, '11:00')), m('clinica', 'Oi, Sílvia! Pode me contar há quanto tempo foi a alta?', t(-1, '11:20'), 'U04')] },
    ],
    pesquisas: [
      { id: 'Q001', token: 'ps-irene-5k3m', paciente: 'P003', modelo: 'F002', versao: 1, status: 'respondida', enviadaEm: t(-6, '10:00'), respondidaEm: t(-5, '19:30'), respondente: 'André Lopes', respostas: { s1: '9', s2: 'Sim', s3: 'Equipe muito atenciosa (comentário fictício).' } },
    ],
    candidatos: [
      { id: 'CD01', nome: 'Rafael Moura', esp: 'fisioterapia', etapa: 'entrevista', email: 'rafael.moura@example.invalid', notas: 'Entrevista marcada (fictícia).', em: t(-3, '10:00') },
      { id: 'CD02', nome: 'Júlia Sampaio', esp: 'fonoaudiologia', etapa: 'interessado', email: 'julia.sampaio@example.invalid', notas: '', em: t(-1, '15:00') },
    ],
    config: {
      ativacao: 'pagamento',
      vencDias: 3,
      linkDias: 7,
      cobrancaLogin: false,
      saas: true,
      msgs: {
        confirmacao: 'Olá, {contato}! Agendamento confirmado: {servico} de {paciente} em {data} às {hora} com {profissional}.',
        lembrete: 'Lembrete: {servico} de {paciente} em {data} às {hora}. Link da sala: {sala}',
        preconsulta: 'Olá, {contato}! Antes da consulta, responda a pré-consulta de {paciente}: {link}',
        documento: '{contato}, o documento "{documento}" de {paciente} está disponível: {link}',
        pesquisa: '{contato}, conte como foi o acompanhamento de {paciente}: {link}',
      },
      integ: [
        { id: 'wa', nome: 'WhatsApp', estado: 'Simulado' },
        { id: 'meet', nome: 'Google Meet', estado: 'Simulado' },
        { id: 'asaas', nome: 'Asaas', estado: 'Simulado' },
        { id: 'assin', nome: 'Assinatura de documentos', estado: 'Simulado' },
        { id: 'ia', nome: 'Transcrição e resumo por IA', estado: 'Simulado' },
      ],
    },
    audit: [
      { id: 1, em: t(-15, '08:50'), por: 'U01', acao: 'Pré-consulta revisada', det: 'L003 · Irene Lopes · 1 campo incorporado' },
      { id: 2, em: t(-12, '14:44'), por: 'U02', acao: 'Evolução finalizada', det: 'E002 · Irene Lopes · Fisioterapia' },
      { id: 3, em: t(-14, '10:12'), por: 'U01', acao: 'Documento liberado', det: 'D001 · Relatório · Irene Lopes' },
      { id: 4, em: t(-4, '09:00'), por: 'U04', acao: 'Baixa financeira', det: 'C001 · R$ 760,00 · Celina Duarte' },
      { id: 5, em: t(-5, '17:00'), por: 'U04', acao: 'Repasse quitado', det: 'R002 · Clara Torres · R$ 55,00' },
    ],
    saas: {
      clinica: 'CL2',
      clinicas: [
        { id: 'CL1', nome: 'Clínica Recomeço | Pós-Alta', cor: '#1d4ed8', plano: 'Clínica própria (sem cobrança por login)', valor: 0, assinatura: 'Ativa · simulada', cobrancas: [], propria: true },
        {
          id: 'CL2',
          nome: 'Clínica Vida Plena',
          cor: '#7c3aed',
          plano: 'Essencial',
          valor: 390,
          assinatura: 'Ativa · simulada',
          cobrancas: [
            { em: t(-30, '08:00'), valor: 390, status: 'pago' },
            { em: t(0, '08:00'), valor: 390, status: 'pendente' },
          ],
          usuarios: [
            { nome: 'Dra. Sônia Ferraz', papel: 'Médica' },
            { nome: 'Caio Mendes', papel: 'Fisioterapeuta' },
            { nome: 'Luana Prates', papel: 'Gestora' },
          ],
          pacientes: [
            { id: 'VP-P001', nome: 'Joaquim Pereira', linha: 'ic' },
            { id: 'VP-P002', nome: 'Dalva Ramos', linha: 'fratura' },
          ],
          prontuarios: [{ pac: 'VP-P001', txt: 'Evolução fictícia da Clínica Vida Plena' }],
          links: [{ token: 'vp-pc-a1b2', pac: 'VP-P001', status: 'ativo' }],
          indic: { consultas: 12, pacotes: 4 },
        },
      ],
      crm: [
        { id: 'B01', nome: 'Instituto Reabilita Sul', contato: 'contato@reabilita.example.invalid', etapa: 'demonstracao', valor: 390 },
        { id: 'B02', nome: 'Casa de Cuidado Aurora', contato: 'aurora@example.invalid', etapa: 'lead', valor: 290 },
        { id: 'B03', nome: 'Clínica Vida Plena', contato: 'luana@vidaplena.example.invalid', etapa: 'assinante', valor: 390 },
      ],
    },
    ui: { user: 'U05', logged: false },
  };
  return S;
}
