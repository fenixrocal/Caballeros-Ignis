// 🎖️ Camino del Caballero (26 de diciembre de 2026): los diez rangos de la Orden en una línea.
// Rangos y niveles: ajustes.js (los mismos que usa el bot en config.rangos). Experiencia: la fórmula del bot
// (utils/niveles.js): subir del nivel N al N+1 pide 5·N² + 50·N + 100 XP; cada mensaje da de 8 a 12 XP,
// como mucho uno por minuto. «Tu nivel» lo escribes tú (lo ves con /nivel): no se lee del Discord ni se envía.
(() => {
  const $ = (id) => document.getElementById(id);
  const { num, esc } = Ignis;
  const paso = (n) => 5 * n * n + 50 * n + 100;
  const xpTotal = (nivel) => { let t = 0; for (let n = 0; n < nivel; n++) t += paso(n); return t; };
  const RANGOS = ((window.AJUSTES || {}).rangos || []).map(([nivel, nombre], i) => ({ nivel, nombre, i, xp: xpTotal(nivel) }));
  let elegido = 0, mio = (() => { try { const v = localStorage.getItem('camino-nivel'); return v == null ? null : Number(v); } catch { return null; } })();
  const actual = () => (mio == null ? -1 : RANGOS.reduce((a, r, i) => (mio >= r.nivel ? i : a), -1));

  function ficha(r) {
    const sig = RANGOS[r.i + 1];
    const falta = mio != null && mio < r.nivel ? xpTotal(r.nivel) - xpTotal(mio) : 0;
    return `<div class="cm-ficha" aria-live="polite">
      <img class="cm-ins-grande" src="img/rangos/rango-${r.i + 1}.webp?v=3" alt="Insignia de ${esc(r.nombre)}">
      <div><p class="cm-num">Rango ${r.i + 1} de ${RANGOS.length}</p><h2>${esc(r.nombre)}</h2>
        <ul class="cm-datos"><li><small>Nivel</small><b>${num(r.nivel)}</b></li><li><small>Experiencia total</small><b>${num(r.xp)} XP</b></li><li><small>Mensajes, más o menos</small><b>≈ ${num(Math.ceil(r.xp / 10))}</b></li></ul>
        <p class="nota">Unos ${num(Math.ceil(r.xp / 10))} minutos con mensajes (10 XP de promedio, uno por minuto). Las misiones y eventos de la Orden también dan experiencia.</p>
        ${falta > 0 ? `<p>📈 Desde tu nivel ${num(mio)} te faltan <b>${num(falta)} XP</b> (≈ ${num(Math.ceil(falta / 10))} mensajes).</p>` : mio != null ? '<p>✅ Ya llegaste a este rango.</p>' : ''}
        ${sig ? `<p class="nota">Lo siguiente: <b>${esc(sig.nombre)}</b> en el nivel ${num(sig.nivel)}.</p>` : '<p class="nota">🔥 El rango más alto de la Orden.</p>'}</div></div>
      <div class="cm-armadura"><h3>🛡️ Su armadura</h3><p class="nota">Ignis te la entrega en Discord cuando llegas a este rango.</p>
        <div class="cm-arm-fotos"><img src="img/rangos/personaje-${r.i + 1}.webp?v=1" alt="El Caballero con la armadura de ${esc(r.nombre)}" loading="lazy"><img src="img/rangos/armadura-${r.i + 1}.webp?v=1" alt="Las piezas de la armadura de ${esc(r.nombre)}" loading="lazy"></div></div>`;
  }

  function html() {
    if (!RANGOS.length) return '<p class="nota">No pude leer los rangos.</p>';
    const a = actual();
    return `
      <section class="tarjeta cm-mio"><label>🧭 ¿En qué nivel vas? <small>Escribe <code>/nivel</code> en el Discord y pon aquí el número</small>
        <input type="number" id="cm-nivel" min="0" max="200" inputmode="numeric" placeholder="Por ejemplo: 9" value="${mio ?? ''}"></label>
        <p class="nota">${a >= 0 ? `Vas en <b>${esc(RANGOS[a].nombre)}</b>${RANGOS[a + 1] ? `; el siguiente es <b>${esc(RANGOS[a + 1].nombre)}</b> en el nivel ${num(RANGOS[a + 1].nivel)}` : ''}.` : 'Solo se guarda en este navegador; no se lee del Discord.'}</p></section>
      <ol class="cm-linea" aria-label="Los diez rangos">${RANGOS.map((r) => `<li class="${r.i <= a ? 'logrado' : ''}${r.i === a ? ' actual' : ''}${r.i === elegido ? ' on' : ''}">
        <button type="button" data-r="${r.i}" aria-pressed="${r.i === elegido}"><img class="cm-ins" src="img/rangos/rango-${r.i + 1}.webp?v=3" alt="" loading="lazy"><b>${esc(r.nombre)}</b><small>nivel ${num(r.nivel)}${r.i === a ? ' · tú' : ''}</small></button></li>`).join('')}</ol>
      ${ficha(RANGOS[elegido])}
      <section class="tarjeta"><h2>✨ Cómo se sube</h2><ul>
        <li>Cada mensaje en el Discord da de 8 a 12 de experiencia, <b>como mucho uno por minuto</b>: el spam no sirve.</li>
        <li>Al llegar al nivel de un rango, Ignis te lo da solo. El rango por nivel no abre la Arena del Fénix: esa la da el staff (mira el <a href="codigo.html#unirse">Código</a>).</li>
        <li>Las <a href="misiones-orden.html">misiones de la Orden</a> y los eventos también dan experiencia.</li>
        <li>Con <code>/nivel</code> ves tu avance y con <code>/top</code> a los más activos.</li></ul></section>`;
  }
  const pintar = () => { $('cm-app').innerHTML = html(); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { elegido = Number(b.dataset.r); pintar(); $('cm-app').querySelector(`[data-r="${elegido}"]`)?.focus(); } });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'cm-nivel') return;
    const v = e.target.value === '' ? null : Math.max(0, Math.min(200, Math.floor(Number(e.target.value) || 0)));
    mio = v; try { v == null ? localStorage.removeItem('camino-nivel') : localStorage.setItem('camino-nivel', String(v)); } catch {}
    if (v != null) { const a = actual(); elegido = Math.min(RANGOS.length - 1, a + 1 >= 0 ? a + 1 : 0); }
    Ignis.dibujar($('cm-app'), html()); // cambia solo lo distinto: no se pierde el teclado
  });
  pintar();
})();
