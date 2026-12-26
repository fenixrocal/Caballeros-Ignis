'use strict';
(()=>{ // aparte: icons.js usa nombres cortos globales
const $=s=>document.querySelector(s);let cabs=[],menu,pan='',pr=0,pg=0,rev=-1,keys=[],vs=[],warnErr=null,mt;
const post=(u,b)=>fetch(u,{method:'POST',headers:{'X-Deck':'1'},body:JSON.stringify(b)});
function msg(t){const m=$('#msg');m.textContent=t;m.hidden=false;clearTimeout(mt);mt=setTimeout(()=>m.hidden=true,4000)}
const view=j=>{$('#join').hidden=!j;$('#app').hidden=j};
// Tamano de tecla: el mayor que quepa, en 3 columnas (vertical) o 5 (apaisado).
function size(){const g=$('#grid'),r=g.getBoundingClientRect(),s=10,k=c=>{const f=15/c;return Math.floor(Math.min((r.width-s*(c-1))/c,(r.height-s*(f-1))/f,190))},c=k(5)>k(3)?5:3;g.style.setProperty('--c',c);g.style.setProperty('--k',Math.max(40,k(c))+'px')}
addEventListener('resize',size);
function build(){$('#app').classList.toggle('pan',!!pan);document.querySelectorAll('#modo button').forEach(b=>b.className=!!b.dataset.m===!!pan?'on':'');
 if(pan){$('#pages').replaceChildren(...ids().map(i=>{const b=document.createElement('button');b.textContent=nombre(i);b.className=i===pan?'on':'';b.onclick=()=>ver(i);return b}));$('#pages .on').scrollIntoView({inline:'center',block:'nearest'});return}
 $('#tip').hidden=true;$('#prof').replaceChildren(...menu.profiles.map((p,i)=>new Option(p.name,i,false,i===pr)));$('#pages').replaceChildren(...menu.profiles[pr].pages.map((n,i)=>{const b=document.createElement('button');b.textContent=n;b.className=i===pg?'on':'';b.onclick=()=>go(pr,i);return b}));$('#pages .on')?.scrollIntoView({inline:'center',block:'nearest'})}
const guarda=()=>{try{localStorage.vista=JSON.stringify([pr,pg]);localStorage.panel=pan||'no'}catch{}};
// 🛩️ Las cabinas del constructor van junto a los paneles de fábrica.
const ids=()=>[...PAN.ids,...cabs.map(c=>'cab:'+c.id)],cab=i=>cabs.find(c=>'cab:'+c.id===i),nombre=i=>cab(i)?'🛩️ '+cab(i).nombre:PAN.name(i);
function abre(i){const c=cab(i),el=$('#panel');if(c){el.className='pn';CAB.dibujar(el,c,{wire});CAB.datos(el,null)}else{PAN.open(el,i,wire);PAN.data(null)}}
function ver(i){pan=i;guarda();abre(i);build();tick()}
let ultimo='vuelo';document.querySelectorAll('#modo button').forEach(b=>b.onclick=()=>{if(b.dataset.m){if(!pan)ver(ultimo)}else if(pan){ultimo=pan;pan='';go(pr,pg);size()}});
function go(a,b){pr=a;pg=b;vs=[];guarda();build();tick()}
async function load(first){const r=await fetch('/m/menu');if(r.status===401){view(true);return false}menu=await r.json();try{cabs=await(await fetch('/m/cabinas')).json()||[]}catch{cabs=[]}if(!window.CAT)fetch('/sc.json').then(r=>r.json()).then(l=>{window.CAT=Object.fromEntries(l.map(a=>[a.id,a]));if(pan&&cab(pan))abre(pan)}).catch(()=>{});
 if(first){try{[pr,pg]=JSON.parse(localStorage.vista)}catch{pr=menu.profile;pg=menu.page}}
 if(first){let x;try{x=localStorage.panel}catch{}pan=ids().includes(x)?x:x==='no'||!menu.live?'':'vuelo';if(pan)abre(pan)}else if(pan&&!ids().includes(pan)){pan='vuelo';abre(pan)}else if(pan&&cab(pan))abre(pan);if(!menu.profiles[pr])pr=pg=0;if(!menu.profiles[pr].pages[pg])pg=0;view(false);build();size();return true}
let n=0;async function tick(){const my=++n,q=`pr=${pr}&pg=${pg}`;try{const r=await fetch(pan?'/m/panel':'/m/live?'+q);if(r.status===401){view(true);return}if(!r.ok){await load();return}const s=await r.json();if(my!==n)return;$('#dot').className='on';
  if(rev>=0&&s.rev!==rev){rev=s.rev;await load();if(my!==n)return}rev=s.rev;document.documentElement.dataset.tema=s.theme;if(s.keys)keys=s.keys;
  const w=$('#warn');if(w.hidden===!!s.warn){w.hidden=!s.warn;w.textContent=s.warn;if(s.warn)navigator.vibrate?.([200,100,200])}else w.textContent=s.warn;
  if('f' in s){window.ALERTAS?.(s.f);if(cab(pan))CAB.datos($('#panel'),s.f);else PAN.data(s.f);const t=$('#tip');t.hidden=(!!s.f&&!s.f.demo)||pan==='mineria'||pan==='salvamento'||(!!s.f&&!!cab(pan));if(s.f&&s.f.demo){t.textContent='🧪 MODO DEMOSTRACIÓN: estos datos son de mentira, para probar. Se apaga en el PC.';}else t.textContent=s.live?'Esperando datos de Star Citizen. Los mandos ya funcionan.':'Para ver los datos de la nave, abre Ignis Glass en el PC y marca «Mostrar los datos de la nave en el móvil».'}else{
  keys.forEach((k,i)=>{const b=$('#grid').children[i];b.className=(k.v?'':'v')+(b.dataset.dn?' dn':'');b.setAttribute('aria-label',k.name||'Vacía');if(k.v===vs[i])return;vs[i]=k.v;const m=b.firstChild;m.hidden=!k.v;if(k.v)m.src=`/m/key?${q}&k=${i}&v=${k.v}`});
  $('#b1').textContent=s.b1.name==='Página'?'‹ Página':s.b1.name;$('#b2').textContent=s.b2.name==='Página'?'Página ›':s.b2.name;$('#kn').textContent=s.knob||'Perilla';$('#b1').dataset.l=s.b1.long?1:'';$('#b2').dataset.l=s.b2.long?1:'';$('#kn').dataset.l=s.knobLong?1:''}
  if(warnErr!==null&&s.error&&s.error!==warnErr)msg(s.error);warnErr=s.error}catch{$('#dot').className=''}}
// Las ordenes van en fila: soltar nunca adelanta a pulsar.
let line=Promise.resolve();
function send(k,long,down,a=pr,b=pg){line=line.then(async()=>{const r=await post(`/m/press?pr=${a}&pg=${b}`,{K:k,Long:long,Down:down});const j=await r.json().catch(()=>0);if(r.status===401)view(true);else if(j&&j.page!==undefined)go(j.profile,j.page);else if(j?.error)msg(j.error)}).catch(()=>msg('No llego al PC. Revisa el Wi-Fi.'))}
function wire(b,k,isLong){let on=false,t,big=false,a,c;
 b.addEventListener('pointerdown',e=>{if(on)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on=true;big=false;a=pr;c=pg;b.dataset.dn=1;b.classList.add('dn');navigator.vibrate?.(12);if(isLong())t=setTimeout(()=>{big=true;b.classList.add('lg');navigator.vibrate?.(30);send(k,true,true,a,c)},450);else{t=0;send(k,false,true,a,c)}});
 const end=ok=>()=>{if(!on)return;on=false;clearTimeout(t);delete b.dataset.dn;b.classList.remove('dn','lg');if(t&&!big){if(ok){send(k,false,true,a,c);send(k,false,false,a,c)}}else send(k,big,false,a,c)};
 b.addEventListener('pointerup',end(true));b.addEventListener('pointercancel',end(false));addEventListener('blur',end(false));b.addEventListener('contextmenu',e=>e.preventDefault())}
for(let i=0;i<15;i++){const b=document.createElement('button'),m=new Image;m.alt='';m.hidden=true;b.append(m);$('#grid').append(b);wire(b,String(i),()=>keys[i]?.long)}
document.querySelectorAll('footer [data-k]').forEach(b=>wire(b,b.dataset.k,()=>!!b.dataset.l));
$('#prof').onchange=e=>go(+e.target.value,0);
{const d=document,r=d.documentElement,on=r.requestFullscreen||r.webkitRequestFullscreen,off=d.exitFullscreen||d.webkitExitFullscreen;$('#full').hidden=!on;$('#full').onclick=()=>{try{(d.fullscreenElement||d.webkitFullscreenElement?off.call(d):on.call(r))?.catch?.(()=>{})}catch{}}}
const dev=()=>/iPad|Macintosh/.test(navigator.userAgent)?'iPad':/iPhone/.test(navigator.userAgent)?'iPhone':/Android/.test(navigator.userAgent)?(/Mobile/.test(navigator.userAgent)?'Teléfono Android':'Tableta Android'):'Navegador';
async function join(c){$('#jerr').textContent='';try{const r=await post('/m/pair',{Code:c,Name:dev()}),j=await r.json();if(!r.ok)throw Error(j.error);await start()}catch(e){view(true);$('#jerr').textContent=e.message}}
$('#join form').onsubmit=e=>{e.preventDefault();join($('#code').value.replace(/\D/g,''))};
async function start(){if(await load(true))tick()}
setInterval(()=>{if(!$('#app').hidden&&!document.hidden)tick()},400);
(async()=>{const c=location.hash.slice(1);history.replaceState(0,'',location.pathname);if(/^\d{6}$/.test(c)){const r=await fetch('/m/menu');if(r.status===401)return join(c)}await start()})().catch(()=>{view(true);$('#jerr').textContent='No llego al PC. Revisa el Wi-Fi.'});
})();
