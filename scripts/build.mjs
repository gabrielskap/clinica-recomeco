// Gera index.html a partir de src/ (CSS + JS concatenados num único arquivo).
// Uso:
//   node scripts/build.mjs          -> regenera index.html
//   node scripts/build.mjs --check  -> falha se index.html estiver desatualizado ou o JS não compilar
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = f => readFileSync(join(root, 'src', f), 'utf8');

export const JS_FILES = ['02-core.js', '03-shell.js', '04-views-a.js', '05-views-b.js', '06-views-c.js'];

export function buildHtml() {
  const css = src('01.css');
  const js = JS_FILES.map(src).join('\n');
  // Valida a sintaxe do bundle antes de gravar.
  new vm.Script(js, { filename: 'bundle.js' });
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Clínica Recomeço | Pós-Alta</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
<div id="app"><p style="padding:24px">Carregando a demonstração da Clínica Recomeço…</p></div>
<div id="ov" class="ov" hidden></div><aside id="drawer" class="drawer" hidden aria-label="Roteiro da demonstração"></aside>
<div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
<script>
${js}
</script></body></html>`;
}

const out = join(root, 'index.html');
const html = buildHtml();

if (process.argv.includes('--check')) {
  const current = readFileSync(out, 'utf8').replace(/\r\n/g, '\n');
  if (current !== html) {
    console.error('index.html está desatualizado em relação a src/. Rode: npm run build');
    process.exit(1);
  }
  console.log(`index.html em dia (${html.length} caracteres), JS válido.`);
} else {
  writeFileSync(out, html, 'utf8');
  console.log(`index.html gerado (${html.length} caracteres).`);
}
