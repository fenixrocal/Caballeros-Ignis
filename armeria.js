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
  // Iconos de ranura (diseño de la Orden)
  const ICONO = {
    mira: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0"/></svg>',
    canon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9h4v6H2M6 6h14l2 2v8l-2 2H6zM10 10v4m4-4v4m4-4v4"/></svg>',
    bajo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h20M6 4v4h10V4M3 8h15v8H3zM14 8v8m7-6 1-1m-1 5 1 1M7 16v4h6v-4"/></svg>',
    cargador: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18H5zM5 7h14M9 11v6m6-6v6"/></svg>',
  };
  const SILUETA = '<svg viewBox="0 0 200 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M10 42h120l10-8h40v12h-36l-6 6H96l-8 20H70l6-20H10z"/><path d="M60 34h40v8H60z"/><circle cx="160" cy="40" r="3" fill="currentColor"/></svg>';

  const TIPO = { 'Assault Rifle': 'Rifle de asalto', Pistol: 'Pistola', 'Sniper Rifle': 'Francotirador', Shotgun: 'Escopeta', SMG: 'Subfusil', LMG: 'Ametralladora ligera', Rifle: 'Rifle', Railgun: 'Railgun', HMG: 'Ametralladora pesada', Launcher: 'Lanzador', 'Missile Launcher': 'Lanzamisiles', 'Grenade Launcher': 'Lanzagranadas', Crossbow: 'Ballesta', 'Frag Pistol': 'Pistola de fragmentación', 'Medical Device': 'Dispositivo médico', 'Toy Pistol': 'Pistola de juguete' };
  const CLASE = { Ballistic: 'Balística', 'Energy (Laser)': 'Energía (láser)', 'Energy (Plasma)': 'Energía (plasma)', 'Energy (Electron)': 'Energía (electrones)', Electron: 'Electrones', Energy: 'Energía' };
  const TAM = { Small: 'Chica', Medium: 'Mediana', Large: 'Grande' };
  const tipoDe = (a) => TIPO[a.tipo] || a.tipo || 'Otra';
  // "Quell Suppressor2" → "Quell Suppressor 2" (solo al mostrar; el nombre del juego queda igual para buscar)
  const bonito = (n) => String(n ?? '').replace(/([a-z])(\d+)$/, '$1 $2');
  /** Nombre del archivo de foto: "P6-LR Sniper Rifle" → "p6-lr-sniper-rifle" (en img/armeria/) */
  const archivoFoto = (a) => norm(a.n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // ---------- Fotos y perspectivas ----------
  // datos/armeria-fotos.json: { "p6-lr-sniper-rifle": { "vistas": ["lateral", "tres-cuartos", "superior", "detalle"], "movil": true } }
  // Archivos: img/armeria/<arma>/<vista>.webp (y <vista>-movil.webp para el celular). Si un arma no tiene, sale la silueta.
  let FOTOS = {};
  const VISTAS = { lateral: '◧ Lateral', 'tres-cuartos': '◩ 3/4', frente: '◉ Frente', superior: '⊤ Arriba', espalda: '◐ Espalda', trasera: '◑ Trasera', detalle: '🔍 Detalle', cabina: '🪟 Cabina' };
  let vista = null;
  const Z = { escala: 1, x: 0, y: 0 };
  // Fotos de la Star Citizen Wiki (licencia libre): autor, licencia y enlace al archivo original
  const LIC_URL = { 'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.es', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.es', CC0: 'https://creativecommons.org/publicdomain/zero/1.0/deed.es' };
  const creditoFoto = (a) => {
    const c = FOTOS[archivoFoto(a)]?.credito;
    if (!c) return '';
    const url = /^https:\/\/starcitizen\.tools\//.test(c.url || '') ? c.url : 'https://starcitizen.tools/';
    return `📷 <a href="${esc(url)}" target="_blank" rel="noopener" title="Foto de ${esc(c.autor)} en la ${esc(c.fuente || 'Star Citizen Wiki')}${c.licencia === 'CC0' ? '' : ' (adaptada: recortada y convertida)'}">${esc(c.autor)}</a> · ${LIC_URL[c.licencia] ? `<a href="${LIC_URL[c.licencia]}" target="_blank" rel="noopener">${esc(c.licencia)}</a>` : esc(c.licencia)}<br>`;
  };
  const fotosDe = (a) => FOTOS[archivoFoto(a)]?.vistas?.length ? FOTOS[archivoFoto(a)] : null;
  const urlFoto = (a, v, movil = false) => `img/armeria/${archivoFoto(a)}/${v}${movil ? '-movil' : ''}.webp`;
  const srcset = (a, v) => (fotosDe(a)?.movil ? `${urlFoto(a, v, true)} 900w, ${urlFoto(a, v)} 1800w` : '');
  function htmlFoto(a) {
    const f = fotosDe(a);
    if (!f) return `<div class="silueta">${SILUETA}<b>${esc(a.n)}</b><small>Foto próximamente</small></div>`;
    if (!f.vistas.includes(vista)) vista = f.vistas[0];
    return `<div class="ar-lienzo" id="ar-lienzo"><img class="ar-foto" id="ar-foto" src="${urlFoto(a, vista)}" ${srcset(a, vista) ? `srcset="${srcset(a, vista)}" sizes="(max-width: 760px) 92vw, 760px"` : ''} alt="${esc(a.n)} · ${esc((VISTAS[vista] || vista).replace(/^\S+\s/, ''))}" decoding="async" fetchpriority="high" draggable="false" style="transform:translate(${Z.x}px, ${Z.y}px) scale(${Z.escala})"></div>`;
  }
  function htmlVistas(a) {
    const f = fotosDe(a);
    if (!f) return '';
    return `<div class="ar-vistas" role="group" aria-label="Perspectivas">${f.vistas.length > 1 ? f.vistas.map((v) => `<button type="button" data-vista="${esc(v)}" class="${v === vista ? 'activa' : ''}" aria-pressed="${v === vista}">${esc(VISTAS[v] || v)}</button>`).join('') : ''}
      <span class="ar-zoom"><button type="button" data-zoom="-1" aria-label="Alejar">−</button><button type="button" data-zoom="0" aria-label="Tamaño normal">⟲</button><button type="button" data-zoom="1" aria-label="Acercar">+</button></span></div>`;
  }
  /** Cambia de perspectiva con transición suave (la foto nueva se baja recién al pedirla) */
  function cambiarVista(v) {
    if (!fotosDe(arma) || v === vista) return;
    const img = $('ar-foto');
    const nueva = new Image();
    if (srcset(arma, v)) { nueva.srcset = srcset(arma, v); nueva.sizes = '(max-width: 760px) 92vw, 760px'; }
    nueva.src = urlFoto(arma, v);
    img?.classList.add('saliendo');
    const poner = () => { vista = v; Z.escala = 1; Z.x = 0; Z.y = 0; pintar(); requestAnimationFrame(() => $('ar-foto')?.classList.add('entrando')); setTimeout(() => $('ar-foto')?.classList.remove('entrando'), 400); };
    (nueva.decode ? nueva.decode() : Promise.resolve()).then(poner, poner);
  }
  const precargar = (v) => { if (fotosDe(arma)) { const i = new Image(); if (srcset(arma, v)) { i.srcset = srcset(arma, v); i.sizes = '(max-width: 760px) 92vw, 760px'; } i.src = urlFoto(arma, v); } };
  function zoomA(escala, cx = 0, cy = 0) {
    const nueva = Math.min(4, Math.max(1, escala));
    if (nueva === 1) { Z.x = 0; Z.y = 0; } else { Z.x = (Z.x - cx) * (nueva / Z.escala) + cx; Z.y = (Z.y - cy) * (nueva / Z.escala) + cy; }
    Z.escala = nueva; limitarPan(); aplicarZoom();
  }
  function limitarPan() {
    const l = $('ar-lienzo'); if (!l) return;
    const mx = (l.clientWidth * (Z.escala - 1)) / 2, my = (l.clientHeight * (Z.escala - 1)) / 2;
    Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
  }
  function aplicarZoom() {
    const img = $('ar-foto'); if (!img) return;
    img.style.transform = `translate(${Z.x}px, ${Z.y}px) scale(${Z.escala})`;
    // Con zoom, la versión de alta resolución para que no se vea borrosa
    if (Z.escala > 1.2 && img.srcset) { img.removeAttribute('srcset'); img.removeAttribute('sizes'); img.src = urlFoto(arma, vista); }
    $('ar-holo')?.classList.toggle('con-zoom', Z.escala > 1);
  }
  const esInterno = (n) => /^[a-z0-9_]+$/.test(n);

  let D = null;
  let arma = null;
  let puesto = {}; // ranura → id de accesorio
  let ranuraAbierta = null;
  let comprarArma = false;
  let verTodas = false;
  const ACC = new Map();
  // Lo que se guarda en este navegador
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const COLE = 'armeria-colecciones', COMPRADOS = 'armeria-comprados', HECHAS = 'armeria-rutas-hechas';
  let coleccion = leer(COLE, []);       // [{ id, nombre, arma, puesto, fav, fecha }]
  let comprados = leer(COMPRADOS, {});  // { idArma: [nombres ya comprados] }
  let rutasHechas = leer(HECHAS, []);   // claves de rutas completadas (para la insignia Explorador)
  let actual = null;                    // configuración de la colección que estás editando
  const guardado = leer(GUARDA, {});    // formato viejo (una por arma): se pasa a la colección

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
  // 🛠️ Arma crafteada: la calidad de los materiales (0–1000) cambia daño, cadencia y retroceso (datos/calidad.json)
  // Qué se craftea sale de los planos de la 5.0 (datos/calidad.json), no del dato viejo de la Wiki. Algunas armas
  // solo se craftean en ciertos colores; los accesorios se craftean pero su calidad no cambia números en el juego.
  // calidad = null (no fabricada) o una lista con la calidad de cada material del plano.
  let CAL = {}, MAT = {}, PLANO = new Set(), calidad = null;
  const nb = (t) => String(t || '').replace(/\s+/g, ' ').trim(); // la Wiki trae espacios raros (Arrowhead "Pathfinder")
  const colores = (n) => { n = nb(n); return [...PLANO].filter((k) => k !== n && k.startsWith(`${n} `)).map((k) => k.slice(n.length + 1)); };
  const planoNombre = (n) => { n = nb(n); return CAL[n] ? n : colores(n).map((c) => `${n} ${c}`).find((k) => CAL[k]) || null; };
  const planoDe = (a) => (planoNombre(a.n) ? CAL[planoNombre(a.n)] : null);
  const seCraftea = (n) => PLANO.has(nb(n)) || colores(n).length > 0;
  const listaColores = (l, max = 3) => l.slice(0, max).map((c) => `«${esc(c)}»`).join(', ') + (l.length > max ? ` y ${l.length - max} más` : '');
  /** '📐 se craftea' · '📐 se craftea solo en «A»' · '' */
  const craftea = (n) => (PLANO.has(nb(n)) ? '📐 se craftea' : colores(n).length ? `📐 se craftea solo en ${listaColores(colores(n))}` : '');
  const MEJORA = { weapon_damage: 'el daño', weapon_firerate: 'la cadencia', weapon_recoil_kick: 'el retroceso', weapon_recoil_handling: 'el control', weapon_recoil_smoothness: 'la suavidad' };
  /** Las ranuras de material del plano con lo que mejora cada una */
  const ranurasDe = (a) => { const k = planoNombre(a.n); return (MAT[k] || []).map(([ranura, mat], i) => ({ i, ranura, mat, mejora: [...new Set((CAL[k] || []).filter((e) => (e[5] ?? 0) === i).map((e) => MEJORA[e[0]] || e[0]))] })); };
  const calDe = (i) => [].concat(calidad ?? 500)[i] ?? [].concat(calidad ?? 500)[0];
  function conCalidad(a) {
    const st = { ...a.st };
    if (calidad == null || !planoDe(a)) return { st, mc: {} };
    const mc = Ignis.multCalidad(planoDe(a), calidad);
    if (st.dano != null && mc.weapon_damage) st.dano *= mc.weapon_damage;
    if (st.rpm != null && mc.weapon_firerate) st.rpm *= mc.weapon_firerate;
    if (st.dps != null) st.dps *= (mc.weapon_damage || 1) * (mc.weapon_firerate || 1);
    return { st, mc };
  }
  function conAccesorios(a) {
    const { st, mc } = conCalidad(a);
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
    if (mc.weapon_recoil_kick) efectos.unshift(['🛠️', `Retroceso por la calidad ${pct(mc.weapon_recoil_kick)}`, mc.weapon_recoil_kick < 1 ? 1 : -1]);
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
    const cr = calidad != null && planoDe(a) ? conCalidad(a).st : null;
    const filas = STATS.map(([k, t, unidad, menos]) => {
      const b = a.st[k], e = st[k];
      if (b == null) return `<div class="ar-stat"><h4>${t}</h4><p class="ar-aviso">Sin dato</p></div>`;
      const ancho = (v) => Math.max(3, Math.min(100, (v / maxDe(a, k)) * 100));
      const dif = b ? (e - b) / b : 0;
      const cambio = Math.abs(dif) < 0.005 ? '' : `<span class="ar-cambio ${(dif < 0) === Boolean(menos) ? 'mejor' : 'peor'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif) * 100, 0)} %</span>`;
      const fmt = (v) => num(v, v < 10 ? 2 : v < 100 ? 1 : 0);
      return `<div class="ar-stat"><h4>${t} <small>${unidad}</small></h4>
        <div class="ar-barra base" title="Base (de tienda)"><span><i style="width:${ancho(b)}%"></i></span>${fmt(b)}</div>
        ${cr && Math.abs(cr[k] - b) > 1e-9 ? `<div class="ar-barra craft" title="Crafteada, sin accesorios"><span><i style="width:${ancho(cr[k])}%"></i></span>${fmt(cr[k])}</div>` : ''}
        <div class="ar-barra eq" title="Final: ${cr ? 'crafteada y ' : ''}con tus accesorios"><span><i style="width:${ancho(e)}%"></i></span>${fmt(e)} ${cambio}</div></div>`;
    }).join('');
    return `<section class="ar-stats" aria-label="Estadísticas">
      <div class="ar-stats-cab"><h3>📊 Estadísticas <small class="ar-aviso" style="text-transform:none;letter-spacing:0">· las barras comparan con armas del mismo tipo</small></h3><div class="ar-leyenda"><span><i style="background:#d9c3ae"></i>Base</span>${calidad != null && planoDe(a) ? '<span><i style="background:#f08a3c"></i>Crafteada</span>' : ''}<span><i style="background:var(--aire)"></i>Final${calidad != null && planoDe(a) ? '' : ' (con tus accesorios)'}</span></div></div>
      ${planoDe(a) ? `<div class="ar-craft"><label><input type="checkbox" id="ar-craft" ${calidad != null ? 'checked' : ''}> 🛠️ <b>La fabriqué (crafteada)</b>${!PLANO.has(nb(a.n)) ? ` <small>(${craftea(a.n).replace('📐 ', '')})</small>` : ''}</label>${calidad != null ? `${ranurasDe(a).length > 1 ? `<label class="ar-cal ar-cal-fila"><span>Todos a la vez</span><input type="range" id="ar-cal" min="0" max="1000" step="10" value="${Math.round([].concat(calidad).reduce((x, y) => x + y, 0) / [].concat(calidad).length)}"></label>` : ''}${ranurasDe(a).map((r) => `<label class="ar-cal ar-cal-fila"><span><b>${esc(r.mat || r.ranura)}</b> <small>${esc(r.ranura)}${r.mejora.length ? ` · ${esc(r.mejora.join(', '))}` : ''}</small></span><input type="range" data-arran="${r.i}" min="0" max="1000" step="10" value="${calDe(r.i)}"><b data-arranv="${r.i}">${num(calDe(r.i))}</b></label>`).join('')}<span class="ar-aviso">Elige la calidad de cada material (0 a 1000). Con 500 queda igual que la de tienda; con 1000, lo máximo del plano.</span>` : '<span class="ar-aviso">Se puede fabricar con su plano: marca la casilla y elige la calidad de cada material para ver cuánto mejora.</span>'}</div>` : ''}
      <div class="ar-rejilla">${filas}</div>
      ${efectos.length ? `<div class="ar-efectos">${efectos.map(([e, t, s]) => `<span class="chip ${s > 0 ? 'bien' : s < 0 ? 'mal' : ''}">${e} ${esc(t)}</span>`).join('')}</div>` : '<div class="ar-efectos"><span class="ar-aviso">Pon accesorios para ver qué cambian: aumento, retroceso, ruido, destello…</span></div>'}
    </section>`;
  }

  // ---------- Ruta de compras ----------
  function rutaDe(a) {
    const cosas = [];
    if (comprarArma) cosas.push({ n: a.n, x: a, tienda: barato(a), craft: seCraftea(a.n) });
    for (const [r] of RANURAS) {
      const x = ACC.get(puesto[r]);
      if (!x || deFabrica(a, r)?.id === x.id) continue; // lo de fábrica ya viene con el arma
      cosas.push({ n: bonito(x.n), x, tienda: barato(x), craft: seCraftea(x.n) });
    }
    if (modoRuta() === 'viajes') elegirMenosViajes(cosas);
    const porLugar = new Map();
    const sin = [];
    for (const c of cosas) {
      if (!c.tienda) { sin.push(c); continue; }
      const k = `${c.tienda.l}|${c.tienda.s}`;
      const g = porLugar.get(k) || { l: c.tienda.l, s: c.tienda.s, cosas: [], total: 0 };
      g.cosas.push(c); g.total += c.tienda.p; porLugar.set(k, g);
    }
    const pasos = [...porLugar.values()].sort((x, y) => x.s.localeCompare(y.s) || y.cosas.length - x.cosas.length);
    const ya = new Set(comprados[a.id] || []);
    const conTienda = cosas.filter((c) => c.tienda);
    const pendiente = conTienda.filter((c) => !ya.has(c.n));
    return { cosas, pasos, sin, ya, total: conTienda.reduce((t, c) => t + c.tienda.p, 0), falta: pendiente.reduce((t, c) => t + c.tienda.p, 0), pendientes: pendiente.length, clave: `${a.id}|${Object.values(puesto).sort().join(',')}` };
  }
  const modoRuta = () => leer('armeria-modo-ruta', 'barato');
  const lugarDe = (t) => `${t.l}|${t.s}`;
  /** Elige la tienda de cada cosa para visitar los menos lugares posibles (y, si empatan, gastar menos) */
  function elegirMenosViajes(cosas) {
    const con = cosas.filter((c) => c.tienda && c.x?.tiendas?.length);
    if (!con.length) return;
    let mejor = null;
    const prueba = (i, elegidas) => {
      if (i === con.length) {
        const lugares = new Set(elegidas.map(lugarDe)).size, precio = elegidas.reduce((t, x) => t + x.p, 0);
        if (!mejor || lugares < mejor.lugares || (lugares === mejor.lugares && precio < mejor.precio)) mejor = { lugares, precio, elegidas: [...elegidas] };
        return;
      }
      for (const t of con[i].x.tiendas) { elegidas.push(t); prueba(i + 1, elegidas); elegidas.pop(); }
    };
    prueba(0, []);
    con.forEach((c, i) => { c.tienda = mejor.elegidas[i]; });
  }
  function resumenRuta(a) {
    const r = rutaDe(a);
    return `<section class="ar-ruta"><h3>🗺️ Ruta de compras</h3>
      ${r.cosas.length ? `<p><b>${r.pasos.length}</b> parada${r.pasos.length === 1 ? '' : 's'} · <span class="ar-precio">${num(r.falta)} aUEC</span> por comprar${r.sin.length ? ` · ${r.sin.length} no se vende${r.sin.length === 1 ? '' : 'n'} en tiendas` : ''}</p>`
        : '<p class="ar-aviso">Lo que trae de fábrica no se compra aparte. Pon un accesorio nuevo y aquí sale dónde comprarlo.</p>'}
      <label class="ar-aviso" style="display:inline-flex;gap:.4rem;align-items:center;min-height:44px;cursor:pointer"><input type="checkbox" data-con-arma ${comprarArma ? 'checked' : ''}> También comprar el arma</label>
      <p><button type="button" class="boton secundario chico" data-ir="ruta">Ver la ruta completa →</button></p></section>`;
  }
  function pintarTabRuta() {
    const caja = $('ar-tab-ruta');
    if (!caja || !arma) return;
    const a = arma, r = rutaDe(a), ocultar = Boolean(leer('armeria-ocultar', false));
    const fila = (c) => `<label class="ar-parada-cosa${r.ya.has(c.n) ? ' hecha' : ''}${ocultar && r.ya.has(c.n) ? ' oculto' : ''}"><input type="checkbox" data-comprado="${esc(c.n)}" ${r.ya.has(c.n) ? 'checked' : ''}>
        <span>${esc(c.tienda.t)} <span class="sep">/</span> ${esc(c.n)}</span><b>${num(c.tienda.p)} aUEC</b></label>`;
    caja.innerHTML = `<div class="ar-dos">
      <section class="tarjeta ar-itinerario"><h2>Itinerario de compra</h2><p class="ar-aviso">${esc(a.n)} <span class="sep">/</span> ${r.pasos.length} parada${r.pasos.length === 1 ? '' : 's'}${actual ? ` <span class="sep">/</span> ${esc(coleccion.find((c) => c.id === actual)?.nombre || '')}` : ''}</p>
        ${r.pasos.length ? r.pasos.map((g, i) => `<div class="ar-parada"><span class="num">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(g.l || 'Tienda')}${g.s ? ` · ${esc(g.s)}` : ''}</h3>${g.cosas.map(fila).join('')}</div></div>`).join('')
          : '<p class="ar-aviso">No hay nada que comprar: pon accesorios en el Configurador (lo de fábrica ya viene con el arma).</p>'}
        ${r.sin.map((c) => `<div class="ar-parada sin"><span class="num">?</span><div><h3>${esc(c.n)}</h3><p class="ar-aviso">No se vende en tiendas según UEX${c.craft ? ' · 📐 se craftea: búscalo en <a href="crafteo.html#blueprints">Crafteo</a>' : ': puede salir de misiones, botín o eventos'}.</p></div></div>`).join('')}
        <p class="ar-aviso">${modoRuta() === 'viajes' ? 'Junta las compras en los menos lugares posibles' : 'Es la tienda más barata de cada cosa'}, según los precios de UEX (pueden cambiar en el juego). Marca lo que vayas comprando.</p>
      </section>
      <aside class="tarjeta ar-porcomprar"><p class="ar-mini">Por comprar</p><p class="ar-grande">${num(r.falta)} aUEC</p>
        <p>${r.pendientes} cosa${r.pendientes === 1 ? '' : 's'} pendiente${r.pendientes === 1 ? '' : 's'}${r.total !== r.falta ? ` · de ${num(r.total)} aUEC` : ''}</p>
        <div class="ar-modo" role="radiogroup" aria-label="Cómo armar la ruta">
          <label><input type="radio" name="ar-modo" value="barato" ${modoRuta() === 'barato' ? 'checked' : ''}> 💰 Más barato</label>
          <label><input type="radio" name="ar-modo" value="viajes" ${modoRuta() === 'viajes' ? 'checked' : ''}> 🚀 Menos viajes</label>
        </div>
        <label class="ar-marca"><input type="checkbox" id="ar-ocultar" ${ocultar ? 'checked' : ''}> Ocultar comprados</label>
        <label class="ar-marca"><input type="checkbox" data-con-arma ${comprarArma ? 'checked' : ''}> También comprar el arma</label>
        <button type="button" class="boton" id="ar-copiar-ruta" ${r.cosas.length ? '' : 'disabled'}>📋 Copiar ruta</button>
        <span class="ar-aviso" id="ar-copiado"></span>
        ${r.cosas.length && !r.pendientes && r.pasos.length ? '<p class="ar-listo">🎉 ¡Ruta completa!</p>' : ''}
      </aside></div>`;
  }
  function textoRuta() {
    const r = rutaDe(arma);
    return [`🔫 ${arma.n} — Ruta de compras (Armería Ignis)`, ...r.pasos.map((g, i) => `${i + 1}. ${g.l}${g.s ? ` (${g.s})` : ''}: ${g.cosas.map((c) => `${c.n} · ${num(c.tienda.p)} aUEC en ${c.tienda.t}`).join('; ')}`),
      ...r.sin.map((c) => `• ${c.n}: no se vende en tiendas`), `Total: ${num(r.total)} aUEC`].join('\n');
  }
  function marcarComprado(nombre, si) {
    const lista = new Set(comprados[arma.id] || []);
    if (si) lista.add(nombre); else lista.delete(nombre);
    comprados[arma.id] = [...lista]; escribir(COMPRADOS, comprados);
    const r = rutaDe(arma);
    if (r.cosas.length && r.pasos.length && !r.pendientes && !rutasHechas.includes(r.clave)) { rutasHechas.push(r.clave); escribir(HECHAS, rutasHechas); }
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
      <span><b>${nombre} <span class="tam">${etiquetaRanura(a, r)}</span></b><small>${x ? `${esc(bonito(x.n))}${fab ? ' · de fábrica' : ''}` : 'Vacía · toca para elegir'}</small></span></button>`;
  }
  function pintar() {
    const a = arma;
    document.title = `${a.n} · Armería Ignis · Caballeros Ignis`;
    $('ar-tarjeta').innerHTML = `
      <div class="ar-cab"><div><h2>${esc(a.n)}</h2><p>${esc(a.fab)} · ${esc(tipoDe(a))} · ${esc(CLASE[a.clase] || a.clase || '—')}${craftea(a.n) ? ` · ${craftea(a.n)}` : ''}</p></div>
        <div class="ar-tam">Tamaño <b>${esc(TAM[a.tam] || a.tam)}</b></div></div>
      <div class="ar-banco">
        <div class="ar-lado ar-izq">${RANURAS.filter((x) => x[2] === 'izq').map((x) => botonRanura(a, x)).join('')}</div>
        <div class="ar-escena">
          <div class="ar-holo${holoVivo() ? ' vivo' : ''}" id="ar-holo">
            ${htmlFoto(a)}
            <div class="particulas" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
            <div class="escaneo"></div><div class="brillo"></div>
            <span class="credito">${creditoFoto(a)}Made By The Community · © Cloud Imperium / RSI</span>
          </div>
          <div class="ar-base"></div>
          ${htmlVistas(a)}
          <div class="ar-interruptor"><label><input type="checkbox" id="ar-vivo" ${holoVivo() ? 'checked' : ''}> 💠 Vista holográfica</label><small class="ar-aviso ar-atajos">🖱️ Rueda sobre la foto: acercar · <kbd>Shift</kbd> + rueda sobre una ranura: cambiar de accesorio</small></div>
        </div>
        <div class="ar-lado ar-der">${RANURAS.filter((x) => x[2] === 'der').map((x) => botonRanura(a, x)).join('')}</div>
      </div>
      ${pintarStats(a)}
      <div class="ar-pie">${resumenRuta(a)}
        <div class="ar-botones">
          ${cfgActual() ? `<button type="button" class="boton" id="ar-guardar">💾 Guardar cambios en «${esc(cfgActual().nombre)}»</button><button type="button" class="boton secundario" id="ar-guardar-nueva">➕ Guardar como nueva</button>`
            : '<button type="button" class="boton" id="ar-guardar-nueva">💾 Guardar en mi colección</button>'}
          <button type="button" class="boton secundario" id="ar-restaurar">↺ Como viene de fábrica</button>
          <span class="ar-aviso" id="ar-guardado"></span>
        </div>
      </div>
      <div class="ar-barra-movil"><span>🗺️ Por comprar: <b>${num(rutaDe(a).falta)} aUEC</b></span><button type="button" class="boton secundario chico" data-ir="ruta">Ver ruta</button></div>`;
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
            md.balas ? `<span class="chip">🔋 ${md.balas} balas</span>` : '', fab?.id === x.id ? '<span class="chip bien">De fábrica</span>' : '', craftea(x.n) ? `<span class="chip" title="Tiene plano en la 5.0. En los accesorios, la calidad de los materiales no cambia sus números en el juego.">${craftea(x.n).replace('📐 se', '📐 Se')}</span>` : ''].join('');
          const yaPuesto = puesto[r] === x.id;
          return `<div class="ar-acc${yaPuesto ? ' puesto' : ''}"><div class="ico">${ICONO[r]}</div>
            <div><b>${esc(bonito(x.n))}</b><div class="chips">${chips}</div>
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
    if (!h || !holoVivo() || Z.escala > 1) return;
    const r = h.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) - 0.5, y = ((e.clientY - r.top) / r.height) - 0.5;
    if (Math.abs(x) > 0.8 || Math.abs(y) > 0.8) return enderezar();
    h.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
    h.style.setProperty('--brillo', `${x * 60}%`);
    h.style.setProperty('--sx', `${(-x * 22).toFixed(1)}px`); h.style.setProperty('--sy', `${(12 - y * 14).toFixed(1)}px`);
  }
  function enderezar() { const h = $('ar-holo'); if (h) { h.style.transform = ''; for (const k of ['--brillo', '--sx', '--sy']) h.style.removeProperty(k); } }

  // ---------- Elegir arma ----------
  const cfgActual = () => coleccion.find((c) => c.id === actual) || null;
  /** Abre un arma: lo de fábrica, y encima la configuración que le pases ({ ranura: id | null }) */
  function elegir(a, cfg = null, idColeccion = null) {
    if (arma !== a) { vista = null; Z.escala = 1; Z.x = 0; Z.y = 0; calidad = null; }
    arma = a;
    actual = idColeccion;
    puesto = {};
    for (const [r] of RANURAS) { const f = deFabrica(a, r); if (f) puesto[r] = f.id; }
    if (cfg) for (const [r, id] of Object.entries(cfg)) { if (id === null) delete puesto[r]; else if (compatibles(a, r).some((x) => x.id === id)) puesto[r] = id; }
    history.replaceState(null, '', `?arma=${encodeURIComponent(a.n)}${location.hash}`);
    pintar();
    pintarResultados();
  }
  const cfgDePuesto = () => Object.fromEntries(RANURAS.filter(([r]) => arma.ranuras[r]).map(([r]) => [r, puesto[r] ?? null]));
  function guardarComo(nueva) {
    if (!nueva && cfgActual()) {
      Object.assign(cfgActual(), { puesto: cfgDePuesto(), fecha: Date.now() });
    } else {
      const corto = arma.n.replace(/ (Sniper Rifle|Rifle|Pistol|Shotgun|SMG|LMG)$/, '');
      const nombre = (prompt('¿Cómo se llama esta configuración?', `Mi ${corto}`) || '').trim().slice(0, 40);
      if (!nombre) return;
      actual = `c${Date.now().toString(36)}`;
      coleccion.unshift({ id: actual, nombre, arma: arma.id, puesto: cfgDePuesto(), fav: false, fecha: Date.now() });
    }
    const ok = escribir(COLE, coleccion);
    pintar();
    $('ar-guardado').textContent = ok ? `✅ Guardada en tu colección (${coleccion.length}).` : 'No se pudo guardar en este navegador.';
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

  // ---------- Colección ----------
  const ocupadas = (a, cfg) => RANURAS.filter(([r]) => a.ranuras[r] && cfg[r]).length;
  const total = (a) => RANURAS.filter(([r]) => a.ranuras[r]).length;
  function pintarColeccion() {
    const caja = $('ar-tab-coleccion');
    if (!caja) return;
    const q = norm($('ar-q-cole')?.value || ''), t = $('ar-tipo-cole')?.value || '';
    const tipos = [...new Set(coleccion.map((c) => D.armas.find((a) => a.id === c.arma)?.tipo).filter(Boolean))];
    const lista = coleccion.map((c) => ({ c, a: D.armas.find((x) => x.id === c.arma) })).filter(({ c, a }) => a && (!t || a.tipo === t) && (!q || norm(`${c.nombre} ${a.n}`).includes(q)))
      .sort((x, y) => (y.c.fav - x.c.fav) || (y.c.fecha - x.c.fecha));
    const cab = caja.querySelector('.ar-cole-cab');
    if (!cab) caja.innerHTML = `<div class="ar-cole-cab"><h2>Mis configuraciones</h2><div class="ar-cole-filtros"><input type="search" id="ar-q-cole" placeholder="🔎 Buscar en tu colección" aria-label="Buscar en tu colección"><select id="ar-tipo-cole" aria-label="Tipo de arma"><option value="">Todos los tipos</option></select></div></div><div id="ar-cole-lista"></div>`;
    const sel = $('ar-tipo-cole');
    if (sel.options.length !== tipos.length + 1) sel.innerHTML = '<option value="">Todos los tipos</option>' + tipos.map((x) => `<option value="${esc(x)}">${esc(TIPO[x] || x)}</option>`).join('');
    $('ar-cole-lista').innerHTML = !coleccion.length
      ? '<div class="vacio"><div class="emoji">🗂️</div>Todavía no guardas ninguna configuración.<br>En el <b>Configurador</b> arma tu arma y pulsa <b>💾 Guardar en mi colección</b>.</div>'
      : lista.length ? `<div class="ar-cole">${lista.map(({ c, a }) => `<article class="tarjeta ar-cfg${c.id === actual ? ' abierta' : ''}">
          <div class="ar-cfg-cab"><span class="ico">${ICONO.mira}</span><button type="button" class="ar-estrella${c.fav ? ' si' : ''}" data-fav="${esc(c.id)}" aria-label="${c.fav ? 'Quitar de favoritas' : 'Marcar como favorita'}">${c.fav ? '★' : '☆'}</button></div>
          <h3>${esc(c.nombre)}</h3><p>${esc(a.n)}</p><p class="ar-aviso">${ocupadas(a, c.puesto)} de ${total(a)} ranuras ocupadas</p>
          <div class="ar-cfg-botones"><button type="button" class="boton secundario chico" data-abrir="${esc(c.id)}">Abrir configuración →</button><button type="button" class="boton secundario chico" data-borrar="${esc(c.id)}" aria-label="Borrar ${esc(c.nombre)}">🗑️</button></div>
        </article>`).join('')}</div>` : '<div class="vacio">Nada con esa búsqueda.</div>';
  }

  // ---------- Insignias (se ganan de verdad, con lo que guardas en este navegador) ----------
  // Diseño del dueño (insignias-ignis.zip): dos PNG superpuestos, gris (bloqueada) y oro (desbloqueada)
  const ESCUDO = (archivo, nueva) => `<div class="ins-escudo${nueva ? ' desbloqueo' : ''}"><img class="gris" src="img/insignias/${archivo}-bloqueada.webp" alt="" width="128" height="128" loading="lazy"><img class="oro" src="img/insignias/${archivo}.webp" alt="" width="128" height="128" loading="lazy">${nueva ? '<span class="chispas">' + '<i></i>'.repeat(6) + '</span>' : ''}</div>`;
  const INS_VISTAS = 'armeria-insignias-vistas';
  const INSIGNIAS = [
    ['Primer arsenal', 'Guarda tu primera configuración.', () => [Math.min(coleccion.length, 1), 1, 'guardada'], 'primer-arsenal'],
    ['Arma completa', 'Llena todas las ranuras de un arma.', () => [coleccion.some((c) => { const a = D.armas.find((x) => x.id === c.arma); return a && ocupadas(a, c.puesto) === total(a) && total(a) >= 3; }) ? 1 : 0, 1, ''], 'arma-completa'],
    ['Explorador', 'Completa tres rutas de compras.', () => [Math.min(rutasHechas.length, 3), 3, 'rutas'], 'explorador'],
    ['Coleccionista', 'Guarda diez configuraciones.', () => [Math.min(coleccion.length, 10), 10, 'guardadas'], 'coleccionista'],
  ];
  function pintarInsignias() {
    const caja = $('ar-tab-insignias');
    if (!caja) return;
    const vistas = new Set(leer(INS_VISTAS, []));
    const datos = INSIGNIAS.map(([n, d, f, archivo]) => { const [hecho, meta, unidad] = f(); return { n, d, hecho, meta, unidad, archivo, ok: hecho >= meta }; });
    // La animación de desbloqueo sale una sola vez: la primera vez que ves la insignia ganada
    const nuevas = datos.filter((x) => x.ok && !vistas.has(x.archivo));
    if (nuevas.length) { nuevas.forEach((x) => vistas.add(x.archivo)); escribir(INS_VISTAS, [...vistas]); }
    caja.innerHTML = `<div class="ar-cole-cab"><h2>Progreso de la Orden</h2><span class="ar-cuenta">${datos.filter((x) => x.ok).length} de ${datos.length} desbloqueadas</span></div>
      <div class="ar-cole">${datos.map((x) => `<article class="tarjeta ar-insignia${x.ok ? ' si' : ''}">${ESCUDO(x.archivo, nuevas.includes(x))}<h3>${esc(x.n)}</h3><p>${esc(x.d)}</p>
        <p class="ar-cuenta">${x.ok ? '✅ Desbloqueada' : `${x.hecho} de ${x.meta}${x.unidad ? ` ${x.unidad}` : ''}`}</p></article>`).join('')}</div>
      <p class="nota">Tu progreso se guarda en este navegador.</p>`;
  }

  // ---------- Compartir ----------
  const opcion = (id, def) => { const el = $(id); return el ? el.checked : def; };
  function pintarCompartir() {
    const caja = $('ar-tab-compartir');
    if (!caja) return;
    if (!caja.querySelector('#ar-tarjeta-compartir')) {
      caja.innerHTML = `<div class="ar-dos"><div id="ar-tarjeta-compartir"></div>
        <aside class="tarjeta ar-porcomprar"><h2>Compartir en Discord</h2><p class="ar-aviso">Elige qué incluir en la tarjeta.</p>
          <label class="ar-campo">Nombre de piloto<input type="text" id="ar-piloto" maxlength="32" placeholder="Tu nombre en el juego" value="${esc(leer('armeria-piloto', ''))}"></label>
          <label class="ar-marca"><input type="checkbox" id="ar-c-piloto" checked> Nombre de piloto</label>
          <label class="ar-marca"><input type="checkbox" id="ar-c-costo" checked> Costo de accesorios</label>
          <label class="ar-marca"><input type="checkbox" id="ar-c-stats"> Estadísticas</label>
          <button type="button" class="boton" id="ar-png">⬇️ Descargar PNG</button>
          <button type="button" class="boton secundario" id="ar-enlace">🔗 Copiar enlace</button>
          <span class="ar-aviso" id="ar-compartido"></span></aside></div>`;
    }
    pintarTarjetaCompartir();
  }
  function datosTarjeta() {
    const a = arma, r = rutaDe(a), cfg = cfgActual();
    const { st } = conAccesorios(a);
    return {
      titulo: cfg ? cfg.nombre : a.n, arma: cfg ? a.n : `${tipoDe(a)} · ${a.fab}`, piloto: opcion('ar-c-piloto', true) ? ($('ar-piloto')?.value.trim() || '') : '',
      ranuras: RANURAS.filter(([k]) => a.ranuras[k]).map(([k, n]) => [k, `${n} · ${etiquetaRanura(a, k)}`, ACC.get(puesto[k]) ? bonito(ACC.get(puesto[k]).n) : 'Vacante']),
      costo: opcion('ar-c-costo', true) ? `${num(r.total)} aUEC` : '', paradas: r.pasos.length,
      stats: opcion('ar-c-stats', false) ? [['Daño', num(st.dano, 1)], ['Cadencia', `${num(st.rpm)} /min`], ['Alcance', `${num(st.alcance)} m`], ['Cargador', num(st.cargador)]] : [],
    };
  }
  function pintarTarjetaCompartir() {
    const caja = $('ar-tarjeta-compartir');
    if (!caja) return;
    const t = datosTarjeta();
    caja.innerHTML = `<article class="ar-share"><div class="ar-share-cab"><p class="ar-mini">Caballeros Ignis</p><h2>${esc(t.titulo)}</h2><p>${t.piloto ? `${esc(t.piloto)} <span class="sep">/</span> ` : ''}${esc(t.arma)}</p></div>
      <div class="ar-share-ranuras">${t.ranuras.map(([k, n, v]) => `<div><span class="ico">${ICONO[k]}</span><span><b>${esc(n)}</b><small>${esc(v)}</small></span></div>`).join('')}</div>
      ${t.stats.length ? `<div class="ar-share-stats">${t.stats.map(([k, v]) => `<span><small>${k}</small><b>${esc(v)}</b></span>`).join('')}</div>` : ''}
      <div class="ar-share-pie"><b>${esc(t.costo)}</b><span>Armería Ignis${t.paradas ? ` <span class="sep">/</span> ${t.paradas} parada${t.paradas === 1 ? '' : 's'}` : ''}</span></div></article>`;
  }
  function enlaceCompartir() {
    const ids = RANURAS.map(([r]) => puesto[r]).filter(Boolean);
    return `${location.origin}${location.pathname}?arma=${encodeURIComponent(arma.n)}&acc=${ids.join(',')}`;
  }
  const cargarImg = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  async function descargarPng() {
    const t = datosTarjeta();
    const W = 1200, H = t.stats.length ? 760 : 630, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const fuente = (peso, tam) => `${peso} ${tam}px system-ui, "Segoe UI", Roboto, sans-serif`;
    g.fillStyle = '#120e0b'; g.fillRect(0, 0, W, H);
    try {
      const fondo = await cargarImg('img/banners/armeria-1.webp');
      g.drawImage(fondo, 0, 0, fondo.width, fondo.width * (230 / W), 0, 0, W, 230);
    } catch {}
    const deg = g.createLinearGradient(0, 0, W * 0.7, 0); deg.addColorStop(0, 'rgba(13,11,10,.95)'); deg.addColorStop(1, 'rgba(13,11,10,0)');
    g.fillStyle = deg; g.fillRect(0, 0, W, 230);
    g.strokeStyle = '#e67e22'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
    g.fillStyle = '#e67e22'; g.font = fuente(700, 20); g.fillText('C A B A L L E R O S   I G N I S', 50, 70);
    g.fillStyle = '#f3ece6'; g.font = fuente(800, 58); g.fillText(t.titulo.slice(0, 32), 50, 140);
    g.fillStyle = '#cdbfb2'; g.font = fuente(500, 26); g.fillText(`${t.piloto ? `${t.piloto}  /  ` : ''}${t.arma}`.slice(0, 70), 50, 185);
    const ico = {};
    for (const [k] of RANURAS) ico[k] = await cargarImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ICONO[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ').replace(/currentColor/g, '#7fd1c7'))}`).catch(() => null);
    t.ranuras.forEach(([k, n, v], i) => {
      const x = 50 + (i % 2) * 560, y = 260 + Math.floor(i / 2) * 120;
      g.strokeStyle = 'rgba(127,209,199,.6)'; g.lineWidth = 2; g.strokeRect(x, y, 72, 72);
      if (ico[k]) g.drawImage(ico[k], x + 12, y + 12, 48, 48);
      g.fillStyle = '#f3ece6'; g.font = fuente(700, 26); g.fillText(n, x + 92, y + 32);
      g.fillStyle = '#cdbfb2'; g.font = fuente(400, 22); g.fillText(v.slice(0, 34), x + 92, y + 64);
    });
    let y = 520;
    if (t.stats.length) {
      t.stats.forEach(([k, v], i) => { const x = 50 + i * 280; g.fillStyle = '#cdbfb2'; g.font = fuente(400, 20); g.fillText(k, x, y + 10); g.fillStyle = '#7fd1c7'; g.font = fuente(700, 30); g.fillText(v, x, y + 48); });
      y += 110;
    }
    g.strokeStyle = 'rgba(230,126,34,.35)'; g.beginPath(); g.moveTo(50, y); g.lineTo(W - 50, y); g.stroke();
    g.fillStyle = '#e67e22'; g.font = fuente(800, 30); if (t.costo) g.fillText(t.costo, 50, y + 55);
    g.fillStyle = '#7fd1c7'; g.font = fuente(700, 24); g.textAlign = 'right'; g.fillText(`Armería Ignis${t.paradas ? `  /  ${t.paradas} parada${t.paradas === 1 ? '' : 's'}` : ''}`, W - 50, y + 55);
    g.fillStyle = '#9f8f82'; g.font = fuente(400, 15); g.fillText('Made By The Community · fan site no oficial · Star Citizen © Cloud Imperium', W - 50, H - 22); g.textAlign = 'left';
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = `armeria-ignis-${norm(t.titulo).replace(/[^a-z0-9]+/g, '-')}.png`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      $('ar-compartido').textContent = '✅ Tarjeta descargada: súbela a Discord.';
    }, 'image/png');
  }

  // ---------- Pestañas ----------
  function pintarPestana(id) {
    if (!D) return;
    if (id === 'ruta') pintarTabRuta();
    if (id === 'coleccion') pintarColeccion();
    if (id === 'insignias') pintarInsignias();
    if (id === 'compartir') pintarCompartir();
  }
  const ir = Ignis.pestanas(pintarPestana);

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-ranura]');
    if (r) return abrirPanel(r.dataset.ranura);
    const b = e.target.closest('[data-arma]');
    if (b) return elegir(D.armas.find((a) => a.id === b.dataset.arma));
    if (e.target.id === 'ar-fondo') return cerrarPanel();
    if (e.target.id === 'ar-ver-todas') { verTodas = true; return pintarResultados(); }
    if (e.target.id === 'ar-guardar') return guardarComo(false);
    if (e.target.id === 'ar-guardar-nueva') return guardarComo(true);
    if (e.target.id === 'ar-restaurar') return elegir(arma, null, actual);
    const irA = e.target.closest('[data-ir]');
    if (irA) { ir(irA.dataset.ir); scrollTo({ top: document.querySelector('.ar-tabs').offsetTop - 90, behavior: 'smooth' }); return; }
    if (e.target.id === 'ar-copiar-ruta') {
      const t = textoRuta();
      navigator.clipboard?.writeText(t).then(() => { $('ar-copiado').textContent = '✅ Copiada: pégala en Discord.'; }, () => prompt('Copia la ruta:', t));
      return;
    }
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) { const c = coleccion.find((x) => x.id === abrir.dataset.abrir); const a = c && D.armas.find((x) => x.id === c.arma); if (a) { elegir(a, c.puesto, c.id); ir('configurador'); } return; }
    const fav = e.target.closest('[data-fav]');
    if (fav) { const c = coleccion.find((x) => x.id === fav.dataset.fav); if (c) { c.fav = !c.fav; escribir(COLE, coleccion); pintarColeccion(); } return; }
    const borrar = e.target.closest('[data-borrar]');
    if (borrar) { const c = coleccion.find((x) => x.id === borrar.dataset.borrar); if (c && confirm(`¿Borrar «${c.nombre}» de tu colección?`)) { coleccion = coleccion.filter((x) => x !== c); if (actual === c.id) actual = null; escribir(COLE, coleccion); pintarColeccion(); } return; }
    if (e.target.id === 'ar-png') return descargarPng();
    if (e.target.id === 'ar-enlace') {
      const u = enlaceCompartir();
      navigator.clipboard?.writeText(u).then(() => { $('ar-compartido').textContent = '✅ Enlace copiado: quien lo abra verá esta misma configuración.'; }, () => prompt('Copia el enlace:', u));
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'ar-craft') { calidad = e.target.checked ? Array(Math.max(1, ranurasDe(arma).length)).fill(750) : null; pintar(); return; }
    if (e.target.dataset?.arran != null) { const l = [].concat(calidad ?? 750); const n = ranurasDe(arma).length; while (l.length < n) l.push(l[0]); l[+e.target.dataset.arran] = Number(e.target.value); calidad = l; pintar(); document.querySelector(`[data-arran="${e.target.dataset.arran}"]`)?.focus(); return; }
    if (e.target.id === 'ar-cal') { calidad = Array(Math.max(1, ranurasDe(arma).length)).fill(Number(e.target.value)); pintar(); document.getElementById('ar-cal')?.focus(); return; }
    if (e.target.id === 'ar-vivo') { localStorage.setItem('armeria-holo', e.target.checked ? '1' : '0'); enderezar(); pintar(); }
    if (e.target.dataset?.conArma !== undefined) { comprarArma = e.target.checked; pintar(); pintarTabRuta(); }
    if (e.target.dataset?.comprado !== undefined) { marcarComprado(e.target.dataset.comprado, e.target.checked); pintarTabRuta(); pintar(); }
    if (e.target.id === 'ar-ocultar') { escribir('armeria-ocultar', e.target.checked); pintarTabRuta(); }
    if (e.target.name === 'ar-modo') { escribir('armeria-modo-ruta', e.target.value); pintarTabRuta(); pintar(); }
    if (['ar-c-piloto', 'ar-c-costo', 'ar-c-stats'].includes(e.target.id)) pintarCompartir();
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'ar-q-cole' || e.target.id === 'ar-tipo-cole') pintarColeccion();
    if (e.target.id === 'ar-piloto') { escribir('armeria-piloto', e.target.value); pintarTarjetaCompartir(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ranuraAbierta) cerrarPanel(); });
  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-vista]');
    if (v) return cambiarVista(v.dataset.vista);
    const z = e.target.closest('[data-zoom]');
    if (z) { const d = Number(z.dataset.zoom); zoomA(d === 0 ? 1 : Z.escala * (d > 0 ? 1.5 : 1 / 1.5)); }
  });
  document.addEventListener('pointerover', (e) => { const v = e.target.closest?.('[data-vista]'); if (v) precargar(v.dataset.vista); });
  document.addEventListener('dblclick', (e) => {
    const l = e.target.closest?.('#ar-lienzo'); if (!l) return;
    const r = l.getBoundingClientRect();
    zoomA(Z.escala > 1 ? 1 : 2.2, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  });
  // Rueda (idea de la revisión del dueño con ChatGPT):
  // · Shift + rueda sobre una ranura (o sobre el holograma, con la última ranura usada) cambia al accesorio anterior/siguiente compatible.
  // · Sobre la foto, la rueda acerca y aleja sin Ctrl; alejada del todo, hacia abajo deja bajar la página. Ctrl/Cmd quedan para el navegador.
  let ultimaRanura = null, ultimoGiro = 0;
  document.addEventListener('wheel', (e) => {
    if (ranuraAbierta || e.metaKey || !e.deltaY && !e.deltaX) return;
    const nodo = e.target.closest?.('[data-ranura]');
    if (e.shiftKey && (nodo || e.target.closest?.('#ar-holo')) && arma) {
      const r = nodo?.dataset.ranura || ultimaRanura || RANURAS.find(([x]) => arma.ranuras?.[x])?.[0];
      if (!r || !arma.ranuras?.[r]) return;
      const lista = compatibles(arma, r);
      if (!lista.length) return;
      e.preventDefault();
      const ahora = performance.now(); if (ahora - ultimoGiro < 170) return; ultimoGiro = ahora;
      ultimaRanura = r;
      const d = (e.deltaY || e.deltaX) > 0 ? 1 : -1;
      const i = lista.findIndex((x) => x.id === puesto[r]);
      puesto[r] = lista[i < 0 ? (d > 0 ? 0 : lista.length - 1) : (i + d + lista.length) % lista.length].id;
      pintar();
      document.querySelector(`[data-ranura="${r}"]`)?.focus({ preventScroll: true });
      return;
    }
    const l = e.target.closest?.('#ar-lienzo'); if (!l || e.ctrlKey || e.shiftKey) return;
    if (Z.escala === 1 && e.deltaY > 0) return; // alejada del todo: la rueda hacia abajo baja la página
    e.preventDefault();
    const r = l.getBoundingClientRect();
    zoomA(Z.escala * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  }, { passive: false });
  // Arrastrar para mover cuando hay zoom, y pellizcar con dos dedos para acercar
  const dedos = new Map();
  let pellizco = null;
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('#ar-lienzo')) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), escala: Z.escala }; }
  });
  document.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    const antes = dedos.get(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2 && pellizco) { const [a, b] = [...dedos.values()]; zoomA(pellizco.escala * (Math.hypot(a.x - b.x, a.y - b.y) / pellizco.d)); }
    else if (Z.escala > 1) { Z.x += e.clientX - antes.x; Z.y += e.clientY - antes.y; limitarPan(); aplicarZoom(); }
  });
  const soltar = (e) => { dedos.delete(e.pointerId); if (dedos.size < 2) pellizco = null; };
  document.addEventListener('pointerup', soltar);
  document.addEventListener('pointercancel', soltar);
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') inclinar(e); });
  document.addEventListener('pointerleave', enderezar);
  // En el celular, la inclinación sigue al dedo mientras lo arrastras sobre el holograma
  document.addEventListener('touchmove', (e) => { if (e.target.closest?.('#ar-holo')) inclinar(e.touches[0]); }, { passive: true });
  document.addEventListener('touchend', enderezar);

  // Mientras arrastras la calidad solo se mueve el número; al soltar se recalcula todo
  document.addEventListener('input', (e) => {
    if (e.target.id === 'ar-cal') document.querySelectorAll('[data-arranv]').forEach((b) => { b.textContent = num(Number(e.target.value)); });
    if (e.target.dataset?.arran != null) { const b = document.querySelector(`[data-arranv="${e.target.dataset.arran}"]`); if (b) b.textContent = num(Number(e.target.value)); }
  });
  Promise.all([Ignis.datos('armeria'), Ignis.datos('armeria-fotos').catch(() => ({})), Ignis.datos('calidad').catch(() => ({}))]).then(([d, fotos, cal]) => {
    for (const [k, v] of Object.entries(cal?.planos || {})) CAL[nb(k)] = v;
    for (const [k, v] of Object.entries(cal?.materiales || {})) MAT[nb(k)] = v;
    PLANO = new Set([...Object.keys(CAL), ...(cal?.sinEfecto || []).map(nb)]);
    FOTOS = fotos || {};
    D = d;
    d.accesorios = d.accesorios.filter((x) => !esInterno(x.n)); // textos de prueba de CIG
    for (const x of d.accesorios) ACC.set(x.id, x);
    calcularMax();
    const ver = d.version ? d.version.split('-')[0] : '';
    const viejo = ver && !ver.startsWith('5');
    const tv = ver ? `Versión de los datos: ${ver}${viejo ? ' (la Star Citizen Wiki todavía no publica los del parche 5.0; se actualizan en cuanto los tenga)' : ''}.` : '';
    $('ar-version').textContent = tv;
    const cab = document.querySelector('.cabecera-pagina .contenido');
    if (cab && ver && !document.getElementById('ar-ver-chip')) cab.insertAdjacentHTML('beforeend', `<p id="ar-ver-chip" style="margin:.4rem 0 0"><span class="chip" title="${Ignis.esc(tv)}">📦 Datos ${Ignis.esc(ver)}${viejo ? ' · la Wiki aún no tiene el 5.0' : ''}</span></p>`);
    const tipos = [...new Set(d.armas.filter((a) => a.base).map((a) => a.tipo).filter(Boolean))].sort((a, b) => (TIPO[a] || a).localeCompare(TIPO[b] || b));
    $('ar-tipo').innerHTML += tipos.map((t) => `<option value="${esc(t)}">${esc(TIPO[t] || t)}</option>`).join('');
    for (const id of ['ar-q', 'ar-tipo', 'ar-var']) $(id).addEventListener(id === 'ar-q' ? 'input' : 'change', pintarResultados);
    // Las configuraciones del formato viejo (una por arma) pasan a la colección
    for (const [id, cfg] of Object.entries(guardado)) {
      const a = d.armas.find((x) => x.id === id);
      if (a && !coleccion.some((c) => c.arma === id)) coleccion.push({ id: `c${Date.now().toString(36)}${coleccion.length}`, nombre: `Mi ${a.n}`, arma: id, puesto: cfg, fav: false, fecha: Date.now() });
    }
    if (Object.keys(guardado).length) { escribir(COLE, coleccion); localStorage.removeItem(GUARDA); }
    const q = new URLSearchParams(location.search);
    const pedido = q.get('arma');
    // Sin ?arma= abre una base con foto (P4-AR primero), para que se vea el holograma de verdad desde que entras
    const inicial = (pedido && d.armas.find((a) => norm(a.n) === norm(pedido))) || d.armas.find((a) => a.n === 'P4-AR Rifle' && fotosDe(a)) || d.armas.find((a) => a.base && fotosDe(a)) || d.armas.find((a) => a.n === 'P6-LR Sniper Rifle') || d.armas.find((a) => a.base);
    // ?acc=id1,id2… viene de "Copiar enlace": abre esa misma configuración
    let cfg = null;
    if (q.get('acc') !== null) { cfg = Object.fromEntries(RANURAS.map(([r]) => [r, null])); for (const id of q.get('acc').split(',').filter(Boolean)) { const x = ACC.get(id); if (x) cfg[x.r] = id; } }
    elegir(inicial, cfg);
    pintarPestana(location.hash.slice(1));
  }).catch((e) => Ignis.error($('ar-tarjeta'), e));
})();
