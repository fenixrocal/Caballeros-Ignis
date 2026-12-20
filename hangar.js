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
  const ahora = Date.now();
  const e = estado(ahora);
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
  antes = e;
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
