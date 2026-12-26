'use strict';
// 🚀 Mi flota (26 de diciembre de 2026, anexo 02 → A2): tus naves una al lado de la otra, a escala por sus medidas
// (largo × ancho × alto de datos/astillero.json). Las figuras son genéricas (no es la forma real de la nave ni un
// modelo del juego); las fotos oficiales de RSI van aparte y se marcan «no a escala». Todo se guarda en este navegador.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 0) => (v == null ? '—' : Number(v).toLocaleString('es-MX', { maximumFractionDigits: d }));
  const CLAVE = 'ignis-flota';
  const COLORES = ['#ff8a3d', '#4fd1ff', '#ffd27a', '#b48cff', '#7ee08a', '#ff6b8b', '#9aa7ff', '#f6a35b'];
  let D = null, est = { lista: [], agrupar: 'tam', vista: 'arriba', zoom: 1, nombres: true };

  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch {} };
  const nave = (id) => D.find((n) => n.id === id);
  const items = () => est.lista.map((x) => ({ ...x, n: nave(x.id) })).filter((x) => x.n);

  function cargarEstado() {
    try { Object.assign(est, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch {}
    if (!est.lista.length) { // la primera vez, con las naves de Mi hangar del Astillero
      let h = []; try { h = JSON.parse(localStorage.getItem('astillero-hangar')) || []; } catch {}
      est.lista = h.filter(nave).map((id) => ({ id, c: 1 }));
    }
  }

  const grupoDe = (n) => ({
    tam: n.tierra ? '🚙 Vehículos' : ['', 'Pequeñas', 'Pequeñas', 'Medianas', 'Grandes', 'Grandes', 'Capitales'][n.tam] || 'Otras',
    fab: n.fab || 'Sin fabricante',
    rol: (n.rol || 'Sin rol').split(/\s*\/\s*/)[0],
    nada: 'Mi flota',
  }[est.agrupar]);

  // ===== Dibujo a escala =====
  function dibujo() {
    const cv = $('fl-lienzo'), cx = cv.getContext('2d');
    const anchoCss = cv.parentElement.clientWidth;
    const l = items();
    const grupos = new Map();
    for (const x of l.sort((a, z) => z.n.dim[0] - a.n.dim[0])) {
      const g = grupoDe(x.n); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(x);
    }
    // escala: la nave más larga ocupa como mucho el 80 % del ancho (con zoom)
    const largo = Math.max(20, ...l.map((x) => x.n.dim[0]));
    const m = (anchoCss * 0.8 / largo) * est.zoom; // píxeles por metro
    const alto = (n) => (est.vista === 'arriba' ? n.dim[1] : n.dim[2]);
    // acomodar por filas
    const sep = 14, pad = 16, filas = [];
    let y = pad + 34;
    for (const [g, xs] of grupos) {
      filas.push({ titulo: `${g} · ${xs.reduce((s, x) => s + x.c, 0)}`, y }); y += 24;
      let xpos = pad, filaAlto = 0;
      for (const x of xs) {
        const w = Math.max(6, x.n.dim[0] * m), h = Math.max(4, alto(x.n) * m);
        if (xpos + w > anchoCss - pad && xpos > pad) { y += filaAlto + sep + (est.nombres ? 30 : 0); xpos = pad; filaAlto = 0; }
        filas.push({ x, px: xpos, py: y, w, h });
        xpos += w + sep; filaAlto = Math.max(filaAlto, h);
      }
      y += filaAlto + sep + (est.nombres ? 34 : 6);
    }
    const altoCss = Math.max(220, y + 40);
    const r = devicePixelRatio || 1;
    cv.width = anchoCss * r; cv.height = altoCss * r; cv.style.height = altoCss + 'px';
    cx.setTransform(r, 0, 0, r, 0, 0);
    pintar(cx, anchoCss, altoCss, filas, m, l.length);
  }

  function pintar(cx, W, H, filas, m, hay) {
    cx.fillStyle = '#100c0a'; cx.fillRect(0, 0, W, H);
    // rejilla tenue cada 10 m
    cx.strokeStyle = 'rgba(79,209,255,.07)'; cx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 10 * m) { cx.beginPath(); cx.moveTo(gx, 0); cx.lineTo(gx, H); cx.stroke(); }
    cx.font = '700 14px system-ui, sans-serif'; cx.fillStyle = '#ffd27a';
    cx.fillText(`🚀 Mi flota · vista ${est.vista === 'arriba' ? 'desde arriba (largo × ancho)' : 'de lado (largo × alto)'}`, 16, 22);
    if (!hay) { cx.fillStyle = '#cdbfb2'; cx.font = '15px system-ui, sans-serif'; cx.fillText('Agrega naves con el buscador de arriba.', 16, 60); }
    let i = 0;
    for (const f of filas) {
      if (f.titulo) { cx.fillStyle = '#cdbfb2'; cx.font = '700 13px system-ui, sans-serif'; cx.fillText(f.titulo.toUpperCase(), 16, f.y + 4); continue; }
      const c = COLORES[i++ % COLORES.length], { px, py, w, h, x } = f;
      silueta(cx, px, py, w, h, c);
      if (x.c > 1) { cx.fillStyle = '#fff'; cx.font = '800 12px system-ui, sans-serif'; cx.fillText(`×${x.c}`, px + w - 22, py - 4); }
      if (est.nombres) {
        cx.fillStyle = '#f3ece6'; cx.font = '600 12px system-ui, sans-serif';
        const t = x.n.n.length > 22 ? x.n.n.slice(0, 21) + '…' : x.n.n;
        cx.fillText(t, px, py + h + 14);
        cx.fillStyle = '#cdbfb2'; cx.font = '11px system-ui, sans-serif';
        cx.fillText(`${num(x.n.dim[0], 1)} m`, px, py + h + 27);
      }
    }
    // regla
    const paso = [5, 10, 25, 50, 100, 200][[5, 10, 25, 50, 100, 200].findIndex((p) => p * m >= 60)] || 200;
    const ry = H - 18;
    cx.strokeStyle = '#ffd27a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(16, ry); cx.lineTo(16 + paso * m, ry); cx.stroke();
    cx.beginPath(); cx.moveTo(16, ry - 5); cx.lineTo(16, ry + 5); cx.moveTo(16 + paso * m, ry - 5); cx.lineTo(16 + paso * m, ry + 5); cx.stroke();
    cx.fillStyle = '#ffd27a'; cx.font = '12px system-ui, sans-serif'; cx.fillText(`${paso} m`, 22 + paso * m, ry + 4);
    cx.fillStyle = '#cdbfb2'; cx.textAlign = 'right';
    cx.fillText('Caballeros Ignis · figuras genéricas a escala por medidas, no la forma real', W - 12, ry + 4);
    cx.textAlign = 'left';
  }

  // Figura genérica: casco con proa en punta hacia la derecha (no es la forma de ninguna nave)
  function silueta(cx, x, y, w, h, c) {
    const proa = Math.min(w * 0.22, h * 0.9);
    cx.beginPath();
    cx.moveTo(x, y + h * 0.18); cx.lineTo(x + w - proa, y); cx.lineTo(x + w, y + h / 2); cx.lineTo(x + w - proa, y + h); cx.lineTo(x, y + h * 0.82); cx.closePath();
    const g = cx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, c + 'cc'); g.addColorStop(1, c + '44');
    cx.fillStyle = g; cx.fill(); cx.strokeStyle = c; cx.lineWidth = 1.5; cx.stroke();
  }

  // ===== Lista, fotos y resumen =====
  function pintarLista() {
    const l = items();
    $('fl-lista').innerHTML = l.length ? l.map((x) => `<li><span><b>${esc(x.n.n)}</b><small>${esc(x.n.fab)} · ${num(x.n.dim[0], 1)} × ${num(x.n.dim[1], 1)} × ${num(x.n.dim[2], 1)} m</small></span>
      <span class="fl-c"><button type="button" data-menos="${esc(x.id)}" aria-label="Una menos">−</button><b>×${x.c}</b><button type="button" data-mas="${esc(x.id)}" aria-label="Una más">＋</button>
      <a class="boton chico" href="astillero.html#nave=${encodeURIComponent(x.id)}" title="Abrir en el Astillero">⚓</a><button type="button" data-quitar="${esc(x.id)}" aria-label="Quitar">✕</button></span></li>`).join('')
      : '<li class="nota">Todavía no hay naves. Búscalas arriba o ábrelas en el Astillero (se agregan las de Mi hangar).</li>';
    const total = l.reduce((s, x) => s + x.c, 0), scu = l.reduce((s, x) => s + (x.n.scu || 0) * x.c, 0);
    const tri = (n) => { const c = (n.crew || []).filter((v) => v > 0); return c.length ? [Math.min(...c), Math.max(...c)] : [1, 1]; };
    const crewMin = l.reduce((s, x) => s + tri(x.n)[0] * x.c, 0), crewMax = l.reduce((s, x) => s + tri(x.n)[1] * x.c, 0);
    const roles = new Map(); for (const x of l) { const r = (x.n.rol || 'Sin rol').split(/\s*\/\s*/)[0]; roles.set(r, (roles.get(r) || 0) + x.c); }
    $('fl-resumen').innerHTML = `<div><small>Naves</small><b>${total}</b><span>${l.length} distintas</span></div>
      <div><small>Carga oficial</small><b>${num(scu)} SCU</b><span>la suma de las bodegas de fábrica</span></div>
      <div><small>Tripulación</small><b>${crewMin === crewMax ? crewMin : `${crewMin}–${crewMax}`}</b><span>mínima–máxima de los datos</span></div>
      <div><small>Roles</small><b>${roles.size}</b><span>${[...roles].sort((a, z) => z[1] - a[1]).slice(0, 4).map(([r, c]) => `${esc(r)} ×${c}`).join(' · ') || '—'}</span></div>`;
    $('fl-fotos').innerHTML = l.map((x) => x.n.img ? `<figure><img src="${esc(x.n.img)}" alt="${esc(x.n.n)}" loading="lazy"><figcaption>${esc(x.n.n)}${x.c > 1 ? ` ×${x.c}` : ''}</figcaption></figure>` : `<figure class="sin"><span>🚀</span><figcaption>${esc(x.n.n)}</figcaption></figure>`).join('');
    $('fl-fotos-caja').hidden = !l.length;
  }
  function todo() { pintarLista(); dibujo(); guardar(); }

  function agregar(nombre) {
    const n = D.find((x) => x.n.toLowerCase() === nombre.trim().toLowerCase());
    if (!n) return false;
    const x = est.lista.find((y) => y.id === n.id);
    if (x) x.c++; else est.lista.push({ id: n.id, c: 1 });
    todo(); return true;
  }

  function exportar() {
    const cv = $('fl-lienzo'), a = document.createElement('a');
    a.download = 'mi-flota-caballeros-ignis.png'; a.href = cv.toDataURL('image/png'); a.click();
  }

  Ignis.datos('astillero').then((d) => {
    D = Ignis.prepararNaves(d.naves).filter((n) => n.dim?.length === 3);
    cargarEstado();
    $('fl-naves').innerHTML = D.map((n) => `<option value="${esc(n.n)}">`).join('');
    $('fl-agrupar').value = est.agrupar; $('fl-zoom').value = est.zoom; $('fl-nombres').checked = est.nombres;
    document.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === est.vista)));
    $('fl-buscar').addEventListener('change', (e) => { if (agregar(e.target.value)) e.target.value = ''; });
    $('fl-buscar').addEventListener('keydown', (e) => { if (e.key === 'Enter' && agregar(e.target.value)) e.target.value = ''; });
    $('fl-lista').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.dataset.mas || b.dataset.menos || b.dataset.quitar, x = est.lista.find((y) => y.id === id); if (!x) return;
      if (b.dataset.mas) x.c++;
      else if (b.dataset.menos) x.c = Math.max(1, x.c - 1);
      else est.lista = est.lista.filter((y) => y !== x);
      todo();
    });
    $('fl-agrupar').onchange = (e) => { est.agrupar = e.target.value; todo(); };
    $('fl-zoom').oninput = (e) => { est.zoom = Number(e.target.value); dibujo(); guardar(); };
    $('fl-nombres').onchange = (e) => { est.nombres = e.target.checked; todo(); };
    document.querySelectorAll('[data-vista]').forEach((b) => b.onclick = () => { est.vista = b.dataset.vista; document.querySelectorAll('[data-vista]').forEach((y) => y.setAttribute('aria-pressed', String(y === b))); todo(); });
    $('fl-hangar').onclick = () => { let h = []; try { h = JSON.parse(localStorage.getItem('astillero-hangar')) || []; } catch {} for (const id of h) if (nave(id) && !est.lista.some((y) => y.id === id)) est.lista.push({ id, c: 1 }); todo(); };
    $('fl-vaciar').onclick = () => { if (confirm('¿Quitar todas las naves de tu flota?')) { est.lista = []; todo(); } };
    $('fl-png').onclick = exportar;
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(dibujo, 150); });
    todo();
  }).catch(() => { $('fl-lista').innerHTML = '<li class="nota">No pude cargar las naves. Revisa tu internet y recarga.</li>'; });
})();
