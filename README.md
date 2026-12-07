# Clínica Recomeço | Pós-Alta — protótipo de alta fidelidade

Protótipo funcional, com **dados 100% fictícios**, de uma clínica online de acompanhamento pós-alta de pessoas idosas (insuficiência cardíaca, fratura de fêmur e pós-AVC).

**Ambiente de demonstração.** WhatsApp, autoagendamento, Google Meet, gravação, transcrição e resumo por IA, assinatura e Asaas são simulados no próprio navegador. Nenhuma API externa, credencial, cobrança ou assinatura válida.

## Como usar
- `npm install` e depois `npm run dev`: abre em http://localhost:5180
- Entre com o acesso rápido por perfil, ou com o e-mail de um usuário fictício (ex.: `helena.prado@example.invalid`) e o código `DEMO`.
- Clique em **Roteiro da demonstração** para seguir os cenários A–F. Cada passo troca o perfil e abre a tela certa.
- O estado fica salvo no `localStorage` (chave `recomeco_posalta_demo_v2`). **Restaurar demonstração** (ícone ↺ no topo) volta à base inicial.

## Tecnologia
React 19, Vite 6, TypeScript, Tailwind CSS 4, Radix UI (modais, abas e menus acessíveis), React Router 7 (rotas com `#`, compatíveis com GitHub Pages), Zustand + Immer (estado persistido), lucide-react (ícones) e a fonte Atkinson Hyperlegible, hospedada no próprio projeto.

## Docker

Ative o modo de contêineres Linux do Docker e execute os comandos abaixo na raiz do projeto.

```sh
docker build -t clinica-recomeco .
docker run --rm -p 127.0.0.1:8080:8080 clinica-recomeco
```

Abra [http://localhost:8080](http://localhost:8080). O build usa o Node.js 22, como no CI. O contêiner final serve os arquivos estáticos na porta 8080 com o NGINX executando como usuário não privilegiado. Os dados da demonstração ficam no navegador.

## Comandos
| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (porta 5180) |
| `npm run build` | Verifica os tipos e gera `dist/` |
| `npm run preview` | Serve o build em http://localhost:5181 |
| `npm run lint` | ESLint com as regras de acessibilidade `jsx-a11y` |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Testes das regras de negócio (Vitest) |
| `npm run test:e2e` | Roteiro A, B, D e F, teclado e axe em todas as telas (Playwright). Na primeira vez: `npx playwright install chromium` |

## Design e acessibilidade
- **Visual:** fundo branco e azul clínico (`#1D4ED8`). Os tokens ficam em [src/styles/index.css](src/styles/index.css) e o catálogo visual em `#/_componentes` (só em desenvolvimento).
- **Meta:** WCAG 2.2 AA. A navegação tem link "Pular para o conteúdo", o foco vai para o título a cada troca de tela e o título da aba muda. Modais prendem o foco e o devolvem a quem abriu.
- **Formulários:** rótulos sempre visíveis, erros ligados aos campos e resumo de erros com links para cada campo.
- **Tabelas e quadros:** tabelas viram cartões no celular e o kanban tem o menu "Mover para…", operável pelo teclado. Nenhuma informação depende só de cor.
- **Família:** o portal e os links externos usam texto de 18px.
- **Testes:** o axe roda em todas as rotas, em desktop e celular, e falha com violações sérias ou críticas.

## Estrutura
```
src/
  data/        tipos, constantes e base sintética (seed)
  domain/      regras puras: agenda, vendas, clínico, permissões (com testes)
  store/       estado persistido (Zustand + Immer) e estado de interface
  components/  ui/ (sistema de design) e layout/
  features/    telas e modais por módulo
  app/         rotas, guardas de permissão e estrutura do app
e2e/           testes Playwright + axe
```

## Publicação (GitHub Pages)
O CI ([.github/workflows/pages.yml](.github/workflows/pages.yml)) roda lint, tipos, testes, build e e2e. A cada push na `main` ele publica `dist/`. Antes do primeiro deploy, ative uma única vez: **Settings → Pages → Source: GitHub Actions**.

O protótipo anterior (HTML único) segue disponível no histórico do git. A correspondência entre as telas antigas e as novas está em [docs/PARIDADE.md](docs/PARIDADE.md).
