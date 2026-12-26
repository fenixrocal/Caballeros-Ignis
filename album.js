// 🎴 Mi álbum: las cartas, barajas, personajes, insignias y la cartera de fichas de cada miembro.
// Lee datos/miembros.json (lo sube Ignis cada 30 min, solo de quien eligió salir en la web con /perfil mostrar-en-web:Sí).
// La web no tiene login: aquí se MIRA; las barajas se arman aquí y se pasan a Discord con un código (/arena baraja-pegar).
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const num = (n) => Number(n || 0).toLocaleString('es-MX');
  const YO = 'album-yo';
  const INS = [
    ['primera-carta', 'Primera carta'], ['alquimista-holo', 'Alquimista holo'], ['trato-cumplido', 'Trato cumplido'],
    ['mercader-de-la-orden', 'Mercader de la Orden'], ['primera-victoria', 'Primera victoria'], ['campeon-de-la-arena', 'Campeón de la Arena'],
  ];
  const VAR = { normal: 'Normal', holo: '✨ Holo', ignis: '🔥 Edición Ignis', fotografo: '📸 Fotógrafo' };
  const RANURA = { undersuit: '🩲 Undersuit', casco: '🪖 Casco', torso: '🛡️ Torso', brazos: '💪 Brazos', piernas: '🦵 Piernas', mochila: '🎒 Mochila', principal: '🔫 Principal', secundaria: '🔫 Secundaria', cura: '💉 Cura' };
  let K = null, miembros = [], m = null, nueva = [];
  const porId = () => K._porId || (K._porId = new Map(K.D.cartas.map((c) => [c.id, c])));
  const separar = (x) => { const [id, v] = String(x).split('@'); return { id, v: v || 'normal' }; };

  // ---------- Cartera (se abre y se cierra) ----------
  function pintarCartera() {
    const f = m.album?.fichas ?? 0;
    $('al-cartera').innerHTML = `<button type="button" class="al-cartera" id="al-abrir" aria-expanded="false" aria-label="Abrir la cartera: ${num(f)} fichas">
        <span class="fondo"></span><span class="tapa"></span>
        <span class="dentro"><img src="img/fichas/ficha-pila.webp" alt=""><b id="al-fichas">0</b><small>Fichas de la Orden</small></span>
        <span class="monedas">${Array.from({ length: Math.min(8, Math.max(1, Math.ceil(f / 25))) }, (_, i) => `<img src="img/fichas/ficha-frente.webp" alt="" style="--i:${i}">`).join('')}</span>
      </button>
      <p class="nota" id="al-cartera-txt">👆 Toca la cartera para abrirla.</p>`;
    $('al-abrir').onclick = () => {
      const c = $('al-abrir'), abierta = c.classList.toggle('abierta');
      c.setAttribute('aria-expanded', String(abierta));
      $('al-cartera-txt').textContent = abierta ? (f >= 100 ? '💰 ¡Qué cartera tan llena! Toca para cerrarla.' : f > 0 ? '🪙 Sigue juntando con misiones, eventos y la carta diaria. Toca para cerrarla.' : '🕸️ Está vacía… gana fichas con /carta diaria. Toca para cerrarla.') : '👆 Toca la cartera para abrirla.';
      if (abierta) contar($('al-fichas'), f); else $('al-fichas').textContent = '0';
    };
  }
  function contar(el, hasta) {
    const t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900;
    const paso = (t) => { const p = dur ? Math.min(1, (t - t0) / dur) : 1; el.textContent = num(Math.round(hasta * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }

  // ---------- Resumen, insignias y cartas ----------
  function pintarResumen() {
    const a = m.album, c = a?.c || {};
    const tiene = new Set(Object.keys(c));
    // Las cartas secretas (la de la Crónica) solo cuentan y se ven cuando ya las tienes
    const cuenta = (x) => !x.secreta || tiene.has(x.id);
    const cols = Object.entries(K.D.colecciones).filter(([k]) => K.D.cartas.some((x) => x.col === k && cuenta(x))).map(([k, n]) => {
      const total = K.D.cartas.filter((x) => x.col === k && cuenta(x)).length, mias = K.D.cartas.filter((x) => x.col === k && tiene.has(x.id)).length;
      return `<div class="al-col"><span>${esc(n)}</span><i style="--p:${total ? (mias / total) * 100 : 0}%"></i><b>${mias}/${total}</b></div>`;
    }).join('');
    const ins = new Set(a?.ins || []);
    $('al-resumen').innerHTML = `<div class="al-cifras"><div><b>${num(tiene.size)}</b><small>de ${num(K.D.cartas.filter((x) => !x.secreta || tiene.has(x.id)).length)} cartas</small></div><div><b>${num(Object.values(c).reduce((t, v) => t + Object.values(v).reduce((s, n) => s + n, 0), 0))}</b><small>copias en total</small></div><div><b>${num(a?.duelo?.v ?? 0)}</b><small>duelos ganados</small></div></div>
      <div class="al-cols">${cols}</div>
      <h3>🏅 Insignias · ${INS.filter(([k]) => ins.has(k)).length}/${INS.length}</h3>
      <div class="al-ins">${INS.map(([k, n]) => `<figure class="${ins.has(k) ? 'si' : ''}"><img src="img/insignias/${k}${ins.has(k) ? '' : '-bloqueada'}.webp" alt="" loading="lazy"><figcaption>${esc(n)}</figcaption></figure>`).join('')}</div>`;
  }
  function misCartas() {
    const out = [];
    for (const [id, vs] of Object.entries(m.album?.c || {})) { const c = porId().get(id); if (c) for (const [v, n] of Object.entries(vs)) out.push({ c, v, n }); }
    return out;
  }
  function pintarCartas() {
    const col = $('al-col').value, r = $('al-r').value, v = $('al-v').value, q = Ignis.normalizar($('al-q').value);
    const lista = misCartas().filter((x) => (!col || x.c.col === col) && (!r || x.c.r === r) && (!v || x.v === v) && (!q || Ignis.normalizar(x.c.n).includes(q)))
      .sort((a, b) => K.ORDEN_R.indexOf(b.c.r) - K.ORDEN_R.indexOf(a.c.r) || a.c.n.localeCompare(b.c.n));
    $('al-cuenta').textContent = `${lista.length} carta${lista.length === 1 ? '' : 's'}`;
    $('al-rejilla').innerHTML = lista.length ? lista.map((x) => `<a class="al-carta" href="cartas.html?carta=${encodeURIComponent(x.c.id)}${x.v !== 'normal' ? `&variante=${x.v}` : ''}" title="${esc(x.c.n)} · ${VAR[x.v] || x.v}">${K.carta(x.c, x.v)}${x.n > 1 ? `<span class="al-n">×${x.n}</span>` : ''}</a>`).join('')
      : `<div class="vacio" style="grid-column:1/-1"><div class="emoji">🎴</div>${misCartas().length ? 'Ninguna carta con esos filtros.' : 'Todavía no tienes cartas. En Discord usa <code>/carta diaria</code> o compra en la tienda de la semana.'}</div>`;
    K.escalar($('al-rejilla'));
  }

  // ---------- 🔢 Cartas numeradas (numeradas.js del bot: número único e historial público de dueños) ----------
  const pad = (n, de) => String(n).padStart(Math.max(3, String(de).length), '0');
  function pintarNumeradas() {
    const l = (m.album?.num || []).filter((x) => porId().has(x.id)).sort((a, b) => a.t.localeCompare(b.t) || a.n - b.n);
    $('al-num-caja').hidden = !l.length;
    $('al-num').innerHTML = l.map((x) => { const c = porId().get(x.id); return `<div class="al-num-c">
      <a class="al-carta" href="cartas.html?carta=${encodeURIComponent(c.id)}${x.v !== 'normal' ? `&variante=${x.v}` : ''}" title="${esc(c.n)} · ${esc(x.t)}">${K.carta(c, x.v)}<span class="al-serie">Nº ${pad(x.n, x.de)} / ${pad(x.de, x.de)}</span></a>
      <details><summary>📜 ${esc(x.t)} · ${x.h.length} dueño${x.h.length === 1 ? '' : 's'}</summary><ol>${x.h.map((e) => `<li>${esc(e.t)} · <b>${esc(e.q)}</b> · ${esc(e.m)}</li>`).join('')}</ol></details></div>`; }).join('');
    requestAnimationFrame(() => K.escalar($('al-num'))); // se mide ya visible (si no, sale en tamaño 0)
  }
  addEventListener('resize', () => { if (K && !$('al-num-caja').hidden) K.escalar($('al-num')); });

  // ---------- Personajes y barajas ----------
  const mini = (x) => { const { id, v } = separar(x); const c = porId().get(id); return c ? `<span class="al-mini r-${c.r}">${esc(c.n)}${v !== 'normal' ? ` · ${VAR[v]}` : ''}</span>` : ''; };
  function pintarArena() {
    const a = m.album || {};
    $('al-pj').innerHTML = (a.pj || []).length ? a.pj.map((p, i) => `<div class="al-caja"><h4>⚔️ ${esc(p.n)} <small>personaje ${i + 1}</small></h4>
      <ul>${Object.entries(RANURA).map(([r, t]) => `<li><span>${t}</span>${p.eq?.[r] ? mini(p.eq[r]) : '<em>vacío</em>'}</li>`).join('')}</ul>
      <p class="nota">🃏 Baraja: ${p.baraja != null && a.barajas?.[p.baraja] ? esc(a.barajas[p.baraja].n) : 'ninguna'}</p></div>`).join('')
      : '<p class="nota">Sin personajes. En Discord: <code>/arena personaje-crear</code> con una captura de tu PJ.</p>';
    $('al-barajas').innerHTML = (a.barajas || []).length ? a.barajas.map((b, i) => `<div class="al-caja"><h4>🃏 ${esc(b.n)} <small>baraja ${i + 1} · ${b.cartas.length}/8</small></h4><div class="al-minis">${b.cartas.map(mini).join('') || '<em>vacía</em>'}</div></div>`).join('')
      : '<p class="nota">Sin barajas todavía. ¡Arma una abajo!</p>';
  }
  // Armar una baraja: 8 cartas de apoyo (accesorios y curas) de las que tienes; se pasa a Discord con un código
  function pintarArmar() {
    const apoyo = misCartas().filter((x) => ['accesorio', 'cura'].includes(x.c.cat));
    const usadas = (id, v) => nueva.filter((x) => x === (v === 'normal' ? id : `${id}@${v}`)).length;
    $('al-armar-lista').innerHTML = apoyo.length ? apoyo.map((x) => {
      const k = x.v === 'normal' ? x.c.id : `${x.c.id}@${x.v}`, u = usadas(x.c.id, x.v);
      return `<button type="button" class="al-op${u ? ' puesta' : ''}" data-poner="${esc(k)}" ${u >= x.n || (nueva.length >= 8 && !u) ? 'disabled' : ''}><b>${esc(x.c.n)}</b><small>${x.c.cat === 'cura' ? '💉 Cura' : '🔧 Accesorio'} · ${K.RAREZA[x.c.r]}${x.v !== 'normal' ? ` · ${VAR[x.v]}` : ''} · tienes ${x.n}</small><span>${u ? `✓ ${u}` : '+'}</span></button>`;
    }).join('') : '<p class="nota">No tienes cartas de apoyo (accesorios o curas). Sácalas con la carta diaria o la tienda.</p>';
    $('al-armar-sel').innerHTML = nueva.length ? nueva.map((x, i) => `<button type="button" class="al-mini-b" data-quitar="${i}" title="Quitar">${mini(x)} ✕</button>`).join('') : '<em>Elige hasta 8 cartas de la lista.</em>';
    $('al-armar-n').textContent = `${nueva.length}/8`;
    const nombre = ($('al-armar-nombre').value || 'Mi baraja').replace(/[:|]/g, ' ').trim().slice(0, 40);
    const codigo = nueva.length ? `IGNIS-BARAJA|${nombre}|${nueva.join(',')}` : '';
    $('al-codigo').value = codigo ? `/arena baraja-pegar codigo:${codigo}` : '';
    $('al-copiar').disabled = !codigo;
  }

  function elegir(nombre) {
    m = miembros.find((x) => x.nombre === nombre) || miembros[0];
    if (!m) return;
    try { localStorage.setItem(YO, m.nombre); } catch {}
    nueva = [];
    $('al-quien').innerHTML = `${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : ''}<div><b>${esc(m.nombre)}</b><small>${esc(m.rango || '')} · nivel ${num(m.nivel)}</small></div>`;
    pintarCartera(); pintarResumen(); pintarNumeradas(); pintarCartas(); pintarArena(); pintarArmar();
    $('al-contenido').hidden = false;
  }

  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-poner]');
    if (p && nueva.length < 8) { nueva.push(p.dataset.poner); pintarArmar(); return; }
    const q = e.target.closest('[data-quitar]');
    if (q) { nueva.splice(Number(q.dataset.quitar), 1); pintarArmar(); return; }
    if (e.target.id === 'al-copiar') navigator.clipboard?.writeText($('al-codigo').value).then(() => { e.target.textContent = '✅ Copiado: pégalo en Discord'; setTimeout(() => { e.target.textContent = '📋 Copiar para Discord'; }, 2500); }, () => $('al-codigo').select());
    if (e.target.id === 'al-vaciar') { nueva = []; pintarArmar(); }
  });
  for (const id of ['al-col', 'al-r', 'al-v']) document.addEventListener('change', (e) => { if (e.target.id === id) pintarCartas(); });
  document.addEventListener('input', (e) => { if (e.target.id === 'al-q') pintarCartas(); if (e.target.id === 'al-armar-nombre') pintarArmar(); });
  new ResizeObserver(() => K && K.escalar($('al-rejilla'))).observe($('al-rejilla'));

  Promise.all([Ignis.datos('miembros'), window.CartasIgnis.listo]).then(([d, k]) => {
    K = k;
    miembros = (d.miembros || []).filter((x) => x.album);
    $('al-col').innerHTML += Object.entries(K.D.colecciones).map(([c, n]) => `<option value="${esc(c)}">${esc(n)}</option>`).join('');
    $('al-r').innerHTML += K.ORDEN_R.map((r) => `<option value="${r}">${K.RAREZA[r]}</option>`).join('');
    if (!miembros.length) { $('al-elegir').innerHTML = '<div class="vacio"><div class="emoji">🎴</div>Todavía nadie publica su álbum. En Discord usa <code>/perfil mostrar-en-web:Sí</code> y en un rato sale aquí.</div>'; return; }
    $('al-yo').innerHTML = miembros.map((x) => `<option>${esc(x.nombre)}</option>`).join('');
    const pedido = new URLSearchParams(location.search).get('miembro');
    let guardado = null; try { guardado = localStorage.getItem(YO); } catch {}
    const ini = miembros.find((x) => x.nombre === pedido) || miembros.find((x) => x.nombre === guardado) || miembros[0];
    $('al-yo').value = ini.nombre;
    $('al-yo').onchange = () => elegir($('al-yo').value);
    elegir(ini.nombre);
  }).catch((e) => Ignis.error($('al-elegir'), e));
})();
