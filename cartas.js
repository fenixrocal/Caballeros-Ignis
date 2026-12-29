// 🎴 Cartas de la Orden: catálogo de datos/cartas.json (tools/exportar-cartas.js en el bot), armado con el kit de cartas
// del dueño (img/cartas/). Cada carta se dibuja a 750 × 1050 y se escala; las fotos son las de la Armería si existen.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const RAREZA = { comun: 'Común', 'poco-comun': 'Poco común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' };
  const ORDEN_R = Object.keys(RAREZA);
  const POR_QUE = {
    arma: { comun: 'Se vende en muchas tiendas.', 'poco-comun': 'Se vende en pocas tiendas o en un solo sistema.', rara: 'No se vende: sale como botín o de misiones.', epica: 'No se vende: se fabrica (crafteo).', legendaria: 'Muy difícil de conseguir.' },
    nave: { comun: 'Se compra con aUEC en muchas tiendas.', 'poco-comun': 'Se compra con aUEC en 1 o 2 tiendas.', rara: 'No se compra con aUEC en el juego.', epica: 'Nave grande que se compra en el juego.', legendaria: 'Nave capital o grande que no se vende en el juego.' },
    wikelo: { comun: 'Un trato sencillo de Wikelo.', 'poco-comun': 'Un trato de Wikelo con algo de trabajo.', rara: 'Un trato de Wikelo que pide bastante.', epica: 'Un trato de Wikelo difícil.', legendaria: 'De los tratos más difíciles de Wikelo.' },
  };
  // Por qué tiene esa rareza. En naves depende del tamaño: las capitales son legendarias aunque se vendan
  const porQue = (c, tipo) => {
    if (tipo === 'nave') {
      if (c.concepto) return 'Nave en concepto: todavía no vuela en el juego. Solo se gana en eventos de la Orden.';
      const tam = (c.datos || []).find((d) => d[0] === 'Tamaño')?.[1];
      if (c.r === 'legendaria') return tam === 'Capital' ? `Nave capital: de las más grandes del juego${/No se vende/.test(c.proc || '') ? ', y no se vende' : ''}.` : 'Nave grande que no se vende en el juego.';
      if (c.r === 'epica') return 'Nave grande que se compra con aUEC en el juego.';
    }
    return POR_QUE[tipo][c.r];
  };
  const SIMBOLO = { arsenal: 'arsenal', taller: 'taller', wikelo: 'tratos-de-wikelo', flota: 'flota-de-la-orden', forja: 'forja', botiquin: 'botiquin', cronica: 'cronica' };
  const SILUETA = '<svg viewBox="0 0 200 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M10 42h120l10-8h40v12h-36l-6 6H96l-8 20H70l6-20H10z"/><path d="M60 34h40v8H60z"/><circle cx="160" cy="40" r="3" fill="currentColor"/></svg>';
  const SILUETA_A = '<svg viewBox="0 0 80 160" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><circle cx="40" cy="18" r="12"/><path d="M26 34h28l8 40-8 4-4-22v34l6 58H44l-4-44-4 44H24l6-58V56l-4 22-8-4z"/></svg>';
  const SILUETA_C = '<svg viewBox="0 0 160 60" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><rect x="20" y="22" width="90" height="16" rx="8"/><path d="M110 26h18v8h-18M128 30h20M48 22v16M44 30h12"/></svg>';
  const SILUETA_W = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M8 25L22 11L43 32L22 53L8 39L15 32ZM56 25L42 11L21 32L42 53L56 39L49 32Z"/></svg>';
  let D = null, FOTOS = {}, mostrar = 36;
  /** Crédito completo con enlace, para la ficha de la carta */
  const creditoLargo = (c) => {
    const x = !c.img && c.foto && FOTOS[c.foto]?.credito;
    return x ? `<p class="nota" style="margin:.4rem 0">📷 ${x.nota ? `${esc(x.nota)}. ` : ''}Foto de <a href="${/^https:\/\//.test(x.url || '') ? esc(x.url) : 'https://starcitizen.tools/'}" target="_blank" rel="noopener">${esc(x.autor)}</a> · ${esc(x.licencia)} · ${esc(x.fuente || 'Star Citizen Wiki')} (recortada y convertida)</p>` : '';
  };

  const foto = (c) => {
    // Naves: imagen oficial de RSI enlazada desde sus servidores (no se copia a esta web)
    if (c.captura && /^img\/naves-orden\/[a-z0-9-]+\/(\d|carta)\.webp(\?v=\d+)?$/.test(c.captura)) return c.captura; // captura del dueño en el juego (sin IA)
    if (c.img && /^https:\/\/media\.robertsspaceindustries\.com\//.test(c.img)) return c.img;
    if (c.arte && /^img\/[a-z0-9/_-]+\.webp$/.test(c.arte)) return c.arte; // ilustración propia de la Orden (Crónicas)
    const f = c.foto && FOTOS[c.foto];
    return f?.vistas?.length ? `img/armeria/${c.foto}/${f.vistas[0]}${f.movil ? '-movil' : ''}.webp` : null;
  };
  const barra = (n) => `<span class="tramos">${Array.from({ length: 12 }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</span>`;
  const valor = (v) => esc(v).replace(/ (disp\/min|m|rep\.)$/, ' <small>$1</small>');

  /** Una carta en HTML. variante: normal | holo | ignis | fotografo */
  function carta(c, variante = 'normal', fotografo = '', estampa = false) {
    const arm = c.cat === 'armadura';
    const marco = variante === 'ignis' ? `marco${arm ? '-armadura' : ''}-edicion-ignis` : `marco${arm ? '-armadura' : ''}-${c.r}`;
    const img = foto(c);
    const datos = arm
      ? c.datos.map(([e, v, b], i) => `<p class="dato" style="left:491px;top:${224 + i * 206}px"><span class="et">${esc(e)}</span><span class="va">${valor(v)}</span>${barra(b)}</p>`).join('')
      : c.datos.map(([e, v, b], i) => `<p class="dato" style="left:${[74, 290, 506][i]}px;top:682px"><span class="et">${esc(e)}</span><span class="va">${valor(v)}</span>${barra(b)}</p>`).join('');
    return `<div class="carta r-${c.r}${arm ? ' armadura' : ''}${c.img ? ' nave' : ''} v-${variante}"><div class="cv">
      ${c.concepto ? '<span class="sello-concepto">🔮 CONCEPTO</span>' : ''}<div class="ventana${c.img ? ' oficial' : ''}">${img ? `<img src="${img}" alt="" loading="lazy" decoding="async"${c.img ? ' referrerpolicy="no-referrer"' : ''}>` : `<div class="silueta">${c.cat === 'wikelo' ? SILUETA_W : c.cat === 'armadura' ? SILUETA_A : c.cat === 'cura' ? SILUETA_C : SILUETA}<b>${esc(c.cat === 'wikelo' ? 'Captura del juego' : c.n)}</b></div>`}</div>
      <img class="marco" src="img/cartas/${marco}.webp" alt="" loading="lazy" decoding="async">
      ${c.cat === 'wikelo' ? `<img class="sello" src="img/cartas/wikelo-sello-${c.r}.webp" alt="Trato de Wikelo"><p class="te-da">Wikelo te da: ${esc(c.te || '—')}</p>` : ''}
      ${c.cat === 'wikelo' && estampa ? '<img class="estampa" src="img/cartas/wikelo-estampa.webp" alt="Trato cumplido">' : ''}
      ${variante === 'holo' ? `<img class="capa holo" src="img/cartas/holo${arm ? '-armadura' : ''}.webp" alt="" loading="lazy">` : ''}
      <p class="nombre${c.n.length > 17 ? ' largo' : ''}">${esc(c.n)}</p>
      <img class="ico-cat" src="img/cartas/${SIMBOLO[c.col] || 'arsenal'}.webp" alt="">
      <p class="sub">${esc(c.sub)}</p>
      <img class="gema" src="img/cartas/gema-${c.r}.webp" alt="">
      <p class="rareza">${RAREZA[c.r]}</p>
      ${datos}
      <p class="como">◈ Cómo se consigue</p><p class="proc">${esc(c.proc)}</p>
      ${variante === 'ignis' ? '<p class="ignis-et">EDICIÓN IGNIS</p><p class="ignis-logro">Logro de la Orden</p>' : ''}
      ${variante === 'fotografo' ? `<img class="banda" src="img/cartas/banda-fotografo.webp" alt=""><p class="fotografo">Captura de: ${esc(fotografo || 'tu nombre')}</p>` : ''}
      <img class="simbolo" src="img/cartas/${SIMBOLO[c.col] || 'arsenal'}.webp" alt="">
      <p class="coleccion">${esc(D.colecciones[c.col] || c.col)}</p>
      <p class="numero">${String(c.num).padStart(3, '0')} / ${c.de}</p>
      <p class="credito">${c.arte ? 'Ilustración de las Crónicas de Fénix · Caballeros Ignis' : c.captura ? 'Captura: FenixRocal · Caballeros Ignis · Star Citizen® · Made By The Community' : c.img ? 'Imagen oficial de RSI · Made By The Community · © Cloud Imperium / RSI' : c.foto && FOTOS[c.foto]?.credito ? `${/conjunto/.test(FOTOS[c.foto].credito.nota || '') ? 'Conjunto · ' : FOTOS[c.foto].credito.nota ? 'Variante · ' : ''}Foto: ${esc(FOTOS[c.foto].credito.autor)} (${esc(FOTOS[c.foto].credito.licencia)}) · © CIG / RSI` : 'Made By The Community · © Cloud Imperium / RSI'}</p>
      ${variante === 'ignis' ? '<img class="escudo" src="img/escudo-orden.webp" alt="">' : '<img class="fenix" src="img/cartas/fenix-naranja.webp" alt="">'}
    </div></div>`;
  }

  /** Reverso de Wikelo: con el lacre, o sin él para la animación */
  // Reverso: los tratos de Wikelo tienen el suyo (con lacre); las demás, el de Cartas de la Orden
  const reverso = (conLacre = true, c = abierta) => (c?.cat === 'wikelo'
    ? `<div class="carta"><div class="cv"><img class="capa" src="img/cartas/wikelo-reverso${conLacre ? '' : '-sin-lacre'}.webp" alt="Reverso de Tratos de Wikelo"></div></div>`
    : '<div class="carta"><div class="cv"><img class="capa" src="img/cartas/reverso.webp" alt="Reverso de Cartas de la Orden"></div></div>');
  /** ▶️ ¡Carta nueva!: el reverso brilla con el color de su rareza, tiembla, estalla en chispas y gira. Más fuerte cuanto más rara. */
  function animarNueva(c) {
    const g = $('cr-grande');
    const nivel = ORDEN_R.indexOf(c.r); // 0 común … 4 legendaria
    const n = 10 + nivel * 6;
    const chispas = Array.from({ length: n }, (_, i) => `<i style="--a:${(i * 360) / n}deg;--d:${110 + (i % 4) * 45 + nivel * 25}px"></i>`).join('');
    g.innerHTML = `<div class="cr-volteo nueva n${nivel}" style="--rc:${COLOR_R[c.r]}"><div class="cara dorso">${reverso(false, c)}<div class="carta lacre-capa"><div class="cv"><div class="aura"></div><div class="chispas">${chispas}</div></div></div></div><div class="cara frente">${carta(c, 'normal')}<p class="cr-nueva-et">${nivel >= 3 ? '¡' + RAREZA[c.r].toUpperCase() + '!' : '¡CARTA NUEVA!'}</p></div></div>`;
    escalar(g);
    requestAnimationFrame(() => g.querySelector('.cr-volteo').classList.add('jugar'));
  }
  const COLOR_R = { comun: '#a1a7ab', 'poco-comun': '#2ecc71', rara: '#7fd1c7', epica: '#e67e22', legendaria: '#f1c40f' };
  /** ¡Trato cumplido!: llega boca abajo, cae el lacre, se rompe en chispas, gira al frente y cae la estampa */
  function animarTrato(c) {
    const g = $('cr-grande');
    const chispas = Array.from({ length: 18 }, (_, i) => `<i style="--a:${i * 20}deg;--d:${120 + (i % 3) * 60}px"></i>`).join('');
    g.innerHTML = `<div class="cr-volteo" style="--rc:${COLOR_R[c.r]}"><div class="cara dorso">${reverso(false)}<div class="carta lacre-capa"><div class="cv"><img class="lacre" src="img/cartas/wikelo-lacre.webp" alt=""><div class="chispas">${chispas}</div></div></div></div><div class="cara frente">${carta(c, 'normal', '', true)}</div></div>`;
    escalar(g);
    requestAnimationFrame(() => g.querySelector('.cr-volteo').classList.add('jugar'));
  }

  // La escala de cada carta según el ancho que tiene en pantalla
  const escalar = (raiz) => raiz.querySelectorAll('.carta').forEach((el) => el.style.setProperty('--k', (el.clientWidth / 750).toFixed(4)));
  const ro = new ResizeObserver((e) => e.forEach((x) => escalar(x.target)));

  function filtrar() {
    const q = norm($('cr-q').value), col = $('cr-col').value, r = $('cr-r').value;
    return D.cartas.filter((c) => !c.secreta && (!col || c.col === col || (col === '_terrestre' && c.terrestre)) && (!r || c.r === r) && (!q || norm(`${c.n} ${c.sub} ${c.te || ''}`).includes(q)))
      .sort(ORDEN[$('cr-orden')?.value] || ORDEN.rareza);
  }
  // Orden de la lista (26 de diciembre de 2026): rareza (de fábrica), nombre, número dentro de su colección
  const ORDEN = {
    rareza: (a, b) => ORDEN_R.indexOf(b.r) - ORDEN_R.indexOf(a.r) || a.col.localeCompare(b.col) || a.num - b.num,
    nombre: (a, b) => a.n.localeCompare(b.n, 'es', { numeric: true }),
    numero: (a, b) => a.col.localeCompare(b.col) || a.num - b.num,
    rara: (a, b) => ORDEN_R.indexOf(a.r) - ORDEN_R.indexOf(b.r) || a.n.localeCompare(b.n, 'es'),
  };
  /** Botones de colección: tocar uno es lo mismo que elegirla en «Colección» */
  function chipsColecciones() {
    const caja = $('cr-cols'); if (!caja) return;
    const col = $('cr-col').value;
    caja.innerHTML = [['', 'Todas', D.cartas.filter((c) => !c.secreta).length, null], ...Object.entries(D.colecciones).map(([k, n]) => [k, n, D.cartas.filter((c) => c.col === k && !c.secreta).length, SIMBOLO[k]]).filter(([, , n2]) => n2)]
      .map(([k, n, cuantas, ico]) => `<button type="button" data-col="${esc(k)}" aria-pressed="${col === k}">${ico ? `<img src="img/cartas/${ico}.webp" alt="">` : '🗂️'}<span>${esc(n)}</span><small>${cuantas}</small></button>`).join('');
  }
  function pintar() {
    const lista = filtrar();
    $('cr-cuenta').textContent = `${lista.length} carta${lista.length === 1 ? '' : 's'} de ${D.cartas.filter((c) => !c.secreta).length}`;
    chipsColecciones();
    $('cr-rejilla').innerHTML = lista.slice(0, mostrar).map((c) => `<button type="button" class="cr-item" data-carta="${esc(c.id)}" aria-label="${esc(c.n)} · ${RAREZA[c.r]}">${carta(c)}</button>`).join('') || '<div class="vacio">Ninguna carta con esos filtros.</div>';
    $('cr-mas').classList.toggle('oculto', lista.length <= mostrar);
    $('cr-mas').textContent = `Ver más (${lista.length - mostrar})`;
    escalar($('cr-rejilla'));
  }

  // Detalle con inclinación 3D y variantes
  let abierta = null, variante = 'normal';
  function abrir(c) {
    abierta = c; variante = 'normal';
    $('cr-fondo').classList.remove('oculto'); $('cr-detalle').classList.remove('oculto');
    pintarDetalle();
    document.body.classList.add('menu-abierto');
    history.replaceState(null, '', `?carta=${encodeURIComponent(c.id)}`);
  }
  function pintarDetalle() {
    const c = abierta;
    const tipo = c.cat === 'wikelo' ? 'wikelo' : c.cat === 'nave' ? 'nave' : 'arma';
    $('cr-detalle').innerHTML = `<button type="button" class="cr-cerrar" id="cr-cerrar" aria-label="Cerrar">✕</button>
      <div class="cr-grande" id="cr-grande">${variante === 'reverso' ? reverso(true, c) : carta(c, variante)}</div>
      <div class="cr-info"><h2>${esc(c.n)}</h2><p class="nota" style="margin-top:0">${esc(c.sub)}</p>
        <p><img src="img/cartas/gema-${c.r}.webp" alt="" width="26" height="26" style="vertical-align:middle"> <b>${RAREZA[c.r]}</b> · ${esc(porQue(c, tipo))}</p>
        ${c.te ? `<p>🎁 Wikelo te da: <b>${esc(c.te)}</b></p>` : ''}
        <p>📍 ${esc(c.proc)}${c.wikelo ? ` · trato «${esc(c.wikelo)}» (<a href="wikelo.html">ver en Wikelo</a>)` : ''}</p>
        <div class="cr-variantes" role="group" aria-label="Variantes">${[['normal', 'Normal'], ['holo', '✨ Holo'], ['ignis', '🔥 Edición Ignis'], ['fotografo', '📸 Fotógrafo'], ['reverso', '↩️ Reverso'], c.cat === 'wikelo' ? ['cumplido', '▶️ ¡Trato cumplido!'] : ['nueva', '▶️ ¡La conseguiste!']].map(([v, t]) => `<button type="button" data-variante="${v}" class="${v === variante ? 'activa' : ''}">${t}</button>`).join('')}</div>
        ${creditoLargo(c)}<p class="nota">Las variantes Holo, Edición Ignis y del Fotógrafo se ganan en Discord con <code>/carta</code> (solo miembros de la Orden).</p>
        ${c.cat === 'nave' ? `<p><a class="boton secundario chico" href="naves.html">🚀 Ver en Naves</a> ${/^https:\/\/robertsspaceindustries\.com\//.test(c.url || '') ? `<a class="boton secundario chico" href="${esc(c.url)}" target="_blank" rel="noopener">Ficha oficial en RSI ↗</a>` : ''}</p><p class="nota">Imagen oficial de Roberts Space Industries · © Cloud Imperium.</p>` : c.cat === 'cronica' ? '<p><a class="boton secundario chico" href="cronica.html">📕 Leer la Crónica</a></p>' : c.cat === 'wikelo' ? '<p><a class="boton secundario chico" href="wikelo.html">🦎 Ver el trato en Wikelo</a></p>' : (c.cat === 'armadura' || c.cat === 'cura' ? `<p><a class="boton secundario chico" href="equipo.html">🛡️ Ver en Equipo</a></p>` : `<p><a class="boton secundario chico" href="armeria.html">🔫 Ver en la Armería</a></p>`)}
      </div>`;
    escalar($('cr-grande'));
    requestAnimationFrame(() => escalar($('cr-grande')));
    giro.boton();
  }
  function cerrar() {
    abierta = null;
    $('cr-fondo').classList.add('oculto'); $('cr-detalle').classList.add('oculto');
    document.body.classList.remove('menu-abierto');
    history.replaceState(null, '', location.pathname);
  }
  // 📱 Inclinar la carta moviendo el celular (giroscopio), como en los juegos de realidad aumentada.
  // La posición en que lo tienes al abrir la carta es «derecha»; se inclina según lo muevas desde ahí.
  const giro = (() => {
    let activo = false, base = null, meta = [0, 0], ahora = [0, 0], anim = 0;
    const puede = 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pidePermiso = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'; // iPhone / iPad
    const lim = (x, m) => Math.max(-m, Math.min(m, x));
    function al(e) {
      if (!abierta || e.beta == null || e.gamma == null) return;
      if (!base) base = [e.beta, e.gamma];
      meta = [lim(e.gamma - base[1], 30) * 0.6, lim(e.beta - base[0], 30) * -0.45]; // grados de la carta
      if (!anim) anim = requestAnimationFrame(paso);
    }
    function paso() {
      anim = 0;
      const g = document.querySelector('#cr-grande .carta');
      if (!g || !abierta) return;
      ahora = ahora.map((v, i) => v + (meta[i] - v) * 0.18);
      g.style.transform = `rotateY(${ahora[0].toFixed(2)}deg) rotateX(${ahora[1].toFixed(2)}deg)`;
      g.style.setProperty('--brillo-x', (50 + ahora[0] * 2).toFixed(1) + '%');
      g.style.setProperty('--brillo-y', (50 - ahora[1] * 2).toFixed(1) + '%');
      if (Math.abs(meta[0] - ahora[0]) + Math.abs(meta[1] - ahora[1]) > 0.05) anim = requestAnimationFrame(paso);
    }
    function encender() {
      if (activo) return;
      activo = true;
      addEventListener('deviceorientation', al);
      try { localStorage.setItem('cartas-giro', '1'); } catch {}
      document.getElementById('cr-giro')?.remove();
    }
    async function pedir() {
      try { if ((await DeviceOrientationEvent.requestPermission()) === 'granted') encender(); else { const b = document.querySelector('[data-giro]'); if (b) b.textContent = '📱 Safari no dio permiso (Ajustes → Safari → Movimiento y orientación)'; } } catch { }
    }
    return {
      // Al abrir una carta: en Android se enciende solo; en iPhone, la primera vez hay que tocar el botón.
      boton() {
        base = null; ahora = [0, 0];
        if (!puede) return;
        if (activo) return;
        if (!pidePermiso) return encender();
        const info = document.querySelector('.cr-info .cr-variantes');
        if (info && !document.getElementById('cr-giro')) info.insertAdjacentHTML('beforebegin', '<p id="cr-giro"><button type="button" class="boton secundario chico" data-giro>📱 Mover la carta con el celular</button></p>');
      },
      pedir,
      quieto() { base = null; },
    };
  })();
  document.addEventListener('click', (e) => { if (e.target.closest('[data-giro]')) giro.pedir(); });

  const inclinar = (e) => {
    const g = document.querySelector('#cr-grande .carta');
    if (!g || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    g.style.transform = Math.abs(x) > 0.7 || Math.abs(y) > 0.7 ? '' : `rotateY(${x * 16}deg) rotateX(${-y * 12}deg)`;
    g.style.setProperty('--brillo-x', (50 + x * 70).toFixed(1) + '%'); g.style.setProperty('--brillo-y', (50 + y * 70).toFixed(1) + '%');
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-carta]');
    if (b) return abrir(D.cartas.find((c) => c.id === b.dataset.carta));
    const v = e.target.closest('[data-variante]');
    if (v) {
      if (v.dataset.variante === 'cumplido') return animarTrato(abierta);
      if (v.dataset.variante === 'nueva') return animarNueva(abierta);
      variante = v.dataset.variante; return pintarDetalle();
    }
    if (e.target.id === 'cr-cerrar' || e.target.id === 'cr-fondo' || e.target.id === 'cr-detalle') return cerrar();
    if (e.target.id === 'cr-mas') { mostrar += 36; pintar(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierta) cerrar(); });
  window.addEventListener('resize', () => { if (abierta) escalar($('cr-grande')); });
  document.addEventListener('pointermove', (e) => { if (abierta && e.pointerType === 'mouse') inclinar(e); });
  document.addEventListener('touchmove', (e) => { if (abierta && e.target.closest?.('#cr-grande')) inclinar(e.touches[0]); }, { passive: true });
  // Si el celular se gira (vertical / horizontal), lo de ahora vuelve a ser «derecha».
  addEventListener('orientationchange', () => giro.quieto());

  // Las cartas también se dibujan en otras páginas ("Mi álbum"): window.CartasIgnis.listo → { carta, escalar, D }
  const carga = Promise.all([Ignis.datos('cartas'), Ignis.datos('armeria-fotos').catch(() => ({}))]).then(([d, fotos]) => { D = d; FOTOS = fotos || {}; return d; });
  window.CartasIgnis = { listo: carga.then((d) => ({ D: d, carta, escalar, RAREZA, ORDEN_R })) };
  if (!$('cr-rejilla')) return; // en otra página solo se presta el dibujo
  carga.then((d) => {
    $('cr-col').innerHTML += Object.entries(d.colecciones).filter(([k]) => d.cartas.some((c) => c.col === k && !c.secreta)).map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('') + '<option value="_terrestre">🚙 Vehículos terrestres (Flota)</option>';
    $('cr-r').innerHTML += ORDEN_R.map((r) => `<option value="${r}">${RAREZA[r]}</option>`).join('');
    $('cr-leyenda').innerHTML = ORDEN_R.map((r) => `<span class="chip"><img src="img/cartas/gema-${r}.webp" alt="">${RAREZA[r]} · ${d.cartas.filter((c) => c.r === r && !c.secreta).length}</span>`).join('');
    for (const id of ['cr-q', 'cr-col', 'cr-r', 'cr-orden']) $(id)?.addEventListener(id === 'cr-q' ? 'input' : 'change', () => { mostrar = 36; pintar(); });
    $('cr-cols')?.addEventListener('click', (e) => { const b = e.target.closest('[data-col]'); if (!b) return; $('cr-col').value = b.dataset.col; mostrar = 36; pintar(); });
    // 🔍 Cartas grandes (se recuerda)
    const grande = (on) => { document.body.classList.toggle('cr-grandes', on); const b = $('cr-tam'); if (b) { b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🔍 Cartas normales' : '🔍 Cartas grandes'; } escalar($('cr-rejilla')); };
    try { grande(localStorage.getItem('cartas-grandes') === '1'); } catch {}
    $('cr-tam')?.addEventListener('click', () => { const on = !document.body.classList.contains('cr-grandes'); try { localStorage.setItem('cartas-grandes', on ? '1' : '0'); } catch {} grande(on); });
    pintar();
    ro.observe($('cr-rejilla'));
    const pedida = new URLSearchParams(location.search).get('carta');
    if (pedida) { const c = d.cartas.find((x) => x.id === pedida); if (c) { const pv = new URLSearchParams(location.search).get('variante'); abrir(c); if (['holo', 'ignis', 'fotografo'].includes(pv)) { variante = pv; pintarDetalle(); } } }
  }).catch((e) => Ignis.error($('cr-rejilla'), e));
})();
