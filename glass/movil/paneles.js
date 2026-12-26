'use strict';
// Paneles de nave de Ignis Glass. Diseno propio. Muestran solo lo que publica el juego; si falta un dato, una raya.
const PAN=(()=>{
Object.assign(ICONS,{heart:['','<path d="M32 54 11 33a13 13 0 0 1 21-15 13 13 0 0 1 21 15z"/>'],food:['','<path d="M20 8v48M12 8v12c0 6 16 6 16 0V8M46 56V8c-8 4-10 16-8 26h8"/>'],drop:['','<path d="M32 8C22 22 15 30 15 39a17 17 0 0 0 34 0C49 30 42 22 32 8z"/>']});
const ico=i=>ICONS[i]?`<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[i][1]}</svg>`:'';
const B=(id,i,t,c='')=>`<button class="pb ${c}" data-s="${id}">${ico(i)}<span>${t}</span></button>`;
const lee=(k,t)=>`<div class="rd"><i>${t}</i><b data-v="${k}">—</b></div>`;
// Arco en grados: 0 arriba, sentido del reloj.
const pt=(x,y,r,a)=>{a=(a-90)*Math.PI/180;return(x+r*Math.cos(a)).toFixed(1)+' '+(y+r*Math.sin(a)).toFixed(1)};
const arc=(x,y,r,a,b,c,k='')=>`<path class="${c}" ${k&&`data-a="${k}"`} pathLength="100" d="M${pt(x,y,r,a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${pt(x,y,r,b)}"/>`;
const dial=(x,y,r,a,b,k)=>arc(x,y,r,a,b,'tr')+arc(x,y,r,a,b,'fl',k);
const NAVE='<path d="M0-46 7-14 13-8 40 16v9L14 19l-3 15 9 9v5L0 43l-20 5v-5l9-9-3-15-26 6v-9L-13-8-7-14z"/><path d="M0-30v22M-5 22h10"/>';
const ring=(k,t,i)=>`<div class="rg"><svg viewBox="0 0 80 80">${dial(40,40,33,-140,140,k)}<g transform="translate(26 22) scale(.44)">${ICONS[i]?ICONS[i][1]:''}</g></svg><b data-v="${k}">—</b><i>${t}</i></div>`;
const col=(k,t,i,on)=>`<div class="ec g"><button class="pb tg" data-s="${on}">${ico(i)}<span>${t}</span><em data-v="p-${k}"></em></button><button class="pb" data-s="v_engineering_assignment_${k}_increase" aria-label="${t}: más"><b>+</b></button><button class="pb mx" data-s="v_engineering_assignment_${k}_max"><span>MÁX</span></button><button class="pb" data-s="v_engineering_assignment_${k}_decrease" aria-label="${t}: menos"><b>−</b></button></div>`;
const H={
vuelo:['Vuelo',`<div class="ins g"><svg class="big" viewBox="0 0 360 218"><defs><clipPath id="cr"><rect x="60" y="6" width="240" height="30"/></clipPath></defs>
<g clip-path="url(#cr)"><g id="tape"></g></g><path class="ac" d="M180 40l-6 8h12z"/>
${dial(180,136,78,-135,135,'boost')}<g class="tk">${Array.from({length:28},(_,i)=>{const a=-135+i*10;return`<path d="M${pt(180,136,66,a)}L${pt(180,136,i%3?62:57,a)}"/>`}).join('')}</g>
<text class="n1" x="180" y="149" data-v="speed">—</text><text class="n3" x="180" y="168">m/s</text><text class="n2" x="180" y="106" data-v="mode"></text><text class="n3" x="180" y="205">BOOST</text>
${dial(180,136,150,-118,-62,'hyd')}${dial(180,136,150,62,118,'qnt')}
<text class="n3" x="62" y="126">HIDRÓG.</text><text class="n2" x="62" y="149" data-v="hyd">—</text><text class="n3" x="298" y="126">CUÁNT.</text><text class="n2" x="298" y="149" data-v="qnt">—</text></svg>
<div class="rds">${lee('alt','ALTITUD')}${lee('ground','AL SUELO')}${lee('climb','VERTICAL')}${lee('g','FUERZA G')}</div>
<div class="jp"><i></i><span data-v="jump">SALTO —</span></div></div>
<div class="ctl c4">${B('v_flightready','ready','LISTO')}${B('v_toggle_landing_system','gear','TREN')}${B('v_atc_request','atc','PERMISO')}${B('v_autoland','land','ATERRIZAR')}${B('v_master_mode_cycle_long','quantum','SCM / NAV')}${B('v_ifcs_throttle_swap_mode','cruise','CRUCERO')}${B('v_ifcs_vector_decoupling_toggle','decouple','DESACOPLE')}${B('v_vtol_toggle','vtol','VTOL')}${B('v_ifcs_speed_limiter_decrement','speed','VEL −')}${B('v_ifcs_speed_limiter_increment','speed','VEL +')}${B('v_lights','light','LUCES')}${B('v_starmap','map','MAPA')}${B('v_space_brake','brake','FRENO','w')}${B('v_afterburner','boost','BOOST','w')}${B('v_toggle_qdrive_engagement','jump','SALTO · MANTÉN','w4 hot')}</div>`],
combate:['Combate',`<div class="ins g"><svg class="big" viewBox="0 0 360 218"><g id="faces"></g><g class="nv" transform="translate(180 109) scale(1.12)">${NAVE}</g>
<text class="n3" x="44" y="88">ESCUDOS</text><text class="n1 s" x="44" y="118" data-v="shield">—</text><text class="n3" x="316" y="88">CASCO</text><text class="n1 s" x="316" y="118" data-v="hull">—</text></svg></div>
<div class="ctl c4">${B('v_weapon_countermeasure_decoy_launch','decoy','SEÑUELO','w2 hot')}${B('v_weapon_countermeasure_noise_launch','noise','RUIDO','w2 hot')}
<div class="st g"><button class="pb" data-s="v_weapon_preset_prev" aria-label="Grupo de armas anterior"><b>‹</b></button><div><i>GRUPO DE ARMAS</i><b data-v="preset">—</b></div><button class="pb" data-s="v_weapon_preset_next" aria-label="Siguiente grupo de armas"><b>›</b></button></div>
${B('v_target_cycle_in_view_fwd','targetLock','FIJAR')}${B('v_target_cycle_attacker_fwd','attacker','ATACANTE')}${B('v_target_cycle_hostile_fwd','hostile','HOSTIL')}${B('v_target_unlock','untarget','SOLTAR')}${B('v_weapon_increase_max_missiles','missileAdd','MISIL +')}${B('v_weapon_reset_max_missiles','missileReset','REINICIAR')}${B('v_weapon_gimbals_state_toggle','gimbal','GIMBAL')}${B('v_operator_mode_cycle_forward','nextR','MODO')}</div>`],
energia:['Energía',`<div class="ins g lm"><div class="lps">${['PLANTA','ARMAS','MOTORES','ESCUDOS','FRÍO','CUÁNTICO','RADAR'].map((t,i)=>`<div class="lp" data-l="${i}"><s></s>${t}</div>`).join('')}</div><p>El juego no publica cuánta energía tiene cada sistema: aquí ves si está encendido o averiado.</p></div>
<div class="ctl en">${col('weapons','ARMAS','weapon','v_power_toggle_weapons')}${col('engine','MOTORES','engine','v_power_toggle_thrusters')}${col('shields','ESCUDOS','shield','v_power_toggle_shields')}
<div class="ef">${B('v_power_throttle_down','boltDn','PLANTA −')}${B('v_engineering_assignment_reset','balance','IGUALAR')}${B('v_power_throttle_up','boltUp','PLANTA +')}${B('v_power_toggle','power','NAVE SÍ / NO')}</div></div>`],
mineria:['Minería',`<div class="ins g ls"><button class="pb" data-s="laser-" aria-label="Menos potencia del láser"><b>−</b></button><div>${ico('laser')}<i>POTENCIA DEL LÁSER</i></div><button class="pb" data-s="laser+" aria-label="Más potencia del láser"><b>+</b></button></div>
<div class="ctl c4">${B('v_toggle_mining_laser_fire','laser','LÁSER SÍ / NO','w4 hot')}${B('v_cycle_industrial_mode','mining','MODO','')}${B('v_toggle_mining_laser_type','laserSwap','CAMBIAR')}${B('v_mining_use_permanent_modifier','bolt','ALTO / BAJO')}${B('v_jettison_volatile_cargo','jettison','SOLTAR CARGA')}
<div class="ef e3">${B('v_mining_use_consumable1','mod1','MÓDULO 1')}${B('v_mining_use_consumable2','mod2','MÓDULO 2')}${B('v_mining_use_consumable3','mod3','MÓDULO 3')}</div>${B('v_toggle_scan_mode','scan','ESCANEO')}${B('v_dec_scan_focus_level','scan','ÁNGULO −')}${B('v_inc_scan_focus_level','scan','ÁNGULO +')}${B('v_scanning_trigger_scan','scan','ESCANEAR')}${B('v_invoke_ping','ping','PING · MANTÉN Y SUELTA','w4')}</div>`],
salvamento:['Chatarrería',`<div class="ins g ls"><button class="pb" data-s="laser-" aria-label="Menos potencia del haz"><b>−</b></button><div>${ico('salvage')}<i>POTENCIA DEL HAZ · RUEDA</i></div><button class="pb" data-s="laser+" aria-label="Más potencia del haz"><b>+</b></button></div>
<div class="ctl c4">${B('v_cycle_industrial_mode','mining','MODO','')}${B('v_salvage_toggle_fire_focused','salvage','HAZ SÍ / NO','w2 hot')}${B('v_salvage_cycle_modifiers_focused','laserSwap','MÓDULO')}
${B('v_salvage_toggle_fire_left','salvageL','HAZ IZQ.')}${B('v_salvage_toggle_fire_right','salvageR','HAZ DER.')}${B('v_salvage_toggle_fire_fracture','fracture','FRACTURAR')}${B('v_salvage_toggle_fire_disintegrate','disintegrate','DESINTEGRAR')}
${B('v_salvage_focus_all_heads','all','ENFOCAR TODOS')}${B('v_salvage_focus_left','salvageL','ENFOCAR IZQ.')}${B('v_salvage_focus_right','salvageR','ENFOCAR DER.')}${B('v_salvage_focus_fracture','fracture','ENFOCAR FRACTURA')}
${B('v_salvage_toggle_gimbal_mode','gimbal','GIMBAL')}${B('v_salvage_reset_gimbal','target','CENTRAR')}${B('v_salvage_toggle_beam_spacing_axis','axis','EJE DEL HAZ')}${B('v_toggle_scan_mode','scan','ESCANEO')}
${B('v_invoke_ping','ping','PING · MANTÉN Y SUELTA','w4')}</div>`],
piloto:['Piloto',`<div class="ins g"><div class="rgs">${ring('salud','SALUD','heart')}${ring('oxigeno','OXÍGENO','visor')}${ring('comida','COMIDA','food')}${ring('agua','AGUA','drop')}</div><div class="inf"><div data-i="lugar"></div><div data-i="crimen"></div><div data-i="saldo"></div><div data-i="mision"></div></div></div>
<div class="ctl c4">${B('mobiglas','mobiglas','MOBIGLAS')}${B('v_starmap','map','MAPA')}${B('toggle_contact','contacts','COMMLINK')}${B('pc_pit_inventory','inventory','INVENTARIO')}${B('toggleAttachHelmet','helmet','CASCO')}${B('visor_wipe','visor','VISOR')}${B('toggle_flashlight','flashlight','LINTERNA')}${B('pc_personal_thought','all','MENÚ')}${B('pl_exit','seat','LEVANTARSE · MANTÉN','w4')}</div>`]};
let el;
const q=s=>el.querySelector(s),num=x=>Math.round(x).toLocaleString('es-ES',{useGrouping:'always'}).replace(/\s/g,'.'),pc=x=>x==null?'—':Math.round(x*100)+'%';
const put=(k,t)=>{for(const e of el.querySelectorAll(`[data-v="${k}"]`))if(e.textContent!==t)e.textContent=t};
const lev=(x,w,b)=>x==null?'':x<=b?'bad':x<=w?'mid':'ok';
const arco=(k,x,w=.3,b=.1)=>{const e=q(`[data-a="${k}"]`);if(!e)return;e.style.strokeDasharray=`${Math.max(0,Math.min(1,x||0))*100} 200`;e.style.opacity=x>0?1:0;e.dataset.n=lev(x,w,b)};
const metros=x=>x==null?'—':Math.abs(x)>=1e4?(x/1000).toFixed(1).replace('.',',')+' km':num(x)+' m';
function open(root,id,wire){el=root;el.className='pn p-'+id;el.innerHTML=H[id][1];el.querySelectorAll('[data-s]').forEach(b=>wire(b,'sc:'+b.dataset.s,()=>false))}
function faces(l){const e=q('#faces');if(!e)return;const F=!l||!l.length?[[4,86],[94,176],[184,266],[274,356]].map(a=>[...a,null]):l.length===1?[[1,359,l[0]]]:l.length===2?[[-86,86,l[0]],[94,266,l[1]]]:[[-41,41,l[0]],[139,221,l[1]],[229,311,l[2]],[49,131,l[3]]];
 const h=F.map(([a,b,x])=>arc(180,109,92,a,b,'tr f')+(x>0?`<path class="fl f" data-n="${lev(x,.5,.2)}" d="${/d="([^"]+)/.exec(arc(180,109,92,a,a+(b-a)*Math.min(1,x),''))[1]}"/>`:'')+(x==null||l.length<2?'':`<text class="n3" x="${pt(180,109,76,(a+b)/2).split(' ')[0]}" y="${+pt(180,109,76,(a+b)/2).split(' ')[1]+4}">${pc(x)}</text>`)).join('');
 if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}}
function data(f){if(!el)return;const x=f||{},M=x.marks||{};
 put('speed',x.speed==null?'—':num(x.speed));put('mode',x.mode?({1:'NAV',2:'SCM',3:'SIGILO'}[x.mode]||'')+(x.spooled?'':'…'):'');
 for(const k of['hyd','qnt','shield','hull'])put(k,pc(x[k]));arco('boost',x.boost,.4,.15);arco('hyd',x.hyd);arco('qnt',x.qnt);
 put('alt',metros(x.alt));put('ground',metros(x.ground));put('climb',x.climb==null?'—':(x.climb>.5?'+':'')+num(x.climb)+' m/s');put('g',x.g==null?'—':x.g.toFixed(1).replace('.',',')+' G');
 const j=x.jump,J=q('.jp');if(J){const s=j&&Math.max(0,Math.round(j.eta));put('jump',!j?'SALTO —':{1:'SALTO APAGADO',2:'SALTO LISTO',3:`CALIBRANDO ${pc(j.ready)}${j.to?' · '+j.to:''}`,4:`${j.to||'EN SALTO'} · ${s/60|0}:${String(s%60).padStart(2,'0')}`,5:'SALTO ENFRIANDO'}[j.state]||'SALTO —');J.firstChild.style.width=(j&&j.state===3?j.ready*100:j&&(j.state===4||j.state===2)?100:0)+'%';J.dataset.e=j?j.state:0}
 const T=q('#tape');if(T){const h=x.heading;let o='';if(h!=null)for(let a=Math.ceil((h-40)/10)*10;a<=h+40;a+=10){const X=180+(a-h)*3,n=(a%360+360)%360;o+=`<path class="tk" d="M${X.toFixed(1)} 30v${n%30?4:7}"/>`+(n%30?'':`<text class="n3" x="${X.toFixed(1)}" y="22">${{0:'N',90:'E',180:'S',270:'O'}[n]||n}</text>`)}if(T.dataset.h!==o){T.dataset.h=o;T.innerHTML=o}}
 faces(x.faces);for(const[k,w,b]of[['shield',.5,.2],['hull',.6,.3]]){const e=q(`text[data-v=${k}]`);if(e)e.dataset.n=lev(x[k],w,b)}
 put('preset',x.preset||'—');
 for(const[k,n]of[['weapons','armas'],['engine','motores'],['shields','escudos']])put('p-'+k,x.power?(x.power[n]?'ENCENDIDO':'APAGADO'):'SÍ / NO');
 el.querySelectorAll('[data-l]').forEach(e=>{const s=x.lamps?.[e.dataset.l]||0;e.dataset.n=s>=5?'bad':s>=3?'mid':s===2?'off':s===1?'ok':''});
 for(const k of['salud','oxigeno','comida','agua']){const v=x.vital?.[k];put(k,pc(v));arco(k,v,.4,.15)}
 el.querySelectorAll('[data-i]').forEach(e=>{const t=x.info?.[e.dataset.i];const s=t?[t.Title,t.Val,t.Sub].join('|'):e.dataset.i;if(e.dataset.h===s)return;e.dataset.h=s;const i=document.createElement('i'),b=document.createElement('b'),m=document.createElement('small');const FU={oficial:['','Dato oficial del juego (telemetría)'],registro:['📄 ','Leído de tu Game.log'],pantalla:['👁️ ','Leído de la pantalla del juego'],estimado:['≈ ','Estimado, no es un dato del juego'],demo:['🧪 ','Demostración: dato de mentira']}[t?.Src]||['',''];e.title=FU[1];i.textContent=FU[0]+(t?t.Title:{lugar:'LUGAR',crimen:'CRIMEN',saldo:'SALDO',mision:'MISIÓN'}[e.dataset.i]);b.textContent=t?t.Val:'—';m.textContent=t?t.Sub:'';if(t)b.style.color=t.Color;e.replaceChildren(i,b,m)});
 el.querySelectorAll('[data-s]').forEach(b=>{const m=M[b.dataset.s]||'';b.classList.toggle('on',m==='on');b.classList.toggle('al',m==='alerta');const cm={v_weapon_countermeasure_decoy_launch:x.decoy,v_weapon_countermeasure_noise_launch:x.noise}[b.dataset.s];if(cm!==undefined||b.dataset.c){let e=b.querySelector('u');if(!e){e=document.createElement('u');b.append(e)}b.dataset.c=1;e.textContent=cm??'';b.classList.toggle('no',cm===0)}});
}
return{ids:Object.keys(H),name:k=>H[k][0],open,data}})();
