# Clínica Recomeço — notas para o Claude

- Protótipo de alta fidelidade em React 19 + Vite + TypeScript + Tailwind 4. **Dados fictícios**; integrações (WhatsApp, Meet, Asaas, IA, assinatura) são simuladas. Não adicione chamadas a APIs reais nem dados pessoais reais.
- Antes de concluir: `npm run lint`, `npm run typecheck`, `npm test` e, se mexer em telas, `npm run test:e2e` (axe + roteiro). Servidor: `npm run dev` (porta 5180; launch.json "recomeco").
- Regras de negócio ficam em `src/domain/` como funções puras que recebem o estado `s` (com testes em `domain.test.ts`). As telas não reimplementam regras.
- Para mudar o estado use `act((draft) => …)` de `@/store`. Não use um objeto do rascunho do immer fora do `act`: guarde só IDs ou valores primitivos.
- Modais: registre com `registerModal('nome', Componente)` e abra com `openModal('nome', dados)`. O módulo precisa ser importado em `src/features/registry.ts`.
- Acessibilidade (WCAG 2.2 AA) é requisito:
  - use `<Field>` para rótulos, dicas e erros (não passe `id` ao controle, passe ao `Field`);
  - use `<StatusBadge>` para situações (texto + cor);
  - use `PageHeader` (H1 único, recebe o foco na troca de rota);
  - botões só de ícone usam `IconButton` com `label`;
  - o texto visível deve fazer parte do nome acessível.
- Abas e filtros ficam na URL (`?aba=`, `?pac=`…), para o roteiro poder abrir telas já filtradas. Os IDs da base (P001, A001, L001…) são usados pelo roteiro em `src/features/roteiro/DemoScript.tsx`; mantenha-os.
- Textos e interface em português do Brasil. Visual: fundo branco, azul clínico, tokens em `src/styles/index.css`.
