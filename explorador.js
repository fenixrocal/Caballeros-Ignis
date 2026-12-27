// 🪐 Explorador de sistemas (Caballeros Ignis, 25 de diciembre de 2026, pedido del dueño: «una web que diga dónde minar»)
// Diseño propio: planetas dibujados con CSS (nada de imágenes de CIG). Datos: datos/mineria.json (SCMDB):
// cada mineral trae dónde sale (lugar, sistema, tipo), con qué (nave, ROC o a mano), qué parte de las rocas lo traen
// («rocas») y cuánto de la roca es ese mineral («pct»). Aquí se da vuelta: cada lugar con todo lo que se saca ahí.
(() => {
  const $ = (id) => document.getElementById(id);
  const { num, esc } = Ignis;
  const METODO = { nave: ['🚀', 'Con nave'], roc: ['🚙', 'Con ROC'], mano: ['⛏️', 'A mano'] };
  const RAREZA = { common: 'Común', uncommon: 'Poco común', rare: 'Raro', epic: 'Épico', legendary: 'Legendario' };
  const ORDEN_R = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  const TIPO = { moon: 'Luna', planet: 'Planeta', belt: 'Cinturón', lagrange: 'Punto Lagrange', cluster: 'Asteroides', cave: 'Cueva', event: 'Evento', special: 'Especial' };
  const CAL = { nave: 'shipmineables', roc: 'groundmineables', mano: 'fpsmineables' };
  // De qué planeta es cada luna (los nombres de Pyro ya lo dicen: «Pyro V-a (Ignis)»)
  const PADRE = { Cellin: 'Crusader', Daymar: 'Crusader', Yela: 'Crusader', 'Yela Asteroid Belt': 'Crusader', Aberdeen: 'Hurston', Arial: 'Hurston', Ita: 'Hurston', Magda: 'Hurston', Calliope: 'microTech', Clio: 'microTech', Euterpe: 'microTech', Lyria: 'ArcCorp', Wala: 'ArcCorp' };
  const ORDEN_P = ['Hurston', 'Crusader', 'ArcCorp', 'microTech', 'Pyro I', 'Pyro II', 'Pyro III', 'Pyro IV', 'Pyro V', 'Pyro VI'];
  const est = { sis: 'Stanton', act: '', min: '', lugar: null };
  let VISTA = (() => { try { return localStorage.getItem('explorador-vista') || (innerWidth >= 900 ? 'orbitas' : 'tarjetas'); } catch { return 'tarjetas'; } })();
  let D = null, LUG = new Map(); // "sistema|lugar" → { sistema, lugar, tipo, recursos: [...] }

  const tono = (t) => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const padreDe = (l) => PADRE[l.lugar] || (l.lugar.match(/^(Pyro [IVX]+)(?:-[a-f])?\b/) || [])[1] || null;
  const corto = (n) => n.replace(/^Pyro [IVX]+-[a-f] \((.+)\)$/, '$1').replace(/^Pyro ([IVX]+) \((.+)\)$/, '$2');
  const rango = (r, met) => { const c = D.calidad?.[CAL[met]]; const q = c?.[r.rareza]?.default ?? c?.default; return q ? `${num(q.min)}–${num(q.max)}` : '—'; };

  function armar() {
    for(const info of window.AtlasIgnis?.lugares || []){
      const k=info.sistema+'|'+info.lugar;
      LUG.set(k,{...info,k,recursos:[]});
    }
    for (const m of D.minerales) {
      for (const [met, l] of Object.entries(m.lugares || {})) {
        for (const x of l) {
          const k = `${x.sistema}|${x.lugar}`;
          if (!LUG.has(k)) LUG.set(k, { k, sistema: x.sistema, lugar: x.lugar, tipo: x.tipo, recursos: [] });
          LUG.get(k).recursos.push({ clave: m.clave, nombre: m.nombre, rareza: m.rareza, met, rocas: x.rocas, pct: x.pct });
        }
      }
    }
    for (const l of LUG.values()) l.recursos.sort((a, b) => b.rocas - a.rocas || ORDEN_R.indexOf(a.rareza) - ORDEN_R.indexOf(b.rareza));
  }
  const visibles = (l) => l.recursos.filter((r) => (!est.act || r.met === est.act) && (!est.min || r.clave === est.min));

  function tile(l) {
    const v = visibles(l);
    const clase = l.tipo === 'moon' ? 'luna' : ['belt', 'lagrange', 'cluster'].includes(l.tipo) ? 'cint' : l.tipo === 'cave' ? 'cueva' : '';
    const top = est.min && v[0] ? `<span class="ex-top">${num(v[0].rocas * 100)} %</span>` : '';
    return `<button type="button" class="ex-l${est.lugar === l.k ? ' on' : ''}${(est.act || est.min) && !v.length ? ' apagado' : ''}" data-l="${esc(l.k)}" title="${esc(l.lugar)}">${top}<span class="ex-esfera ${clase}" style="--h:${tono(l.lugar)}"></span><b>${esc(corto(l.lugar))}</b><small>${esc(TIPO[l.tipo] || l.tipo)} · ${l.fuente&&!l.recursos.length?'Minería sin datos':v.length+' '+(v.length===1?'recurso':'recursos')}</small></button>`;
  }

  function mapa() {
    const l = [...LUG.values()].filter((x) => x.sistema === est.sis);
    const grupos = new Map();
    for (const x of l) {
      const p = x.tipo === 'planet' ? x.lugar.replace(/ \(.+\)$/, '') : padreDe(x);
      const g = p ? `🪐 ${p}` : ['belt', 'lagrange', 'cluster'].includes(x.tipo) ? '☄️ Cinturones, asteroides y puntos Lagrange' : '✨ Cuevas, eventos y lugares especiales';
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push(x);
    }
    const peso = (g) => { const i = ORDEN_P.findIndex((p) => g === `🪐 ${p}`); return i < 0 ? (g.startsWith('🪐') ? 50 : g.startsWith('☄️') ? 80 : 90) : i; };
    return [...grupos.entries()].sort((a, b) => peso(a[0]) - peso(b[0]) || a[0].localeCompare(b[0])).map(([g, xs]) => `<div class="ex-fila"><h3>${esc(g)}</h3>${xs.sort((a, b) => (b.tipo === 'planet') - (a.tipo === 'planet') || a.lugar.localeCompare(b.lugar, 'es', { numeric: true })).map(tile).join('')}</div>`).join('') || '<p class="nota">No hay datos de minería de este sistema.</p>';
  }

  function detalle() {
    const l = LUG.get(est.lugar);
    if (!l) {
      if (est.min) return mejores();
      return `<div class="tarjeta"><h2>👆 Toca un lugar</h2><p>Verás todo lo que se mina ahí: con nave 🚀, con ROC 🚙 o a mano ⛏️, qué parte de las rocas lo traen y su rareza.</p><p class="nota">O escribe un mineral arriba y te digo dónde hay más.</p></div>`;
    }
    if(l.fuente && !l.recursos.length)return `<div class="tarjeta"><button type="button" class="boton secundario chico" data-sis="${esc(l.sistema)}">← Volver al sistema</button>
      <h2>${esc(l.lugar)}</h2><span class="chip">${esc(l.version)} · Planeta</span>
      <p>En el mapa del juego busca un <b>Guild Hall</b> y traza una ruta al asentamiento. Allí puedes consultar los contratos de carrera. Los encargos personales se encuentran en los centros locales.</p>
      <h3>Exploración</h3><p>Los sectores agrupan asentamientos y puntos de interés. Faltan coordenadas verificadas de los sectores, las cuevas y los yacimientos. El dibujo orbital es esquemático.</p>
      <p class="nota">Sin registros mineros en este catálogo. Ningún filtro confirma la ausencia de recursos.</p>
      <p><a href="${l.guia}">Guía de Nyx I ↗</a> · <a href="${l.fuente}">Contratos de Alpha 5.0 ↗</a></p>
      <a href="crafteo.html#misiones">Buscar misiones</a> · <a href="mineria.html#firmas">Firmas del escáner</a></div>`;
    const v = visibles(l), todos = l.recursos;
    return `<div class="tarjeta"><h2>${esc(l.lugar)}</h2><p class="nota">${esc(TIPO[l.tipo] || l.tipo)} · ${esc(l.sistema)}${padreDe(l) ? ` · alrededor de ${esc(padreDe(l))}` : ''} · ${(est.act || est.min) ? `${v.length} de ${todos.length} recursos con ese filtro` : `${todos.length} recursos`}</p>
      ${(est.act || est.min) && !v.length ? '<p class="nota">Sin registros para este filtro aquí (no quiere decir que sea imposible: abajo van todos los recursos del lugar).</p>' : ''}
      <table class="ex-tabla"><thead><tr><th>Mineral</th><th></th><th>Rocas que lo traen</th><th>En la roca</th><th>Calidad</th></tr></thead><tbody>
      ${(v.length ? v : todos).map((r) => `<tr class="${r.clave === est.min ? 'marcado' : ''}"><td><span class="ex-r ${esc(r.rareza)}" title="${esc(RAREZA[r.rareza] || '')}"></span><a href="mineria.html?mineral=${esc(r.clave)}">${esc(r.nombre)}</a></td><td title="${esc(METODO[r.met]?.[1] || '')}">${METODO[r.met]?.[0] || ''}</td><td><div class="ex-dep"><span>${num(r.rocas * 100, 1)} %</span><i style="width:${Math.max(4, r.rocas * 100)}%"></i></div></td><td>~${num(r.pct)} %</td><td><small>${rango(r, r.met)}</small></td></tr>`).join('')}
      </tbody></table>
      <p class="nota">«Rocas que lo traen» = de cada 100 rocas de ese tipo, cuántas tienen este mineral. «En la roca» = qué parte de la roca es ese mineral. La calidad exacta se ve al escanear la roca en el juego.</p>
      <p><a class="boton secundario" href="minero.html">⚙️ Arma tu nave minera</a> <a class="boton secundario" href="mineria.html#firmas">📡 ¿Qué es esa firma?</a></p></div>`;
  }

  /** Con un mineral elegido: los lugares con más rocas que lo traen, en los tres sistemas */
  function mejores() {
    const m = D.minerales.find((x) => x.clave === est.min);
    const l = [...LUG.values()].map((x) => ({ x, r: x.recursos.filter((r) => r.clave === est.min && (!est.act || r.met === est.act)).sort((a, b) => b.rocas - a.rocas)[0] })).filter((y) => y.r).sort((a, b) => b.r.rocas - a.r.rocas);
    return `<div class="tarjeta ex-mejor"><h2>⛏️ ¿Dónde mino ${esc(m?.nombre || '')}?</h2><p class="nota">${esc(RAREZA[m?.rareza] || '')} · los lugares con más rocas que lo traen${est.act ? ` (${METODO[est.act][1].toLowerCase()})` : ''}, en Stanton, Pyro y Nyx · ${l.length} lugar${l.length === 1 ? '' : 'es'} con registros${l.length > 1 && Math.round(l[0].r.rocas * 1000) === Math.round(l[Math.min(l.length, 12) - 1].r.rocas * 1000) ? ' · <b>todos empatan</b>: el orden no indica que uno sea mejor' : ''}</p>
      ${l.length ? '' : '<p>Sin registros para este filtro. Prueba con otro método.</p>'}
      <ol>${l.slice(0, 12).map(({ x, r }, i) => `<li>${i && Math.round(l[i - 1].r.rocas * 1000) === Math.round(r.rocas * 1000) ? '<span class="viejo" title="Igual que el de arriba">= </span>' : ''}<a href="#" data-ir="${esc(x.k)}"><b>${esc(x.lugar)}</b></a> · ${esc(x.sistema)} · ${METODO[r.met][0]} ${num(r.rocas * 100, 1)} % de las rocas</li>`).join('')}</ol>
      ${m?.refinerias?.some((r) => r.bonus > 0) ? `<p class="nota">🏭 Refínalo con ventaja en ${m.refinerias.filter((r) => r.bonus > 0).slice(0, 3).map((r) => `<b>${esc(r.nombre)}</b> (+${r.bonus} %)`).join(', ')}.</p>` : ''}
      <p><a class="boton secundario" href="mineria.html?mineral=${esc(est.min)}">Ver ${esc(m?.nombre || 'el mineral')} en Minería →</a></p></div>`;
  }

  /** 🪐 Vista de órbitas: esquema dibujado por la Orden (no está a escala ni da distancias reales).
   *  Planetas en sus órbitas con sus lunas alrededor; cinturones, puntos Lagrange y eventos en el anillo de fuera. */
  function orbitas() {
    const l = [...LUG.values()].filter((x) => x.sistema === est.sis);
    const lunas = l.filter((x) => x.tipo === 'moon');
    const nombres = [...new Set([...l.filter((x) => x.tipo === 'planet').map((x) => x.lugar.replace(/ \(.+\)$/, '')), ...lunas.map(padreDe).filter(Boolean)])]
      .sort((a, b) => (ORDEN_P.indexOf(a) + 1 || 99) - (ORDEN_P.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es', { numeric: true }));
    const otros = l.filter((x) => !['planet', 'moon'].includes(x.tipo));
    const W = 1000, H = 640, cx = W / 2, cy = H / 2, ry = 0.62, n = nombres.length;
    const rMax = 400, r0 = 120, paso = n ? (rMax - 40 - r0) / Math.max(1, n - 1) : 0;
    const estado = (x) => { const v = visibles(x); return `${est.lugar === x.k ? ' on' : ''}${(est.act || est.min) && !v.length ? ' apagado' : ''}`; };
    const cuerpo = (x, px, py, r, etq, dir = null) => { const tx = dir == null ? px : px + Math.cos(dir) * (r + 5), ty = dir == null ? py + r + 13 : py + Math.sin(dir) * (r + 5) + 4, anc = dir == null ? 'middle' : Math.cos(dir) > 0.3 ? 'start' : Math.cos(dir) < -0.3 ? 'end' : 'middle'; return `<g class="ob-c${estado(x)}" data-l="${esc(x.k)}" role="button" tabindex="0" aria-label="${esc(x.lugar)}"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" style="--h:${tono(x.lugar)}"/><text x="${tx.toFixed(1)}" y="${(ty + (dir != null && Math.abs(Math.cos(dir)) <= 0.3 ? Math.sign(Math.sin(dir)) * 8 : 0)).toFixed(1)}" text-anchor="${anc}">${esc(etq)}</text></g>`; };
    let h = `<ellipse class="ob-orb" cx="${cx}" cy="${cy}" rx="${rMax + 30}" ry="${(rMax + 30) * ry}" stroke-dasharray="3 6"/><circle class="ob-sol" cx="${cx}" cy="${cy}" r="18"/>`;
    nombres.forEach((p, i) => {
      const R = r0 + paso * i, a = -Math.PI / 2 + 0.5 + (i * 2 * Math.PI) / Math.max(n, 1) + (i % 2) * 0.35; // repartidos alrededor del sol
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R * ry;
      h += `<ellipse class="ob-orb" cx="${cx}" cy="${cy}" rx="${R.toFixed(1)}" ry="${(R * ry).toFixed(1)}"/>`;
      const propio = l.find((x) => x.tipo === 'planet' && x.lugar.replace(/ \(.+\)$/, '') === p);
      const mias = lunas.filter((x) => padreDe(x) === p);
      mias.forEach((m, j) => { const b = (j / mias.length) * 2 * Math.PI - Math.PI / 2, rr = 40; h += cuerpo(m, px + Math.cos(b) * rr, py + Math.sin(b) * rr * 0.85, 6, corto(m.lugar), b); });
      h += propio ? cuerpo(propio, px, py, 14, corto(propio.lugar)) : `<g class="ob-c sin"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="12" style="--h:${tono(p)}"/><text x="${px.toFixed(1)}" y="${(py + 26).toFixed(1)}" text-anchor="middle">${esc(p)}</text></g>`;
    });
    otros.forEach((x, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / otros.length) * 2 * Math.PI, R = rMax + 30;
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R * ry, d = 7;
      h += `<g class="ob-c ob-otro${estado(x)}" data-l="${esc(x.k)}" role="button" tabindex="0" aria-label="${esc(x.lugar)}"><path d="M${px} ${py - d}L${px + d} ${py}L${px} ${py + d}L${px - d} ${py}Z"/><text x="${px.toFixed(1)}" y="${(py + (py > cy ? 20 : -12)).toFixed(1)}" text-anchor="middle">${esc(corto(x.lugar))}</text></g>`;
    });
    return `<div class="ex-orbitas"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Esquema del sistema ${esc(est.sis)}">${h}</svg>
      <p class="nota">Esquema dibujado por la Orden: no está a escala ni dice distancias reales. Los planetas en gris no tienen registros propios (sus lunas sí). ◆ = cinturones, puntos Lagrange, cuevas y eventos.</p></div>`;
  }

  function pintar() {
    const sistemas = [...new Set([...LUG.values()].map((x) => x.sistema))].sort((a, b) => ['Stanton', 'Pyro', 'Nyx'].indexOf(a) - ['Stanton', 'Pyro', 'Nyx'].indexOf(b));
    $('in-app').innerHTML = `<datalist id="ex-minerales">${D.minerales.map((m) => `<option value="${esc(m.nombre)}">`).join('')}</datalist>
      <div class="ex-cab"><div class="ex-sis">${sistemas.map((s) => `<button type="button" data-sis="${esc(s)}" class="${s === est.sis ? 'on' : ''}">${esc(s)} <small>${[...LUG.values()].filter((x) => x.sistema === s).length}</small></button>`).join('')}</div>
      <div class="ex-act"><button type="button" data-act="" class="${!est.act ? 'on' : ''}">Todo</button>${Object.entries(METODO).map(([k, [e, n]]) => `<button type="button" data-act="${k}" class="${est.act === k ? 'on' : ''}">${e} ${n}</button>`).join('')}</div>
      <input class="ex-busca" id="ex-q" list="ex-minerales" placeholder="🔎 ¿Qué quieres minar? Quantainium, Hadanite…" value="${esc(D.minerales.find((m) => m.clave === est.min)?.nombre || '')}" autocomplete="off"></div>
      ${est.act || est.min ? '<p class="nota ex-ley"><span class="ex-ley-ap">▢</span> Los lugares atenuados no tienen registros con este filtro (sin dato no es cero).</p>' : ''}<div class="ex-vista" role="group" aria-label="Cómo ver el sistema"><button type="button" data-vista="orbitas" aria-pressed="${VISTA === 'orbitas'}" class="${VISTA === 'orbitas' ? 'on' : ''}">🪐 Órbitas</button><button type="button" data-vista="tarjetas" aria-pressed="${VISTA === 'tarjetas'}" class="${VISTA === 'tarjetas' ? 'on' : ''}">🗂️ Tarjetas</button></div>${est.sis==='Pyro' && window.AtlasIgnis ? `<nav class="tarjeta"><strong>Zonas disputadas · temporizadores</strong><p>${AtlasIgnis.zonas.map(z=>`<a href="hangar.html#zona-${z.id}">${esc(z.nombre)}</a>`).join(' · ')}</p></nav>`:''}<div class="ex-cuerpo"><div class="ex-mapa">${VISTA === 'orbitas' ? orbitas() : mapa()}</div><aside class="ex-det">${est.min && est.lugar ? mejores() : ''}${detalle()}</aside></div>
      <p class="nota ord-centro">Datos de minería del juego por <a href="https://scmdb.net" target="_blank" rel="noopener">SCMDB</a> (${esc(D.version || '')}). Los planetas están dibujados por la Orden, no son imágenes del juego.</p>`;
  }

  // Las órbitas son <g role=button>: Enter y espacio también las eligen
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-l]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sis],[data-act],[data-l],[data-ir],[data-vista]');
    if (!b || !b.closest('#in-app')) return; // dentro del Atlas: solo lo suyo
    if (b.dataset.vista) { VISTA = b.dataset.vista; try { localStorage.setItem('explorador-vista', VISTA); } catch {} return pintar(); }
    if (b.dataset.ir) { e.preventDefault(); const l = LUG.get(b.dataset.ir); est.sis = l.sistema; est.lugar = l.k; }
    else if (b.dataset.sis) { est.sis = b.dataset.sis; est.lugar = null; }
    else if (b.dataset.act != null && b.hasAttribute('data-act')) est.act = b.dataset.act;
    else if (b.dataset.l) est.lugar = est.lugar === b.dataset.l ? null : b.dataset.l;
    history.replaceState(null, '', `?${new URLSearchParams(Object.entries({ sistema: est.sis, mineral: est.min, metodo: est.act, lugar: est.lugar ? est.lugar.split('|')[1] : '' }).filter(([, v]) => v))}${location.hash}`);
    pintar();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'ex-q') return;
    const q = Ignis.normalizar(e.target.value);
    est.min = q ? D.minerales.find((m) => Ignis.normalizar(m.nombre) === q || Ignis.normalizar(m.nombre).startsWith(q))?.clave || '' : '';
    est.lugar = null;
    pintar();
    $('ex-q')?.focus();
  });

  Ignis.datos('mineria').then((d) => {
    D = d;
    armar();
    const p = new URLSearchParams(location.search);
    if (p.get('sistema')) est.sis = p.get('sistema');
    if (p.get('mineral')) est.min = D.minerales.find((m) => m.clave === p.get('mineral') || Ignis.normalizar(m.nombre) === Ignis.normalizar(p.get('mineral')))?.clave || '';
    if (p.get('metodo') && METODO[p.get('metodo')]) est.act = p.get('metodo');
    if (p.get('lugar')) { const l = [...LUG.values()].find((x) => x.lugar === p.get('lugar') && (!p.get("sistema") || x.sistema === est.sis)); if (l) { est.lugar = l.k; est.sis = l.sistema; } }
    pintar();
    // venía del enlace viejo del Explorador o de otra página: bajar a esta sección cuando el Atlas termine de acomodarse
    if (['sistema', 'mineral', 'metodo', 'lugar', 'recursos'].some((k) => p.has(k))) { let n = 0; const bajar = () => { $('recursos')?.scrollIntoView({ block: 'start', behavior: 'instant' }); if (++n < 6) setTimeout(bajar, 400); }; setTimeout(bajar, 200); }
  }).catch((e) => Ignis.error($('in-app'), e));
  // El Atlas lo llama desde la ficha de un planeta o luna («⛏️ Qué se mina»)
  window.IgnisExplorador = {
    ir(sistema, lugar) {
      if (!D) return;
      est.sis = sistema; est.lugar = null; est.min = ''; est.act = '';
      if (lugar) { const n = Ignis.normalizar(lugar), l = [...LUG.values()].find((x) => x.sistema === sistema && Ignis.normalizar(x.lugar) === n); if (l) est.lugar = l.k; }
      pintar();
      $('recursos')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    },
  };
})();
