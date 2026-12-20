// 🏛️ Executive Hangar: el mismo cálculo que /hangar de Ignis.
// El ciclo (65 min abierto / 120 cerrado) se retrasa 0,295 s por vuelta; se parte de una apertura conocida.
const H = {
  abiertoMin: 65, cerradoMin: 120, desfaseMs: 295, referencia: '2026-11-12T15:01:40.977-04:00',
  ...((window.AJUSTES || {}).hangar || {}),
};
const inicio = Date.parse(H.referencia);
const ciclo = (H.abiertoMin + H.cerradoMin) * 60e3 + (Number(H.desfaseMs) || 0);
const abierto = Math.round((ciclo * H.abiertoMin) / (H.abiertoMin + H.cerradoMin));
const cerrado = ciclo - abierto;

function estado(ahora = Date.now()) {
  const pos = (((ahora - inicio) % ciclo) + ciclo) % ciclo;
  const estaAbierto = pos < abierto;
  const falta = estaAbierto ? abierto - pos : ciclo - pos;
  const fase = estaAbierto ? abierto : cerrado;
  return { pos, estaAbierto, falta, fase, cambio: ahora + falta, siguienteApertura: ahora - pos + (estaAbierto ? ciclo : ciclo) };
}
const dos = (n) => String(n).padStart(2, '0');
const reloj = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), seg = s % 60;
  return h ? `${h}:${dos(m)}:${dos(seg)}` : `${dos(m)}:${dos(seg)}`;
};
const hora = (t) => new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
const dia = (t) => {
  const d = new Date(t), hoy = new Date();
  const man = new Date(); man.setDate(hoy.getDate() + 1);
  if (d.toDateString() === hoy.toDateString()) return 'Hoy';
  if (d.toDateString() === man.toDateString()) return 'Mañana';
  return d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' });
};
const minutos = (ms) => `${Math.round(ms / 60e3)} min`;

const $ = (id) => document.getElementById(id);
$('luces').innerHTML = '<div class="luz"></div>'.repeat(5);
$('marcas').innerHTML = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2, r1 = i % 5 ? 70 : 67, r2 = 73;
  return `<line x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + r2 * Math.sin(a)}" y2="${100 - r2 * Math.cos(a)}" stroke-width="${i % 5 ? 0.4 : 0.9}"/>`;
}).join('');
$('lt-abierto').textContent = `${minutos(abierto)}`;
$('lt-cerrado').textContent = `${minutos(cerrado)}`;
$('lt-ab').style.width = `${(abierto / ciclo) * 100}%`;

let avisar = localStorage.getItem('hangar-avisar') === '1' && 'Notification' in window && Notification.permission === 'granted';
let ultimoAviso = 0;
function notificar(texto) {
  if (!avisar) return;
  try { new Notification('🏛️ Executive Hangar', { body: texto, icon: document.querySelector('link[rel=icon]')?.href }); } catch {}
}

let antes = null;
function pintar() {
  const prueba = new URLSearchParams(location.search).get('prueba'); // ej. ?prueba=cerrado-0.5
  const ahora = Date.now();
  const e = prueba ? (() => { const [f, h] = prueba.split('-'); const ab = f === 'abierto'; const fase = ab ? abierto : cerrado; return { ...estado(ahora), estaAbierto: ab, fase, falta: fase * (1 - Number(h)) }; })() : estado(ahora);
  const pronto = e.falta <= 10 * 60e3;
  const escena = $('escena');
  escena.classList.toggle('abierto', e.estaAbierto && !pronto);
  escena.classList.toggle('cerrado', !e.estaAbierto && !pronto);
  escena.classList.toggle('pronto', pronto);
  $('estado').textContent = e.estaAbierto ? 'ABIERTO' : 'CERRADO';
  $('reloj').textContent = reloj(e.falta);
  $('sub').textContent = e.estaAbierto ? (pronto ? '⚠️ ¡cierra pronto!' : 'para que cierre') : pronto ? '🟡 ¡abre pronto!' : 'para que abra';
  $('hora-cambio').textContent = `${e.estaAbierto ? 'Cierra' : 'Abre'} a las ${hora(e.cambio)} (tu hora)`;
  const hecho = 1 - e.falta / e.fase;
  $('arco').setAttribute('stroke-dashoffset', String(502.65 * hecho));
  // 5 luces como en la puerta del juego:
  // cerrado → empiezan rojas y se pone una verde cada 24 min · abierto → las verdes se van apagando
  const n = Math.floor(hecho * 5);
  document.querySelectorAll('.luz').forEach((l, i) => {
    const verde = e.estaAbierto ? i >= n : i < n;
    l.classList.toggle('verde', verde);
    l.classList.toggle('roja', !e.estaAbierto && !verde);
  });
  $('lt-marca').style.left = `calc(${(e.pos / ciclo) * 100}% - 1px)`;
  document.title = `${e.estaAbierto ? '🟢' : '🔴'} ${reloj(e.falta)} · Executive Hangar`;
  // Avisos del navegador
  if (antes && antes.estaAbierto !== e.estaAbierto) notificar(e.estaAbierto ? '¡Está ABIERTO! A por el botín. 🔥' : 'Está CERRADO.');
  if (!e.estaAbierto && e.falta <= 10 * 60e3 && ahora - ultimoAviso > 30 * 60e3) { ultimoAviso = ahora; notificar('Abre en 10 minutos. ¡Vayan preparando las naves!'); }
  if (e.estaAbierto && e.falta <= 10 * 60e3 && ahora - ultimoAviso > 30 * 60e3) { ultimoAviso = ahora; notificar('Cierra en 10 minutos.'); }
  fenix(e, hecho);
  antes = e;
}

// 🔥 El fénix de la Orden.
// Cerrado: nace como brasa y crece, se enciende y abre las alas mientras se acerca la apertura.
// Abierto: arde al máximo y, a medida que se acaba el tiempo, pierde fuerza hasta volverse ceniza.
const mezcla = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const rgb = (c) => `rgb(${c.join(',')})`;
const COL = { brasa: [[140, 40, 20], [70, 15, 8], [160, 50, 25]], fuego: [[255, 214, 110], [255, 90, 30], [255, 140, 60]], ceniza: [[120, 118, 115], [60, 58, 56], [90, 88, 85]] };
let chispasModo = '';
function fenix(e, hecho) {
  const svg = document.getElementById('fenix');
  if (!svg) return;
  // vida: 0 = cenizas · 1 = fénix completo
  const vida = e.estaAbierto ? 1 - Math.pow(hecho, 2.2) : Math.pow(hecho, 1.15);
  const escala = e.estaAbierto ? 0.78 + 0.2 * vida : 0.3 + 0.68 * vida;
  // alas: plegadas (60°) → abiertas (-14°); al morir caen
  const ala = e.estaAbierto ? -14 + (1 - vida) * 70 : 60 - vida * 74;
  const [claro, oscuro, brillo] = e.estaAbierto
    ? COL.fuego.map((c, i) => mezcla(COL.ceniza[i], c, Math.min(1, vida * 1.4)))
    : COL.fuego.map((c, i) => mezcla(COL.brasa[i], c, vida));
  svg.style.setProperty('--fx-claro', rgb(claro));
  svg.style.setProperty('--fx-oscuro', rgb(oscuro));
  svg.style.setProperty('--fx-brillo', rgb(brillo));
  svg.style.opacity = String(0.55 + 0.45 * Math.max(vida, 0.25));
  document.getElementById('fx-ave').setAttribute('transform', `translate(100 ${e.estaAbierto ? 92 + (1 - vida) * 16 : 112 - vida * 20}) scale(${escala.toFixed(3)})`);
  document.getElementById('fx-ala-i').setAttribute('transform', `translate(-6 -6) rotate(${ala.toFixed(1)})`);
  document.getElementById('fx-ala-d').setAttribute('transform', `translate(6 -6) scale(-1 1) rotate(${ala.toFixed(1)})`);
  document.getElementById('fx-aura').setAttribute('r', String(30 + 45 * vida));
  // chispas que suben (vivo) o ceniza que cae (muriendo)
  const modo = e.estaAbierto && vida < 0.45 ? 'ceniza' : vida > 0.35 ? 'chispas' : 'brasa';
  if (modo !== chispasModo) {
    chispasModo = modo;
    const n = modo === 'brasa' ? 4 : 14;
    document.getElementById('fx-chispas').innerHTML = Array.from({ length: n }, () => {
      const x = 30 + Math.random() * 40, dx = (Math.random() - 0.5) * 60;
      const c = modo === 'ceniza' ? '#9a948c' : modo === 'brasa' ? '#ff6a2a' : (Math.random() < 0.5 ? '#ffd36b' : '#ff8a3d');
      return `<i style="left:${x}%;--x:${dx}px;--t:${(2.4 + Math.random() * 2.6).toFixed(1)}s;--d:${(-Math.random() * 5).toFixed(1)}s;--c:${c};--anim:${modo === 'ceniza' ? 'fx-cae' : 'fx-sube'}"></i>`;
    }).join('');
  }
  const leyenda = document.getElementById('fx-leyenda');
  if (leyenda) leyenda.textContent = e.estaAbierto
    ? (vida > 0.6 ? '🔥 El fénix arde: el hangar está abierto.' : vida > 0.2 ? '🕯️ El fénix se apaga: el hangar va a cerrar.' : '🌫️ El fénix se vuelve ceniza…')
    : (vida < 0.15 ? '🌑 Cenizas: el fénix volverá a nacer cuando se acerque la apertura.' : vida < 0.7 ? '✨ El fénix está renaciendo de sus cenizas.' : '🔥 El fénix está por despertar: ¡abre pronto!');
}

function proximas() {
  const e = estado();
  const lista = [];
  let t = e.estaAbierto ? e.cambio - abierto + ciclo : e.cambio;
  if (e.estaAbierto) lista.push(`<li>🟢 <b>Ahora</b> · abierto hasta las <b>${hora(e.cambio)}</b></li>`);
  for (let i = 0; i < 8; i++, t += ciclo) lista.push(`<li><b>${dia(t)}</b> · ${hora(t)} → ${hora(t + abierto)}</li>`);
  $('proximas').innerHTML = lista.join('');
}

function botonAvisar() {
  $('avisar').textContent = avisar ? '🔕 Ya no me avises' : '🔔 Avísame 10 min antes';
}
$('avisar').onclick = async () => {
  if (avisar) { avisar = false; localStorage.removeItem('hangar-avisar'); return botonAvisar(); }
  if (!('Notification' in window)) { $('aviso-estado').textContent = '❌ Este navegador no deja mandar avisos. En iPhone, primero añade la web a la pantalla de inicio.'; return; }
  const p = await Notification.requestPermission();
  avisar = p === 'granted';
  if (avisar) { localStorage.setItem('hangar-avisar', '1'); notificar('Listo: te aviso 10 minutos antes de que abra o cierre.'); }
  else $('aviso-estado').textContent = '❌ No diste permiso para los avisos. Puedes activarlo en los ajustes del navegador.';
  botonAvisar();
};

botonAvisar();
pintar();
proximas();
setInterval(pintar, 1000);
setInterval(proximas, 60e3);
