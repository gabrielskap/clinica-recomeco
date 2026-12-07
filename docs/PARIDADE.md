# Paridade com o protótipo anterior

Correspondência entre o protótipo em HTML único (commit `730674e`) e a versão React. Todas as telas e modais foram portados. Os seis cenários do roteiro (A–F) têm testes ponta a ponta em `e2e/roteiro.spec.ts`; os itens de verificação visual (como o isolamento no SaaS) foram conferidos manualmente.

## Telas (22)
| Antigo | Novo |
| --- | --- |
| `V.login` | `#/login` · `features/login/LoginPage.tsx` |
| `V.painel` | `#/painel` · `features/painel/PainelPage.tsx` |
| `V.captacao` | `#/captacao` (abas conversas, funil, pesquisas) · `features/captacao/CaptacaoPage.tsx` |
| `V.pacientes` | `#/pacientes` · `features/pacientes/PacientesPage.tsx` |
| `V.paciente` | `#/pacientes/:id` (abas resumo, pacotes, agenda, pré-consultas, financeiro, documentos) |
| `V.preconsultas` | `#/preconsultas` |
| `V.agenda` | `#/agenda` (dia/semana, filtros na URL) |
| `V.sala` | `#/agenda/sala/:id` (sala, gravação, IA, pré-consulta, evolução) |
| `V.prontuarios` | `#/prontuarios` |
| `V.prontuario` | `#/prontuarios/:id` (linha do tempo, anamnese, evoluções, plano, anexos, documentos) |
| `V.documentos` | `#/documentos` |
| `V.doc` | `#/documentos/:id` |
| `V.pacotes` | `#/pacotes` (vendidos, catálogo) |
| `V.formularios` | `#/formularios` |
| `V.form` | `#/formularios/:id` (editor de blocos, versões, prévia) |
| `V.financeiro` | `#/financeiro` (receber, repasses, resumo, convênios, regras) |
| `V.parceiros` | `#/parceiros` (equipe, recrutamento, disponibilidade) |
| `V.admin` | `#/admin` (perfis, usuários, serviços, mensagens, integrações) |
| `V.auditoria` | `#/auditoria` |
| `V.ext` | `#/l/:token` (pré-consulta, documento, sala, pesquisa, expirado/revogado) |
| `V.portal` | `#/portal` |
| `V.saas` | `#/saas` (assinaturas, ambiente da clínica, CRM B2B) |

## Modais (23)
| Antigo | Novo (`registerModal`) |
| --- | --- |
| `confirm` | `confirmAction()` · `components/ui/Dialog.tsx` |
| `lead`, `proposta`, `converter`, `pesq` | `features/captacao/captacaoModals.tsx` |
| `pac`, `venda`, `contrato` | `features/pacientes/pacModals.tsx` |
| `novoAg`, `agDet` | `features/agenda/agendaModals.tsx` |
| `link`, `linkOk` | `features/shared/LinksTable.tsx` |
| `obj` | `features/clinico/ProntuarioPage.tsx` |
| `docExp` | `features/clinico/DocumentoPage.tsx` |
| `cat` | `features/pacotes/PacotesPage.tsx` |
| `prev`, `erros` | `features/formularios/FormularioPage.tsx` |
| `par`, `cand` | `features/parceiros/ParceirosPage.tsx` |
| `perf`, `user`, `vinc`, `sv` | `features/admin/AdminPage.tsx` |
| `clin`, `b2b` | `features/saas/SaasPage.tsx` |

## Mudanças de comportamento
- O kanban (funil, recrutamento, CRM B2B) troca as setas ← → pelo menu "Mover para…", acessível por teclado.
- Abas e filtros ficam na URL; as rotas usam `#/` em vez de `#nome-id`.
- A geração da transcrição por IA tem uma latência simulada (cerca de 1 s), com indicação de carregamento.
