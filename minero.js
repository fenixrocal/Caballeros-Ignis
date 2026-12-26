// ⚙️ Configurador minero (diseño del dueño: minero-ignis.zip). Datos: datos/mineria.json → equipo (láseres, módulos,
// gadgets y los láseres fijos como la Pitman de la Golem) y mineras (naves con sus cabezales), de SCMDB.
// La fórmula de "¿rompo la roca?" es la misma de /mineral en Ignis: potencia × (1 − resistencia × factor) ≥ masa × 0,2.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const num = (n, d = 0) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d }).replace(/,/g, ' ');
  const DECAE_POR_MASA = 0.2;
  const GUARDA = 'minero-config';
  const ICO = {
    laser: '<path d="M6 16H24L32 24V40L24 48H6ZM23 17V47M33 32H58M40 23L51 15M40 41L51 49"/>',
    pasivo: '<path d="M32 5L55 18V46L32 59L9 46V18ZM9 18L32 32L55 18M32 32V59M21 12L44 25"/>',
    activo: '<path d="M21 52L7 44V17L30 5L52 17V24M8 17L29 29L52 17M29 29V33M59 44A15 15 0 1 1 29 44A15 15 0 1 1 59 44M44 35V44L51 48"/>',
    gadget: '<path d="M21 12H43L53 22V42L43 52H21L11 42V22ZM32 5V12M32 52V59M4 32H11M53 32H60M32 21L42 32L32 43L22 32Z"/>',
    potencia: '<path d="M37 4L12 36H29L26 60L53 26H35Z"/>',
    resistencia: '<path d="M32 5L55 14V29Q54 47 32 59Q10 47 9 29V14ZM21 27H43M21 36H43"/>',
    inestabilidad: '<path d="M4 32H13L20 14L29 51L38 7L47 43L52 32H60"/>',
    extraccion: '<path d="M32 4V35M20 23L32 35L44 23M7 33V47L32 60L57 47V33M7 33L32 46L57 33"/>',
    ventana: '<path d="M5 45A27 27 0 0 1 59 45M14 45H7M57 45H50M32 45L44 27M28 45A4 4 0 1 1 36 45A4 4 0 1 1 28 45M23 11H41"/>',
  };
  const ico = (k) => `<svg viewBox="0 0 64 64" class="mn-ico" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
  // Imágenes oficiales de RSI (Ship Matrix), con su crédito
  const RSI = 'https://media.robertsspaceindustries.com/';
  const FOTOS = { 'MISC Prospector': '7rfmcpg9qcpmm', 'Argo MOLE': 'wgai60tvwa3vs', 'Drake Golem': 'yzx7t45a965dk', 'Greycat ROC': 'kuw6hsllahest', 'Greycat ROC-DS': '9ozbp8j2455mw' };
  const corto = (n) => String(n).replace(/^(MISC|Argo|Drake|Greycat|Gatac) /, '');
  const sinLaser = (n) => String(n).replace(/ Mining Laser$/, '').replace(/ Module$/, '');
  const COLORES = ['#7fd1c7', '#2ecc71', '#e67e22', '#f1c40f', '#c39bd3', '#5dade2'];
  const colorDe = (n) => COLORES[[...String(n)].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORES.length];

  let D = null, naves = [], nave = null, cfg = null, sel = 0, conActivos = false, anterior = null;
  let gente = Number(localStorage.getItem('minero-gente')) || 1;
  // Fotos de láseres y módulos (capturas de la Orden): datos/minero-fotos.json → { "helix-ii-mining-laser": true, … }
  let FOTOS_EQ = {};
  let CAL = {}; // datos/calidad.json → planos de crafteo (láseres que se pueden fabricar)
  const slugEq = (n) => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fotoEq = (n) => (FOTOS_EQ[slugEq(n)] ? `img/minero/fotos/${slugEq(n)}.webp` : null);
  const guardadas = () => { try { return JSON.parse(localStorage.getItem(GUARDA) || '{}'); } catch { return {}; } };

  // ---------- Datos ----------
  const laserDe = (n) => D.equipo.laseres.find((l) => l.n === n) || (D.equipo.fijos || []).find((l) => l.n === n);
  const moduloDe = (n) => D.equipo.modulos.find((m) => m.n === n);
  const gadgetDe = (n) => D.equipo.gadgets.find((g) => g.n === n);
  const fijo = (nv) => (D.equipo.fijos || []).find((l) => l.nave === nv.n);
  function compatibles(nv, i) {
    const s = nv.laseres[i].s;
    if (fijo(nv)) return [fijo(nv)];
    return D.equipo.laseres.filter((l) => l.s === s && !/Lawson/i.test(l.n));
  }
  const deFabrica = (nv) => ({ cabezales: nv.laseres.map((l) => ({ laser: fijo(nv)?.n || l.n, mods: [] })), gadget: null });
  const factor = (lista, k) => lista.reduce((f, x) => f * (1 + (x?.[k] || 0) / 100), 1);

  /** Números de una configuración. activos = si cuentan los módulos activos; gadget = override */
  function calcular(c, { activos = conActivos, gadget = c.gadget } = {}) {
    const g = gadget ? gadgetDe(gadget) : null;
    const cabs = c.cabezales.map((h) => {
      const L = laserDe(h.laser);
      if (!L) return null;
      const mods = h.mods.map(moduloDe).filter((m) => m && (!m.activo || activos));
      const todo = [L, ...mods, g];
      // Láser crafteado: la calidad de los materiales cambia su potencia (Impact Force)
      const mc = h.cal != null && CAL[h.laser] ? Ignis.multCalidad(CAL[h.laser], h.cal) : {};
      return {
        pot: L.pot * (mc.weapon_damage || 1) * mods.reduce((m, x) => m * (x.mult || 1), 1),
        ext: (L.ext || 0) * mods.reduce((m, x) => m * (x.ext || 1), 1),
        res: factor(todo, 'res'),
        inst: factor(todo, 'inst'),
        ven: factor(todo, 'ven'),
        // Datos del juego (SCMDB 5.0) que se suman igual que los otros: sobrecarga, velocidad de carga óptima,
        // filtro de inertes, daño al romper y agrupación de fragmentos
        sob: factor(todo, 'sob'), vca: factor(todo, 'vca'), fil: factor(todo, 'fil'), rot: factor(todo, 'rot'), agr: factor(todo, 'agr'),
      };
    }).filter(Boolean).slice(0, Math.max(1, gente));
    const prom = (k) => cabs.reduce((s, x) => s + x[k], 0) / Math.max(1, cabs.length);
    return { cabs, pot: cabs.reduce((s, x) => s + x.pot, 0), ext: cabs.reduce((s, x) => s + x.ext, 0), res: prom('res'), inst: prom('inst'), ven: prom('ven'), sob: prom('sob'), vca: prom('vca'), fil: prom('fil'), rot: prom('rot'), agr: prom('agr') };
  }
  /** Masa máxima que rompen todos los cabezales juntos en una roca con esa resistencia (0–1) */
  const alcance = (r, res) => r.cabs.reduce((s, x) => s + Math.max(0, x.pot * (1 - res * x.res)), 0) / DECAE_POR_MASA;

  // ---------- ¿Cómo vas a minar? (lo mismo que recomienda /mineral en Discord) ----------
  // Cuantos menos láseres sobre la roca, más tiene que bajar la resistencia y abrir la ventana cada uno
  const pesos = (r = {}, activos = 1) => {
    const k = Math.sqrt(3 / Math.max(1, activos));
    return { pot: 1, res: (0.5 + Math.max(-0.4, r.res ?? 0)) * k, inst: 0.05 + (r.inst ?? 0) / 1000, ven: (0.05 + Math.max(0, r.fino ?? 0) / 3) * k };
  };
  const puntos = (p, x, potencia) => p.pot * potencia - p.res * ((x.res || 0) / 100) - p.inst * ((x.inst || 0) / 100) + p.ven * ((x.ven || 0) / 100);
  const mejores = (lista, p, potencia) => [...lista].map((x) => ({ x, v: puntos(p, x, potencia(x)) })).sort((a, b) => b.v - a.v).map((y) => y.x);
  function rocaElegida() {
    const m = D.minerales.find((x) => x.clave === $('mn-mineral').value);
    const r = { ...(m?.roca || { res: 0.3, inst: 150, fino: 0.5 }) };
    if ($('mn-res').value !== '') r.res = Math.max(0, Math.min(1, Number($('mn-res').value) / 100));
    return { m, r };
  }
  /** Configuración recomendada para una nave con esa gente: láser y módulos en los cabezales que se usan */
  function recomendar(nv, r) {
    const usados = Math.min(gente, nv.laseres.length);
    const p = pesos(r, usados);
    const lista = compatibles(nv, 0);
    const maxPot = Math.max(...lista.map((l) => l.pot), 1);
    const laser = mejores(lista, p, (l) => l.pot / maxPot)[0];
    const pasivos = mejores(D.equipo.modulos.filter((m) => !m.activo), p, (m) => ((m.mult || 1) - 1) * 2);
    const activo = mejores(D.equipo.modulos.filter((m) => m.activo), p, (m) => ((m.mult || 1) - 1) * 2)[0];
    const ran = laser?.ranuras || 0;
    const mods = [...pasivos.slice(0, Math.max(0, ran - (ran >= 3 ? 1 : 0))), ...(ran >= 3 && activo ? [activo] : [])].slice(0, ran).map((m) => m.n);
    const c = { cabezales: nv.laseres.map((l, i) => (i < usados ? { laser: laser.n, mods: [...mods] } : { laser: fijo(nv)?.n || l.n, mods: [] })), gadget: null };
    return { nv, c, usados, laser, mods, activo };
  }
  function pintarReco() {
    document.querySelectorAll('[data-gente]').forEach((b) => b.classList.toggle('activa', Number(b.dataset.gente) === gente));
    const { m, r } = rocaElegida();
    const masaTxt = (x) => { const g = gente; const res = Math.max(0, r.res ?? 0); const v = alcance(calcular(x.c, { activos: false, gadget: null }), res); return v; };
    const porNombre = (n) => naves.find((x) => x.n === n);
    const candidatas = gente === 1 ? ['MISC Prospector', 'Argo MOLE', 'Drake Golem'] : ['Argo MOLE'];
    const recos = candidatas.map(porNombre).filter(Boolean).map((nv) => recomendar(nv, r));
    if (!recos.length) { $('mn-reco').innerHTML = ''; return; }
    // Para comparar, calcula con la gente de cada nave (la Golem y la Prospector tienen 1 cabezal)
    const guardaSel = nave;
    const datos = recos.map((x) => { nave = x.nv; return { ...x, masa: masaTxt(x) }; });
    nave = guardaSel;
    const top = [...datos].sort((a, b) => b.masa - a.masa)[0];
    const dif = r.res > 0.6 || r.inst > 500 ? 'difícil' : r.res > 0.2 || r.inst > 150 ? 'normal' : 'fácil';
    const intro = `<p class="nota" style="margin:.7rem 0 0">${m ? `<b>${esc(m.nombre)}</b>: resistencia <b>${num((m.roca?.res ?? 0) * 100)} %</b> · inestabilidad <b>${num(m.roca?.inst ?? 0)}</b> · roca <b>${dif}</b>${$('mn-res').value !== '' ? ` · usando la resistencia de tu escáner (${num(Number($('mn-res').value))} %)` : ''}. ` : 'Elige qué vas a minar para afinar la recomendación. '}${gente === 1 ? 'Vas <b>solo</b>: cada láser cuenta, así que se prioriza bajar la resistencia y abrir la ventana.' : `Van <b>${gente}</b>: en la MOLE cada uno usa un láser y la potencia se suma.`}</p>`;
    const tarjeta = (x) => {
      const extra = x.nv.n === 'Argo MOLE' && gente === 1 ? 'La estacionas junto a la roca y usas <b>1 de sus 3 láseres S2</b>. Más potencia y carga el triple, pero es más grande y cara.'
        : x.nv.n === 'Argo MOLE' ? `${gente > 3 ? `1 piloto + 3 en los láseres${gente > 4 ? '; sobran ' + (gente - 4) : ''}.` : `Estacionan y cada uno usa un láser (${x.usados} de 3).`} Disparen a la vez a la misma roca.`
        : fijo(x.nv) ? 'Su láser (Pitman) no se cambia: solo le pones módulos.' : 'Nave de 1 persona: la más ágil para ir solo.';
      return `<div class="mn-reco${x === top ? ' mejor' : ''}">
        <h3>${esc(corto(x.nv.n))}${x === top ? ' <span class="chip">⭐ Rompe rocas más grandes</span>' : ''}</h3>
        <p>🔫 Láser: <b>${esc(sinLaser(x.laser.n))}</b>${x.usados > 1 ? ` ×${x.usados}` : ''}</p>
        <p>🧩 Módulos: <b>${x.mods.length ? x.mods.map((n) => esc(sinLaser(n))).join(' + ') : 'sin ranuras'}</b></p>
        <p>🪨 Rompe hasta <b>${num(x.masa)}</b> de masa${$('mn-res').value === '' && !m ? ' (roca media)' : ''}, sin gadget</p>
        <p class="nota">${extra}</p>
        <button type="button" class="boton chico" data-aplicar="${esc(x.nv.n)}">✨ Usar esta configuración</button></div>`;
    };
    $('mn-reco').innerHTML = intro + `<div class="mn-recos">${datos.map(tarjeta).join('')}</div>` + (gente === 1 ? '<p class="nota" style="margin:.6rem 0 0">-# Para gemas en cuevas o en superficie, la ROC. Si la roca es difícil, lleva un gadget y un módulo activo para el empujón final.</p>'.replace('-# ', '') : '');
    ultimasRecos = datos;
  }
  let ultimasRecos = [];

  // ---------- Pintar ----------
  function pintarNaves() {
    $('mn-naves').innerHTML = naves.map((nv) => `<button type="button" role="tab" aria-selected="${nv === nave}" class="${nv === nave ? 'activa' : ''}" data-nave="${esc(nv.n)}">${esc(corto(nv.n))}<small>${nv.laseres.length} cabezal${nv.laseres.length === 1 ? '' : 'es'}</small></button>`).join('');
  }
  const POS = { 1: [[450, 230]], 2: [[270, 240], [630, 240]], 3: [[450, 135], [210, 275], [690, 275]] };
  const ANG = { 0: [], 1: [-90], 2: [150, 30], 3: [-90, 150, 30] };
  function pintarEsquema(animar = {}) {
    const n = cfg.cabezales.length;
    const pos = POS[Math.min(3, n)] || POS[1];
    const centro = [450, 240];
    const lineas = pos.map(([x, y]) => `<polyline class="mn-linea" points="${centro[0]},${centro[1]} ${x},${centro[1] - (y < centro[1] ? 100 : 0)} ${x},${y}"/>`).join('');
    const nodos = cfg.cabezales.map((h, i) => {
      const [x, y] = pos[i];
      const L = laserDe(h.laser);
      const ranuras = L?.ranuras || 0;
      const angs = ANG[Math.min(3, ranuras)] || [];
      const slots = angs.map((a, k) => {
        const sx = x + Math.cos((a * Math.PI) / 180) * 64, sy = y + Math.sin((a * Math.PI) / 180) * 64;
        const m = moduloDe(h.mods[k]);
        return `<g class="mn-ranura${m ? ' llena' : ''}${animar.ranura === `${i}:${k}` ? ' encaja' : ''}" data-cabezal="${i}"><circle cx="${sx}" cy="${sy}" r="17"/>${m ? `<g class="ico" transform="translate(${sx - 11} ${sy - 11}) scale(.34)"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ICO[m.activo ? 'activo' : 'pasivo']}</g></g>` : `<path class="mas" d="M${sx - 6} ${sy}h12M${sx} ${sy - 6}v12"/>`}<title>${m ? esc(m.n) : 'Ranura vacía'}</title></g>`;
      }).join('');
      const haz = `<line class="mn-haz" x1="${x}" y1="${y + 40}" x2="${x}" y2="${Math.min(430, y + 110)}" stroke="${colorDe(h.laser)}" opacity=".75"/>`;
      return `${haz}<g class="mn-nodo${i === sel ? ' sel' : ''}${animar.nodo === i ? ' cambio' : ''}" data-cabezal="${i}" tabindex="0" role="button" aria-label="Cabezal ${i + 1}: ${esc(sinLaser(h.laser))}${i === sel ? ' (seleccionado)' : ''}">
        <circle class="halo" cx="${x}" cy="${y}" r="58"/><circle class="aro" cx="${x}" cy="${y}" r="40"/>
        <g class="nucleo"><g class="ico" transform="translate(${x - 20} ${y - 20}) scale(.625)"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${ICO.laser}</g></g></g>
        <circle class="destello" cx="${x}" cy="${y}" r="40" fill="#fff" opacity="0"/>
        <text class="num" x="${x}" y="${y + 92}" text-anchor="middle">${String(i + 1).padStart(2, '0')}</text>${slots}</g>`;
    }).join('');
    const foto = FOTOS[nave.n];
    $('mn-esquema').innerHTML = `${foto ? `<img class="mn-foto" src="${RSI}${foto}/channel_item_full.jpg" srcset="${RSI}${foto}/channel_item_full.jpg 1119w, ${RSI}${foto}/wallpaper_1920x1080.jpg 1920w" sizes="(min-width: 1400px) 1100px, 90vw" alt="${esc(nave.n)} (imagen oficial de RSI)" referrerpolicy="no-referrer" decoding="async">` : '<div class="mn-sinfoto">Imagen oficial de RSI</div>'}
      <div class="mn-cab"><span>${esc(corto(nave.n))} / ${String(n).padStart(2, '0')}</span><span>Cabezal ${String(sel + 1).padStart(2, '0')} seleccionado</span></div>
      <svg viewBox="0 0 900 440" preserveAspectRatio="xMidYMid meet" aria-hidden="false">${lineas}${nodos}</svg>
      <span class="mn-credito">Made By The Community · © Cloud Imperium / RSI</span>`;
  }
  const efectos = (x, { pot = true, ext = true } = {}) => [
    pot && x.mult && x.mult !== 1 ? [x.mult > 1, `${x.mult > 1 ? '▲ +' : '▼ −'}${num(Math.abs(x.mult - 1) * 100)} % potencia`] : null,
    ext && x.ext && x.ext !== 1 ? [x.ext > 1, `${x.ext > 1 ? '▲ +' : '▼ −'}${num(Math.abs(x.ext - 1) * 100)} % extracción`] : null,
    x.res ? [x.res < 0, `${x.res > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.res), 1)} % resistencia`] : null,
    x.inst ? [x.inst < 0, `${x.inst > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.inst), 1)} % inestabilidad`] : null,
    x.ven ? [x.ven > 0, `${x.ven > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.ven), 1)} % ventana`] : null,
    x.sob ? [x.sob < 0, `${x.sob > 0 ? '⚠️ ▲ +' : '▼ −'}${num(Math.abs(x.sob), 1)} % sobrecarga`] : null,
    x.vca ? [x.vca > 0, `${x.vca > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.vca), 1)} % carga óptima`] : null,
    x.fil ? [x.fil > 0, `${x.fil > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.fil), 1)} % filtro de inertes`] : null,
    x.rot ? [x.rot < 0, `${x.rot > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.rot), 1)} % daño al romper`] : null,
    x.agr ? [x.agr > 0, `${x.agr > 0 ? '▲ +' : '▼ −'}${num(Math.abs(x.agr), 1)} % agrupación`] : null,
  ].filter(Boolean).map(([bien, t]) => `<span class="${bien ? 'mn-sube' : 'mn-baja'}">${t}</span>`).join(' · ') || '<span>Sin efectos de estadística</span>';
  const calTexto = (h) => {
    const mc = Ignis.multCalidad(CAL[h.laser], h.cal);
    const p = (k) => (mc[k] ? `${mc[k] >= 1 ? '▲ +' : '▼ '}${num((mc[k] - 1) * 100, 1)} %` : '—');
    return `Potencia ${p('weapon_damage')} · integridad ${p('health_maxhealth')} frente al de tienda. Con calidad 500 queda igual que el de tienda.`;
  };
  function pintarPanel() {
    const h = cfg.cabezales[sel];
    const L = laserDe(h.laser);
    const ranuras = L?.ranuras || 0;
    const opciones = compatibles(nave, sel);
    const base = laserDe(deFabrica(nave).cabezales[sel].laser);
    const vsBase = (l) => (base?.pot ? Math.round((l.pot / base.pot - 1) * 100) : 0);
    $('mn-panel').innerHTML = `<h2>Cabezal ${String(sel + 1).padStart(2, '0')} <small>${h.mods.length} / ${ranuras} módulos</small></h2>
      <label><span>${ico('laser')} Láser${fijo(nave) ? ' <small>(de fábrica, no se cambia)</small>' : ''}</span>
        <select id="mn-laser" ${opciones.length < 2 ? 'disabled' : ''}>${opciones.map((l) => `<option value="${esc(l.n)}" ${l.n === h.laser ? 'selected' : ''}>${esc(sinLaser(l.n))} · ${num(l.pot)} de potencia · ${l.ranuras} ranura${l.ranuras === 1 ? '' : 's'}${vsBase(l) ? ` · ${vsBase(l) > 0 ? '▲ +' : '▼ '}${vsBase(l)} %` : ''}</option>`).join('')}</select></label>
      ${L && fotoEq(L.n) ? `<img class="mn-foto-laser" src="${fotoEq(L.n)}" alt="${esc(sinLaser(L.n))}" loading="lazy">${FOTOS_EQ[slugEq(L.n)]?.credito ? `<small class="nota" style="display:block;font-size:.72rem">📷 ${esc(FOTOS_EQ[slugEq(L.n)].credito.autor)} · ${esc(FOTOS_EQ[slugEq(L.n)].credito.licencia)} · Star Citizen Wiki</small>` : ''}` : ''}
      <p class="nota" style="margin:.4rem 0 0">${L ? `Extracción ${num(L.ext || 0)} · alcance ${num(L.alc || 0)} m · ${efectos(L, { pot: false, ext: false })}` : ''}</p>
      ${CAL[h.laser] ? `<div class="mn-craft"><label><input type="checkbox" id="mn-craft" ${h.cal != null ? 'checked' : ''}> 🛠️ <b>Lo fabriqué (crafteado)</b></label>
        ${h.cal != null ? `<label class="mn-cal"><span>Calidad de los materiales <b id="mn-cal-v">${num(h.cal)}</b> / 1000</span><input type="range" id="mn-cal" min="0" max="1000" step="10" value="${h.cal}"></label>
        <p class="nota" id="mn-cal-txt">${calTexto(h)}</p>` : '<p class="nota">Si lo hiciste con el plano, marca la casilla: la calidad de los materiales sube o baja su potencia.</p>'}</div>` : ''}
      <p class="mn-sub">${ico('pasivo')} Módulos compatibles${ranuras ? '' : ' <small>(este láser no tiene ranuras)</small>'}</p>
      <div class="mn-mods" role="list">${D.equipo.modulos.map((m) => {
        const puestos = h.mods.filter((x) => x === m.n).length;
        const lleno = h.mods.length >= ranuras;
        return `<button type="button" role="listitem" class="mn-mod${puestos ? ' puesto' : ''}" data-modulo="${esc(m.n)}" ${!puestos && lleno ? 'disabled' : ''} aria-pressed="${Boolean(puestos)}">${fotoEq(m.n) ? `<img class="mn-foto-mod" src="${fotoEq(m.n)}" alt="" loading="lazy">` : ico(m.activo ? 'activo' : 'pasivo')}<span><b>${esc(sinLaser(m.n))}${puestos > 1 ? ` ×${puestos}` : ''}</b><small>${m.activo ? `⚡ Activo · ${m.cargas} usos${m.dur ? ` de ${num(m.dur)} s` : ''} · ` : ''}${efectos(m)}</small></span><span class="marca">${puestos ? '✓' : '+'}</span></button>`;
      }).join('')}</div>
      <label class="mn-activos"><input type="checkbox" id="mn-con-activos" ${conActivos ? 'checked' : ''}> ⚡ Contar los módulos activos encendidos</label>
      <div class="mn-fila"><span>${ico('gadget')} <b>Gadget</b> <small class="nota">(para toda la roca)</small></span>
        <select id="mn-gadget"><option value="">Sin gadget</option>${D.equipo.gadgets.map((g) => `<option value="${esc(g.n)}" ${g.n === cfg.gadget ? 'selected' : ''}>${esc(g.n)}</option>`).join('')}</select></div>
      ${cfg.gadget ? `<p class="nota" style="margin:.4rem 0 0">${efectos(gadgetDe(cfg.gadget) || {})}</p>` : ''}`;
  }
  // [clave, nombre, icono, ¿mejor si sube?, texto si mejora, texto si empeora]
  const STATS = [
    ['pot', 'Potencia', 'potencia', true, 'Rompes rocas más grandes', 'Rompes rocas más chicas'],
    ['res', 'Resistencia de la roca', 'resistencia', false, 'La roca resiste menos: más fácil', 'La roca resiste más: más difícil'],
    ['inst', 'Inestabilidad', 'inestabilidad', false, 'La carga se mueve menos: más fácil de controlar', 'La carga brinca más: más difícil de controlar'],
    ['ext', 'Velocidad de extracción', 'extraccion', true, 'Sacas el mineral más rápido', 'Sacas el mineral más lento'],
  ];
  function pintarStats(r, b) {
    $('mn-stats').innerHTML = STATS.map(([k, nombre, ic, subeBien, bien, mal]) => {
      const v = r[k], base = b[k] || 0;
      const pct = base ? Math.round((v / base - 1) * 100) : 0;
      const mejor = pct === 0 ? null : (pct > 0) === subeBien;
      const fill = base ? Math.max(0, Math.min(1, v / (2 * base))) * 100 : 0;
      const dif = pct === 0 ? '' : `<span class="dif" style="left:${Math.min(fill, 50)}%;width:${Math.abs(fill - 50)}%;background:${mejor ? '#2ecc71' : '#c0392b'}"></span>`;
      const valor = k === 'pot' || k === 'ext' ? num(v) : `×${num(v, 2)}`;
      const antes = anterior?.[k];
      return `<div class="mn-stat"><div class="cab"><span>${ico(ic)} ${nombre} <small class="nota">${valor}</small></span><span class="d${antes != null && antes !== v ? ' pop' : ''} ${mejor == null ? '' : mejor ? 'mn-sube' : 'mn-baja'}">${pct === 0 ? '0 %' : `${pct > 0 ? '▲ +' : '▼ −'}${Math.abs(pct)} %`}</span></div>
        <div class="mn-barra" role="img" aria-label="${nombre}: ${pct === 0 ? 'igual que de fábrica' : `${pct > 0 ? 'sube' : 'baja'} ${Math.abs(pct)} %, ${mejor ? bien : mal}`}"><span class="lleno" style="width:${Math.min(fill, 50)}%"></span>${dif}<span class="base" style="left:50%"></span></div>
        ${mejor == null ? '' : `<p class="exp">${mejor ? bien : mal}</p>`}</div>`;
    }).join('');
    const limpio = {...cfg, gadget:null, cabezales:cfg.cabezales.map(h=>({...h,mods:[]}))};
    const serie = calcular({...limpio,cabezales:limpio.cabezales.map(h=>({...h,cal:null}))});
    const fabricado = calcular(limpio);
    const filas = [['pot','Fractura ↑'],['ext','Extracción ↑'],['res','Resistencia ↓'],['inst','Inestabilidad ↓'],['ven','Ventana óptima ↑'],['vca','Velocidad de carga óptima ↑'],['sob','Sobrecarga ↓'],['fil','Filtro de inertes ↑'],['rot','Daño al romper ↓'],['agr','Agrupación de fragmentos ↑']];
    $('mn-etapas').innerHTML = `<table style="width:100%;font-variant-numeric:tabular-nums;text-align:right">
      <caption>Los mismos cabezales en tres etapas</caption>
      <thead><tr><th>Medida</th><th>Base</th><th>Crafteado</th><th>Equipado</th></tr></thead>
      <tbody>${filas.map(([k,n],i)=>{
        const valores=[serie[k],fabricado[k],r[k]];
        const max=Math.max(...valores,0.001);
        return `<tr><th scope="row">${n}</th>${valores.map(v=>`<td>${i<2?num(v,2):num((v-1)*100,2)+' %'}<i style="display:block;height:3px;background:#7fd1c7;width:${100*v/max}%"></i></td>`).join('')}</tr>`;
      }).join('')}</tbody></table>
      <p class="nota">↑ Conviene subir · ↓ Conviene bajar. Fractura y extracción en unidades del juego. Los porcentajes expresan cambios respecto al factor neutro. Las barras comparan factores por fila. Equipado incluye módulos habilitados y gadget seleccionado. Datos del juego 5.0 (SCMDB). La sobrecarga es la velocidad con la que la carga se vuelve peligrosa: ⚠️ algunos módulos la suben. Todos los módulos del juego son de tamaño 1 y caben en cualquier láser que tenga ranuras; los activos solo cuentan mientras están encendidos.</p>`;
    anterior = { pot: r.pot, res: r.res, inst: r.inst, ext: r.ext };
  }
  // Ventana óptima como un arco: la zona verde crece o se achica con el equipo
  function pintarArco(r) {
    const R = 110, cx = 150, cy = 150, L = Math.PI * R;
    const ang = Math.max(8, Math.min(120, 26 * r.ven));
    const verde = (ang / 180) * L;
    const marcas = Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI - (i / 24) * Math.PI, largo = i % 6 === 0 ? 12 : 6;
      const x1 = cx + Math.cos(a) * (R + 14), y1 = cy - Math.sin(a) * (R + 14), x2 = cx + Math.cos(a) * (R + 14 + largo), y2 = cy - Math.sin(a) * (R + 14 + largo);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#cdbfb2" stroke-width="${i % 6 === 0 ? 2 : 1.2}" stroke-linecap="round"/>`;
    }).join('');
    const arco = `M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}`;
    const nombre = r.ven < 0.9 ? 'Angosta' : r.ven > 1.3 ? 'Ancha' : 'Normal';
    $('mn-arco').innerHTML = `<svg viewBox="0 0 300 190" role="img" aria-label="Ventana óptima ${nombre} (×${num(r.ven, 2)})">
        ${marcas}<path d="${arco}" fill="none" stroke="#4a3d35" stroke-width="16"/>
        <path d="${arco}" fill="none" stroke="#e67e22" stroke-width="16" stroke-dasharray="${L * 0.12} ${L}"/>
        <path d="${arco}" fill="none" stroke="#c0392b" stroke-width="16" stroke-dasharray="${L * 0.1} ${L}" stroke-dashoffset="${-L * 0.9}"/>
        <path class="verde" d="${arco}" fill="none" stroke="#2ecc71" stroke-width="16" stroke-dasharray="${verde} ${L}" stroke-dashoffset="${-(L / 2 - verde / 2)}"/>
        <path d="M${cx - 4} ${cy}L${cx} ${cy - R + 6}L${cx + 4} ${cy}Z" fill="#f3ece6"/><circle cx="${cx}" cy="${cy}" r="9" fill="#0d0b0a" stroke="#7fd1c7" stroke-width="3"/></svg>
      <b>${nombre}</b><p class="nota" style="margin:.2rem 0 0">Mantén la carga en la zona verde · ×${num(r.ven, 2)} de la ventana normal</p>`;
  }
  let ultimaRoca = '';
  function pintarRoca(r) {
    const masa = Number($('mn-masa').value), resP = $('mn-res').value;
    const caja = $('mn-roca');
    if (!masa || resP === '') { caja.innerHTML = '<p class="nota" style="text-align:center;margin-top:1rem">Escribe la masa y la resistencia que marca tu escáner.</p>'; ultimaRoca = ''; return; }
    const res = Math.max(0, Math.min(1, Number(resP) / 100));
    const sinNada = alcance(calcular(cfg, { activos: false, gadget: null }), res);
    const conCfg = alcance(r, res);
    let estado, texto, nota;
    if (sinNada >= masa * 1.1) { estado = 'ok'; texto = 'La rompes'; nota = `Con la configuración actual llegas hasta ${num(sinNada)} de masa.`; }
    else {
      const gads = D.equipo.gadgets.map((g) => ({ g, m: alcance(calcular(cfg, { activos: false, gadget: g.n }), res) })).sort((a, b) => b.m - a.m);
      const conG = (cfg.gadget && gads.find((x) => x.g.n === cfg.gadget && x.m >= masa)) || gads.find((x) => x.m >= masa);
      const conAct = alcance(calcular(cfg, { activos: true, gadget: cfg.gadget || null }), res);
      const todo = Math.max(conCfg, ...gads.map((x) => alcance(calcular(cfg, { activos: true, gadget: x.g.n }), res)));
      if (conG) { estado = 'justo'; texto = `Justo: usa un gadget (${conG.g.n})`; nota = `Sin gadget llegas hasta ${num(sinNada)}; con ${conG.g.n}, hasta ${num(conG.m)}.`; }
      else if (conAct >= masa) { estado = 'justo'; texto = 'Justo: enciende los módulos activos'; nota = `Con los activos en el momento justo llegas hasta ${num(conAct)}.`; }
      else if (todo >= masa) { estado = 'justo'; texto = 'Justo: gadget y módulos activos'; nota = `Con todo junto llegas hasta ${num(todo)}.`; }
      else { estado = 'no'; texto = 'Necesitan más gente'; nota = `Ni con todo llegas: hasta ${num(todo)} de masa. Busca una roca más pequeña o que venga otra nave.`; }
    }
    const img = { ok: 'roca-agrietada', justo: 'roca-parcial', no: 'roca-intacta' }[estado];
    const clave = `${estado}:${img}`;
    const animar = clave !== ultimaRoca && estado !== 'no';
    ultimaRoca = clave;
    const icono = { ok: '✅', justo: '⚠️', no: '⛔' }[estado];
    caja.innerHTML = `<div class="mn-roca${animar ? ' anima' : ' listo'}"><img src="img/minero/${img}.webp" alt="" style="filter:grayscale(1) brightness(.55)"><img class="final" src="img/minero/${img}.webp" alt=""></div>
      <p class="mn-veredicto mn-${estado === 'ok' ? 'ok' : estado === 'justo' ? 'justo' : 'no'}" role="status">${icono} ${esc(texto)}<small>${esc(nota)}</small></p>`;
  }
  function pintar(animar = {}) {
    pintarNaves();
    pintarEsquema(animar);
    // Cabezales sin nadie que los maneje (la MOLE con menos de 3): se ven apagados y no cuentan
    document.querySelectorAll('#mn-esquema [data-cabezal]').forEach((x) => x.classList.toggle('sin-gente', Number(x.dataset.cabezal) >= gente));
    pintarPanel();
    const r = calcular(cfg);
    const b = calcular(deFabrica(nave), { activos: false, gadget: null });
    pintarStats(r, b);
    pintarArco(r);
    pintarRoca(r);
    pintarReco();
  }

  // ---------- Acciones ----------
  function elegirNave(n) {
    nave = naves.find((x) => x.n === n) || naves[0];
    const g = guardadas()[nave.n];
    cfg = g && g.cabezales?.length === nave.laseres.length && g.cabezales.every((h) => laserDe(h.laser)) ? JSON.parse(JSON.stringify(g)) : deFabrica(nave);
    sel = 0;
    anterior = null;
    pintar();
  }
  document.addEventListener('click', (e) => {
    const bg = e.target.closest('[data-gente]');
    if (bg) { gente = Number(bg.dataset.gente); try { localStorage.setItem('minero-gente', String(gente)); } catch {} return pintar(); }
    const ba = e.target.closest('[data-aplicar]');
    if (ba) {
      const x = ultimasRecos.find((y) => y.nv.n === ba.dataset.aplicar);
      if (x) { nave = x.nv; cfg = JSON.parse(JSON.stringify(x.c)); sel = 0; anterior = null; pintar({ nodo: 0 }); $('mn-esquema').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    const bn = e.target.closest('[data-nave]');
    if (bn) return elegirNave(bn.dataset.nave);
    const nodo = e.target.closest('[data-cabezal]');
    if (nodo && e.target.closest('#mn-esquema')) { sel = Number(nodo.dataset.cabezal); return pintar(); }
    const bm = e.target.closest('[data-modulo]');
    if (bm) {
      const h = cfg.cabezales[sel];
      const ranuras = laserDe(h.laser)?.ranuras || 0;
      const i = h.mods.indexOf(bm.dataset.modulo);
      if (i >= 0) { h.mods.splice(i, 1); return pintar(); }
      if (h.mods.length >= ranuras) return;
      h.mods.push(bm.dataset.modulo);
      return pintar({ ranura: `${sel}:${h.mods.length - 1}` });
    }
    if (e.target.id === 'mn-reset') { cfg = deFabrica(nave); anterior = null; return pintar(); }
    if (e.target.id === 'mn-guardar') {
      const todas = guardadas();
      todas[nave.n] = cfg;
      try { localStorage.setItem(GUARDA, JSON.stringify(todas)); e.target.textContent = '✅ Guardada en este navegador'; } catch { e.target.textContent = '❌ No se pudo guardar'; }
      setTimeout(() => { e.target.textContent = '💾 Guardar configuración'; }, 2500);
    }
  });
  document.addEventListener('keydown', (e) => {
    const nodo = e.target.closest?.('.mn-nodo');
    if (nodo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = Number(nodo.dataset.cabezal); pintar(); document.querySelector(`.mn-nodo[data-cabezal="${sel}"]`)?.focus(); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'mn-laser') {
      const h = cfg.cabezales[sel];
      h.laser = e.target.value;
      h.mods = h.mods.slice(0, laserDe(h.laser)?.ranuras || 0);
      return pintar({ nodo: sel });
    }
    if (e.target.id === 'mn-craft') { const h = cfg.cabezales[sel]; h.cal = e.target.checked ? 750 : null; if (h.cal == null) delete h.cal; return pintar(); }
    if (e.target.id === 'mn-gadget') { cfg.gadget = e.target.value || null; return pintar(); }
    if (e.target.id === 'mn-con-activos') { conActivos = e.target.checked; return pintar(); }
  });
  // El deslizador de calidad recalcula sin rehacer el panel (para no perder el arrastre)
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'mn-cal') return;
    const h = cfg.cabezales[sel]; h.cal = Number(e.target.value);
    $('mn-cal-v').textContent = num(h.cal); $('mn-cal-txt').innerHTML = calTexto(h);
    const r = calcular(cfg), b = calcular(deFabrica(nave), { activos: false, gadget: null });
    pintarStats(r, b); pintarArco(r); pintarRoca(r);
  });
  for (const id of ['mn-masa', 'mn-res']) $(id).addEventListener('input', () => { if (cfg) { pintarRoca(calcular(cfg)); pintarReco(); } });
  $('mn-mineral').addEventListener('change', () => cfg && pintarReco());

  Promise.all([Ignis.datos('mineria'), Ignis.datos('minero-fotos').catch(() => ({})), Ignis.datos('calidad').catch(() => ({}))]).then(([d, f, cal]) => {
    CAL = cal?.planos || {};
    D = d;
    FOTOS_EQ = f || {};
    if (!d.equipo?.laseres?.length) throw new Error('Sin datos de equipo de minería');
    $('mn-mineral').insertAdjacentHTML('beforeend', (d.minerales || []).filter((m) => m.lugares?.nave && m.roca).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((m) => `<option value="${esc(m.clave)}">${esc(m.nombre)}</option>`).join(''));
    naves = (d.mineras || []).filter((m) => m.tipo !== 'traje' && m.laseres?.length);
    const orden = ['MISC Prospector', 'Argo MOLE', 'Drake Golem', 'Greycat ROC', 'Greycat ROC-DS', 'Gatac Hyun'];
    naves.sort((a, b) => (orden.indexOf(a.n) + 1 || 99) - (orden.indexOf(b.n) + 1 || 99));
    const pedida = new URLSearchParams(location.search).get('nave');
    elegirNave(naves.find((x) => pedida && corto(x.n).toLowerCase() === pedida.toLowerCase())?.n || 'Argo MOLE');
  }).catch((e) => Ignis.error($('mn-naves'), e));
})();
