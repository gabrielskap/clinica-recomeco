# Clínica Recomeço | Pós-Alta — protótipo navegável

Protótipo funcional (dados 100% sintéticos) de uma clínica online de acompanhamento pós-alta de pessoas idosas: insuficiência cardíaca, fratura de fêmur e pós-AVC.

**Ambiente de demonstração.** WhatsApp, autoagendamento, Google Meet, gravação, transcrição, resumo por IA, assinatura e Asaas são simulados localmente. Nenhuma API externa, credencial, cobrança ou assinatura válida.

## Como usar
Abra `index.html` no navegador (ou publique via GitHub Pages).
Login: e-mail de um usuário fictício (ex.: `helena.prado@example.invalid`) + código `DEMO`, ou use o acesso rápido por perfil.
Clique em **Roteiro da demonstração** para seguir os cenários A–F.
Estado salvo no `localStorage`; **Restaurar demo** volta à base inicial.

## Estrutura
- `index.html` — app completo em um arquivo (gerado)
- `src/` — fontes: `01.css`, `02-core.js` (dados e estado), `03-shell.js` (rotas, perfis, login, roteiro), `04`–`06` (módulos)
- Para regenerar: `python3 src/build.py`
