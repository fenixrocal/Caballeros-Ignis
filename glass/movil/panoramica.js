'use strict';
// ↔️ Modo panorámico de Ignis Glass (26 de diciembre de 2026, paquete de Codex → P2): dos cabinas lado a lado para una
// pantalla ancha o un panel táctil (por ejemplo una segunda pantalla de 2560 × 720). Usa las mismas plantillas y cabinas
// del Glass (cabina.js) y los mismos datos (/m/panel). Los botones mandan una acción cada uno, como en el celular.
(() => {
  const $ = (s) => document.querySelector(s);
  const CLAVE = 'glass-panoramica';
  // Combinaciones por oficio: [izquierda, derecha]
  const OFICIOS = { '✈️ Vuelo': ['p:navegacion', 'p:ingenieria'], '⚔️ Combate': ['p:combate', 'p:navegacion'], '⛏️ Minería': ['p:mineria', 'p:navegacion'], '♻️ Chatarrería': ['p:chatarreria', 'p:navegacion'], '🩺 Médico': ['p:medicina', 'p:apie'] };
  let est = { lados: OFICIOS['✈️ Vuelo'], ancho: '' };
  try { Object.assign(est, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch {} };
  let cabs = [];
  const opciones = () => [...Object.entries(CAB.PLANTILLAS).map(([k, [n]]) => [`p:${k}`, n]), ...cabs.map((c) => [`c:${c.id}`, '🛩️ ' + c.nombre])];
  const cabina = (v) => (v.startsWith('c:') ? cabs.find((c) => 'c:' + c.id === v) : CAB.desdePlantilla(v.slice(2), 'tableta')) || CAB.desdePlantilla('navegacion', 'tableta');

  // Botones: una pulsación = una acción (igual que movil.js)
  const post = (u, b) => fetch(u, { method: 'POST', headers: { 'X-Deck': '1' }, body: JSON.stringify(b) });
  let fila = Promise.resolve();
  const msg = (t) => { const m = $('#msg'); m.textContent = t; m.hidden = false; clearTimeout(msg.t); msg.t = setTimeout(() => { m.hidden = true; }, 4000); };
  const enviar = (k, down) => { fila = fila.then(() => post('/m/press?pr=0&pg=0', { K: k, Long: false, Down: down })).catch(() => msg('No llegó al PC. Revisa el Wi-Fi.')); };
  function wire(b, k) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); navigator.vibrate?.(12); enviar(k, true); });
    const fin = () => { if (!b.classList.contains('dn')) return; b.classList.remove('dn'); enviar(k, false); };
    b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', fin); b.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function pintar() {
    $('#pz').className = 'pz ' + (est.ancho || '');
    document.querySelectorAll('[data-ancho]').forEach((b) => b.classList.toggle('on', b.dataset.ancho === est.ancho));
    $('#pz-oficios').innerHTML = Object.keys(OFICIOS).map((n) => `<button type="button" data-oficio="${n}" class="${OFICIOS[n].join() === est.lados.join() ? 'on' : ''}">${n}</button>`).join('');
    [0, 1].forEach((i) => {
      const s = $(`#pz-s${i}`); s.innerHTML = opciones().map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); s.value = est.lados[i];
      if (s.value !== est.lados[i]) { est.lados[i] = s.value; }
      const el = $(`#pz-p${i}`); el.className = 'pn'; CAB.dibujar(el, cabina(est.lados[i]), { wire }); CAB.datos(el, null);
      el.parentElement.hidden = i === 1 && est.ancho === 'uno';
    });
  }
  document.addEventListener('change', (e) => { const m = /^pz-s(\d)$/.exec(e.target.id); if (m) { est.lados[+m[1]] = e.target.value; guardar(); pintar(); } });
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-oficio]'); if (o) { est.lados = [...OFICIOS[o.dataset.oficio]]; guardar(); pintar(); return; }
    const a = e.target.closest('[data-ancho]'); if (a) { est.ancho = a.dataset.ancho; guardar(); pintar(); }
  });

  async function tick() {
    try {
      const r = await fetch('/m/panel');
      if (r.status === 401) { $('#pz-aviso').hidden = false; $('#pz-aviso').textContent = '🔒 Este aparato no está emparejado. Ábrelo desde el código o el QR del Glass en el PC.'; $('#pz-dot').className = ''; return; }
      const s = await r.json(); $('#pz-dot').className = 'on';
      document.documentElement.dataset.tema = s.theme || 'forja';
      $('#pz-aviso').hidden = !(s.f?.demo || !s.live);
      $('#pz-aviso').textContent = s.f?.demo ? '🧪 MODO DEMOSTRACIÓN: estos datos son de mentira, para probar. Se apaga en el PC.' : 'Esperando datos de Star Citizen. Los botones ya funcionan.';
      if (s.f) window.ALERTAS?.(s.f);
      [0, 1].forEach((i) => CAB.datos($(`#pz-p${i}`), s.f));
    } catch { $('#pz-dot').className = ''; }
  }
  fetch('/m/cabinas').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((l) => { cabs = l || []; pintar(); tick(); setInterval(() => { if (!document.hidden) tick(); }, 400); });
  if (!window.CAT) fetch('/sc.json').then((r) => r.json()).then((l) => { window.CAT = Object.fromEntries(l.map((a) => [a.id, a])); pintar(); }).catch(() => {});
})();
