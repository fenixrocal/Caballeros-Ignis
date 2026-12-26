// Wikelo: tratos (qué te da, qué le llevas, dónde conseguirlo, reputación) y "Mis proyectos":
// eliges un trato y vas anotando cuánto llevas de cada cosa. Se guarda en este navegador.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const GUARDA = 'wikelo-proyectos';
  let proyectos = [];
  try { proyectos = JSON.parse(localStorage.getItem(GUARDA) || '[]'); } catch (e) { proyectos = []; }
  if (!Array.isArray(proyectos)) proyectos = [];
  const guardar = () => localStorage.setItem(GUARDA, JSON.stringify(proyectos));

  const ETIQUETA = { nave: '🚀 Nave o vehículo', armadura: '🛡️ Armadura', arma: '🔫 Arma', otro: '📦 Otro', inicio: '👋 Para empezar' };
  const cant = (x) => (x.scu != null ? `${x.scu} SCU` : `×${x.c}`);
  const meta = (x) => (x.scu != null ? x.scu : x.c);
  let tipo = '';
  let D = null;

  // 🧪 Recetas de Crafteo (mismos datos de SCMDB): para lo que Wikelo pide y se fabrica
  let RECETAS = new Map();
  const num = (n, dec = 0) => Ignis.num(n, dec);
  const receta = (n) => RECETAS.get(norm(n));
  // De dónde sale lo que no es mineral (lo de Wikelo, o lo que dice el diario del juego)
  const EXTRA = {
    pouchweed: { texto: '🌿 Es una planta: se recolecta a mano en las orillas del agua de Nyx I (lo dice la guía de recolectables del diario del juego).' },
    'valakkar fang (apex)': { texto: '🐛 Colmillo del Valakkar Apex, el gusano gigante: se saca al cazarlo.', pista: true },
  };
  const deDonde = (n) => {
    const w = D && D.materiales[n];
    if (w && w.donde && w.donde.length) return { texto: w.donde[0], pista: w.pista };
    return EXTRA[norm(n)] || null;
  };
  const linea = (o, veces) => {
    const total = o.cantidad * veces;
    const d = !o.recurso && deDonde(o.nombre);
    const cuanto = o.recurso
      ? `<b>${num(total, 2)} SCU</b> de ⛏️ <a href="mineria.html?mineral=${encodeURIComponent(o.nombre)}#minerales" title="Dónde se mina">${esc(o.nombre)}</a>`
      : `<b>×${num(total)}</b> 📦 ${esc(o.nombre)}${d ? `<small class="wk-sale">${/^\p{L}/u.test(d.texto) ? '📍 ' : ''}${esc(d.texto)}${d.pista ? ' <em>(pista)</em>' : ''}</small>` : ''}`;
    return `${cuanto}${o.calidad > 1 ? ` <span class="chip mal" title="La receta pide este material con calidad ${o.calidad} o más (de 1000). La calidad se ve al escanearlo.">⭐ calidad ≥ ${num(o.calidad)}</span>` : ''}`;
  };
  function bloqueReceta(n, veces = 1, abierto = false) {
    const b = receta(n);
    if (!b) return '';
    const min = b.segundos ? Math.max(1, Math.round((b.segundos * veces) / 60)) : null;
    return `<details class="wk-receta"${abierto ? ' open' : ''}><summary>🧪 Qué pide para fabricarlo${veces > 1 ? ` (para ${veces})` : ''}</summary>
      <ul>${b.ingredientes.map((i) => `<li>${i.opciones.map((o) => linea(o, veces)).join(' <b>o</b> ')}</li>`).join('')}</ul>
      <p class="nota">${min ? `⏱️ ~${min} min de fabricación · ` : ''}<a href="crafteo.html?bp=${encodeURIComponent(b.nombre)}#blueprints">Ver la receta en Crafteo</a></p></details>`;
  }

  const tratoDe = (p) => D.tratos.find((t) => t.id === p.trato);
  const proyectoDe = (t) => proyectos.find((p) => p.trato === t.id);
  const donde = (n) => (D.materiales[n] && D.materiales[n].donde) || [];
  const esPista = (n) => Boolean(D.materiales[n] && D.materiales[n].pista);

  function avance(t, p) {
    let hecho = 0, total = 0;
    for (const x of t.pide) { total += meta(x); hecho += Math.min(p.progreso[x.n] || 0, meta(x)); }
    return { hecho, total, pct: total ? Math.floor((hecho / total) * 100) : 100 };
  }
  const barra = (pct) => `<div class="wk-barra"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>`;

  function bloqueDonde(n, t) {
    let lineas = donde(n);
    if (t && t.planos.includes(n)) lineas = ['📐 Este mismo trato te da el plano al aceptarlo: fabrícalo (receta en la página Crafteo) y entrégaselo.', ...lineas.filter((l) => !l.startsWith('📐 Wikelo te da el plano'))];
    if (!lineas.length) return '';
    return `<details class="wk-donde"><summary>📍 Dónde conseguirlo${esPista(n) ? ' <em>(pista)</em>' : ''}</summary><ul>${lineas.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></details>`;
  }

  function tarjeta(t) {
    const p = proyectoDe(t);
    const chips = [
      `<span class="chip">${ETIQUETA[t.tipo] || '📦 Otro'}</span>`,
      t.rep ? `<span class="chip bien">⭐ +${t.rep} reputación</span>` : '<span class="chip">⭐ No da reputación</span>',
      t.nivel ? `<span class="chip mal">🔒 Necesitas ser: ${esc(t.nivel)} (${t.nivelRep})</span>` : '',
      t.unaVez ? '<span class="chip">1️⃣ Solo una vez</span>' : '',
      t.planos.length ? '<span class="chip bien">📐 Da un plano</span>' : '',
      t.pide.some((x) => receta(x.n)) ? '<span class="chip">🧪 Algo se fabrica</span>' : '',
    ].join('');
    const da = t.da.map((x) => `<li><span>${esc(x.n)}</span><b>${x.c > 1 ? '×' + x.c : ''}</b></li>`).join('') +
      (t.azar ? `<li><span>🎲 Un premio al azar entre ${t.azar.n} (${esc(t.azar.ejemplos.slice(0, 3).join(', '))}…)</span></li>` : '');
    return `<article class="tarjeta wk-trato${p ? ' marcado' : ''}">
      <h3>${esc(t.titulo)}</h3>
      <div class="chips">${chips}</div>
      <h4>🎁 Te da</h4>
      <ul class="wk-lista wk-da">${da}</ul>
      ${t.planos.length ? `<h4>📐 Al aceptar te da el plano de</h4><ul class="wk-lista wk-da">${t.planos.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
      <button type="button" class="boton secundario" data-pide="${esc(t.id)}">Ver requisitos · ${t.pide.length} tipos</button>
      ${p ? `<progress max="100" value="${avance(t,p).pct}" aria-label="Materiales reunidos"></progress>` : ''}
      <template>      <ul class="wk-lista wk-pide">${t.pide.map((x) => `<li><div class="wk-fila"><button type="button" data-buscar="${esc(x.n)}">${esc(x.n)}</button><b>${cant(x)}</b></div>${bloqueReceta(x.n, x.c || 1)}${bloqueDonde(x.n, t)}</li>`).join('')}</ul>
      </template>
      ${p
        ? `<button type="button" class="boton secundario wk-accion" data-abrir="${esc(t.id)}">🛠️ Ver mi proyecto (${avance(t, p).pct} %)</button>`
        : `<button type="button" class="boton wk-accion" data-crear="${esc(t.id)}">➕ Crear proyecto</button>`}
    </article>`;
  }

  function panelProyecto(p) {
    const t = tratoDe(p);
    if (!t) return `<article class="tarjeta wk-proyecto"><h3>⚠️ ${esc(p.titulo)}</h3><p>Este trato ya no está en el juego (cambió el parche).</p><button type="button" class="boton secundario" data-borrar="${esc(p.trato)}">🗑️ Borrar</button></article>`;
    const a = avance(t, p);
    const filas = t.pide.map((x, i) => {
      const llevo = p.progreso[x.n] || 0;
      const listo = llevo >= meta(x);
      const datos = `data-p="${esc(t.id)}" data-i="${i}"`;
      return `<li class="${listo ? 'listo' : ''}">
        <div class="wk-fila"><span>${listo ? '✅' : '⏳'} ${esc(x.n)}</span>
          <span class="wk-contador">
            <button type="button" data-mas="-1" ${datos} aria-label="Uno menos">−</button>
            <input type="number" min="0" inputmode="numeric" value="${llevo}" data-poner ${datos} aria-label="Cuánto llevas de ${esc(x.n)}">
            <button type="button" data-mas="1" ${datos} aria-label="Uno más">+</button>
            <b>/ ${cant(x).replace('×', '')}</b>
          </span></div>
        ${barra(meta(x) ? (llevo / meta(x)) * 100 : 100)}
        ${listo ? '' : bloqueReceta(x.n, Math.max(1, (x.c || 1) - llevo)) + bloqueDonde(x.n, t)}
      </li>`;
    }).join('');
    return `<article class="tarjeta wk-proyecto${a.pct >= 100 ? ' completo' : ''}" id="proy-${esc(t.id)}">
      <div class="wk-proyecto-cab">
        <div><h3>🛠️ ${esc(t.titulo)}</h3>
        <p>🎁 ${esc(t.da.map((x) => x.n).join(', ') || 'Premio al azar')} · ${t.rep ? `⭐ +${t.rep} reputación` : "⭐ No da reputación"}${t.nivel ? ` · 🔒 ${esc(t.nivel)}` : ''}</p></div>
        <div class="wk-pct">${a.pct} %</div>
      </div>
      ${barra(a.pct)}
      ${a.pct >= 100 ? `<p class="wk-listo">🎉 ¡Ya tienes todo! Ve a una estación de Wikelo a entregarlo.</p>
      <p class="wk-listo">🎴 Cuando lo entregues, toma una captura y reclama tu carta en Discord (solo miembros de la Orden):
        <button type="button" class="boton chico" data-reclamar="${esc(t.titulo)}">📋 Copiar /carta reclamar</button>
        <a class="boton secundario chico" href="cartas.html">Ver las cartas</a></p>` : ''}
      <ul class="wk-lista wk-progreso">${filas}</ul>
      <button type="button" class="boton secundario wk-borrar" data-borrar="${esc(t.id)}">🗑️ Borrar proyecto</button>
    </article>`;
  }

  function pintarResumen() {
    const caja = $('wk-resumen');
    if (!caja) return;
    const falta = new Map();
    for (const p of proyectos) {
      const t = tratoDe(p);
      if (!t) continue;
      for (const x of t.pide) {
        const resta = meta(x) - Math.min(p.progreso[x.n] || 0, meta(x));
        if (resta <= 0) continue;
        const v = falta.get(x.n) || { c: 0, scu: 0 };
        if (x.scu != null) v.scu += resta; else v.c += resta;
        falta.set(x.n, v);
      }
    }
    // Materiales para fabricar lo que falta (se suman; de calidad se pide la más alta)
    const mats = new Map();
    for (const [n, v] of falta) {
      const b = receta(n);
      if (!b || !v.c) continue;
      for (const i of b.ingredientes) {
        const o = i.opciones[0];
        if (!o) continue;
        const k = o.nombre + (i.opciones.length > 1 ? ` (o ${i.opciones.slice(1).map((x) => x.nombre).join(', ')})` : '');
        const m = mats.get(k) || { recurso: o.recurso, cantidad: 0, calidad: 0 };
        m.cantidad += o.cantidad * v.c; m.calidad = Math.max(m.calidad, o.calidad || 0);
        mats.set(k, m);
      }
    }
    const bloqueMats = mats.size
      ? `<article class="tarjeta"><h3>🧪 Para fabricar lo que te falta necesitas</h3><ul class="wk-lista">${[...mats].sort((a, b) => a[0].localeCompare(b[0])).map(([n, m]) => `<li><span>${linea({ ...m, nombre: n }, 1)}</span></li>`).join('')}</ul><p class="nota">Las cantidades ya están sumadas para todo lo que falta. ⭐ es la calidad mínima que pide la receta (de 1000): la ves al escanear el mineral.</p></article>`
      : '';
    caja.innerHTML = (falta.size
      ? `<article class="tarjeta"><h3>🧾 Lo que te falta en total (${proyectos.length} proyecto${proyectos.length > 1 ? 's' : ''})</h3><ul class="wk-lista">${[...falta].sort((a, b) => a[0].localeCompare(b[0])).map(([n, v]) => `<li><button type="button" data-buscar="${esc(n)}">${esc(n)}</button><b>${[v.c ? '×' + v.c : '', v.scu ? v.scu + ' SCU' : ''].filter(Boolean).join(' + ')}</b></li>`).join('')}</ul></article>`
      : '') + bloqueMats;
  }

  function vistaProyectos() {
    const caja = $('wk-mi-lista');
    caja.classList.toggle('oculto', tipo !== 'mios');
    if (tipo !== 'mios') return;
    if (!proyectos.length) {
      caja.innerHTML = '<div class="tarjeta vacio"><div class="emoji">🛠️</div>Todavía no tienes proyectos. Pulsa <b>➕ Crear proyecto</b> en el trato que quieras y ve anotando lo que consigas.</div>';
      return;
    }
    caja.innerHTML = `<div class="wk-proyectos">${proyectos.map(panelProyecto).join('')}</div><div id="wk-resumen"></div>
      <p class="nota">Tus proyectos se guardan en este navegador. En Discord también puedes llevarlos con <code>/wikelo crear</code> y <code>/wikelo anotar</code>.</p>`;
    pintarResumen();
  }

  function pintar() {
    vistaProyectos();
    if (tipo === 'mios') { $('wk-tratos').innerHTML = ''; $('wk-cuenta').textContent = ''; return; }
    const q = norm($('wk-q').value.trim());
    const lista = D.tratos.filter((t) => {
      if (tipo && t.tipo !== tipo) return false;
      if (!q) return true;
      return [t.titulo, ...t.da.map((x) => x.n), ...t.pide.map((x) => x.n), ...t.planos].some((s) => norm(s).includes(q));
    });
    $('wk-cuenta').textContent = `${lista.length} trato${lista.length === 1 ? '' : 's'}${q ? ' con "' + $('wk-q').value.trim() + '"' : ''}`;
    $('wk-tratos').innerHTML = lista.length ? lista.map(tarjeta).join('') : '<div class="vacio"><div class="emoji">🦎</div>No hay tratos con eso. Prueba con otra palabra.</div>';
  }

  // Cambia lo anotado y rehace solo ese proyecto (dejando abiertos los "dónde" que lo estaban)
  function cambiar(tid, i, valor) {
    const p = proyectos.find((x) => x.trato === tid);
    const t = p && tratoDe(p);
    const x = t && t.pide[Number(i)];
    if (!x) return;
    p.progreso[x.n] = Math.max(0, Math.floor(Number(valor) || 0));
    guardar();
    const viejo = document.getElementById('proy-' + tid);
    if (!viejo) return;
    const abiertos = new Set([...viejo.querySelectorAll('.wk-progreso > li')].map((li, k) => (li.querySelector('details[open]') ? k : -1)));
    viejo.outerHTML = panelProyecto(p);
    document.querySelectorAll(`#proy-${CSS.escape(tid)} .wk-progreso > li`).forEach((li, k) => { const d = li.querySelector('details'); if (d && abiertos.has(k)) d.open = true; });
    pintarResumen();
  }

  document.addEventListener('click', (e) => {
    const panel = $('wk-panel');
    const ver = e.target.closest('[data-pide]');
    if (ver) {
      const card = ver.closest('article');
      panel.querySelector('h2').textContent = card.querySelector('h3').textContent;
      panel.querySelector('section').replaceChildren(card.querySelector('template').content.cloneNode(true), card.querySelector('.wk-accion').cloneNode(true));
      panel.showModal();
      panel.scrollTop = 0;
      return;
    }
    if(panel.open && e.target.closest('[data-crear],[data-abrir],[data-buscar]')) panel.close();
    const rc = e.target.closest('[data-reclamar]');
    if (rc) {
      const texto = `/carta reclamar trato:${rc.dataset.reclamar}`;
      navigator.clipboard?.writeText(texto).then(() => { rc.textContent = '✅ Copiado: pégalo en Discord y adjunta la captura'; }, () => prompt('Copia esto y pégalo en Discord:', texto));
      return;
    }
    const b = e.target.closest('[data-buscar]');
    if (b) { $('wk-q').value = b.dataset.buscar; elegir(''); window.scrollTo({ top: $('wk-q').getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); return; }
    const pest = e.target.closest('#wk-tipos button');
    if (pest) { elegir(pest.dataset.tipo); return; }
    const c = e.target.closest('[data-crear]');
    if (c) {
      const t = D.tratos.find((x) => x.id === c.dataset.crear);
      if (t && !proyectoDe(t)) { proyectos.push({ trato: t.id, titulo: t.titulo, progreso: {}, creado: Date.now() }); guardar(); }
      abrir(c.dataset.crear);
      return;
    }
    const a = e.target.closest('[data-abrir]');
    if (a) { abrir(a.dataset.abrir); return; }
    const m = e.target.closest('[data-mas]');
    if (m) {
      const p = proyectos.find((x) => x.trato === m.dataset.p);
      const t = p && tratoDe(p);
      const x = t && t.pide[Number(m.dataset.i)];
      if (x) cambiar(m.dataset.p, m.dataset.i, (p.progreso[x.n] || 0) + Number(m.dataset.mas));
      return;
    }
    const del = e.target.closest('[data-borrar]');
    if (del) {
      const p = proyectos.find((x) => x.trato === del.dataset.borrar);
      if (p && confirm(`¿Borrar el proyecto «${p.titulo}»? Se pierde lo que llevas anotado.`)) {
        proyectos = proyectos.filter((x) => x !== p);
        guardar();
        pintar();
      }
    }
  });
  document.addEventListener('change', (e) => {
    const inp = e.target.closest('[data-poner]');
    if (inp) cambiar(inp.dataset.p, inp.dataset.i, inp.value);
  });

  function abrir(tid) {
    elegir('mios');
    const el = document.getElementById('proy-' + tid);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' });
  }
  function elegir(t) {
    tipo = t;
    document.querySelectorAll('#wk-tipos button').forEach((x) => x.classList.toggle('activa', x.dataset.tipo === t));
    $('wk-q').closest('.buscador-grande').classList.toggle('oculto', t === 'mios');
    pintar();
  }

  Ignis.cargando($('wk-tratos'), 'Cargando los tratos de Wikelo…');
  const recetas = Ignis.datos('crafteo').then((c) => {
    for (const b of c.blueprints || []) if (b.ingredientes?.length && !RECETAS.has(norm(b.nombre))) RECETAS.set(norm(b.nombre), b);
  }).catch(() => {});
  Promise.all([Ignis.datos('wikelo'), recetas]).then(([d]) => {
    D = d;
    // La lista vieja ("Lo quiero hacer") pasa a proyectos
    try {
      const viejos = JSON.parse(localStorage.getItem('wikelo-mios') || '[]');
      for (const titulo of viejos) {
        const t = d.tratos.find((x) => x.titulo === titulo);
        if (t && !proyectoDe(t)) proyectos.push({ trato: t.id, titulo: t.titulo, progreso: {}, creado: Date.now() });
      }
      if (viejos.length) { guardar(); localStorage.removeItem('wikelo-mios'); }
    } catch (e) { /* nada que pasar */ }
    $('version').innerHTML = `Datos del parche <b>${esc(d.version.split('-')[0])}</b>`;
    $('wk-estaciones').innerHTML = d.estaciones.map((s) => `<li>${esc(s)}</li>`).join('');
    $('wk-niveles').innerHTML = d.niveles.map(([n, t]) => `<li><b>${esc(t)}</b>: desde ${n} puntos</li>`).join('');
    const q = new URLSearchParams(location.search).get('q');
    if (q) $('wk-q').value = q;
    $('wk-q').addEventListener('input', pintar);
    if (location.hash === '#proyectos') elegir('mios'); else pintar();
  }).catch((e) => Ignis.error($('wk-tratos'), e));
})();
