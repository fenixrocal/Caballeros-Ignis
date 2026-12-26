// 🗺️ Ruta de capturas: lee datos/ruta-capturas.json (tools/exportar-ruta-capturas.js en el bot) y deja marcar lo capturado.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const num = (n) => Ignis.num(n);
  const ICONO = { nave: '🚀', arma: '🔫', armadura: '🛡️', componente: '🔧' };
  const NOMBRE = { nave: 'Naves', arma: 'Armas', armadura: 'Armaduras', componente: 'Componentes de nave' };
  const GUARDA = 'ruta-capturas-hecho';
  let hecho = new Set();
  try { hecho = new Set(JSON.parse(localStorage.getItem(GUARDA) || '[]')); } catch {}
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify([...hecho])); } catch {} };
  const slug = (n) => norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let D = null, conFoto = new Set(), abiertas = new Set();
  // 🚀 Expedición (26 de diciembre de 2026): una parada elegida queda arriba con lo que falta. Solo en este navegador:
  // marcar algo es «ya la capturé y la mandé»; la aprobación la da el staff en el Discord (no hay premios desde aquí).
  let EXP = (() => { try { const v = localStorage.getItem('ruta-capturas-expedicion'); return v == null ? null : Number(v); } catch { return null; } })();
  const PASOS = [
    ['grafica', 'Sube la calidad gráfica y la resolución al máximo (y quita el texto de rendimiento con r_DisplayInfo 0).'],
    ['estudio', 'Ve a la terminal de la tienda: ahí el objeto se ve en 3D sobre un fondo limpio y se puede girar.'],
    ['encuadre', 'Encuadra el objeto completo, centrado, sobre fondo liso y oscuro, sin HUD ni manos encima.'],
    ['captura', 'Toma la captura con Impr Pant: se guarda en LIVE\\ScreenShots.'],
    ['vistas', 'Saca todas las perspectivas con la misma luz y distancia.'],
    ['enviar', 'Nómbralas «Nombre exacto__perspectiva» (usa 📋 para copiar el nombre) y mándalas sin editar por el Discord.'],
  ];
  let pasos = (() => { try { return new Set(JSON.parse(localStorage.getItem('ruta-capturas-pasos') || '[]')); } catch { return new Set(); } })();
  function tutorial() {
    const hechos = PASOS.filter(([k]) => pasos.has(k)).length;
    return `<details class="tarjeta rc-tuto"${hechos < PASOS.length ? ' open' : ''}><summary>📸 Antes de salir: ${hechos} de ${PASOS.length} pasos</summary>
      <ol>${PASOS.map(([k, t]) => `<li><label><input type="checkbox" data-paso="${k}" ${pasos.has(k) ? 'checked' : ''}> ${esc(t)}</label></li>`).join('')}</ol>
      <p class="nota">Detalles y perspectivas en la <a href="guia-capturas.html">guía de capturas</a>. Solo capturas propias del juego: nada de otras webs, visores ni modelos extraídos.</p></details>`;
  }
  function expedicion() {
    const p = EXP != null && D.paradas[EXP]; if (!p) return '';
    const faltan = p.cosas.filter((c) => !listo(c));
    return `<section class="tarjeta rc-exp"><h2>🚀 Expedición en curso: ${esc(p.t)} <small>${esc([p.lugar, p.sistema].filter(Boolean).join(' · '))}</small></h2>
      ${faltan.length ? `<p>Te faltan <b>${faltan.length}</b> de ${p.cosas.length} aquí:</p><ul>${faltan.map((c) => `<li>${ICONO[c.k]} ${esc(c.n)} <button type="button" class="rc-copiar" data-nombre="${esc(c.n)}" aria-label="Copiar el nombre ${esc(c.n)}">📋</button></li>`).join('')}</ul>` : '<p>🎉 ¡Parada completa! Manda las capturas por el Discord para que el staff las revise.</p>'}
      <p class="rc-acciones"><button type="button" class="boton secundario chico" data-ir-parada="${EXP}">Ver la parada</button><button type="button" class="boton secundario chico" data-expedicion="-1">Terminar la expedición</button></p></section>`;
  }
  const clave = (c) => `${c.k}|${c.n}`;
  // Armaduras: la familia ("Antium") cuenta como lista si alguna de sus piezas ya tiene foto (antium-helmet, antium-core…)
  const familiaConFoto = (n) => [...conFoto].some((k) => k.startsWith(slug(n) + '-'));
  const conFotoYa = (c) => (c.k === 'arma' && conFoto.has(slug(c.n))) || (c.k === 'armadura' && familiaConFoto(c.n));
  const listo = (c) => c.k === 'nave' || hecho.has(clave(c)) || conFotoYa(c);

  function pintar() {
    const q = norm($('rc-q').value), k = $('rc-k').value, s = $('rc-s').value, ocultar = $('rc-ocultar').checked;
    const todas = D.paradas.flatMap((p) => p.cosas);
    const total = todas.filter((c) => !k || c.k === k), hechas = total.filter(listo).length;
    $('rc-resumen').innerHTML = '<div title="Usan la imagen oficial de RSI"><small>🚀 Naves</small><b>✅ Listas</b></div>' + ['arma', 'armadura', 'componente'].map((x) => { const l = todas.filter((c) => c.k === x); return `<div><small>${ICONO[x]} ${NOMBRE[x]}</small><b>${num(l.filter(listo).length)}</b> / ${num(l.length)}</div>`; }).join('') +
      `<div><small>🏪 Paradas</small><b>${D.paradas.length}</b></div>`;
    $('rc-progreso').style.width = `${total.length ? (hechas / total.length) * 100 : 0}%`;
    let n = 0, sistema = '';
    const html = [];
    D.paradas.forEach((p, i) => {
      if (s && p.sistema !== s) return;
      const enTienda = !q || norm(`${p.t} ${p.lugar} ${p.cuerpo} ${p.sistema}`).includes(q);
      const cosas = p.cosas.filter((c) => (!k || c.k === k) && (enTienda || norm(`${c.n} ${(c.v || []).join(' ')}`).includes(q)) && !(ocultar && listo(c)));
      if (!cosas.length) return;
      n++;
      if (p.sistema !== sistema) { sistema = p.sistema; html.push(`<h2 class="rc-sistema">🌌 ${esc(sistema || 'Otro')}</h2>`); }
      const todasAqui = p.cosas.filter((c) => !k || c.k === k);
      const faltan = todasAqui.filter((c) => !listo(c)).length;
      const grupos = ['nave', 'arma', 'armadura', 'componente'].map((x) => [x, cosas.filter((c) => c.k === x)]).filter(([, l]) => l.length);
      html.push(`<details class="rc-parada${faltan ? '' : ' lista'}" data-parada="${i}" ${abiertas.has(i) || q ? 'open' : ''}>
        <summary><span class="rc-num">${faltan ? String(n).padStart(2, '0') : '✅'}</span><span><h3>${esc(p.t)}</h3><small>${esc([p.lugar, p.cuerpo !== p.lugar ? p.cuerpo : '', p.sistema].filter(Boolean).join(' · '))}</small></span>
          <span class="rc-cuenta"><b>${faltan}</b>por capturar</span></summary>
        <div class="rc-cuerpo">${grupos.map(([x, l]) => `<div class="rc-grupo"><h4>${ICONO[x]} ${NOMBRE[x]} (${l.length})</h4>${l.map((c) => `<label class="rc-cosa${listo(c) ? ' hecha' : ''}"><input type="checkbox" data-cosa="${esc(clave(c))}" ${listo(c) ? 'checked' : ''} ${conFotoYa(c) ? 'disabled' : ''}>
            <span><b>${esc(c.n)}</b> <button type="button" class="rc-copiar" data-nombre="${esc(c.n)}" title="Copiar el nombre exacto para nombrar la captura" aria-label="Copiar el nombre ${esc(c.n)}">📋</button>${conFotoYa(c) ? '<small>✅ Ya tiene foto (de la Wiki o de la Orden)</small>' : ''}${c.v?.length ? `<small>${c.k === 'componente' ? esc(c.v.join(' · ')) : `${c.k === 'armadura' ? 'Conjuntos aquí' : 'Variantes aquí'}: ${esc(c.v.join(' · '))}`}</small>` : ''}${c.otras ? `<small>También se vende en ${c.otras} tienda${c.otras === 1 ? '' : 's'} más</small>` : ''}</span></label>`).join('')}</div>`).join('')}
          <div class="rc-acciones">${faltan ? `<button type="button" class="boton chico" data-expedicion="${i}">${EXP === i ? '✅ Expedición en curso' : '🚀 Iniciar expedición aquí'}</button>` : ''}<button type="button" class="boton secundario chico" data-copiar="${i}">📋 Copiar esta parada</button><span class="nota" data-copiado="${i}"></span></div></div></details>`);
    });
    $('rc-lista').innerHTML = tutorial() + expedicion() + html.join('') || '<div class="vacio"><div class="emoji">🎉</div>Nada pendiente con esos filtros.</div>';
  }

  document.addEventListener('change', (e) => {
    const c = e.target.dataset?.cosa;
    if (c) { if (e.target.checked) hecho.add(c); else hecho.delete(c); guardar(); pintar(); return; }
    if (['rc-k', 'rc-s', 'rc-ocultar'].includes(e.target.id)) pintar();
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'rc-q') pintar(); });
  document.addEventListener('toggle', (e) => { const i = e.target.dataset?.parada; if (i !== undefined) { if (e.target.open) abiertas.add(Number(i)); else abiertas.delete(Number(i)); } }, true);
  document.addEventListener('change', (e) => {
    const k = e.target.dataset?.paso; if (!k) return;
    if (e.target.checked) pasos.add(k); else pasos.delete(k);
    try { localStorage.setItem('ruta-capturas-pasos', JSON.stringify([...pasos])); } catch {}
    const s2 = document.querySelector('.rc-tuto summary'); if (s2) s2.textContent = `📸 Antes de salir: ${PASOS.filter(([x]) => pasos.has(x)).length} de ${PASOS.length} pasos`;
  });
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-nombre]');
    if (n) { e.preventDefault(); navigator.clipboard?.writeText(n.dataset.nombre).then(() => { n.textContent = '✅'; setTimeout(() => { n.textContent = '📋'; }, 1200); }, () => prompt('Copia el nombre:', n.dataset.nombre)); return; }
    const x = e.target.closest('[data-expedicion]');
    if (x) { const v = Number(x.dataset.expedicion); EXP = v < 0 ? null : v; try { EXP == null ? localStorage.removeItem('ruta-capturas-expedicion') : localStorage.setItem('ruta-capturas-expedicion', String(EXP)); } catch {} pintar(); if (EXP != null) document.querySelector('.rc-exp')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const ir = e.target.closest('[data-ir-parada]');
    if (ir) { const d = document.querySelector(`[data-parada="${ir.dataset.irParada}"]`); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copiar]'); if (!b) return;
    const p = D.paradas[Number(b.dataset.copiar)];
    const t = [`📸 ${p.t} (${[p.lugar, p.sistema].filter(Boolean).join(', ')})`, ...p.cosas.filter((c) => !listo(c)).map((c) => `☐ ${ICONO[c.k]} ${c.n}${c.v?.length ? ` — ${c.v.join(', ')}` : ''}`)].join('\n');
    const nota = document.querySelector(`[data-copiado="${b.dataset.copiar}"]`);
    navigator.clipboard?.writeText(t).then(() => { nota.textContent = '✅ Copiada'; }, () => prompt('Copia la lista:', t));
  });

  // 🔧 Expedición de componentes (26 de diciembre de 2026, anexo 02 → A4): plantas, enfriadores, escudos, cuánticos y
  // radares de nave que se venden (tiendas de UEX en datos/astillero.json). Cada uno va a UNA tienda: la que más
  // pendientes tiene, prefiriendo las que ya están en la ruta, para no sumar paradas.
  const TIPOS_C = { planta: 'Planta', enfriador: 'Enfriador', escudo: 'Escudo', quantum: 'Cuántico', radar: 'Radar' };
  function conComponentes(d, ast) {
    const piezas = Object.values(ast?.piezas || {}).filter((x) => TIPOS_C[x.t] && x.tiendas?.length && !/placeholder|sin nombre|^\w+_/i.test(x.n));
    const vistos = new Set(), lista = piezas.filter((x) => !vistos.has(x.n) && vistos.add(x.n));
    const porT = new Map(d.paradas.map((p) => [p.t, p]));
    const pend = new Set(lista);
    while (pend.size) {
      const cuenta = new Map();
      for (const x of pend) for (const t of x.tiendas) { const c = cuenta.get(t.t) || { t, n: 0 }; c.n++; cuenta.set(t.t, c); }
      let mejor = null;
      for (const c of cuenta.values()) { const v = c.n + (porT.has(c.t.t) ? 0.5 : 0); if (!mejor || v > mejor.v) mejor = { ...c, v }; }
      if (!mejor) break;
      let p = porT.get(mejor.t.t);
      if (!p) { p = { t: mejor.t.t, lugar: mejor.t.l || '', cuerpo: '', sistema: mejor.t.s || '', cosas: [] }; porT.set(p.t, p); d.paradas.push(p); }
      for (const x of [...pend]) if (x.tiendas.some((t) => t.t === mejor.t.t)) { p.cosas.push({ k: 'componente', n: x.n, v: [`${TIPOS_C[x.t]} S${x.tam}${x.grado ? ` · grado ${x.grado}` : ''}`] }); pend.delete(x); }
    }
    const antes = EXP != null ? d.paradas[EXP]?.t : null;
    d.paradas.sort((a, b) => (a.sistema || '~').localeCompare(b.sistema || '~')); // estable: el orden de antes se conserva dentro de cada sistema
    if (antes) EXP = d.paradas.findIndex((p) => p.t === antes);
    return d;
  }

  Promise.all([Ignis.datos('ruta-capturas'), Ignis.datos('armeria-fotos').catch(() => ({})), Ignis.datos('astillero').catch(() => null)]).then(([d, fotos, ast]) => {
    D = conComponentes(d, ast);
    conFoto = new Set(Object.keys(fotos || {}).filter((k) => fotos[k]?.vistas?.length));
    $('rc-s').innerHTML += [...new Set(d.paradas.map((p) => p.sistema).filter(Boolean))].map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    pintar();
  }).catch((e) => Ignis.error($('rc-lista'), e));
})();
