// 📋 Tablón de la Orden: misiones (operaciones), bitácora y notas de parche.
// Todo sale de ajustes.js (AJUSTES.misiones, AJUSTES.bitacora, AJUSTES.parches) y se escribe desde el panel.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  // Los textos admiten <b> e <i>, como el resto del panel; lo demás se muestra tal cual
  const texto = (s) => esc(s).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>');
  const ZONA = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const PROF = { mineria: '⛏️ Minería', chatarreria: '🔧 Chatarrería', abastecedor: '⛽ Abastecedor', transportista: '📦 Transportista', mercenario: '🎯 Mercenario', pirata: '🏴‍☠️ Pirata', combate: '⚔️ Combate', exploracion: '🔭 Exploración', todos: '🤝 Para todos' };
  const ESTADO = { abierta: '🟢 Plazas abiertas', llena: '🟡 Completa', hecha: '✅ Hecha', cancelada: '❌ Cancelada' };
  let tab = (location.hash || '#misiones').slice(1);

  const fecha = (iso, opciones) => (iso ? new Date(iso).toLocaleString('es-MX', opciones) : '');
  function falta(iso) {
    const ms = new Date(iso) - Date.now();
    if (Number.isNaN(ms)) return '';
    if (ms < 0) return 'ya empezó';
    const h = Math.floor(ms / 36e5), d = Math.floor(h / 24);
    if (d >= 2) return `faltan ${d} días`;
    if (h >= 1) return `faltan ${h} h ${Math.floor((ms % 36e5) / 6e4)} min`;
    return `faltan ${Math.max(1, Math.round(ms / 6e4))} min`;
  }
  const vacio = (emoji, t) => `<div class="tarjeta vacio"><div class="emoji">${emoji}</div>${t}</div>`;

  function misiones(A) {
    const lista = (A.misiones || []).slice().sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
    const ahora = Date.now() - 6 * 36e5; // las de hace menos de 6 h siguen arriba
    const proximas = lista.filter((m) => !['hecha', 'cancelada'].includes(m.estado) && new Date(m.fecha) >= ahora);
    const pasadas = lista.filter((m) => !proximas.includes(m)).reverse().slice(0, 6);
    const discord = esc(A.discord || 'https://discord.gg/hcDkEtE42a');
    const tarjeta = (m) => `
      <article class="tarjeta tb-mision ${m.estado === 'hecha' ? 'hecha' : ''}">
        <div class="tb-fecha"><div class="dia">${fecha(m.fecha, { day: 'numeric' })}</div><div class="mes">${fecha(m.fecha, { month: 'short' })}</div><div class="hora">${fecha(m.fecha, { hour: '2-digit', minute: '2-digit' })}</div></div>
        <div>
          <h3>${esc(m.titulo || 'Operación de la Orden')}</h3>
          <div class="chips">
            ${m.profesion && PROF[m.profesion] ? `<span class="chip">${PROF[m.profesion]}</span>` : ''}
            ${m.estado ? `<span class="chip ${m.estado === 'abierta' ? 'bien' : ''}">${ESTADO[m.estado] || esc(m.estado)}</span>` : ''}
            ${m.plazas ? `<span class="chip">👥 ${esc(m.plazas)} plazas</span>` : ''}
            ${m.lugar ? `<span class="chip">📍 ${esc(m.lugar)}</span>` : ''}
            ${m.lider ? `<span class="chip">🧭 Dirige: ${esc(m.lider)}</span>` : ''}
          </div>
          ${m.descripcion ? `<p class="tb-texto">${texto(m.descripcion)}</p>` : ''}
          ${proximas.includes(m) ? `<p class="tb-meta"><span class="tb-cuenta">⏳ ${falta(m.fecha)}</span> · Apúntate en el <a href="${discord}" target="_blank" rel="noopener">Discord</a> (canal de eventos).</p>` : ''}
        </div>
      </article>`;
    if (!lista.length) return vacio('⚔️', 'Todavía no hay operaciones en el tablón. Cuando el staff publique una, aparecerá aquí con la fecha en tu hora.');
    return (proximas.length ? proximas.map(tarjeta).join('') : vacio('🛰️', 'No hay operaciones próximas. Mira el Discord por si se arma algo.')) +
      (pasadas.length ? `<h2 style="margin:1rem 0 0">🕰️ Operaciones pasadas</h2>${pasadas.map(tarjeta).join('')}` : '');
  }

  function bitacora(A) {
    const lista = (A.bitacora || []).slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    if (!lista.length) return vacio('📖', 'La bitácora está vacía. Aquí irán las operaciones, logros y momentos de la Orden.');
    return lista.map((e) => `
      <article class="tarjeta tb-entrada ${e.imagen ? 'con-foto' : ''}">
        ${e.imagen ? `<img src="${esc(e.imagen)}" alt="" loading="lazy">` : ''}
        <div>
          <p class="tb-meta">📅 ${esc(fechaCorta(e.fecha))}${e.autor ? ` · ✍️ ${esc(e.autor)}` : ''}</p>
          <h3>${esc(e.titulo || 'Entrada de la bitácora')}</h3>
          <p class="tb-texto">${texto(e.texto)}</p>
        </div>
      </article>`).join('');
  }
  function fechaCorta(f) {
    if (!f) return '';
    const d = new Date(`${f}T12:00:00`);
    return Number.isNaN(d.getTime()) ? f : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function parches(A) {
    const lista = (A.parches || []).slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    if (!lista.length) return vacio('🛠️', 'Todavía no hay resúmenes de parches. Cuando salga uno, la Orden lo explica aquí en español.');
    return lista.map((p) => `
      <article class="tarjeta tb-parche">
        <h3>🛠️ ${esc(p.version || 'Parche')}</h3>
        <p class="tb-meta">📅 ${esc(fechaCorta(p.fecha))}${p.autor ? ` · ✍️ Resumen de ${esc(p.autor)}` : ''}</p>
        ${(p.puntos || []).length ? `<ul>${p.puntos.map((x) => `<li>${texto(x)}</li>`).join('')}</ul>` : ''}
        ${p.enlace ? `<p><a href="${esc(p.enlace)}" target="_blank" rel="noopener">📄 Notas completas en RSI (en inglés)</a></p>` : ''}
      </article>`).join('') +
      '<p class="nota">Los resúmenes los escribe la Orden con sus palabras. Las notas oficiales son de Roberts Space Industries.</p>';
  }

  function pintar() {
    const A = window.AJUSTES || {};
    document.querySelectorAll('#tb-tabs button').forEach((b) => b.classList.toggle('activa', b.dataset.tab === tab));
    $('tb-zona').textContent = tab === 'misiones' ? `🕒 Las horas se muestran en tu hora (${ZONA}).` : '';
    $('tb-contenido').innerHTML = tab === 'bitacora' ? bitacora(A) : tab === 'parches' ? parches(A) : misiones(A);
  }
  window.pintarTablon = pintar;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#tb-tabs button');
    if (!b) return;
    tab = b.dataset.tab;
    history.replaceState(null, '', `#${tab}`);
    pintar();
  });
  if (!['misiones', 'bitacora', 'parches'].includes(tab)) tab = 'misiones';
  pintar();
  setInterval(() => tab === 'misiones' && pintar(), 60e3); // la cuenta atrás se actualiza sola
})();
