'use strict';
// 🛩️ Cabinas de Ignis Glass: dibuja una cabina (rejilla de piezas) y la llena con los datos del juego.
// Lo usan el móvil y el constructor del PC. Diseño propio de la Orden. Un botón = una acción del juego
// (solo las que deja panelActs en el programa). Si un dato no llega, la pieza dice «Sin lectura»: nunca se inventa.
const CAB=(()=>{
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=(x,d=0)=>x==null||!isFinite(x)?'—':Number(x).toLocaleString('es-MX',{maximumFractionDigits:d,minimumFractionDigits:d});
const pct=x=>x==null?null:x*100;
const AV=['Energía','Armas','Motores','Escudos','Frío','Cuántico','Radar','Colisión','Impacto','Misil'];
const PW=[['planta','Plantas'],['motores','Motores'],['armas','Armas'],['enfriadores','Enfriadores'],['soporte','Soporte vital'],['gravedad','Gravedad'],['sensores','Sensores'],['escudos','Generadores de escudo'],['emisores','Emisores de escudo']];
const SALTO={1:'APAGADO',2:'LISTO',3:'CALIBRANDO',4:'EN SALTO',5:'ENFRIANDO'};
// Los datos que se pueden poner en una pieza: nombre, unidad, rango y cómo se saca de lo que manda el programa.
const D={
 velocidad:['Velocidad','m/s',0,1200,f=>f.speed],
 g:['Fuerza G','G',0,10,f=>f.g,1],
 vertical:['Velocidad vertical','m/s',-200,200,f=>f.climb],
 altitud:['Altitud','m',0,20000,f=>f.alt],
 radar:['Altitud al suelo','m',0,3000,f=>f.ground!=null&&f.ground<1e30?f.ground:null],
 rumbo:['Rumbo','°',0,360,f=>f.heading],
 hidrogeno:['Hidrógeno','%',0,100,f=>pct(f.hyd)],
 cuantico:['Combustible cuántico','%',0,100,f=>pct(f.qnt)],
 boost:['Boost','%',0,100,f=>pct(f.boost)],
 escudos:['Escudos','%',0,100,f=>pct(f.shield)],
 casco:['Casco','%',0,100,f=>pct(f.hull)],
 senuelos:['Señuelos','',0,60,f=>f.decoy],
 ruido:['Ruido','',0,20,f=>f.noise],
 salud:['Salud','%',0,100,f=>pct(f.vital?.salud)],
 oxigeno:['Oxígeno','%',0,100,f=>pct(f.vital?.oxigeno)],
 comida:['Comida','%',0,100,f=>pct(f.vital?.comida)],
 agua:['Agua','%',0,100,f=>pct(f.vital?.agua)],
 pulso:['Pulso','lpm',40,200,f=>f.pulse||null],
 temp:['Temperatura del cuerpo','°C',30,42,f=>f.temp,1],
 fuera:['Temperatura de afuera','°C',-100,100,f=>f.fuera],
 salto:['Salto: cuenta atrás','s',0,120,f=>f.jump&&f.jump.state===4?f.jump.eta:null],
 calibra:['Salto: calibración','%',0,100,f=>f.jump?pct(f.jump.ready):null],
 // de texto (tarjetas)
 modo:['Modo de vuelo','',0,0,f=>f.mode?({1:'NAV',2:'SCM',3:'SIGILO'}[f.mode]||'')+(f.spooled?'':' …'):null,'t'],
 estadoSalto:['Salto cuántico','',0,0,f=>f.jump?(SALTO[f.jump.state]||'')+(f.jump.to?' · '+f.jump.to:''):null,'t'],
 nave:['Nave','',0,0,f=>f.name||null,'t'],
 grupo:['Grupo de armas','',0,0,f=>f.preset||null,'t'],
 aire:['Aire','',0,0,f=>f.aire==null?null:f.aire?'Se puede respirar':'Sin aire','t'],
 crimen:['Criminalidad','',0,0,f=>f.info?.crimen,'i'],
 saldo:['Saldo','',0,0,f=>f.info?.saldo,'i'],
 lugar:['Dónde estás','',0,0,f=>f.info?.lugar,'i'],
 mision:['Misión','',0,0,f=>f.info?.mision,'i'],
};
AV.forEach((n,i)=>D['aviso'+(i+1)]=['Aviso: '+n,'',0,0,f=>f.avisos?.[i]??f.lamps?.[i]??null,'l']);
PW.forEach(([k,n])=>D['energia.'+k]=['Energía: '+n,'',0,0,f=>f.power?(f.power[k]?6:2):null,'p']);
const TIPOS={boton:'Botón (una acción)',medidor:'Medidor',barra:'Barra',brujula:'Brújula',numero:'Número',tarjeta:'Tarjeta de datos',luz:'Luz de aviso',texto:'Texto'};
const FORMATOS={telefono:['Teléfono vertical',6,10],tableta:['Tableta',12,8],panoramica:['Panorámica',16,6],monitor:['Monitor',12,9]};
const datosPara=t=>Object.entries(D).filter(([,d])=>t==='tarjeta'?true:t==='luz'?d[5]==='l'||d[5]==='p':t==='brujula'?false:!d[5]||d[5]===1);
// Plantillas: piezas en orden con su tamaño pensado para 12 columnas; se acomodan solas en cualquier formato.
const P=(tipo,o,w,h)=>({tipo,...o,w,h});
const PLANTILLAS={
 navegacion:['🧭 Navegación',[P('brujula',{dato:'rumbo'},4,3),P('medidor',{dato:'velocidad'},4,3),P('medidor',{dato:'g'},4,3),P('barra',{dato:'hidrogeno'},6,1),P('barra',{dato:'cuantico'},6,1),P('numero',{dato:'vertical'},3,2),P('numero',{dato:'radar'},3,2),P('tarjeta',{dato:'modo'},3,2),P('tarjeta',{dato:'estadoSalto'},3,2),P('boton',{accion:'v_master_mode_cycle_long',titulo:'SCM / NAV'},3,2),P('boton',{accion:'v_toggle_qdrive_engagement',titulo:'SALTO'},3,2),P('boton',{accion:'v_toggle_landing_system',titulo:'TREN'},3,2),P('boton',{accion:'v_ifcs_throttle_swap_mode',titulo:'CRUCERO'},3,2)]],
 ingenieria:['🔧 Ingeniería',[...PW.map(([k])=>P('luz',{dato:'energia.'+k},4,1)),P('medidor',{dato:'escudos'},4,3),P('medidor',{dato:'casco'},4,3),P('boton',{accion:'v_engineering_assignment_reset',titulo:'IGUALAR'},4,3),P('boton',{accion:'v_power_toggle_shields',titulo:'ESCUDOS'},3,2),P('boton',{accion:'v_power_toggle_weapons',titulo:'ARMAS'},3,2),P('boton',{accion:'v_power_toggle_thrusters',titulo:'MOTORES'},3,2),P('boton',{accion:'v_power_toggle',titulo:'ENERGÍA'},3,2)]],
 combate:['⚔️ Combate',[P('luz',{dato:'aviso10'},4,1),P('luz',{dato:'aviso9'},4,1),P('luz',{dato:'aviso8'},4,1),P('medidor',{dato:'escudos'},4,3),P('medidor',{dato:'casco'},4,3),P('tarjeta',{dato:'grupo'},4,3),P('boton',{accion:'v_weapon_countermeasure_decoy_launch',titulo:'SEÑUELO'},3,2),P('boton',{accion:'v_weapon_countermeasure_noise_launch',titulo:'RUIDO'},3,2),P('boton',{accion:'v_target_cycle_attacker_fwd',titulo:'ATACANTE'},3,2),P('boton',{accion:'v_weapon_gimbals_state_toggle',titulo:'GIMBAL'},3,2),P('numero',{dato:'senuelos'},6,1),P('numero',{dato:'ruido'},6,1)]],
 medicina:['🩺 Medicina',[P('medidor',{dato:'salud'},4,3),P('medidor',{dato:'oxigeno'},4,3),P('medidor',{dato:'pulso'},4,3),P('barra',{dato:'comida'},6,1),P('barra',{dato:'agua'},6,1),P('numero',{dato:'temp'},4,2),P('numero',{dato:'fuera'},4,2),P('tarjeta',{dato:'aire'},4,2),P('texto',{titulo:'Las heridas por parte del cuerpo salen en Ignis Overlay → Sesión (Game.log).'},12,1)]],
 apie:['🚶 A pie y misión',[P('tarjeta',{dato:'lugar'},6,2),P('tarjeta',{dato:'mision'},6,2),P('tarjeta',{dato:'crimen'},4,2),P('tarjeta',{dato:'saldo'},4,2),P('tarjeta',{dato:'aire'},4,2),P('barra',{dato:'salud'},6,1),P('barra',{dato:'oxigeno'},6,1),P('boton',{accion:'mobiglas',titulo:'MOBIGLAS'},4,2),P('boton',{accion:'toggle_flashlight',titulo:'LINTERNA'},4,2),P('boton',{accion:'visor_wipe',titulo:'VISOR'},4,2)]],
 chatarreria:['♻️ Chatarrería',[P('texto',{titulo:'El juego no manda los datos del raspado (RMC, casco que queda): solo los botones, uno por acción.'},12,1),P('boton',{accion:'v_cycle_industrial_mode',titulo:'MODO'},3,2),P('boton',{accion:'v_salvage_toggle_fire_focused',titulo:'HAZ'},3,2),P('boton',{accion:'laser+',titulo:'POTENCIA +'},3,2),P('boton',{accion:'laser-',titulo:'POTENCIA −'},3,2),P('boton',{accion:'v_salvage_toggle_fire_left',titulo:'HAZ IZQ.'},3,2),P('boton',{accion:'v_salvage_toggle_fire_right',titulo:'HAZ DER.'},3,2),P('boton',{accion:'v_salvage_toggle_fire_fracture',titulo:'FRACTURAR'},3,2),P('boton',{accion:'v_salvage_toggle_fire_disintegrate',titulo:'DESINTEGRAR'},3,2),P('boton',{accion:'v_salvage_cycle_modifiers_focused',titulo:'MÓDULO'},4,2),P('boton',{accion:'v_salvage_toggle_beam_spacing_axis',titulo:'EJE DEL HAZ'},4,2),P('boton',{accion:'v_salvage_reset_gimbal',titulo:'CENTRAR'},4,2),P('barra',{dato:'casco'},6,1),P('barra',{dato:'hidrogeno'},6,1)]],
 mineria:['⛏️ Minería',[P('texto',{titulo:'El juego no manda la roca (masa, resistencia): usa el Ping del Overlay y el Configurador minero de la web.'},12,1),P('boton',{accion:'v_cycle_industrial_mode',titulo:'MODO'},4,2),P('boton',{accion:'v_toggle_mining_laser_fire',titulo:'LÁSER'},4,2),P('boton',{accion:'v_invoke_ping',titulo:'PING'},4,2),P('boton',{accion:'laser+',titulo:'POTENCIA +'},3,2),P('boton',{accion:'laser-',titulo:'POTENCIA −'},3,2),P('boton',{accion:'v_mining_use_consumable1',titulo:'MÓDULO 1'},2,2),P('boton',{accion:'v_mining_use_consumable2',titulo:'MÓDULO 2'},2,2),P('boton',{accion:'v_mining_use_consumable3',titulo:'MÓDULO 3'},2,2),P('barra',{dato:'hidrogeno'},6,1),P('barra',{dato:'escudos'},6,1)]],
};
// Acomoda piezas en filas (de izquierda a derecha) para "cols" columnas.
function acomodar(lista,cols){let x=0,y=0,alto=0;return lista.map(p=>{const w=Math.max(1,Math.min(cols,Math.round(p.w*cols/12))),h=p.h;if(x+w>cols){x=0;y+=alto;alto=0}const q={...p,x,y,w,h};x+=w;alto=Math.max(alto,h);return q})}
const id=()=>Math.random().toString(36).slice(2,10);
function desdePlantilla(k,formato){const[n,l]=PLANTILLAS[k],[,cols,filas]=FORMATOS[formato]||FORMATOS.tableta,ps=acomodar(l,cols);return{id:id(),nombre:n.replace(/^\S+\s/,''),formato,cols,filas:Math.max(filas,...ps.map(p=>p.y+p.h)),piezas:ps}}
// ---- Dibujo ----
const arco=(a,b,r=40)=>{const p=t=>{t=(t-90)*Math.PI/180;return(50+r*Math.cos(t)).toFixed(1)+' '+(55+r*Math.sin(t)).toFixed(1)};return`M${p(a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${p(b)}`};
const icono=a=>{const A=(window.CAT||{})[a];const k=A&&A.icon;return k&&typeof ICONS!=='undefined'&&ICONS[k]?`<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[k][1]}</svg>`:''};
const nombreAccion=a=>((window.CAT||{})[a]||{}).name||a;
function cuerpo(p){const d=D[p.dato],tit=esc(p.titulo||(d?d[0]:'')),u=d?esc(d[1]):'';
 switch(p.tipo){
 case'boton':return`${icono(p.accion)}<span>${esc(p.titulo||((window.CAT||{})[p.accion]||{}).label||nombreAccion(p.accion))}</span>`;
 case'medidor':return`<svg viewBox="0 0 100 90" preserveAspectRatio="xMidYMid meet"><path class="tr" d="${arco(-135,135)}"/><path class="fl" pathLength="100" d="${arco(-135,135)}"/><text class="v" x="50" y="58">—</text><text class="u" x="50" y="72">${u}</text></svg><i>${tit}</i>`;
 case'barra':return`<i>${tit}</i><div class="bar"><b></b></div><em class="v">—</em>`;
 case'brujula':return`<svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="42"/><g class="rosa">${[...Array(36)].map((_,i)=>`<path class="tk" d="M50 8v${i%9?4:9}" transform="rotate(${i*10} 50 50)"/>`).join('')}${['N','E','S','O'].map((l,i)=>`<text class="cl" x="50" y="27" transform="rotate(${i*90} 50 50)">${l}</text>`).join('')}</g><path class="ag" d="M50 4l4 8h-8z"/><text class="v" x="50" y="56">—</text></svg><i>${tit||'Rumbo'}</i>`;
 case'numero':return`<i>${tit}</i><b class="v">—</b><small>${u}</small>`;
 case'tarjeta':return`<i>${tit}</i><b class="v">—</b><small class="s"></small>`;
 case'luz':return`<span class="dot"></span><i>${tit}</i>`;
 default:return`<p>${tit}</p>`}}
function dibujar(el,c,{editor=false,wire}={}){el.classList.add('cab');el.style.setProperty('--cc',c.cols);el.style.setProperty('--cf',c.filas);
 el.innerHTML=c.piezas.map((p,i)=>`<div class="cp t-${p.tipo}${p.tipo==='boton'?' pb':''}" data-i="${i}" style="grid-column:${p.x+1}/span ${p.w};grid-row:${p.y+1}/span ${p.h}">${cuerpo(p)}${editor?'<u class="rz" title="Cambiar tamaño"></u>':''}</div>`).join('')+'<div class="demo" hidden>🧪 DEMO</div>';
 if(!editor&&wire)el.querySelectorAll('.t-boton').forEach(b=>{const p=c.piezas[+b.dataset.i];wire(b,'sc:'+p.accion,()=>false)});
 el._c=c}
const nivel=(v,d)=>{if(v==null)return'';const r=(v-d[2])/((d[3]-d[2])||1);return['hidrogeno','cuantico','boost','escudos','casco','salud','oxigeno','comida','agua'].includes(d.k)?r<=.15?'bad':r<=.35?'mid':'ok':''};
function datos(el,f){const c=el._c;if(!c)return;const x=f||{};el.querySelector('.demo').hidden=!x.demo;
 el.querySelectorAll('.cp').forEach(n=>{const p=c.piezas[+n.dataset.i],d=D[p.dato];if(!d)return;d.k=p.dato;const lo=p.min??d[2],hi=p.max??d[3];let v=null;try{v=d[4](x)}catch{}
  const sin=v==null||v==='';n.classList.toggle('sin',sin);n.title=sin?'Sin lectura: el juego no manda este dato ahora':x.demo?'Demostración: dato de mentira':'Dato oficial del juego (telemetría)';
  const V=n.querySelector('.v');
  if(d[5]==='i'){const t=v||{};if(V)V.textContent=sin?'—':t.Val||'—';const s=n.querySelector('.s');if(s)s.textContent=sin?'Sin lectura':t.Sub||'';if(V&&t.Color)V.style.color=t.Color;return}
  if(d[5]==='t'){if(V)V.textContent=sin?'—':v;const s=n.querySelector('.s');if(s)s.textContent=sin?'Sin lectura':'';return}
  if(d[5]==='l'||d[5]==='p'){n.dataset.n=sin?'':v>=5&&d[5]==='l'?'bad':v>=3&&d[5]==='l'?'mid':v===2?'off':'ok';if(d[5]==='p')n.dataset.n=sin?'':v===6?'ok':'off';return}
  const r=sin?0:Math.max(0,Math.min(1,(v-lo)/((hi-lo)||1)));n.dataset.n=nivel(v,d);
  const txt=sin?'—':num(v,d[5]===1?1:0);
  switch(p.tipo){
  case'medidor':{const fl=n.querySelector('.fl');fl.style.strokeDasharray=`${r*100} 200`;V.textContent=txt;break}
  case'barra':n.querySelector('.bar b').style.width=r*100+'%';V.textContent=sin?'Sin lectura':txt+(d[1]?' '+d[1]:'');break
  case'brujula':n.querySelector('.rosa').setAttribute('transform',`rotate(${-(v||0)} 50 50)`);V.textContent=sin?'—':Math.round(v)+'°';break
  default:if(V)V.textContent=txt}
  if(sin&&p.tipo==='numero'){const s=n.querySelector('small');if(s)s.textContent='Sin lectura'}else if(p.tipo==='numero'){const s=n.querySelector('small');if(s)s.textContent=d[1]}});
 el.querySelectorAll('.t-boton').forEach(b=>{const p=c.piezas[+b.dataset.i],m=(x.marks||{})[p.accion]||'';b.classList.toggle('on',m==='on');b.classList.toggle('al',m==='alerta')})}
return{D,TIPOS,FORMATOS,PLANTILLAS,datosPara,desdePlantilla,acomodar,dibujar,datos,nombreAccion,id}})();
