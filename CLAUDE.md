# Clínica Recomeço — notas para o Claude

- Protótipo estático, sem dependências; todos os dados são sintéticos e as integrações (WhatsApp, Meet, Asaas, IA) são simuladas. Não adicione chamadas a APIs reais.
- Edite somente `src/`. `index.html` é gerado: depois de mudar `src/`, rode `npm run build` e faça commit dos dois juntos.
- `npm run check` precisa passar (o CI roda o mesmo). Servidor local: `npm run dev` (porta 5180; launch.json "recomeco").
- Os módulos em `src/` compartilham escopo global (concatenados nesta ordem: 02-core, 03-shell, 04/05/06-views). Telas ficam em `V`, ações de clique em `A`, de mudança em `C`, modais em `M`; o estado persistido `S` fica no localStorage (`recomeco_posalta_demo_v1`).
- Textos e UI em português do Brasil.
