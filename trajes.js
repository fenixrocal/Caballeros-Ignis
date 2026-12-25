// 🛡️ Armería de trajes: arma tu conjunto pieza por pieza (casco, torso, brazos, piernas, mochila y traje interior),
// mira su protección por zona, la temperatura que aguanta, cuánto carga, cuánto pesa y dónde comprar todo.
// Datos: datos/equipo.json (API de la Star Citizen Wiki + precios de UEX) y datos/calidad.json (planos de SCMDB).
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const num = (n, d = 0) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d }).replace(/,/g, ' ');
  const SLOTS = [
    ['casco', '⛑️', 'Casco'], ['torso', '🦺', 'Torso'], ['brazos', '💪', 'Brazos'],
    ['piernas', '🦵', 'Piernas'], ['mochila', '🎒', 'Mochila'], ['undersuit', '🧥', 'Traje interior'],
  ];
  const ZONAS = { casco: 0.2, torso: 0.3, brazos: 0.2, piernas: 0.25, undersuit: 0.05 }; // lo mismo que la Arena del Fénix
  const PESO = { Light: ['Ligera', 1], Medium: ['Mediana', 2], Heavy: ['Pesada', 3] };
  const GUARDA = 'trajes-conjuntos', ACTUAL = 'trajes-actual';
  let P = [], CAL = {}, MAT = {}, PLANO = new Set(), FOTOS = {}, conjunto = {}, calidad = {}, slotAbierto = null;
  // Fotos de la Star Citizen Wiki con licencia libre (tools/buscar-fotos-wiki.py) o de la Orden: datos/armeria-fotos.json
  const clave = (n) => Ignis.normalizar(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const foto = (x) => (x && FOTOS[clave(x.n)]?.vistas?.length ? `img/armeria/${clave(x.n)}/${FOTOS[clave(x.n)].vistas[0]}-movil.webp` : null);
  const credito = (x) => { const c = x && FOTOS[clave(x.n)]?.credito; return c ? `📷 ${esc(c.autor)} · ${esc(c.licencia)}${c.nota ? ` (${esc(c.nota)})` : ''}` : ''; };
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const pieza = (s) => P.find((x) => x.slot === s && x.n === conjunto[s]) || null;
  const barato = (x) => [...(x?.tiendas || [])].sort((a, b) => a.p - b.p)[0] || null;

  // 🛠️ En el juego muchas piezas solo se craftean en algunos colores (Novikov Backpack: Halcyon, Mire y Patina).
  // colores(n) = los colores con plano; planoDe(n) = su plano, o el de un color (mismos números de la familia).
  const colores = (n) => [...PLANO].filter((k) => k !== n && k.startsWith(`${n} `)).map((k) => k.slice(n.length + 1));
  /** El nombre del plano que se usa para la calidad: el de la pieza, o el de su primer color con efecto de calidad */
  const planoNombre = (n) => (CAL[n] ? n : colores(n).map((c) => `${n} ${c}`).find((k) => CAL[k]) || null);
  const planoDe = (n) => (planoNombre(n) ? CAL[planoNombre(n)] : null); // solo planos con efecto de calidad
  const MEJORA = { armor_damagemitigation: 'la protección', armor_temperaturemin: 'el aguante al frío', armor_temperaturemax: 'el aguante al calor' };
  /** Las ranuras de material del plano: [{ i, ranura, mat, mejora }] */
  const ranuras = (n) => { const k = planoNombre(n); return (MAT[k] || []).map(([ranura, mat], i) => ({ i, ranura, mat, mejora: [...new Set((CAL[k] || []).filter((e) => (e[5] ?? 0) === i).map((e) => MEJORA[e[0]] || e[0]))].join(' y ').replace('el aguante al frío y el aguante al calor', 'el rango de temperatura') })); };
  const verCal = (q) => (Array.isArray(q) ? q.map((v) => num(v)).join(' / ') : num(q));
  const listaColores = (l, max = 3) => l.slice(0, max).map((c) => `«${esc(c)}»`).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '');
  /** Texto corto de si se craftea: '' (no), 'se craftea' o 'solo en «A», «B»' */
  const craftea = (n, max) => (PLANO.has(n) ? 'se craftea' : colores(n).length ? `solo en ${listaColores(colores(n), max)}` : '');
  /** La pieza con su calidad de crafteo aplicada (protección y temperatura) */
  function conCalidad(x, s) {
    if (!x) return null;
    const q = calidad[s];
    if (q == null || !planoDe(x.n)) return x;
    const m = Ignis.multCalidad(planoDe(x.n), q);
    return { ...x, dr: x.dr != null ? x.dr * (m.armor_damagemitigation || 1) : x.dr,
      temp: x.temp ? [x.temp[0] * (m.armor_temperaturemin || 1), x.temp[1] * (m.armor_temperaturemax || 1)] : x.temp };
  }
  function totales() {
    const ps = SLOTS.map(([s]) => [s, conCalidad(pieza(s), s)]).filter(([, x]) => x);
    let prot = 0, peso = 0, pesadas = 0, carga = 0, precio = 0, sinPrecio = 0;
    let tmin = -Infinity, tmax = Infinity, conTemp = 0;
    for (const [s, x] of ps) {
      if (ZONAS[s] && x.dr != null) prot += x.dr * ZONAS[s];
      const w = PESO[x.tipo]?.[1] || 0; peso += w; if (w === 3) pesadas++;
      carga += Number(x.carga) || 0;
      if (x.temp) { tmin = Math.max(tmin, x.temp[0]); tmax = Math.min(tmax, x.temp[1]); conTemp++; }
      const t = barato(x); if (t) precio += t.p; else sinPrecio++;
    }
    const vel = Math.max(20, 100 - ps.reduce((t, [, x]) => t + ({ 1: 2, 2: 5, 3: 9 }[PESO[x.tipo]?.[1]] || 0), 0) - (pieza('mochila') ? 3 : 0));
    return { ps, prot, peso, pesadas, carga, precio, sinPrecio, temp: conTemp ? [tmin, tmax] : null, vel };
  }
  const CLIMAS = [
    ['❄️ Hielo de microTech y Nyx', -70], ['🌨️ Frío (noches, lunas heladas)', -30], ['🌤️ Templado', 20], ['🏜️ Calor (Daymar, desiertos)', 60], ['🔥 Muy caliente (Pyro, lava)', 95],
  ];

  // ---------- Pintar ----------
  function colorProt(v) { return v >= 35 ? '#5fd68a' : v >= 25 ? '#f0c24d' : v > 0 ? '#ff9d4d' : '#3a2f28'; }
  function figura() {
    const z = (s) => { const x = conCalidad(pieza(s), s); return x?.dr != null ? colorProt(x.dr) : '#2a2420'; };
    const zona = (s, d) => `<path d="${d}" fill="${z(s)}" data-slot="${s}" class="tr-zona${slotAbierto === s ? ' activa' : ''}"><title>${SLOTS.find((x) => x[0] === s)[2]}</title></path>`;
    return `<svg viewBox="0 0 200 400" class="tr-fig" role="img" aria-label="Protección por zona">
      <defs><filter id="tr-luz"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      ${pieza('mochila') ? '<rect x="66" y="92" width="68" height="88" rx="12" fill="#3b2a1d" stroke="#f08a3c" stroke-width="2" data-slot="mochila" class="tr-zona"><title>Mochila</title></rect>' : ''}
      ${zona('casco', 'M100 18c20 0 32 15 32 34s-12 36-32 36-32-17-32-36 12-34 32-34z')}
      ${zona('torso', 'M64 96h72l8 96H56z')}
      ${zona('brazos', 'M60 98l-24 10-12 92 18 4 14-74zM140 98l24 10 12 92-18 4-14-74z')}
      ${zona('piernas', 'M58 196h40l-4 180H70zM102 196h40l-12 180h-24z')}
      <path d="M64 96h72l8 96H56zM58 196h84" fill="none" stroke="#7fd1c7" stroke-opacity=".35" stroke-width="1.5" filter="url(#tr-luz)"/>
    </svg>`;
  }
  function boton([s, ico, t]) {
    const x = pieza(s);
    const q = calidad[s];
    return `<button type="button" class="tr-slot${x ? ' puesto' : ''}${slotAbierto === s ? ' abierto' : ''}" data-abrir="${s}">
      <span class="ico">${foto(x) ? `<img src="${foto(x)}" alt="" loading="lazy">` : ico}</span><span><small>${t}</small><b>${x ? esc(x.n) : 'Elegir…'}</b>${x ? `<small>${esc(PESO[x.tipo]?.[0] || x.tipo || '')}${x.dr != null ? ` · ${num(conCalidad(x, s).dr, 1)} % de protección` : ''}${q != null ? ` · 🛠️ ${verCal(q)}` : ''}</small>${craftea(x.n, 2) ? `<small class="tr-craftea">🛠️ ${craftea(x.n, 2)}</small>` : ''}` : ''}</span></button>`;
  }
  function pintar() {
    const t = totales();
    $('tr-izq').innerHTML = SLOTS.slice(0, 3).map(boton).join('');
    $('tr-der').innerHTML = SLOTS.slice(3).map(boton).join('');
    $('tr-figura').innerHTML = figura();
    const peso = t.pesadas >= 3 ? 'Pesado' : t.peso >= 9 ? 'Mediano' : t.ps.length ? 'Ligero' : '—';
    const tempTxt = t.temp ? (t.temp[0] <= t.temp[1] ? `${num(t.temp[0])} °C a ${num(t.temp[1])} °C` : 'Las piezas no coinciden') : '—';
    const climas = t.temp && t.temp[0] <= t.temp[1] ? CLIMAS.map(([n, c]) => `<span class="chip ${c >= t.temp[0] && c <= t.temp[1] ? 'bien' : 'mal'}">${c >= t.temp[0] && c <= t.temp[1] ? '✓' : '✗'} ${n}</span>`).join('') : '';
    $('tr-stats').innerHTML = `
      <div class="tr-st"><small>🛡️ Protección</small><b>${num(t.prot, 1)} %</b><i style="--v:${Math.min(100, t.prot / 40 * 100)}%"></i><span>promedio por zona del cuerpo</span></div>
      <div class="tr-st"><small>🌡️ Temperatura</small><b>${tempTxt}</b><span>lo que aguantan todas las piezas juntas</span></div>
      <div class="tr-st"><small>🎒 Capacidad</small><b>${num(t.carga, 1)} K µSCU</b><i style="--v:${Math.min(100, t.carga / 250 * 100)}%"></i><span>torso, brazos, piernas y mochila</span></div>
      <div class="tr-st"><small>🏃 Movimiento</small><b>${peso} · ${num(t.vel)}</b><i style="--v:${t.vel}%"></i><span>más pesado = más lento (como en la Arena)</span></div>
      ${climas ? `<div class="tr-climas">${climas}</div>` : ''}
      <div class="tr-st total"><small>💰 Todo el conjunto</small><b>${t.precio ? `${num(t.precio)} aUEC` : '—'}</b><span>${t.sinPrecio ? `${t.sinPrecio} pieza${t.sinPrecio === 1 ? '' : 's'} no se vende${t.sinPrecio === 1 ? '' : 'n'} (botín o crafteo)` : 'en la tienda más barata de cada pieza'}</span></div>`;
    pintarRuta();
    pintarElegir();
    const creds = SLOTS.map(([s]) => pieza(s)).filter((x) => credito(x)).map((x) => `${esc(x.n)}: ${credito(x)}`);
    $('tr-creditos').innerHTML = creds.length ? `Fotos de las piezas: ${creds.join(' · ')} (Star Citizen Wiki con licencia libre, adaptadas, o imágenes oficiales de la tienda de RSI).` : '';
    escribir(ACTUAL, { conjunto, calidad });
  }
  function pintarRuta() {
    const lugares = new Map(), sin = [];
    for (const [s, ico] of SLOTS) {
      const x = pieza(s); if (!x) continue;
      const t = barato(x);
      if (!t) { sin.push(`${ico} ${esc(x.n)}${x.craft ? ' <small>(crafteo)</small>' : x.loot ? ' <small>(botín)</small>' : ''}`); continue; }
      const k = `${t.l}|${t.s}`;
      const g = lugares.get(k) || { l: t.l, s: t.s, cosas: [], total: 0 };
      g.cosas.push(`${ico} ${esc(x.n)} <small>· ${esc(t.t)} · ${num(t.p)} aUEC</small>`); g.total += t.p;
      lugares.set(k, g);
    }
    $('tr-ruta').innerHTML = lugares.size || sin.length ? `<h3>🗺️ Dónde comprarlo</h3>${[...lugares.values()].map((g, i) => `<div class="tr-parada"><span class="n">${i + 1}</span><div><b>${esc(g.l)}</b> <small>${esc(g.s)} · ${num(g.total)} aUEC</small><ul>${g.cosas.map((c) => `<li>${c}</li>`).join('')}</ul></div></div>`).join('')}${sin.length ? `<p class="nota">No se venden: ${sin.join(' · ')}</p>` : ''}` : '<p class="nota">Elige piezas para ver dónde comprarlas.</p>';
  }
  function pintarElegir() {
    const caja = $('tr-elegir');
    if (!slotAbierto) { caja.innerHTML = '<p class="nota" style="text-align:center;margin:2rem 0">👈 Toca una pieza (o una zona del cuerpo) para elegirla.</p>'; return; }
    const [s, ico, t] = SLOTS.find((x) => x[0] === slotAbierto);
    const q = Ignis.normalizar($('tr-q')?.value || '');
    const peso = $('tr-peso')?.value || '';
    const orden = $('tr-orden')?.value || 'prot';
    const lista = P.filter((x) => x.slot === s && (!q || Ignis.normalizar(`${x.n} ${x.fab}`).includes(q)) && (!peso || x.tipo === peso))
      .sort((a, b) => orden === 'precio' ? (barato(a)?.p ?? 1e12) - (barato(b)?.p ?? 1e12) : orden === 'frio' ? (a.temp?.[0] ?? 99) - (b.temp?.[0] ?? 99) : orden === 'calor' ? (b.temp?.[1] ?? -99) - (a.temp?.[1] ?? -99) : orden === 'carga' ? (Number(b.carga) || 0) - (Number(a.carga) || 0) : (b.dr ?? 0) - (a.dr ?? 0));
    const x = pieza(s);
    const conPlano = x && planoDe(x.n);
    const filtros = caja.dataset.slot === s && $('tr-q');
    const lugar = filtros ? null : `<div class="tr-el-cab"><h3>${ico} ${t}</h3>${x ? `<button type="button" class="boton secundario chico" data-quitar="${s}">Quitar</button>` : ''}</div>
      <div class="tr-filtros"><input type="search" id="tr-q" placeholder="Busca: Antium, ORC, Pembroke…" aria-label="Buscar pieza">
      ${s !== 'mochila' && s !== 'undersuit' ? `<select id="tr-peso" aria-label="Peso"><option value="">Todo peso</option><option value="Light">Ligera</option><option value="Medium">Mediana</option><option value="Heavy">Pesada</option></select>` : ''}
      <select id="tr-orden" aria-label="Ordenar"><option value="prot">Más protección</option><option value="frio">Aguanta más frío</option><option value="calor">Aguanta más calor</option><option value="carga">Más capacidad</option><option value="precio">Más barata</option></select></div>
      <div id="tr-craft"></div><div class="tr-lista" id="tr-lista"></div>`;
    if (lugar) { caja.innerHTML = lugar; caja.dataset.slot = s; }
    $('tr-craft').innerHTML = conPlano ? `<label class="tr-craft"><input type="checkbox" id="tr-craft-c" ${calidad[s] != null ? 'checked' : ''}> 🛠️ <b>La fabriqué</b>${!PLANO.has(x.n) && colores(x.n).length ? ` <small>(se craftea solo en ${listaColores(colores(x.n))})</small>` : ''}${calidad[s] != null ? `</label>${ranuras(x.n).length > 1 ? `<label class="tr-cal-fila"><span>Todas a la vez</span><input type="range" id="tr-cal" min="0" max="1000" step="10" value="${Math.round([].concat(calidad[s]).reduce((a, b) => a + b, 0) / [].concat(calidad[s]).length)}"></label>` : ''}${(ranuras(x.n).length ? ranuras(x.n) : [{ i: 0, ranura: 'Materiales', mat: '', mejora: '' }]).map((r) => `<label class="tr-cal-fila"><span><b>${esc(r.mat || r.ranura)}</b> <small>${esc(r.ranura)}${r.mejora ? ` · sube ${esc(r.mejora)}` : ''}</small></span><input type="range" data-ran="${r.i}" min="0" max="1000" step="10" value="${[].concat(calidad[s])[r.i] ?? [].concat(calidad[s])[0]}"><b class="tr-cal-v" data-ranv="${r.i}">${num([].concat(calidad[s])[r.i] ?? [].concat(calidad[s])[0])}</b></label>`).join('')}<label hidden>` : ' <small>(elige la calidad de cada material: sube la protección y el rango de temperatura)</small>'}</label>` : x && craftea(x.n) ? `<p class="nota tr-craftea">🛠️ ${craftea(x.n).replace(/^se craftea$/, 'Se craftea').replace(/^solo en/, 'Se craftea solo en')}${PLANO.has(x.n) || colores(x.n).length ? ' · la calidad de los materiales no cambia sus números' : ''}</p>` : '';
    $('tr-lista').innerHTML = lista.slice(0, 80).map((y) => {
      const b = barato(y);
      return `<button type="button" class="tr-op${y.n === conjunto[s] ? ' elegida' : ''}${foto(y) ? ' con-foto' : ''}" data-poner="${esc(y.n)}">${foto(y) ? `<img class="tr-op-foto" src="${foto(y)}" alt="" loading="lazy">` : ''}<b>${esc(y.n)}</b><small>${esc(y.fab)}${PESO[y.tipo] ? ` · ${PESO[y.tipo][0]}` : ''}</small>
        <span>${y.dr != null ? `🛡️ ${num(y.dr)} %` : ''}${y.temp ? ` 🌡️ ${num(y.temp[0])}…${num(y.temp[1])} °C` : ''}${y.carga ? ` 🎒 ${num(y.carga, 1)}` : ''}</span>
        <span class="p">${b ? `${num(b.p)} aUEC` : PLANO.has(y.n) ? '🛠️ Crafteo' : '🎁 Botín'}${b && PLANO.has(y.n) ? ' · 🛠️' : ''}</span>${!PLANO.has(y.n) && colores(y.n).length ? `<small class="tr-craftea">🛠️ Se craftea solo en ${listaColores(colores(y.n))}</small>` : ''}</button>`;
    }).join('') || '<p class="nota">Ninguna pieza con esos filtros.</p>';
  }

  // ---------- Conjuntos guardados y compartir ----------
  function pintarGuardados() {
    const g = leer(GUARDA, []);
    $('tr-guardados').innerHTML = g.length ? g.map((c, i) => `<div class="tr-guardado"><button type="button" class="enlace" data-cargar="${i}">🛡️ ${esc(c.nombre)}</button><small>${Object.keys(c.conjunto).length} piezas</small><button type="button" class="boton secundario chico" data-borrar="${i}" aria-label="Borrar ${esc(c.nombre)}">✕</button></div>`).join('') : '<p class="nota">Todavía no guardas conjuntos.</p>';
  }
  function enlace() {
    const u = new URL(location.href.split('?')[0]);
    for (const [s] of SLOTS) if (conjunto[s]) u.searchParams.set(s, conjunto[s] + (calidad[s] != null ? `@${[].concat(calidad[s]).join('-')}` : ''));
    return u.toString();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-abrir], .tr-zona[data-slot]');
    if (a) { slotAbierto = a.dataset.abrir || a.dataset.slot; $('tr-elegir').dataset.slot = ''; if ($('tr-q')) $('tr-q').value = ''; pintar(); if (innerWidth < 1000) $('tr-elegir').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const p = e.target.closest('[data-poner]');
    if (p) { conjunto[slotAbierto] = p.dataset.poner; if (!planoDe(p.dataset.poner)) delete calidad[slotAbierto]; pintar(); return; }
    const q = e.target.closest('[data-quitar]');
    if (q) { delete conjunto[q.dataset.quitar]; delete calidad[q.dataset.quitar]; pintar(); return; }
    if (e.target.id === 'tr-guardar') {
      const nombre = prompt('¿Cómo se llama este conjunto?', 'Mi traje');
      if (!nombre) return;
      const g = leer(GUARDA, []); g.unshift({ nombre: nombre.slice(0, 40), conjunto: { ...conjunto }, calidad: { ...calidad } }); escribir(GUARDA, g.slice(0, 30)); pintarGuardados(); return;
    }
    if (e.target.id === 'tr-copiar') { navigator.clipboard?.writeText(enlace()).then(() => { e.target.textContent = '✅ Enlace copiado'; setTimeout(() => { e.target.textContent = '🔗 Copiar enlace'; }, 2000); }, () => prompt('Copia el enlace:', enlace())); return; }
    if (e.target.id === 'tr-vaciar') { conjunto = {}; calidad = {}; pintar(); return; }
    const c = e.target.closest('[data-cargar]');
    if (c) { const g = leer(GUARDA, [])[Number(c.dataset.cargar)]; if (g) { conjunto = { ...g.conjunto }; calidad = { ...(g.calidad || {}) }; pintar(); } return; }
    const b = e.target.closest('[data-borrar]');
    if (b) { const g = leer(GUARDA, []); g.splice(Number(b.dataset.borrar), 1); escribir(GUARDA, g); pintarGuardados(); }
  });
  // Shift + rueda sobre una pieza (o su zona del cuerpo): la anterior o la siguiente de esa ranura, con el orden y filtro de la lista
  let giro = 0;
  document.addEventListener('wheel', (e) => {
    if (!e.shiftKey || e.ctrlKey || e.metaKey) return;
    const el = e.target.closest?.('[data-abrir], .tr-zona[data-slot]');
    if (!el) return;
    e.preventDefault();
    const ahora = performance.now(); if (ahora - giro < 170) return; giro = ahora;
    const s = el.dataset.abrir || el.dataset.slot;
    const lista = P.filter((x) => x.slot === s).sort((a, b) => a.n.localeCompare(b.n));
    if (!lista.length) return;
    const d = (e.deltaY || e.deltaX) > 0 ? 1 : -1;
    const i = lista.findIndex((x) => x.n === conjunto[s]);
    conjunto[s] = lista[i < 0 ? (d > 0 ? 0 : lista.length - 1) : (i + d + lista.length) % lista.length].n;
    if (!planoDe(conjunto[s])) delete calidad[s];
    if (slotAbierto !== s) { slotAbierto = s; $('tr-elegir').dataset.slot = ''; }
    pintar();
    document.querySelector(`[data-abrir="${s}"]`)?.focus({ preventScroll: true });
  }, { passive: false });
  document.addEventListener('input', (e) => {
    if (['tr-q'].includes(e.target.id)) pintarElegir();
    if (e.target.id === 'tr-cal') document.querySelectorAll('[data-ranv]').forEach((b) => { b.textContent = num(e.target.value); });
    if (e.target.dataset?.ran != null) { const b = document.querySelector(`[data-ranv="${e.target.dataset.ran}"]`); if (b) b.textContent = num(e.target.value); }
  });
  document.addEventListener('change', (e) => {
    if (['tr-peso', 'tr-orden'].includes(e.target.id)) pintarElegir();
    if (e.target.id === 'tr-craft-c') { if (e.target.checked) calidad[slotAbierto] = Array(Math.max(1, ranuras(conjunto[slotAbierto]).length)).fill(750); else delete calidad[slotAbierto]; pintar(); }
    if (e.target.dataset?.ran != null) { const l = [].concat(calidad[slotAbierto] ?? 750); while (l.length < ranuras(conjunto[slotAbierto]).length) l.push(l[0]); l[+e.target.dataset.ran] = Number(e.target.value); calidad[slotAbierto] = l; pintar(); document.querySelector(`[data-ran="${e.target.dataset.ran}"]`)?.focus(); }
    if (e.target.id === 'tr-cal') { calidad[slotAbierto] = Array(Math.max(1, ranuras(conjunto[slotAbierto]).length)).fill(Number(e.target.value)); pintar(); $('tr-cal')?.focus(); }
  });

  Promise.all([Ignis.datos('equipo'), Ignis.datos('calidad').catch(() => ({})), Ignis.datos('armeria-fotos').catch(() => ({}))]).then(([d, c, f]) => {
    FOTOS = f || {};
    P = (d.piezas || []).filter((x) => x.slot !== 'cura');
    CAL = c?.planos || {};
    MAT = c?.materiales || {};
    PLANO = new Set([...Object.keys(CAL), ...(c?.sinEfecto || [])]); // todo lo que tiene plano, cambie o no con la calidad
    const q = new URLSearchParams(location.search);
    if (SLOTS.some(([s]) => q.get(s))) {
      for (const [s] of SLOTS) { const v = q.get(s); if (!v) continue; const [n, cal] = v.split('@'); if (P.some((x) => x.slot === s && x.n === n)) { conjunto[s] = n; if (cal && planoDe(n)) calidad[s] = cal.includes('-') ? cal.split('-').map(Number) : Number(cal); } }
    } else {
      const a = leer(ACTUAL, null);
      if (a?.conjunto) { conjunto = a.conjunto; calidad = a.calidad || {}; }
      else conjunto = { casco: 'Antium Helmet', torso: 'Antium Core', brazos: 'Antium Arms', piernas: 'Antium Legs', undersuit: P.find((x) => x.slot === 'undersuit')?.n };
      for (const [s] of SLOTS) if (conjunto[s] && !P.some((x) => x.slot === s && x.n === conjunto[s])) delete conjunto[s];
    }
    slotAbierto = 'torso';
    $('tr-version').textContent = d.version ? `Datos del parche ${d.version.split('-')[0]}.` : '';
    pintar();
    pintarGuardados();
  }).catch((e) => Ignis.error($('tr-stats'), e));
})();
