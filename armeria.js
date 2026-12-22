// 🔫 Armería Ignis: eliges un arma, le pones accesorios compatibles (la regla del juego: tipo de ranura,
// tamaño y etiquetas), ves cómo cambian sus estadísticas y la ruta para comprarlo todo.
// Datos: datos/armeria.json (tools/exportar-armeria.js en el bot, desde la Star Citizen Wiki con precios de UEX).
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const num = (n, d = 0) => Ignis.num(n, d);
  const GUARDA = 'armeria-config';

  const RANURAS = [
    ['mira', 'Mira', 'izq'],
    ['canon', 'Boca del cañón', 'izq'],
    ['bajo', 'Bajo cañón', 'der'],
    ['cargador', 'Cargador', 'der'],
  ];
  // Iconos propios de la Orden (trazos simples)
  const ICONO = {
    mira: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><circle cx="16" cy="16" r="9"/><path d="M16 3v6M16 23v6M3 16h6M23 16h6"/><circle cx="16" cy="16" r="1.5" fill="currentColor"/></svg>',
    canon: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 10v12M12 8v16M17 10v12M22 12v8"/></svg>',
    bajo: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="16" r="3"/><path d="M16 4v5M16 23v5M4 16h5M23 16h5M7.5 7.5l3.5 3.5M21 21l3.5 3.5M7.5 24.5l3.5-3.5M21 11l3.5-3.5"/></svg>',
    cargador: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="4" width="14" height="24" rx="2"/><path d="M14 4v24M18 4v24"/></svg>',
  };
  const SILUETA = '<svg viewBox="0 0 200 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M10 42h120l10-8h40v12h-36l-6 6H96l-8 20H70l6-20H10z"/><path d="M60 34h40v8H60z"/><circle cx="160" cy="40" r="3" fill="currentColor"/></svg>';

  const TIPO = { 'Assault Rifle': 'Rifle de asalto', Pistol: 'Pistola', 'Sniper Rifle': 'Francotirador', Shotgun: 'Escopeta', SMG: 'Subfusil', LMG: 'Ametralladora ligera', Rifle: 'Rifle', Railgun: 'Railgun', HMG: 'Ametralladora pesada', Launcher: 'Lanzador', 'Missile Launcher': 'Lanzamisiles', 'Grenade Launcher': 'Lanzagranadas', Crossbow: 'Ballesta', 'Frag Pistol': 'Pistola de fragmentación', 'Medical Device': 'Dispositivo médico', 'Toy Pistol': 'Pistola de juguete' };
  const CLASE = { Ballistic: 'Balística', 'Energy (Laser)': 'Energía (láser)', 'Energy (Plasma)': 'Energía (plasma)', 'Energy (Electron)': 'Energía (electrones)', Electron: 'Electrones', Energy: 'Energía' };
  const TAM = { Small: 'Chica', Medium: 'Mediana', Large: 'Grande' };
  const tipoDe = (a) => TIPO[a.tipo] || a.tipo || 'Otra';

  let D = null;
  let arma = null;
  let puesto = {}; // ranura → id de accesorio
  let ranuraAbierta = null;
  let comprarArma = false;
  let verTodas = false;
  const ACC = new Map();
  let guardado = {};
  try { guardado = JSON.parse(localStorage.getItem(GUARDA) || '{}'); } catch { guardado = {}; }

  // ---------- Compatibilidad (la del juego) ----------
  const compatibles = (a, r) => {
    const p = a.ranuras[r];
    if (!p) return [];
    return D.accesorios.filter((x) => x.r === r && x.tam >= p.min && x.tam <= p.max && p.pide.every((t) => x.tags.includes(t)) && x.pide.every((t) => a.tags.includes(t)));
  };
  const deFabrica = (a, r) => {
    const n = a.ranuras[r]?.fab;
    return n ? D.accesorios.find((x) => x.n === n) || null : null;
  };
  const barato = (x) => (x.tiendas.length ? x.tiendas[0] : null);
  /** "Tienda · Lugar (Sistema)", sin repetir el lugar si ya va en el nombre de la tienda */
  const dondeTienda = (t) => {
    const lugar = t.l && !norm(t.t).includes(norm(t.l)) ? ` · ${t.l}` : '';
    const sis = t.s && !norm(t.t + lugar).includes(norm(t.s)) ? ` (${t.s})` : '';
    return `${t.t}${lugar}${sis}`;
  };

  // ---------- Estadísticas ----------
  // Las barras comparan con las armas del mismo tipo (un francotirador con otros francotiradores)
  const MAX = new Map();
  const maxDe = (a, k) => {
    const clave = `${a.tipo}|${k}`;
    if (!MAX.has(clave)) {
      const vals = D.armas.filter((x) => x.base && x.tipo === a.tipo).map((x) => x.st[k] || 0);
      MAX.set(clave, Math.max(1, ...vals) * (vals.length > 1 ? 1 : 1.25));
    }
    return MAX.get(clave);
  };
  function calcularMax() { MAX.clear(); }
  function conAccesorios(a) {
    const st = { ...a.st };
    const m = { dano: 1, cadencia: 1, vel: 1, disp: 1 };
    const efectos = [];
    for (const [r] of RANURAS) {
      const x = ACC.get(puesto[r]);
      if (!x) continue;
      const md = x.mods;
      if (md.dano) m.dano *= md.dano;
      if (md.cadencia) m.cadencia *= md.cadencia;
      if (md.vel) m.vel *= md.vel;
      if (md.disp) m.disp *= md.disp;
      if (md.balas && r === 'cargador') st.cargador = md.balas;
      if (md.zoom) efectos.push(['🔭', `Aumento ${num(md.zoom, 1)}x${md.zoom2 ? ` / ${num(md.zoom2, 1)}x` : ''}`, 0]);
      if (md.retroceso) efectos.push(['🎯', `Retroceso ${pct(md.retroceso)}`, md.retroceso < 1 ? 1 : -1]);
      if (md.apuntar) efectos.push(['⏱️', `Tiempo para apuntar ${pct(md.apuntar)}`, md.apuntar < 1 ? 1 : -1]);
      if (md.sonido) efectos.push(['🔊', `Ruido del disparo ${pct(md.sonido)}`, md.sonido < 1 ? 1 : -1]);
      if (md.destello) efectos.push(['✨', `Destello ${pct(md.destello)}`, md.destello < 1 ? 1 : -1]);
    }
    if (st.dano != null) st.dano = st.dano * m.dano;
    if (st.rpm != null) st.rpm = st.rpm * m.cadencia;
    if (st.dps != null) st.dps = st.dps * m.dano * m.cadencia;
    if (st.vel != null) st.vel = st.vel * m.vel;
    if (st.disp != null) st.disp = st.disp * m.disp;
    return { st, efectos };
  }
  const pct = (f) => `${f > 1 ? '+' : '−'}${num(Math.abs(f - 1) * 100, 0)} %`;

  const STATS = [
    ['dano', '💥 Daño por disparo', ''],
    ['rpm', '🔁 Cadencia', 'disparos/min'],
    ['dps', '🔥 Daño por segundo', ''],
    ['alcance', '📏 Alcance', 'm'],
    ['vel', '🚀 Velocidad de la bala', 'm/s'],
    ['disp', '🎯 Dispersión', 'menos es mejor', true],
    ['cargador', '🔋 Cargador', 'balas'],
  ];
  function pintarStats(a) {
    const { st, efectos } = conAccesorios(a);
    const filas = STATS.map(([k, t, unidad, menos]) => {
      const b = a.st[k], e = st[k];
      if (b == null) return `<div class="ar-stat"><h4>${t}</h4><p class="ar-aviso">Sin dato</p></div>`;
      const ancho = (v) => Math.max(3, Math.min(100, (v / maxDe(a, k)) * 100));
      const dif = b ? (e - b) / b : 0;
      const cambio = Math.abs(dif) < 0.005 ? '' : `<span class="ar-cambio ${(dif < 0) === Boolean(menos) ? 'mejor' : 'peor'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif) * 100, 0)} %</span>`;
      const fmt = (v) => num(v, v < 10 ? 2 : v < 100 ? 1 : 0);
      return `<div class="ar-stat"><h4>${t} <small>${unidad}</small></h4>
        <div class="ar-barra base" title="Base"><span><i style="width:${ancho(b)}%"></i></span>${fmt(b)}</div>
        <div class="ar-barra eq" title="Con tus accesorios"><span><i style="width:${ancho(e)}%"></i></span>${fmt(e)} ${cambio}</div></div>`;
    }).join('');
    return `<section class="ar-stats" aria-label="Estadísticas">
      <div class="ar-stats-cab"><h3>📊 Estadísticas <small class="ar-aviso" style="text-transform:none;letter-spacing:0">· las barras comparan con armas del mismo tipo</small></h3><div class="ar-leyenda"><span><i style="background:#d9c3ae"></i>Base</span><span><i style="background:var(--aire)"></i>Con tus accesorios</span></div></div>
      <div class="ar-rejilla">${filas}</div>
      ${efectos.length ? `<div class="ar-efectos">${efectos.map(([e, t, s]) => `<span class="chip ${s > 0 ? 'bien' : s < 0 ? 'mal' : ''}">${e} ${esc(t)}</span>`).join('')}</div>` : '<div class="ar-efectos"><span class="ar-aviso">Pon accesorios para ver qué cambian: aumento, retroceso, ruido, destello…</span></div>'}
    </section>`;
  }

  // ---------- Ruta de compras ----------
  function pintarRuta(a) {
    const cosas = [];
    if (comprarArma) cosas.push({ n: a.n, tienda: barato(a), craft: a.craft });
    for (const [r] of RANURAS) {
      const x = ACC.get(puesto[r]);
      if (!x) continue;
      if (deFabrica(a, r)?.id === x.id) continue; // ya viene con el arma
      cosas.push({ n: x.n, tienda: barato(x), craft: x.craft });
    }
    const porLugar = new Map();
    const sin = [];
    for (const c of cosas) {
      if (!c.tienda) { sin.push(c); continue; }
      const k = `${c.tienda.l}|${c.tienda.s}`;
      const g = porLugar.get(k) || { l: c.tienda.l, s: c.tienda.s, cosas: [], total: 0 };
      g.cosas.push(c); g.total += c.tienda.p; porLugar.set(k, g);
    }
    const total = [...porLugar.values()].reduce((s, g) => s + g.total, 0);
    const pasos = [...porLugar.values()].sort((x, y) => x.s.localeCompare(y.s) || y.cosas.length - x.cosas.length);
    return `<section class="ar-ruta" id="ar-ruta"><h3>🗺️ Ruta de compras</h3>
      <label class="ar-aviso" style="display:inline-flex;gap:.4rem;align-items:center;min-height:44px;cursor:pointer"><input type="checkbox" id="ar-con-arma" ${comprarArma ? 'checked' : ''}> También comprar el arma</label>
      ${cosas.length ? `<ol>${pasos.map((g, i) => `<li><b>${i + 1}. ${esc(g.l || 'Tienda')}${g.s ? ` · ${esc(g.s)}` : ''}</b>
          ${g.cosas.map((c) => `<small>${esc(c.n)} — <span class="ar-precio">${num(c.tienda.p)} aUEC</span> en ${esc(c.tienda.t)}</small>`).join('')}</li>`).join('')}
        ${sin.map((c) => `<li class="sin"><b>${esc(c.n)}</b><small>❓ No se vende en tiendas según UEX${c.craft ? ' · 📐 se craftea: búscalo en Crafteo' : ': puede salir de misiones, botín o eventos'}.</small></li>`).join('')}</ol>
        <p class="ar-total">Total: <b>${num(total)} aUEC</b></p>
        <p class="ar-aviso">Es la tienda más barata de cada cosa, según los precios de UEX (pueden cambiar en el juego).</p>`
        : '<p class="ar-aviso">Lo que traiga de fábrica no se compra aparte. Pon un accesorio nuevo y aquí sale dónde comprarlo.</p>'}
    </section>`;
  }

  // ---------- Pantalla principal ----------
  function etiquetaRanura(a, r) {
    const p = a.ranuras[r];
    if (!p) return 'No tiene';
    return p.min === p.max ? `S${p.max}` : `S${p.min}–S${p.max}`;
  }
  function botonRanura(a, [r, nombre]) {
    const p = a.ranuras[r];
    const x = ACC.get(puesto[r]);
    const fab = x && deFabrica(a, r)?.id === x.id;
    if (!p) return `<div class="ar-ranura vacia-sin">${ICONO[r]}<span><b>${nombre}</b><small>Esta arma no tiene</small></span></div>`;
    return `<button type="button" class="ar-ranura${x ? ' puesta' : ''}${ranuraAbierta === r ? ' elegida' : ''}" data-ranura="${r}" aria-haspopup="dialog">${ICONO[r]}
      <span><b>${nombre} <span class="tam">${etiquetaRanura(a, r)}</span></b><small>${x ? `${esc(x.n)}${fab ? ' · de fábrica' : ''}` : 'Vacía · toca para elegir'}</small></span></button>`;
  }
  function pintar() {
    const a = arma;
    document.title = `${a.n} · Armería Ignis · Caballeros Ignis`;
    $('ar-tarjeta').innerHTML = `
      <div class="ar-cab"><div><h2>${esc(a.n)}</h2><p>${esc(a.fab)} · ${esc(tipoDe(a))} · ${esc(CLASE[a.clase] || a.clase || '—')}${a.craft ? ' · 📐 se craftea' : ''}</p></div>
        <div class="ar-tam">Tamaño <b>${esc(TAM[a.tam] || a.tam)}</b></div></div>
      <div class="ar-banco">
        <div class="ar-lado ar-izq">${RANURAS.filter((x) => x[2] === 'izq').map((x) => botonRanura(a, x)).join('')}</div>
        <div class="ar-escena">
          <div class="ar-holo${holoVivo() ? ' vivo' : ''}" id="ar-holo">
            <div class="silueta">${SILUETA}<b>${esc(a.n)}</b><small>Foto oficial próximamente</small></div>
            <div class="escaneo"></div><div class="brillo"></div>
            <span class="credito">Made By The Community · © Cloud Imperium / RSI</span>
          </div>
          <div class="ar-base"></div>
          <div class="ar-interruptor"><label><input type="checkbox" id="ar-vivo" ${holoVivo() ? 'checked' : ''}> 💠 Vista holográfica</label></div>
        </div>
        <div class="ar-lado ar-der">${RANURAS.filter((x) => x[2] === 'der').map((x) => botonRanura(a, x)).join('')}</div>
      </div>
      ${pintarStats(a)}
      <div class="ar-pie">${pintarRuta(a)}
        <div class="ar-botones">
          <button type="button" class="boton" id="ar-guardar">💾 Guardar configuración</button>
          <button type="button" class="boton secundario" id="ar-restaurar">↺ Como viene de fábrica</button>
          <span class="ar-aviso" id="ar-guardado"></span>
        </div>
      </div>
      <div class="ar-barra-movil"><span>🗺️ Total: <b id="ar-total-movil"></b></span><a class="boton secundario chico" href="#ar-ruta">Ver ruta</a></div>`;
    $('ar-total-movil').textContent = $('ar-ruta').querySelector('.ar-total b')?.textContent || '0 aUEC';
  }

  // ---------- Panel de accesorios ----------
  function abrirPanel(r) {
    ranuraAbierta = r;
    const nombre = RANURAS.find((x) => x[0] === r)[1];
    const lista = compatibles(arma, r);
    const panel = $('ar-panel');
    panel.innerHTML = `<div class="ar-panel-cab">
        <h3 id="ar-panel-titulo"><span>Accesorios compatibles<br><small style="color:var(--principal)">/ ${nombre} · ${etiquetaRanura(arma, r)}</small></span><button type="button" id="ar-cerrar" aria-label="Cerrar">✕</button></h3>
        <p>${lista.length} compatibles con ${esc(arma.n)}</p>
        <input type="search" id="ar-q-acc" placeholder="🔎 Buscar en la lista…" autocomplete="off">
        <label class="marca"><input type="checkbox" id="ar-solo-venta"> Solo los que se compran en tiendas</label>
      </div><div class="ar-lista" id="ar-lista"></div>`;
    const pintarLista = () => {
      const q = norm($('ar-q-acc').value);
      const venta = $('ar-solo-venta').checked;
      const fab = deFabrica(arma, r);
      const filas = lista.filter((x) => (!q || norm(x.n).includes(q)) && (!venta || x.tiendas.length))
        .sort((x, y) => (barato(x)?.p ?? 1e12) - (barato(y)?.p ?? 1e12) || x.n.localeCompare(y.n));
      $('ar-lista').innerHTML = (puesto[r] ? `<button type="button" class="boton secundario" data-quitar="${r}">🗑️ Dejar la ranura vacía</button>` : '') +
        (filas.map((x) => {
          const t = barato(x);
          const md = x.mods;
          const chips = [`<span class="chip">S${x.tam}</span>`, md.zoom ? `<span class="chip">🔭 ${num(md.zoom, 1)}x</span>` : '', md.retroceso ? `<span class="chip ${md.retroceso < 1 ? 'bien' : 'mal'}">Retroceso ${pct(md.retroceso)}</span>` : '',
            md.disp ? `<span class="chip ${md.disp < 1 ? 'bien' : 'mal'}">Dispersión ${pct(md.disp)}</span>` : '', md.sonido ? `<span class="chip ${md.sonido < 1 ? 'bien' : 'mal'}">Ruido ${pct(md.sonido)}</span>` : '',
            md.balas ? `<span class="chip">🔋 ${md.balas} balas</span>` : '', fab?.id === x.id ? '<span class="chip bien">De fábrica</span>' : '', x.craft ? '<span class="chip">📐 Se craftea</span>' : ''].join('');
          const yaPuesto = puesto[r] === x.id;
          return `<div class="ar-acc${yaPuesto ? ' puesto' : ''}"><div class="ico">${ICONO[r]}</div>
            <div><b>${esc(x.n)}</b><div class="chips">${chips}</div>
              <small>${t ? `<span class="ar-precio">${num(t.p)} aUEC</span> · ${esc(dondeTienda(t))}` : '❓ No se vende en tiendas (según UEX)'}</small></div>
            <button type="button" data-equipar="${esc(x.id)}" ${yaPuesto ? 'disabled' : ''}>${yaPuesto ? 'Puesto' : 'Equipar'}</button></div>`;
        }).join('') || '<div class="vacio">Nada con esa búsqueda.</div>');
    };
    $('ar-q-acc').addEventListener('input', pintarLista);
    $('ar-solo-venta').addEventListener('change', pintarLista);
    $('ar-cerrar').onclick = cerrarPanel;
    panel.onclick = (e) => {
      const eq = e.target.closest('[data-equipar]');
      const qt = e.target.closest('[data-quitar]');
      if (eq) { puesto[r] = eq.dataset.equipar; pintar(); pintarLista(); }
      if (qt) { delete puesto[r]; pintar(); pintarLista(); }
    };
    pintarLista();
    panel.classList.remove('oculto'); $('ar-fondo').classList.remove('oculto');
    document.body.classList.add('menu-abierto');
    pintar();
    $('ar-q-acc').focus({ preventScroll: true });
  }
  function cerrarPanel() {
    $('ar-panel').classList.add('oculto'); $('ar-fondo').classList.add('oculto');
    document.body.classList.remove('menu-abierto');
    const r = ranuraAbierta; ranuraAbierta = null; pintar();
    document.querySelector(`[data-ranura="${r}"]`)?.focus();
  }

  // ---------- Holograma: inclinación y brillo ----------
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const holoVivo = () => (localStorage.getItem('armeria-holo') ?? (quieto ? '0' : '1')) === '1';
  function inclinar(e) {
    const h = $('ar-holo');
    if (!h || !holoVivo()) return;
    const r = h.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) - 0.5, y = ((e.clientY - r.top) / r.height) - 0.5;
    if (Math.abs(x) > 0.8 || Math.abs(y) > 0.8) return enderezar();
    h.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
    h.style.setProperty('--brillo', `${x * 60}%`);
  }
  function enderezar() { const h = $('ar-holo'); if (h) { h.style.transform = ''; h.style.removeProperty('--brillo'); } }

  // ---------- Elegir arma ----------
  function elegir(a, conGuardado = true) {
    arma = a;
    puesto = {};
    for (const [r] of RANURAS) { const f = deFabrica(a, r); if (f) puesto[r] = f.id; }
    if (conGuardado && guardado[a.id]) for (const [r, id] of Object.entries(guardado[a.id])) { if (id === null) delete puesto[r]; else if (compatibles(a, r).some((x) => x.id === id)) puesto[r] = id; }
    history.replaceState(null, '', `?arma=${encodeURIComponent(a.n)}`);
    pintar();
    pintarResultados();
  }
  function pintarResultados() {
    const q = norm($('ar-q').value), t = $('ar-tipo').value, todas = $('ar-var').value === 'todas';
    const lista = D.armas.filter((a) => (todas || a.base) && (!t || a.tipo === t) && (!q || norm(`${a.n} ${a.fab} ${tipoDe(a)}`).includes(q)));
    const tope = q || t || verTodas ? 40 : 10;
    const mostrar = lista.slice(0, tope);
    if (arma && !mostrar.includes(arma) && lista.includes(arma)) mostrar.unshift(arma);
    if (!q && !t && !verTodas && lista.length > tope) {
      $('ar-resultados').innerHTML = mostrar.map((a) => `<button type="button" data-arma="${esc(a.id)}" class="${a === arma ? 'activa' : ''}">${esc(a.n)}</button>`).join('') + `<button type="button" id="ar-ver-todas">➕ Ver todas (${lista.length})</button>`;
      return;
    }
    $('ar-resultados').innerHTML = mostrar.map((a) => `<button type="button" data-arma="${esc(a.id)}" class="${a === arma ? 'activa' : ''}">${esc(a.n)}</button>`).join('') +
      (lista.length > tope ? `<span class="ar-aviso" style="align-self:center">…y ${lista.length - tope} más: escribe para buscar</span>` : '') || '<span class="ar-aviso">Ningún arma con esa búsqueda.</span>';
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-ranura]');
    if (r) return abrirPanel(r.dataset.ranura);
    const b = e.target.closest('[data-arma]');
    if (b) return elegir(D.armas.find((a) => a.id === b.dataset.arma));
    if (e.target.id === 'ar-fondo') return cerrarPanel();
    if (e.target.id === 'ar-ver-todas') { verTodas = true; return pintarResultados(); }
    if (e.target.id === 'ar-guardar') {
      const cfg = {};
      for (const [rr] of RANURAS) if (arma.ranuras[rr]) cfg[rr] = puesto[rr] ?? null;
      guardado[arma.id] = cfg;
      try { localStorage.setItem(GUARDA, JSON.stringify(guardado)); $('ar-guardado').textContent = '✅ Guardada en este navegador.'; } catch { $('ar-guardado').textContent = 'No se pudo guardar.'; }
    }
    if (e.target.id === 'ar-restaurar') { delete guardado[arma.id]; try { localStorage.setItem(GUARDA, JSON.stringify(guardado)); } catch {} elegir(arma, false); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'ar-vivo') { localStorage.setItem('armeria-holo', e.target.checked ? '1' : '0'); enderezar(); pintar(); }
    if (e.target.id === 'ar-con-arma') { comprarArma = e.target.checked; pintar(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ranuraAbierta) cerrarPanel(); });
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') inclinar(e); });
  document.addEventListener('pointerleave', enderezar);
  // En el celular, la inclinación sigue al dedo mientras lo arrastras sobre el holograma
  document.addEventListener('touchmove', (e) => { if (e.target.closest?.('#ar-holo')) inclinar(e.touches[0]); }, { passive: true });
  document.addEventListener('touchend', enderezar);

  Ignis.datos('armeria').then((d) => {
    D = d;
    for (const x of d.accesorios) ACC.set(x.id, x);
    calcularMax();
    $('ar-version').textContent = d.version ? `Versión de los datos: ${d.version.split('-')[0]}.` : '';
    const tipos = [...new Set(d.armas.filter((a) => a.base).map((a) => a.tipo).filter(Boolean))].sort((a, b) => (TIPO[a] || a).localeCompare(TIPO[b] || b));
    $('ar-tipo').innerHTML += tipos.map((t) => `<option value="${esc(t)}">${esc(TIPO[t] || t)}</option>`).join('');
    for (const id of ['ar-q', 'ar-tipo', 'ar-var']) $(id).addEventListener(id === 'ar-q' ? 'input' : 'change', pintarResultados);
    const pedido = new URLSearchParams(location.search).get('arma');
    const inicial = (pedido && d.armas.find((a) => norm(a.n) === norm(pedido))) || d.armas.find((a) => a.n === 'P6-LR Sniper Rifle') || d.armas.find((a) => a.base);
    elegir(inicial);
  }).catch((e) => Ignis.error($('ar-tarjeta'), e));
})();
