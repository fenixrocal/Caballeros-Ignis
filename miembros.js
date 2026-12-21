// 👥 Miembros de la Orden: los que pidieron salir con /perfil mostrar-en-web:Sí (Ignis sube datos/miembros.json)
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const SENDAS = { fuego: '🔥 Fuego', aire: '💨 Aire', tierra: '🌱 Tierra' };
  const PROF = { 'Minería': '⛏️', 'Chatarrería': '🛠️', Abastecedor: '⛽', Transportista: '📦', Mercenario: '🔫', Pirata: '🏴‍☠️' };
  let senda = '';
  let D = { miembros: [] };
  const mes = (ym) => {
    if (!ym) return '';
    const d = new Date(`${ym}-15T12:00:00`);
    return Number.isNaN(d.getTime()) ? ym : d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  };
  function ficha(m) {
    const ins = m.rangoN >= 1 && m.rangoN <= 10 ? `<img class="ins" src="img/rangos/rango-${m.rangoN}.webp?v=3" alt="" loading="lazy">` : '';
    return `<article class="tarjeta mb-ficha">
      <div class="mb-foto"><img class="av" src="${esc(m.avatar || 'img/favicon-orden.png')}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='img/favicon-orden.png'">${ins}</div>
      <h3>${esc(m.nombre)}</h3>
      <div class="mb-rango">${m.rango ? esc(m.rango) : 'Aspirante'} · nivel ${Number(m.nivel) || 0}</div>
      <div class="chips">
        ${(m.sendas || []).map((s) => `<span class="chip">${SENDAS[s] || esc(s)}</span>`).join('')}
        ${(m.profesiones || []).map((p) => `<span class="chip">${PROF[p] || '⚙️'} ${esc(p)}</span>`).join('')}
      </div>
      <div class="mb-pie">
        ${m.rsi ? `<a href="https://robertsspaceindustries.com/citizens/${encodeURIComponent(m.rsi)}" target="_blank" rel="noopener">✅ RSI: ${esc(m.rsi)}</a>` : ''}
        ${m.flota ? `<span>🚀 ${Number(m.flota)} en su colección</span>` : ''}
        ${m.desde ? `<span>📅 En la Orden desde ${esc(mes(m.desde))}</span>` : ''}
      </div>
    </article>`;
  }
  function pintar() {
    const q = norm($('mb-q').value.trim());
    const lista = D.miembros.filter((m) => (!senda || (m.sendas || []).includes(senda)) &&
      (!q || [m.nombre, m.rango, m.rsi, ...(m.profesiones || [])].some((x) => norm(x).includes(q))));
    $('mb-cuenta').textContent = `${lista.length} de ${D.miembros.length} caballeros`;
    $('mb-lista').innerHTML = lista.length ? lista.map(ficha).join('')
      : `<div class="tarjeta vacio"><div class="emoji">🛡️</div>${D.miembros.length ? 'Nadie coincide con eso.' : 'Todavía no hay caballeros en la lista. Sé el primero: en el Discord escribe <code>/perfil mostrar-en-web:Sí</code>.'}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#mb-sendas button');
    if (!b) return;
    senda = b.dataset.senda;
    document.querySelectorAll('#mb-sendas button').forEach((x) => x.classList.toggle('activa', x === b));
    pintar();
  });
  $('mb-q').addEventListener('input', pintar);
  Ignis.cargando($('mb-lista'), 'Cargando a los caballeros…');
  Ignis.datos('miembros').then((d) => { D = d && Array.isArray(d.miembros) ? d : { miembros: [] }; pintar(); })
    .catch(() => { D = { miembros: [] }; pintar(); });
})();
