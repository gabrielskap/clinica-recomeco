// ===== Shell, roteamento, ações, modais, roteiro =====
const A={};// ações por clique
const C={};// ações por mudança
const M={};// modais
const V={};// telas
let CONFIRM_FN=null;
function route(){const h=(location.hash||'').slice(1);if(!h)return{v:'painel',p:null};const i=h.indexOf('-');return i<0?{v:h,p:null}:{v:h.slice(0,i),p:h.slice(i+1)}}
function go(h){if(location.hash==='#'+h)render();else location.hash=h;window.scrollTo(0,0)}
function done(){save();render()}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,4200)}
function openM(k,d={},extra={}){UI.modal=Object.assign({k,d,err:[]},extra);renderModal()}
function closeM(){UI.modal=null;renderModal()}
function confirmBox(titulo,msg,fn,danger){CONFIRM_FN=fn;openM('confirm',{},{titulo,msg,danger})}
M.confirm=m=>`<h2>${esc(m.titulo)}</h2><p>${m.msg}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-a="closeM">Voltar</button><button class="btn ${m.danger?'d':'p'}" data-a="confirmYes" id="confirm-yes">Confirmar</button></div>`;
A.confirmYes=()=>{const f=CONFIRM_FN;CONFIRM_FN=null;closeM();f&&f()};
A.closeM=()=>closeM();
function renderModal(){const ov=document.getElementById('ov');if(!UI.modal){ov.hidden=true;ov.innerHTML='';return}const fn=M[UI.modal.k];const html=fn?fn(UI.modal):'';ov.innerHTML=`<div class="mod ${UI.modal.wide?'w':''}" role="dialog" aria-modal="true">${UI.modal.err&&UI.modal.err.length?`<div class="err" role="alert"><b>Corrija para continuar:</b><ul style="margin:4px 0 0 18px;padding:0">${UI.modal.err.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:''}${html}</div>`;ov.hidden=false;const f=ov.querySelector('[autofocus]')||ov.querySelector('input,select,textarea,button');if(f&&!ov.contains(document.activeElement))f.focus()}
const md=k=>UI.modal&&UI.modal.d[k];
function inp(name,label,o={}){const v=o.value!==undefined?o.value:(md(name)??'');const req=o.req?' <span class="req">*</span>':'';const inv=UI.modal&&UI.modal.bad&&UI.modal.bad.includes(name)?' aria-invalid="true"':'';
 if(o.type==='select')return `<label class="f" for="m-${name}">${label}${req}</label><select class="i" id="m-${name}" name="${name}" ${o.rr?'data-rr="1"':''}${inv}>${o.opts.map(x=>`<option value="${esc(x[0])}" ${String(x[0])===String(v)?'selected':''}>${esc(x[1])}</option>`).join('')}</select>`;
 if(o.type==='textarea')return `<label class="f" for="m-${name}">${label}${req}</label><textarea class="i" id="m-${name}" name="${name}"${inv} ${o.rows?`rows="${o.rows}"`:''}>${esc(v)}</textarea>`;
 return `<label class="f" for="m-${name}">${label}${req}</label><input class="i" id="m-${name}" name="${name}" type="${o.type||'text'}" value="${esc(v)}" ${o.rr?'data-rr="1"':''} ${o.min!=null?`min="${o.min}"`:''} ${o.step?`step="${o.step}"`:''}${inv}>`}
function chip(st){const map={ativo:'ok',pago:'ok',concluido:'ok',respondido:'info',revisada:'ok',finalizada:'ok',liberado:'ok',confirmado:'info',agendado:'',atendimento:'acc',pendente:'warn',aguardando:'warn',apagar:'warn',vencido:'bad',cancelado:'bad',revogado:'bad',expirado:'bad',falta:'bad',rascunho:'warn',assinado:'info',proposta:'info',encerrado:'',respondida:'ok',enviada:'info',inativo:'bad',convertido:'ok'};const lab={...AGST,...VST,apagar:'A pagar',pago:'Pago',pendente:'Pendente',vencido:'Vencido',respondido:'Respondido',revisada:'Revisada',expirado:'Expirado',revogado:'Revogado',finalizada:'Finalizada',rascunho:'Rascunho',assinado:'Assinado',liberado:'Liberado',respondida:'Respondida',enviada:'Enviada',inativo:'Inativo',convertido:'Convertido',aguardandoRev:'Aguardando revisão'}[st]||st;return `<span class="chip ${map[st]||''}">${esc(lab)}</span>`}
const NAV=[
 ['Operação'],['painel','Painel','painel','M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'],['captacao','Captação e WhatsApp','captacao','M4 5h16v11H8l-4 4z'],['pacientes','Pacientes','pacientes','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c0-4 4-6 8-6s8 2 8 6'],['agenda','Agenda','agenda','M4 6h16v14H4zM4 10h16M8 3v5M16 3v5'],
 ['Clínico'],['prontuarios','Prontuários','clinico','M6 3h9l4 4v14H6zM9 12h7M9 16h7'],['documentos','Documentos','clinico','M7 3h7l4 4v14H7zM10 13h5'],
 ['Gestão'],['pacotes','Pacotes e catálogo','pacotes','M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10'],['formularios','Formulários','formularios','M5 4h14v16H5zM8 8h8M8 12h8M8 16h5'],['financeiro','Financeiro','financeiro','M3 6h18v12H3zM3 10h18M7 15h3'],['parceiros','Parceiros e RH','parceiros','M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6M2 20c0-3 3-5 6-5s6 2 6 5M16 15c3 0 6 2 6 5'],['admin','Administração','admin','M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-2V4h-4v2l-2 2-2-1-2 4 2 1v0l-2 1 2 4 2-1 2 2v2h4v-2l2-2 2 1 2-4z'],['auditoria','Histórico de ações','auditoria','M12 7v5l3 3M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z']];
const ico=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const LOGO=`<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0e5560"/><path d="M8 18c3 0 4-7 7-7s3 10 6 10 2-6 4-6" fill="none" stroke="#f0a202" stroke-width="2.6" stroke-linecap="round"/></svg>`;
function header(ext){
 const users=S.usuarios.filter(u=>u.status==='ativo');
 return `<header class="top">${ext?'':`<button class="btn s menu-btn" data-a="menu" aria-label="Abrir menu">☰ Menu</button>`}<div class="brand">${LOGO}<span>Clínica Recomeço | Pós-Alta</span></div><span class="demo">Ambiente de demonstração</span>
 <span class="mute sm today-lbl" title="Data-base da demonstração, persistida no primeiro acesso">Hoje: ${fdw(today())}</span><span class="sp"></span>
 <label class="sr" for="perfil-sel">Perfil</label><select id="perfil-sel" data-c="perfil" aria-label="Trocar perfil">${users.map(u=>`<option value="${u.id}" ${u.id===S.ui.user?'selected':''}>${esc(u.nome)} · ${esc((byId(S.perfis,u.perfil)||{}).nome||u.perfil)}</option>`).join('')}</select>
 <button class="btn a" data-a="drawer" id="btn-roteiro">Roteiro da demonstração</button><button class="btn s g" data-a="reset">Restaurar demo</button>${ext?'':`<button class="btn s" data-a="logout">Sair</button>`}</header>`}
function render(){
 const r=route();const app=document.getElementById('app');
 if(r.v!=='l'&&!S.ui.logged){app.innerHTML=V.login();after();return}
 if(r.v==='login'&&S.ui.logged){location.replace('#painel');return}
 if(r.v==='l'){app.innerHTML=header(true)+V.ext(r.p);after();return}
 const u=me();
 if(u.perfil==='familiar'&&r.v!=='portal'){location.replace('#portal');return}
 if(u.perfil==='saas'&&r.v!=='saas'){location.replace('#saas');return}
 if(u.perfil!=='saas'&&r.v==='saas'&&!S.config.saas){location.replace('#painel');return}
 if(['portal','saas'].includes(r.v)){app.innerHTML=header(true)+`<main style="margin:0 auto">${V[r.v](r.p)}</main>`;after();return}
 const nav=NAV.map(n=>{if(n.length===1)return `<div class="grp">${n[0]}</div>`;if(!can(n[2]))return '';const on=r.v===n[0]||(VIEWNAV[r.v]===n[0]);return `<a href="#${n[0]}" class="${on?'on':''}">${ico(n[3])}<span>${n[1]}</span></a>`}).join('').replace(/<div class="grp">[^<]*<\/div>(?=<div|$)/g,'');
 let body;const fn=V[r.v];const mod=VIEWMOD[r.v];
 if(!fn)body=`<div class="empty"><h2>Página não encontrada</h2><p>O endereço #${esc(r.v)} não existe no protótipo.</p><a class="btn p" href="#painel">Ir para o painel</a></div>`;
 else if(mod&&!can(mod))body=`<div class="empty"><h2>Acesso não permitido para este perfil</h2><p>O perfil <b>${esc(perfil().nome)}</b> não visualiza o módulo “${esc(MODS[mod])}”. A gestora pode alterar isso em Administração › Perfis e permissões.</p><a class="btn p" href="#painel">Voltar ao painel</a></div>`;
 else body=fn(r.p);
 app.innerHTML=header()+`<div class="shell"><nav class="side ${UI.menu?'open':''}" aria-label="Navegação principal"><div class="who"><b>${esc(u.nome)}</b><br>${esc(perfil().nome)}</div>${nav}${S.config.saas&&u.perfil==='gestora'?`<div class="grp">Opcional</div><a href="#saas" data-a="toSaas">${ico('M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18')}<span>Visão futura · SaaS</span></a>`:''}</nav><main id="main">${body}</main></div>`;
 after();
}
const VIEWMOD={painel:'painel',captacao:'captacao',pacientes:'pacientes',paciente:'pacientes',agenda:'agenda',sala:'agenda',prontuarios:'clinico',prontuario:'clinico',documentos:'clinico',doc:'clinico',pacotes:'pacotes',formularios:'formularios',form:'formularios',financeiro:'financeiro',parceiros:'parceiros',admin:'admin',auditoria:'auditoria'};
const VIEWNAV={paciente:'pacientes',prontuario:'prontuarios',doc:'documentos',form:'formularios',sala:'agenda'};
function after(){renderModal();const d=document.getElementById('drawer');if(UI.drawer){d.hidden=false;d.innerHTML=roteiro()}else{d.hidden=true;d.innerHTML=''}}
A.menu=()=>{UI.menu=!UI.menu;render()};
A.drawer=()=>{UI.drawer=!UI.drawer;after()};
A.toSaas=()=>{S.ui.user='U07';save()};
C.perfil=el=>{S.ui.user=el.value;UI.menu=false;save();const u=me();toast('Perfil ativo: '+u.nome+' · '+perfil().nome);if(u.perfil==='familiar')go('portal');else if(u.perfil==='saas')go('saas');else{const r=route();if(r.v==='l'||r.v==='portal'||r.v==='saas'||(VIEWMOD[r.v]&&!can(VIEWMOD[r.v])))go('painel');else render()}};
A.reset=()=>confirmBox('Restaurar a demonstração?','Todos os registros voltam ao estado inicial, com nova data-base igual a hoje. Esta ação não pode ser desfeita.',()=>{try{localStorage.removeItem(KEY)}catch(e){}MEM=null;seed();UI.tab={};UI.f={};UI.sel={};UI.agDate=null;UI.drawer=false;go('login');toast('Demonstração restaurada para a base inicial.')},true);
A.tab=d=>{UI.tab[d.g]=d.t;render()};
A.go=d=>{if(d.u){S.ui.user=d.u;S.ui.logged=true;save()}if(d.g&&d.t)UI.tab[d.g]=d.t;if(d.fk){UI.f[d.fk]=d.fv}go(d.h)};
A.copy=d=>{const txt=d.txt;const ok=()=>toast('Link copiado: '+txt);try{navigator.clipboard.writeText(txt).then(ok,()=>toast('Copie manualmente: '+txt))}catch(e){toast('Copie manualmente: '+txt)}};
function tabs(g,list,def){const cur=UI.tab[g]||def||list[0][0];return{cur,html:`<div class="tabs" role="tablist">${list.map(t=>`<button role="tab" aria-selected="${t[0]===cur}" class="${t[0]===cur?'on':''}" data-a="tab" data-g="${g}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>`}}
function crumb(items){return `<div class="crumb">${items.map(i=>i[1]?`<a href="#${i[1]}">${esc(i[0])}</a>`:esc(i[0])).join(' › ')}</div>`}
function goBtn(label,u,h,cls='s',extra=''){return `<button class="btn ${cls}" data-a="go" data-u="${u||''}" data-h="${h}" ${extra}>${label}</button>`}

// ---------- Roteiro clicável ----------
function roteiro(){
 const L1=byId(S.links,'L001');const A1=byId(S.agenda,'A001');
 const evo=(p,e)=>S.evolucoes.some(x=>x.paciente===p&&x.esp===e&&x.status==='finalizada');
 const agP1=e=>S.agenda.filter(a=>a.paciente==='P001'&&a.esp===e);
 const docP1=S.documentos.find(d=>d.paciente==='P001'&&d.status==='liberado'&&d.links.some(l=>l.status==='ativo'));
 const ld=byId(S.leads,'LD004');const c2=byId(S.cobrancas,'C002');const v2=byId(S.vendas,'V002');
 const steps=[
 {k:'A',t:'Pré-consulta respondida pela família',items:[
  ['Abrir pacote e agendamento de Celina (Operações)',goBtn('Ir','U04','paciente-P001','s','data-g="pac" data-t="pacotes"'),true],
  ['Abrir o link como Marina (familiar)',goBtn('Abrir link','U06','l-'+L1.token),linkSt(L1)!=='ativo'||!!L1.rascunho],
  ['Preencher e enviar o questionário',goBtn('Continuar','U06','l-'+L1.token),L1.status==='respondido'],
  ['Revisar como médica e incorporar campos',goBtn('Revisar','U01','prontuario-P001','s','data-g="pront" data-t="pre"'),L1.revisao&&L1.revisao.status==='revisada']]},
 {k:'B',t:'Consulta médica, gravação, evolução e relatório',items:[
  ['Abrir a consulta de Celina e confirmar presença',goBtn('Abrir sala','U01','sala-A001'),A1.sala.presenca],
  ['Simular autorização e gravação',goBtn('Sala','U01','sala-A001'),A1.sala.grav.st==='encerrada'],
  ['Encerrar: sessão passa de reservada a concluída',goBtn('Sala','U01','sala-A001'),A1.status==='concluido'],
  ['Revisar transcrição/resumo e inserir no prontuário',goBtn('Sala','U01','sala-A001'),A1.ia.etapa==='inserido'],
  ['Finalizar a evolução médica',goBtn('Sala','U01','sala-A001'),evo('P001','medicina')],
  ['Gerar, liberar e compartilhar relatório',goBtn('Documentos','U01','prontuario-P001','s','data-g="pront" data-t="docs"'),!!docP1],
  ['Abrir o documento pelo link externo',docP1?goBtn('Abrir','U06','l-'+docP1.links.find(l=>l.status==='ativo').token):'<span class="xs mute">gere o link antes</span>',!!docP1&&docP1.links.some(l=>l.acessos>0)]]},
 {k:'C',t:'Fisio e fono: agenda, evoluções e repasses',items:[
  ['Agendar fisio e fono para Celina (teste conflito às 14:00 com Lívia)',goBtn('Agenda','U04','agenda'),agP1('fisioterapia').length>0&&agP1('fonoaudiologia').length>0],
  ['Cancelar um agendamento e conferir o saldo recomposto',goBtn('Pacote','U04','paciente-P001','s','data-g="pac" data-t="pacotes"'),S.agenda.some(a=>a.paciente==='P001'&&a.status==='cancelado')],
  ['Como Lívia: atender e finalizar evolução de fisio',goBtn('Agenda de Lívia','U02','agenda'),evo('P001','fisioterapia')],
  ['Como Clara: atender e finalizar evolução de fono',goBtn('Agenda de Clara','U03','agenda'),evo('P001','fonoaudiologia')],
  ['Ver as duas evoluções na linha do tempo da médica',goBtn('Linha do tempo','U01','prontuario-P001','s','data-g="pront" data-t="tl"'),evo('P001','fisioterapia')&&evo('P001','fonoaudiologia')],
  ['Conferir repasse de cada parceira no financeiro',goBtn('Repasses','U04','financeiro','s','data-g="fin" data-t="rep"'),S.repasses.filter(r=>r.paciente==='P001').length>=2]]},
 {k:'D',t:'Cobrança e ativação de Osvaldo',items:[
  ['Ver totais e simular pagamento do boleto (Operações)',goBtn('Financeiro','U04','financeiro','s','data-g="fin" data-t="rec"'),c2&&c2.status==='pago'],
  ['Conferir pacote ativo e saldo para agendar',goBtn('Pacote','U04','paciente-P002','s','data-g="pac" data-t="pacotes"'),v2&&v2.status==='ativo'],
  ['Conferir e quitar o repasse de Irene (Lívia, R$ 50)',goBtn('Repasses','U04','financeiro','s','data-g="fin" data-t="rep"'),byId(S.repasses,'R001')?.status==='pago']]},
 {k:'E',t:'Lead do convênio, assistente e satisfação',items:[
  ['Abrir a conversa de Álvaro e converter o lead',goBtn('Captação','U04','captacao','s','data-g="cap" data-t="conv" data-fk="conv" data-fv="W004"'),!!ld?.paciente],
  ['Acompanhar origem e proposta no cadastro',ld?.paciente?goBtn('Cadastro','U04','paciente-'+ld.paciente):'<span class="xs mute">após converter</span>',!!ld?.paciente],
  ['Testar o assistente de agendamento (conversa de Neusa)',goBtn('Assistente','U04','captacao','s','data-g="cap" data-t="conv" data-fk="conv" data-fv="W005"'),S.agenda.some(a=>a.viaAssistente)],
  ['Gerar e responder uma pesquisa de satisfação',goBtn('Pesquisas','U04','captacao','s','data-g="cap" data-t="pesq"'),S.pesquisas.filter(q=>q.status==='respondida').length>1]]},
 {k:'F',t:'Versões, links inválidos, acessos e SaaS',items:[
  ['Publicar nova versão da pré-consulta',goBtn('Editor','U05','form-F001'),byId(S.formularios,'F001').versoes.length>1],
  ['Conferir que respostas antigas mantêm a versão 1',goBtn('Prontuário de Osvaldo','U01','prontuario-P002','s','data-g="pront" data-t="pre"'),byId(S.formularios,'F001').versoes.length>1],
  ['Testar link expirado',goBtn('Abrir','U06','l-pc-irene-old-91aa'),false,'check-manual'],
  ['Testar link revogado (documento)',goBtn('Abrir','U06','l-dc-irene-x9q1'),false,'check-manual'],
  ['Conferir que Operações só vê dados administrativos',goBtn('Paciente como Operações','U04','paciente-P003'),false,'check-manual'],
  ['No modo SaaS, alternar clínicas e conferir isolamento',goBtn('Visão SaaS','U07','saas'),false,'check-manual']]}];
 return `<div class="row sb"><h2 style="margin:0">Roteiro da demonstração</h2><button class="btn s" data-a="drawer" aria-label="Fechar roteiro">Fechar</button></div>
 <p class="sm mute">Cada passo troca o perfil e abre a tela certa. Os marcadores ficam verdes quando o registro correspondente muda de estado.</p>
 ${steps.map(s=>{const n=s.items.filter(i=>i[2]).length;return `<div class="step"><h3><span>${s.k}. ${s.t}</span><span class="chip ${n===s.items.length?'ok':''}">${n}/${s.items.length}</span></h3>${s.items.map(i=>`<div class="chk"><b class="${i[2]?'y':''}" aria-label="${i[2]?'concluído':'pendente'}">${i[2]?'✓':i[3]?'•':''}</b><span style="flex:1">${i[0]}</span>${i[1]}</div>`).join('')}</div>`}).join('')}
 <p class="xs mute">Itens com • são verificações visuais (não mudam registros).</p>`}

// ---------- eventos globais ----------
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;if(el.disabled)return;const fn=A[el.dataset.a];if(fn){e.preventDefault();fn(el.dataset,el,e)}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.c&&C[el.dataset.c]){C[el.dataset.c](el);return}if(el.closest('#ov')&&el.name&&UI.modal){mset(el);if(el.dataset.rr)renderModal()}});
document.addEventListener('input',e=>{const el=e.target;if(el.dataset.i&&C[el.dataset.i]){C[el.dataset.i](el);return}if(el.closest('#ov')&&el.name&&UI.modal&&el.type!=='checkbox'&&el.type!=='radio')mset(el)});
document.addEventListener('submit',e=>{e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(UI.modal){closeM()}else if(UI.drawer){UI.drawer=false;after()}}});
function mset(el){const d=UI.modal.d;if(el.type==='checkbox'){if(el.dataset.arr){const a=new Set(d[el.name]||[]);el.checked?a.add(el.value):a.delete(el.value);d[el.name]=[...a]}else d[el.name]=el.checked}else d[el.name]=el.value}
window.addEventListener('hashchange',()=>{UI.menu=false;if(UI.modal&&!UI.modal.keep)UI.modal=null;render()});

// ---------- Login ----------
const INI=n=>n.replace(/^Dra\.\s/,'').split(' ').map(x=>x[0]).slice(0,2).join('');
V.login=()=>{const L=UI.login||(UI.login={email:'',codigo:'',err:null});const us=S.usuarios.filter(u=>u.status==='ativo'&&u.perfil!=='saas');
 return `<div class="login"><section class="art"><div class="brand" style="color:#fff">${LOGO}<span>Clínica Recomeço | Pós-Alta</span></div><div><span class="demo">Ambiente de demonstração</span><h1 style="margin-top:14px">Cuidado contínuo depois da alta.</h1><p>Acompanhamento online de idosos após insuficiência cardíaca, fratura de fêmur e AVC — equipe, família e operação no mesmo lugar.</p></div><p class="xs" style="margin:0;color:#9fc2c5">Dados sintéticos. Nenhuma informação é enviada; tudo roda neste navegador.</p>
 <svg class="wave" viewBox="0 0 560 300" aria-hidden="true"><path d="M0 220c70 0 90-120 160-120s80 170 150 170 70-110 130-110 70 60 120 60" fill="none" stroke="#f0a202" stroke-width="10" stroke-linecap="round"/><path d="M0 260c70 0 90-80 160-80s80 120 150 120 70-80 130-80 70 40 120 40" fill="none" stroke="#5cc3cf" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/></svg></section>
 <section class="frm"><h2 style="font-size:26px;margin:0">Entrar</h2><p class="mute" style="margin:6px 0 18px">Use o e-mail de um usuário fictício e o código <b>DEMO</b>, ou escolha um perfil abaixo.</p>
 ${L.err?`<div class="err" role="alert">${esc(L.err)}</div>`:''}
 <label class="f" for="lg-email">E-mail</label><input class="i" id="lg-email" type="email" autocomplete="off" placeholder="nome@example.invalid" value="${esc(L.email)}" data-i="lgIn" data-k="email" ${L.err&&/e-mail/i.test(L.err)?'aria-invalid="true"':''}>
 <label class="f" for="lg-cod">Código de acesso da demonstração</label><input class="i" id="lg-cod" autocomplete="off" placeholder="DEMO" value="${esc(L.codigo)}" data-i="lgIn" data-k="codigo" ${L.err&&/código/i.test(L.err)?'aria-invalid="true"':''}>
 <button class="btn p" style="width:100%;margin-top:16px;min-height:48px" data-a="lgEntrar" id="btn-login">Entrar</button>
 <div class="sep">Acesso rápido por perfil</div><div class="qp">${us.map(u=>`<button data-a="lgRapido" data-id="${u.id}"><span class="av">${esc(INI(u.nome))}</span><span><b style="font-size:14px">${esc(u.nome)}</b><br><span class="xs mute">${esc(byId(S.perfis,u.perfil)?.nome||'')}</span></span></button>`).join('')}</div>
 ${S.config.saas?`<button class="btn g s" style="margin-top:12px;align-self:flex-start" data-a="lgRapido" data-id="U07">Abrir Visão futura · SaaS</button>`:''}</section></div>`};
C.lgIn=el=>{UI.login[el.dataset.k]=el.value};
function lgOk(u){S.ui.user=u.id;S.ui.logged=true;UI.login=null;log('Login (demonstração)',u.nome);save();toast('Bem-vinda(o), '+u.nome.split(' ').slice(u.nome.startsWith('Dra')?1:0)[0]+'.');go(u.perfil==='familiar'?'portal':u.perfil==='saas'?'saas':'painel');render()}
A.lgEntrar=()=>{const L=UI.login;const em=(L.email||'').trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(em)){L.err='Informe um e-mail válido, por exemplo helena.prado@example.invalid.';return render()}const u=S.usuarios.find(x=>x.email.toLowerCase()===em);if(!u){L.err='Nenhum usuário fictício com esse e-mail. Use o acesso rápido para ver os disponíveis.';return render()}if(u.status!=='ativo'){L.err='Este usuário está desativado.';return render()}if((L.codigo||'').trim().toUpperCase()!=='DEMO'){L.err='Código de acesso incorreto. Na demonstração, use DEMO.';return render()}lgOk(u)};
A.lgRapido=d=>lgOk(usr(d.id));
A.logout=()=>{log('Saída (demonstração)',me().nome);S.ui.logged=false;UI.drawer=false;UI.menu=false;save();go('login')};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.i==='lgIn'){e.preventDefault();A.lgEntrar()}});
