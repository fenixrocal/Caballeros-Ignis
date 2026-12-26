'use strict';
// 🎯 Simulador Ignis: «Identifica la nave» (26 de diciembre de 2026, anexo 02 → A6). Práctica en el navegador con las
// imágenes oficiales de RSI del Astillero: no da fichas ni XP, no toca el juego y el récord queda en este navegador.
// Las naves que fallas vuelven a salir más seguido.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CLAVE = 'simulador-naves';
  const TAM = ['', 'Pequeña', 'Pequeña', 'Mediana', 'Grande', 'Grande', 'Capital'];
  let naves = [], est = { record: 0, fallas: {}, aciertos: 0, total: 0, nivel: 'normal', pregunta: 'nombre' };
  let actual = null, racha = 0, contestada = false;
  try { Object.assign(est, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch {} };
  const azar = (l) => l[Math.floor(Math.random() * l.length)];
  const mezclar = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  function elegirNave() {
    // las falladas pesan más (cada falla suma 3 boletos); nunca la misma dos veces seguidas
    const bolsa = [];
    for (const n of naves) { if (n === actual?.n) continue; const f = est.fallas[n.id] || 0; for (let i = 0; i < 1 + f * 3; i++) bolsa.push(n); }
    return azar(bolsa);
  }
  function opciones(n) {
    if (est.pregunta === 'fab') {
      const fabs = [...new Set(naves.map((x) => x.fab))].filter((f) => f !== n.fab);
      return mezclar([n.fab, ...mezclar(fabs).slice(0, 3)]);
    }
    let pool = naves.filter((x) => x !== n);
    if (est.nivel === 'normal') { const p = pool.filter((x) => x.tam === n.tam); if (p.length >= 3) pool = p; }
    if (est.nivel === 'dificil') { const p = pool.filter((x) => x.fab === n.fab); if (p.length >= 3) pool = p; else { const q = pool.filter((x) => x.tam === n.tam); if (q.length >= 3) pool = q; } }
    if (est.nivel === 'facil') { const p = pool.filter((x) => x.tam !== n.tam && x.fab !== n.fab); if (p.length >= 3) pool = p; }
    const nombres = [...new Set(mezclar(pool).map((x) => x.n))].slice(0, 3);
    return mezclar([n.n, ...nombres]);
  }

  function nueva() {
    const n = elegirNave();
    actual = { n, ops: opciones(n), bien: est.pregunta === 'fab' ? n.fab : n.n };
    contestada = false;
    $('sim-img').src = n.img; $('sim-img').alt = 'Una nave de Star Citizen: ¿cuál es?';
    $('sim-q').textContent = est.pregunta === 'fab' ? '¿Quién fabrica esta nave?' : '¿Qué nave es?';
    $('sim-ops').innerHTML = actual.ops.map((o, i) => `<button type="button" class="sim-op" data-op="${esc(o)}"><kbd>${i + 1}</kbd> ${esc(o)}</button>`).join('');
    $('sim-res').hidden = true; $('sim-sig').hidden = true;
    $('sim-ops').querySelector('button')?.focus({ preventScroll: true });
  }

  function contestar(o) {
    if (contestada) return; contestada = true;
    const ok = o === actual.bien, n = actual.n;
    est.total++;
    if (ok) { est.aciertos++; racha++; if (est.fallas[n.id]) est.fallas[n.id]--; if (!est.fallas[n.id]) delete est.fallas[n.id]; }
    else { racha = 0; est.fallas[n.id] = Math.min(5, (est.fallas[n.id] || 0) + 1); }
    if (racha > est.record) est.record = racha;
    guardar();
    for (const b of $('sim-ops').querySelectorAll('button')) {
      b.disabled = true;
      if (b.dataset.op === actual.bien) b.classList.add('bien'); else if (b.dataset.op === o) b.classList.add('mal');
    }
    $('sim-res').hidden = false;
    $('sim-res').className = 'sim-res ' + (ok ? 'bien' : 'mal');
    $('sim-res').innerHTML = `<b>${ok ? '✅ ¡Bien!' : `❌ Era: ${esc(actual.bien)}`}</b>
      <p><b>${esc(n.n)}</b> · ${esc(n.fab)} · ${esc(n.rol || 'sin rol')} · ${TAM[n.tam] || '—'}${n.dim ? ` · ${n.dim[0]} m de largo` : ''}${n.scu ? ` · ${n.scu} SCU` : ''}</p>
      <a href="astillero.html#nave=${encodeURIComponent(n.id)}">⚓ Verla en el Astillero</a>`;
    $('sim-sig').hidden = false; $('sim-sig').focus({ preventScroll: true });
    marcador();
  }

  function marcador() {
    $('sim-racha').textContent = racha;
    $('sim-record').textContent = est.record;
    $('sim-pct').textContent = est.total ? `${Math.round((est.aciertos / est.total) * 100)} %` : '—';
    $('sim-repasar').textContent = Object.keys(est.fallas).length;
  }

  $('sim-ops').addEventListener('click', (e) => { const b = e.target.closest('[data-op]'); if (b) contestar(b.dataset.op); });
  $('sim-sig').onclick = nueva;
  addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    if (!contestada && /^[1-4]$/.test(e.key)) { const o = actual?.ops[Number(e.key) - 1]; if (o) contestar(o); }
    else if (contestada && (e.key === 'Enter' || e.key === ' ') && document.activeElement !== $('sim-sig')) { e.preventDefault(); nueva(); }
  });
  for (const id of ['sim-nivel', 'sim-pregunta']) $(id).onchange = (e) => { est[id === 'sim-nivel' ? 'nivel' : 'pregunta'] = e.target.value; guardar(); racha = 0; marcador(); nueva(); };
  $('sim-borrar').onclick = () => { if (confirm('¿Borrar tu récord y las naves por repasar?')) { est = { ...est, record: 0, fallas: {}, aciertos: 0, total: 0 }; racha = 0; guardar(); marcador(); } };

  Ignis.datos('astillero').then((d) => {
    // una nave por imagen (las variantes que comparten foto confundirían), solo con imagen oficial
    const vistas = new Set();
    naves = Ignis.prepararNaves(d.naves).filter((n) => n.img && !vistas.has(n.img) && vistas.add(n.img));
    $('sim-nivel').value = est.nivel; $('sim-pregunta').value = est.pregunta;
    $('sim-cuantas').textContent = naves.length;
    marcador(); nueva();
  }).catch(() => { $('sim-q').textContent = 'No pude cargar las naves. Revisa tu internet y recarga.'; });
})();
