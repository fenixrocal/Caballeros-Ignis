// Partes comunes de todas las páginas: menú de arriba, pie y funciones de ayuda.
(function () {
  // Menú agrupado: [emoji, nombre, [[url, emoji, texto, descripción], …]] o una sola página [url, emoji, texto]
  // Menú (reorganizado el 25 de diciembre de 2026, propuesta del dueño): herramientas del juego, programas, Academia,
  // Arena, la Orden y recursos, sin mezclarlos. Un grupo con 'cols' se abre como menú ancho por columnas.
  const MENU = [
    ['index.html', '🏠', 'Inicio'],
    ['🧰', 'Herramientas', [
      ['🚀 Naves', [
        ['naves.html', '🛸', 'Catálogo de naves', 'Ficha y dónde comprarla con aUEC'],
        ['comprador.html', '🛒', 'Comprador de naves', 'Qué vende cada ciudad y tu lista'],
        ['astillero.html', '⚓', 'Astillero Ignis', 'Ranuras, energía, piezas y compras'],
        ['mi-flota.html', '🚀', 'Mi flota', 'Tus naves juntas y a escala'],
        ['astillero.html#comparar', '⚖️', 'Comparar naves', 'Escudo, deflexión, vuelo y componentes'],
        ['astillero.html#vs', '⚔️', 'VS Ignis 3D', 'Pon dos naves a pelear'],
        ['astillero.html#carga', '📦', 'Carga 3D', 'Acomoda tus cajas y mira en qué nave caben'],
        ['dps.html', '🛠️', 'Taller (ProteoDPS)', 'De Braisro28: armas y componentes'],
      ]],
      ['💰 Industria y comercio', [
        ['comercio.html#rutas', '🧮', 'Rutas de comercio', 'La ruta que más gana con tu dinero'],
        ['comercio.html#precios', '📈', 'Precios', 'Dónde comprar barato y vender caro'],
        ['mineria.html#minerales', '⛏️', 'Minería', 'Dónde sale cada mineral y cómo romperlo'],
        ['atlas.html', '🌌', 'Atlas 3D', 'Stanton, Pyro y Nyx: planetas, estaciones, saltos y qué se mina en cada lugar'],
        ['mineria.html#tabla', '🧪', 'Tabla de minerales', 'Todos los minerales de un vistazo'],
        ['mineria.html#firmas', '📡', 'Firmas del escáner', 'Qué es cada número del radar'],
        ['minero.html', '⚙️', 'Configurador minero', 'Arma tu nave minera y mira si rompes la roca'],
        ['abastecimiento.html', '⛽', 'Abastecimiento', 'Llenar tu nave y vender combustible'],
        ['chatarreria.html', '♻️', 'Chatarrería', 'Cuánto vale tu RMC y CM, y dónde venderlo'],
      ]],
      ['🛡️ Equipamiento', [
        ['equipo.html', '🛒', 'Buscador de equipo', 'Dónde comprar cada arma, armadura y cosa'],
        ['armeria.html', '🔫', 'Armería Ignis', 'Accesorios, estadísticas y ruta de compras'],
        ['trajes.html', '🦺', 'Armería de trajes', 'Arma tu traje pieza por pieza'],
      ]],
      ['📐 Misiones y fabricación', [
        ['crafteo.html#blueprints', '📐', 'Blueprints', 'Recetas, calidad y quién los da'],
        ['crafteo.html#materiales', '🧪', 'Por material', 'Qué se craftea con cada material'],
        ['crafteo.html#misiones', '🎯', 'Misiones', 'Paga, reputación, rango y enemigos'],
        ['wikelo.html', '🦎', 'Wikelo', 'Sus tratos y tus proyectos'],
        ['hangar.html', '🏛️', 'Executive Hangar', 'Cuándo abre, naves y zonas'],
      ]],
    ], 'cols'],
    ['🛩️', 'Cabina Ignis', [
      ['programas.html#deck', '🎛️', 'Ignis Deck', 'Tu botonera ActionRing / Stream Dock'],
      ['programas.html#glass', '📱', 'Ignis Glass', 'Los paneles de tu nave en el celular'],
      ['programas.html#overlay', '🪟', 'Ignis Overlay', 'Datos, avisos de voz y herramientas sobre el juego'],
      ['mandos.html', '🕹️', 'Configurador de mandos', 'Tus palancas en español y su perfil para el juego'],
      ['programas.html', '⬇️', 'Descargas', 'Todos los programas, verificador y cómo respetan las reglas de CIG'],
    ]],
    ['🎓', 'Academia', [
      ['academia.html', '🎓', 'Todas las guías', 'Por tema y por nivel'],
      ['guia-primeros-vuelos.html', '🚀', 'Primeros vuelos', 'Para principiantes: teclas, despegue y mandos'],
      ['guia-comercio.html', '💰', 'Comercio', 'Tu primera ruta paso a paso'],
      ['guia-mineria.html', '⛏️', 'Minería', 'De la roca a la refinería'],
      ['guia-astillero.html', '⚓', 'Armar tu nave', 'Cómo usar el Astillero'],
      ['guia-crafteo.html', '🧪', 'Crafteo', 'Blueprints, materiales y calidad'],
      ['guia-misiones.html', '🎯', 'Misiones y reputación', 'Contratos y rangos con cada facción'],
      ['guia-combate.html', '⚔️', 'Combate en nave', 'Energía, escudos y distancia'],
      ['operaciones.html', '⚔️', 'Operaciones especiales', 'Jefes, zonas disputadas y eventos'],
      ['simulador.html', '🎯', 'Simulador: identifica la nave', 'Practica reconocer naves por su foto'],
    ]],
    ['🎴', 'Arena del Fénix', [
      ['cartas.html', '🎴', 'Cartas de la Orden', 'El catálogo con todas las rarezas'],
      ['album.html', '💼', 'Mi álbum', 'Tus cartas, tus fichas y tus barajas'],
      ['arena-reglas.html', '📖', 'Reglamento', 'Rarezas, fichas, tienda, duelos y reglas'],
    ]],
    ['🔥', 'La Orden', [
      ['codigo.html', '📜', 'Código de la Orden', 'Nuestras reglas'],
      ['estudio.html', '🛡️', 'Estudio Ignis', 'El Caballero y el fénix en 3D: fotos y videos'],
      ['codigo.html#unirse', '⚔️', 'Cómo unirse', 'Rol de la Orden y rol de la Arena'],
      ['misiones-orden.html', '🎯', 'Misiones de la Orden', 'Experiencia y fichas por cada misión'],
      ['camino.html', '🎖️', 'Camino del Caballero', 'Los diez rangos y cómo se sube'],
      ['miembros.html', '👥', 'Miembros', 'Los caballeros de la Orden'],
      ['mercado.html', '🛒', 'Mercado de la Orden', 'Lo que venden y buscan los miembros (aUEC)'],
      ['tablon.html', '📋', 'Tablón', 'Misiones de la Orden, bitácora y parches'],
      ['historia.html', '📜', 'Historia', 'El origen de la Orden y las Sendas'],
      ['cronica.html', '📖', 'Crónicas de Fénix', 'La leyenda ilustrada y narrada'],
    ]],
    ['📚', 'Recursos', [
      ['traduccion.html', '🌎', 'Traducción al español', 'Star Citizen en español latino'],
      ['noticias.html', '📰', 'Noticias de RSI', 'Todo lo que publica RSI, al día'],
      ['fondos.html', '🎁', 'Fondos y regalos', 'Fondos para PC y celular, escudo y más'],
      ['ruta-capturas.html', '🗺️', 'Ruta de capturas', 'Qué fotografiar en cada tienda'],
      ['guia-capturas.html', '📸', 'Guía de capturas', 'Cómo tomar las fotos en el juego'],
    ]],
  ];
  const pagina = location.pathname.split('/').pop() || 'index.html';

  const paginaDe = (url) => url.split('#')[0];
  const enlace = ([url, e, t, d]) => `<a href="${url}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ''}><span class="e">${e}</span><span class="t">${t}${d ? `<small>${d}</small>` : ''}</span></a>`;
  function item(x) {
    if (!Array.isArray(x[2])) return `<a class="menu-solo${x[0] === pagina ? ' activo' : ''}" href="${x[0]}"${x[0] === pagina ? ' aria-current="page"' : ''}><span>${x[1]}</span> ${x[2]}</a>`;
    const [e, t, grupos, cols] = x;
    const hijos = cols ? grupos.flatMap((g) => g[1]) : grupos;
    const activo = hijos.some(([url]) => paginaDe(url) === pagina && pagina !== 'index.html');
    if (cols) return `<div class="menu-grupo menu-ancho${activo ? ' activo' : ''}">
      <button type="button" class="menu-boton" aria-expanded="false"><span>${e}</span> ${t} <i>▾</i></button>
      <div class="menu-sub menu-cols">${grupos.map(([tt, l]) => `<div class="menu-col"><b class="menu-col-t">${tt}</b>${l.map(enlace).join('')}</div>`).join('')}</div>
    </div>`;
    return `<div class="menu-grupo${activo ? ' activo' : ''}">
      <button type="button" class="menu-boton" aria-expanded="false"><span>${e}</span> ${t} <i>▾</i></button>
      <div class="menu-sub">${hijos.map(enlace).join('')}</div>
    </div>`;
  }

  function barra() {
    const h = document.createElement('header');
    h.className = 'barra';
    h.innerHTML = `
      <a class="marca" href="index.html"><img src="img/logo.svg" alt="" data-logo><span data-nombre>CABALLEROS IGNIS</span></a>
      <button class="hamburguesa" aria-label="Abrir menú" aria-expanded="false">☰</button>
      <nav class="menu">
        ${MENU.map(item).join('')}
        <a class="menu-discord" data-discord href="https://discord.gg/hcDkEtE42a" target="_blank" rel="noopener">💬 Discord</a>
        <a class="menu-kofi" href="https://ko-fi.com/fenixrocal" target="_blank" rel="noopener" title="Apoyo voluntario: no da nada a cambio, todo sigue gratis para todos">☕ Ko-fi</a>
      </nav>`;
    const b = h.querySelector('.hamburguesa');
    // Alto del menú abierto: lo que queda de pantalla debajo de él (también con el teclado abierto o en horizontal)
    const nav = h.querySelector('nav.menu');
    const ajustarMenu = () => {
      if (!h.classList.contains('abierto')) return nav.style.removeProperty('max-height');
      const alto = window.visualViewport ? visualViewport.height : innerHeight;
      nav.style.maxHeight = `${Math.max(160, Math.floor(alto - nav.getBoundingClientRect().top - 10))}px`;
    };
    window.addEventListener('resize', ajustarMenu);
    window.visualViewport?.addEventListener('resize', ajustarMenu);
    const abrirMenu = (abierto) => {
      if (abierto) medirBarra();
      h.classList.toggle('abierto', abierto);
      document.body.classList.toggle('menu-abierto', abierto);
      b.setAttribute('aria-expanded', abierto);
      b.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      b.textContent = abierto ? '✕' : '☰';
      ajustarMenu();
    };
    b.onclick = () => abrirMenu(!h.classList.contains('abierto'));
    window.addEventListener('resize', () => { if (innerWidth > 1340 && h.classList.contains('abierto')) abrirMenu(false); });
    const cerrarGrupos = (menos) => h.querySelectorAll('.menu-grupo.abierto').forEach((g) => { if (g !== menos) { g.classList.remove('abierto'); g.querySelector('.menu-boton').setAttribute('aria-expanded', 'false'); } });
    h.querySelectorAll('.menu-boton').forEach((bt) => bt.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const g = bt.parentElement;
      cerrarGrupos(g);
      const abierto = g.classList.toggle('abierto');
      bt.setAttribute('aria-expanded', abierto);
      // En celular, que el submenú que se abre quede a la vista dentro del menú
      if (abierto && h.classList.contains('abierto')) requestAnimationFrame(() => g.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    }));
    document.addEventListener('click', (ev) => { if (!ev.target.closest('.menu-grupo')) cerrarGrupos(); });
    // Marca la página (y la pestaña) en la que estás
    const marcar = () => {
      const enEsta = [...h.querySelectorAll('.menu-sub a')].filter((a) => paginaDe(a.getAttribute('href')) === pagina);
      const hash = location.hash.slice(1);
      const conHash = enEsta.filter((a) => a.getAttribute('href').includes('#'));
      const elegido = enEsta.find((a) => a.getAttribute('href').split('#')[1] === hash) || conHash[0] || enEsta[0];
      enEsta.forEach((a) => a.classList.toggle('activo', a === elegido));
    };
    marcar();
    window.addEventListener('hashchange', marcar);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { cerrarGrupos(); if (h.classList.contains('abierto')) { abrirMenu(false); b.focus(); } } });
    h.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => { abrirMenu(false); cerrarGrupos(); }));
    return h;
  }

  function pie() {
    const f = document.createElement('footer');
    f.innerHTML = `
      <p>🔥 <span data-nombre>Caballeros Ignis</span> · La Orden · <a data-discord href="https://discord.gg/hcDkEtE42a" target="_blank" rel="noopener">Discord</a> · <a href="fondos.html">🖼️ Fondos de la Orden</a> · <a href="https://ko-fi.com/fenixrocal" target="_blank" rel="noopener">☕ Apoyar en Ko-fi</a></p>
      <p class="nota" style="margin:.2rem 0">☕ El apoyo en Ko-fi es voluntario y va a FenixRocal, creador de los programas y la web. No da nada a cambio: todo sigue gratis y lo mismo para todos. RSI no cobra ni respalda estas donaciones.</p>
      <p>Datos: <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a> (precios y naves) · <a href="https://scmdb.net" target="_blank" rel="noopener">SCMDB</a> (crafteo, misiones y minería) · <a href="https://braisswc-stack.github.io/ProteoDPS-/" target="_blank" rel="noopener">ProteoDPS de Braisro28</a> (taller)</p>
      <p>© 2026 <span data-nombre>Caballeros Ignis</span> · Código, diseño, textos, arte y modelos 3D de la Orden: todos los derechos reservados. Lo que es de otros conserva su licencia y su crédito. <a href="https://github.com/fenixrocal/Caballeros-Ignis/blob/main/LICENSE" target="_blank" rel="noopener">Ver la licencia</a></p>
      <div class="aviso-fans">
        <p lang="en"><b>This is an unofficial Star Citizen fan site, not affiliated with the Cloud Imperium group of companies. All content on this site not authored by its host or users are property of their respective owners.</b></p>
        <p>Este es un sitio de fans no oficial de Star Citizen, sin relación con el grupo de empresas Cloud Imperium. Todo el contenido que no es de la Orden o de sus miembros pertenece a sus dueños. Star Citizen®, Squadron 42®, Roberts Space Industries® y Cloud Imperium® son marcas registradas de Cloud Imperium Rights LLC. La traducción al español latino es una traducción no oficial hecha por fans.</p>
        <p>🚀 Sitio oficial de Star Citizen: <a href="https://robertsspaceindustries.com" target="_blank" rel="noopener">robertsspaceindustries.com</a></p>
      </div>`;
    return f;
  }

  // 🖼️ Banners del caballero de la Orden: cada sección tiene varias imágenes y cambian en cada visita.
  const BANNERS = { 'miembros.html': 'inicio', 'historia.html': 'historia', 'codigo.html': 'historia', 'camino.html': 'historia', 'estudio.html': 'historia', 'misiones-orden.html': 'tablon', 'arena-reglas.html': 'arena', 'tablon.html': 'tablon', 'noticias.html': 'tablon', 'programas.html': 'tablon', 'mandos.html': 'tablon', 'comercio.html': 'comercio', 'equipo.html': 'equipo', 'crafteo.html': 'crafteo', 'wikelo.html': 'wikelo', 'mineria.html': 'mineria', 'minero.html': 'mineria', 'abastecimiento.html': 'comercio', 'explorador.html': 'mineria', 'mercado.html': 'comercio', 'chatarreria.html': 'comercio', 'hangar.html': 'hangar', 'naves.html': 'naves', 'dps.html': 'taller', 'astillero.html': 'astillero', 'mi-flota.html': 'astillero', 'fondos.html': 'inicio', 'traduccion.html': 'traduccion', 'academia.html': 'historia', 'operaciones.html': 'hangar', 'simulador.html': 'naves', 'armeria.html': 'armeria', 'trajes.html': 'armeria', 'ruta-capturas.html': 'armeria', 'cartas.html': 'arena', 'album.html': 'arena', 'guia-capturas.html': 'armeria' };
  const CUANTOS = { taller: 2, armeria: 1, astillero: 1, arena: 1 };
  function banner(el, seccion) {
    if (!el) return;
    const n = CUANTOS[seccion] || 3;
    const clave = `banner-${seccion}`;
    let i;
    try {
      const antes = Number(localStorage.getItem(clave));
      do { i = 1 + Math.floor(Math.random() * n); } while (n > 1 && i === antes);
      localStorage.setItem(clave, i);
    } catch { i = 1 + Math.floor(Math.random() * n); }
    el.style.setProperty('--banner', `url("img/banners/${seccion}-${i}.webp")`);
    el.classList.add('con-banner', 'b-' + seccion);
  }
  window.IgnisBanner = banner;
  // Páginas de herramientas: banner más bajo para llegar rápido a los controles (la portada no cambia)
  const COMPACTAS = new Set(['atlas.html', 'estudio.html', 'simulador.html', 'mi-flota.html', 'operaciones.html', 'comercio.html', 'equipo.html', 'crafteo.html', 'wikelo.html', 'mineria.html', 'naves.html', 'dps.html', 'taller.html', 'astillero.html', 'mi-flota.html', 'hangar.html', 'academia.html', 'armeria.html', 'ruta-capturas.html', 'guia-capturas.html', 'cartas.html', 'minero.html', 'noticias.html', 'trajes.html', 'album.html', 'mandos.html']);
  // Alto del menú fijo, para que al saltar a una sección no tape el título (ver scroll-padding-top en estilos.css)
  function medirBarra() {
    const b = document.querySelector('header.barra');
    if (b && !b.classList.contains('abierto')) document.documentElement.style.setProperty('--alto-barra', `${Math.round(b.getBoundingClientRect().height)}px`);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sec = BANNERS[pagina];
    if (sec) banner(document.querySelector('.cabecera-pagina, .historia-portada, main section, body > section'), sec);
    if (pagina === 'index.html') banner(document.getElementById('traduccion'), 'traduccion');
    if (!document.querySelector('header.barra')) document.body.prepend(barra());
    if (!document.querySelector('footer')) document.body.append(pie());
    if (COMPACTAS.has(pagina)) document.querySelector('.cabecera-pagina')?.classList.add('compacto');
    medirBarra();
    window.addEventListener('resize', medirBarra);
    if (window.ResizeObserver) { const b = document.querySelector('header.barra'); if (b) new ResizeObserver(medirBarra).observe(b); }
  });

  // ================= AYUDAS =================
  const W = (window.Ignis = {});
  W.num = (n, dec = 0) => Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: dec });
  W.dinero = (n) => `${W.num(Math.round(n))} aUEC`;
  W.normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  /** 🛠️ Crafteo: multiplicadores de un plano (datos/calidad.json) con materiales de calidad q (0–1000).
   *  Devuelve { weapon_damage: 1.12, … }; varias ranuras que tocan lo mismo se multiplican. */
  // q = una calidad para todo, o una lista con la calidad de cada ranura de material (el 6.º dato de cada efecto)
  W.multCalidad = (efectos, q) => {
    const m = {};
    for (const [k, q0, q1, m0, m1, r] of efectos || []) {
      const qq = Array.isArray(q) ? (q[r ?? 0] ?? q[0] ?? 500) : q;
      const t = Math.max(0, Math.min(1, (qq - q0) / ((q1 - q0) || 1)));
      m[k] = (m[k] || 1) * (m0 + (m1 - m0) * t);
    }
    return m;
  };
  W.esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** Lo que más se parece a lo escrito: primero exacto, luego empieza por, luego contiene. */
  W.buscar = (lista, texto, campo = (x) => x.nombre) => {
    const q = W.normalizar(texto);
    if (!q) return [];
    const n = (x) => W.normalizar(campo(x));
    const exacto = lista.filter((x) => n(x) === q);
    // Dentro de cada grupo, primero los nombres más cortos (la versión normal antes que las ediciones especiales)
    const corto = (a, b) => n(a).length - n(b).length;
    const empieza = lista.filter((x) => n(x) !== q && n(x).startsWith(q)).sort(corto);
    const contiene = lista.filter((x) => !n(x).startsWith(q) && n(x).includes(q)).sort(corto);
    return [...exacto, ...empieza, ...contiene];
  };
  /** "500k", "1.5M", "250,000" → número */
  W.leerDinero = (t) => {
    const m = String(t ?? '').trim().toLowerCase().replace(/\s/g, '').match(/^([\d.,]+)(k|m|mil)?$/);
    if (!m) return 0;
    let s = m[1];
    if (m[2]) s = s.replace(',', '.');
    else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '');
    const n = parseFloat(s.replace(',', '.'));
    return Math.round(n * (m[2] === 'k' || m[2] === 'mil' ? 1e3 : m[2] === 'm' ? 1e6 : 1)) || 0;
  };
  W.hace = (seg) => {
    if (!seg) return 'sin fecha';
    const d = Date.now() / 1000 - seg;
    if (d < 3600) return `hace ${Math.max(1, Math.round(d / 60))} min`;
    if (d < 86400) return `hace ${Math.round(d / 3600)} h`;
    const dias = Math.round(d / 86400);
    return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  };

  /** Aviso cuando UEX no responde y se muestran precios guardados (con la fecha del más viejo). */
  let masViejo = Infinity;
  const cajaUex = () => {
    let caja = document.getElementById('uex-guardados');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'uex-guardados';
      caja.className = 'tarjeta aviso-mal';
      caja.setAttribute('role', 'status');
      caja.style.marginBottom = '16px';
      (document.querySelector('main') || document.body).prepend(caja);
    }
    return caja;
  };
  const avisoGuardados = (t) => {
    masViejo = Math.min(masViejo, t);
    const caja = cajaUex();
    caja.textContent = `⚠️ UEX no responde. Mostramos precios guardados en este dispositivo (${W.hace(masViejo / 1000)}); pueden haber cambiado.`;
  };
  /** Si alguna lista vino de la copia guardada (UEX no respondió), cuándo se guardó la más vieja (ms); si no, null. */
  W.uexCopia = () => (masViejo === Infinity ? null : masViejo);
  /** Pide algo a UEX (sin clave) y lo guarda en el navegador un rato para no pedirlo a cada rato.
      Si UEX falla, usa lo último que se guardó. */
  W.uex = async (ruta, minutos = 15, transformar = (d) => d) => {
    // Cada forma de transformar los datos tiene su propia copia (minería y comercio piden 'commodities' distinto)
    const huella = [...String(transformar)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0);
    const clave = `uex4:${ruta}:${huella}`;
    let g = null;
    try { g = JSON.parse(localStorage.getItem(clave) || 'null'); } catch {}
    if (g && Date.now() - g.t < minutos * 60e3) return g.d;
    let d;
    try {
      const r = await fetch(`https://api.uexcorp.space/2.0/${ruta}`, { signal: AbortSignal.timeout?.(15000) });
      if (!r.ok) throw new Error(`UEX respondió ${r.status}`);
      const { data } = await r.json();
      if (!Array.isArray(data)) throw new Error('UEX no envió datos');
      d = transformar(data);
    } catch (e) {
      console.warn('UEX:', ruta, e);
      if (g) { avisoGuardados(g.t); return g.d; }
      // Sin copia: el aviso va arriba aunque la página se trague el error (si no, diría «UEX no tiene dónde vender…»)
      if (masViejo === Infinity) cajaUex().textContent = '⚠️ UEX no responde y este dispositivo todavía no tiene precios guardados: las listas de precios pueden salir vacías. Prueba de nuevo en unos minutos.';
      throw new Error('No pudimos conectar con UEX y todavía no hay precios guardados en este dispositivo');
    }
    try { localStorage.setItem(clave, JSON.stringify({ t: Date.now(), d })); } catch { /* sin espacio: no se guarda */ }
    return d;
  };
  // Borra las copias del formato anterior para liberar espacio
  try { Object.keys(localStorage).filter((k) => k.startsWith('uex3:')).forEach((k) => localStorage.removeItem(k)); } catch {}
  /** Terminales de UEX: id → sistema, lugar y si es estación (los precios no lo traen). */
  W.terminales = async () => {
    const lista = await W.uex('terminals', 360, (d) => d.map((t) => [Number(t.id), t.star_system_name ?? '', t.moon_name || t.planet_name || '', t.space_station_name ? 1 : 0, t.name ?? '']));
    return new Map(lista.map(([id, sistema, lugar, est, nombre]) => [id, { sistema, lugar, estacion: Boolean(est), nombre }]));
  };
  W.donde = (f) => [f.sistema, f.lugar && f.lugar !== f.sistema ? (f.estacion ? `órbita de ${f.lugar}` : f.lugar) : ''].filter(Boolean).join(' · ');
  /** Venta y renta de naves: [id de la nave, id de la terminal, tienda, precio, fecha del reporte] */
  const filasNaves = (campo) => (d) => d.map((f) => [Number(f.id_vehicle), Number(f.id_terminal), f.terminal_name, Number(f[campo]) || 0, Number(f.date_modified) || 0]);
  W.comprasNaves = () => W.uex('vehicles_purchases_prices_all', 360, filasNaves('price_buy'));
  W.rentasNaves = () => W.uex('vehicles_rentals_prices_all', 360, filasNaves('price_rent'));
  /** Naves de UEX (nombre, bodega, foto, datos) */
  W.naves = () => W.uex('vehicles', 720, (d) => d.map((v) => {
    let fotos = v.url_photos;
    if (typeof fotos === 'string' && fotos.trim().startsWith('[')) { try { fotos = JSON.parse(fotos); } catch { fotos = null; } }
    const foto = Array.isArray(fotos) ? fotos[0] : fotos || v.url_photo;
    return {
      id: Number(v.id) || 0, nombre: v.name_full || v.name || '', corto: v.name || '', fabricante: v.company_name || '',
      scu: Math.floor(Number(v.scu) || 0), fotoUex: /^https?:\/\//.test(v.url_photo ?? '') ? v.url_photo : null, foto: typeof foto === 'string' && /^https?:\/\//.test(foto) ? foto : null,
      crew: v.crew || '', masa: Number(v.mass) || 0, largo: Number(v.length) || 0, ancho: Number(v.width) || 0, alto: Number(v.height) || 0,
      tamano: v.pad_type || '', concepto: Number(v.is_concept) === 1, terrestre: Number(v.is_ground_vehicle) === 1, carga: Number(v.is_cargo) === 1,
      cuantico: Number(v.is_quantum_capable) === 1, rsi: v.url_store || '', slug: v.slug || '',
    };
  }).filter((v) => v.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre)));

  /** Datos de la web (crafteo, minería, firmas) */
  W.datos = async (nombre) => {
    // no-cache: siempre pregunta si hay versión nueva (los miembros y sus blueprints cambian seguido)
    const r = await fetch(`datos/${nombre}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`No se pudo leer ${nombre}`);
    return r.json();
  };

  /** Pestañas: <div class="pestanas"><button data-pestana="a">…</button></div> + <div data-panel="a"> */
  W.pestanas = (alCambiar) => {
    const botones = [...document.querySelectorAll('[data-pestana]')];
    const mostrar = (id, guardar = true) => {
      botones.forEach((b) => b.classList.toggle('activa', b.dataset.pestana === id));
      document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('oculto', p.dataset.panel !== id));
      if (guardar) history.replaceState(null, '', `#${id}`);
      alCambiar?.(id);
    };
    botones.forEach((b) => (b.onclick = () => mostrar(b.dataset.pestana)));
    const inicial = location.hash.slice(1);
    mostrar(botones.some((b) => b.dataset.pestana === inicial) ? inicial : botones[0]?.dataset.pestana, false);
    window.addEventListener('hashchange', () => {
      const id = location.hash.slice(1);
      if (botones.some((b) => b.dataset.pestana === id)) { mostrar(id, false); scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    return mostrar;
  };

  /** Buscador con lista desplegable (combobox): al tocarlo muestra todas las opciones, filtra mientras escribes,
   *  flechas/Enter/Escape, y no borra lo que ya tenías. `abrir: false` = solo sugiere al escribir (buscador global). */
  let sugN = 0, sugElegido = 0; // sugElegido: cuándo se eligió algo (la página puede redibujar y volver a enfocar el campo)
  W.sugerir = (input, opciones, alElegir, { max = 12, abierta = 80, abrir = true, etiqueta = (x) => x.nombre, extra = () => '' } = {}) => {
    if (input.dataset.sugerir) return; // ya tiene su lista
    input.dataset.sugerir = '1';
    const caja = document.createElement('div');
    caja.className = 'sugerencias oculto';
    caja.id = `sug-${++sugN}`;
    caja.setAttribute('role', 'listbox');
    if (getComputedStyle(input.parentElement).position === 'static') input.parentElement.style.position = 'relative';
    input.after(caja);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', caja.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('autocomplete', 'off');
    if (abrir) input.classList.add('con-lista');
    let lista = [], sel = -1, total = 0, escrito = false;
    const todas = () => (typeof opciones === 'function' ? opciones() : opciones) || [];
    const cerrar = () => { caja.classList.add('oculto'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const pintar = () => {
      const actual = W.normalizar(input.value.trim());
      caja.innerHTML = lista.map((x, i) => `<button type="button" role="option" id="${caja.id}-${i}" aria-selected="${i === sel}" tabindex="-1" class="${i === sel ? 'sel' : ''}${actual && W.normalizar(etiqueta(x)) === actual ? ' actual' : ''}" data-i="${i}"><span>${W.esc(etiqueta(x))}</span><small>${extra(x)}</small></button>`).join('')
        + (total > lista.length ? `<div class="sug-nota">…y ${W.num(total - lista.length)} más: escribe para buscar</div>` : '')
        + (!lista.length && escrito ? '<div class="sug-nota">Sin resultados con eso. Prueba con otra palabra.</div>' : '');
      const ver = !!lista.length || escrito;
      caja.classList.toggle('oculto', !ver || (!lista.length && !abrir));
      input.setAttribute('aria-expanded', String(ver));
      if (sel >= 0) { input.setAttribute('aria-activedescendant', `${caja.id}-${sel}`); caja.querySelector('.sel')?.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
      // Que la lista quepa sobre el teclado del celular
      const vv = window.visualViewport, alto = vv ? vv.height : innerHeight;
      const r = input.getBoundingClientRect();
      caja.style.maxHeight = `${Math.max(180, Math.min(360, alto - r.bottom - 12))}px`;
    };
    const llenar = (filtrar) => {
      const t = todas();
      escrito = filtrar && !!input.value.trim();
      const l = escrito ? W.buscar(t, input.value, etiqueta) : abrir ? t : [];
      total = l.length;
      const actual = W.normalizar(input.value.trim());
      const pos = escrito || !actual ? -1 : l.findIndex((x) => W.normalizar(etiqueta(x)) === actual);
      const desde = pos >= abierta ? Math.max(0, pos - 20) : 0; // que se vea la que ya tienes
      lista = l.slice(desde, desde + (escrito ? Math.max(max, 30) : abierta));
      sel = escrito ? -1 : lista.findIndex((x) => W.normalizar(etiqueta(x)) === actual);
      pintar();
    };
    let eligiendo = false;
    const elegir = (x) => { input.value = etiqueta(x); cerrar(); lista = []; sugElegido = Date.now(); eligiendo = true; try { alElegir(x); } finally { eligiendo = false; } };
    input.addEventListener('input', () => { if (!eligiendo) llenar(true); });
    let recien = false; // acaba de recibir el foco: el primer toque selecciona el texto (escribir lo reemplaza; no escribir lo deja)
    input.addEventListener('focus', () => { if (abrir && Date.now() - sugElegido > 600) { recien = true; llenar(false); if (input.value) input.select(); } });
    input.addEventListener('click', () => {
      if (!abrir) return;
      if (recien && input.value) input.select();
      recien = false;
      if (caja.classList.contains('oculto')) llenar(false);
    });
    input.addEventListener('keydown', (e) => {
      const abiertaYa = !caja.classList.contains('oculto');
      if (e.key === 'ArrowDown') { if (!abiertaYa) llenar(false); else { sel = Math.min(lista.length - 1, sel + 1); pintar(); } e.preventDefault(); }
      else if (e.key === 'ArrowUp') { if (abiertaYa) { sel = Math.max(0, sel - 1); pintar(); } e.preventDefault(); }
      else if (e.key === 'Enter') {
        if (!abiertaYa && !input.value.trim()) return;
        const x = (sel >= 0 && lista[sel]) || (escrito ? lista[0] : null) || W.buscar(todas(), input.value, etiqueta)[0];
        if (x) { elegir(x); e.preventDefault(); }
      } else if (e.key === 'Escape') { if (abiertaYa) { cerrar(); e.preventDefault(); e.stopPropagation(); } }
      else if (e.key === 'Tab') cerrar();
    });
    caja.addEventListener('mousedown', (e) => e.preventDefault()); // que no se pierda el foco al tocar la lista
    caja.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) elegir(lista[Number(b.dataset.i)]); });
    input.addEventListener('blur', () => setTimeout(cerrar, 150));
  };

  /** Los campos con <datalist> pasan solos a la lista desplegable de arriba (Safari y Chrome solo la muestran al escribir).
   *  Al elegir avisa con los eventos «input» y «change», como si lo hubieras escrito, así cada página sigue igual. */
  W.conLista = (input) => {
    const id = input.getAttribute('list');
    if (!id || input.dataset.sugerir) return;
    input.removeAttribute('list');
    input.dataset.lista = id;
    const opciones = () => [...(document.getElementById(id)?.options || [])].map((o) => ({ nombre: o.value, extra: o.label && o.label !== o.value ? o.label : '' }));
    W.sugerir(input, opciones, () => {
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (input.isConnected) input.dispatchEvent(new Event('change', { bubbles: true }));
    }, { extra: (x) => W.esc(x.extra) });
  };
  const mejorarListas = (raiz) => raiz.querySelectorAll?.('input[list]').forEach(W.conLista);
  const arrancarListas = () => {
    mejorarListas(document);
    new MutationObserver((cambios) => { for (const c of cambios) for (const n of c.addedNodes) if (n.nodeType === 1) { if (n.matches('input[list]')) W.conLista(n); else mejorarListas(n); } })
      .observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) arrancarListas(); else document.addEventListener('DOMContentLoaded', arrancarListas);

  /** Redibuja `el` con `html` cambiando solo lo distinto: el campo donde escribes no se toca (no se pierde el teclado
   *  ni el cursor) y las cuentas cambian al instante. Las listas desplegables (Ignis.sugerir) se respetan. */
  const igualar = (a, b) => {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
    if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
    if (a.nodeType !== 1) return;
    const campo = /^(INPUT|SELECT|TEXTAREA)$/.test(a.nodeName);
    if (!(campo && a.dataset.sugerir)) {
      for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
      for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    }
    if (campo) {
      if (a.nodeName === 'SELECT' && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
      if (a !== document.activeElement) { if ('checked' in b && /checkbox|radio/.test(b.type)) a.checked = b.checked; a.value = b.value; }
      return;
    }
    hijos(a, b);
  };
  const hijos = (a, b) => {
    const ac = [...a.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('sugerencias')));
    const bc = [...b.childNodes];
    for (let i = 0; i < Math.max(ac.length, bc.length); i++) {
      if (!ac[i]) a.append(bc[i]);
      else if (!bc[i]) ac[i].remove();
      else igualar(ac[i], bc[i]);
    }
  };
  W.dibujar = (el, html) => {
    if (!el.firstChild) { el.innerHTML = html; return; }
    const t = document.createElement(el.nodeName === 'TBODY' ? 'tbody' : 'div');
    t.innerHTML = html;
    hijos(el, t);
  };

  // 🚀 Naves del Astillero (datos/astillero.json) iguales en todas las páginas: mismas naves y nombres sin repetir
  const PALABRA_VERSION = { Display: 'de exhibición', BIS2950: 'BIS 2950', FW: 'Fleet Week', TSG: 'TSG', GS: 'GS', Plat: 'Platinum', Military: 'militar', Stealth: 'sigilo', StealthIndustrial: 'sigilo industrial', Indust: 'industrial', Collector: 'Wikelo', BALLISTIC: 'balística', Boarded: 'abordada', ShatteredBlade: 'Shattered Blade', TEMP: '', Cargo: 'carga', Medical: 'médica', Exec: '' };
  function distinguirNombres(naves) {
    const grupos = new Map();
    for (const n of naves) grupos.set(n.n, [...(grupos.get(n.n) || []), n]);
    for (const g of grupos.values()) {
      if (g.length < 2) continue;
      const partes = g.map((n) => (n.clase || '').split('_'));
      let comun = 0; while (partes.every((p) => p[comun] !== undefined && p[comun] === partes[0][comun])) comun++;
      const vistos = new Map();
      g.forEach((n, i) => {
        const extra = partes[i].slice(comun).filter((x) => !/^(Exec|Mk\d|\w{4}$)$/.test(x) || PALABRA_VERSION[x] !== undefined).map((x) => PALABRA_VERSION[x] ?? x).filter(Boolean).join(' ');
        let et = extra || (g.some((o, j) => j !== i && partes[j].length > partes[i].length) ? '' : 'variante');
        const k = et; vistos.set(k, (vistos.get(k) || 0) + 1); if (vistos.get(k) > 1) et = `${et ? et + ' ' : ''}${vistos.get(k)}`.trim();
        if (et) { n.nBase = n.n; n.n = `${n.n} (${et})`; }
      });
    }
  }
  // Versiones de evento o de misión que no se pueden tener (pedido del dueño): no salen
  const NAVES_FUERA = new Set(['aegs-idris-p-fw-25', 'aegs-idris-p-tsg']);
  W.prepararNaves = (naves) => { const l = (naves || []).filter((n) => !NAVES_FUERA.has(n.id)); distinguirNombres(l); return l; };

  W.cargando = (el, texto = 'Cargando datos…') => { el.innerHTML = `<p class="nota">⏳ ${texto}</p>`; };
  W.error = (el, e) => { el.innerHTML = `<div class="tarjeta aviso-mal">❌ ${W.esc(e.message || e)}. Prueba de nuevo en unos minutos.</div>`; };
})();

// 🔥 Easter egg: a veces el fénix azul cruza la pantalla (ignis-vuela.js, se baja solo si le toca). Una vez por visita, ~1 de cada 6 páginas,
// después de 20 a 60 s; nunca en el Estudio, con «reducir movimiento» ni con ahorro de datos. Para probarlo: agrega #ignis (fénix) o #escudo (escudo) a la dirección.
(() => {
  try {
    const forzar = location.hash === '#ignis' || location.hash === '#escudo';
    if (!forzar && (/estudio\.html$/.test(location.pathname) || sessionStorage.getItem('ignis-vuela') || Math.random() > 1 / 6)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData || !window.WebGL2RenderingContext) return;
    sessionStorage.setItem('ignis-vuela', '1');
    const v = (document.currentScript?.src || '').split('v=')[1] || '1';
    setTimeout(() => { const s = document.createElement('script'); s.src = 'ignis-vuela.js?v=' + v; document.head.append(s); }, forzar ? 1200 : 20000 + Math.random() * 40000);
  } catch { /* sin easter egg */ }
})();
