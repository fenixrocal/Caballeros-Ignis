// 🛒 Comprador de naves: qué vende (o renta) cada ciudad, con los precios de UEX y tu lista de compras
(async () => {
  const { num, esc, dinero, normalizar } = Ignis, $ = (id) => document.getElementById(id);
  // Cada lugar se reconoce por el nombre de su tienda en UEX. Lo que no esté aquí cae en «Otros», así una tienda nueva no se pierde.
  const LUGARES = [
    { id: 'area18', sis: 'Stanton', n: 'Area 18', en: 'ArcCorp', e: '🏙️', re: /astro armada|area ?18/i },
    { id: 'lorville', sis: 'Stanton', n: 'Lorville', en: 'Hurston', e: '🏭', re: /lorville/i },
    { id: 'orison', sis: 'Stanton', n: 'Orison', en: 'Crusader', e: '☁️', re: /new deal crusader|orison/i },
    { id: 'newbabbage', sis: 'Stanton', n: 'New Babbage', en: 'microTech', e: '❄️', re: /regal|new babbage/i },
    { id: 'levski', sis: 'Nyx', n: 'Levski', en: 'Delamar', e: '⛰️', re: /levski/i },
    { id: 'checkmate', sis: 'Pyro', n: 'Checkmate', en: 'estación', e: '🔥', re: /checkmate/i },
    { id: 'orbituary', sis: 'Pyro', n: 'Orbituary', en: 'estación', e: '🔥', re: /orbituary/i },
    { id: 'ruin', sis: 'Pyro', n: 'Ruin Station', en: 'estación', e: '🔥', re: /ruin/i },
    { id: 'otros', sis: 'Más', n: 'Otros lugares', en: 'estaciones y gateways', e: '🛰️', re: /./ },
  ];
  const LOGOS = [[/aegis/i, 'aegis-dynamics-white'], [/anvil/i, 'anvil-aerospace-white'], [/aopoa/i, 'aopoa-logo-main-light'], [/argo/i, 'argo-logo-main-light'], [/banu/i, 'banu-white'],
    [/consolidated/i, 'consolidated-outland-white'], [/crusader/i, 'crusader-industries-white'], [/drake/i, 'drake-interplanetary-white'], [/esperia/i, 'esperia-white'], [/gatac/i, 'gatac-logo-main-light'],
    [/kruger/i, 'kruger-intergalactic-white'], [/misc|musashi/i, 'misc-logo-secondarymark-white'], [/origin/i, 'origin-jumpworks-white'], [/roberts|rsi/i, 'rsi-white'], [/tumbril/i, 'tumbril-white']];
  const logo = (f) => LOGOS.find(([re]) => re.test(f))?.[1];
  const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio */ } };
  const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const E = { lugar: 'area18', modo: 'comprar', marca: '', q: '', orden: 'precio', solo: false, dinero: lee('comprador-dinero', 0) };
  let lista = lee('comprador-lista', []); // [idNave, …]
  const V = { comprar: [], alquilar: [] }; // {nave, lugar, tienda, precio, fecha}

  Ignis.cargando($('cp-naves'), 'Cargando naves y precios…');
  try {
    const [naves, compras, rentas] = await Promise.all([Ignis.naves(), Ignis.comprasNaves(), Ignis.rentasNaves().catch(() => [])]);
    const porId = new Map(naves.map((v) => [v.id, { ...v, fabricante: v.fabricante.replace(/&apos;|&#0?39;/g, "'") }]));
    for (const [modo, filas] of [['comprar', compras], ['alquilar', rentas]]) for (const [idv, , tienda, precio, fecha] of filas) {
      const nave = porId.get(idv); if (!nave || !(precio > 0)) continue;
      V[modo].push({ nave, lugar: LUGARES.find((l) => l.re.test(tienda)).id, tienda, precio, fecha });
    }
  } catch (e) { return Ignis.error($('cp-naves'), e); }
  lista = lista.filter((id) => V.comprar.some((x) => x.nave.id === id));

  const nomLugar = (id) => LUGARES.find((l) => l.id === id).n;
  /** Una fila por nave en ese lugar (la más barata si se repite) */
  function deLugar(id, modo = E.modo) {
    const m = new Map();
    for (const x of V[modo]) if (x.lugar === id && !(m.get(x.nave.id)?.precio <= x.precio)) m.set(x.nave.id, x);
    return [...m.values()];
  }
  const barata = (id, modo = 'comprar') => V[modo].filter((x) => x.nave.id === id).sort((a, b) => a.precio - b.precio)[0];
  const fecha = (s) => (s ? new Date(s * 1000).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const vieja = (s) => s && Date.now() / 1000 - s > 60 * 86400;

  function pintarLugares() {
    const sis = [...new Set(LUGARES.map((l) => l.sis))];
    $('cp-lugares').innerHTML = sis.map((s) => {
      const b = LUGARES.filter((l) => l.sis === s).map((l) => {
        const n = deLugar(l.id).length; if (l.id === 'otros' && !n) return '';
        return `<button type="button" data-lugar="${l.id}" aria-pressed="${l.id === E.lugar}" class="${n ? '' : 'nada'}"><span class="e">${l.e}</span><b>${l.n}</b><small>${l.en}</small><em>${n ? `${n} ${n === 1 ? 'nave' : 'naves'}` : E.modo === 'comprar' ? 'no vende naves' : 'no renta naves'}</em></button>`;
      }).join('');
      return b && `<div class="cp-sis"><h3>${s}</h3><div>${b}</div></div>`;
    }).join('');
  }
  function pintar() {
    pintarLugares();
    const todas = deLugar(E.lugar), marcas = [...new Set(todas.map((x) => x.nave.fabricante || 'Otra'))].sort();
    if (E.marca && !marcas.includes(E.marca)) E.marca = '';
    $('cp-marcas').innerHTML = marcas.length ? `<button type="button" data-marca="" aria-pressed="${!E.marca}"><span class="txt">Todas</span><small>${todas.length}</small></button>` + marcas.map((m) => `<button type="button" data-marca="${esc(m)}" aria-pressed="${E.marca === m}" title="${esc(m)}">${logo(m) ? `<img src="img/marcas/${logo(m)}.webp" alt="${esc(m)}" loading="lazy">` : `<span class="txt">${esc(m)}</span>`}<small>${todas.filter((x) => (x.nave.fabricante || 'Otra') === m).length}</small></button>`).join('') : '';
    const q = normalizar(E.q), dia = E.modo === 'alquilar' ? ' /día' : '';
    let l = todas.filter((x) => (!E.marca || (x.nave.fabricante || 'Otra') === E.marca) && (!q || normalizar(x.nave.nombre).includes(q)) && (!E.solo || !E.dinero || x.precio <= E.dinero));
    l.sort({ precio: (a, b) => a.precio - b.precio, caro: (a, b) => b.precio - a.precio, nombre: (a, b) => a.nave.nombre.localeCompare(b.nave.nombre), carga: (a, b) => b.nave.scu - a.nave.scu || a.precio - b.precio }[E.orden]);
    const L = LUGARES.find((x) => x.id === E.lugar), tiendas = [...new Set(todas.map((x) => x.tienda))];
    $('cp-titulo').innerHTML = `${L.e} ${L.n} <small>${tiendas.length && L.id !== 'otros' ? `tienda: ${tiendas.map(esc).join(', ')} · ` : ''}${l.length} de ${todas.length}</small>`;
    $('cp-naves').innerHTML = l.map((x) => {
      const v = x.nave, b = barata(v.id, E.modo), otra = b && b.precio < x.precio ? `💡 Más barata en ${esc(b.lugar === 'otros' ? b.tienda : nomLugar(b.lugar))}: ${dinero(b.precio)}` : '', falta = E.dinero && x.precio > E.dinero ? x.precio - E.dinero : 0, foto = v.foto || v.fotoUex, en = lista.includes(v.id);
      return `<article class="cp-nave ${falta ? 'falta' : ''}"><a class="cp-foto" href="naves.html?nave=${encodeURIComponent(v.corto || v.nombre)}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>🚀</span></a>
        <div class="cp-info"><h4>${esc(v.corto || v.nombre)}</h4><small>${esc(v.fabricante)} · 👥 ${esc(v.crew || '—')} · 📦 ${v.scu ? `${num(v.scu)} SCU` : 'sin bodega'}${v.terrestre ? ' · 🚙' : ''}</small>
        <b class="precio">${dinero(x.precio)}${dia}</b><small class="${vieja(x.fecha) ? 'viejo' : ''}">${x.fecha ? `${vieja(x.fecha) ? '⚠️ ' : ''}precio del ${fecha(x.fecha)}` : ''}</small>
        ${falta ? `<small class="malo">Te faltan ${dinero(falta)}</small>` : ''}${otra ? `<small>${otra}</small>` : ''}
        <div class="cp-acc">${E.modo === 'comprar' ? `<button type="button" class="boton chico ${en ? 'secundario' : ''}" data-lista="${v.id}" aria-pressed="${en}">${en ? '✓ En mi lista' : '＋ A mi lista'}</button>` : ''}<a class="boton secundario chico" href="naves.html?nave=${encodeURIComponent(v.corto || v.nombre)}">Ficha</a></div></div></article>`;
    }).join('') || `<p class="nota">${todas.length ? 'Ninguna nave con esos filtros.' : E.modo === 'comprar' ? `${L.n} no vende naves según UEX.${deLugar(L.id, 'alquilar').length ? ' Pero sí las renta: cambia a «Rentar».' : ''}` : `${L.n} no renta naves según UEX.${deLugar(L.id, 'comprar').length ? ' Pero sí las vende: cambia a «Comprar».' : ''}`}</p>`;
    for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', String(b.dataset.modo === E.modo));
    pintarLista();
    history.replaceState(null, '', `#${E.lugar}${E.modo === 'alquilar' ? '-rentar' : ''}`);
  }
  function pintarLista() {
    const x = lista.map((id) => barata(id)), total = x.reduce((a, y) => a + y.precio, 0), caja = $('cp-lista');
    if (!x.length) { caja.innerHTML = '<p class="nota">Pulsa «＋ A mi lista» en las naves que quieras. Aquí sumamos cuánto cuestan y en qué ciudad sale más barata cada una.</p>'; return; }
    const por = new Map(); for (const y of x) { const k = y.lugar === 'otros' ? y.tienda : nomLugar(y.lugar); if (!por.has(k)) por.set(k, []); por.get(k).push(y); }
    const d = E.dinero ? E.dinero - total : null;
    caja.innerHTML = [...por].map(([k, l]) => `<h4>📍 ${esc(k)}</h4><ul class="lista-limpia">${l.map((y) => `<li><b>${esc(y.nave.corto || y.nave.nombre)}</b> · <span class="precio">${dinero(y.precio)}</span> <button type="button" class="cp-quitar" data-lista="${y.nave.id}" aria-label="Quitar ${esc(y.nave.corto || y.nave.nombre)}">✕</button></li>`).join('')}</ul>`).join('')
      + `<p class="cp-total">Total: <b class="precio">${dinero(total)}</b></p>${d == null ? '' : d >= 0 ? `<p class="bueno">✅ Te alcanza y te sobran ${dinero(d)}</p>` : `<p class="malo">Te faltan ${dinero(-d)}</p>`}<div class="botones" style="justify-content:flex-start"><button type="button" class="boton secundario chico" data-copiar>📋 Copiar para Discord</button><button type="button" class="boton secundario chico" data-vaciar>Vaciar</button></div>`;
  }
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.lugar) { E.lugar = b.dataset.lugar; E.marca = ''; pintar(); }
    else if (b.dataset.modo) { E.modo = b.dataset.modo; E.marca = ''; pintar(); }
    else if (b.dataset.marca != null) { E.marca = b.dataset.marca; pintar(); }
    else if (b.dataset.lista) { const id = Number(b.dataset.lista); lista = lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]; guarda('comprador-lista', lista); pintar(); }
    else if ('vaciar' in b.dataset) { lista = []; guarda('comprador-lista', lista); pintar(); }
    else if ('copiar' in b.dataset) {
      const x = lista.map((id) => barata(id));
      const t = ['🛒 Mi lista de naves · Caballeros Ignis', ...x.map((y) => `• ${y.nave.nombre}: ${dinero(y.precio)} en ${y.lugar === 'otros' ? y.tienda : nomLugar(y.lugar)}`), `Total: ${dinero(x.reduce((a, y) => a + y.precio, 0))}`].join('\n');
      try { await navigator.clipboard.writeText(t); b.textContent = '✓ Copiado'; } catch { b.textContent = 'No se pudo copiar'; }
    }
  });
  $('cp-q').oninput = (e) => { E.q = e.target.value; pintar(); };
  $('cp-orden').onchange = (e) => { E.orden = e.target.value; pintar(); };
  $('cp-solo').onchange = (e) => { E.solo = e.target.checked; pintar(); };
  if (E.dinero) $('cp-dinero').value = num(E.dinero);
  $('cp-dinero').oninput = (e) => { E.dinero = Ignis.leerDinero(e.target.value); guarda('comprador-dinero', E.dinero); pintar(); };
  function deHash() { const [, id, r] = location.hash.match(/^#([a-z0-9]+?)(-rentar)?$/) || []; if (LUGARES.some((l) => l.id === id)) { E.lugar = id; E.modo = r ? 'alquilar' : 'comprar'; } }
  addEventListener('hashchange', () => { deHash(); pintar(); });
  deHash(); pintar();
})();
