// ⚓ Astillero Ignis: ranuras de cada nave, equipo de fábrica, puntos de energía, buscador de piezas y compras.
// Hecho desde cero por la Orden con datos de la API de la Star Citizen Wiki y UEX (datos/astillero.json,
// lo arma tools/exportar-astillero.js del bot). El cálculo de daño completo es ProteoDPS de Braisro28.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(s);
  const num = (n, d = 0) => (n == null ? '—' : Ignis.num(n, d));
  let D = null, tab = 'naves', mostrar = 24;

  const TIPO = {
    arma: '🔫 Arma', soporte: '🎯 Soporte', lanzador: '🚀 Lanzamisiles', misil: '💥 Misil', escudo: '🛡️ Escudo',
    planta: '⚡ Planta de energía', enfriador: '❄️ Enfriador', quantum: '🌀 Motor cuántico', radar: '📡 Radar',
    mineria: '⛏️ Láser minero', contramedida: '🎆 Contramedida',
  };
  // Lo principal de cada tipo (para ordenar y comparar)
  const CLAVE = {
    arma: ['dps', 'DPS'], escudo: ['vida', 'Escudo'], planta: ['da', 'Puntos'], enfriador: ['frio', 'Frío'],
    quantum: ['vq', 'Mm/s'], radar: ['sens', 'Sensibilidad'], mineria: ['poder', 'Potencia'], misil: ['danoT', 'Daño'],
  };
  const valor = (p, t = p?.t) => {
    if (!p) return null;
    if (t === 'mineria') return p.poder?.[1] ?? null;
    if (t === 'misil') return p.dano ? Object.values(p.dano).reduce((a, b) => a + b, 0) : null;
    const k = CLAVE[t]?.[0];
    return k ? p[k] ?? null : null;
  };
  // Grupos de energía del juego → español
  const GRUPO = {
    WeaponGun: '🔫 Armas', Shield: '🛡️ Escudos', Cooler: '❄️ Enfriadores', Radar: '📡 Radar', QuantumDrive: '🌀 Cuántico',
    FlightController: '🚀 Motores', LifeSupportGenerator: '🫁 Soporte vital', WeaponMining: '⛏️ Minería', TractorBeam: '🧲 Rayo tractor',
    TowingBeam: '🪝 Remolque', SalvageHead: '🔧 Salvamento', PowerPlant: '⚡ Planta',
  };
  const DE_TIPO = { arma: 'WeaponGun', escudo: 'Shield', enfriador: 'Cooler', radar: 'Radar', mineria: 'WeaponMining', quantum: 'QuantumDrive' };
  const SECCION = [
    ['⚔️ Armas', ['soporte', 'arma']], ['🚀 Misiles', ['lanzador', 'misil']], ['🛡️ Defensa', ['escudo', 'contramedida']],
    ['⚡ Sistemas', ['planta', 'enfriador', 'quantum', 'radar']], ['⛏️ Minería', ['mineria']],
  ];
  // Por ahora se cambian las piezas; los soportes y lanzadores no (cambian lo que cabe dentro)
  const CAMBIABLE = new Set(['arma', 'misil', 'escudo', 'planta', 'enfriador', 'quantum', 'radar', 'mineria']);

  // ===== Configuración del jugador (por nave, en el navegador) =====
  const GUARDA = 'astillero-config';
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch { return {}; } };
  const cfgDe = (id) => leer()[id] || {};
  const guardar = (id, c) => { const t = leer(); if (Object.keys(c).length) t[id] = c; else delete t[id]; try { localStorage.setItem(GUARDA, JSON.stringify(t)); } catch {} };

  // Recorre las ranuras con su ruta («3.0» = hijo 0 de la ranura 3)
  function* todas(r, ruta = '') {
    for (let i = 0; i < (r || []).length; i++) {
      const s = r[i], k = ruta ? `${ruta}.${i}` : String(i);
      yield [k, s, ruta];
      yield* todas(s.h, k);
    }
  }
  const puesta = (s, k, cfg) => cfg[k] ?? s.s;

  /** Totales de una nave con una configuración (cfg vacía = de fábrica) */
  function totales(nave, cfg = {}) {
    const t = { dps: 0, alfa: 0, escudo: 0, gen: 0, frio: 0, pide: {}, misiles: 0, precio: 0 };
    for (const [k, s] of todas(nave.r)) {
      const p = D.piezas[puesta(s, k, cfg)];
      if (!p) continue;
      if (s.t === 'arma') { t.dps += p.dps || 0; t.alfa += p.alfa || 0; }
      if (s.t === 'escudo') t.escudo += p.vida || 0;
      if (s.t === 'planta') t.gen += p.da || 0;
      if (s.t === 'enfriador') t.frio += p.frio || 0;
      if (s.t === 'misil') t.misiles++;
      const g = DE_TIPO[s.t];
      if (g && g !== 'QuantumDrive' && p.usa) t.pide[g] = (t.pide[g] || 0) + p.usa;
    }
    // Lo que no son piezas cambiables (motores, soporte vital, tractor…) sale de la ficha de la nave
    for (const [g, v] of Object.entries(nave.pe?.pide || {})) if (!(g in t.pide) && !Object.values(DE_TIPO).includes(g)) t.pide[g] = v;
    if (!t.gen) t.gen = nave.pe?.gen || 0;
    t.pideTotal = Object.values(t.pide).reduce((a, b) => a + b, 0);
    return t;
  }

  // ===== 🚀 Naves =====
  const filtrosNaves = { q: '', tam: '', fab: '', orden: 'n' };
  function pintarNaves() {
    const fabs = [...new Set(D.naves.map((n) => n.fab).filter(Boolean))].sort();
    const q = Ignis.normalizar(filtrosNaves.q);
    let lista = D.naves.filter((n) => (!q || Ignis.normalizar(`${n.n} ${n.fab} ${n.rol}`).includes(q))
      && (!filtrosNaves.tam || String(n.tam) === filtrosNaves.tam) && (!filtrosNaves.fab || n.fab === filtrosNaves.fab));
    const o = filtrosNaves.orden;
    lista = lista.slice().sort((a, b) => (o === 'n' ? a.n.localeCompare(b.n) : (b[o] || 0) - (a[o] || 0)));
    $('as-contenido').innerHTML = `
      <div class="as-filtros">
        <input type="search" id="as-q" placeholder="🔎 Busca una nave: Gladius, Cutlass, Arrow…" value="${esc(filtrosNaves.q)}">
        <select id="as-tam" aria-label="Tamaño"><option value="">Todos los tamaños</option>${[1, 2, 3, 4, 5, 6].map((t) => `<option value="${t}" ${filtrosNaves.tam === String(t) ? 'selected' : ''}>Tamaño ${t}</option>`).join('')}</select>
        <select id="as-fab" aria-label="Fabricante"><option value="">Todos los fabricantes</option>${fabs.map((f) => `<option ${filtrosNaves.fab === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>
        <select id="as-orden" aria-label="Ordenar"><option value="n">Por nombre</option><option value="dps" ${o === 'dps' ? 'selected' : ''}>Más DPS</option><option value="escudo" ${o === 'escudo' ? 'selected' : ''}>Más escudo</option><option value="scu" ${o === 'scu' ? 'selected' : ''}>Más carga</option></select>
      </div>
      <p class="nota">${lista.length} naves y vehículos. Toca una para ver sus ranuras y su energía.</p>
      <div class="as-rejilla">${lista.slice(0, mostrar).map(tarjetaNave).join('')}</div>
      ${lista.length > mostrar ? '<p style="text-align:center"><button type="button" class="boton secundario" id="as-mas">Ver más</button></p>' : ''}`;
  }
  const tarjetaNave = (n) => {
    const c = Object.keys(cfgDe(n.id)).length;
    return `<button type="button" class="as-nave" data-nave="${esc(n.id)}">
      <span class="foto">${n.img ? `<img src="${esc(n.img)}" alt="" loading="lazy">` : (n.tierra ? '🚙' : '🚀')}</span>
      <span class="txt"><b>${esc(n.n)}</b><small>${esc(n.fab)}${n.rol ? ` · ${esc(n.rol)}` : ''}</small><br>
      <small>⚔️ ${num(n.dps)} DPS · 🛡️ ${num(n.escudo)}${c ? ` · <b style="color:var(--principal)">✎ tu versión</b>` : ''}</small></span></button>`;
  };

  // ===== Ficha de una nave =====
  let abierta = null;
  function abrirNave(id, empujar = true) {
    const n = D.naves.find((x) => x.id === id);
    if (!n) return;
    abierta = n;
    if (empujar) history.replaceState(null, '', `#nave=${encodeURIComponent(id)}`);
    pintarFicha();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  function cifra(etq, v, serie, dec = 0, unidad = '') {
    const d = serie == null || v == null ? 0 : v - serie;
    const dif = Math.abs(d) > 0.05 ? `<span class="dif ${d > 0 ? 'sube' : 'baja'}">${d > 0 ? '▲' : '▼'} ${num(Math.abs(d), dec)}</span>` : '';
    return `<div class="as-cifra"><small>${etq}</small><b>${num(v, dec)}${unidad}</b>${dif}</div>`;
  }
  function pintarFicha() {
    const n = abierta, cfg = cfgDe(n.id), serie = totales(n), tuya = totales(n, cfg);
    const cambios = Object.keys(cfg).length;
    $('as-contenido').innerHTML = `
      <button type="button" class="boton secundario chico as-volver" id="as-volver">← Todas las naves</button>
      <div class="as-ficha-cab">
        <div class="as-ficha-foto">${n.img ? `<img src="${esc(n.img)}" alt="${esc(n.n)}"><span class="credito">Imagen oficial de RSI</span>` : (n.tierra ? '🚙' : '🚀')}</div>
        <div>
          <h2 style="margin:.2rem 0">${esc(n.n)}</h2>
          <p class="nota" style="margin:0">${esc(n.fab)}${n.rol ? ` · ${esc(n.rol)}` : ''}${n.tam ? ` · tamaño ${n.tam}` : ''}${n.crew?.[0] ? ` · 👥 ${n.crew[0]}${n.crew[1] > n.crew[0] ? `–${n.crew[1]}` : ''}` : ''}${n.scu ? ` · 📦 ${num(n.scu)} SCU` : ''}</p>
          <div class="as-cifras">
            ${cifra('⚔️ DPS del piloto', tuya.dps, serie.dps, 1)}
            ${cifra('💥 Daño por disparo', tuya.alfa, serie.alfa, 1)}
            ${cifra('🛡️ Escudo', tuya.escudo, serie.escudo)}
            ${cifra('⚡ Puntos de energía', tuya.gen, serie.gen)}
            ${cifra('❄️ Enfriamiento', tuya.frio, serie.frio)}
            ${cifra('🚀 Velocidad SCM', n.vel?.scm, null, 0, ' m/s')}
            ${cifra('🔥 Velocidad máxima', n.vel?.max, null, 0, ' m/s')}
            ${n.precio ? cifra('💰 Nave en el juego', n.precio, null, 0, ' aUEC') : ''}
          </div>
          <p class="nota">${cambios ? `✎ <b>Tu versión</b>: ${cambios} pieza${cambios > 1 ? 's' : ''} cambiada${cambios > 1 ? 's' : ''}. Las flechas comparan con la de fábrica. <button type="button" class="boton secundario chico" id="as-reset">↺ Volver a la de fábrica</button>` : 'De fábrica. Toca <b>✎ Cambiar</b> en una ranura para armar tu versión.'}</p>
          ${cambios ? '<p><button type="button" class="boton chico" id="as-copiar">🔗 Copiar enlace de mi versión</button></p>' : ''}
        </div>
      </div>
      <div class="as-cuerpo">
        <div>${secciones(n, cfg)}</div>
        <div class="as-energia">${energia(n, tuya, serie)}${compras(n, cfg)}</div>
      </div>`;
  }
  function secciones(n, cfg) {
    const filas = [...todas(n.r)];
    return SECCION.map(([titulo, tipos]) => {
      const mias = filas.filter(([, s, padre]) => tipos.includes(s.t) && (!padre || !tipos.includes(filas.find(([k]) => k === padre)?.[1].t)));
      if (!mias.length) return '';
      const html = [];
      for (const [k, s] of mias) {
        html.push(ranura(k, s, cfg, false));
        for (const [kh, sh] of filas.filter(([, , p]) => p === k)) {
          html.push(ranura(kh, sh, cfg, true));
          for (const [kn, sn] of filas.filter(([, , p]) => p === kh)) html.push(ranura(kn, sn, cfg, true));
        }
      }
      return `<section class="as-grupo"><h3>${titulo}</h3>${html.join('')}</section>`;
    }).join('');
  }
  function ranura(k, s, cfg, hijo) {
    const id = puesta(s, k, cfg), p = D.piezas[id], v = valor(p, s.t), cl = CLAVE[s.t];
    const tam = s.min === s.max ? `S${s.max ?? '?'}` : `S${s.min}–${s.max}`;
    const puede = s.e && CAMBIABLE.has(s.t);
    return `<div class="as-ranura ${hijo ? 'hijo' : ''} ${cfg[k] ? 'cambiada' : ''}">
      <span class="as-tam" title="Tamaño que acepta">${tam}</span>
      <span class="nom"><b>${p ? esc(p.n) : '<i>Vacía</i>'}</b><small>${TIPO[s.t] || esc(s.t)}${p?.grado ? ` · ${esc(p.clase || '')} ${esc(p.grado)}` : ''}${v != null && cl ? ` · ${num(v, 1)} ${cl[1]}` : ''}${p?.usa ? ` · 🔋 ${num(p.usa, 1)}` : ''}${p?.craft ? ' · 🛠️ se craftea' : ''}</small></span>
      ${puede ? `<button type="button" class="boton secundario chico" data-cambiar="${k}" aria-label="Cambiar">✎<span class="txt-cambiar"> Cambiar</span></button>` : `<span class="as-candado" title="${s.e ? 'Por ahora no se cambia aquí' : 'Viene fija en la nave'}">🔒</span>`}
    </div>`;
  }
  function pips(v, tope, fuera) {
    const c = Math.min(40, Math.ceil(v || 0));
    let h = '';
    for (let i = 0; i < c; i++) h += `<span class="${i + 1 > v ? 'medio' : ''} ${fuera && i >= fuera ? 'fuera' : ''}"></span>`;
    return h;
  }
  function energia(n, t, serie) {
    const pasa = t.pideTotal > t.gen + 0.01;
    const pct = t.gen ? Math.min(100, (t.pideTotal / t.gen) * 100) : 0;
    const tope = n.pe?.tope || {};
    const filas = Object.entries(t.pide).sort((a, b) => b[1] - a[1]).map(([g, v]) =>
      `<div class="as-pe"><span>${GRUPO[g] || esc(g)}</span><span class="as-pips">${pips(v)}</span><small>${num(v, 1)}${tope[g] ? ` · máx. ${tope[g]}` : ''}</small></div>`).join('');
    return `<section class="as-grupo">
      <h3>🔋 Puntos de energía</h3>
      <p style="margin:.2rem 0">La planta da <b>${num(t.gen, 1)}</b> puntos${serie && Math.abs(serie.gen - t.gen) > 0.05 ? ` (de fábrica ${num(serie.gen, 1)})` : ''} y todo encendido pide <b>${num(t.pideTotal, 1)}</b>.</p>
      <div class="as-barra-total ${pasa ? 'pasa' : ''}"><i style="width:${pasa ? 100 : pct}%"></i></div>
      <p class="nota" style="margin:.2rem 0 .6rem">${pasa ? `⚠️ Faltan <b>${num(t.pideTotal - t.gen, 1)}</b> puntos: en el juego no puedes tener todo al máximo a la vez. Reparte los puntos en el panel de energía (armas, escudos, motores…) según lo que hagas.` : '✅ Alcanza para tener todo encendido.'}</p>
      ${filas}
      ${n.pe?.cuantico ? `<p class="nota">🌀 En viaje cuántico pide <b>${num(n.pe.cuantico, 1)}</b> (los escudos se apagan).</p>` : ''}
      ${Object.keys(tope).length ? '<p class="nota">«máx.» es el tope de puntos que acepta ese grupo en el panel de energía.</p>' : ''}
      <p class="nota">Los números son los del juego (versión ${esc(D.version.split('-')[0])}).</p>
    </section>`;
  }
  function compras(n, cfg) {
    const lista = Object.entries(cfg).map(([k, id]) => ({ k, p: D.piezas[id] })).filter((x) => x.p);
    if (!lista.length) return '';
    let total = 0;
    const li = lista.map(({ p }) => {
      const t = p.tiendas?.[0];
      if (t) total += t.p;
      return `<li><b>${esc(p.n)}</b> — ${t ? `${Ignis.dinero(t.p)} en ${esc(t.t)}${t.s ? ` (${esc(t.s)})` : ''}` : (p.craft ? '🛠️ no se vende: se craftea' : 'no se vende en tiendas')}${p.craft && t ? ' · 🛠️ también se craftea' : ''}</li>`;
    }).join('');
    return `<section class="as-grupo"><h3>🛒 Lista de compras</h3><ul class="as-compras">${li}</ul>
      <p><b>Total: ${Ignis.dinero(total)}</b> <small class="nota">(la tienda más barata de cada pieza)</small></p>
      <p class="nota">Lo que se craftea lo ves en <a href="crafteo.html">🧪 Crafteo</a>.</p></section>`;
  }

  // ===== Elegir otra pieza para una ranura =====
  function elegir(k) {
    const n = abierta, cfg = cfgDe(n.id);
    const s = [...todas(n.r)].find(([kk]) => kk === k)?.[1];
    if (!s) return;
    const ahora = puesta(s, k, cfg);
    const ops = Object.entries(D.piezas).filter(([, p]) => p.t === s.t && !p.propia && p.tam != null && p.tam >= (s.min ?? 0) && p.tam <= (s.max ?? 99));
    if (s.s && !ops.some(([id]) => id === s.s) && D.piezas[s.s]) ops.unshift([s.s, D.piezas[s.s]]);
    ops.sort((a, b) => (valor(b[1], s.t) || 0) - (valor(a[1], s.t) || 0));
    const mx = Math.max(1, ...ops.map(([, p]) => valor(p, s.t) || 0));
    const cl = CLAVE[s.t];
    const html = ops.map(([id, p]) => {
      const v = valor(p, s.t), t = p.tiendas?.[0];
      return `<button type="button" class="as-op ${id === ahora ? 'puesta' : ''}" data-poner="${esc(id)}">
        <span><b>${esc(p.n)}</b>${id === s.s ? ' <small>· de fábrica</small>' : ''}<br><small>S${p.tam} · ${esc(p.fab)}${p.grado ? ` · ${esc(p.clase || '')} ${esc(p.grado)}` : ''}${p.usa ? ` · 🔋 ${num(p.usa, 1)}` : ''}${p.craft ? ' · 🛠️' : ''}</small>
        ${v != null ? `<span class="barra"><i style="width:${(v / mx) * 100}%"></i></span>` : ''}</span>
        <span style="text-align:right">${v != null && cl ? `<b>${num(v, 1)}</b><br><small>${cl[1]}</small>` : ''}<br><small>${t ? Ignis.dinero(t.p) : (p.craft ? 'craftear' : 'no se vende')}</small></span></button>`;
    }).join('');
    document.body.insertAdjacentHTML('beforeend', `<div class="as-elegir-fondo" id="as-el-fondo"></div>
      <div class="as-elegir" id="as-el" role="dialog" aria-label="Elegir pieza"><header><h3>${TIPO[s.t] || ''} · tamaño ${s.min === s.max ? s.max : `${s.min}–${s.max}`} <small class="nota">(${ops.length} que caben)</small></h3>
      <button type="button" class="boton secundario chico" id="as-el-cerrar">✕</button></header><div class="lista">${html}</div></div>`);
    document.body.classList.add('menu-abierto');
    $('as-el').dataset.k = k;
  }
  function cerrarElegir() { $('as-el')?.remove(); $('as-el-fondo')?.remove(); document.body.classList.remove('menu-abierto'); }

  // ===== 🔎 Buscador de piezas =====
  const fp = { t: 'arma', tam: '', grado: '', clase: '', q: '', orden: '', sube: false, solo: 'jugador' };
  const COLS = {
    arma: [['dps', 'DPS'], ['alfa', 'Por disparo'], ['rpm', 'Disparos/min'], ['alc', 'Alcance (m)'], ['vel', 'Vel. bala'], ['usa', '🔋']],
    escudo: [['vida', 'Vida'], ['regen', 'Regeneración'], ['espera', 'Espera (s)'], ['usa', '🔋'], ['em', 'Firma EM']],
    planta: [['da', 'Puntos'], ['em', 'Firma EM']],
    enfriador: [['frio', 'Frío'], ['usa', '🔋'], ['ir', 'Firma IR'], ['em', 'Firma EM']],
    quantum: [['vq', 'Velocidad (Mm/s)'], ['carga', 'Carga (s)'], ['enfria', 'Espera (s)'], ['comb', 'Combustible'], ['usa', '🔋']],
    radar: [['sens', 'Sensibilidad'], ['usa', '🔋'], ['em', 'Firma EM']],
    misil: [['danoT', 'Daño'], ['fija', 'Fijar (s)'], ['alc', 'Alcance (m)'], ['vel', 'Velocidad']],
    mineria: [['poderMax', 'Potencia'], ['alc', 'Alcance (m)'], ['usa', '🔋']],
  };
  const dato = (p, k) => (k === 'danoT' ? valor(p, 'misil') : k === 'poderMax' ? p.poder?.[1] : p[k]);
  function pintarPiezas() {
    const lista0 = Object.entries(D.piezas).filter(([, p]) => p.t === fp.t && !p.propia);
    const clases = [...new Set(lista0.map(([, p]) => p.clase).filter(Boolean))].sort();
    const tams = [...new Set(lista0.map(([, p]) => p.tam).filter((x) => x != null))].sort((a, b) => a - b);
    const q = Ignis.normalizar(fp.q);
    const cols = COLS[fp.t] || [];
    const orden = fp.orden || cols[0]?.[0];
    let lista = lista0.filter(([, p]) => (!q || Ignis.normalizar(`${p.n} ${p.fab}`).includes(q)) && (!fp.tam || String(p.tam) === fp.tam)
      && (!fp.grado || p.grado === fp.grado) && (!fp.clase || p.clase === fp.clase)
      && (!fp.solo || (fp.solo === 'venta' ? p.tiendas?.length : fp.solo === 'craft' ? p.craft : p.tiendas?.length || p.craft)));
    const vOrden = (p) => (orden === 'precio' ? p.tiendas?.[0]?.p ?? Infinity : orden === 'n' ? p.n : dato(p, orden) ?? -Infinity);
    lista.sort((a, b) => { const x = vOrden(a[1]), y = vOrden(b[1]); const r = typeof x === 'string' ? x.localeCompare(y) : y - x; return fp.sube ? -r : r; });
    const th = (k, txt, numero = true) => `<th class="${numero ? 'num' : ''} ${orden === k ? `orden ${fp.sube ? 'sube' : ''}` : ''}" data-orden="${k}">${txt}</th>`;
    $('as-contenido').innerHTML = `
      <div class="as-filtros">
        <input type="search" id="fp-q" placeholder="🔎 Nombre o fabricante" value="${esc(fp.q)}">
        <select id="fp-t" aria-label="Tipo">${Object.keys(COLS).map((t) => `<option value="${t}" ${fp.t === t ? 'selected' : ''}>${TIPO[t]}</option>`).join('')}</select>
        <select id="fp-tam" aria-label="Tamaño"><option value="">Todos los tamaños</option>${tams.map((t) => `<option value="${t}" ${fp.tam === String(t) ? 'selected' : ''}>Tamaño ${t}</option>`).join('')}</select>
        <select id="fp-grado" aria-label="Grado"><option value="">Todos los grados</option>${['A', 'B', 'C', 'D'].map((g) => `<option ${fp.grado === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
        <select id="fp-clase" aria-label="Clase"><option value="">Todas las clases</option>${clases.map((c) => `<option ${fp.clase === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <select id="fp-solo" aria-label="Cómo se consigue"><option value="jugador" ${fp.solo === 'jugador' ? 'selected' : ''}>🧑‍🚀 Se venden o craftean</option><option value="" ${fp.solo === '' ? 'selected' : ''}>Todas (también botín y NPC)</option><option value="venta" ${fp.solo === 'venta' ? 'selected' : ''}>💰 Se venden</option><option value="craft" ${fp.solo === 'craft' ? 'selected' : ''}>🛠️ Se craftean</option></select>
      </div>
      <p class="nota">${lista.length} piezas. Toca un encabezado para ordenar (otra vez, al revés).</p>
      <div class="as-tabla-caja"><table class="as-tabla">
        <thead><tr>${th('n', 'Pieza', false)}<th class="num">Tam.</th><th>Grado</th>${cols.map(([k, t]) => th(k, t)).join('')}${th('precio', 'Precio más bajo')}</tr></thead>
        <tbody>${lista.slice(0, 300).map(([, p]) => `<tr><td><b>${esc(p.n)}</b><br><small class="nota">${esc(p.fab)}${p.craft ? ' · 🛠️ se craftea' : ''}</small></td>
          <td class="num">S${p.tam ?? '?'}</td><td>${p.grado ? `<span class="as-grado ${esc(p.grado)}">${esc(p.grado)}</span> <small>${esc(p.clase || '')}</small>` : '—'}</td>
          ${cols.map(([k]) => `<td class="num">${num(dato(p, k), k === 'comb' ? 4 : 1)}</td>`).join('')}
          <td class="num">${p.tiendas?.[0] ? `${Ignis.dinero(p.tiendas[0].p)}<br><small class="nota">${esc(p.tiendas[0].l || p.tiendas[0].t)}</small>` : '—'}</td></tr>`).join('')}</tbody>
      </table></div>`;
  }

  // ===== Eventos =====
  function pintar() {
    document.querySelectorAll('#as-tabs button').forEach((b) => b.classList.toggle('activa', b.dataset.tab === tab));
    if (tab === 'piezas') return pintarPiezas();
    if (abierta) return pintarFicha();
    pintarNaves();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, th[data-orden]');
    if (!b) { if (e.target.id === 'as-el-fondo') cerrarElegir(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; if (tab === 'naves') { abierta = null; history.replaceState(null, '', location.pathname); } return pintar(); }
    if (b.dataset.nave) return abrirNave(b.dataset.nave);
    if (b.id === 'as-mas') { mostrar += 24; return pintarNaves(); }
    if (b.id === 'as-volver') { abierta = null; history.replaceState(null, '', location.pathname); return pintar(); }
    if (b.dataset.cambiar) return elegir(b.dataset.cambiar);
    if (b.id === 'as-el-cerrar') return cerrarElegir();
    if (b.dataset.poner) {
      const k = $('as-el').dataset.k, n = abierta, cfg = cfgDe(n.id);
      const s = [...todas(n.r)].find(([kk]) => kk === k)[1];
      if (b.dataset.poner === s.s) delete cfg[k]; else cfg[k] = b.dataset.poner;
      guardar(n.id, cfg); cerrarElegir(); return pintarFicha();
    }
    if (b.id === 'as-reset') { guardar(abierta.id, {}); return pintarFicha(); }
    if (b.id === 'as-copiar') {
      const cfg = cfgDe(abierta.id);
      const url = `${location.origin}${location.pathname}#nave=${encodeURIComponent(abierta.id)}&c=${encodeURIComponent(Object.entries(cfg).map(([k, v]) => `${k}~${v}`).join(','))}`;
      navigator.clipboard?.writeText(url).then(() => { b.textContent = '✅ Enlace copiado'; }, () => prompt('Copia este enlace:', url));
      return;
    }
    if (b.dataset.orden) { if (fp.orden === b.dataset.orden || (!fp.orden && COLS[fp.t]?.[0]?.[0] === b.dataset.orden)) fp.sube = !fp.sube; else { fp.orden = b.dataset.orden; fp.sube = b.dataset.orden === 'precio' || b.dataset.orden === 'n'; } return pintarPiezas(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarElegir(); });
  document.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'as-q') { filtrosNaves.q = e.target.value; mostrar = 24; const pos = e.target.selectionStart; pintarNaves(); const i = $('as-q'); i.focus(); i.setSelectionRange(pos, pos); }
    if (id === 'fp-q') { fp.q = e.target.value; const pos = e.target.selectionStart; pintarPiezas(); const i = $('fp-q'); i.focus(); i.setSelectionRange(pos, pos); }
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id, v = e.target.value;
    if (id === 'as-tam') filtrosNaves.tam = v; else if (id === 'as-fab') filtrosNaves.fab = v; else if (id === 'as-orden') filtrosNaves.orden = v;
    else if (id === 'fp-t') { fp.t = v; fp.orden = ''; fp.sube = false; fp.clase = ''; fp.tam = ''; }
    else if (id === 'fp-tam') fp.tam = v; else if (id === 'fp-grado') fp.grado = v; else if (id === 'fp-clase') fp.clase = v; else if (id === 'fp-solo') fp.solo = v;
    else return;
    if (id.startsWith('as-')) { mostrar = 24; pintarNaves(); } else pintarPiezas();
  });

  // Enlace compartido: #nave=<id>&c=ruta~pieza,…
  function desdeEnlace() {
    const h = new URLSearchParams(location.hash.slice(1));
    const id = h.get('nave');
    if (!id) return;
    const n = D.naves.find((x) => x.id === id);
    if (!n) return;
    if (h.get('c')) {
      const validas = new Map([...todas(n.r)].map(([k, s]) => [k, s]));
      const cfg = {};
      for (const par of h.get('c').split(',')) {
        const [k, pid] = par.split('~'); const s = validas.get(k), p = D.piezas[pid];
        if (s && p && p.t === s.t && s.e && CAMBIABLE.has(s.t)) cfg[k] = pid;
      }
      guardar(id, cfg);
    }
    abrirNave(id, false);
  }

  Ignis.datos('astillero').then((d) => {
    D = d;
    $('as-fuente').insertAdjacentHTML('afterbegin', `📦 Datos del juego <b>${esc(d.version.split('-')[0])}</b> (la Wiki todavía no trae la 5.0; se actualiza sola cuando la suba). `);
    pintar();
    desdeEnlace();
  }).catch((e) => Ignis.error($('as-contenido'), e));
})();
