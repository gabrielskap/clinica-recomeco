css=open('src/01.css').read()
js='\n'.join(open('src/'+f).read() for f in ['02-core.js','03-shell.js','04-views-a.js','05-views-b.js','06-views-c.js'])
open('/tmp/all.js','w').write(js)
html=f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Clínica Recomeço | Pós-Alta</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
<div id="app"><p style="padding:24px">Carregando a demonstração da Clínica Recomeço…</p></div>
<div id="ov" class="ov" hidden></div><aside id="drawer" class="drawer" hidden aria-label="Roteiro da demonstração"></aside>
<div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
<script>
{js}
</script></body></html>'''
open('index.html','w').write(html)
print(len(html))
