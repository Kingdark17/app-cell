
{
const mk=a=>a.map(([id,n,c])=>({id,n,c}));
const OUT=mk([['alimentacao','Alimentação','#43d39e'],['mercado','Mercado','#2fb5a0'],['transporte','Transporte','#7aa9f8'],['lazer','Lazer','#e8b86a'],['casa','Moradia','#a78bfa'],['contas','Contas','#f0a36b'],['saude','Saúde','#ff9fb2'],['educacao','Educação','#8fd3ff'],['compras','Compras','#ff8fa3'],['outros','Outros','#91a0b2']]);
const IN=mk([['salario','Salário','#43d39e'],['extra','Renda extra','#7aa9f8'],['outros_in','Outras receitas','#91a0b2']]);
const CAT=Object.fromEntries([...OUT,...IN].map(c=>[c.id,c]));
const VIEWS={inicio:['Visão geral','Acompanhe seu dinheiro em um só lugar.'],movimentacoes:['Movimentações','Tudo o que entrou e saiu no mês.'],relatorios:['Relatórios','Como seus gastos evoluem mês a mês.'],categorias:['Categorias','Para onde seu dinheiro está indo.'],configuracoes:['Configurações','Orçamento, exportação e seus dados.']};
const $=s=>document.querySelector(s);
const brl=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const brl0=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const money=c=>brl.format(c/100);
const brlC=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',notation:'compact',maximumFractionDigits:1});
const short=c=>{const v=Math.abs(c)/100,sg=c<0?'-':'';if(v<1e6)return money(c);const nf=x=>x.toLocaleString('pt-BR',{maximumFractionDigits:1});
 const r=x=>Math.round(x*10)/10;if(r(v/1e9)>=1000)return sg+'R$ '+nf(v/1e12)+' tri';if(r(v/1e6)>=1000)return sg+'R$ '+nf(v/1e9)+' bi';const t=nf(v/1e6);return sg+'R$ '+t+(v<2e6?' milhão':' milhões')};
const MAXC=99999999999;
function fit(el,max,min){if(!el)return;const full=el.dataset.full;if(full)el.textContent=full;let f=max;el.style.fontSize=f+'px';while(el.scrollWidth>el.clientWidth&&f>min){f--;el.style.fontSize=f+'px'}if(el.scrollWidth>el.clientWidth&&el.dataset.short)el.textContent=el.dataset.short}
function setAmt(el,c){el.dataset.full=short(c);el.dataset.short=short(c);el.title=money(c);el.textContent=short(c)}
const fitAll=()=>{const m=innerWidth<900;fit($('#bal'),m?32:38,18);['#inn','#out','#cnt'].forEach(s=>fit($(s),m?21:23,14))};
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
let items=new Map(),cfg={budget:0},month=today().slice(0,7),view='inicio',type='out',editing=null,q='',flt='all',store=null,lastDel=null,toastT;

const parseAmt=s=>{s=String(s).replace(/R\$|\s/gi,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return isFinite(n)&&n>0?Math.round(n*100):NaN};
const cap1=t=>t[0].toUpperCase()+t.slice(1);
const monthLabel=m=>{const[y,mo]=m.split('-').map(Number);return cap1(new Date(y,mo-1,1).toLocaleDateString('pt-BR',{month:'long'}))+' de '+y};
const monthShort=m=>{const[y,mo]=m.split('-').map(Number);return new Date(y,mo-1,1).toLocaleDateString('pt-BR',{month:'short'}).replace('.','').toUpperCase()};
const shift=(m,k)=>{let[y,mo]=m.split('-').map(Number);mo+=k;while(mo<1){mo+=12;y--}while(mo>12){mo-=12;y++}return y+'-'+pad(mo)};
const valid=i=>i&&typeof i.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(i.date)&&Number.isFinite(i.amount);
const all=()=>[...items.values()].filter(valid);
const ofMonth=m=>all().filter(i=>i.date.slice(0,7)===m);
const sortDesc=(a,c)=>c.date.localeCompare(a.date)||(c.ts||0)-(a.ts||0);
const catOf=i=>CAT[i.cat]||(i.type==='in'?CAT.outros_in:CAT.outros);
function when(i){
 const t=today(),y=ymd(new Date(Date.now()-864e5));
 const hm=i.ts&&ymd(new Date(i.ts))===i.date?new Date(i.ts).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
 if(i.date===t)return 'Hoje'+(hm?', '+hm:'');
 if(i.date===y)return 'Ontem';
 const[yy,m,d]=i.date.split('-').map(Number);
 return new Date(yy,m-1,d).toLocaleDateString('pt-BR',yy===new Date().getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'});
}
function dayLabel(d){if(d===today())return 'Hoje';if(d===ymd(new Date(Date.now()-864e5)))return 'Ontem';const[y,m,dd]=d.split('-').map(Number);return cap1(new Date(y,m-1,dd).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'}))}
const signed=i=>(i.type==='out'?'− ':'+ ')+short(i.amount);

function fillMonths(){
 const set=new Set();const cur=today().slice(0,7);
 for(let k=-12;k<=1;k++)set.add(shift(cur,k));
 all().forEach(i=>set.add(i.date.slice(0,7)));set.add(month);
 const opts=[...set].sort().reverse().map(m=>`<option value="${m}"${m===month?' selected':''}>${monthLabel(m)}</option>`).join('');
 $('#mSel').innerHTML=opts;$('#mSel2').innerHTML=opts;
}

function mobRow(i,del){const k=catOf(i);return `<li class="mi"><button type="button" data-e="${esc(i.id)}"><span class="tile"><i style="background:${i.type==='out'?'var(--red)':'var(--acc)'}"></i></span><span class="mtx"><div><b>${esc(i.desc||k.n)}</b><small>${del?k.n+' · ':''}${esc(when(i))}</small></div><span class="amt ${i.type==='in'?'in':'out'}">${signed(i)}</span></span></button>${del?`<button type="button" class="x" data-d="${esc(i.id)}" aria-label="Excluir">×</button>`:''}</li>`}

function render(){
 fillMonths();
 const tx=ofMonth(month);
 const out=tx.filter(i=>i.type==='out').reduce((a,i)=>a+i.amount,0);
 const inn=tx.filter(i=>i.type==='in').reduce((a,i)=>a+i.amount,0);
 const end=month+'-31';
 const bal=all().filter(i=>i.date<=end).reduce((a,i)=>a+(i.type==='in'?i.amount:-i.amount),0);
 setAmt($('#bal'),bal);$('#bal').classList.toggle('neg',bal<0);
 $('#sym').textContent=bal<0?'↘':'↗';$('#sym').classList.toggle('neg',bal<0);
 setAmt($('#inn'),inn);setAmt($('#out'),out);
 $('#cnt').textContent=tx.length+(tx.length===1?' registro':' registros');
 const b=cfg.budget||0,on=$('#outNote');
 if(b){const p=out/b;on.textContent=p>1?`↓ Passou ${short(out-b)} do orçamento`:`↓ ${Math.round(p*100)}% do orçamento de ${(b>=1e8?short(b):brl0.format(b/100))}`}
 else on.innerHTML='<span class="dsk">↓ Despesas registradas</span><span class="mob">Despesas</span>';
 // chart
 const ms=[-5,-4,-3,-2,-1,0].map(k=>shift(month,k));
 const vals=ms.map(m=>ofMonth(m).filter(i=>i.type==='out').reduce((a,i)=>a+i.amount,0));
 const mx=Math.max(...vals);
 let top=0;if(mx>0){const e=10**Math.floor(Math.log10(mx/100));top=[1,2,2.5,5,10].map(s=>s*e).find(s=>s*100>=mx)*100}
 $('#chart').innerHTML=(top?[1,.5].map(f=>`<div class="grid-l" style="top:${20+(1-f)*200}px"><span>${top*f>=1e8?short(top*f).replace('R$ ',''):brl0.format(top*f/100)}</span></div>`).join(''):'')+
  `<div class="bars">${ms.map((m,x)=>`<div class="col${m===month?' on':''}" title="${monthLabel(m)}: ${money(vals[x])}"><em>${vals[x]?(vals[x]>=1e8?short(vals[x]).replace('R$ ',''):brl0.format(vals[x]/100)):''}</em><i style="height:${top?vals[x]/top*100:0}%"></i><b>${monthShort(m)}</b></div>`).join('')}</div>`+(top?'':'<p class="empty" style="position:absolute;top:70px;left:56px;right:0;text-align:center">Sem despesas nesses meses ainda.</p>');
 // categories
 const by={};tx.filter(i=>i.type==='out').forEach(i=>{const k=catOf(i).id;by[k]=(by[k]||0)+i.amount});
 let rows=Object.entries(by).sort((a,c)=>c[1]-a[1]);
 const cmax=rows[0]?.[1]||1;
 if(view==='inicio')rows=rows.slice(0,4);
 $('#cats').innerHTML=rows.length?rows.map(([c,v])=>{const k=CAT[c];return `<div><div class="ct"><span>${k.n}<small>${Math.round(v/out*100)}%</small></span><b title="${money(v)}">${short(v)}</b></div><div class="trk"><i style="width:${v/cmax*100}%;background:${k.c}"></i></div></div>`}).join(''):'<p class="empty">Nenhuma despesa neste mês ainda.</p>';
 // recent
 const rec=tx.slice().sort(sortDesc).slice(0,5);
 const none=`<p class="empty">Sem movimentações em ${monthLabel(month)}. Toque em “Adicionar” para registrar a primeira.</p>`;
 $('#recentD').innerHTML=rec.length?rec.map(i=>{const k=catOf(i);return `<button type="button" class="tr" data-e="${esc(i.id)}"><b>${esc(i.desc||k.n)}</b><span>${k.n}</span><span>${esc(when(i))}</span><span class="amt ${i.type==='in'?'in':'out'}">${signed(i)}</span></button>`}).join(''):none.replace('Toque em','Clique em').replace('Adicionar','+ Nova movimentação');
 $('#recentM').innerHTML=rec.length?rec.map(i=>mobRow(i,false)).join(''):'<li>'+none+'</li>';
 // all
 const qq=q.trim().toLowerCase();
 const list=tx.filter(i=>(flt==='all'||i.type===flt)&&(!qq||String(i.desc||'').toLowerCase().includes(qq)||catOf(i).n.toLowerCase().includes(qq))).sort(sortDesc);
 const g={};list.forEach(i=>(g[i.date]??=[]).push(i));
 $('#all').innerHTML=list.length?Object.entries(g).map(([d,arr])=>`<li class="day"><span>${esc(dayLabel(d))}</span><span>${(n=>(n<0?'− ':'+ ')+short(Math.abs(n)))(arr.reduce((a,i)=>a+(i.type==='out'?-i.amount:i.amount),0))}</span></li>`+arr.map(i=>mobRow(i,true)).join('')).join(''):`<li class="empty">${qq||flt!=='all'?'Nada encontrado.':'Sem movimentações em '+monthLabel(month)+'.'}</li>`;
 fitAll();
}

function setView(){
 const h=location.hash.slice(1);view=VIEWS[h]?h:'inicio';
 $('#main').dataset.v=view;$('#vTitle').textContent=VIEWS[view][0];$('#vDesc').textContent=VIEWS[view][1];
 document.querySelectorAll('#nav a,#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===view));
 render();window.scrollTo(0,0);
}

function toast(msg,undo){const t=$('#toast');t.firstElementChild.textContent=msg;t.lastElementChild.hidden=!undo;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,undo?6000:2500)}

function setType(t,keepCat){
 type=t;document.querySelectorAll('.tseg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===type));
 const list=type==='out'?OUT:IN,cur=$('#cat').value;
 $('#cat').innerHTML=list.map(c=>`<option value="${c.id}">${c.n}</option>`).join('');
 if(keepCat&&list.some(c=>c.id===keepCat))$('#cat').value=keepCat;else if(list.some(c=>c.id===cur))$('#cat').value=cur;
}
function openSheet(it){
 editing=it?it.id:null;$('#err').textContent='';
 setType(it?(it.type==='in'?'in':'out'):'out',it?.cat);
 $('#amt').value=it?(it.amount/100).toFixed(2).replace('.',','):'';
 $('#desc').value=it?.desc||'';
 const t=today();$('#date').value=it?it.date:(month===t.slice(0,7)?t:month+'-01');
 $('#fTitle').textContent=it?'Editar movimentação':'Nova movimentação';
 $('#delBtn').hidden=!it;$('#sheet').hidden=false;document.body.style.overflow='hidden';
 if(!it)setTimeout(()=>$('#amt').focus(),50);
}
function closeSheet(){$('#sheet').hidden=true;document.body.style.overflow='';editing=null}
function remove(id){if(!store)return;const it=items.get(id);if(!it)return;items.delete(id);store.del(id);lastDel=it;render();toast('Movimentação excluída',true)}

$('#f').addEventListener('submit',e=>{
 e.preventDefault();
 if(!store){$('#err').textContent='Entre na sua conta para salvar.';return}
 const a=parseAmt($('#amt').value);
 if(!a){$('#err').textContent='Digite um valor válido, ex.: 25,90';$('#amt').focus();return}
 if(a>MAXC){$('#err').textContent='O valor máximo por movimentação é R$ 999.999.999,99.';$('#amt').focus();return}
 const date=$('#date').value||today();const prev=editing&&items.get(editing);
 const it={id:editing||('t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),kind:'tx',type,amount:a,desc:$('#desc').value.trim().slice(0,80),cat:$('#cat').value,date,ts:prev?.ts||Date.now()};
 items.set(it.id,it);store.save(it);const was=!!editing;closeSheet();
 month=date.slice(0,7);render();toast(was?'Movimentação atualizada':'Movimentação salva');
});
document.querySelector('.tseg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setType(b.dataset.t)});
$('#back').addEventListener('click',closeSheet);$('#cancel').addEventListener('click',closeSheet);
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet()});
$('#delBtn').addEventListener('click',()=>{const id=editing;closeSheet();remove(id)});
$('#newBtn').addEventListener('click',()=>openSheet());$('#addTab').addEventListener('click',()=>openSheet());
document.addEventListener('click',e=>{
 if(e.target.closest('#sheet'))return;
 const d=e.target.closest('[data-d]');if(d){remove(d.dataset.d);return}
 const ed=e.target.closest('[data-e]');if(ed){const it=items.get(ed.dataset.e);if(it)openSheet(it)}
});
$('#toast').lastElementChild.addEventListener('click',()=>{if(lastDel&&store){items.set(lastDel.id,lastDel);store.save(lastDel);lastDel=null;render();toast('Restaurada')}});
['#mSel','#mSel2'].forEach(s=>$(s).addEventListener('change',e=>{month=e.target.value;render()}));
$('#q').addEventListener('input',e=>{q=e.target.value;render()});
$('#flt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;flt=b.dataset.f;document.querySelectorAll('#flt button').forEach(x=>x.setAttribute('aria-pressed',x===b));render()});
$('#budForm').addEventListener('submit',e=>{e.preventDefault();if(!store)return;const v=$('#budIn').value.trim();const a=v?parseAmt(v):0;if(v&&(!a||a>MAXC)){$('#budIn').focus();return}cfg={...cfg,budget:a||0};store.saveCfg();render();toast(a?'Orçamento salvo':'Orçamento removido')});
$('#csv').addEventListener('click',async()=>{
 const rows=[['data','tipo','categoria','descricao','valor']].concat(ofMonth(month).sort((a,c)=>a.date.localeCompare(c.date)).map(i=>[i.date,i.type==='out'?'despesa':'receita',catOf(i).n,i.desc||'',(i.amount/100).toFixed(2).replace('.',',')]));
 const txt=rows.map(r=>r.map(v=>/[;"\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v).join(';')).join('\n');
 try{await navigator.clipboard.writeText(txt);toast('CSV do mês copiado')}catch(err){toast('Não deu pra copiar aqui')}
});
window.addEventListener('hashchange',setView);
window.addEventListener('resize',fitAll);


// ---------- conta e sincronização ----------
let B=null,U=null,unwatch=null,pendingName='',gotTx=false;
const show=v=>{['bootView','loginView','signupView','appView'].forEach(id=>$('#'+id).hidden=id!==v);$('#tabs').hidden=v!=='appView';window.scrollTo(0,0)};
const AUTHERR={'auth/invalid-email':'E-mail inválido.','auth/missing-email':'Digite seu e-mail.','auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'E-mail ou senha incorretos.','auth/missing-password':'Digite sua senha.','auth/email-already-in-use':'Já existe uma conta com esse e-mail.','auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.','auth/too-many-requests':'Muitas tentativas. Espere um pouco e tente de novo.','auth/network-request-failed':'Sem internet. Confira sua conexão.','auth/user-disabled':'Esta conta foi desativada.','auth/operation-not-allowed':'Login por e-mail não está ativado no Firebase.'};
const aerr=e=>AUTHERR[e&&e.code]||'Algo deu errado. Tente de novo.';
const fail=()=>toast('Não consegui salvar. Confira sua conexão.');
function setName(n,email){
 const nm=String(n||'').trim()||String(email||'').split('@')[0];
 const first=nm.split(/\s+/)[0]||'você';const ini=(nm.split(/\s+/).slice(0,2).map(w=>w[0]).join('')||'·').toUpperCase();
 $('#pName').textContent=first;$('#greet').textContent='Olá, '+first+' 👋';$('#av1').textContent=ini;$('#av2').textContent=ini;
 $('#acct').textContent=(n?n+' · ':'')+(email||'');
}
function busy(btn,on,txt){btn.disabled=on;if(on){btn.dataset.t=btn.textContent;btn.textContent=txt}else if(btn.dataset.t)btn.textContent=btn.dataset.t}

function onUser(u){
 if(unwatch){unwatch();unwatch=null}
 items=new Map();cfg={budget:0};store=null;gotTx=false;
 if(!u){U=null;hidePw();show('loginView');return}
 hidePw();
 U=u;setName(u.name||pendingName,u.email);
 show('appView');setView();
 $('#status').textContent='Sincronizando…';
 store={save:i=>B.save(U.uid,i).catch(fail),del:id=>B.del(U.uid,id).catch(fail),saveCfg:()=>B.saveCfg(U.uid,{budget:cfg.budget||0}).catch(fail)};
 unwatch=B.watch(u.uid,(kind,data,fromCache,pending)=>{
  if(kind==='tx'){items=new Map(data.filter(v=>v&&v.id).map(v=>[v.id,{...v}]));gotTx=true;
   $('#status').textContent=fromCache?'Sem internet agora: suas mudanças ficam no celular e sobem quando a conexão voltar.':pending?'Enviando suas mudanças…':'Tudo salvo na nuvem: aparece em qualquer aparelho em que você entrar.'}
  else{cfg={budget:(data&&data.budget)||0};$('#budIn').value=cfg.budget?(cfg.budget/100).toFixed(2).replace('.',','):''}
  render();
 },e=>{console.error(e);$('#status').textContent='Não consegui ler seus dados ('+(e&&e.code||'erro')+'). Confira as regras do Firestore.';toast('Erro ao carregar seus dados')});
}

$('#loginForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!B)return;const m=$('#loginMsg');m.className='amsg';m.textContent='';
 const em=$('#lEmail').value.trim(),pw=$('#lPass').value;
 if(!em||!pw){m.textContent='Preencha e-mail e senha.';return}
 busy($('#lBtn'),true,'Entrando…');
 try{await B.signIn(em,pw);$('#lPass').value=''}catch(err){m.textContent=aerr(err)}finally{busy($('#lBtn'),false)}
});
$('#forgot').addEventListener('click',async()=>{
 if(!B)return;const m=$('#loginMsg');const em=$('#lEmail').value.trim();
 if(!em){m.className='amsg';m.textContent='Digite seu e-mail acima e toque de novo em “Esqueci minha senha”.';$('#lEmail').focus();return}
 try{await B.reset(em);m.className='amsg ok';m.textContent='Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Olhe também o spam.'}catch(err){m.className='amsg';m.textContent=aerr(err)}
});
$('#signupForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!B)return;const m=$('#signupMsg');m.textContent='';
 const n=$('#sName').value.trim(),em=$('#sEmail').value.trim(),p=$('#sPass').value,p2=$('#sPass2').value;
 if(!em){m.textContent='Digite seu e-mail.';return}
 if(p.length<6){m.textContent='A senha precisa ter pelo menos 6 caracteres.';return}
 if(p!==p2){m.textContent='As senhas não são iguais.';return}
 busy($('#sBtn'),true,'Criando…');pendingName=n;
 try{const u=await B.signUp(n,em,p);if(U&&u&&U.uid===u.uid)setName(n,em);['#sPass','#sPass2'].forEach(s=>$(s).value='')}catch(err){m.textContent=aerr(err)}finally{busy($('#sBtn'),false)}
});
$('#toSignup').addEventListener('click',()=>{$('#sEmail').value=$('#lEmail').value;show('signupView');$('#sName').focus()});
['#toLogin','#toLogin2'].forEach(s=>$(s).addEventListener('click',()=>show('loginView')));
$('#logout').addEventListener('click',()=>{if(B){location.hash='';B.out()}});


// mostrar/ocultar senha
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
document.querySelectorAll('input[type=password]').forEach(inp=>{
 const w=document.createElement('div');w.className='pw';inp.parentNode.insertBefore(w,inp);w.appendChild(inp);
 const b=document.createElement('button');b.type='button';b.className='eye';b.innerHTML=EYE;b.setAttribute('aria-label','Mostrar senha');w.appendChild(b);
 b.addEventListener('click',e=>{e.preventDefault();const show=inp.type==='password';inp.type=show?'text':'password';b.innerHTML=show?EYE_OFF:EYE;b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');inp.focus({preventScroll:true})});
});
const hidePw=()=>document.querySelectorAll('.pw input').forEach(i=>{i.type='password';const b=i.nextElementSibling;b.innerHTML=EYE;b.setAttribute('aria-label','Mostrar senha')});

// instalar
let deferred=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!standalone()){$('#installCard').hidden=false;$('#installBtn').hidden=false;$('#installTxt').textContent='Adicione o saldo à tela inicial: abre em tela cheia, como um app.'}});
$('#installBtn').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();const r=await deferred.userChoice;deferred=null;$('#installBtn').hidden=true;if(r.outcome==='accepted')$('#installCard').hidden=true});
window.addEventListener('appinstalled',()=>{$('#installCard').hidden=true;toast('App instalado')});
if(!standalone()&&/iphone|ipad|ipod/i.test(navigator.userAgent)){$('#installCard').hidden=false;$('#installTxt').textContent='No iPhone: toque em Compartilhar (□↑) e depois em “Adicionar à Tela de Início”.'}

window.saldoStart=(backend,err)=>{
 setType('out');
 if(!backend){show('loginView');const m=$('#loginMsg');m.className='amsg';m.textContent=err||'Não consegui iniciar.';$('#lBtn').disabled=true;$('#toSignup').disabled=true;return}
 B=backend;B.onAuth(onUser);
};
if(window.saldoTestBackend)window.saldoStart(window.saldoTestBackend);
}
