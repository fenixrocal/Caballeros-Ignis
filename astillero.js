// ⚓ Astillero Ignis: ranuras de cada nave, equipo de fábrica, puntos de energía, buscador de piezas y compras.
// Hecho desde cero por la Orden con datos de la API de la Star Citizen Wiki y UEX (datos/astillero.json,
// lo arma tools/exportar-astillero.js del bot). El cálculo de daño completo es ProteoDPS de Braisro28.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(s);
  const num = (n, d = 0) => (n == null ? '—' : Ignis.num(n, d));
  let D = null, tab = 'naves', mostrar = 24;

  // 🎨 Íconos del kit de diseño (img/astillero/)
  const ICO = { arma: 'arma', soporte: 'gimbal', lanzador: 'lanzamisiles', misil: 'misil', escudo: 'escudo', planta: 'planta-energia', enfriador: 'enfriador', quantum: 'motor-cuantico', radar: 'radar', mineria: 'laser-minero', contramedida: 'contramedida', fija: 'arma-fija' };
  const ICO_E = { WeaponGun: 'arma', Shield: 'escudo', Cooler: 'enfriador', Radar: 'radar', QuantumDrive: 'motor-cuantico', FlightController: 'motores', LifeSupportGenerator: 'soporte-vital' };
  const ico = (t) => (ICO[t] ? `<img class="as-ico" src="img/astillero/iconos/${ICO[t]}.webp" alt="" width="30" height="30" loading="lazy">` : '');
  const icoE = (g) => (ICO_E[g] ? `<img src="img/astillero/energia/${ICO_E[g]}.webp" alt="" width="26" height="26">` : '');
  // Clase de la pieza en español (el juego las llama en inglés)
  const CLASE_ES = { Military: '🎖️ Militar', Civilian: '🏠 Civil', Competition: '🏁 Competición', Industrial: '🏭 Industrial', Stealth: '🥷 Sigilo' };
  const claseES = (c) => (c ? CLASE_ES[c] || c : '');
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
    ['⚔️ Armas', ['soporte', 'arma']], ['🚀 Misiles', ['lanzador', 'misil']], ['🛡️ Escudos', ['escudo']], ['🎆 Contramedidas', ['contramedida']],
    ['⚡ Planta de energía', ['planta']], ['❄️ Enfriadores', ['enfriador']], ['🌀 Motor cuántico', ['quantum']], ['📡 Radar', ['radar']], ['⛏️ Minería', ['mineria']],
  ];
  // Por ahora se cambian las piezas; los soportes y lanzadores no (cambian lo que cabe dentro)
  const CAMBIABLE = new Set(['arma', 'misil', 'escudo', 'planta', 'enfriador', 'quantum', 'radar', 'mineria', 'soporte', 'lanzador']);
  const MONTURA = new Set(['soporte', 'lanzador']);

  // ===== Configuración del jugador (por nave, en el navegador) =====
  const GUARDA = 'astillero-config';
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch { return {}; } };
  // 4 espacios por nave: 0 = de fábrica (solo se mira), 1-3 = tus versiones (con nombre). La de antes pasa a la versión 1.
  const VERS = 'astillero-versiones';
  const leerV = () => { try { return JSON.parse(localStorage.getItem(VERS)) || {}; } catch { return {}; } };
  const ponerV = (t) => { try { localStorage.setItem(VERS, JSON.stringify(t)); } catch {} };
  function versiones(id) {
    const t = leerV();
    if (!t[id]) { const viejo = leer()[id]; t[id] = { act: viejo ? 1 : 0, v: { 1: viejo || {}, 2: {}, 3: {} }, nom: {} }; }
    return t[id];
  }
  const nombreV = (x, i) => (i === 0 ? '🏭 De fábrica' : x.nom?.[i] || `Versión ${i}`);
  // 🛠️ Calidad de los materiales de lo fabricado: por nave y versión, { ranura: 0-1000 } (va escondida en cfg._q)
  const CAL = 'astillero-calidad';
  const leerC = () => { try { return JSON.parse(localStorage.getItem(CAL)) || {}; } catch { return {}; } };
  const calDe = (id, v) => leerC()[id]?.[v] || {};
  const ponerCal = (id, v, q) => { const t = leerC(); (t[id] ||= {})[v] = q; if (!Object.keys(q).length) delete t[id][v]; try { localStorage.setItem(CAL, JSON.stringify(t)); } catch {} };
  const conCal = (cfg, q) => Object.defineProperty(cfg, '_q', { value: q || {}, enumerable: false });
  const cfgDe = (id) => { const x = versiones(id); return conCal(x.act ? { ...(x.v[x.act] || {}) } : {}, x.act ? calDe(id, x.act) : {}); };
  const guardar = (id, c) => {
    const t = leerV(), x = t[id] || versiones(id);
    if (!x.act) { // estabas mirando la de fábrica: el cambio va a la primera versión vacía (o a la 1)
      x.act = [1, 2, 3].find((i) => !Object.keys(x.v[i] || {}).length) || 1;
      AVISO = `Tu cambio quedó en «${nombreV(x, x.act)}». La de fábrica no se toca.`;
    }
    x.v[x.act] = c; t[id] = x; ponerV(t);
  };
  let AVISO = '';

  const CARRO = 'astillero-carrito';
  const carro = () => { try { return JSON.parse(localStorage.getItem(CARRO)) || []; } catch { return []; } };
  const ponCarro = (l) => { try { localStorage.setItem(CARRO, JSON.stringify(l.slice(0, 60))); } catch {} };

  // Más datos de cada pieza, en una línea
  function detalle(p) {
    if (!p) return '';
    const x = [];
    if (p.t === 'arma') x.push(p.tipo, p.alfa && `${num(p.alfa, 1)} por disparo`, p.rpm && `${num(p.rpm)}/min`, p.alc && `${num(p.alc)} m`, p.vel && `bala ${num(p.vel)} m/s`, p.sos && p.sos < p.dps * 0.98 && `sostenido 10 s: ${num(p.sos)} DPS`);
    if (p.t === 'escudo') x.push(p.regen && `regenera ${num(p.regen)}/s`, p.espera && `espera ${num(p.espera, 1)} s`);
    if (p.t === 'quantum') x.push(p.carga && `carga ${num(p.carga, 1)} s`, p.enfria && `espera ${num(p.enfria, 1)} s`);
    if (p.t === 'misil') x.push(p.guia && `guía ${({ Infrared: 'infrarroja', Electromagnetic: 'electromagnética', CrossSection: 'por silueta' })[p.guia] || p.guia}`, p.fija && `fija en ${num(p.fija, 1)} s`, p.alc && `${num(p.alc)} m`);
    if (p.t === 'mineria') x.push(p.poder && `${num(p.poder[0])}–${num(p.poder[1])}`, p.alc && `${num(p.alc)} m`);
    if (p.t === 'radar') x.push(p.ayuda && `ayuda de puntería hasta ${num(p.ayuda)} m`);
    if (D.parcial && (p.t === 'arma' || p.t === 'escudo') && p.v !== D.parcial) x.push(`⚠️ medida de la ${D.version.split('-')[0]}`);
    if (p.em) x.push(`EM ${num(p.em)}`);
    if (p.ir) x.push(`IR ${num(p.ir)}`);
    return x.filter(Boolean).map(esc).join(' · ');
  }

  // Recorre las ranuras con su ruta («3.0» = hijo 0 de la ranura 3)
  // Lo que va dentro de una ranura: si cambiaste el soporte o el lanzador, lo que trae el nuevo
  const FIJA = 'fija'; // «arma fija»: se quita el gimbal y el arma va directo en la ranura
  function hijos(k, s, cfg = {}) {
    if (cfg[k] === FIJA && s.t === 'soporte') return [{ t: 'arma', min: s.max, max: s.max, e: 1 }];
    const p = cfg[k] && D.piezas[cfg[k]];
    if (p?.hp && MONTURA.has(s.t)) return p.hp;
    if (s.h?.length || !MONTURA.has(s.t)) return s.h || [];
    // Soporte o lanzador vacío de fábrica: las ranuras de dentro existen igual (vacías), para poder ponerle arma o misiles
    const f = D.piezas[s.s]; return f?.hp ? (VACIAS.get(f) || VACIAS.set(f, f.hp.map((x) => ({ ...x, s: undefined, h: undefined }))).get(f)) : [];
  }
  const VACIAS = new Map();
  function* todas(r, ruta = '', cfg = {}) {
    for (let i = 0; i < (r || []).length; i++) {
      const s = r[i], k = ruta ? `${ruta}.${i}` : String(i);
      yield [k, s, ruta];
      yield* todas(hijos(k, s, cfg), k, cfg);
    }
  }

  const puesta = (s, k, cfg) => cfg[k] ?? s.s;
  // La pieza puesta, con los efectos de la calidad si está fabricada (usa los efectos de su blueprint en Crafteo)
  let CRAFT_D = null;
  const CAL_MEMO = new Map();
  const QUE_TOCA = { weapon_damage: ['alfa', 'dps', 'sos', '*dano'], weapon_firerate: ['rpm', 'dps', 'sos'], shield_maxhealth: ['vida'], itemresource_powergeneration: ['da'], itemresource_coolantgeneration: ['frio'], quantum_speed: ['vq'], quantum_fuelrequirement: ['comb'] };
  function efectosDe(p) {
    const b = CRAFT_D && CRAFT_D.porNombre.get(Ignis.normalizar(p.n));
    return b ? (b.ingredientes || []).flatMap((i) => (i.efectos || []).map((e) => [e.clave, e.q0, e.q1, e.m0, e.m1])) : null;
  }
  function conCalidad(id, q) {
    const p = D.piezas[id];
    if (!p || q == null || !p.craft || !CRAFT_D) return p;
    const clave = `${id}@${q}`;
    if (CAL_MEMO.has(clave)) return CAL_MEMO.get(clave);
    const ef = efectosDe(p);
    if (!ef) return p;
    const m = Ignis.multCalidad(ef, q), x = { ...p, cal: q, mult: m };
    for (const [efecto, campos] of Object.entries(QUE_TOCA)) {
      if (!m[efecto] || m[efecto] === 1) continue;
      for (const c of campos) {
        if (c === '*dano') { if (x.dano) x.dano = Object.fromEntries(Object.entries(x.dano).map(([t, v]) => [t, v * m[efecto]])); }
        else if (typeof x[c] === 'number') x[c] = x[c] * m[efecto];
      }
    }
    CAL_MEMO.set(clave, x);
    return x;
  }
  const pz = (s, k, cfg) => conCalidad(puesta(s, k, cfg), cfg?._q?.[k]);

  /** Energía de varias plantas juntas. En el juego no se suman tal cual: cada una da su parte (energía ÷ plantas) más su tamaño por cada planta extra.
      Comprobado contra el total del juego en todas las naves de fábrica (302 de 302; 99 llevan 2 o más plantas). */
  const energiaDe = (pl) => pl.reduce((a, p) => a + (pl.length > 1 ? Math.round(p.da / pl.length) + (p.tam || 0) * (pl.length - 1) : p.da), 0);

  /** Escudos que trabajan a la vez: el juego pone un tope por nave (2) y los demás quedan de repuesto. Devuelve las rutas de los activos. */
  const todasMapa = (nave, cfg) => Object.fromEntries(todas(nave.r, '', cfg));
  function escudosActivos(nave, cfg = {}) {
    const l = []; for (const [k, s] of todas(nave.r, '', cfg)) if (s.t === 'escudo' && pz(s, k, cfg)?.vida) l.push(k);
    const tope = nave.pe?.tope?.Shield, nominal = l.reduce((a, k) => a + (pz(todasMapa(nave, cfg)[k], k, cfg)?.vida || 0), 0);
    return { activos: new Set(tope > 0 ? l.slice(0, tope) : l), puestos: l.length, nominal };
  }
  const regenDe = (nave, cfg) => { const e = escudosActivos(nave, cfg).activos; let r = 0; for (const [k, s] of todas(nave.r, '', cfg)) if (e.has(k)) r += pz(s, k, cfg)?.regen || 0; return r; };

  // Piezas que la Wiki trae sin sus puntos: medido en el panel de energía de la nave
  const USA_FALTA = { Frontline: 6 };
  /** Totales de una nave con una configuración (cfg vacía = de fábrica) */
  function totales(nave, cfg = {}) {
    const t = { dps: 0, alfa: 0, escudo: 0, gen: 0, frio: 0, pide: {}, inst: [], misiles: 0, danoMis: 0, q: 0, precio: 0 }, plantas = [], esc2 = escudosActivos(nave, cfg);
    for (const [k, s] of todas(nave.r, '', cfg)) {
      const p = pz(s, k, cfg);
      if (!p) continue;
      if (s.t === 'escudo' && !esc2.activos.has(k)) continue; // de repuesto: ni da vida ni pide energía
      if (s.t === 'arma') { t.dps += p.dps || 0; t.alfa += p.alfa || 0; }
      if (s.t === 'escudo') t.escudo += p.vida || 0;
      if (s.t === 'planta' && p.da) plantas.push(p);
      if (s.t === 'enfriador') t.frio += p.frio || 0;
      if (s.t === 'misil') { t.misiles++; t.danoMis += valor(p, 'misil') || 0; }
      if (s.t === 'quantum') { t.q += p.usa ?? USA_FALTA[p.n] ?? 0; t.conQ = true; }
      const g = DE_TIPO[s.t];
      if (g && g !== 'QuantumDrive' && p.usa) t.pide[g] = (t.pide[g] || 0) + p.usa;
      // Como en el juego: cada enfriador tiene su propia barra de puntos; lo demás va en una barra por grupo
      if (g === 'Cooler' && p.usa) t.inst.push({ k: `${g}#${k}`, g, pide: p.usa });
    }
    // Lo que no son piezas cambiables (motores, soporte vital, tractor…) sale de la ficha de la nave
    for (const [g, v] of Object.entries(nave.pe?.pide || {})) if (!(g in t.pide) && !Object.values(DE_TIPO).includes(g)) t.pide[g] = v;
    // Piezas propias sin sus puntos en los datos (el radar de la Idris, los enfriadores y escudos de la Javelin): vale el total de la ficha
    for (const g of ['Radar', 'Shield', 'WeaponGun', 'Cooler']) {
      const v = nave.pe?.pide?.[g]; if (!v || g in t.pide) continue;
      t.pide[g] = v;
      if (g === 'Cooler') { const ks = [...todas(nave.r, '', cfg)].filter(([, s]) => s.t === 'enfriador').map(([k]) => k); for (const k of ks.length ? ks : ['0']) t.inst.push({ k: `Cooler#${k}`, g, pide: v / (ks.length || 1) }); }
    }
    // Las armas comparten una reserva fija por nave: aunque los cañones gasten más, no acepta más puntos que ese tope
    const reserva = nave.pe?.tope?.WeaponGun;
    if (reserva > 0 && t.pide.WeaponGun) t.pide.WeaponGun = Math.min(t.pide.WeaponGun, reserva);
    t.gen = energiaDe(plantas) || nave.pe?.gen || 0;
    t.pideTotal = Object.values(t.pide).reduce((a, b) => a + b, 0);
    return t;
  }

  // ===== 🚀 Naves =====
  const filtrosNaves = { q: '', tam: '', fab: '', orden: 'n' };
  function pintarNaves() {
    $('as-flota')?.remove();
    document.body.classList.remove('as-en-ficha');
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
      <p class="nota">${lista.length} naves y vehículos. Toca una para ver sus ranuras y su energía. <span title="La galería de Naves y las cartas usan las 261 de la Ship Matrix de RSI (las que se venden como nave); el Astillero trae todas las que existen en el juego, con sus variantes (ediciones Wikelo, PYAM, ediciones especiales) y vehículos terrestres.">ℹ️ <u>¿Por qué aquí salen más naves que en la galería?</u></span></p>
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
  // 🛩️ Mi hangar: las naves abiertas como pestañas (hasta 6), para pasar de una a otra y elegirlas en el VS
  const HANGAR = 'astillero-hangar', MAX_HANGAR = 6;
  const hangar = () => { try { return (JSON.parse(localStorage.getItem(HANGAR)) || []).filter((id) => D.naves.some((x) => x.id === id)); } catch { return []; } };
  const ponerHangar = (l) => { try { localStorage.setItem(HANGAR, JSON.stringify(l.slice(0, MAX_HANGAR))); } catch {} };
  const alHangar = (id) => { const l = hangar(); if (!l.includes(id)) { if (l.length >= MAX_HANGAR) l.pop(); l.unshift(id); ponerHangar(l); } };
  function barraHangar(actual) {
    const l = hangar();
    const tab = (id) => { const n = D.naves.find((x) => x.id === id), x = versiones(id); return `<span class="hg-tab ${id === actual ? 'activa' : ''}"><button type="button" data-nave="${esc(id)}" title="${esc(n.fab)}">${esc(n.n)}${x.act ? `<small>${esc(nombreV(x, x.act))}</small>` : '<small>de fábrica</small>'}</button><button type="button" class="hg-x" data-hg-quitar="${esc(id)}" aria-label="Quitar ${esc(n.n)} del hangar">✕</button></span>`; };
    return `<nav class="hg" aria-label="Mi hangar"><span class="hg-t">🛩️ Mi hangar</span>${l.map(tab).join('')}
      ${l.length < MAX_HANGAR ? `<span class="hg-otra"><input list="hg-lista" id="hg-otra" placeholder="＋ Otra nave…" aria-label="Agregar otra nave al hangar"><datalist id="hg-lista">${D.naves.map((x) => `<option value="${esc(x.n)}">`).join('')}</datalist></span>` : ''}
      ${l.length ? `<a class="boton chico" href="mi-flota.html" title="Tus naves juntas y a escala">🚀 Mi flota</a>` : ''}${l.length >= 2 ? `<button type="button" class="boton chico hg-vs" data-hg-vs="1" title="Pelean las dos primeras de tu hangar">⚔️ VS con mi hangar</button>` : ''}</nav>`;
  }
  function abrirNave(id, empujar = true) {
    const n = D.naves.find((x) => x.id === id);
    if (!n) return;
    abierta = n; alHangar(id);
    if (empujar) history.replaceState(null, '', `#nave=${encodeURIComponent(id)}`);
    pintarFicha();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  function cifra(etq, v, serie, dec = 0, unidad = '') {
    const d = serie == null || v == null ? 0 : v - serie;
    const dif = Math.abs(d) > 0.05 ? `<span class="dif ${d > 0 ? 'sube' : 'baja'}">${d > 0 ? '▲' : '▼'} ${num(Math.abs(d), dec)}</span>` : '';
    return `<div class="as-cifra"><small>${etq}</small><b>${num(v, dec)}${unidad}</b>${dif}</div>`;
  }
  async function materiales() { // suma lo que piden los blueprints de las piezas que solo se fabrican
    const caja = $('as-mats');
    if (!caja) return;
    try {
      const d = await crafteo(), suma = new Map(), sin = [];
      for (const id of caja.dataset.ids.split(',')) {
        const p = D.piezas[id], b = p && bpDe(d, p);
        if (!b) { if (p) sin.push(p.n); continue; }
        for (const i of b.ingredientes || []) {
          const o = i.opciones[0]; if (!o) continue;
          const k = `${o.nombre}|${o.recurso ? 1 : 0}`, x = suma.get(k) || { ...o, cantidad: 0, calidad: 0 };
          x.cantidad += o.cantidad; x.calidad = Math.max(x.calidad, o.calidad || 0); suma.set(k, x);
        }
      }
      caja.innerHTML = `<p><b>🧪 Para fabricar lo que no se vende</b> <small class="nota">(primera opción de cada ranura)</small>:</p><ul class="as-compras">${[...suma.values()].sort((a, z) => z.cantidad - a.cantidad).map((o) => `<li>${mat(o)}</li>`).join('')}</ul>${sin.length ? `<p class="nota">Sin blueprint en los datos: ${esc(sin.join(', '))}.</p>` : ''}`;
    } catch { caja.innerHTML = '<p class="nota">No pude cargar los datos de Crafteo.</p>'; }
  }
  // Secciones muy largas (las Armas de una Idris) se pueden partir entre columnas, para no dejar columnas vacías en monitores anchos
  function partirLargos() {
    const m = document.querySelector('.as-mosaico'); if (!m) return;
    const alto = innerHeight * 1.3;
    for (const g of m.children) g.classList.toggle('as-larga', g.offsetHeight > alto);
  }
  // 🧭 Distribución de la ficha (rediseño del 26 de diciembre de 2026): resumen arriba, 3 columnas en PC
  // (nave · equipo · energía) y pestañas en el celular. Nada se quita: todo lo de antes sigue en su pestaña.
  const FICHA = { tab: 'resumen', eq: 'armas', av: 'dano' };
  const EQ = [['armas', '⚔️ Armas', ['soporte', 'arma']], ['misiles', '🚀 Misiles', ['lanzador', 'misil']], ['defensa', '🛡️ Defensa', ['escudo', 'contramedida']], ['sistemas', '⚙️ Sistemas', ['planta', 'enfriador', 'quantum', 'radar']], ['mineria', '⛏️ Minería', ['mineria']]];
  const eqDe = (t) => (EQ.find(([, , ts]) => ts.includes(t)) || EQ[0])[0];
  const AV = [['dano', '⚔️ Daño'], ['defensa', '🧱 Casco y blindaje'], ['escudo', '🔰 Escudo en combate'], ['vuelo', '✈️ Vuelo y autonomía'], ['compras', '🛒 Compras'], ['donde', '📍 Dónde se compra'], ['carga', '📦 Carga'], ['vs', '⚔️ Duelo'], ['comparar', '⚖️ Comparar']];

  /** 🕸️ Perfil radial: cada eje es el puesto de la nave entre las de su mismo tamaño (0 = la más baja, 100 = la más alta),
   *  con su equipo de fábrica como referencia. Gris = de fábrica, naranja = tu versión. Sin dato = el eje no se dibuja. */
  const REF = {};
  const EJES = [
    ['dano', 'Daño', 'DPS sumando todas las armas (torretas incluidas)', (n, t) => [t.dps]],
    ['defensa', 'Defensa', 'Vida del escudo más vida del casco', (n, t) => [t.escudo + (n.vital || n.casco || 0) || null]],
    ['movil', 'Movilidad', 'Velocidad SCM y aceleración hacia delante', (n) => [n.vel?.scm, n.acel?.[0]]],
    ['auto', 'Autonomía', 'Alcance cuántico y minutos de hidrógeno acelerando', (n, t, cfg) => [alcanceQ(n, cfg)?.a, n.comb?.h && n.hidGasto?.principal ? n.comb.h / n.hidGasto.principal : null]],
    ['energia', 'Energía', 'Puntos que da la planta (lo que tienes para repartir, no lo que gastas)', (n, t) => [t.gen]],
    ['frio', 'Refrigeración', 'Capacidad de enfriamiento instalada', (n, t) => [t.frio]],
  ];
  function referencia(tam) {
    if (REF[tam]) return REF[tam];
    const l = D.naves.filter((x) => x.tam === tam && !x.tierra);
    return (REF[tam] = EJES.map(([, , , f]) => l.map((x) => f(x, totales(x), {})).reduce((acc, v) => { v.forEach((y, i) => { if (y > 0) (acc[i] ||= []).push(y); }); return acc; }, [])));
  }
  const puesto = (v, arr) => (v > 0 && arr?.length >= 5 ? (100 * (arr.filter((a) => a < v).length + 0.5 * arr.filter((a) => a === v).length)) / arr.length : null);
  function valoresRadial(n, t, cfg) {
    const ref = referencia(n.tam);
    return EJES.map(([k, nom, ayuda, f], e) => {
      const vs = f(n, t, cfg).map((v, i) => puesto(v, ref[e]?.[i])).filter((x) => x != null);
      return { k, nom, ayuda, v: vs.length ? vs.reduce((a, x) => a + x, 0) / vs.length : null };
    });
  }
  function radial(n, cfg, serie, tuya) {
    if (n.tierra || !n.tam) return '';
    const a = valoresRadial(n, serie, {}), b = valoresRadial(n, tuya, cfg);
    if (a.filter((x) => x.v != null).length < 3) return '';
    const R = 78, C = 110, ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / EJES.length;
    const pt = (i, v) => [C + Math.cos(ang(i)) * R * (v / 100), C + Math.sin(ang(i)) * R * (v / 100)];
    const poli = (l) => l.map((x, i) => (x.v == null ? null : pt(i, Math.max(4, x.v)))).filter(Boolean).map((p) => p.map((z) => z.toFixed(1)).join(',')).join(' ');
    const igual = a.every((x, i) => x.v === b[i].v);
    const fila = (x, i) => `<li title="${esc(x.ayuda)}"><span>${esc(x.nom)}</span><b>${x.v == null ? '<small>sin dato</small>' : `${num(b[i].v ?? x.v)}`}</b>${!igual && x.v != null && b[i].v != null && Math.round(b[i].v) !== Math.round(x.v) ? `<small class="${b[i].v > x.v ? 'sube' : 'baja'}">${b[i].v > x.v ? '▲' : '▼'} ${num(Math.abs(b[i].v - x.v))}</small>` : ''}</li>`;
    return `<section class="as-radial" aria-label="Perfil de la nave">
      <h3>🕸️ Perfil de la nave <small>entre las de tamaño ${n.tam}</small></h3>
      <svg viewBox="0 0 220 220" role="img" aria-label="Gráfica de perfil: ${b.map((x) => `${x.nom} ${x.v == null ? 'sin dato' : Math.round(x.v)}`).join(', ')}">
        ${[25, 50, 75, 100].map((r) => `<polygon class="red" points="${EJES.map((_, i) => pt(i, r).map((z) => z.toFixed(1)).join(',')).join(' ')}"/>`).join('')}
        ${EJES.map((e, i) => { const [x, y] = pt(i, 100), [lx, ly] = pt(i, 128); return `<line class="eje" x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" class="${a[i].v == null ? 'sin' : ''}"><title>${esc(e[2])}</title>${esc(e[1])}</text>`; }).join('')}
        <polygon class="fab" points="${poli(a)}"/>${igual ? '' : `<polygon class="tuya" points="${poli(b)}"/>`}
      </svg>
      <p class="as-radial-ley"><span class="fab">▬ De fábrica</span>${igual ? ' <small>(tu versión es igual)</small>' : ' <span class="tuya">▬ Tu versión</span>'}</p>
      <ul class="as-radial-l">${a.map(fila).join('')}</ul>
      <p class="nota">Es una guía para comparar, no una nota de «mejor nave»: cada eje dice en qué puesto queda entre las naves de su tamaño (de 0 a 100). Toca un nombre para ver qué mide. Las cifras exactas están en cada sección.</p>
    </section>`;
  }

  function pintarFicha() {
    setTimeout(() => { materiales(); flotante(); AVISO = ''; partirLargos(); ajustarFicha(); }, 0);
    document.body.classList.add('as-en-ficha');
    const n = abierta, cfg = cfgDe(n.id), serie = totales(n), tuya = totales(n, cfg);
    const R = reparto(n, tuya);
    const cambios = Object.keys(cfg).length;
    const scu = (n.carga || []).reduce((a, c) => a + (c.scu || 0), 0) || n.scu || 0;
    const vx = versiones(n.id);
    const av = (k, html) => (html ? `<div class="as-av" data-av="${k}">${html}</div>` : '');
    $('as-contenido').innerHTML = `
      <button type="button" class="boton secundario chico as-volver" id="as-volver">← Todas las naves</button>
      <div class="as-top">
        <div class="as-top-nave">
          <label class="as-top-elige"><small>Nave seleccionada</small><input id="as-otra-nave" list="as-top-lista" value="${esc(n.n)}" aria-label="Cambiar de nave"></label>
          <datalist id="as-top-lista">${D.naves.map((x) => `<option value="${esc(x.n)}">`).join('')}</datalist>
          <p class="nota" style="margin:.2rem 0 0">${esc(n.fab)}${n.tam ? ` · Tamaño ${n.tam}` : ''}${n.rol ? ` · ${esc(n.rol)}` : ''}${n.crew?.[0] ? ` · 👥 ${n.crew[0]}${n.crew[1] > n.crew[0] ? `–${n.crew[1]}` : ''}` : ''}</p>
          <span class="as-version" title="${D.juego && !D.version.startsWith(D.juego) ? `Armas, escudos, misiles, blindaje, deflexión y vuelo de la ${esc(D.juego)}. La vida del casco y el peso siguen de la ${esc(D.version.split('-')[0])}.` : `Todo de la ${esc(D.version.split('-')[0])} (Star Citizen Wiki y datos del juego).`}">${D.juego && !D.version.startsWith(D.juego) ? `Datos ${esc(D.juego)} · casco y peso ${esc(D.version.split('-')[0])}` : `Datos ${esc(D.version.split('-')[0])}`}</span>
        </div>
        <div class="as-controles">
          ${barraHangar(n.id)}
          ${barraVersiones(n)}
          ${AVISO ? `<p class="nota as-aviso-v">💾 ${esc(AVISO)}</p>` : ''}
          <p class="nota">${cambios ? `✎ <b>${esc(nombreV(vx, vx.act))}</b>: ${cambios} pieza${cambios > 1 ? 's' : ''} cambiada${cambios > 1 ? 's' : ''}. Las flechas comparan con la de fábrica.` : vx.act ? `✎ <b>${esc(nombreV(vx, vx.act))}</b>: todavía igual a la de fábrica. Toca «Cambiar» en una pieza.` : '🏭 <b>De fábrica</b>: solo para mirar. Para cambiar piezas elige una versión (V1, V2 o V3).'}</p>
          ${cambios ? '<p><button type="button" class="boton chico" id="as-copiar">🔗 Copiar enlace de mi versión</button> <button type="button" class="boton secundario chico" id="as-qr">📱 QR</button> <button type="button" class="boton secundario chico" id="as-png">🖼️ Imagen</button></p>' : ''}
        </div>
      </div>
      <div class="as-resumen" aria-label="Resumen de ${cambios ? 'tu versión' : 'la nave de fábrica'}" data-version="${cambios ? esc(nombreV(vx, vx.act)) : 'De fábrica'} · máximos nominales">
        <span title="DPS de ráfaga: todas las armas disparando a la vez, torretas incluidas (nominal, sin calor ni recarga)">${ico('arma')}<small>DPS ráfaga</small><b>${num(tuya.dps)}</b></span>
        <span title="Daño de un disparo de todas las armas juntas">${ico('fija')}<small>Por disparo</small><b>${num(tuya.alfa)}</b></span>
        <span>${ico('misil')}<small>Misiles</small><b>${tuya.danoMis ? num(tuya.danoMis) : '—'}</b></span>
        <span title="Vida de los escudos que funcionan a la vez (sin contar los de reserva)">${ico('escudo')}<small>Escudo</small><b>${num(tuya.escudo)}</b></span>
        <span class="energia ${R.usados > tuya.gen ? 'mal' : ''}" title="Puntos de energía repartidos / puntos que da la planta">${ico('planta')}<small>Energía</small><b>${num(R.usados)} / ${num(tuya.gen)}</b></span>
        <span title="Capacidad de la bodega"><i class="as-ico as-ico-txt" aria-hidden="true">📦</i><small>Carga</small><b>${scu ? `${num(scu)} SCU` : '—'}</b></span>
      </div>
      <nav class="as-tabs-ficha" role="tablist" aria-label="Partes de la ficha">${[['resumen', '📋 Resumen'], ['equipo', '🔧 Equipo'], ['energia', '⚡ Energía'], ['avanzado', '📊 Avanzado']].map(([k, t]) => `<button type="button" role="tab" data-ficha-tab="${k}" aria-selected="${FICHA.tab === k}">${t}</button>`).join('')}</nav>
      <div class="as-ficha3" id="as-ficha" data-tab="${FICHA.tab}" data-eq="${FICHA.eq}" data-av="${FICHA.av}">
        <aside class="as-col-izq" data-g="resumen">
          <div class="as-ficha-foto">${n.img ? `<img src="${esc(n.img)}" alt="${esc(n.n)}"><span class="credito">Imagen oficial de RSI</span>` : (n.tierra ? '🚙' : '🚀')}</div>
          <div class="as-vistas" data-vistas="${esc(n.id)}"></div>
          <h2 class="as-ficha-nom">${esc(n.n)}</h2>
          <div class="as-cifras">
            ${cambios ? cifra('⚔️ DPS contra la de fábrica', tuya.dps, serie.dps, 1) : ''}
            ${cambios ? cifra('🛡️ Escudo contra la de fábrica', tuya.escudo, serie.escudo) : ''}
            ${cifra('🚀 Velocidad SCM', n.vel?.scm, null, 0, ' m/s')}
            ${cifra('🔥 Velocidad máxima', n.vel?.max, null, 0, ' m/s')}
            ${n.precio ? cifra('💰 Nave en el juego', n.precio, null, 0, ' aUEC') : ''}
          </div>
          ${radial(n, cfg, serie, tuya)}
          <div class="as-col-acc"><button type="button" class="boton secundario" data-ir-av="comparar">⚖️ Comparar</button><button type="button" class="boton secundario" data-ir-av="vs">⚔️ Duelo y VS</button></div>
        </aside>
        <div class="as-col-centro" data-g="equipo">
          <section class="as-equipo"><h2>🔧 Equipamiento</h2>
            <p class="nota as-leyenda"><b class="oro">Cambiada</b> = pieza distinta a la de fábrica · <b>Fija</b> = viene puesta y no se cambia.${vx.act ? '' : ' Estás viendo la de fábrica: elige V1, V2 o V3 arriba para cambiar piezas.'}</p>
            <div class="as-eq-tabs" role="tablist" aria-label="Tipo de pieza">${EQ.map(([k, t]) => `<button type="button" role="tab" data-eq-tab="${k}" aria-selected="${FICHA.eq === k}">${t}</button>`).join('')}</div>
            ${secciones(n, cfg)}
            ${kitDe(n)}
          </section>
        </div>
        <aside class="as-col-der" data-g="energia">
          <div class="as-energia">${energia(n, tuya, serie, R)}</div>
          ${operativo(n, tuya, R)}
          ${frio(n, tuya)}${firmas(n, cfg)}
          <p class="nota as-origen">Origen del dato: <span class="as-medido">✔ medido</span> = lo probó la Orden en el juego · <small>≈ calculado</small> = sale de los datos del juego · <span class="as-medir">por medir</span> = falta probarlo. Sin dato no es cero.</p>
        </aside>
        <div class="as-avanzado" data-g="avanzado">
          <h2>📊 Datos avanzados</h2>
          <div class="as-av-tabs" role="tablist" aria-label="Datos avanzados">${AV.map(([k, t]) => `<button type="button" role="tab" data-av-tab="${k}" aria-selected="${FICHA.av === k}">${t}</button>`).join('')}</div>
          ${av('dano', panelDano(n, cfg, tuya))}${av('defensa', panelDefensa(n, cfg, tuya))}${av('escudo', panelEscudo(n, cfg))}${av('vuelo', vuelo(n, cfg))}
          ${av('compras', compras(n, cfg))}${av('donde', dondeNave(n))}${av('carga', carga(n) || '<section class="as-grupo"><h3>📦 Carga</h3><p class="nota">Esta nave no tiene bodega.</p></section>')}${av('vs', duelo(n))}${av('comparar', comparar(n))}
        </div>
      </div>`;
  }
  /** Después de dibujar: esconde las pestañas sin contenido y deja elegida una que tenga */
  function ajustarFicha() {
    const f = $('as-ficha'); if (!f) return;
    const r = document.querySelector('.as-resumen'); if (r) document.documentElement.style.setProperty('--alto-resumen', `${r.offsetHeight}px`); // las pestañas se pegan debajo del resumen
    for (const [k] of EQ) { const b = f.querySelector(`[data-eq-tab="${k}"]`); if (b) b.hidden = !f.querySelector(`.as-grupo[data-eq="${k}"]`); }
    if (!f.querySelector(`.as-grupo[data-eq="${FICHA.eq}"]`)) { const k = EQ.find(([x]) => f.querySelector(`.as-grupo[data-eq="${x}"]`))?.[0]; if (k) ponerFicha('eq', k); }
    for (const [k] of AV) { const b = f.querySelector(`[data-av-tab="${k}"]`); if (b) b.hidden = !f.querySelector(`.as-av[data-av="${k}"]`); }
  }
  function ponerFicha(que, k) {
    FICHA[que] = k;
    const f = $('as-ficha'); if (!f) return;
    f.dataset[que] = k;
    const sel = { tab: '[data-ficha-tab]', eq: '[data-eq-tab]', av: '[data-av-tab]' }[que];
    document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-selected', String(b.dataset[{ tab: 'fichaTab', eq: 'eqTab', av: 'avTab' }[que]] === k)));
  }
  // 🧰 Kit de otra nave: copia su equipo de fábrica a esta versión, por tipo de pieza y tamaño (lo que no cabe se deja)
  const KIT_T = [['arma', '⚔️ Armas'], ['soporte', '🎯 Torretas y soportes'], ['lanzador', '🚀 Lanzamisiles'], ['misil', '💥 Misiles'], ['escudo', '🛡️ Escudos'], ['planta', '⚡ Plantas'], ['enfriador', '❄️ Enfriadores'], ['quantum', '🌀 Cuántico'], ['radar', '📡 Radar'], ['contramedida', '🎆 Contramedidas']];
  const KIT = { de: null, tipos: new Set(KIT_T.map(([t]) => t)) };
  function kitDe(n) {
    const lista = D.naves.filter((x) => x.id !== n.id && (x.tam === n.tam || x.fab === n.fab)).sort((a, b) => (b.n.split(' ')[0] === n.n.split(' ')[0]) - (a.n.split(' ')[0] === n.n.split(' ')[0]) || a.n.localeCompare(b.n));
    return `<details class="as-kit"${KIT.de ? ' open' : ''}><summary>🧰 Ponerle el kit de otra nave</summary>
      <label>Nave <select data-kit-nave="1"><option value="">Elige…</option>${lista.map((x) => `<option value="${esc(x.id)}" ${KIT.de === x.id ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>
      <div class="as-kit-t">${KIT_T.map(([t, nom]) => `<label><input type="checkbox" data-kit-t="${t}" ${KIT.tipos.has(t) ? 'checked' : ''}> ${nom}</label>`).join('')}</div>
      <button type="button" class="boton chico" data-kit-poner="1" ${KIT.de ? '' : 'disabled'}>✨ Ponerlo en ${esc(nombreV(versiones(n.id), versiones(n.id).act || 1))}</button>
      <p class="nota">Se copia lo que trae de fábrica esa nave, pieza por pieza del mismo tipo y tamaño. Lo que no cabe en esta nave se deja como está. Puedes deshacerlo con «↺ Vaciar esta versión».</p></details>`;
  }
  function ponerKit(n) {
    const src = D.naves.find((x) => x.id === KIT.de); if (!src) return 0;
    const fuente = [...todas(src.r, '', {})].filter(([, s]) => s.s && KIT.tipos.has(s.t)).map(([k, s]) => ({ s, usado: false }));
    const cfg = { ...cfgDe(n.id) }; let puestas = 0;
    // pasada por niveles: primero lo de afuera (torretas), luego lo de dentro (que aparece con la torreta nueva)
    for (let vuelta = 0; vuelta < 4; vuelta++) for (const [k, s] of todas(n.r, '', cfg)) {
      if (!s.e || !KIT.tipos.has(s.t) || cfg[k]) continue;
      const f = fuente.find((y) => !y.usado && y.s.t === s.t && (D.piezas[y.s.s]?.tam ?? y.s.max) >= (s.min ?? 0) && (D.piezas[y.s.s]?.tam ?? y.s.max) <= (s.max ?? 99));
      if (!f) continue; f.usado = true;
      if (f.s.s !== s.s) { cfg[k] = f.s.s; puestas++; }
    }
    if (puestas) guardar(n.id, cfg); if (REP[n.id]) REP[n.id].puntos = null;
    return puestas;
  }
  function barraVersiones(n) {
    const x = versiones(n.id);
    const b = [0, 1, 2, 3].map((i) => { const c = i ? Object.keys(x.v[i] || {}).length : 0;
      return `<button type="button" data-version="${i}" class="${x.act === i ? 'activa' : ''}" aria-pressed="${x.act === i}">${esc(nombreV(x, i))}${i ? `<small>${c ? `${c} cambio${c > 1 ? 's' : ''}` : 'vacía'}</small>` : '<small>solo para mirar</small>'}</button>`; }).join('');
    return `<div class="as-versiones" role="group" aria-label="Versiones de la nave">${b}</div>
      ${x.act ? `<p class="as-v-acc"><button type="button" class="boton secundario chico" id="as-v-nombre">✏️ Ponerle nombre</button> <button type="button" class="boton secundario chico" id="as-v-dup">📄 Copiar a otra versión</button></p>` : ''}`;
  }
  // Firma de una ranura y lo de dentro: dos ranuras iguales se muestran juntas («2×») y se cambian juntas
  function firma(k, s, cfg) {
    // Incluir también la configuración de fábrica, tipos de puerto y calidad por posición.
    const { h, ...slot } = s;
    return JSON.stringify([slot, puesta(s,k,cfg), cfg._q?.[k] ?? null, cfg[k] != null,
      hijos(k,s,cfg).map((h,i)=>firma(k+'.'+i,h,cfg))]);
  }
  const abiertos = new Set();
  function control(s,k,cfg) {
    const p = pz(s,k,cfg);
    if (s.cat === 'PDC Turrets' || p?.sub === 'PDCTurret') return 'Defensa puntual · PDC';
    if (s.cat === 'Remote Turrets' || /remote/i.test(p?.n)) return 'Torretas remotas';
    if (s.cat === 'Manned Turrets' || p?.sub === 'MannedTurret' || /manned/i.test(p?.n)) return 'Torretas tripuladas';
    return s.cat === 'Turrets' ? 'Torretas · control sin confirmar' : 'Piloto y armas fijas';
  }
  function secciones(n, cfg) {
    const filas = [...todas(n.r, '', cfg)];
    const tipoDe = new Map(filas.map(([k, s]) => [k, s.t]));
    return SECCION.map(([titulo, tipos]) => {
      const mias = filas.filter(([, s, padre]) => tipos.includes(s.t) && (!padre || !tipos.includes(tipoDe.get(padre))));
      if (!mias.length) return '';
      const grupos = [];
      for (const [k, s] of mias) {
        const f = firma(k, s, cfg), g = grupos.find((x) => x.f === f);
        if (g) g.ks.push(k); else grupos.push({ f, s, ks: [k] });
      }
      grupos.sort((a, b) => (b.s.pn ? 1 : 0) - (a.s.pn ? 1 : 0));
      const compacto = ['soporte','lanzador'].includes(tipos[0]);
      if (compacto) for (const g of grupos) g.control = tipos[0]==='lanzador' ? 'Misiles y lanzadores' : control(g.s,g.ks[0],cfg);
      if (compacto) grupos.sort((a,b)=>a.control.localeCompare(b.control));
      const html = [];
      const sep = SEP[n.id] ||= new Set(), todoSep = sep.has(`*${tipos[0]}`);
      let hayGrupos = false;
      const bajar = (s, ks, nivel) => {
        html.push(ranura(ks, s, cfg, nivel));
        // Lo de dentro: las piezas iguales (los misiles de un lanzador) van juntas en un renglón, «8×»
        const hs = hijos(ks[0], s, cfg), juntos = [];
        hs.forEach((h, i) => {
          const f = firma(`${ks[0]}.${i}`, h, cfg), g = juntos.find((x) => x.f === f);
          if (g) g.is.push(i); else juntos.push({ f, h, is: [i] });
        });
        for (const g of juntos) {
          const claves = g.is.flatMap((i) => ks.map((k) => `${k}.${i}`));
          const primera = `${ks[0]}.${g.is[0]}`;
          if (g.is.length > 1 && (sep.has(primera) || todoSep)) {
            html.push(`<button type="button" class="as-plegar hijo" style="--nivel:${nivel + 1}" data-juntar="${primera}" data-sec="${tipos[0]}">⤡ Juntar las ${g.is.length}</button>`);
            for (const i of g.is) bajar(g.h, ks.map((k) => `${k}.${i}`), nivel + 1);
          } else {
            if (g.is.length > 1) { hayGrupos = true; html.push(`<button type="button" class="as-plegar hijo" style="--nivel:${nivel + 1}" data-separar="${primera}">⤢ Una por una (${g.is.length})</button>`); }
            bajar(g.h, claves, nivel + 1);
          }
        }
      };
      let anterior;
      for (const g of grupos) {
        if (compacto) {
          if (g.control !== anterior) html.push('<h4 class="as-control">'+g.control+'</h4>');
          anterior = g.control;
          const k=g.ks[0], clave=n.id+':'+k, items=new Map();
          const agregar=(r,slot)=>{
            if (slot.t==='arma'||slot.t==='misil') {
              const nombre='S'+(slot.max??'?')+' '+(pz(slot,r,cfg)?.n || 'vacía');
              items.set(nombre,(items.get(nombre)||0)+g.ks.length);
            }
            hijos(r,slot,cfg).forEach((h,i)=>agregar(r+'.'+i,h));
          };
          agregar(k,g.s);
          const resumen = [...items].map(([nom,c])=>c+'× '+esc(nom)).join(' · ');
          const base = MONTURA.has(g.s.t) ? 'S'+(g.s.max??'?')+' '+esc(pz(g.s,k,cfg)?.n || 'Montura vacía') : 'Posición directa';
          html.push(`<details class="as-paquete" data-paquete="${clave}" ${abiertos.has(clave)?'open':''}><summary><strong>${g.ks.length}× ${base}</strong> <span>${resumen}</span></summary>`);
        }
        if (g.ks.length > 1 && (todoSep || sep.has(g.ks[0]))) { // desplegado: cada una por separado
          hayGrupos = true;
          g.ks.forEach((k, i) => {
            html.push(`<div class="as-bloque suelta">${i === 0 ? `<button type="button" class="as-plegar" data-juntar="${g.ks[0]}" data-sec="${tipos[0]}">⤡ Juntar las ${g.ks.length}</button>` : ''}`);
            bajar(g.s, [k], 0); html.push('</div>');
          });
        } else {
          if (g.ks.length > 1) hayGrupos = true;
          html.push(`<div class="as-bloque">${g.ks.length > 1 ? `<button type="button" class="as-plegar" data-separar="${g.ks[0]}">⤢ Una por una (${g.ks.length})</button>` : ''}`);
          bajar(g.s, g.ks, 0); html.push('</div>');
        }
        if(compacto) html.push('</details>');
      }
      const boton = hayGrupos ? `<button type="button" class="boton secundario chico" data-todo="${tipos[0]}">${todoSep ? '⤡ Juntar las iguales' : 'Separar posiciones'}</button>` : '';
      return `<section class="as-grupo" id="sec-${tipos[0]}" data-eq="${eqDe(tipos[0])}"><h3>${titulo}<span class="as-h-acc">${compacto ? '<button type="button" class="boton secundario chico" data-abrir-grupos>Expandir todo</button><button type="button" class="boton secundario chico" data-cerrar-grupos>Contraer todo</button>' : ''}${boton}</span></h3>${html.join('')}</section>`;
    }).join('');
  }
  const SEP = {}; // por nave: grupos desplegados («*tipo» = toda la sección)
  // Botones para saltar a cada sección de ranuras
  function saltos(n) {
    const tipos = new Set([...todas(n.r)].map(([, s]) => s.t));
    const hay = SECCION.filter(([, ts]) => ts.some((t) => tipos.has(t)));
    return `<nav class="as-saltos" aria-label="Secciones">${hay.map(([t, ts]) => `<a href="#sec-${ts[0]}">${esc(t.replace(/^\S+\s/, ''))}</a>`).join('')}</nav>`;
  }
  // Nombres de las ranuras que el juego trae vacías y sin tipo (las agrega puertosVacios() del exportador)
  const PUERTO = { hardpoint_nose_railgun: '💥 Cañón de nariz (railgun)' };
  function ranura(ks, s, cfg, nivel) {
    const k = ks[0], id = puesta(s, k, cfg), v0 = id === FIJA ? { n: '🔒 Arma fija (sin gimbal)', t: 'soporte' } : null, p = v0 || pz(s, k, cfg), v = valor(p, s.t), cl = CLAVE[s.t];
    const q = cfg._q?.[k], fab = p && !v0 && p.craft && !MONTURA.has(s.t);
    const tam = s.min === s.max ? `S${s.max ?? '?'}` : `S${s.min}–${s.max}`;
    const puede = s.e && CAMBIABLE.has(s.t);
    const enCarro = id && carro().includes(id);
    const det = detalle(p);
    return `<div class="as-ranura ${nivel ? 'hijo' : ''} ${cfg[k] ? 'cambiada' : ''}${s.pn && !p ? ' as-extra' : ''}" style="--nivel:${nivel}">
      ${ico(id === FIJA ? 'fija' : s.t)}
      <span class="as-tam" title="Tamaño que acepta">${ks.length > 1 ? `<i>${ks.length}×</i>` : ''}${tam}</span>
      <span class="nom"><small class="as-id">Pos. ${ks.join(' · ')}</small>${cfg[k] ? '<em class="as-cambiada">Cambiada</em>' : ''}<b>${p ? esc(p.n) : s.pn ? `${PUERTO[s.pn] || '💥 Ranura extra'} <i>· vacía de fábrica</i>${puede ? ` <small>— toca ✎: ${s.alt?.includes('lanzador') ? 'arma fija o lanzador' : 'ponle un arma'}</small>` : ''}` : `<i>Vacía</i>${puede ? ' <small>— toca ✎ para ponerle algo</small>' : ''}`}</b><small>${TIPO[s.t] || esc(s.t)}${p?.grado ? ` · ${esc(claseES(p.clase))} ${esc(p.grado)}` : ''}${v != null && cl ? ` · <b>${num(v, 1)}</b> ${cl[1]}${ks.length>1 ? " c/u" : ""}${ks.length>1 && s.t==="arma" ? " · "+num(v*ks.length,1)+" "+cl[1]+" en total" : ""}` : ''}${p?.usa ? ` · 🔋 ${num(p.usa, 1)}` : ''}${p?.craft ? ' · 🛠️ se craftea' : ''}</small>${det ? `<small class="det">${det}</small>` : ''}${fab && q != null ? `<span class="as-cal">🛠️ Fabricada · calidad <input type="range" min="0" max="1000" step="25" value="${q}" data-cal="${ks.join(',')}" aria-label="Calidad de los materiales"> <b>${q}</b>${!CRAFT_D ? ' <small>(cargando efectos…)</small>' : p.mult ? ` <small>${Object.entries(p.mult).filter(([e, m]) => QUE_TOCA[e] && m !== 1).map(([e, m]) => `${({ weapon_damage: 'daño', weapon_firerate: 'cadencia', shield_maxhealth: 'escudo', itemresource_powergeneration: 'puntos', itemresource_coolantgeneration: 'frío', quantum_speed: 'velocidad', quantum_fuelrequirement: 'combustible' })[e]} ×${num(m, 2)}`).join(' · ') || 'sin cambio (la mitad: ×1,00)'}</small>` : ''}</span>` : ''}</span>
      <span class="acc">${p && !v0 ? `<button type="button" class="boton secundario chico" data-info="${esc(id)}" aria-label="Ficha de ${esc(p.n)}" title="Ficha: tiendas, blueprint y materiales">📋</button>` : ''}${p && !v0 && (p.tiendas?.length || p.craft) ? `<button type="button" class="boton secundario chico ${enCarro ? 'activo' : ''}" data-carro="${esc(id)}" aria-label="Agregar a la lista de compras" title="${enCarro ? 'Quitar de' : 'Agregar a'} la lista de compras">🛒</button>` : ''}${fab ? `<button type="button" class="boton secundario chico ${q != null ? 'activo' : ''}" data-fab="${ks.join(',')}" title="${q != null ? 'Quitar: comprada en tienda' : 'La fabriqué: elegir la calidad de los materiales'}" aria-label="Fabricada">🛠️</button>` : ''}${puede ? `<button type="button" class="boton secundario chico" data-cambiar="${ks.join(',')}" aria-label="Cambiar">✎<span class="txt-cambiar"> Cambiar${ks.length > 1 ? ` las ${ks.length}` : ''}</span></button>` : `<span class="as-candado" title="${s.e ? 'Por ahora no se cambia aquí' : 'Viene fija en la nave'}">🔒 Fija</span>`}</span>
    </div>`;
  }
  function pips(v, tope, fuera) {
    const c = Math.min(40, Math.ceil(v || 0));
    let h = '';
    for (let i = 0; i < c; i++) h += `<span class="${i + 1 > v ? 'medio' : ''} ${fuera && i >= fuera ? 'fuera' : ''}"></span>`;
    return h;
  }
  // 🔋 Reparto de puntos: como el panel de energía del juego. Modo combate (escudos y armas) o cuántico.
  const ORDEN_AUTO = ['FlightController', 'LifeSupportGenerator', 'Shield', 'WeaponGun', 'Cooler', 'Radar', 'QuantumDrive', 'WeaponMining', 'TractorBeam', 'TowingBeam', 'SalvageHead'];
  const REP = {}; // por nave: { modo, puntos: {grupo: n} | null (auto) }
  function grupos(n, t, modo) {
    const tope = n.pe?.tope || {}, lista = [];
    // Siempre las mismas barras en los dos modos; las que el modo no usa salen apagadas (off)
    const nav = modo === 'nav';
    for (const x of t.inst) lista.push({ ...x });
    if (t.pide.WeaponGun) lista.push({ k: 'WeaponGun', g: 'WeaponGun', pide: t.pide.WeaponGun, max: Math.ceil(tope.WeaponGun || t.pide.WeaponGun), off: nav });
    if (t.pide.Shield) lista.push({ k: 'Shield', g: 'Shield', pide: t.pide.Shield, off: nav });
    for (const g of ['Radar', 'WeaponMining']) if (t.pide[g]) lista.push({ k: g, g, pide: t.pide[g] });
    for (const [g, v] of Object.entries(t.pide)) if (!Object.values(DE_TIPO).includes(g)) lista.push({ k: g, g, pide: v });
    if (t.conQ) lista.push({ k: 'QuantumDrive', g: 'QuantumDrive', pide: Math.max(t.q, 1), off: !nav });
    lista.sort((a, b) => ORDEN_AUTO.indexOf(a.g) - ORDEN_AUTO.indexOf(b.g));
    const cuenta = {}, vistos = {};
    for (const x of lista) cuenta[x.g] = (cuenta[x.g] || 0) + 1;
    for (const x of lista) {
      vistos[x.g] = (vistos[x.g] || 0) + 1;
      const base = (GRUPO[x.g] || x.g).split(' ').slice(1).join(' ') || x.g;
      const uno = { Cooler: 'Enfriador', QuantumDrive: 'Cuántico', WeaponMining: 'Minería' }[x.g];
      x.nom = cuenta[x.g] > 1 ? `${uno || base} ${vistos[x.g]}` : (uno || base);
      x.max = Math.max(1, x.max || Math.ceil(x.pide));
    }
    return lista;
  }
  function reparto(n, t) {
    const r = (REP[n.id] ||= { modo: 'scm', puntos: null });
    const gs = grupos(n, t, r.modo), gen = Math.floor(t.gen);
    // En cuántico, el motor cuántico va primero
    const act = gs.filter((g) => !g.off).sort((a, b) => (b.g === 'QuantumDrive') - (a.g === 'QuantumDrive'));
    let puntos = r.puntos;
    if (!puntos) { // Auto: reparte en proporción a lo que pide cada grupo; lo que sobra, por prioridad
      puntos = {};
      const quiere = (g) => Math.min(g.max, Math.ceil(g.pide));
      const total = act.reduce((a, g) => a + quiere(g), 0) || 1;
      const f = Math.min(1, gen / total);
      let quedan = gen;
      for (const g of act) { const v = Math.min(quiere(g), g.g === 'QuantumDrive' ? quiere(g) : Math.max(1, Math.floor(quiere(g) * f)), quedan); puntos[g.k] = v; quedan -= v; }
      for (const g of act) { while (quedan > 0 && puntos[g.k] < quiere(g)) { puntos[g.k]++; quedan--; } }
    }
    const usados = act.reduce((a, g) => a + Math.min(puntos[g.k] || 0, g.max), 0);
    return { modo: r.modo, auto: !r.puntos, gs, puntos, usados, gen };
  }
  /** ⚙️ Lo que la nave puede hacer con este reparto (aproximado: proporcional a los puntos; el juego usa sus propias curvas).
      La ficha de fábrica (DPS, escudo) no cambia: esto es lo operativo. */
  function operativo(n, t, R) {
    const fr = (g) => { const x = R.gs.filter((y) => y.g === g); if (!x.length) return 0; const pide = x.reduce((a, y) => a + Math.min(y.max || 99, Math.ceil(y.pide)), 0), da = x.reduce((a, y) => a + Math.min(R.puntos[y.k] || 0, y.max || 99), 0); return pide ? Math.min(1, da / pide) : 1; };
    const nav = R.modo === 'nav', cfg = cfgDe(n.id), P = poder(n, cfg), regen = regenDe(n, cfg);
    const fE = nav ? 0 : fr('Shield'), fA = nav ? 0 : fr('WeaponGun'), fQ = nav ? fr('QuantumDrive') : 0;
    const dpsE = P.ene * fA, dpsF = nav ? 0 : P.fis + P.dis; // las balísticas no se cargan de la planta: siguen mientras haya munición
    const pc = (f) => `${Math.round(f * 100)} %`;
    // 🛡️ Regeneración medida por la Orden con el Laboratorio (25 de diciembre de 2026): Super Hornet Mk II con 3 FR-66 (423 / 1 112 / 1 757 HP/s con 2 / 4 / 6 puntos) y Gladius de fábrica con 2 AllStop (182 / 365 / 625 / 957 / 1 204 / 1 559 con 1 a 6):
    // cada escudo recibe primero su mínimo, el resto llena los escudos en orden; cada uno regenera regen × escalón × (puntos / máximo). Error ≤ 3 %.
    let rA = 0, conEsc = false;
    if (!nav) {
      const ea = escudosActivos(n, cfg).activos, g = R.gs.find((y) => y.g === 'Shield'); let quedan = g ? Math.min(R.puntos[g.k] || 0, g.max || 99) : 0;
      const L = []; for (const [k, s] of todas(n.r, '', cfg)) { if (!ea.has(k)) continue; const p = pz(s, k, cfg); if (p?.regen) L.push({ p, q: 0 }); }
      for (const x of L) { const m = Math.min(quedan, x.p.pmin ?? 1); x.q = m; quedan -= m; }
      for (const x of L) { const m = Math.min(quedan, (x.p.pmax || 99) - x.q); x.q += m; quedan -= m; }
      for (const { p, q } of L) {
        if (!p.rinde) { rA += p.regen * fE; continue; }
        conEsc = true; const paso = [...p.rinde].reverse().find(([d]) => q >= d), m = paso ? paso[1] : 0;
        rA += p.regen * m * (p.pmax ? q / p.pmax : 1);
      }
    }
    const lineaEsc = nav ? 'apagado en cuántico' : conEsc ? `${pc(fE)} · regenera ≈ <b>${num(rA)}/s</b> <span class="as-medido" title="Fórmula medida en el juego por la Orden con el Laboratorio: Gladius de fábrica (6 pruebas, error menor al 2 %) y Super Hornet Mk II con 3 FR-66 (error de 3 % o menos)">✔ medido</span>` : `${pc(fE)} · regenera ≈ ${num(regen * fE)}/s`;
    return `<div class="as-oper"><b>⚙️ Con este reparto</b> <small>(aproximado, proporcional a los puntos)</small>
      <div class="as-fila"><span>🛡️ Escudo</span><b>${lineaEsc}</b></div>
      <div class="as-fila"><span>⚔️ Armas de energía</span><b>${nav ? 'apagadas' : P.ene ? `${pc(fA)} · ≈ ${num(dpsE)} DPS <span class="as-medir" title="El juego no dice cuánto se carga el condensador con menos puntos">por medir</span>` : '—'}</b></div>
      <div class="as-fila"><span>🟠 Balísticas</span><b>${nav ? 'apagadas' : P.fis ? `${num(dpsF)} DPS (mientras haya munición)` : '—'}</b></div>
      <div class="as-fila"><span>🌀 Motor cuántico</span><b>${!t.conQ ? 'no tiene' : nav ? `listo (${pc(fQ)})` : 'apagado en combate'}</b></div>
      <p class="nota">La ficha de arriba sigue mostrando lo de fábrica (${num(t.dps)} DPS, escudo ${num(t.escudo)}). No se cuenta el calor ni la recarga del condensador de cada arma: el juego no los publica.</p></div>`;
  }
  function energia(n, t, serie, R) {
    const quedan = R.gen - R.usados;
    const cols = R.gs.map((g) => {
      const v = g.off ? 0 : Math.min(R.puntos[g.k] || 0, g.max);
      let celdas = '';
      for (let i = g.max - 1; i >= 0; i--) celdas += `<button type="button" class="${i < v ? 'on' : ''}" data-punto="${g.k}:${i + 1}" ${g.off ? 'disabled' : ''} aria-label="${esc(g.nom)}: ${i + 1} puntos"></button>`;
      const req = Math.min(g.max, Math.ceil(g.pide)), falta = !g.off && v < req;
      const nombre = g.nom;
      return `<div class="as-col ${falta ? 'corto' : ''} ${g.off ? 'apagada' : ''}" title="${esc(nombre)}: pide ${num(g.pide, 1)}"><b>${g.off ? '–' : v}/${req}</b><div class="celdas">${celdas}</div>
        <span>${icoE(g.g) || (GRUPO[g.g] || '').split(' ')[0]}</span><small>${esc(nombre)}</small>${falta ? `<em>Faltan ${req - v}</em>` : g.off ? '<em>Apagado</em>' : '<em></em>'}
        <span class="masmenos"><button type="button" ${g.off ? 'disabled' : ''} data-menos="${g.k}" aria-label="Quitar un punto a ${esc(nombre)}">−</button><button type="button" ${g.off ? 'disabled' : ''} data-mas="${g.k}" aria-label="Dar un punto a ${esc(nombre)}">+</button></span></div>`;
    }).join('');
    const pasa = t.pideTotal > t.gen + 0.01;
    return `<section class="as-grupo">
      <h3>🔋 Puntos de energía <span class="as-h-num">${R.usados} / ${R.gen}</span></h3>
      <div class="as-modos" role="group" aria-label="Modo">
        <button type="button" data-modo="scm" class="${R.modo === 'scm' ? 'activa' : ''}">⚔️ Combate</button>
        <button type="button" data-modo="nav" class="${R.modo === 'nav' ? 'activa' : ''}">🌀 Cuántico</button>
        <button type="button" data-modo="auto" class="${R.auto ? 'activa' : ''}" title="Reparte solo por prioridad">✨ Auto</button>
      </div>
      <p style="margin:.5rem 0 .2rem">Usas <b>${R.usados}</b> de <b>${R.gen}</b> puntos de la planta${serie && Math.abs(serie.gen - t.gen) > 0.05 ? ` (de fábrica ${num(serie.gen, 1)})` : ''}. ${quedan > 0 ? `Te quedan <b>${quedan}</b>.` : ''}</p>
      <div class="as-cols">${cols}</div>
      <details class="as-e-notas"><summary>ℹ️ Cómo funciona</summary>
      <p class="nota" style="margin:.4rem 0">Toca un cuadrito para darle o quitarle puntos a ese grupo. Las columnas en naranja tienen menos puntos de los que piden: funcionan más lento o más débiles.</p>
      <p class="nota" style="margin:.2rem 0">${pasa ? `⚠️ Con todo encendido pide <b>${num(t.pideTotal, 1)}</b> y la planta da <b>${num(t.gen, 1)}</b>: en el juego hay que repartir según lo que hagas.` : '✅ La planta alcanza para tener todo encendido.'}${n.pe?.gen ? ' En cuántico, escudos y armas quedan en pausa y entra el motor cuántico.' : ''}</p>
      <p class="nota" style="margin:.2rem 0">Aproximado con los números del juego (versión ${esc(D.version.split('-')[0])}): el juego reparte por pieza.</p>
      </details>
    </section>`;
  }
  // ⚔️ Daño por fuente: piloto, torretas tripuladas, remotas y defensa de punto
  function fuente(k, cfg, mapa) {
    const partes = k.split('.');
    for (let i = partes.length - 1; i > 0; i--) {
      const kk = partes.slice(0, i).join('.'), s = mapa.get(kk);
      if (!s || s.t !== 'soporte') continue;
      const p = D.piezas[puesta(s, kk, cfg)] || {};
      if (p.sub === 'PDCTurret') return 'pds';
      if (/remote/i.test(p.n || '')) return 'remota';
      if (['MannedTurret', 'BallTurret', 'TopTurret', 'BottomTurret'].includes(p.sub) || /manned|turret/i.test(p.n || '')) return 'tripulada';
    }
    return 'piloto';
  }
  function panelDano(n, cfg, t) {
    const mapa = new Map([...todas(n.r, '', cfg)].map(([k, s]) => [k, s]));
    const f = { piloto: [0, 0], tripulada: [0, 0], remota: [0, 0], pds: [0, 0] };
    for (const [k, s] of mapa) if (s.t === 'arma') { const p = pz(s, k, cfg); if (p) { const x = f[fuente(k, cfg, mapa)]; x[0] += p.alfa || 0; x[1] += p.dps || 0; } }
    const fila = (e, [a, d]) => `<tr><td>${e}</td><td class="num">${a ? num(a) : '—'}</td><td class="num">${d ? num(d) : '—'}</td></tr>`;
    return `<section class="as-grupo"><h3>⚔️ Daño</h3>
      <div class="as-dos"><div class="as-cifra"><small>Por disparo (todas)</small><b>${num(t.alfa)}</b></div><div class="as-cifra destacada"><small>DPS (todas)</small><b>${num(t.dps)}</b></div></div>
      <table class="as-mini"><thead><tr><th>Fuente</th><th class="num">Por disparo</th><th class="num">DPS</th></tr></thead><tbody>
      ${fila('🧑‍✈️ Piloto', f.piloto)}${fila('🎯 Torreta tripulada', f.tripulada)}${fila('📡 Torreta remota', f.remota)}${fila('🛡️ Defensa de punto', f.pds)}</tbody></table>
      ${t.danoMis ? `<div class="as-fila"><span>🚀 Daño de todos los misiles</span><b>${num(t.danoMis)}</b></div>` : ''}</section>`;
  }
  // 🛡️ Absorción del escudo: qué parte del daño se queda en el escudo y cuánta pasa al casco.
  // Del juego (Star Citizen Wiki): cada escudo trae, por tipo de daño, absorción y resistencia con un mínimo (escudo vacío) y un máximo (lleno).
  const TIPOS_D = [['fis', '🟠 Físico (balístico)', 'physical'], ['ene', '🔵 Energía', 'energy'], ['dis', '🟣 Distorsión', 'distortion']];
  const entre = (r, s) => (r ? r[0] + (r[1] - r[0]) * s : null);
  function absDe(n, cfg) { // promedio de los escudos puestos, pesado por su vida; si no traen, el de la nave
    const o = { abs: {}, res: {} }; let peso = 0; const suma = { abs: {}, res: {} };
    for (const [k, s] of todas(n.r, '', cfg)) {
      if (s.t !== 'escudo') continue; const p = pz(s, k, cfg); if (!p?.abs) continue;
      const w = p.vida || 1; peso += w;
      for (const q of ['abs', 'res']) for (const [t, r] of Object.entries(p[q] || {})) { const x = (suma[q][t] ||= [0, 0]); x[0] += r[0] * w; x[1] += r[1] * w; }
    }
    if (peso) { for (const q of ['abs', 'res']) for (const [t, x] of Object.entries(suma[q])) o[q][t] = [x[0] / peso, x[1] / peso]; return o; }
    return { abs: n.escAbs || {}, res: n.escRes || {} };
  }
  /** Lo que le pasa a una bala de daño d de tipo t, con el escudo al s (0-1) */
  function golpe(n, cfg, t, d, s, bli = DEF.bli) {
    const A = absDe(n, cfg), b = n.blindaje || {}, defl = (n.defl?.[t] || 0) * (bli / 100);
    const abs = s > 0 ? entre(A.abs[t], s) ?? 1 : 0, res = s > 0 ? entre(A.res[t], s) ?? 0 : 0;
    const alEscudo = d * abs * (1 - res), pasa = d * (1 - abs), rebota = pasa > 0 && pasa < defl;
    const alCasco = rebota ? 0 : pasa * (b[t] ?? 1);
    return { abs, res, alEscudo, pasa, rebota, alCasco, defl };
  }
  const DEF = { esc: 100, bli: 100, arma: null };
  /** El mismo cálculo en palabras, con un disparo de 100 */
  function ejemploEscudo(A, s) {
    const v = (t) => { const a = s > 0 ? entre(A.abs[t], s) ?? 1 : 0, r = s > 0 ? entre(A.res[t], s) ?? 0 : 0; return [100 * a * (1 - r), 100 * (1 - a)]; }, f = v('fis'), e = v('ene');
    if (!s) return '💡 Sin escudo, todo el disparo llega al casco.';
    return `💡 Un disparo de <b>100</b> con el escudo al ${Math.round(s * 100)} %: el <b>balístico</b> le baja <b>${num(f[0], 0)}</b> al escudo y <b>${num(f[1], 0)}</b> siguen hacia el casco; el de <b>energía</b> le baja <b>${num(e[0], 0)}</b> y ${e[1] > 0.5 ? `pasan ${num(e[1], 0)}` : 'no pasa nada al casco'}.`;
  }
  function panelEscudo(n, cfg) {
    const A = absDe(n, cfg), s = DEF.esc / 100, b = n.blindaje || {}, pc = (x) => (x == null ? '—' : `${Math.round(x * 100)} %`);
    if (!Object.keys(A.abs).length && !n.defl) return '';
    const filas = TIPOS_D.map(([t, nom]) => {
      const abs = entre(A.abs[t], s), res = entre(A.res[t], s);
      return `<tr><td>${nom}</td><td class="num">${s ? pc(abs) : '0 %'}</td><td class="num">${s ? pc(abs == null ? null : 1 - abs) : '100 %'}</td><td class="num">${s ? pc(res) : '—'}</td><td class="num"><b>${s && abs != null ? `× ${num(abs * (1 - (res || 0)), 2)}` : '—'}</b></td><td class="num">${pc(b[t])}</td><td class="num">${n.defl?.[t] ? num(n.defl[t] * DEF.bli / 100) : '—'}</td></tr>`;
    }).join('');
    const armas = DEF.arma && D.piezas[DEF.arma];
    let calc = '';
    if (armas) {
      const d = armas.dano || {}, per = armas.per || 1, tot = (Object.values(d).reduce((a, x) => a + x, 0) * per) || armas.alfa || 0;
      const partes = TIPOS_D.map(([t, nom, en]) => [t, nom, d[en] ?? (!Object.keys(d).length && t === 'ene' ? armas.alfa : 0)]).filter((x) => x[2] > 0);
      let E = 0, C = 0; const lineas = partes.map(([t, nom, dd]) => { const g = golpe(n, cfg, t, dd, s); E += g.alEscudo * per; C += g.alCasco * per;
        return `<li>${nom}: <b>${num(dd, 1)}</b> por bala → escudo <b>${num(g.alEscudo, 1)}</b> · pasa <b>${num(g.pasa, 1)}</b>${g.rebota ? ` · <span class="malo">🪨 rebota en el blindaje (menos de ${num(g.defl)})</span>` : ` · al casco <b>${num(g.alCasco, 1)}</b>`}</li>`; }).join('');
      const porSeg = armas.rpm ? armas.rpm / 60 : 0;
      calc = `<div class="as-calc"><p><b>${esc(armas.n)}</b> (S${armas.tam}) · ${num(tot, 1)} por disparo${per > 1 ? ` (${per} balas)` : ''}${porSeg ? ` · ${num(armas.rpm)} disparos/min` : ''}</p><ul>${lineas}</ul>
        <p>Por disparo: <b>${num(E, 1)}</b> al escudo y <b>${num(C, 1)}</b> al casco${porSeg ? ` · por segundo: <b>${num(E * porSeg)}</b> y <b>${num(C * porSeg)}</b>` : ''}.</p></div>`;
    }
    return `<section class="as-grupo as-escudo"><h3>🔰 Escudo y blindaje: qué pasa con cada disparo</h3>
      <label class="as-esc-pct">Escudo al <input type="range" min="0" max="100" step="5" value="${DEF.esc}" data-def-esc="1"> <b>${DEF.esc} %</b></label>
      ${n.defl ? `<label class="as-esc-pct">Blindaje al <input type="range" min="0" max="100" step="5" value="${DEF.bli}" data-def-bli="1"> <b>${DEF.bli} %</b> <small class="nota">la deflexión baja con la vida del blindaje (aproximado: en proporción)</small></label>` : ''}
      <div class="as-tabla-caja"><table class="as-tabla"><thead><tr><th>Daño</th><th class="num" title="Absorción: la parte del daño que se queda en el escudo">Al escudo</th><th class="num">Pasa al casco</th><th class="num" title="Resistencia del escudo: cuánto menos vida pierde el escudo">Resiste</th><th class="num" title="Absorción × (1 − resistencia): por cada punto de daño del arma, cuánta vida pierde el escudo">Baja al escudo</th><th class="num" title="Lo que recibe el casco por su blindaje">Blindaje</th><th class="num" title="Deflexión: si lo que pasa de una bala es menos que esto, rebota">Rebota bajo</th></tr></thead><tbody>${filas}</tbody></table></div>
      <p class="nota">Fórmula del juego: al escudo va <b>daño × absorción × (1 − resistencia)</b> y al casco <b>daño × (1 − absorción) × lo que recibe el blindaje</b>. La absorción y la resistencia van del mínimo (escudo vacío) al máximo (lleno). Si lo que pasa de una bala es menor que la <b>deflexión</b>, rebota sin hacer daño.</p>
      <p class="nota">${ejemploEscudo(A, s)}</p>
      <p class="nota">📦 Absorción y resistencia: ${D.absorcion ? `<b>${esc(D.absorcion)}</b> (SCMDB; iguales en todos los escudos)` : `${esc(D.version.split('-')[0])} (Star Citizen Wiki)`}. ${D.juego ? `Blindaje y deflexión: <b>${esc(D.juego)}</b> (medidas del juego).` : D.absorcion && !D.version.startsWith(D.absorcion) ? `⚠️ Blindaje y <b>deflexión</b>: todavía de la ${esc(D.version.split('-')[0])}. En la ${esc(D.absorcion)} la deflexión cambió y puede ser más alta: más balas pueden rebotar de las que salen aquí.` : ''}</p>
      <label class="as-calc-arma">🎯 ¿Qué le hace esta arma? <input list="as-armas-lista" data-def-arma="1" placeholder="Escribe un arma: Attrition-5, Deadbolt…" value="${armas ? esc(armas.n) + ' S' + armas.tam : ''}"></label>
      <datalist id="as-armas-lista">${Object.values(D.piezas).filter((p) => p.t === 'arma' && p.dps && !p.propia).map((p) => `<option value="${esc(p.n)} S${p.tam}">`).join('')}</datalist>${calc}</section>`;
  }
  function panelDefensa(n, cfg, t) {
    const regen = regenDe(n, cfg), ea = escudosActivos(n, cfg);
    const b = n.blindaje || {}, pct = (x) => (x == null ? 'Sin datos' : `${Math.round(x * 100)} %`);
    return `<section class="as-grupo"><h3>🛡️ Defensa</h3>
      <div class="as-dos"><div class="as-cifra"><small>Escudo</small><b>${num(t.escudo)}</b></div><div class="as-cifra destacada"><small>Regenera por segundo</small><b>${regen ? num(regen) : '—'}</b></div></div>${ea.puestos > ea.activos.size ? `
      <div class="as-fila"><span title="La que cuenta en combate: solo trabajan ${ea.activos.size} generadores a la vez">🛡️ Capacidad activa (${ea.activos.size} generadores)</span><b>${num(t.escudo)}</b></div>
      <div class="as-fila"><span title="La suma de todos los generadores puestos, también los de reserva">📋 Capacidad nominal (${ea.puestos} generadores)</span><b>${num(ea.nominal)}</b></div>
      <div class="as-fila"><span title="No gasta puntos de energía; entra a trabajar cuando uno de los activos se daña">🔁 De reserva</span><b>${ea.puestos - ea.activos.size}</b></div>
      <p class="nota">🛡️ En combate se cuenta la capacidad activa (${num(t.escudo)}), no la nominal: ${ea.puestos - ea.activos.size === 1 ? 'el de reserva entra' : 'los de reserva entran'} cuando un generador activo se daña.</p>` : ''}
      <div class="as-fila"><span>❤️ Vida vital (lo que hay que romper)</span><b>${n.vital ? num(n.vital) : 'Sin datos'}</b></div>
      <div class="as-fila"><span>🧱 Vida de todo el casco</span><b>${n.casco ? num(n.casco) : 'Sin datos'}</b></div>
      <div class="as-fila"><span>🛡️ Blindaje</span><b>${b.vida ? num(b.vida) : 'Sin datos'}</b></div>
      <div class="as-fila"><span>Recibe del daño físico</span><b>${pct(b.fis)}</b></div>
      <div class="as-fila"><span>Recibe del daño de energía</span><b>${pct(b.ene)}</b></div>
      <div class="as-fila"><span>Recibe de distorsión</span><b>${pct(b.dis)}</b></div>${b.gFis ? `
      <div class="as-fila"><span title="Por cada punto de daño que recibe el blindaje, cuánta de su vida pierde">🔨 El blindaje se gasta (físico · energía)</span><b>${pct(b.gFis)} · ${pct(b.gEne)}</b></div>` : ''}</section>`;
  }

  // ⚔️ Duelo: simulación simple hecha por la Orden (el cálculo completo es ProteoDPS de Braisro28)
  const DUELO = { rival: null, pa: 60, pb: 60 };
  function poder(n, cfg = cfgDe(n.id)) { // daño por segundo por tipo de las armas de la nave (con tu versión guardada)
    const o = { fis: 0, ene: 0, dis: 0 };
    for (const [k, s] of todas(n.r, '', cfg)) {
      if (s.t !== 'arma') continue;
      const p = pz(s, k, cfg);
      if (!p?.dps) continue;
      const d = p.dano || {}, tot = (d.physical || 0) + (d.energy || 0) + (d.distortion || 0);
      if (!tot) { if (/laser|energ|plasma|neutron|tachyon/i.test(p.tipo || '')) o.ene += p.dps; else o.fis += p.dps; continue; }
      o.fis += p.dps * (d.physical || 0) / tot; o.ene += p.dps * (d.energy || 0) / tot; o.dis += p.dps * (d.distortion || 0) / tot;
    }
    return o;
  }
  function aguante(n, cfg = cfgDe(n.id)) { return { esc: totales(n, cfg).escudo, casco: n.vital || n.casco || 0, b: n.blindaje || {} }; }
  // ⏱️ La pelea paso a paso: la bala reparte su daño entre escudo y blindaje; lo que pasa gasta el blindaje, y con él baja la deflexión.
  // Si lo que pasa de cada bala no supera la deflexión de ese momento, rebota: gasta blindaje pero no toca la vida vital.
  // Ojo: el juego da la deflexión y la vida del blindaje, pero no la curva entre las dos; aquí baja en proporción (aproximado).
  const MAX_PELEA = 1800;
  function pelea(at, def, prec) {
    const clave = `${prec}|${def.esc}|${def.casco}`, memo = (at.memo ||= new Map());
    if (memo.has(clave)) return memo.get(clave);
    const x = prec / 100, S0 = def.esc || 0, V0 = def.casco || 0, B0 = def.b.vida || 0, { gr = [], abs = {}, res = {}, defl = {}, b = {} } = at.sim || {}, gasto = { fis: b.gFis ?? 1, ene: b.gEne ?? 1, dis: 0 };
    let t = 0, e = S0, a = B0, v = V0, tEsc = S0 ? null : 0, tPasa = null, tBli = null;
    const p = { t: [0], e: [S0 ? 1 : 0], a: [1], v: [1], fin: Infinity };
    for (let i = 0; i < 4000 && t < MAX_PELEA && x > 0 && V0; i++) {
      const s = S0 ? e / S0 : 0, vida = B0 ? a / B0 : 1; let dE = 0, dA = 0, dV = 0, corte = Infinity;
      for (const g of gr) {
        const lleno = !g.raf || t < g.raf[0] - 1e-9, bal = g.balas * x * (lleno ? 1 : g.raf[0] / (g.raf[0] + g.raf[1]));
        if (g.raf && lleno) corte = Math.min(corte, g.raf[0] - t);
        const ab = s > 0 ? entre(abs[g.t], s) ?? 1 : 0, re = s > 0 ? entre(res[g.t], s) ?? 0 : 0, pasa = g.d * (1 - ab);
        dE += bal * g.d * ab * (1 - re);
        if (g.t === 'dis' || pasa <= 0) continue; // la distorsión no daña el casco
        dA += bal * pasa * gasto[g.t];
        if (pasa >= (defl[g.t] || 0) * vida) dV += bal * pasa * (b[g.t] ?? 1);
      }
      if (!(dE > 0 && e > 0) && !(dA > 0 && a > 0) && !dV) break; // ya nada cambia: no lo destruye
      if (dV && tPasa == null) tPasa = t;
      let dt = Math.min(corte, 5, e > 0 && dE ? 0.02 * S0 / dE : 5, a > 0 && dA ? 0.02 * B0 / dA : 5, dV ? 0.02 * V0 / dV : 5);
      dt = Math.max(dt, 0.002); if (dV) dt = Math.min(dt, v / dV);
      t += dt; e = Math.max(0, e - dE * dt); if (e < 0.005 * S0) e = 0; a = Math.max(0, a - dA * dt); v -= dV * dt;
      if (!e && tEsc == null) tEsc = t;
      if (!a && B0 && tBli == null) tBli = t;
      const ya = v <= 1e-6 * V0; p.t.push(t); p.e.push(S0 ? e / S0 : 0); p.a.push(B0 ? a / B0 : 1); p.v.push(ya ? 0 : v / V0);
      if (ya) { p.fin = t; break; }
    }
    Object.assign(p, { tEsc, tPasa, tBli }); memo.set(clave, p); return p;
  }
  function tiempo(at, def, prec) { return (at.lleg || 0) + pelea(at, def, prec).fin; }
  function estado(at, def, prec, t) { // cuánto le queda al otro a los t segundos
    const p = pelea(at, def, prec), T = p.t, n = T.length - 1; t = Math.max(0, t - (at.lleg || 0));
    if (t >= T[n] - 1e-6) return { esc: p.e[n], bli: p.a[n], casco: p.v[n] };
    let i = 0, j = n; while (j - i > 1) { const m = (i + j) >> 1; if (T[m] <= t) i = m; else j = m; }
    const f = (t - T[i]) / (T[j] - T[i]), y = (l) => l[i] + (l[j] - l[i]) * f;
    return { esc: y(p.e), bli: y(p.a), casco: y(p.v) };
  }
  const seg = (t) => (Number.isFinite(t) ? `${num(t, 2)} s` : 'no lo destruye');
  function duelo(n) {
    const lista = D.naves.map((x) => `<option value="${esc(x.n)}">`).join('');
    const o = DUELO.rival && D.naves.find((x) => x.id === DUELO.rival);
    let html = '';
    if (o) {
      const cA = cfgDe(n.id), cB = cfgDe(o.id), A = { n, at: poderVS(n, cA, o, VS.dist, cB), def: aguante(n, cA), p: DUELO.pa }, B = { n: o, at: poderVS(o, cB, n, VS.dist, cA), def: aguante(o, cB), p: DUELO.pb };
      A.t = tiempo(A.at, B.def, A.p); B.t = tiempo(B.at, A.def, B.p);
      const fin = Math.min(A.t, B.t), empate = Math.abs(A.t - B.t) < 0.05;
      const gana = !Number.isFinite(fin) ? null : empate ? null : (A.t < B.t ? A : B);
      const titulo = !Number.isFinite(fin) ? 'Ninguna destruye a la otra' : empate ? `Empate en ${seg(fin)}` : `Gana ${gana.n.n} en ${seg(fin)}`;
      const minimo = (X, Y) => { for (let i = 1; i <= 100; i++) if (tiempo(X.at, Y.def, i) < Y.t - 0.05) return `${i} %`; return 'no alcanza con esta configuración'; };
      const tarjeta = (X, Y, lado) => {
        const e = Number.isFinite(fin) ? estado(Y.at, X.def, Y.p, fin) : { esc: 1, bli: 1, casco: 1 };
        const dps = X.at.fis + X.at.ene + X.at.dis;
        return `<article class="as-vs ${lado} ${gana === X ? 'gana' : ''}"><h4>${esc(X.n.n)}</h4>
          <p>${num(dps)} DPS · <label>precisión <input type="range" min="0" max="100" value="${X.p}" data-prec="${lado}" aria-label="Precisión de ${esc(X.n.n)}"> <b>${X.p} %</b></label></p>
          <p class="estado">Escudo ${Math.round(e.esc * 100)} % · Blindaje ${Math.round(e.bli * 100)} % · Casco ${Math.round(e.casco * 100)} %</p>
          <p>Tiempo para destruir al rival: <b>${seg(X.t)}</b></p><p>Mínimo para ganar: <b>${minimo(X, Y)}</b></p>
          <small>Físico ${num(X.at.fis)} · energía ${num(X.at.ene)} · distorsión ${num(X.at.dis)} por segundo</small></article>`;
      };
      DUELO.texto = [`⚔️ Duelo · Astillero Ignis`, titulo, `${n.n}: ${num(A.at.fis + A.at.ene + A.at.dis)} DPS al ${A.p} % → ${seg(A.t)}`, `${o.n}: ${num(B.at.fis + B.at.ene + B.at.dis)} DPS al ${B.p} % → ${seg(B.t)}`, `Datos ${D.version.split('-')[0]}${D.parcial ? ` (armas y escudos ${D.parcial})` : ''} · simulación simple`].join('\n');
      html = `<h2 class="as-vs-titulo">${esc(titulo)}</h2><div class="as-vs-par">${tarjeta(A, B, 'a')}${tarjeta(B, A, 'b')}</div>
        <p><button type="button" class="boton chico" data-vs-abrir="${esc(o.id)}">⚔️ Verlo en VS Ignis</button> <button type="button" class="boton secundario chico" id="as-vs-copiar">📋 Copiar para Discord</button> <button type="button" class="boton secundario chico" id="as-vs-cambiar">⇄ Intercambiar</button></p>
        <p class="nota">${D.juego ? '' : D.parcial ? `<b>⚠️ Ojo:</b> las armas y los escudos ya son de la ${esc(D.parcial)}, pero el casco y el blindaje siguen en la ${esc(D.version.split('-')[0])}. El tiempo real puede ser mayor. ` : ''}Es la misma cuenta del VS Ignis, a ${num(VS.dist)} m: escudo con su absorción, deflexión y blindaje que se gasta, y armas que recargan o se calientan. No cuenta munición ni misiles, y es aproximada. Cada nave con tu versión guardada. Para el cálculo completo usa <a href="dps.html">ProteoDPS de Braisro28</a>.</p>`;
    }
    return `<section class="as-grupo as-duelo"><h3>⚔️ Duelo</h3>
      <div class="as-filtros"><input id="as-rival" list="as-naves-lista2" placeholder="¿Contra qué nave? Sabre, Arrow, Hornet…" value="${o ? esc(o.n) : ''}"><datalist id="as-naves-lista2">${lista}</datalist></div>${html}</section>`;
  }
  // 📡 Firmas: las de la nave de fábrica, más lo que cambian tus piezas
  function firmas(n, cfg) {
    const f = n.firma;
    if (!f?.em && !f?.ir) return '';
    let dEm = 0, dIr = 0;
    for (const [k, s] of todas(n.r, '', cfg)) if (cfg[k]) {
      const a = D.piezas[cfg[k]], b = D.piezas[s.s];
      dEm += (a?.em || 0) - (b?.em || 0); dIr += (a?.ir || 0) - (b?.ir || 0);
    }
    const linea = (etq, v, d, txt) => `<div class="as-fila"><span>${etq}</span><b>${num(v + d)}</b>${Math.abs(d) >= 1 ? `<span class="dif ${d < 0 ? 'sube' : 'baja'}">${d > 0 ? '▲' : '▼'} ${num(Math.abs(d))}</span>` : ''}<small>${txt}</small></div>`;
    return `<section class="as-grupo"><h3>📡 Firmas</h3>
      ${f.em ? linea('⚡ Electromagnética (EM)', f.em, dEm, 'en combate') : ''}
      ${f.emMax ? linea('⚡ EM en cuántico', f.emMax, dEm, 'la más alta') : ''}
      ${f.ir ? linea('🔥 Infrarroja (IR)', f.ir, dIr, 'calor') : ''}
      <p class="nota">Más baja es mejor: te detectan solo cuando están más cerca. Los enfriadores y plantas de sigilo (Stealth) la bajan.</p></section>`;
  }
  // 📦 Visor de carga: las rejillas de la nave en 3D (isométrico, hecho por la Orden), en cajas de 1 SCU (1,25 m)
  function carga(n) {
    const g = n.carga || []; if (!g.length) return '';
    const tot = g.reduce((a, x) => a + (x.scu || 0), 0), SCU = 1.25;
    const caja = (x) => {
      const cx = Math.max(1, Math.round(x.x / SCU)), cy = Math.max(1, Math.round(x.y / SCU)), cz = Math.max(1, Math.round(x.z / SCU));
      const k = Math.min(16, 150 / (cx + cz + cy)), iso = (a, b, c) => [(a - c) * k * 0.87, (a + c) * k * 0.5 - b * k];
      const P = (pts) => pts.map((p) => iso(...p).map((v) => v.toFixed(1)).join(',')).join(' ');
      let lineas = '';
      for (let i = 1; i < cx; i++) lineas += `<polyline points="${P([[i, cy, 0], [i, cy, cz]])}"/>`;
      for (let j = 1; j < cz; j++) lineas += `<polyline points="${P([[0, cy, j], [cx, cy, j]])}"/>`;
      for (let j = 1; j < cy; j++) lineas += `<polyline points="${P([[cx, j, 0], [cx, j, cz]])}"/><polyline points="${P([[0, j, cz], [cx, j, cz]])}"/>`;
      const pts = [[0, 0, 0], [cx, 0, 0], [cx, cy, 0], [0, cy, 0], [0, 0, cz], [cx, 0, cz], [cx, cy, cz], [0, cy, cz]].map((p) => iso(...p));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), vb = [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) - Math.min(...xs) + 8, Math.max(...ys) - Math.min(...ys) + 8].map((v) => v.toFixed(1)).join(' ');
      return `<figure class="cg-caja"><svg viewBox="${vb}" role="img" aria-label="Rejilla de ${num(x.scu)} SCU"><polygon class="cg-arr" points="${P([[0, cy, 0], [cx, cy, 0], [cx, cy, cz], [0, cy, cz]])}"/><polygon class="cg-der" points="${P([[cx, 0, 0], [cx, cy, 0], [cx, cy, cz], [cx, 0, cz]])}"/><polygon class="cg-izq" points="${P([[0, 0, cz], [cx, 0, cz], [cx, cy, cz], [0, cy, cz]])}"/><g class="cg-l">${lineas}</g></svg>
        <figcaption><b>${num(x.scu)} SCU</b> · ${num(x.x, 2)} × ${num(x.y, 2)} × ${num(x.z, 2)} m${x.max ? ` · caja máx. ${num(x.max)} SCU` : ''}</figcaption></figure>`;
    };
    return `<section class="as-grupo as-carga"><h3>📦 Carga: ${num(tot)} SCU en ${g.length} rejilla${g.length > 1 ? 's' : ''}</h3>
      <div class="cg-lista">${g.slice(0, 24).map(caja).join('')}</div>${g.length > 24 ? `<p class="nota">Y ${g.length - 24} rejillas más.</p>` : ''}
      <p class="nota">Cada cuadrito es una caja de 1 SCU (1,25 m). La caja más grande que cabe la pone el juego por rejilla${n.caja ? ` (en esta nave, hasta ${num(n.caja)} SCU)` : ''}. Medidas del juego.</p>
      <p><button type="button" class="boton chico" data-carga3d="${esc(n.id)}">📦 Acomodar cajas en 3D</button></p></section>`;
  }
  // ✈️ Vuelo, combustible y blindaje
  /** Alcance cuántico (Gm) con el motor de tu versión. 🌀 Medido por la Orden el 29 de diciembre de 2026 (Sabre Peregrine,
   *  91,3 Gm gastaron el 40,4 %): cuadra con combustible ÷ combGm (gasto por Gm del motor), NO con ÷ quantumFuelRequirement
   *  (que daba 4 veces menos). a = el que vale; b = el que mostrábamos antes (solo para la nota); medido = la Orden lo probó. */
  function alcanceQ(n, cfg = cfgDe(n.id)) {
    const q = n.comb?.q || n.qt?.comb; if (!q) return null;
    for (const [k, s] of todas(n.r, '', cfg)) if (s.t === 'quantum') { const p = pz(s, k, cfg); if (!p) return null; const fab = p === D.piezas[s.s], med = fab ? MEDIDAS[n.id]?.qt : null;
      return { motor: p.n, propio: !fab, a: med ? med.tanqueGm : p.combGm ? q / p.combGm : p.comb ? q / p.comb : fab && n.comb?.rango ? n.comb.rango : null, b: p.combGm && p.comb ? q / p.comb : null, medido: med || null, dudoso: !p.combGm }; }
    return n.comb?.rango ? { a: n.comb.rango, b: null } : null;
  }
  /** Frenado de la Wiki que no es creíble: sale de propulsores de frenado de menos de 1 G (p. ej. Avenger 0.08 G → 304 s).
   *  Se muestra «por medir» con el dato original en la ayuda, hasta probarlo en el juego. */
  const frenoMalo = (n) => n.acel?.[1] != null && n.acel[1] < 1;
  const frenoMedir = (x, n) => `<span class="as-medir" title="La Wiki (${esc(D.version.split('-')[0])}) da ${num(x, 1)} s porque cuenta solo los propulsores de frenado (${num(n.acel[1], 2)} G) y deja fuera los de maniobra, que también frenan. El juego no trae un dato de frenado: falta medirlo.">por medir</span>`;
  function vuelo(n, cfg) {
    const g = n.giro || {}, c = n.comb || {}, b = n.blindaje || {}, v = n.vuelo || {}, q = n.qt || {};
    const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)} %`), al = alcanceQ(n, cfg), dur = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${num(s, 1)} s`);
    const filas = [
      n.vel?.scm && ['🚀 Velocidad SCM (combate)', `${num(n.vel.scm)} m/s`],
      n.vel?.max && ['🛰️ Velocidad NAV (máxima)', `${num(n.vel.max)} m/s`],
      (v.turbo || n.vel?.boost) && ['🔥 Con turbo hacia delante / atrás', `${num(v.turbo || n.vel.boost)}${v.turboAtras ? ` / ${num(v.turboAtras)}` : ''} m/s`],
      v.a0scm && [`⏱️ De 0 a SCM · de SCM a 0${MEDIDAS[n.id]?.acel && MEDIDAS[n.id].acel.t95 > v.a0scm * 1.05 ? ' <span class="as-medir" title="Dato de la Wiki (${esc(D.version.split('-')[0])}). En el juego la Orden midió más tiempo: mira la fila «Medido por la Orden»">dato viejo</span>' : ''}`, `${num(v.a0scm, 2)} s · ${frenoMalo(n) ? frenoMedir(v.scm0, n) : `${num(v.scm0, 2)} s`}`],
      v.a0max && ['⏱️ De 0 a NAV · de NAV a 0', `${num(v.a0max, 1)} s · ${frenoMalo(n) ? frenoMedir(v.max0, n) : `${num(v.max0, 1)} s`}`],
      v.cap && ['🔋 Turbo: capacitor', `${num(v.cap)} · se llena en ${num(v.lleno, 1)} s${v.espera ? ` (empieza a los ${num(v.espera, 1)} s)` : ''}`],
      g.p && ['🔄 Giro (cabeceo · guiñada · alabeo)', `${num(g.p)} · ${num(g.y)} · ${num(g.r)} °/s`],
      g.pb && [`🔄 Con turbo <small title="Turbo = ×1,2: lo confirman los datos del juego 5.0 y los del controlador de vuelo en la API de la Star Citizen Wiki (Gladius 68 → 81,6 °/s)">✔ ×1,2</small>`, `${num(g.pb)} · ${num(g.yb)} · ${num(g.rb)} °/s`],
      n.acel && [`🚀 Aceleración adelante ${MEDIDAS[n.id]?.acel ? `<span class="as-medido" title="Medido por la Orden en el juego: ${num(MEDIDAS[n.id].acel.g, 1)} G de promedio hasta el 95 % de la SCM (${MEDIDAS[n.id].acel.veces} pruebas, ${esc(MEDIDAS[n.id].acel.fecha)})">✔ medido ${num(MEDIDAS[n.id].acel.g, 1)} G</span>` : '<small title="Empuje de todos los motores principales entre el peso con el equipo de fábrica">≈ calculada</small>'}`, `${num(n.acel[0], 1)} G`],
      MEDIDAS[n.id]?.acel && ['⏱️ Medido por la Orden: de 0 a la SCM', `${num(MEDIDAS[n.id].acel.t95, 2)} s al 95 % (${num(MEDIDAS[n.id].acel.top)} m/s)`],
      ...(n.prop || []).filter((t) => t.g < 60).map((t) => [`🧭 Propulsores ${({ Main: 'principales', Maneuver: 'de maniobra <span class="as-medir" title="Lateral, arriba y abajo van juntos: el juego no dice hacia dónde apunta cada uno">por medir</span>', Retro: 'de frenado', VTOL: 'VTOL' })[t.t] || t.t}`, `${t.c}× · ${num(t.g, 1)} G`]),
      c.h && ['⛽ Hidrógeno', `${num(c.h, 2)} SCU`],
      c.h && n.hidGasto?.principal && ['⛽ Solo acelerando hacia delante, dura ≈', `${num(c.h / n.hidGasto.principal / 60)} min`],
      c.h && n.hidGasto?.maniobra && [`⛽ ${MEDIDAS[n.id]?.hid ? `Volando en atmósfera (${esc(MEDIDAS[n.id].hid.modo.replace(/^volando en la atmósfera de /, '').replace(/ \(.*\)$/, ''))})` : 'En atmósfera o maniobrando sin parar'}, dura ≈ ${MEDIDAS[n.id]?.hid ? `<span class="as-medido" title="Medido por la Orden en el juego (${esc(MEDIDAS[n.id].hid.modo)}, ${num(MEDIDAS[n.id].hid.segundos)} s, ${esc(MEDIDAS[n.id].hid.fecha)}). El aire frena y la gravedad jala: trabajan el principal y los de maniobra.">✔ medido</span>` : '<small title="Cálculo con lo que gastan el principal y los de maniobra (la mitad del tiempo cada uno), comprobado por la Orden con la Gladius en microTech (−9 %)">≈ calculado</small>'}`, `${num(MEDIDAS[n.id]?.hid ? c.h / MEDIDAS[n.id].hid.scuMin : c.h / ((n.hidGasto.principal + n.hidGasto.maniobra) / 2) / 60)} min`],
      c.q && ['🌀 Combustible cuántico', `${num(c.q, 2)} SCU`],
      al?.a && [`📏 Alcance cuántico${al.motor ? ` con ${esc(al.motor)}` : ''}${al.medido ? ` <span class="as-medido" title="Medido por la Orden en el juego (${esc(al.medido.fecha)}): ${esc(al.medido.saltos.join(' · '))}; gastó el ${num(al.medido.gastado * 100, 1)} % del tanque (${num(al.medido.pctGm, 2)} % por Gm).">✔ medido</span>` : al.dudoso ? ' <small title="Este motor no trae el gasto por Gm: sale de otro dato del juego que puede dar menos de lo real. Falta medirlo con un salto.">≈ por confirmar</small>' : ` <small title="Combustible ÷ gasto por Gm del motor (dato del juego 5.0), comprobado con la Sabre Peregrine en un viaje de 91 Gm. Un salto de 20 Gm con el tanque lleno gasta ≈ ${num(2000 / al.a, 1)} %.">≈ calculado</small>`}`, `${num(al.a, 1)} Gm`],
      q.vel && ['🌀 Salto cuántico', `${num(q.vel)} km/s · carga en ${num(q.carga, 1)} s`],
      q.viaje && ['🌀 Ejemplo: Port Olisar → ArcCorp', dur(q.viaje)],
      v.vtol && ['🛬 Aceleración VTOL', `${num(v.vtol, 1)} m/s²`],
      n.defl && [`🪨 Deflexión del blindaje (físico · energía)${!D.juego && D.absorcion && !D.version.startsWith(D.absorcion) ? ` <small>⚠️ de la ${esc(D.version.split('-')[0])}</small>` : ''}`, `${num(n.defl.fis)} · ${num(n.defl.ene)} por bala`],
      n.casco && ['🧱 Vida del casco', num(n.casco)],
      b.vida && ['🛡️ Blindaje', `${num(b.vida)} · recibe ${pct(b.fis)} físico, ${pct(b.ene)} energía`],
      n.dim && ['📏 Medidas', `${n.dim.map((x) => num(x, 1)).join(' × ')} m${n.masa ? ` · ${num(n.masa / 1000, 1)} t` : ''}`],
    ].filter(Boolean);
    if (!filas.length) return '';
    return `<section class="as-grupo"><h3>✈️ Vuelo y casco</h3>${filas.map(([a, v]) => `<div class="as-fila"><span>${a}</span><b>${v}</b></div>`).join('')}</section>`;
  }
  // 💰 Dónde se compra y se alquila la nave (aUEC, UEX)
  function dondeNave(n) {
    const l = (x) => `<ul class="as-compras">${x.map((t) => `<li><b>${Ignis.dinero(t.p)}</b> · ${esc(t.t)}${t.l && !t.t.includes(t.l) ? ` · ${esc(t.l)}` : ''} <small>(${esc(t.s)})</small>${fechaP(t.d)}</li>`).join('')}</ul>`;
    if (!n.comprar && !n.alquilar && !n.seg) return '';
    const min = (m) => { const t = Math.round(m * 60); return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`; };
    return `<section class="as-grupo"><h3>💰 Conseguir la nave en el juego</h3>${n.comprar ? `<p><b>Comprarla</b></p>${l(n.comprar)}` : '<p>No se vende en tiendas del juego.</p>'}${n.alquilar ? `<p><b>Alquilarla (por día)</b></p>${l(n.alquilar)}` : ''}${n.seg ? `<p><b>🛟 Si la pierdes (seguro)</b></p><div class="as-fila"><span>Espera normal</span><b>${min(n.seg[0])}</b></div><div class="as-fila"><span>Pagando para apurarla</span><b>${min(n.seg[1])} · ${Ignis.dinero(n.seg[2])}</b></div><p class="nota">Seguro: valores base del juego ${esc(D.juego || '')}; en el juego pueden variar.</p>` : ''}<p class="nota">Precios en aUEC reportados por la comunidad en UEX.</p></section>`;
  }
  // ⚖️ Comparar dos naves (cada una con tu versión guardada)
  const CMP = { ids: null };
  const MAX_CMP = 4;
  const guardaCmp = () => { try { localStorage.setItem('astillero-comparar', JSON.stringify(CMP.ids)); } catch {} };
  const enlaceCmp = () => history.replaceState(null, '', '#comparar=' + CMP.ids.join(','));
  const sanos = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((id) => D.naves.some((x) => x.id === id)).slice(0, MAX_CMP);
  function comparar(n) {
    return '<section class="as-grupo"><h3>⚖️ Comparar con otras naves</h3><p>Pon hasta ' + MAX_CMP + ' naves lado a lado: daño, escudo, deflexión, blindaje, vuelo, componentes y precio.</p><p><button type="button" class="boton chico" data-cmp-mas="' + esc(n.id) + '">⚖️ Comparar la ' + esc(n.n) + '</button></p></section>';
  }
  /** Parte del DPS que no rebota en el blindaje del rival (sin escudo y con el blindaje entero) */
  function pasaBlindaje(X, Y) {
    const EN = { fis: 'physical', ene: 'energy' }; let tot = 0, pasa = 0;
    for (const [k, s] of todas(X.n.r, '', X.cfg)) {
      if (s.t !== 'arma') continue; const p = pz(s, k, X.cfg), d = p?.dano, uno = d && Object.values(d).reduce((a, b) => a + b, 0); if (!p?.dps || !uno) continue;
      for (const [t, en] of Object.entries(EN)) { if (!d[en]) continue; const x = p.dps * d[en] / uno; tot += x; if (!golpe(Y.n, Y.cfg, t, d[en], 0, 100).rebota) pasa += x; }
    }
    return tot ? { pasa, pct: pasa / tot } : null;
  }
  // 📱 Compartir la versión con un QR o como imagen (QR: qrcode-generator de Kazuhiko Arase, MIT, se baja solo al usarlo)
  const urlVersion = (id) => `${location.origin}${location.pathname}#nave=${encodeURIComponent(id)}&c=${encodeURIComponent(Object.entries(cfgDe(id)).map(([k, v]) => `${k}~${v}`).join(','))}`;
  let qrLib = null;
  const cargarQR = () => qrLib ||= new Promise((ok, mal) => { if (window.qrcode) return ok(window.qrcode); const s = document.createElement('script'); s.src = 'qrcode.js?v=1'; s.onload = () => ok(window.qrcode); s.onerror = () => mal(new Error('No pude cargar el QR')); document.head.append(s); });
  async function hacerQR(url) { const q = (await cargarQR())(0, 'L'); q.addData(url); q.make(); return q; }
  function pintarQR(c, q, x, y, tam) { const n = q.getModuleCount(), m = tam / (n + 8); c.fillStyle = '#fff'; c.fillRect(x, y, tam, tam); c.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(x + (j + 4) * m, y + (i + 4) * m, Math.ceil(m), Math.ceil(m)); }
  async function compartirVersion(modo, b) {
    const n = abierta, url = urlVersion(n.id); let q;
    try { q = await hacerQR(url); } catch (e) { b.textContent = '⚠️ Tu versión tiene demasiados cambios para un QR: usa el enlace'; return; }
    const x = datosCmp(n.id), nom = nombreV(x.v, x.v.act);
    if (modo === 'qr') {
      const d = document.createElement('dialog'); d.className = 'as-qr-dlg';
      const cv = document.createElement('canvas'); cv.width = cv.height = 360; pintarQR(cv.getContext('2d'), q, 0, 0, 360);
      d.innerHTML = `<h3>📱 ${esc(n.n)} · ${esc(nom)}</h3><p class="nota">Escanéalo con el celular para abrir esta versión en el Astillero.</p><div class="as-qr-caja"></div><p><button type="button" class="boton chico" data-cerrar>Cerrar</button></p>`;
      d.querySelector('.as-qr-caja').append(cv); d.onclick = (e) => { if (e.target === d || e.target.dataset.cerrar != null) { d.close(); d.remove(); } };
      document.body.append(d); d.showModal(); return;
    }
    // 🖼️ tarjeta 1200×630 sin fotos (así el canvas se puede guardar)
    const W = 1200, H = 630, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1d120b'); g.addColorStop(1, '#0b0d12'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#f08a3c'; c.fillRect(0, 0, W, 8);
    c.fillStyle = '#f7efe6'; c.font = '800 54px system-ui, sans-serif'; c.fillText(n.n, 60, 100);
    c.fillStyle = '#cdbfb2'; c.font = '500 26px system-ui, sans-serif'; c.fillText(`${nom} · Astillero de los Caballeros Ignis`, 60, 145);
    const cf = [['⚔️ DPS', x.t.dps], ['🛡️ Escudo activo', x.t.escudo], ['🔋 Puntos de energía', x.t.gen], ['📦 Carga', x.n.scu, ' SCU']].filter((v) => v[1]);
    cf.forEach(([e, v, u = ''], i) => { const cx = 60 + (i % 2) * 330, cy = 200 + Math.floor(i / 2) * 120; c.fillStyle = '#ffffff10'; c.fillRect(cx, cy, 310, 100); c.fillStyle = '#cdbfb2'; c.font = '500 22px system-ui, sans-serif'; c.fillText(e, cx + 18, cy + 36); c.fillStyle = '#ffb36b'; c.font = '800 38px system-ui, sans-serif'; c.fillText(num(v) + u, cx + 18, cy + 80); });
    const cambios = []; for (const [k, s] of todas(n.r, '', x.cfg)) { if (!(k in x.cfg)) continue; const p = pz(s, k, x.cfg); cambios.push(p ? p.n : '(vacía)'); }
    const cuenta = new Map(); for (const v of cambios) cuenta.set(v, (cuenta.get(v) || 0) + 1);
    c.fillStyle = '#f7efe6'; c.font = '700 24px system-ui, sans-serif'; c.fillText('Cambios', 60, 470);
    c.fillStyle = '#cdbfb2'; c.font = '500 21px system-ui, sans-serif';
    [...cuenta].slice(0, 4).forEach(([v, k], i) => c.fillText(`${k > 1 ? k + '× ' : ''}${v}`.slice(0, 48), 60 + (i % 2) * 330, 505 + Math.floor(i / 2) * 32));
    if (cuenta.size > 4) c.fillText(`y ${cuenta.size - 4} más`, 60, 571 + 20);
    pintarQR(c, q, 800, 150, 340); c.fillStyle = '#cdbfb2'; c.font = '500 20px system-ui, sans-serif'; c.fillText('Escanéalo para abrir esta versión', 812, 520);
    c.fillStyle = '#8f8276'; c.font = '500 16px system-ui, sans-serif'; c.fillText('Star Citizen® is a trademark of Cloud Imperium · Made By The Community · Proyecto de fans no oficial', 60, H - 24);
    const a = document.createElement('a'); a.download = `astillero-${n.id}.png`; a.href = cv.toDataURL('image/png'); a.click(); b.textContent = '✅ Imagen guardada';
  }
  function datosCmp(id) {
    const n = D.naves.find((x) => x.id === id), cfg = cfgDe(id), t = totales(n, cfg), ea = escudosActivos(n, cfg), A = absDe(n, cfg); const pzs = {};
    for (const [k, s] of todas(n.r, '', cfg)) { const p = pz(s, k, cfg); if (!p) continue; if (['escudo', 'planta', 'enfriador', 'quantum', 'radar'].includes(s.t)) { const g = (pzs[s.t] ||= new Map()); g.set(p.n, (g.get(p.n) || 0) + 1); } }
    return { n, cfg, t, ea, A, pzs, regen: regenDe(n, cfg), al: alcanceQ(n, cfg), v: versiones(id) };
  }
  // [nombre, valor, { menos: gana el menor, u: unidad, d: decimales, ayuda }]
  const FILAS_CMP = [
    ['⚔️ Ataque', [
      ['DPS de todas las armas', (x) => x.t.dps || null],
      ['Daño por disparo', (x) => x.t.alfa || null], ['Daño de misiles', (x) => x.t.danoMis || null], ['Misiles', (x) => x.t.misiles || null]]],
    ['🛡️ Escudo', [
      ['Capacidad activa', (x) => x.t.escudo || null, { ayuda: 'La de los generadores que trabajan a la vez' }], ['Capacidad nominal (todos los generadores)', (x) => x.ea.nominal || null], ['Regenera por segundo', (x) => x.regen || null],
      ['Segundos para llenarse', (x) => (x.regen && x.t.escudo ? x.t.escudo / x.regen : null), { menos: 1, d: 1, u: ' s' }],
      ['Resiste físico (escudo lleno)', (x) => (x.t.escudo && x.A.res.fis ? x.A.res.fis[1] * 100 : null), { u: ' %' }], ['Resiste energía (escudo lleno)', (x) => (x.t.escudo && x.A.res.ene ? x.A.res.ene[1] * 100 : null), { u: ' %' }]]],
    ['🪨 Blindaje y casco', [
      ['Deflexión física', (x) => x.n.defl?.fis, { ayuda: 'Una bala física que haga menos que esto rebota' }], ['Deflexión de energía', (x) => x.n.defl?.ene, { ayuda: 'Un disparo de energía que haga menos que esto rebota' }],
      ['Vida del blindaje', (x) => x.n.blindaje?.vida], ['Daño físico que recibe', (x) => (x.n.blindaje?.fis != null ? x.n.blindaje.fis * 100 : null), { menos: 1, u: ' %' }], ['Daño de energía que recibe', (x) => (x.n.blindaje?.ene != null ? x.n.blindaje.ene * 100 : null), { menos: 1, u: ' %' }],
      ['Penetración que llega a componentes', (x) => (x.n.pasa ? x.n.pasa[0] * 100 : null), { menos: 1, u: ' %', ayuda: 'Parte del daño de penetración que reciben escudos, plantas, enfriadores…' }],
      ['Vida vital', (x) => x.n.vital], ['Vida de todo el casco', (x) => x.n.casco]]],
    ['🚀 Velocidad y maniobra', [
      ['Velocidad SCM', (x) => x.n.vel?.scm, { u: ' m/s' }], ['Con turbo', (x) => x.n.vuelo?.turbo || x.n.vel?.boost, { u: ' m/s' }], ['Velocidad NAV', (x) => x.n.vel?.max, { u: ' m/s' }],
      ['Cabeceo', (x) => x.n.giro?.p, { u: ' °/s' }], ['Guiñada', (x) => x.n.giro?.y, { u: ' °/s' }], ['Alabeo', (x) => x.n.giro?.r, { u: ' °/s' }], ['Cabeceo con turbo', (x) => x.n.giro?.pb, { u: ' °/s' }],
      ['Aceleración adelante', (x) => x.n.acel?.[0], { u: ' G', d: 1 }], ['Peso', (x) => (x.n.masa ? x.n.masa / 1000 : null), { menos: 1, u: ' t', d: 1 }]]],
    ['⚙️ Componentes', [
      ['Escudos', (x) => x.pzs.escudo], ['Planta', (x) => x.pzs.planta], ['Enfriadores', (x) => x.pzs.enfriador], ['Motor cuántico', (x) => x.pzs.quantum], ['Radar', (x) => x.pzs.radar],
      ['Puntos de energía', (x) => x.t.gen || null], ['Enfriamiento', (x) => x.t.frio || null], ['Velocidad cuántica', (x) => (x.pzs.quantum ? velQ(x) : null), { u: ' Mm/s', d: 1 }], ['Alcance cuántico', (x) => x.al?.a, { u: ' Gm' }],
      ['Firma EM', (x) => x.n.firma?.em, { menos: 1, ayuda: 'De fábrica' }], ['Firma IR', (x) => x.n.firma?.ir, { menos: 1, ayuda: 'De fábrica' }]]],
    ['📦 Uso y precio', [
      ['Carga', (x) => x.n.scu || null, { u: ' SCU' }], ['Tripulación mínima', (x) => x.n.crew?.[0], { menos: 1 }], ['Precio en el juego', (x) => x.n.precio, { menos: 1, u: ' aUEC' }], ['Alquiler por día', (x) => x.n.alquilar?.[0]?.p, { menos: 1, u: ' aUEC' }],
      ['Seguro: espera', (x) => x.n.seg?.[0], { menos: 1, u: ' min', d: 1 }], ['Seguro: espera pagando', (x) => x.n.seg?.[1], { menos: 1, u: ' min', d: 1 }], ['Seguro: costo de apurarla', (x) => x.n.seg?.[2], { menos: 1, u: ' aUEC' }]]],
  ];
  const velQ = (x) => { for (const [k, s] of todas(x.n.r, '', x.cfg)) if (s.t === 'quantum') return pz(s, k, x.cfg)?.vq; return null; };
  function filaCmp(nombre, vals, o = {}) {
    if (vals.every((v) => v == null)) return '';
    vals = vals.map((v) => (typeof v === 'number' ? +v.toFixed(o.d || 0) : v));
    const normal = v=>JSON.stringify(v instanceof Map ? [...v].sort(([a],[b])=>String(a).localeCompare(String(b))) : v);
    if (o.filtrar && vals.every(v=>normal(v)===normal(vals[0]))) return '';
    const nums = o.sin ? [] : vals.filter((v) => typeof v === 'number'), mejor = nums.length > 1 && Math.min(...nums) !== Math.max(...nums) ? (o.menos ? Math.min(...nums) : Math.max(...nums)) : null;
    return '<tr><th scope="row"' + (o.ayuda ? ' title="' + esc(o.ayuda) + '"' : '') + '>' + nombre + (o.ayuda ? ' <small>ℹ️</small>' : '') + '</th>' + vals.map((v, i) => {
      if (v instanceof Map) return '<td class="num">' + [...v].map(([n, c]) => (c > 1 ? '<b>' + c + '×</b> ' : '') + esc(n)).join('<br>') + '</td>';
      if (v == null) return '<td class="num nota">—</td>';
      const g = mejor != null && v === mejor; if (g) MARCADOR[i] = (MARCADOR[i] || 0) + 1;
      // con dos naves, cuánto mejor es la que gana (en %)
      const otro = nums.length === 2 ? nums.find((x, j) => j !== nums.indexOf(v)) : null, pc = g && otro ? Math.round(Math.abs(v - otro) / Math.abs(otro) * 100) : 0;
      return '<td class="num ' + (g ? 'gana' : '') + '">' + (g ? '<small>Mejor' + (pc > 0 && pc < 10000 ? ' +' + pc + ' %' : '') + '</small> ' : '') + num(v, o.d || 0) + (o.u || '') + '</td>';
    }).join('') + '</tr>';
  }
  let soloDiferencias=false, MARCADOR = [];
  const plegadas = new Set();
  document.addEventListener('toggle', e=>{
    const d=e.target;
    if(d.isConnected && d.dataset?.paquete) d.open ? abiertos.add(d.dataset.paquete) : abiertos.delete(d.dataset.paquete);
  },true);
  function pintarComparar() {
    $('as-flota')?.remove(); document.body.classList.remove('as-en-ficha');
    if (!CMP.ids) { let g = null; try { g = JSON.parse(localStorage.getItem('astillero-comparar')); } catch {} CMP.ids = sanos(g); if (!CMP.ids.length) CMP.ids = sanos(hangar()); if (!CMP.ids.length) CMP.ids = sanos(['aegs-gladius', 'anvl-hornet-f7cm-mk2']); }
    enlaceCmp(); guardaCmp();
    const X = CMP.ids.map(datosCmp), N = X.length;
    const cab = X.map((x) => '<th class="num">' + (x.n.img ? '<img src="' + esc(x.n.img) + '" alt="" loading="lazy">' : '') + '<b>' + esc(x.n.n) + '</b><small>' + esc(nombreV(x.v, x.v.act)) + '</small><span class="as-cmp-b"><button type="button" class="boton secundario chico" data-cmp-abrir="' + esc(x.n.id) + '">✎ Armar</button><button type="button" class="boton secundario chico" data-cmp-quitar="' + esc(x.n.id) + '" aria-label="Quitar ' + esc(x.n.n) + '">✕</button></span></th>').join('');
    MARCADOR = [];
    const cuerpo = FILAS_CMP.map(([g,fs],i)=>{
      const filas=fs.map(([e,f,o])=>filaCmp(e,X.map(x=>f(x)??null),{...o,filtrar:soloDiferencias&&N>1})).join('');
      return filas ? `<tbody class="${plegadas.has(String(i))?'as-plegada':''}"><tr class="as-cmp-g"><th colspan="${N+1}"><button type="button" data-plegar-cmp="${i}" aria-expanded="${!plegadas.has(String(i))}">${g}</button></th></tr>${filas}</tbody>` : '';
    }).join('');
    // 🏆 marcador: en cuántas cifras gana cada nave
    const marcador = N > 1 ? `<tbody><tr class="as-cmp-marcador"><th scope="row">🏆 Cifras en las que gana</th>${X.map((x, i) => { const m = MARCADOR[i] || 0, top = Math.max(...X.map((_, j) => MARCADOR[j] || 0)); return `<td class="num ${m && m === top ? 'gana' : ''}"><b style="font-size:1.6em">${m}</b></td>`; }).join('')}</tr></tbody>` : '';
    const cruce = N > 1 ? '<section class="as-grupo"><h3>🎯 ¿Mis armas atraviesan su blindaje?</h3><div class="as-tabla-caja"><table class="as-tabla as-cmp"><thead><tr><th>Dispara ↓ · Recibe →</th>' + X.map((x) => '<th class="num">' + esc(x.n.n) + '</th>').join('') + '</tr></thead><tbody>'
      + X.map((a) => '<tr><th scope="row">' + esc(a.n.n) + '</th>' + X.map((b) => { if (a === b) return '<td class="num nota">·</td>'; if (!b.n.defl) return '<td class="num nota">Sin datos</td>'; const r = pasaBlindaje(a, b); return !r ? '<td class="num nota">Sin armas</td>' : '<td class="num ' + (r.pct > 0.99 ? 'gana' : r.pct < 0.01 ? 'pierde' : '') + '">' + Math.round(r.pct * 100) + ' % <small>' + num(r.pasa) + ' DPS</small></td>'; }).join('') + '</tr>').join('')
      + '</tbody></table></div><p class="nota">Parte del DPS que no rebota, ya sin escudo y con el blindaje entero. Compara el daño de cada bala con la deflexión. Los misiles y la distorsión no cuentan aquí.</p></section>' : '';
    const suma = (f) => X.reduce((a, x) => a + (f(x) || 0), 0), crew = suma((x) => x.n.crew?.[0]), faltaP = X.filter((x) => !x.n.precio);
    const flota = N > 1 ? '<section class="as-grupo"><h3>🛩️ Las ' + N + ' juntas, como flota</h3><div class="as-cifras">' + cifra('⚔️ DPS', suma((x) => x.t.dps)) + cifra('🛡️ Escudo activo', suma((x) => x.t.escudo)) + cifra('📦 Carga', suma((x) => x.n.scu), null, 0, ' SCU') + cifra('👥 Tripulación mínima', crew) + cifra('💰 Comprarlas', suma((x) => x.n.precio), null, 0, ' aUEC') + '</div>' + (faltaP.length ? '<p class="nota">Sin precio en tiendas del juego: ' + esc(faltaP.map((x) => x.n.n).join(', ')) + '.</p>' : '') + '</section>' : '';
    $('as-contenido').innerHTML = '<div class="as-filtros">' + (N < MAX_CMP ? '<input id="cmp-nueva" list="cmp-lista" placeholder="➕ Agrega una nave: Arrow, Sabre, Carrack…" aria-label="Agregar una nave"><datalist id="cmp-lista">' + D.naves.filter((x) => !CMP.ids.includes(x.id)).map((x) => '<option value="' + esc(x.n) + '">').join('') + '</datalist>' : '<span class="nota">Ya hay ' + MAX_CMP + ' naves: quita una para poner otra.</span>') + '<button type="button" class="boton secundario chico" data-cmp-copiar="1">🔗 Copiar enlace</button></div>'
      + (N ? `<div class="as-compara" style="--columnas:${N}"><button class="boton secundario chico" id="cmp-dif" aria-pressed="${soloDiferencias&&N>1}" ${N<2?'disabled':''}>Solo diferencias</button> <small>Casco y masa · ${esc(D.version)}　Otros datos · ${esc(D.juego || D.version)}</small><div class="as-tabla-caja" tabindex="0"><table class="as-tabla as-cmp"><thead><tr><th>Métrica</th>` + cab + '</tr></thead>' + marcador + (cuerpo||'<tbody><tr><td>Sin diferencias</td></tr></tbody>') + '</table></div></div><p class="nota">En verde, la mejor de cada fila (en firmas, peso y precio gana la más baja). Cada nave sale con la versión que tienes puesta en el Astillero; el enlace que copias lleva las naves, no tus versiones. Vida del casco y peso: ' + esc(D.version.split('-')[0]) + '; lo demás, ' + esc(D.juego || D.version.split('-')[0]) + '.</p>' : '<p>Agrega una nave para empezar.</p>') + cruce + flota;
  }
  // ⚖️ Comparar piezas del mismo tipo (en el Buscador)
  const CP = { t: null, ids: [] };
  const FILAS_P = [['Tamaño', 'tam', 0], ['DPS', 'dps', 1], ['DPS sostenido (10 s)', 'sos', 1], ['Daño por disparo', 'alfa', 1], ['Daño por bala', 'bala', 1], ['Disparos por minuto', 'rpm', 1], ['Alcance (m)', 'alc', 1], ['Velocidad (m/s)', 'vel', 1], ['Penetración (m)', 'pen', 1, 2], ['Balas', 'mun', 1], ['Disparos del condensador', 'cap', 1], ['Recarga (disparos/s)', 'rec', 1, 1],
    ['Daño', 'danoT', 1], ['Fijar (s)', 'fija', -1, 1], ['Vida del escudo', 'vida', 1], ['Regenera por segundo', 'regen', 1], ['Espera tras un golpe (s)', 'espera', -1, 1], ['Espera si se cae (s)', 'caida', -1, 1], ['Puntos que da', 'da', 1], ['Frío', 'frio', 1], ['Velocidad (Mm/s)', 'vq', 1, 1], ['Carga (s)', 'carga', -1, 1], ['Enfría (s)', 'enfria', -1, 1], ['Combustible por Gm', 'combGm', -1, 3], ['Sensibilidad', 'sens', 1, 2], ['Ayuda de puntería (m)', 'ayuda', 1], ['Potencia', 'poderMax', 1],
    ['🔋 Energía que pide', 'usa', -1, 1], ['Firma EM', 'em', -1], ['Firma IR', 'ir', -1], ['❤️ Vida del componente', 'cv', 1], ['🟣 Distorsión que aguanta', 'dx', 1], ['💰 Precio más bajo', 'precio', -1]];
  function cmpPiezas() {
    if (CP.t !== fp.t) { CP.t = fp.t; CP.ids = []; }
    if (!CP.ids.length) return '<p class="nota">⚖️ Toca «Comparar» en hasta ' + MAX_CMP + ' piezas para verlas lado a lado.</p>';
    const P = CP.ids.map((id) => D.piezas[id]), v = (p, k) => { const x = k === 'danoT' && p.t !== 'misil' ? null : k === 'precio' ? p.tiendas?.[0]?.p : k === 'bala' ? (p.per ? p.alfa / p.per : p.alfa) : dato(p, k); return typeof x === 'number' && !(x === 0 && ['mun', 'cap'].includes(k)) ? x : null; };
    return '<section class="as-grupo"><h3>⚖️ Comparando ' + P.length + ' de ' + MAX_CMP + '</h3><div class="as-tabla-caja"><table class="as-tabla as-cmp"><thead><tr><th></th>' + P.map((p, i) => '<th class="num"><b>' + esc(p.n) + '</b><small>S' + (p.tam ?? '?') + (p.grado ? ' · ' + esc(claseES(p.clase)) + ' ' + esc(p.grado) : '') + '</small><span class="as-cmp-b"><button type="button" class="boton secundario chico" data-info="' + esc(CP.ids[i]) + '">📋 Ficha</button><button type="button" class="boton secundario chico" data-cmp-pieza="' + esc(CP.ids[i]) + '" aria-label="Quitar ' + esc(p.n) + '">✕</button></span></th>').join('') + '</tr></thead><tbody>'
      + FILAS_P.map(([e, k, g, d]) => filaCmp(e, P.map((p) => v(p, k)), g === 0 ? { sin: 1 } : { menos: g < 0, d: d || 0 })).join('') + '</tbody></table></div><p class="nota">DPS sostenido: promedio de los primeros 10 segundos con recarga y calor, con el condensador normal del arma; en naves grandes puede rendir más.</p></section>';
  }
  // ❄️ Enfriamiento: lo que dan los enfriadores contra lo que pide la nave
  function frio(n, t) {
    const pide = Object.values(n.fr?.pide || {}).reduce((a, b) => a + b, 0);
    if (!t.frio || !pide) return '';
    const pct = Math.round((t.frio / pide) * 100);
    return `<section class="as-grupo"><h3>❄️ Enfriamiento</h3>
      <p style="margin:.2rem 0">Los enfriadores dan <b>${num(t.frio)}</b> y la nave pide <b>${num(pide, 1)}</b> con todo encendido: <b>${pct} %</b>.</p>
      <div class="as-barra-total ${pct < 100 ? 'pasa' : ''}"><i style="width:${Math.min(100, (pide / t.frio) * 100)}%"></i></div>
      <p class="nota">${pct >= 100 ? '✅ Alcanza: la nave no se calienta de más.' : '⚠️ No alcanza: con todo encendido la nave se calienta. Pon enfriadores mejores o apaga algo.'}</p></section>`;
  }

  // 🛒 Carrito con paradas (como el de las tiendas del juego): cada pieza se compra en la tienda que elijas;
  // se agrupa por lugar y arma la ruta. «Menos paradas» elige las tiendas para visitar los menos lugares.
  const TIENDA = 'astillero-tienda';
  const leerT = () => { try { return JSON.parse(localStorage.getItem(TIENDA)) || {}; } catch { return {}; } };
  const claveT = (t) => `${t.t}|${t.l}`;
  const tiendaDe = (id) => { const p = D.piezas[id], k = leerT()[id]; return p?.tiendas?.find((t) => claveT(t) === k) || p?.tiendas?.[0] || null; };
  const ponerTienda = (id, k) => { const x = leerT(); if (k) x[id] = k; else delete x[id]; try { localStorage.setItem(TIENDA, JSON.stringify(x)); } catch {} };
  function itemsCarro() {
    const m = new Map(), suma = (id, campo) => { if (!D.piezas[id]) return; const x = m.get(id) || { id, auto: 0, mano: 0 }; x[campo]++; m.set(id, x); };
    for (const id of carro()) suma(id, 'mano');
    return [...m.values()].map((x) => ({ ...x, n: x.auto + x.mano, p: D.piezas[x.id], t: tiendaDe(x.id) }));
  }
  function menosParadas() { // cubrir todas las piezas con los menos lugares (y, si empatan, lo más barato)
    const items = itemsCarro().filter((x) => x.p.tiendas?.length), quedan = new Set(items.map((x) => x.id)), elegido = {};
    while (quedan.size) {
      const lugares = new Map();
      for (const x of items) if (quedan.has(x.id)) for (const t of x.p.tiendas) { const k = `${t.l}|${t.s}`, g = lugares.get(k) || { ids: new Map(), costo: 0 }; if (!g.ids.has(x.id) || t.p < g.ids.get(x.id).p) g.ids.set(x.id, t); lugares.set(k, g); }
      let mejor = null;
      for (const [k, g] of lugares) { const costo = [...g.ids.values()].reduce((a, t) => a + t.p, 0); if (!mejor || g.ids.size > mejor.g.ids.size || (g.ids.size === mejor.g.ids.size && costo < mejor.costo)) mejor = { k, g, costo }; }
      for (const [id, t] of mejor.g.ids) { elegido[id] = claveT(t); quedan.delete(id); }
    }
    for (const [id, k] of Object.entries(elegido)) ponerTienda(id, k);
  }
  function abrirCarro() {
    cerrarElegir();
    const items = itemsCarro();
    const paradas = new Map(), sinTienda = [];
    for (const x of items) { if (!x.t) { sinTienda.push(x); continue; } const k = `${x.t.l}|${x.t.s}`, g = paradas.get(k) || { l: x.t.l, s: x.t.s, tiendas: new Map() }; const tt = g.tiendas.get(x.t.t) || []; tt.push(x); g.tiendas.set(x.t.t, tt); paradas.set(k, g); }
    let total = 0, piezas = 0;
    const fila = (x) => {
      const sub = (x.t?.p || 0) * x.n; total += sub; piezas += x.n;
      const opciones = (x.p.tiendas || []).map((t) => `<option value="${esc(claveT(t))}" ${x.t && claveT(t) === claveT(x.t) ? 'selected' : ''}>${Ignis.dinero(t.p)} · ${esc(t.t)}${t.l && !t.t.includes(t.l) ? ` · ${esc(t.l)}` : ''}</option>`).join('');
      return `<div class="cr-item">${ico(x.p.t)}<div class="cr-nom"><b>${esc(x.p.n)}</b><small>S${x.p.tam ?? '?'} · ${x.n > 1 ? `${x.n} piezas` : '1 pieza'}</small>
        ${opciones ? '' : `<small>${x.p.craft ? '🛠️ No se vende: se fabrica' : 'No se vende en tiendas'}</small>`}</div>
        <div class="cr-cant"><button type="button" data-cmenos="${esc(x.id)}" ${x.mano ? '' : 'disabled'} aria-label="Una menos">−</button><b>${x.n}</b><button type="button" data-cmas="${esc(x.id)}" aria-label="Una más">+</button></div>
        <div class="cr-sub">${x.t ? Ignis.dinero(sub) : '—'}</div>
        ${opciones ? `<select class="cr-sel" data-tienda="${esc(x.id)}" aria-label="Dónde comprar ${esc(x.p.n)}">${opciones}</select>` : ''}</div>`;
    };
    const grupos = [...paradas.values()].map((g, i) => `<section class="cr-parada"><header><span class="cr-num">${i + 1}</span><div><b>${esc(g.l)}</b><small>${esc(g.s)} · ${g.tiendas.size} tienda${g.tiendas.size > 1 ? 's' : ''}</small></div></header>
      ${[...g.tiendas].map(([t, xs]) => `<div class="cr-tienda">🏪 ${esc(t)}</div>${xs.map(fila).join('')}`).join('')}</section>`).join('');
    const resto = sinTienda.length ? `<section class="cr-parada"><header><span class="cr-num">🛠️</span><div><b>Para fabricar o conseguir</b><small>no se venden</small></div></header>${sinTienda.map(fila).join('')}</section>` : '';
    document.body.insertAdjacentHTML('beforeend', `<div class="as-elegir-fondo" id="as-el-fondo"></div><aside class="as-carro" id="as-el" role="dialog" aria-label="Carrito">
      <header><h3>🛒 Carrito</h3><small>Elige en qué tienda compras cada pieza: la ruta se arma sola.</small><button type="button" class="boton secundario chico" id="as-el-cerrar" aria-label="Cerrar">✕</button></header>
      <div class="lista">${items.length ? `${grupos}${resto}
        ${paradas.size ? `<section class="cr-ruta"><h4>🗺️ Ruta de compra · ${paradas.size} parada${paradas.size > 1 ? 's' : ''}</h4><ol>${[...paradas.values()].map((g) => `<li>${esc(g.s)} › ${esc(g.l)}</li>`).join('')}</ol>
          <button type="button" class="boton secundario chico" data-carro-ruta="1">🧭 Menos paradas</button> <button type="button" class="boton secundario chico" data-carro-barato="1">💰 Lo más barato</button></section>` : ''}
        <p class="cr-total"><span>${piezas} pieza${piezas !== 1 ? 's' : ''} · total</span><b>${Ignis.dinero(total)}</b></p>
        <p class="nota">Precios de <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a>, que reporta la comunidad. Solo entra lo que agregas tú con 🛒. Con «➕ Las de mi versión» agregas de una vez las piezas que cambiaste en tu nave.</p>`
      : '<p>Tu carrito está vacío. Cambia piezas de tu nave o agrégalas con 🛒.</p>'}</div>
      <footer><button type="button" class="boton secundario chico" data-carro-copiar="1">📋 Copiar la lista</button><button type="button" class="boton secundario chico" data-carro-version="1" ${abierta && Object.keys(cfgDe(abierta.id)).length ? '' : 'disabled'}>➕ Las de mi versión</button><button type="button" class="boton secundario chico as-quitar" data-carro-vaciar="1">🗑️ Vaciar lo agregado</button></footer></aside>`);
    document.body.classList.add('menu-abierto');
    CARRO_TXT = [`🛒 ${abierta ? abierta.n + ' — ' : ''}lista de compras (Astillero Ignis)`, ...[...paradas.values()].flatMap((g, i) => [`${i + 1}. ${g.s} › ${g.l}`, ...[...g.tiendas].flatMap(([t, xs]) => xs.map((x) => `   • ${x.n}× ${x.p.n} — ${Ignis.dinero(x.t.p * x.n)} en ${t}`))]), ...sinTienda.map((x) => `   • ${x.n}× ${x.p.n} — no se vende${x.p.craft ? ' (se fabrica)' : ''}`), `Total: ${Ignis.dinero(total)}`].join('\n');
  }
  let CARRO_TXT = '';

  let CARRO_RES = null;
  function flotante() {
    $('as-flota')?.remove();
    if (!CARRO_RES || !abierta || tab !== 'naves') return;
    document.body.insertAdjacentHTML('beforeend', `<button type="button" id="as-flota" class="as-flota" aria-label="Ir a la lista de compras">🛒 <b>${CARRO_RES.n}</b><span>${Ignis.dinero(CARRO_RES.total)}</span></button>`);
  }
  function compras(n, cfg) {
    CARRO_RES = null;
    const ids = carro(); // solo lo que agregaste con 🛒 (cambiar una pieza ya no la mete sola)
    const lista = ids.map((id) => ({ id, p: D.piezas[id] })).filter((x) => x.p);
    if (!lista.length) return '';
    let total = 0;
    const soloFab = lista.filter(({ p }) => !p.tiendas?.length && p.craft);
    const li = lista.map(({ p, id }) => {
      const t = tiendaDe(id);
      if (t) total += t.p;
      return `<li><b>${esc(p.n)}</b> — ${t ? `${Ignis.dinero(t.p)} en ${esc(t.t)}${t.s ? ` (${esc(t.s)})` : ''}` : (p.craft ? '🛠️ no se vende: se craftea' : 'no se vende en tiendas')}${p.craft && t ? ' · 🛠️ también se craftea' : ''} <button type="button" class="boton secundario chico" data-info="${esc(id)}" aria-label="Ficha">📋</button>${carro().includes(id) ? ` <button type="button" class="boton secundario chico" data-carro="${esc(id)}" aria-label="Quitar">✕</button>` : ''}</li>`;
    }).join('');
    CARRO_RES = { n: lista.length, total };
    return `<section class="as-grupo" id="as-compras-sec"><h3>🛒 Lista de compras</h3><ul class="as-compras">${li}</ul>
      <p><b>Total: ${Ignis.dinero(total)}</b> <small class="nota">(la tienda más barata de cada pieza)</small></p>
      <p class="nota">Entran las piezas que cambiaste y las que agregaste con 🛒. Lo que se craftea lo ves en <a href="crafteo.html">🧪 Crafteo</a>.</p>
      ${soloFab.length ? `<div id="as-mats" data-ids="${esc(soloFab.map((x) => x.id).join(','))}"><p class="nota">🧪 ${soloFab.length} pieza${soloFab.length > 1 ? 's' : ''} no se vende${soloFab.length > 1 ? 'n' : ''}: calculando los materiales para fabricarla${soloFab.length > 1 ? 's' : ''}…</p></div>` : ''}
      <p><button type="button" class="boton chico" data-abrir-carro="1">🗺️ Abrir el carrito con paradas</button> <button type="button" class="boton secundario chico" id="as-copiar-lista">📋 Copiar la lista</button></p></section>`;
  }

  // ===== Elegir otra pieza para una ranura =====
  // Selector de pieza en tabla: todas sus medidas, filtros, orden por columna y comparación con la puesta (verde mejor, rojo peor)
  const MENOS_ES_MEJOR = new Set(['espera', 'carga', 'enfria', 'comb', 'em', 'ir', 'usa', 'fija']);
  const EL = { kk: null, q: '', dano: '', tipo: '', clase: '', grado: '', orden: '', sube: false };
  function elegir(kk) {
    Object.assign(EL, { kk, q: '', dano: '', tipo: '', clase: '', grado: '', orden: '', sube: false });
    document.body.insertAdjacentHTML('beforeend', '<div class="as-elegir-fondo" id="as-el-fondo"></div><div class="as-elegir as-tabla-el" id="as-el" role="dialog" aria-label="Elegir pieza"></div>');
    document.body.classList.add('menu-abierto');
    $('as-el').dataset.k = kk;
    pintarElegir(true);
  }
  function pintarElegir(entero) {
    const ks = EL.kk.split(','), k = ks[0], n = abierta, cfg = cfgDe(n.id);
    const s = [...todas(n.r, '', cfg)].find(([kk]) => kk === k)?.[1];
    if (!s) return cerrarElegir();
    const ahora = puesta(s, k, cfg), puestaP = D.piezas[ahora];
    const otraClase = (p) => s.alt?.includes(p.t); // ranura que acepta también otro tipo (la nariz S10 de la Idris-P: arma fija o lanzatorpedos)
    let ops = Object.entries(D.piezas).filter(([, p]) => (p.t === s.t || otraClase(p)) && (!p.propia || (MONTURA.has(s.t) && p.vieneEn?.length) || otraClase(p)) && p.tam != null && p.tam >= (s.min ?? 0) && p.tam <= (s.max ?? 99)
      && (!MONTURA.has(s.t) || (p.hp && (otraClase(p) || !s.ct?.length || !p.sub || s.ct.includes(p.sub)) && (p.tiendas?.length || p.craft || p.vieneEn?.length || otraClase(p)))));
    // Ranura vacía especial (nariz de la Idris-P): solo el arma fija o un lanzador; y nada hecho para otra nave (los racks «RSI Polaris…»)
    const familia = (x) => x.n.split(' ')[0], ajena = (p) => D.naves.some((x) => familia(x).length >= 5 && p.n.includes(familia(x)) && !n.n.includes(familia(x)));
    if (s.pn) ops = ops.filter(([, p]) => otraClase(p) && !ajena(p) && (!p.vieneEn?.length || p.vieneEn.some((v) => v.split(' ')[0] === familia(n))) && (!p.fab || p.fab === n.fab)); // el lanzador de esa nariz lo hace el mismo fabricante
    else ops = ops.filter(([id, p]) => id === s.s || !(p.vieneEn?.length && ajena(p)));
    if (s.s && !ops.some(([id]) => id === s.s) && D.piezas[s.s]) ops.unshift([s.s, D.piezas[s.s]]);
    if (MONTURA.has(s.t)) { const vistos = new Set([D.piezas[s.s]?.n]); ops = ops.filter(([id, p]) => id === s.s || (!vistos.has(p.n) && vistos.add(p.n))); }
    const total = ops.length;
    const tipoArma = (p) => (/(cannon)/i.test(p.tipo) ? 'Cañón' : /repeater/i.test(p.tipo) ? 'Repetidora' : /gatling/i.test(p.tipo) ? 'Gatling' : /scatter/i.test(p.tipo) ? 'Escopeta' : 'Otra');
    const danoDe = (p) => { const d = p.dano || {}; return d.distortion && !d.energy && !d.physical ? 'dis' : d.energy >= (d.physical || 0) ? 'ene' : 'fis'; };
    const q = Ignis.normalizar(EL.q);
    ops = ops.filter(([, p]) => (!q || Ignis.normalizar(`${p.n} ${p.fab}`).includes(q))
      && (!EL.dano || danoDe(p) === EL.dano) && (!EL.tipo || tipoArma(p) === EL.tipo) && (!EL.clase || p.clase === EL.clase) && (!EL.grado || p.grado === EL.grado));
    const cols = COLS[s.t] || [];
    const orden = EL.orden || (MONTURA.has(s.t) ? 'n' : cols[0]?.[0]);
    const vo = (p) => (orden === 'n' ? p.n : orden === 'precio' ? p.tiendas?.[0]?.p ?? Infinity : dato(p, orden) ?? -Infinity);
    ops.sort((a, b) => { if (a[0] === s.s && MONTURA.has(s.t)) return -1; const x = vo(a[1]), y = vo(b[1]); const r = typeof x === 'string' ? x.localeCompare(y) : (orden === 'precio' ? x - y : y - x); return EL.sube ? -r : r; });
    const comp = (p, c) => { const a = dato(p, c), b = puestaP ? dato(puestaP, c) : null; if (a == null || b == null || a === b || p === puestaP) return ''; const mejor = MENOS_ES_MEJOR.has(c) ? a < b : a > b; return mejor ? 'mejor' : 'peor'; };
    const th = (c, t, numero = true) => `<th class="${numero ? 'num' : ''} ${orden === c ? `orden ${EL.sube ? 'sube' : ''}` : ''}" data-el-orden="${c}">${t}</th>`;
    const filas = ops.map(([id, p]) => `<tr class="${id === ahora ? 'puesta' : ''}" data-poner="${esc(id)}" tabindex="0">
        <td><b>${esc(p.n)}</b>${id === ahora ? ' <span class="as-chip-ok">✓ Puesta</span>' : ''}${id === s.s ? ' <span class="as-chip">de fábrica</span>' : ''}${p.hp ? ` <span class="as-chip">lleva ${p.hp.length}× S${p.hp[0].max}</span>` : ''}<br><small class="nota">${p.clase ? `<b class="as-clase">${esc(claseES(p.clase))}</b> · ` : ''}${esc(p.fab)}${p.tipo ? ` · ${esc(p.tipo)}` : ''}${p.tiendas?.length ? ' · 🛒' : ''}${p.craft ? ' · 🛠️ se fabrica' : ''}${p.vieneEn?.length && !p.tiendas?.length && !p.craft ? ` · 🚀 viene en ${esc(p.vieneEn.slice(0, 2).join(', '))}${p.vieneEn.length > 2 ? '…' : ''}` : ''}${D.parcial && (p.t === 'arma' || p.t === 'escudo') && p.v !== D.parcial ? ' · ⚠️ 4.10.3' : ''}</small></td>
        <td class="num"><span class="as-tam">S${p.tam}</span>${p.grado ? ` <span class="as-grado ${esc(p.grado)}">${esc(p.grado)}</span>` : ''}</td>
        ${cols.map(([c]) => `<td class="num ${comp(p, c)}">${num(dato(p, c), c === 'comb' ? 4 : 1)}</td>`).join('')}
        <td class="num">${p.tiendas?.[0] ? Ignis.dinero(p.tiendas[0].p) : (p.craft ? 'fabricar' : '—')}</td></tr>`).join('');
    const fija = s.t === 'soporte' && s.ct?.includes('Gun') ? `<tr class="${ahora === FIJA ? 'puesta' : ''}" data-poner="${FIJA}" tabindex="0"><td colspan="${cols.length + 3}"><b>🔒 Arma fija (sin gimbal)</b> <small class="nota">Quitas el gimbal y el arma S${s.max} va directo: dispara solo hacia el frente.</small></td></tr>` : '';
    const clases = [...new Set(Object.values(D.piezas).filter((p) => p.t === s.t && p.clase).map((p) => p.clase))].sort();
    const boton = (campo, v, t) => `<button type="button" class="${EL[campo] === v ? 'activa' : ''}" data-el-f="${campo}" data-el-v="${v}">${t}</button>`;
    const filtros = s.t === 'arma'
      ? `<div class="as-el-f"><small>Daño</small>${boton('dano', '', 'Todos')}${boton('dano', 'ene', 'Energía')}${boton('dano', 'fis', 'Balístico')}${boton('dano', 'dis', 'Distorsión')}</div>
         <div class="as-el-f"><small>Tipo</small>${boton('tipo', '', 'Todos')}${['Cañón', 'Repetidora', 'Gatling', 'Escopeta'].map((t) => boton('tipo', t, t)).join('')}</div>`
      : !MONTURA.has(s.t) && clases.length ? `<div class="as-el-f"><small>Clase</small>${boton('clase', '', 'Todas')}${clases.map((c) => boton('clase', c, claseES(c))).join('')}</div>
         <div class="as-el-f"><small>Grado</small>${boton('grado', '', 'Todos')}${['A', 'B', 'C', 'D'].map((g) => boton('grado', g, g)).join('')}</div>` : '';
    const cuerpo = `<div class="as-tabla-caja"><table class="as-tabla as-el-tabla"><thead><tr>${th('n', 'Pieza', false)}<th class="num">Tam.</th>${cols.map(([c, t]) => th(c, t)).join('')}${th('precio', 'Precio')}</tr></thead><tbody>${fija}${filas || `<tr><td colspan="${cols.length + 3}">Ninguna pieza con esos filtros.</td></tr>`}</tbody></table></div>`;
    if (!entero && $('as-el-cuerpo')) { $('as-el-cuerpo').innerHTML = cuerpo; $('as-el-filtros').innerHTML = filtros; $('as-el-pie-n').textContent = `${ops.length} de ${total}`; return; }
    $('as-el').innerHTML = `<header><h3>⇄ Cambiar ${(TIPO[s.t] || '').replace(/^\S+\s/, '').toLowerCase()} · S${s.min === s.max ? s.max : `${s.min}–${s.max}`}</h3><button type="button" class="boton secundario chico" id="as-el-cerrar" aria-label="Cerrar">✕</button></header>
      <div class="as-el-barra"><input type="search" id="as-el-q" placeholder="🔎 Busca por nombre o fabricante" value="${esc(EL.q)}"><div id="as-el-filtros" class="as-el-filtros">${filtros}</div></div>
      <div class="lista" id="as-el-cuerpo">${cuerpo}</div>
      <footer><span><b id="as-el-pie-n">${ops.length} de ${total}</b> que caben${ks.length > 1 ? ` · se cambian las <b>${ks.length}</b> iguales` : ''} · verde = mejor que la puesta, rojo = peor · toca una columna para ordenar</span>
        ${!MONTURA.has(s.t) && ahora ? '<button type="button" class="boton secundario chico as-quitar" data-poner="">🗑️ Quitar</button>' : ''}<button type="button" class="boton secundario chico" id="as-el-cancelar">Cancelar</button></footer>`;
  }
  // 📋 Ficha de una pieza: estadísticas, todas sus tiendas, su blueprint con materiales y misiones, y enlaces a Equipo y Crafteo
  let CRAFT = null;
  const crafteo = () => (CRAFT ||= Ignis.datos('crafteo').then((d) => {
    d.porNombre = new Map(d.blueprints.map((b) => [Ignis.normalizar(b.nombre), b]));
    CRAFT_D = d; CAL_MEMO.clear();
    return d;
  }));
  const bpDe = (d, p) => d.porNombre.get(Ignis.normalizar(p.n));
  const mat = (o) => (o.recurso
    ? `<b>${num(o.cantidad, 2)} SCU</b> de ⛏️ <a href="crafteo.html?material=${encodeURIComponent(o.nombre)}">${esc(o.nombre)}</a>`
    : `<b>${num(o.cantidad)} ×</b> 📦 ${esc(o.nombre)}`) + (o.calidad > 1 ? ` <small>(calidad ≥ ${num(o.calidad)})</small>` : '');
  // Fecha del reporte de un precio de UEX; si es vieja, se avisa
  const viejoP = (d) => d && (Date.now() - Date.parse(d)) / 864e5 > 60;
  const fechaP = (d) => (d ? ` <small class="nota" title="Fecha del último reporte en UEX">${viejoP(d) ? '⚠️ ' : ''}${esc(d.split('-').reverse().join('/'))}</small>` : '');
  async function ficha(id) {
    const p = D.piezas[id];
    if (!p) return;
    const cl = CLAVE[p.t], v = valor(p, p.t), det = detalle(p);
    const donde = (t) => `<b>${Ignis.dinero(t.p)}</b> · ${esc(t.t)}${t.l && !t.t.includes(t.l) ? ` · ${esc(t.l)}` : ''}${t.s && !`${t.t} ${t.l}`.includes(t.s) ? ` <small>(${esc(t.s)})</small>` : ''}${fechaP(t.d)}`;
    const lis = (p.tiendas || []).map((t) => `<li><button type="button" class="boton secundario chico" data-carro-en="${esc(id)}§${esc(claveT(t))}" aria-label="Agregar comprada en ${esc(t.t)}">＋ aquí</button> ${donde(t)}</li>`);
    const tiendas = lis.slice(0, 6).join('') + (lis.length > 6 ? `</ul><details class="as-mas-t"><summary>Ver las ${lis.length} tiendas</summary><ul class="as-compras">${lis.slice(6).join('')}</ul></details><ul class="as-compras">` : '');
    const extra = [p.sos && ['<span title="Promedio de los primeros 10 segundos, contando la recarga del condensador y el sobrecalentamiento, con el condensador normal del arma. En naves grandes el condensador puede rendir más">⏳ DPS sostenido (10 s) ℹ️</span>', num(p.sos)], p.alfa && p.per && ['🎯 Por bala', `${num(p.alfa / p.per, 1)} × ${p.per}`], p.pen && ['📌 Penetración', `${num(p.pen, 2)} m`], p.cap && ['🔋 Disparos del condensador', `${num(p.cap)} · recarga ${num(p.rec, 1)}/s`], p.mun && ['📦 Balas', num(p.mun)], p.caida && ['🛡️ Espera si se cae', `${num(p.caida, 1)} s`], p.cv && ['❤️ Vida del componente', num(p.cv)], p.dx && ['🟣 Distorsión que aguanta', `${num(p.dx)}${p.dxr ? ` · baja ${num(p.dxr)}/s` : ''}`]].filter(Boolean).map(([a, b]) => `<div class="as-fila"><span>${a}</span><b>${b}</b></div>`).join('');
    document.body.insertAdjacentHTML('beforeend', `<div class="as-elegir-fondo" id="as-el-fondo"></div>
      <div class="as-elegir as-ficha" id="as-el" role="dialog" aria-label="Ficha de ${esc(p.n)}"><header>${ico(p.t)}<h3>${esc(p.n)} <small class="nota">${TIPO[p.t] || ''} · S${p.tam ?? '?'}${p.grado ? ` · ${esc(claseES(p.clase))} ${esc(p.grado)}` : ''}</small></h3>
      <button type="button" class="boton secundario chico" id="as-el-cerrar">✕</button></header><div class="lista">
        <p class="nota">${esc(p.fab || '')}</p>
        ${v != null && cl ? `<div class="as-dos"><div class="as-cifra destacada"><small>${cl[1]}</small><b>${num(v, 1)}</b></div>${p.usa ? `<div class="as-cifra"><small>🔋 Energía que pide</small><b>${num(p.usa, 1)}</b></div>` : ''}</div>` : ''}
        ${det ? `<p>${det}</p>` : ''}${extra}
        <section class="as-grupo"><h3>🛒 Dónde se compra</h3>${tiendas ? `<ul class="as-compras">${tiendas}</ul><p class="nota">De la más barata a la más cara, según UEX (la comunidad reporta los precios). ⚠️ = el reporte tiene más de 60 días: confírmalo en el juego.</p>` : '<p>No se vende en tiendas: se consigue como botín, en misiones o fabricándola.</p>'}
          ${p.vende?.length ? `<p><b>💵 Dónde te la compran</b></p><ul class="as-compras">${p.vende.slice(0, 6).map((t) => `<li>${donde(t)}</li>`).join('')}</ul>` : ''}
          <p><a class="boton secundario chico" href="equipo.html?q=${encodeURIComponent(p.n)}">🔎 Verla en Equipo</a> <button type="button" class="boton secundario chico" data-carro="${esc(id)}" data-cerrar="1">${carro().includes(id) ? '✕ Quitar de' : '🛒 Agregar a'} mi lista</button></p></section>
        <section class="as-grupo" id="as-ficha-bp"><h3>🧪 Fabricarla</h3><p class="nota">${p.craft ? 'Buscando su blueprint…' : 'Esta pieza no se fabrica.'}</p></section>
      </div></div>`);
    document.body.classList.add('menu-abierto');
    if (!p.craft) return;
    try {
      const d = await crafteo(), b = bpDe(d, p), caja = $('as-ficha-bp');
      if (!caja) return;
      if (!b) { caja.innerHTML = '<h3>🧪 Fabricarla</h3><p>Se puede fabricar, pero no encontré su blueprint en los datos de Crafteo.</p>'; return; }
      const mis = (b.misiones || []).map(([i, pr]) => [d.misiones[i], pr]).filter(([m]) => m).sort((a, z) => z[1] - a[1]);
      const min = b.segundos ? (b.segundos >= 3600 ? `${num(b.segundos / 3600, 1)} h` : `${num(b.segundos / 60)} min`) : '';
      caja.innerHTML = `<h3>🧪 Fabricarla <span class="as-h-num">${min ? `⏱️ ${min}` : ''}</span></h3>
        <p><b>Qué pide:</b></p><ul class="as-compras">${(b.ingredientes || []).map((i) => `<li>${i.ranura ? `<small>${esc(i.ranura)}:</small> ` : ''}${i.opciones.map(mat).join(' <i>o</i> ')}</li>`).join('')}</ul>
        ${mis.length ? `<p><b>El blueprint lo dan ${mis.length} misiones</b>, por ejemplo:</p><ul class="as-compras">${mis.slice(0, 4).map(([m, pr]) => `<li>${esc(m.titulo)}${m.faccion ? ` · ${esc(m.faccion)}` : ''} <small>(${Math.round(pr * 100)} %${m.sistemas?.length ? ` · ${esc(m.sistemas.join(', '))}` : ''})</small></li>`).join('')}</ul>` : '<p class="nota">Ninguna misión de los datos da este blueprint.</p>'}
        <p><a class="boton chico" href="crafteo.html?bp=${encodeURIComponent(b.nombre)}">🧪 Abrir su blueprint en Crafteo</a></p>
        <p class="nota">Datos de crafteo de la 5.0 (${esc(d.version || '')}). La calidad de los materiales cambia las estadísticas: en Crafteo puedes probarla.</p>`;
    } catch (e) { const caja = $('as-ficha-bp'); if (caja) caja.innerHTML = `<h3>🧪 Fabricarla</h3><p>No pude cargar Crafteo: ${esc(e.message || e)}</p>`; }
  }
  function cerrarElegir() { $('as-el')?.remove(); $('as-el-fondo')?.remove(); document.body.classList.remove('menu-abierto'); }

  // ===== 🔎 Buscador de piezas =====
  const fp = { t: 'arma', tam: '', grado: '', clase: '', q: '', orden: '', sube: false, solo: 'jugador' };
  const COLS = {
    arma: [['dps', 'DPS'], ['sos', 'DPS 10 s'], ['alfa', 'Por disparo'], ['rpm', 'Disparos/min'], ['alc', 'Alcance (m)'], ['vel', 'Vel. bala'], ['usa', '🔋']],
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
    $('as-flota')?.remove();
    document.body.classList.remove('as-en-ficha');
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
        <select id="fp-clase" aria-label="Clase"><option value="">Todas las clases</option>${clases.map((c) => `<option value="${esc(c)}" ${fp.clase === c ? 'selected' : ''}>${esc(claseES(c))}</option>`).join('')}</select>
        <select id="fp-solo" aria-label="Cómo se consigue"><option value="jugador" ${fp.solo === 'jugador' ? 'selected' : ''}>🧑‍🚀 Se venden o craftean</option><option value="" ${fp.solo === '' ? 'selected' : ''}>Todas (también botín y NPC)</option><option value="venta" ${fp.solo === 'venta' ? 'selected' : ''}>💰 Se venden</option><option value="craft" ${fp.solo === 'craft' ? 'selected' : ''}>🛠️ Se craftean</option></select>
      </div>
      ${cmpPiezas()}
      <p class="nota">${lista.length} piezas. Toca un encabezado para ordenar (otra vez, al revés).</p>
      <div class="as-tabla-caja"><table class="as-tabla">
        <thead><tr>${th('n', 'Pieza', false)}<th class="num">Tam.</th><th>Grado</th>${cols.map(([k, t]) => th(k, t)).join('')}${th('precio', 'Precio más bajo')}</tr></thead>
        <tbody>${lista.slice(0, 300).map(([id, p]) => `<tr><td><button type="button" class="as-pz-n" data-info="${esc(id)}">${esc(p.n)}</button> <button type="button" class="boton secundario chico ${CP.ids.includes(id) ? 'activo' : ''}" data-cmp-pieza="${esc(id)}" aria-pressed="${CP.ids.includes(id)}">⚖️ ${CP.ids.includes(id) ? 'Quitar' : 'Comparar'}</button><br><small class="nota">${esc(p.fab)}${p.craft ? ' · 🛠️ se craftea' : ''}${D.parcial && (p.t === 'arma' || p.t === 'escudo') && p.v !== D.parcial ? ` · ⚠️ medida de la ${D.version.split('-')[0]}` : ''}</small></td>
          <td class="num">S${p.tam ?? '?'}</td><td>${p.grado ? `<span class="as-grado ${esc(p.grado)}">${esc(p.grado)}</span> <small>${esc(claseES(p.clase))}</small>` : '—'}</td>
          ${cols.map(([k]) => `<td class="num">${num(dato(p, k), k === 'comb' ? 4 : 1)}</td>`).join('')}
          <td class="num">${p.tiendas?.[0] ? `${Ignis.dinero(p.tiendas[0].p)}<br><small class="nota">${esc(p.tiendas[0].l || p.tiendas[0].t)}</small>` : '—'}</td></tr>`).join('')}</tbody>
      </table></div>`;
  }


  // ===== ⚔️ VS Ignis: duelo animado entre dos naves (hecho desde cero por la Orden) =====
  // Usa las versiones guardadas de cada nave, las medidas de armas y escudos de la 5.0 y la misma cuenta del Duelo:
  // primero cae el escudo y luego la vida vital del casco, con su blindaje. El cálculo completo es ProteoDPS de Braisro28.
  // 🎬 Motor 3D (vs3d.js, hecho para la Orden): se baja solo al abrir el VS; si no se puede, queda el 2D
  let V3 = null; // promesa de carga
  const usar3D = () => { try { return localStorage.getItem('vs-modo') !== '2d'; } catch { return true; } };
  const cargar3D = () => (V3 ||= new Promise((ok) => {
    if (window.IgnisVS3D) return ok(true);
    const sc = document.createElement('script'); sc.src = 'vs3d.js?v=202612262200'; sc.onload = () => ok(!!window.IgnisVS3D); sc.onerror = () => ok(false); document.head.append(sc);
  }));
  // 📦 Carga 3D (carga3d.js): bodegas de una o dos naves para acomodar cajas
  const CG = { a: null, b: null };
  let C3 = null;
  const cargarC3 = () => (C3 ||= new Promise((ok) => { const sc = document.createElement('script'); sc.src = 'carga3d.js?v=202701011500'; sc.onload = () => ok(true); sc.onerror = () => { C3 = null; ok(false); }; document.head.append(sc); }));
  let lugarB = null; // dónde va cada bodega; si no baja, el visor las acomoda solo
  const cargarLugar = () => (lugarB ||= fetch('datos/bodegas.json?v=202612311200').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { if (!j) lugarB = null; return j; }));
  const enlaceCarga = () => history.replaceState(null, '', `#carga=${CG.a}${CG.b ? `,${CG.b}` : ''}`);
  async function pintarCarga() {
    const c = $('as-contenido'); if (!D.naves.some((n) => n.id === CG.a && n.carga?.length)) CG.a = (D.naves.find((n) => /^C2 Hercules/.test(n.n)) || D.naves.find((n) => n.carga?.length)).id;
    c.innerHTML = '<p class="nota">Abriendo la bodega…</p>'; enlaceCarga();
    const [bien, bodegas] = await Promise.all([cargarC3(), cargarLugar()]); if (tab !== 'carga') return;
    if (!bien || !window.IgnisCarga.montar(c, { version:D.version, bodegas, naves: D.naves, a: CG.a, b: CG.b, alCambiar: (a, b) => { CG.a = a; CG.b = b || null; enlaceCarga(); } })) c.innerHTML = carga(D.naves.find((n) => n.id === CG.a)) + '<p class="nota">Este navegador no pudo abrir el 3D; aquí van las bodegas en dibujo.</p>';
  }
  const apagar3D = () => { if (VS.motor) { try { window.IgnisVS3D.destruir(); } catch {} VS.motor = false; } };
  const azarF = (n) => { const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  // Disparos e impactos calculados por fórmula: el mismo segundo da siempre los mismos (para saltar en la línea de tiempo)
  function disparosEn(t, dur, lados, vuelo = 0.35) {
    const disparos = [], impactos = [];
    for (const L of lados) {
      if (!L.porSeg) continue;
      const otro = L.de === 'a' ? 'b' : 'a', sem = L.de === 'a' ? 0 : 5000, ult = Math.floor(Math.min(t, dur) * L.porSeg);
      for (let i = Math.max(0, ult - Math.ceil((vuelo + 1) * L.porSeg)); i <= ult; i++) {
        const t0 = (i + azarF(i + sem) * 0.5) / L.porSeg, e = t - t0; if (e < 0) continue;
        const r = azarF(i * 3 + sem + 1), tipo = r < L.fis ? 'fis' : r < L.fis + L.ene ? 'ene' : 'dis', y = azarF(i * 7 + sem + 2) - 0.5, acierta = azarF(i * 11 + sem + 3) < L.precision;
        if (e < vuelo) disparos.push({ de: L.de, tipo, avance: e / vuelo, y, acierta }); else if (acierta && e - vuelo < 1) impactos.push({ en: otro, tipo, y, hace: e - vuelo });
      }
    }
    return { disparos, impactos };
  }
  // 🔊 Sonido del VS: hecho en el navegador (sin archivos), apagado de fábrica
  const SON = { ctx: null, vol: null, ultimos: [] };
  const sonidoOn = () => { try { return localStorage.getItem('vs-sonido') === '1'; } catch { return false; } };
  function audio() {
    if (!SON.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; SON.ctx = new C(); SON.vol = SON.ctx.createGain(); SON.vol.gain.value = 0.22; SON.vol.connect(SON.ctx.destination); }
    if (SON.ctx.state === 'suspended') SON.ctx.resume();
    return SON.ctx;
  }
  function ruido(dur) { const c = SON.ctx, b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; }
  function sonar(que) {
    if (!sonidoOn() || !audio()) return;
    const c = SON.ctx, t = c.currentTime, ahora = performance.now();
    if (que !== 'boom' && que !== 'escudo') { SON.ultimos = SON.ultimos.filter((x) => ahora - x < 1000); if (SON.ultimos.length > 16) return; SON.ultimos.push(ahora); }
    const g = c.createGain(); g.connect(SON.vol);
    const env = (pico, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
    if (que === 'ene') { const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.13); env(0.22, 0.14); o.connect(g); o.start(t); o.stop(t + 0.15); }
    else if (que === 'fis') { const n = ruido(0.08), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.8; n.connect(f).connect(g); env(0.5, 0.08); n.start(t); }
    else if (que === 'dis') { const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.18); m.frequency.value = 28; mg.gain.value = 40; m.connect(mg).connect(o.frequency); env(0.18, 0.2); o.connect(g); o.start(t); m.start(t); o.stop(t + 0.21); m.stop(t + 0.21); }
    else if (que === 'escudo') { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.45); env(0.35, 0.5); o.connect(g); o.start(t); o.stop(t + 0.5); }
    else if (que === 'boom') { const n = ruido(1.6), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(90, t + 1.5); n.connect(f).connect(g); const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2); const og = c.createGain(); og.gain.setValueAtTime(0.9, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.3); o.connect(og).connect(SON.vol); env(0.9, 1.6); n.start(t); o.start(t); o.stop(t + 1.3); }
  }
  // Sonidos de lo que pasó entre dos momentos de la pelea (los mismos disparos que dibuja el 3D)
  function sonidosEntre(t0, t1) {
    const R = VS.R; if (!R || !sonidoOn() || t1 <= t0) return;
    [[R.A, 0], [R.B, 5000]].forEach(([X, sem]) => {
      const tot = X.at.fis + X.at.ene + X.at.dis; if (!tot || !X.p) return;
      const porSeg = Math.min(14, 3 + Math.log10(1 + tot) * 2.5), fis = X.at.fis / tot, ene = X.at.ene / tot;
      for (let i = Math.floor(t0 * porSeg) + 1; i <= Math.floor(Math.min(t1, R.dur) * porSeg); i++) { const r = azarF(i * 3 + sem + 1); sonar(r < fis ? 'fis' : r < fis + ene ? 'ene' : 'dis'); }
    });
    for (const k of ['a', 'b']) { const X = k === 'a' ? R.B : R.A, Y = k === 'a' ? R.A : R.B, e0 = estado(X.at, Y.def, X.p, t0), e1 = estado(X.at, Y.def, X.p, t1); if (e0.esc > 0 && e1.esc <= 0) sonar('escudo'); }
    if (R.gana && t0 < R.fin && t1 >= R.fin - 0.001) sonar('boom');
  }
  const VS = { motor: false, a: null, b: null, va: null, vb: null, pa: 60, pb: 60, dist: 800, vel: 1, t: 0, juega: false, raf: 0, ult: 0, balas: [], chispas: [], fin: null };
  const COLOR_T = { fis: '#ffb36b', ene: '#8fe3f0', dis: '#c79bff' };
  // ⏱️ En el VS las balas tardan en llegar: a más distancia y más lenta la bala, más falla contra naves chicas y rápidas.
  // Aproximado (no es el juego): la nave se mueve mientras la bala vuela; la precisión que eliges es con una bala de 1 400 m/s.
  const VEL_REF = 1400;
  function esquiva(rival) { const r = Math.max(4, Math.max(...(rival.dim || [20])) / 2), v = rival.vel?.scm || 150; return v / (r * 20); }
  function poderVS(n, cfg, rival, dist, cfgR = {}) {
    const AB = absDe(rival, cfgR), defl = rival.defl || {}, o = { fis: 0, ene: 0, dis: 0, lleg: 0, armas: [], sim: { gr: [], abs: AB.abs, res: AB.res, defl, b: rival.blindaje || {} } }, k = esquiva(rival), grupos = new Map(); let peso = 0;
    const EN = { fis: 'physical', ene: 'energy', dis: 'distortion' };
    for (const [ruta, s] of todas(n.r, '', cfg)) {
      if (s.t !== 'arma') continue;
      const p = pz(s, ruta, cfg); if (!p?.dps) continue;
      const vel = p.vel || VEL_REF, vuelo = dist / vel, fuera = p.alc && p.alc < dist;
      const f = fuera ? 0 : Math.min(1, (1 + k) / (1 + k * (vel ? VEL_REF / vel : 1)));
      o.armas.push({ n: p.n, vel: p.vel, vuelo, f, fuera });
      const d = p.dano || {}, tot = (d.physical || 0) + (d.energy || 0) + (d.distortion || 0), dps = p.dps * f;
      if (!dps) continue;
      peso += dps; o.lleg += vuelo * dps;
      // por bala: se juntan las armas iguales; la pelea paso a paso reparte cada bala entre escudo, blindaje y casco
      const balas = tot ? p.dps / tot : p.alfa ? p.dps / p.alfa : 1, partes = tot ? Object.entries(EN).map(([t, en]) => [t, d[en] || 0]) : [[/laser|energ|plasma|neutron|tachyon/i.test(p.tipo || '') ? 'ene' : 'fis', p.alfa || p.dps]];
      let desde = null; // con cuánto blindaje empieza a pasar su bala (1 = desde el principio)
      for (const [t, dd] of partes) {
        if (!dd) continue;
        const kk = `${t}|${dd}|${p.raf || ''}`, y = grupos.get(kk) || { t, d: dd, balas: 0, raf: p.raf || null }; y.balas += balas * f; grupos.set(kk, y);
        if (t !== 'dis') desde = Math.max(desde ?? 0, defl[t] ? Math.min(1, dd / defl[t]) : 1);
      }
      o.armas[o.armas.length - 1].desde = desde;
      if (!tot) { if (/laser|energ|plasma|neutron|tachyon/i.test(p.tipo || '')) o.ene += dps; else o.fis += dps; continue; }
      o.fis += dps * (d.physical || 0) / tot; o.ene += dps * (d.energy || 0) / tot; o.dis += dps * (d.distortion || 0) / tot;
    }
    o.lleg = peso ? o.lleg / peso : 0; o.sim.gr = [...grupos.values()];
    return o;
  }
  const lado = (k) => {
    const n = D.naves.find((x) => x.id === VS[k]);
    if (!n) return null;
    const x = versiones(n.id), v = VS['v' + k] ?? x.act, cfg = conCal(v ? { ...(x.v[v] || {}) } : {}, v ? calDe(n.id, v) : {});
    const ko = k === 'a' ? 'b' : 'a', otro = D.naves.find((x) => x.id === VS[ko]) || n, xo = versiones(otro.id), vo = VS['v' + ko] ?? xo.act, cfgO = vo ? { ...(xo.v[vo] || {}) } : {};
    return { n, v, cfg, at: poderVS(n, cfg, otro, VS.dist, cfgO), def: aguante(n, cfg), p: VS['p' + k], nom: nombreV(x, v) };
  };
  function calcularVS() {
    const A = lado('a'), B = lado('b');
    if (!A || !B) return null;
    A.t = tiempo(A.at, B.def, A.p); B.t = tiempo(B.at, A.def, B.p);
    const fin = Math.min(A.t, B.t), empate = Math.abs(A.t - B.t) < 0.05;
    return { A, B, fin, dur: Number.isFinite(fin) ? fin : 30, empate, gana: !Number.isFinite(fin) || empate ? null : (A.t < B.t ? 'a' : 'b') };
  }
  // La mejor pieza que cambiar: prueba cada arma que cabe en cada ranura (con la misma precisión y el mismo rival)
  function mejorCambio(X, Y) {
    let mejor = null;
    for (const [k, s] of todas(X.n.r, '', X.cfg)) {
      if (s.t !== 'arma' || !s.e) continue;
      for (const [id, p] of Object.entries(D.piezas)) {
        if (p.t !== 'arma' || p.propia || !p.dps || p.tam == null || p.tam < (s.min ?? 0) || p.tam > (s.max ?? 99) || !(p.tiendas?.length || p.craft)) continue;
        if (id === puesta(s, k, X.cfg)) continue;
        const t = tiempo(poderVS(X.n, conCal({ ...X.cfg, [k]: id }, X.cfg._q), Y.n, VS.dist, Y.cfg), Y.def, X.p);
        if (t < (mejor?.t ?? X.t) - 0.01) mejor = { t, p, k };
      }
    }
    return mejor;
  }
  const minimoVS = (X, Y) => { for (let i = 1; i <= 100; i++) if (tiempo(X.at, Y.def, i) < Y.t - 0.05) return `${i} %`; return 'no alcanza con esta configuración'; };
  function selectorNave(k) {
    const n = D.naves.find((x) => x.id === VS[k]), x = n && versiones(n.id), v = VS['v' + k] ?? x?.act ?? 0;
    return `<div class="vs-elige ${k}"><label>${k === 'a' ? '🔵 Tu nave' : '🟠 El rival'}<input list="vs-lista" data-vs-nave="${k}" placeholder="Escribe una nave: Gladius, Sabre, Arrow…" value="${n ? esc(n.n) : ''}"></label>
      ${n ? `<label>Versión <select data-vs-version="${k}">${[0, 1, 2, 3].filter((i) => !i || Object.keys(x.v[i] || {}).length).map((i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${esc(nombreV(x, i))}</option>`).join('')}</select></label>` : ''}
      ${hangar().length ? `<div class="hg-elige"><small>De tu hangar:</small>${hangar().map((id) => { const m = D.naves.find((x) => x.id === id); return `<button type="button" class="${id === VS[k] ? 'activa' : ''}" data-vs-hg="${k}§${esc(id)}">${esc(m.n)}</button>`; }).join('')}</div>` : ''}
      <label>Precisión <input type="range" min="0" max="100" value="${VS['p' + k]}" data-vs-prec="${k}"> <b>${VS['p' + k]} %</b></label></div>`;
  }
  function revelarVS() { VS.visto = true; $('vs-informe')?.classList.remove('vs-oculto'); }
  function pintarVS() {
    apagar3D();
    if (!VS.t) VS.visto = false;
    document.body.classList.remove('as-en-ficha'); $('as-flota')?.remove();
    if (!VS.a) { VS.a = abierta?.id || 'aegs-gladius'; VS.b = VS.b || 'aegs-sabre'; }
    const R = calcularVS();
    const foto = (L) => (L?.n.img ? `<img src="${esc(L.n.img)}" alt="" loading="lazy">` : '<span>🚀</span>');
    $('as-contenido').innerHTML = `
      <section class="vs">
        <header class="vs-cab"><b>⚔️ VS IGNIS</b><span>Duelo de naves · armas y escudos ${esc(D.parcial || D.version.split('-')[0])}</span><em class="vs-aprox">⚠️ Simulación aproximada: no es el juego</em><button type="button" class="boton secundario chico" id="vs-enlace">🔗 Copiar enlace de este duelo</button></header>
        <datalist id="vs-lista">${D.naves.map((x) => `<option value="${esc(x.n)}">`).join('')}</datalist>
        <div class="vs-eleccion">${selectorNave('a')}<button type="button" class="boton secundario" data-vs="cambiar" aria-label="Intercambiar">⇄</button>${selectorNave('b')}</div>
        <label class="vs-dist">📏 Distancia de la pelea <input type="range" min="200" max="6000" step="100" value="${VS.dist}" data-vs-dist="1"> <b>${num(VS.dist)} m</b> <small class="nota">Las balas tardan en llegar: las lentas (railgun, cañones grandes) fallan más contra naves chicas y rápidas, y lo que no alcanza esa distancia no dispara.</small></label>
        ${R ? `
        <div class="vs-arena ${usar3D() ? 'con3d' : ''}" id="vs-arena">
          <div class="vs-nave a"><div class="vs-foto">${foto(R.A)}</div><h3>${esc(R.A.n.n)}</h3><small>${esc(R.A.nom)}</small>
            <div class="vs-barra esc"><i id="vs-esc-a"></i><span>Escudo</span></div><div class="vs-barra bli"><i id="vs-bli-a"></i><span>Blindaje</span></div><div class="vs-barra cas"><i id="vs-cas-a"></i><span>Casco</span></div></div>
          <canvas id="vs-lienzo" aria-hidden="true"></canvas><div class="vs-3d" id="vs-3d" hidden></div><div class="vs-zoom"><button type="button" data-vs="acercar" aria-label="Acercar">＋</button><button type="button" data-vs="alejar" aria-label="Alejar">−</button><button type="button" data-vs="centrar" aria-label="Vista inicial" title="Vista inicial (o doble clic)">⟲</button></div>
          <div class="vs-nave b"><div class="vs-foto">${foto(R.B)}</div><h3>${esc(R.B.n.n)}</h3><small>${esc(R.B.nom)}</small>
            <div class="vs-barra esc"><i id="vs-esc-b"></i><span>Escudo</span></div><div class="vs-barra bli"><i id="vs-bli-b"></i><span>Blindaje</span></div><div class="vs-barra cas"><i id="vs-cas-b"></i><span>Casco</span></div></div>
          <div class="vs-reloj" id="vs-reloj">0.00 s</div>
        </div>
        <div class="vs-mando">
          <button type="button" class="boton" data-vs="jugar">${VS.juega ? '⏸ Pausa' : '▶ Pelear'}</button>
          <button type="button" class="boton secundario" data-vs="reiniciar">↺</button>
          <input type="range" min="0" max="1000" value="${Math.round((VS.t / R.dur) * 1000)}" data-vs="linea" aria-label="Tiempo del combate">
          <button type="button" class="boton secundario chico ${sonidoOn() ? 'activo' : ''}" data-vs="sonido" aria-pressed="${sonidoOn()}">${sonidoOn() ? '🔊 Sonido' : '🔇 Sin sonido'}</button>
          <button type="button" class="boton secundario chico" data-vs="modo" title="Cambiar entre la arena 3D y la 2D">${usar3D() ? '🖼️ Ver en 2D' : '🎬 Ver en 3D'}</button>
          <select data-vs="vel" aria-label="Velocidad">${[0.25, 0.5, 1, 2, 4].map((v) => `<option value="${v}" ${v === VS.vel ? 'selected' : ''}>×${v}</option>`).join('')}</select>
        </div>
        <div id="vs-informe" class="${VS.visto ? '' : 'vs-oculto'}"><p class="vs-espera">🎬 Pulsa <b>▶ Pelear</b> para ver quién gana. <button type="button" class="boton secundario chico" data-vs="revelar">👁️ Ver el resultado ya</button></p>${informeVS(R)}</div>` : '<p class="nota">Elige las dos naves para empezar.</p>'}
      </section>`;
    if (R) { VS.R = R; dibujarVS(); if (usar3D()) montar3D(R); }
  }
  async function montar3D(R) {
    if (!(await cargar3D()) || !window.IgnisVS3D.disponible?.() || VS.R !== R) return; // sin 3D: sigue el 2D
    const caja = $('vs-3d'); if (!caja) return;
    caja.hidden = false;
    const ok = window.IgnisVS3D.montar(caja, {
      a: { nombre: R.A.n.n, color: '#8fe3f0', tam: R.A.n.tam || 2 }, b: { nombre: R.B.n.n, color: '#ffb36b', tam: R.B.n.tam || 2 },
      ligero: matchMedia('(max-width: 760px), (pointer: coarse)').matches, quieto: matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    if (!ok) { caja.hidden = true; return; }
    VS.motor = true; $('vs-arena')?.classList.add('en3d'); dibujarVS();
  }
  function pasosVS(X, Y) { // cuándo pasa cada cosa si esta nave dispara sola
    const p = pelea(X.at, Y.def, X.p), T = (t) => `<b>${num(t + (X.at.lleg || 0), 1)} s</b>`, l = [];
    if (!X.at.sim.gr.length || !X.p) return '🕊️ sin armas que alcancen a esa distancia';
    if (Y.def.esc) l.push(p.tEsc != null ? `🛡️ le tumba el escudo a los ${T(p.tEsc)}` : Number.isFinite(p.fin) ? '🛡️ lo destruye antes de tumbarle el escudo' : '🛡️ no llega a tumbarle el escudo');
    l.push(p.tPasa != null ? `🪨 sus balas dañan el casco desde los ${T(p.tPasa)}` : p.tEsc == null && Y.def.esc ? '🪨 nada llega al casco' : '🪨 sus balas no pasan el blindaje');
    if (p.tBli != null) l.push(`🧱 le acaba el blindaje a los ${T(p.tBli)}`);
    return l.join(' · ');
  }
  function informeVS(R) {
    const { A, B } = R;
    const titulo = !Number.isFinite(R.fin) ? 'Ninguna destruye a la otra (se muestran 30 s)' : R.empate ? `Empate en ${seg(R.fin)}` : `Gana ${R[R.gana === 'a' ? 'A' : 'B'].n.n} en ${seg(R.fin)}`;
    const ficha = (X) => { // estadísticas de la nave y el daño de cada arma (con su versión y la calidad de lo fabricado)
      const t = totales(X.n, X.cfg), armas = new Map();
      const regen = regenDe(X.n, X.cfg);
      for (const [k, s] of todas(X.n.r, '', X.cfg)) {
        const p = pz(s, k, X.cfg); if (!p) continue;
        if (s.t !== 'arma' || !p.dps) continue;
        const clave = `${p.n}|${p.cal ?? ''}`, a = armas.get(clave) || { p, n: 0 }; a.n++; armas.set(clave, a);
      }
      const b = X.n.blindaje || {}, pct = (v) => (v == null ? '—' : `${Math.round(v * 100)} %`);
      const filas = [...armas.values()].sort((a, z) => z.p.dps * z.n - a.p.dps * a.n).map(({ p, n }) => {
        const tipo = Object.entries(p.dano || {}).sort((a, z) => z[1] - a[1])[0]?.[0];
        return `<tr><td><b>${n}×</b> ${esc(p.n)} <small class="nota">S${p.tam}${p.cal != null ? ` · 🛠️ ${p.cal}` : ''}</small></td><td><span style="color:${COLOR_T[{ physical: 'fis', energy: 'ene', distortion: 'dis' }[tipo]] || 'inherit'}">●</span> ${esc(p.tipo || '')}</td><td class="num">${num(p.alfa, 1)}</td><td class="num">${num(p.dps, 1)}</td><td class="num"><b>${num(p.dps * n)}</b></td>${(() => { const a = X.at.armas?.find((w) => w.n === p.n); return a ? `<td class="num">${p.vel ? num(p.vel) + ' m/s' : '—'}</td><td class="num">${a.fuera ? '<span class="malo">no alcanza</span>' : `${num(a.vuelo, 2)} s · <span class="${a.f < 0.85 ? 'malo' : ''}">${Math.round(a.f * 100)} %</span>${a.desde != null && a.desde < 1 ? ` · <span class="malo" title="Cada bala hace menos que la deflexión del rival: rebota hasta que su blindaje se gaste">🪨 rebota hasta dejarle el blindaje al ${Math.floor(a.desde * 100)} %</span>` : ''}${p.raf ? ` · <small class="nota" title="Dispara seguido y luego descansa (condensador o calor)">🔥 ${num(p.raf[0], 1)} s + ${num(p.raf[1], 1)} s</small>` : ''}`}</td>` : '<td></td><td></td>'; })()}</tr>`;
      }).join('');
      return `<details class="vs-stats" open><summary>📊 Estadísticas y armas</summary>
        <div class="vs-st">
          <div><small>🛡️ Escudo</small><b>${num(t.escudo)}</b></div><div><small>♻️ Regenera</small><b>${regen ? num(regen) + '/s' : '—'}</b></div>
          <div><small>❤️ Vida vital</small><b>${num(X.n.vital || X.n.casco)}</b></div><div><small>🧱 Blindaje</small><b>${b.vida ? num(b.vida) : '—'}</b></div>
          <div title="Una bala que haga menos que esto rebota"><small>🪨 Deflexión física / energía</small><b>${X.n.defl ? `${num(X.n.defl.fis)} / ${num(X.n.defl.ene)}` : '—'}</b></div><div title="Cuánta vida pierde el blindaje por cada punto de daño"><small>🔨 Blindaje se gasta</small><b>${pct(b.gFis)} / ${pct(b.gEne)}</b></div><div><small>Recibe físico / energía</small><b>${pct(b.fis)} / ${pct(b.ene)}</b></div>${X.n.pasa ? `<div title="Parte del daño de penetración que llega a escudos, plantas, enfriadores…"><small>🔧 Llega a componentes</small><b>${pct(X.n.pasa[0])}</b></div>` : ''}<div><small>🚀 SCM / máx.</small><b>${num(X.n.vel?.scm)} / ${num(X.n.vel?.max)}</b></div>
          <div><small>⚡ Puntos de energía</small><b>${num(t.gen)}</b></div><div><small>🚀 Daño de misiles</small><b>${t.danoMis ? num(t.danoMis) : '—'}</b></div>
        </div>
        ${filas ? `<div class="as-tabla-caja"><table class="as-tabla vs-armas"><thead><tr><th>Arma</th><th>Tipo</th><th class="num">Por disparo</th><th class="num">DPS c/u</th><th class="num">DPS total</th><th class="num">Bala</th><th class="num" title="Lo que tarda en llegar a esa distancia y cuánto acierta por ser lenta">Llega · acierta</th></tr></thead><tbody>${filas}</tbody></table></div>` : '<p class="nota">Sin armas.</p>'}
      </details>`;
    };
    const tarjeta = (X, Y, k) => {
      const e = estado(Y.at, X.def, Y.p, R.dur), dps = X.at.fis + X.at.ene + X.at.dis;
      return `<article class="vs-ficha ${k} ${R.gana === k ? 'gana' : ''}"><h4>${esc(X.n.n)}</h4>
        <p>${num(dps)} DPS · ${X.p} % de precisión</p><p class="fin res">Escudo ${Math.round(e.esc * 100)} % · Blindaje ${Math.round(e.bli * 100)} % · Casco ${Math.round(e.casco * 100)} %</p>
        <p class="res">Tiempo para destruir al rival: <b>${seg(X.t)}</b></p><p class="res">${pasosVS(X, Y)}</p><p class="res">Mínimo para ganar: <b>${minimoVS(X, Y)}</b></p>
        <p class="tipos"><span style="color:${COLOR_T.fis}">● físico ${num(X.at.fis)}</span> <span style="color:${COLOR_T.ene}">● energía ${num(X.at.ene)}</span> <span style="color:${COLOR_T.dis}">● distorsión ${num(X.at.dis)}</span></p>
        <p class="alt res" data-vs-alt="${k}">💡 Buscando el mejor cambio…</p>${ficha(X)}</article>`;
    };
    VS.texto = ['⚔️ VS Ignis · Astillero Ignis', titulo, `${A.n.n} (${A.nom}): ${num(A.at.fis + A.at.ene + A.at.dis)} DPS al ${A.p} % → ${seg(A.t)}`, `${B.n.n} (${B.nom}): ${num(B.at.fis + B.at.ene + B.at.dis)} DPS al ${B.p} % → ${seg(B.t)}`, `Armas y escudos ${D.parcial || D.version.split('-')[0]} · simulación simple`].join('\n');
    setTimeout(() => { // las alternativas tardan un poco: van después
      for (const [k, X, Y] of [['a', A, B], ['b', B, A]]) {
        const caja = document.querySelector(`[data-vs-alt="${k}"]`); if (!caja) continue;
        const m = mejorCambio(X, Y);
        caja.innerHTML = m ? `💡 <b>Mejor cambio:</b> poner <b>${esc(m.p.n)}</b> (S${m.p.tam}) en una ranura de armas → ${seg(m.t)}${Number.isFinite(X.t) ? ` (ahorra ${seg(X.t - m.t)})` : ''}. <a href="#nave=${encodeURIComponent(X.n.id)}">Probarlo en el Astillero</a>` : '💡 Ningún cambio de un arma lo hace más rápido.';
      }
    }, 30);
    return `<h2 class="vs-titulo">${esc(titulo)}</h2><div class="vs-par">${tarjeta(A, B, 'a')}${tarjeta(B, A, 'b')}</div>
      <p><button type="button" class="boton secundario chico" data-vs="copiar">📋 Copiar para Discord</button> <button type="button" class="boton secundario chico" data-vs="png">🖼️ Tarjeta PNG</button></p>
      <p class="nota">Simulación de la Orden, paso a paso, con los datos del juego${D.juego ? ` ${esc(D.juego)}` : ''}: cada bala se reparte entre el escudo y el blindaje según la <b>absorción</b> del escudo en ese momento. Lo que pasa y no supera la <b>deflexión</b> rebota, pero <b>gasta el blindaje</b>, y con menos blindaje la deflexión baja. Las armas disparan en ráfagas y descansan cuando se vacía el condensador o se calientan. La distancia hace que las balas tarden y fallen. <b>Aproximado:</b> la deflexión baja en proporción al blindaje y las balas que rebotan lo gastan igual que las que pasan; el juego no publica esas dos reglas. No cuenta munición, misiles, daño a componentes, generadores de reserva ni regeneración del escudo (bajo fuego seguido no regenera). La vida del casco es de la ${esc(D.version.split('-')[0])}. Para el cálculo completo usa <a href="dps.html">ProteoDPS de Braisro28</a>.</p>`;
  }
  // Dibujo: escudos de hexágonos, disparos por tipo de daño, chispas y la explosión final (sin librerías)
  function dibujarVS() {
    const cv = $('vs-lienzo'), R = VS.R;
    if (!cv || !R) return;
    const caja = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cv.width = caja.width * dpr; cv.height = caja.height * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = caja.width, H = caja.height, xa = W * 0.08, xb = W * 0.92, y = H * 0.5;
    const ea = estado(R.B.at, R.A.def, R.B.p, VS.t), eb = estado(R.A.at, R.B.def, R.A.p, VS.t);
    const barra = (id, v) => { const el = $(id); if (!el) return; el.style.width = `${Math.max(0, v) * 100}%`; const t = el.nextElementSibling; if (t) t.textContent = `${t.dataset.n || (t.dataset.n = t.textContent)} ${Math.max(0, Math.round(v * 100))} %`; };
    barra('vs-esc-a', ea.esc); barra('vs-bli-a', ea.bli); barra('vs-cas-a', ea.casco); barra('vs-esc-b', eb.esc); barra('vs-bli-b', eb.bli); barra('vs-cas-b', eb.casco);
    const reloj = $('vs-reloj'); if (reloj) reloj.textContent = `${num(VS.t, 2)} s`;
    if (VS.motor) { // el motor 3D dibuja; aquí solo le contamos qué pasa
      const lado3 = (X, de) => { const tot = X.at.fis + X.at.ene + X.at.dis; return { de, porSeg: tot && X.p ? Math.min(14, 3 + Math.log10(1 + tot) * 2.5) : 0, fis: tot ? X.at.fis / tot : 0, ene: tot ? X.at.ene / tot : 0, precision: X.p / 100 }; };
      try { window.IgnisVS3D.actualizar({ t: VS.t, dur: R.dur, a: { escudo: ea.esc, casco: ea.casco }, b: { escudo: eb.esc, casco: eb.casco }, ...disparosEn(VS.t, R.dur, [lado3(R.A, 'a'), lado3(R.B, 'b')]), gana: R.gana, fin: R.gana ? R.fin : null }); } catch {}
      const linea = document.querySelector('[data-vs="linea"]'); if (linea && VS.juega) linea.value = Math.round((VS.t / R.dur) * 1000);
      return;
    }
    g.clearRect(0, 0, W, H);
    // rejilla de fondo
    g.strokeStyle = 'rgba(43,182,201,.08)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 28) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    const escudo = (x, frac, color) => {
      if (frac <= 0) return;
      g.save(); g.globalAlpha = 0.15 + 0.35 * frac; g.strokeStyle = color; g.lineWidth = 1.2;
      const r = Math.min(H * 0.42, 120);
      for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(x, y, r - a * 2, -Math.PI / 2, Math.PI / 2, x > W / 2); g.stroke(); }
      for (let i = -4; i <= 4; i++) { const yy = y + i * r / 4.5, xx = x + (x > W / 2 ? -1 : 1) * Math.sqrt(Math.max(0, r * r - (yy - y) ** 2)) * 0.98; g.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; g.lineTo(xx + 7 * Math.cos(an), yy + 7 * Math.sin(an)); } g.closePath(); g.stroke(); }
      g.restore();
    };
    escudo(xa, ea.esc, '#8fe3f0'); escudo(xb, eb.esc, '#ffb36b');
    // disparos
    for (const z of VS.balas) {
      const k = Math.min(1, (VS.t - z.t0) / z.dur), x = z.de + (z.a - z.de) * k;
      g.strokeStyle = COLOR_T[z.tipo]; g.lineWidth = z.tipo === 'ene' ? 3 : 2; g.shadowColor = COLOR_T[z.tipo]; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(x, z.y); g.lineTo(x - Math.sign(z.a - z.de) * 18, z.y); g.stroke(); g.shadowBlur = 0;
    }
    for (const c of VS.chispas) { g.globalAlpha = Math.max(0, 1 - (VS.t - c.t0) / 0.5); g.fillStyle = c.color; g.fillRect(c.x + c.vx * (VS.t - c.t0), c.y + c.vy * (VS.t - c.t0), 3, 3); }
    g.globalAlpha = 1;
    // explosión del que cae
    if (R.gana && VS.t >= R.fin - 0.001 && !quieto) {
      const x = R.gana === 'a' ? xb : xa, k = Math.min(1, (VS.t - R.fin + 0.6) / 0.6);
      const gr = g.createRadialGradient(x, y, 0, x, y, 90 * k + 10); gr.addColorStop(0, 'rgba(255,240,200,.9)'); gr.addColorStop(0.4, 'rgba(230,126,34,.6)'); gr.addColorStop(1, 'rgba(230,126,34,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 90 * k + 10, 0, Math.PI * 2); g.fill();
    }
    document.querySelector('.vs-nave.a')?.classList.toggle('caida', R.gana === 'b' && VS.t >= R.fin);
    document.querySelector('.vs-nave.b')?.classList.toggle('caida', R.gana === 'a' && VS.t >= R.fin);
    const linea = document.querySelector('[data-vs="linea"]'); if (linea && VS.juega) linea.value = Math.round((VS.t / R.dur) * 1000);
  }
  function pasoVS(ahora) {
    const R = VS.R; if (!R || !VS.juega) return;
    const dt = Math.min(0.05, (ahora - (VS.ult || ahora)) / 1000) * VS.vel; VS.ult = ahora;
    const t0 = VS.t; VS.t = Math.min(R.dur, VS.t + dt); sonidosEntre(t0, VS.t);
    const cv = $('vs-lienzo'); if (!cv) { VS.juega = false; return; }
    const W = cv.getBoundingClientRect().width, H = cv.getBoundingClientRect().height, xa = W * 0.08, xb = W * 0.92;
    // nuevos disparos: más cuanto más DPS (con tope para que no se trabe)
    if (!VS.motor) for (const [X, de, a] of [[R.A, xa, xb], [R.B, xb, xa]]) {
      const tot = X.at.fis + X.at.ene + X.at.dis; if (!tot || X.p === 0) continue;
      const porSeg = Math.min(14, 3 + Math.log10(1 + tot) * 2.5), n = Math.floor(t0 * porSeg) !== Math.floor(VS.t * porSeg) ? 1 : 0;
      for (let i = 0; i < n; i++) { const r = Math.random() * tot, tipo = r < X.at.fis ? 'fis' : r < X.at.fis + X.at.ene ? 'ene' : 'dis'; VS.balas.push({ t0: VS.t, dur: 0.35, de, a, y: H / 2 + (Math.random() - 0.5) * H * 0.5, tipo, acierta: Math.random() * 100 < X.p }); }
    }
    VS.balas = VS.balas.filter((z) => { if (VS.t - z.t0 < z.dur) return true; if (z.acierta) for (let i = 0; i < 5; i++) VS.chispas.push({ t0: VS.t, x: z.a, y: z.y, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, color: COLOR_T[z.tipo] }); return false; });
    VS.chispas = VS.chispas.filter((c) => VS.t - c.t0 < 0.5).slice(-200);
    dibujarVS();
    if (VS.t >= R.dur) { revelarVS(); VS.juega = false; VS.balas = []; const b = document.querySelector('[data-vs="jugar"]'); if (b) b.textContent = '▶ Otra vez'; return; }
    VS.raf = requestAnimationFrame(pasoVS);
  }
  function tarjetaPNG() {
    const R = VS.R; if (!R) return;
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1200, 630); gr.addColorStop(0, '#102426'); gr.addColorStop(0.55, '#0f0c0a'); gr.addColorStop(1, '#2a1d13'); g.fillStyle = gr; g.fillRect(0, 0, 1200, 630);
    const txt = (t, x, y, tam, color, peso = 700, max = 1100) => { g.font = `${peso} ${tam}px Inter, system-ui, sans-serif`; g.fillStyle = color; g.fillText(t, x, y, max); };
    txt('⚔️ VS IGNIS · ASTILLERO IGNIS', 52, 70, 26, '#ffb36b', 800);
    txt(!Number.isFinite(R.fin) ? 'Ninguna destruye a la otra' : R.empate ? `Empate en ${seg(R.fin)}` : `Gana ${R[R.gana === 'a' ? 'A' : 'B'].n.n} en ${seg(R.fin)}`, 52, 150, 56, '#f3ece6', 800);
    [[R.A, R.B, 52, '#8fe3f0', 'a'], [R.B, R.A, 620, '#ffb36b', 'b']].forEach(([X, Y, x, c, k]) => {
      g.fillStyle = '#141b20'; g.fillRect(x, 200, 528, 330); g.fillStyle = c; g.fillRect(x, 200, 528, 6);
      txt(X.n.n + (R.gana === k ? ' 🏆' : ''), x + 24, 255, 34, c, 800, 480); txt(X.nom, x + 24, 290, 20, '#cdbfb2', 500, 480);
      txt(`${num(X.at.fis + X.at.ene + X.at.dis)} DPS · ${X.p} % de precisión`, x + 24, 340, 24, '#f3ece6', 600, 480);
      txt(`Tiempo para destruir al rival: ${seg(X.t)}`, x + 24, 400, 22, '#cdbfb2', 500, 480);
      txt(`Mínimo para ganar: ${minimoVS(X, Y)}`, x + 24, 440, 22, '#cdbfb2', 500, 480);
    });
    txt(`Caballeros Ignis · armas y escudos ${D.parcial || D.version.split('-')[0]} · simulación simple · fenixrocal.github.io/Caballeros-Ignis`, 52, 590, 18, '#a99b90', 500);
    const a = document.createElement('a'); a.download = `vs-ignis-${R.A.n.id}-vs-${R.B.n.id}.png`; a.href = cv.toDataURL('image/png'); a.click();
  }
  function accionVS(b) {
    const que = b.dataset.vs;
    if (que === 'jugar') {
      if (VS.juega) { VS.juega = false; cancelAnimationFrame(VS.raf); b.textContent = '▶ Seguir'; return; }
      if (VS.t >= (VS.R?.dur ?? 0)) { VS.t = 0; VS.balas = []; VS.chispas = []; }
      VS.juega = true; VS.ult = 0; b.textContent = '⏸ Pausa'; VS.raf = requestAnimationFrame(pasoVS); return;
    }
    if (que === 'reiniciar') { VS.juega = false; cancelAnimationFrame(VS.raf); VS.t = 0; VS.balas = []; VS.chispas = []; return pintarVS(); }
    if (que === 'cambiar') { [VS.a, VS.b] = [VS.b, VS.a]; [VS.va, VS.vb] = [VS.vb, VS.va]; [VS.pa, VS.pb] = [VS.pb, VS.pa]; VS.t = 0; return pintarVS(); }
    if (que === 'copiar') { navigator.clipboard?.writeText(VS.texto || '').then(() => { b.textContent = '✅ Copiado'; }); return; }
    if (que === 'png') return tarjetaPNG();
    if (que === 'revelar') return revelarVS();
    if (que === 'acercar' || que === 'alejar' || que === 'centrar') { window.IgnisVS3D?.zoom?.(que === 'acercar' ? 0.82 : que === 'alejar' ? 1.22 : 0); return; }
    if (que === 'sonido') { const on = !sonidoOn(); try { localStorage.setItem('vs-sonido', on ? '1' : '0'); } catch {} if (on) { audio(); sonar('ene'); } b.classList.toggle('activo', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '🔊 Sonido' : '🔇 Sin sonido'; return; }
    if (que === 'modo') { try { localStorage.setItem('vs-modo', usar3D() ? '2d' : '3d'); } catch {} VS.juega = false; cancelAnimationFrame(VS.raf); return pintarVS(); }
  }

  // ===== Eventos =====
  function pintar() {
    window.IgnisCarga?.destruir();
    if (tab !== 'vs') { apagar3D(); VS.juega = false; cancelAnimationFrame(VS.raf); }
    document.querySelectorAll('#as-tabs button').forEach((b) => b.classList.toggle('activa', b.dataset.tab === tab));
    if (tab === 'piezas') return pintarPiezas();
    if (tab === 'vs') return pintarVS();
    if (tab === 'carga') return pintarCarga();
    if (tab === 'comparar') return pintarComparar();
    if (abierta) return pintarFicha();
    pintarNaves();
  }
  document.addEventListener('click', (e) => {
    const fila = !e.target.closest('button, a, input, select, label, summary') && e.target.closest('.as-ranura');
    if (fila) { const c = fila.querySelector('[data-cambiar]'); if (c) { c.click(); return; } }
    const b = e.target.closest('button, th[data-orden], th[data-el-orden], tr[data-poner]');
    if (!b) { if (e.target.id === 'as-el-fondo') cerrarElegir(); return; }
    if (b.matches('[data-abrir-grupos],[data-cerrar-grupos],[data-todo]')) {
      const abrir=!b.hasAttribute('data-cerrar-grupos');
      b.closest('.as-grupo').querySelectorAll('details[data-paquete]').forEach(d=>{
        d.open=abrir;
        if(abrir) abiertos.add(d.dataset.paquete); else abiertos.delete(d.dataset.paquete);
      });
      if(!b.dataset.todo) return;
    }
    if(b.id==='cmp-dif'){soloDiferencias=!soloDiferencias; pintarComparar(); $('cmp-dif')?.focus({preventScroll:true});return;}
    if(b.dataset.plegarCmp!=null){
      const i=b.dataset.plegarCmp, body=b.closest('tbody');
      if(plegadas.has(i)) plegadas.delete(i); else plegadas.add(i);
      body.classList.toggle('as-plegada',plegadas.has(i));
      b.setAttribute('aria-expanded',String(!plegadas.has(i)));return;
    }
    if (b.dataset.fichaTab) { ponerFicha('tab', b.dataset.fichaTab); const t = document.querySelector('.as-tabs-ficha'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' }); return; }
    if (b.dataset.eqTab) { ponerFicha('eq', b.dataset.eqTab); return; }
    if (b.dataset.avTab) { ponerFicha('av', b.dataset.avTab); return; }
    if (b.dataset.irAv) { ponerFicha('tab', 'avanzado'); ponerFicha('av', b.dataset.irAv); document.querySelector('.as-avanzado')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (b.dataset.vsHg) { const [k, id] = b.dataset.vsHg.split('§'); VS[k] = id; VS['v' + k] = null; VS.t = 0; VS.juega = false; cancelAnimationFrame(VS.raf); return pintarVS(); }
    if (b.dataset.hgQuitar) { const l = hangar().filter((x) => x !== b.dataset.hgQuitar); ponerHangar(l); if (abierta?.id === b.dataset.hgQuitar) { if (l[0]) return abrirNave(l[0]); abierta = null; history.replaceState(null, '', location.pathname); return pintar(); } return pintarFicha(); }
    if (b.dataset.hgVs) { const l = hangar(); VS.a = l[0]; VS.b = l[1]; VS.va = VS.vb = null; VS.t = 0; tab = 'vs'; abierta = null; history.replaceState(null, '', '#vs'); scrollTo(0, 0); return pintar(); }
    if (b.dataset.vs) return accionVS(b);
    if (b.dataset.cmpMas) { const de = b.dataset.cmpMas; CMP.ids = sanos([de, ...(CMP.ids || hangar()).filter((x) => x !== de)]); tab = 'comparar'; abierta = null; scrollTo(0, 0); return pintar(); }
    if (b.dataset.cmpQuitar) { CMP.ids = CMP.ids.filter((x) => x !== b.dataset.cmpQuitar); return pintarComparar(); }
    if (b.dataset.cmpAbrir) { tab = 'naves'; document.querySelectorAll('#as-tabs button').forEach((x) => x.classList.toggle('activa', x.dataset.tab === tab)); return abrirNave(b.dataset.cmpAbrir); }
    if (b.dataset.cmpCopiar) { navigator.clipboard?.writeText(location.href).then(() => { b.textContent = '✅ Copiado'; }, () => {}); return; }
    if (b.dataset.cmpPieza) { const x = b.dataset.cmpPieza, y = scrollY; CP.ids = CP.ids.includes(x) ? CP.ids.filter((i) => i !== x) : CP.ids.length < MAX_CMP ? [...CP.ids, x] : CP.ids; pintarPiezas(); scrollTo(0, y); return; }
    if (b.dataset.carga3d) { CG.a = b.dataset.carga3d; CG.b = null; tab = 'carga'; abierta = null; scrollTo(0, 0); return pintar(); }
    if (b.dataset.vsAbrir) { VS.a = abierta.id; VS.b = b.dataset.vsAbrir; VS.pa = DUELO.pa; VS.pb = DUELO.pb; VS.va = VS.vb = null; VS.t = 0; tab = 'vs'; abierta = null; history.replaceState(null, '', '#vs'); scrollTo(0, 0); return pintar(); }
    if (b.dataset.tab) { tab = b.dataset.tab; if (tab === 'naves') { abierta = null; history.replaceState(null, '', location.pathname); } return pintar(); }
    if (b.dataset.nave) return abrirNave(b.dataset.nave);
    if (b.id === 'as-mas') { mostrar += 24; return pintarNaves(); }
    if (b.id === 'as-volver') { abierta = null; history.replaceState(null, '', location.pathname); return pintar(); }
    if (b.dataset.cambiar) return elegir(b.dataset.cambiar);
    if (b.id === 'as-el-cerrar' || b.id === 'as-el-cancelar') return cerrarElegir();
    if (b.dataset.elOrden) { if (EL.orden === b.dataset.elOrden) EL.sube = !EL.sube; else { EL.orden = b.dataset.elOrden; EL.sube = ['n', 'precio'].includes(EL.orden) ? false : false; } return pintarElegir(false); }
    if (b.dataset.elF) { EL[b.dataset.elF] = b.dataset.elV; return pintarElegir(false); }
    if (b.dataset.fab) { // 🛠️ la fabriqué: calidad 500 para empezar (o quitarla)
      const ks = b.dataset.fab.split(','), id = abierta.id;
      if (!versiones(id).act) guardar(id, { ...cfgDe(id) }); // en la de fábrica: pasa a una versión tuya
      const act = versiones(id).act, q = { ...calDe(id, act) }, poner = q[ks[0]] == null;
      for (const k of ks) { if (poner) q[k] = 500; else delete q[k]; }
      ponerCal(id, act, q);
      return crafteo().then(() => pintarFicha(), () => pintarFicha());
    }
    if (b.dataset.kitPoner) { const c = ponerKit(abierta); pintarFicha(); const nota = document.querySelector('.as-kit .nota'); if (nota) nota.innerHTML = c ? `✅ Listo: ${c} pieza${c > 1 ? 's' : ''} del kit de <b>${esc(D.naves.find((x) => x.id === KIT.de).n)}</b>.` : 'No había nada distinto que se pudiera poner.'; return; }
    if (b.dataset.poner !== undefined) {
      const ks = $('as-el').dataset.k.split(','), n = abierta, cfg = cfgDe(n.id);
      const mapa = new Map([...todas(n.r, '', cfg)].map(([kk, s]) => [kk, s]));
      for (const k of ks) {
        const s = mapa.get(k); if (!s) continue;
        // Al cambiar un soporte o lanzador, lo de dentro vuelve a lo que trae el nuevo
        if (MONTURA.has(s.t)) for (const c of Object.keys(cfg)) if (c.startsWith(`${k}.`)) delete cfg[c];
        if (b.dataset.poner === s.s) delete cfg[k]; else cfg[k] = b.dataset.poner;
      }
      guardar(n.id, cfg); if (REP[n.id]) REP[n.id].puntos = null;
      { const act = versiones(n.id).act, q = { ...calDe(n.id, act) }; let cambio = false; for (const k of ks) if (k in q) { delete q[k]; cambio = true; } if (cambio) ponerCal(n.id, act, q); } // pieza nueva: sin calidad
      cerrarElegir(); return pintarFicha();
    }
    if (b.dataset.separar) { (SEP[abierta.id] ||= new Set()).add(b.dataset.separar); return pintarFicha(); }
    if (b.dataset.juntar) { const st = SEP[abierta.id]; st?.delete(b.dataset.juntar); st?.delete(`*${b.dataset.sec}`); return pintarFicha(); }
    if (b.dataset.todo) { const st = (SEP[abierta.id] ||= new Set()), k = `*${b.dataset.todo}`; if (st.has(k)) { st.delete(k); for (const x of [...st]) if (!x.startsWith('*')) st.delete(x); } else st.add(k); return pintarFicha(); }
    if (b.id === 'vs-enlace') { // las dos naves y la distancia (las versiones propias viven en tu navegador)
      const url = `${location.origin}${location.pathname}#vs=${encodeURIComponent(VS.a || '')},${encodeURIComponent(VS.b || '')}&d=${VS.dist}`;
      history.replaceState(null, '', url.slice(url.indexOf('#')));
      navigator.clipboard?.writeText(url).then(() => { b.textContent = '✅ Enlace copiado'; }, () => { b.textContent = '📋 Copia la dirección de arriba'; });
      return;
    }
    if (b.id === 'as-vs-copiar') { navigator.clipboard?.writeText(DUELO.texto || '').then(() => { b.textContent = '✅ Copiado'; }); return; }
    if (b.id === 'as-vs-cambiar') { const o = DUELO.rival; DUELO.rival = abierta.id; [DUELO.pa, DUELO.pb] = [DUELO.pb, DUELO.pa]; return abrirNave(o); }
    if (b.id === 'as-reset') { guardar(abierta.id, {}); return pintarFicha(); }
    if (b.dataset.version) { const t = leerV(); t[abierta.id] = versiones(abierta.id); t[abierta.id].act = +b.dataset.version; ponerV(t); AVISO = ''; if (REP[abierta.id]) REP[abierta.id].puntos = null; return pintarFicha(); }
    if (b.id === 'as-v-nombre') { const t = leerV(), x = t[abierta.id] = versiones(abierta.id); const nom = prompt('Nombre para esta versión (por ejemplo: Caza de recompensas, Minería):', x.nom?.[x.act] || ''); if (nom == null) return; (x.nom ||= {})[x.act] = nom.trim().slice(0, 30) || undefined; if (!x.nom[x.act]) delete x.nom[x.act]; ponerV(t); return pintarFicha(); }
    if (b.id === 'as-v-dup') {
      const t = leerV(), x = t[abierta.id] = versiones(abierta.id), libre = [1, 2, 3].find((i) => i !== x.act && !Object.keys(x.v[i] || {}).length);
      if (!libre) { AVISO = 'Ya tienes las 3 versiones ocupadas: vacía una con «↺ Volver a la de fábrica» para copiar ahí.'; return pintarFicha(); }
      x.v[libre] = { ...(x.v[x.act] || {}) }; x.act = libre; ponerV(t); AVISO = `Copiada en «${nombreV(x, libre)}»: ahora estás en ella.`; return pintarFicha();
    }
    if (b.id === 'as-flota' || b.dataset.abrirCarro) return abrirCarro();
    if (b.dataset.cmas) { const l = carro(); l.push(b.dataset.cmas); ponCarro(l); abrirCarro(); return pintarFicha(); }
    if (b.dataset.cmenos) { const l = carro(), i = l.lastIndexOf(b.dataset.cmenos); if (i >= 0) l.splice(i, 1); ponCarro(l); abrirCarro(); return pintarFicha(); }
    if (b.dataset.carroRuta) { menosParadas(); abrirCarro(); return pintarFicha(); }
    if (b.dataset.carroBarato) { try { localStorage.removeItem(TIENDA); } catch {} abrirCarro(); return pintarFicha(); }
    if (b.dataset.carroVaciar) { ponCarro([]); abrirCarro(); return pintarFicha(); }
    if (b.dataset.carroVersion && abierta) { const l = carro(); for (const id of Object.values(cfgDe(abierta.id))) if (D.piezas[id]) l.push(id); ponCarro(l); abrirCarro(); return pintarFicha(); }
    if (b.dataset.carroCopiar) { navigator.clipboard?.writeText(CARRO_TXT).then(() => { b.textContent = '✅ Copiada'; }); return; }
    if (b.dataset.carroEn) { const [id, k] = b.dataset.carroEn.split('§'); ponerTienda(id, k); const l = carro(); l.push(id); ponCarro(l); b.textContent = '✅ Agregada'; b.disabled = true; return; }
    if (b.dataset.info) { cerrarElegir(); return ficha(b.dataset.info); }
    if (b.dataset.carro && b.dataset.cerrar) { const l = carro(), i = l.indexOf(b.dataset.carro); if (i >= 0) l.splice(i, 1); else l.push(b.dataset.carro); ponCarro(l); cerrarElegir(); return pintarFicha(); }
    if (b.dataset.carro) { const l = carro(), i = l.indexOf(b.dataset.carro); if (i >= 0) l.splice(i, 1); else l.push(b.dataset.carro); ponCarro(l); return pintarFicha(); }
    if (b.dataset.modo) {
      const r = (REP[abierta.id] ||= { modo: 'scm', puntos: null });
      if (b.dataset.modo === 'auto') r.puntos = null; else if (r.modo !== b.dataset.modo) { r.modo = b.dataset.modo; r.puntos = null; }
      return pintarFicha();
    }
    if (b.dataset.punto || b.dataset.mas || b.dataset.menos) {
      const g = b.dataset.punto ? b.dataset.punto.slice(0, b.dataset.punto.lastIndexOf(':')) : (b.dataset.mas || b.dataset.menos);
      const cfg = cfgDe(abierta.id), t = totales(abierta, cfg), R = reparto(abierta, t);
      const actual = R.puntos[g] || 0, tope = R.gs.find((x) => x.k === g)?.max ?? 0;
      const v = b.dataset.punto ? +b.dataset.punto.slice(b.dataset.punto.lastIndexOf(':') + 1) : null;
      let nuevo = v != null ? (v === actual ? v - 1 : v) : Math.min(tope, actual + (b.dataset.mas ? 1 : -1));
      nuevo = Math.min(nuevo, actual + (R.gen - R.usados)); // no pasar de lo que da la planta
      REP[abierta.id].puntos = { ...R.puntos, [g]: Math.max(0, nuevo) };
      return pintarFicha();
    }
    if (b.id === 'as-copiar-lista') {
      const txt = [...document.querySelectorAll('.as-compras li')].map((li) => '• ' + li.textContent.replace('✕', '').trim()).join('\n');
      navigator.clipboard?.writeText(`🛒 ${abierta.n} — lista de compras (Astillero Ignis)\n${txt}`).then(() => { b.textContent = '✅ Copiada'; });
      return;
    }
    if (b.id === 'as-qr' || b.id === 'as-png') { compartirVersion(b.id === 'as-qr' ? 'qr' : 'png', b); return; }
    if (b.id === 'as-copiar') {
      const cfg = cfgDe(abierta.id);
      const url = `${location.origin}${location.pathname}#nave=${encodeURIComponent(abierta.id)}&c=${encodeURIComponent(Object.entries(cfg).map(([k, v]) => `${k}~${v}`).join(','))}`;
      navigator.clipboard?.writeText(url).then(() => { b.textContent = '✅ Enlace copiado'; }, () => prompt('Copia este enlace:', url));
      return;
    }
    if (b.dataset.orden) { if (fp.orden === b.dataset.orden || (!fp.orden && COLS[fp.t]?.[0]?.[0] === b.dataset.orden)) fp.sube = !fp.sube; else { fp.orden = b.dataset.orden; fp.sube = b.dataset.orden === 'precio' || b.dataset.orden === 'n'; } return pintarPiezas(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarElegir(); if (e.key === 'Enter' && e.target.matches?.('tr[data-poner]')) e.target.click(); });
  document.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'as-q') { filtrosNaves.q = e.target.value; mostrar = 24; const pos = e.target.selectionStart; pintarNaves(); const i = $('as-q'); i.focus(); i.setSelectionRange(pos, pos); }
    if (id === 'as-el-q') { EL.q = e.target.value; return pintarElegir(false); }
    if (e.target.dataset.cal) { const ks = e.target.dataset.cal.split(','), nid = abierta.id, act = versiones(nid).act, q = { ...calDe(nid, act) }; for (const k of ks) q[k] = +e.target.value; ponerCal(nid, act, q); e.target.nextElementSibling.textContent = e.target.value; clearTimeout(EL.esp); EL.esp = setTimeout(() => { const y = scrollY; pintarFicha(); scrollTo(0, y); }, 300); return; }
    if (e.target.dataset.defBli) { DEF.bli = +e.target.value; e.target.nextElementSibling.textContent = `${DEF.bli} %`; clearTimeout(DEF.esp); DEF.esp = setTimeout(() => { const y = scrollY; pintarFicha(); scrollTo(0, y); }, 200); return; }
    if (e.target.dataset.defEsc) { DEF.esc = +e.target.value; e.target.nextElementSibling.textContent = `${DEF.esc} %`; clearTimeout(DEF.esp); DEF.esp = setTimeout(() => { const y = scrollY; pintarFicha(); scrollTo(0, y); }, 200); return; }
    if (e.target.dataset.vsDist) { VS.dist = +e.target.value; e.target.nextElementSibling.textContent = `${num(VS.dist)} m`; clearTimeout(VS.esp); VS.esp = setTimeout(() => { VS.t = 0; pintarVS(); }, 250); return; }
    if (e.target.dataset.vsPrec) { const k = e.target.dataset.vsPrec; VS['p' + k] = +e.target.value; e.target.nextElementSibling.textContent = `${e.target.value} %`; clearTimeout(VS.esp); VS.esp = setTimeout(() => { VS.t = 0; pintarVS(); }, 250); return; }
    if (e.target.dataset.vs === 'linea' && VS.R) { VS.juega = false; cancelAnimationFrame(VS.raf); VS.t = (+e.target.value / 1000) * VS.R.dur; VS.balas = []; dibujarVS(); if (VS.t >= VS.R.dur - 1e-3) revelarVS(); const j = document.querySelector('[data-vs="jugar"]'); if (j) j.textContent = '▶ Seguir'; return; }
    if (e.target.dataset.prec) { DUELO[e.target.dataset.prec === 'a' ? 'pa' : 'pb'] = +e.target.value; e.target.nextElementSibling.textContent = `${e.target.value} %`; clearTimeout(DUELO.esp); DUELO.esp = setTimeout(() => { const y = scrollY; pintarFicha(); scrollTo(0, y); }, 250); return; }
    if (id === 'fp-q') { fp.q = e.target.value; const pos = e.target.selectionStart; pintarPiezas(); const i = $('fp-q'); i.focus(); i.setSelectionRange(pos, pos); }
  });
  document.addEventListener('change', (e) => {
    const id = e.target.id, v = e.target.value;
    if (e.target.dataset.defArma) { const id2 = Object.keys(D.piezas).find((k) => `${D.piezas[k].n} S${D.piezas[k].tam}` === v && D.piezas[k].dps); if (id2) { DEF.arma = id2; const y = scrollY; pintarFicha(); scrollTo(0, y); } return; }
    if (e.target.dataset.kitNave) { KIT.de = v || null; const y = scrollY; pintarFicha(); scrollTo(0, y); return; }
    if (e.target.dataset.kitT) { e.target.checked ? KIT.tipos.add(e.target.dataset.kitT) : KIT.tipos.delete(e.target.dataset.kitT); return; }
    if (id === 'as-otra-nave') { const o = D.naves.find((x) => x.n === v); if (o && o.id !== abierta?.id) return abrirNave(o.id); return; }
    if (id === 'hg-otra') { const o = D.naves.find((x) => x.n === v); if (o) return abrirNave(o.id); return; }
    if (e.target.dataset.tienda) { ponerTienda(e.target.dataset.tienda, v); abrirCarro(); return pintarFicha(); }
    if (e.target.dataset.vsNave) { const o = D.naves.find((x) => x.n === v); if (o) { alHangar(o.id); VS[e.target.dataset.vsNave] = o.id; VS['v' + e.target.dataset.vsNave] = null; VS.t = 0; pintarVS(); } return; }
    if (e.target.dataset.vsVersion) { VS['v' + e.target.dataset.vsVersion] = +v; VS.t = 0; return pintarVS(); }
    if (e.target.dataset.vs === 'vel') { VS.vel = +v; return; }
    if (id === 'as-rival') { const o = D.naves.find((x) => x.n === v); DUELO.rival = o ? o.id : null; return pintarFicha(); }
    if (id === 'cmp-nueva') { const o = D.naves.find((x) => x.n === v); if (o) { CMP.ids = sanos([...CMP.ids, o.id]); pintarComparar(); } return; }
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
      const cfg = {};
      const pares = h.get('c').split(',').map((x) => x.split('~')).sort((a, b) => a[0].split('.').length - b[0].split('.').length);
      for (const [k, pid] of pares) { // de fuera hacia dentro: primero soportes, luego lo que llevan
        const s = new Map([...todas(n.r, '', cfg)].map(([kk, x]) => [kk, x])).get(k), p = D.piezas[pid];
        if (s && p && p.t === s.t && s.e && CAMBIABLE.has(s.t)) cfg[k] = pid;
      }
      guardar(id, cfg);
    }
    abrirNave(id, false);
  }

  // Naves que la Wiki llama igual (Idris-P, Carrack…): se les agrega de qué versión son, sacado de su clase del juego
  let MEDIDAS = {}; Ignis.datos('medidas-orden').then((m) => { MEDIDAS = m?.naves || {}; if (abierta) pintarFicha(); }).catch(() => {});
  Ignis.datos('astillero').then((d) => {
    d.naves = Ignis.prepararNaves(d.naves); // sin las versiones de evento y con nombres distintos (comun.js)
    // Nombres que el juego deja sin traducir o de prueba: se muestran claros
    const TIPO_N = { radr: 'Radar', cool: 'Enfriador', shld: 'Escudo', powr: 'Planta', qdrv: 'Motor cuántico' };
    for (const p of Object.values(d.piezas)) {
      if (/PLACEHOLDER/i.test(p.n)) p.n = 'Pieza sin nombre (prueba del juego)';
      const m = /^(radr|cool|shld|powr|qdrv)_/i.exec(p.n); if (m) p.n = `${TIPO_N[m[1].toLowerCase()]} S${p.tam ?? '?'} de fábrica`;
    }
    // Torretas, soportes y lanzadores que no se venden pero vienen de fábrica en otra nave: se aprende lo que llevan dentro
    // (así una Idris-P puede llevar la torreta S7 de la Idris-M). Se marcan con la nave de donde vienen.
    for (const n of d.naves) {
      const anda = (r) => { for (const sl of r || []) { const pz0 = d.piezas[sl.s]; if (pz0 && MONTURA.has(sl.t) && sl.h?.length) { if (!pz0.hp) pz0.hp = JSON.parse(JSON.stringify(sl.h)); if (!pz0.tiendas?.length && !pz0.craft) (pz0.vieneEn ||= []).includes(n.n) || pz0.vieneEn.push(n.n); } anda(sl.h); } };
      anda(n.r);
    }
    D = d;
    if (d.parcial) for (const n of d.naves) { const t = totales(n); n.dps = Math.round(t.dps * 10) / 10 || null; n.alfa = Math.round(t.alfa * 10) / 10 || null; if (t.escudo) n.escudo = t.escudo; }
    $('as-fuente').insertAdjacentHTML('afterbegin', `📦 Datos del juego <b>${esc(d.version.split('-')[0])}</b> ${d.juego ? `· armas, escudos, misiles, blindaje y vuelo de la <b>${esc(d.juego)}</b>; la vida del casco y el peso, de la anterior. ` : d.parcial ? `· armas y escudos de la <b>${esc(d.parcial)}</b> (los que ya se conocen; los demás dicen su versión). Casco, blindaje y misiles siguen en la anterior hasta que la Wiki los suba. ` : '(la Wiki todavía no trae la 5.0). '}`);
    if (location.hash.startsWith('#vs')) {
      tab = 'vs';
      const m = /^#vs=([^,&]*),([^&]*)(?:&d=(\d+))?/.exec(location.hash); // enlace compartido: #vs=nave-a,nave-b&d=800
      if (m) { const ok = (id) => D.naves.some((x) => x.id === id); const a = decodeURIComponent(m[1]), b = decodeURIComponent(m[2]); if (ok(a)) VS.a = a; if (ok(b)) VS.b = b; if (m[3]) VS.dist = Math.min(6000, Math.max(200, Number(m[3]))); }
    }
    const deCmp = () => { tab = 'comparar'; const l = sanos(decodeURIComponent(location.hash.split('=')[1] || '').split(',')); if (l.length) CMP.ids = l; };
    if (location.hash.startsWith('#comparar')) deCmp();
    if (location.hash.startsWith('#carga')) { tab = 'carga'; [CG.a, CG.b] = decodeURIComponent(location.hash.split('=')[1] || '').split(','); }
    if (Object.keys(leerC()).length) crafteo().then(() => pintar(), () => {});
    pintar();
    desdeEnlace();
    addEventListener('hashchange', () => {
      // Desde el menú (VS Ignis 3D, Carga 3D) estando ya en el Astillero
      if (location.hash.startsWith('#carga=')) {
        const ids = new URLSearchParams(location.hash.slice(1)).get('carga').split(',');
        [CG.a,CG.b]=ids; tab='carga'; abierta=null; window.scrollTo(0,0);
        return pintar();
      }
      if (location.hash === '#vs' || location.hash === '#carga') { tab = location.hash.slice(1); abierta = null; window.scrollTo(0, 0); return pintar(); }
      if (location.hash.startsWith('#comparar')) { deCmp(); abierta = null; scrollTo(0, 0); return pintar(); }
      if (!location.hash.includes('nave=')) return; tab = 'naves'; desdeEnlace();
    });
  }).catch((e) => Ignis.error($('as-contenido'), e));
})();

// 📸 Vistas de la nave capturadas en el juego por la Orden (datos/naves-capturas.json): miniaturas bajo la foto;
// tocar una la pone grande con su crédito, y «Oficial» vuelve a la imagen de RSI.
(() => {
  let C = null;
  const pinta = async () => {
    const caja = document.querySelector('.as-vistas[data-vistas]:not([data-listo])'); if (!caja) return;
    caja.dataset.listo = '1';
    C ??= await Ignis.datos('naves-capturas').catch(() => ({ naves: {} }));
    const l = C.naves?.[caja.dataset.vistas] || []; if (!l.length) return;
    const foto = caja.previousElementSibling, img0 = foto.querySelector('img'), ofi = img0?.getAttribute('src'), cred0 = foto.querySelector('.credito')?.textContent;
    caja.innerHTML = `<small>📸 Vistas en el juego (${l.length})</small><div>${ofi ? '<button type="button" data-vista="" class="on">Oficial</button>' : ''}${l.map((f, i) => `<button type="button" data-vista="${Ignis.esc(f)}" aria-label="Vista ${i + 1}"><img src="${Ignis.esc(f)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    caja.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vista]'); if (!b) return;
      caja.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('on', x === b));
      const src = b.dataset.vista || ofi; if (!src) return;
      let im = foto.querySelector('img'); if (!im) { foto.textContent = ''; im = document.createElement('img'); foto.append(im); }
      im.src = src;
      let cr = foto.querySelector('.credito'); if (!cr) { cr = document.createElement('span'); cr.className = 'credito'; foto.append(cr); }
      cr.textContent = b.dataset.vista ? `Captura de ${C.credito?.autor || 'la Orden'} en el juego · Star Citizen® · Made By The Community` : (cred0 || '');
    });
  };
  new MutationObserver(pinta).observe(document.body, { childList: true, subtree: true });
})();
