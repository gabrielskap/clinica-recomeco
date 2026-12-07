# Clínica Recomeço | Pós-Alta — protótipo navegável

Protótipo funcional (dados 100% sintéticos) de uma clínica online de acompanhamento pós-alta de pessoas idosas: insuficiência cardíaca, fratura de fêmur e pós-AVC.

**Ambiente de demonstração.** WhatsApp, autoagendamento, Google Meet, gravação, transcrição, resumo por IA, assinatura e Asaas são simulados localmente. Nenhuma API externa, credencial, cobrança ou assinatura válida.

## Como usar
Abra `index.html` no navegador, rode `npm run dev` (http://localhost:5180) ou acesse a versão publicada no GitHub Pages.
Login: e-mail de um usuário fictício (ex.: `helena.prado@example.invalid`) + código `DEMO`, ou use o acesso rápido por perfil.
Clique em **Roteiro da demonstração** para seguir os cenários A–F.
Estado salvo no `localStorage`; **Restaurar demo** volta à base inicial.

## Desenvolvimento
Requer apenas Node.js 18+ (sem dependências para instalar).

| Comando | O que faz |
| --- | --- |
| `npm run build` | Regenera `index.html` a partir de `src/` |
| `npm run check` | Falha se `index.html` estiver desatualizado ou se o JS tiver erro de sintaxe |
| `npm run dev` | Servidor local em http://localhost:5180 |

Fluxo: edite os arquivos em `src/`, rode `npm run build` e faça commit **dos fontes e do `index.html`** juntos. O CI (`.github/workflows/pages.yml`) roda `npm run check` em todo push/PR e publica no GitHub Pages a cada push na `main`.

## Estrutura
- `index.html` — app completo em um arquivo (gerado, não editar à mão)
- `src/01.css` — estilos
- `src/02-core.js` — utilitários, dados sintéticos e estado
- `src/03-shell.js` — rotas, perfis, login, modais, roteiro
- `src/04`–`06-views-*.js` — telas dos módulos
- `scripts/build.mjs` — build/verificação; `scripts/serve.mjs` — servidor local

## Publicação (GitHub Pages)
Uma vez só: em **Settings → Pages → Build and deployment**, escolha **Source: GitHub Actions**. Depois disso cada push na `main` publica automaticamente.
