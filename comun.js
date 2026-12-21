// Partes comunes de todas las páginas: menú de arriba, pie y funciones de ayuda.
(function () {
  const MENU = [
    ['index.html', '🏠', 'Inicio'],
    ['historia.html', '📜', 'Historia'],
    ['tablon.html', '📋', 'Tablón'],
    ['miembros.html', '👥', 'Miembros'],
    ['comercio.html', '💰', 'Comercio'],
    ['equipo.html', '🛒', 'Equipo'],
    ['misiones.html', '🎯', 'Misiones'],
    ['crafteo.html', '📐', 'Crafteo'],
    ['wikelo.html', '🦎', 'Wikelo'],
    ['mineria.html', '⛏️', 'Minería'],
    ['hangar.html', '🏛️', 'Hangar'],
    ['naves.html', '🚀', 'Naves'],
    ['dps.html', '🛠️', 'Taller'],
    ['index.html#traduccion', '🌎', 'Traducción'],
  ];
  const pagina = location.pathname.split('/').pop() || 'index.html';

  function barra() {
    const h = document.createElement('header');
    h.className = 'barra';
    h.innerHTML = `
      <a class="marca" href="index.html"><img src="img/logo.svg" alt="" data-logo><span data-nombre>CABALLEROS IGNIS</span></a>
      <button class="hamburguesa" aria-label="Abrir menú" aria-expanded="false">☰</button>
      <nav class="menu">
        ${MENU.map(([url, e, t]) => `<a href="${url}"${url === pagina ? ' class="activo" aria-current="page"' : ''}><span>${e}</span> ${t}</a>`).join('')}
        <a class="menu-discord" data-discord href="https://discord.gg/hcDkEtE42a" target="_blank" rel="noopener">💬 Discord</a>
      </nav>`;
    const b = h.querySelector('.hamburguesa');
    b.onclick = () => {
      const abierto = h.classList.toggle('abierto');
      b.setAttribute('aria-expanded', abierto);
      b.textContent = abierto ? '✕' : '☰';
    };
    h.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => { h.classList.remove('abierto'); b.textContent = '☰'; }));
    return h;
  }

  function pie() {
    const f = document.createElement('footer');
    f.innerHTML = `
      <p>🔥 <span data-nombre>Caballeros Ignis</span> · La Orden · <a data-discord href="https://discord.gg/hcDkEtE42a" target="_blank" rel="noopener">Discord</a> · <a href="fondos.html">🖼️ Fondos de la Orden</a></p>
      <p>Datos: <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a> (precios y naves) · <a href="https://scmdb.net" target="_blank" rel="noopener">SCMDB</a> (crafteo, misiones y minería) · <a href="https://braisswc-stack.github.io/ProteoDPS-/" target="_blank" rel="noopener">ProteoDPS de Braisro28</a> (taller)</p>
      <p>Sitio de fans, no oficial. Star Citizen® y Roberts Space Industries® son marcas de Cloud Imperium Games. No tenemos relación con Cloud Imperium Games.</p>`;
    return f;
  }

  // 🖼️ Banners del caballero de la Orden: cada sección tiene varias imágenes y cambian en cada visita.
  const BANNERS = { 'miembros.html': 'inicio', 'historia.html': 'historia', 'tablon.html': 'tablon', 'comercio.html': 'comercio', 'equipo.html': 'equipo', 'misiones.html': 'tablon', 'crafteo.html': 'crafteo', 'wikelo.html': 'wikelo', 'mineria.html': 'mineria', 'hangar.html': 'hangar', 'naves.html': 'naves', 'dps.html': 'taller', 'fondos.html': 'inicio' };
  const CUANTOS = { taller: 2 };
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
    el.classList.add('con-banner');
  }
  window.IgnisBanner = banner;

  document.addEventListener('DOMContentLoaded', () => {
    const sec = BANNERS[pagina];
    if (sec) banner(document.querySelector('.cabecera-pagina, .historia-portada, main section, body > section'), sec);
    if (pagina === 'index.html') banner(document.getElementById('traduccion'), 'traduccion');
    if (!document.querySelector('header.barra')) document.body.prepend(barra());
    if (!document.querySelector('footer')) document.body.append(pie());
  });

  // ================= AYUDAS =================
  const W = (window.Ignis = {});
  W.num = (n, dec = 0) => Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: dec });
  W.dinero = (n) => `${W.num(Math.round(n))} aUEC`;
  W.normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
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
    return `hace ${Math.round(d / 86400)} días`;
  };

  /** Pide algo a UEX (sin clave) y lo guarda en el navegador un rato para no pedirlo a cada rato. */
  W.uex = async (ruta, minutos = 15, transformar = (d) => d) => {
    const clave = `uex3:${ruta}`;
    try {
      const g = JSON.parse(localStorage.getItem(clave) || 'null');
      if (g && Date.now() - g.t < minutos * 60e3) return g.d;
    } catch {}
    const r = await fetch(`https://api.uexcorp.space/2.0/${ruta}`);
    if (!r.ok) throw new Error(`UEX respondió ${r.status}`);
    const d = transformar((await r.json()).data ?? []);
    try { localStorage.setItem(clave, JSON.stringify({ t: Date.now(), d })); } catch { /* sin espacio: no se guarda */ }
    return d;
  };
  /** Terminales de UEX: id → sistema, lugar y si es estación (los precios no lo traen). */
  W.terminales = async () => {
    const lista = await W.uex('terminals', 360, (d) => d.map((t) => [Number(t.id), t.star_system_name ?? '', t.moon_name || t.planet_name || '', t.space_station_name ? 1 : 0, t.name ?? '']));
    return new Map(lista.map(([id, sistema, lugar, est, nombre]) => [id, { sistema, lugar, estacion: Boolean(est), nombre }]));
  };
  W.donde = (f) => [f.sistema, f.lugar && f.lugar !== f.sistema ? (f.estacion ? `órbita de ${f.lugar}` : f.lugar) : ''].filter(Boolean).join(' · ');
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
    const r = await fetch(`datos/${nombre}.json`);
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
    return mostrar;
  };

  /** Buscador con sugerencias: escribe y elige de la lista. */
  W.sugerir = (input, opciones, alElegir, { max = 12, etiqueta = (x) => x.nombre, extra = () => '' } = {}) => {
    const caja = document.createElement('div');
    caja.className = 'sugerencias oculto';
    input.parentElement.style.position = 'relative';
    input.after(caja);
    let lista = [];
    let sel = -1;
    const pintar = () => {
      caja.innerHTML = lista.map((x, i) => `<button type="button" class="${i === sel ? 'sel' : ''}" data-i="${i}"><span>${W.esc(etiqueta(x))}</span><small>${extra(x)}</small></button>`).join('');
      caja.classList.toggle('oculto', !lista.length);
    };
    const elegir = (x) => { input.value = etiqueta(x); caja.classList.add('oculto'); lista = []; alElegir(x); };
    input.setAttribute('autocomplete', 'off');
    input.addEventListener('input', () => {
      const todas = typeof opciones === 'function' ? opciones() : opciones;
      lista = input.value.trim() ? W.buscar(todas, input.value, etiqueta).slice(0, max) : [];
      sel = -1;
      pintar();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { sel = Math.min(lista.length - 1, sel + 1); pintar(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); pintar(); e.preventDefault(); }
      else if (e.key === 'Enter') {
        const todas = typeof opciones === 'function' ? opciones() : opciones;
        const x = lista[sel] ?? lista[0] ?? W.buscar(todas, input.value, etiqueta)[0];
        if (x) elegir(x);
        e.preventDefault();
      } else if (e.key === 'Escape') caja.classList.add('oculto');
    });
    caja.addEventListener('mousedown', (e) => {
      const b = e.target.closest('button');
      if (b) { e.preventDefault(); elegir(lista[Number(b.dataset.i)]); }
    });
    input.addEventListener('blur', () => setTimeout(() => caja.classList.add('oculto'), 150));
  };

  W.cargando = (el, texto = 'Cargando datos…') => { el.innerHTML = `<p class="nota">⏳ ${texto}</p>`; };
  W.error = (el, e) => { el.innerHTML = `<div class="tarjeta aviso-mal">❌ ${W.esc(e.message || e)}. Prueba de nuevo en unos minutos.</div>`; };
})();
