// ♻️ Chatarrería (Caballeros Ignis, 25 de diciembre de 2026, pedido del dueño)
// 1) ¿Cuánto vale lo que raspé? RMC y Construction Materials al mejor precio de venta de UEX, y dónde.
// 2) Mi nave: cuánto cabe en su bodega, cuántos viajes hacen falta y cuánto vale una bodega llena.
// Datos: datos/astillero.json (bodegas, leídas del juego) y precios de UEX en vivo (commodities_prices).
(() => {
  const $ = (id) => document.getElementById(id);
  const { num, esc } = Ignis;
  const MAT = [[63, 'RMC', 'Recycled Material Composite', '🧱'], [19, 'CM', 'Construction Materials', '🏗️'], [18, 'Compboard', 'Compboard', '💾'], [67, 'Scrap', 'Scrap', '🔩']];
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const est = Object.assign({ nave: 'drak-vulture', c: { 63: 12, 19: 0, 18: 0, 67: 0 }, sis: '', min: 45, gasto: 0 }, leer('chatarreria', {}));
  const guardar = () => { try { localStorage.setItem('chatarreria', JSON.stringify(est)); } catch {} };
  let NAVES = [], PRECIOS = {}, TER = new Map();

  const lugar = (id) => { const t = TER.get(id); return t ? Ignis.donde(t) : ''; };
  const hace = (t) => { if (!t) return ''; const d = Math.round((Date.now() / 1000 - t) / 86400); return d <= 0 ? 'hoy' : d === 1 ? 'hace 1 día' : `hace ${d} días`; };
  const reciente = (t) => t && Date.now() / 1000 - t < 60 * 86400;
  const ventas = (id) => { const l = (PRECIOS[id] || []).filter((f) => f[2] > 0 && (!est.sis || TER.get(f[0])?.sistema === est.sis)); return (l.some((f) => reciente(f[4])) ? l.filter((f) => reciente(f[4])) : l).sort((a, b) => b[2] - a[2]); };
  const mejor = (id) => ventas(id)[0]?.[2] || 0;
  const bodega = (n) => (n?.carga || []).reduce((a, c) => a + (c.scu || 0), 0) || n?.scu || 0;

  /** Vender lo que llevas repartido: primero en la terminal que más paga, hasta lo que acepta según el último
   *  reporte, y lo que sobre en la siguiente. Si no se sabe cuánto acepta, se cuenta todo ahí (y se avisa). */
  function repartir(id, scu) {
    const pasos = []; let resta = scu, total = 0;
    for (const f of ventas(id)) {
      if (resta <= 0) break;
      const toma = f[3] > 0 ? Math.min(resta, f[3]) : resta;
      pasos.push({ f, scu: toma, sinTope: !(f[3] > 0) }); total += toma * f[2]; resta -= toma;
    }
    return { pasos, total, sobra: Math.max(0, resta) };
  }
  /** El mejor precio de venta en cada sistema (Stanton, Pyro, Nyx) */
  const porSistema = (id) => { const m = {}; for (const f of ventas(id)) { const s = TER.get(f[0])?.sistema || '—'; if (!m[s] || f[2] > m[s][2]) m[s] = f; } return Object.entries(m).sort((a, b) => b[1][2] - a[1][2]); };
  function valor() {
    const filas = MAT.map(([id, corto, largo, ico]) => {
      const scu = est.c?.[id] || 0, p = mejor(id);
      return { id, corto, largo, ico, scu, p, total: scu * p, r: repartir(id, scu) };
    });
    const real = filas.reduce((a, f) => a + f.r.total, 0);
    VENTA = real;
    return `<div class="tarjeta"><h2>💰 ¿Cuánto vale lo que raspé?</h2>
      ${filas.map((f) => `<label class="in-campo">${f.ico} ${f.largo}${f.corto !== f.largo ? ` (${f.corto})` : ''} <small>SCU que llevas · ${f.p?'hasta '+num(f.p)+' aUEC por SCU':'Sin cotización'}</small><input type="number" min="0" max="100000" step="0.1" data-scu="${f.id}" value="${f.scu}"><strong>${f.p?'Estimado · '+num(f.r.total)+' aUEC':'No incluido en el total'}</strong></label>`).join('')}
      <p class="nota">Máximos por SCU según reportes de la comunidad. El resumen aplica los topes de compra registrados.</p>
    </div><div class="tarjeta ch-plan"><h2>Plan de venta</h2>
      ${filas.filter((f) => f.scu > 0 && f.r.pasos.length).map((f) => `<p class="nota">${f.ico} <b>${f.corto}</b>: ${f.r.pasos.map((x) => `${num(x.scu, 1)} SCU en <b>${esc(x.f[1])}</b> a ${num(x.f[2])}${x.sinTope ? ' <span class="viejo">(no se sabe cuánto acepta)</span>' : ''}`).join(' + ')} = <b>${num(f.r.total)} aUEC</b>${f.r.sobra ? ` · ⚠️ sobran ${num(f.r.sobra, 1)} SCU que ninguna terminal reportada acepta` : ''}</p>`).join('')}
      <p class="nota">Son estimaciones con los últimos reportes, antes de gastos y viajes: el precio y lo que acepta cada terminal cambian.</p>
      ${MAT.map(([id, corto, largo, ico]) => `<h3>${ico} Dónde vender ${corto}</h3>${porSistema(id).length > 1 ? `<p class="nota">Lo mejor en cada sistema: ${porSistema(id).map(([s, f]) => `<b>${esc(s)}</b> ${num(f[2])} aUEC en ${esc(f[1])}`).join(' · ')}</p>` : ''}${ventas(id).length ? `<div class="ord-tabla"><table><thead><tr><th>Terminal</th><th>Dónde</th><th>Paga por SCU</th><th>Compra hasta</th></tr></thead><tbody>${ventas(id).slice(0, 5).map((f, i) => `<tr><td>${i === 0 ? '⭐ ' : ''}${esc(f[1])}</td><td>${esc(lugar(f[0]))}</td><td><b>${num(f[2])} aUEC</b> <span class="viejo">${hace(f[4])}</span></td><td>${f[3] ? `${num(f[3])} SCU` : '—'}</td></tr>`).join('')}</tbody></table></div>` : `<p class="nota">UEX no tiene dónde vender ${esc(largo)} ahora.</p>`}`).join('')}
      <p class="nota">«Compra hasta» es cuánto le cabe a esa terminal según el último reporte: si llevas más, te paga menos o no te compra todo.</p>
    </div>`;
  }

  function nave() {
    const l = NAVES;
    const n = l.find((x) => x.id === est.nave) || l[0];
    if (!n) return '';
    const cap = bodega(n);
    const lleva = MAT.reduce((a, [id]) => a + (est.c?.[id] || 0), 0);
    const viajes = cap ? Math.ceil(lleva / cap) : 0;
    return `<div class="tarjeta"><h2>🚀 Mi nave de chatarrería</h2>
      <label class="in-campo">Tu nave <select id="ch-nave">${l.map((x) => `<option value="${esc(x.id)}" ${x.id === n.id ? 'selected' : ''}>${esc(x.n)} · ${num(bodega(x))} SCU</option>`).join('')}</select></label>
      <div class="in-cifras">
        <div class="in-cifra"><small>Le cabe en la bodega</small><b>${num(cap)} SCU</b></div>
        <div class="in-cifra"><small>Viajes para vender lo que llevas</small><b>${lleva ? num(viajes) : '—'}</b></div>
        ${MAT.map(([id, corto]) => `<div class="in-cifra bien"><small>Bodega llena de ${corto}</small><b>${num(cap * mejor(id))} aUEC</b></div>`).join('')}
      </div>
      ${cap ? `<div class="in-barra" title="Lo que llevas de la bodega"><i style="width:${Math.min(100, (lleva / cap) * 100)}%"></i></div><p class="nota">Llevas ${num(lleva, 1)} de ${num(cap)} SCU (${num((lleva / cap) * 100)} %)${lleva > cap ? `: sobran ${num(lleva - cap, 1)} SCU, no te cabe todo en un viaje` : ''}. Es la bodega del juego; lo que puedes llevar de verdad puede cambiar (cajas, rejilla, lo que llevas fuera).</p>` : ''}
    <p class="nota">La capacidad indicada corresponde a la bodega. Buffer y carga fuera de la rejilla pendientes de verificación.</p></div><div class="tarjeta ch-fin"><a href="crafteo.html#misiones">Consultar misiones</a>
      <h3>🔥 Para la Orden</h3>
      <p>Entregando chatarra en un ticket ganas experiencia y <b>Fichas de la Orden</b>: RMC 8 fichas (12 refinado) y CM 10 fichas (15 refinado). Mira <a href="misiones-orden.html#chatarra">las misiones de la Orden</a>.</p>
      <p class="nota">En el celular, el <a href="programas.html#glass">Ignis Glass</a> tiene el panel de chatarrería con los botones del haz, el modo y la potencia.</p>
    </div>`;
  }

  let VENTA = 0;
  /** ⏱️ Ganancia por hora: con tu tiempo por vuelta y tus gastos (los pones tú: no inventamos cuánto tarda cada nave) */
  function hora() {
    const neto = VENTA - (est.gasto || 0), h = (est.min || 0) / 60;
    return `<div class="tarjeta"><h2>⏱️ Mi ganancia por hora</h2>
      <label class="in-campo">Minutos por vuelta <small>raspar, viajar y vender, todo junto</small><input type="number" id="ch-min" min="1" max="1440" value="${est.min}"></label>
      <label class="in-campo">Gastos por vuelta (aUEC) <small>combustible, reparaciones, alquiler, contrato…</small><input type="number" id="ch-gasto" min="0" step="100" value="${est.gasto}"></label>
      <div class="in-cifras"><div class="in-cifra"><small>Venta (repartida)</small><b>${num(VENTA)} aUEC</b></div><div class="in-cifra"><small>Ganancia neta por vuelta</small><b>${num(neto)} aUEC</b></div><div class="in-cifra bien"><small>Por hora</small><b>${h > 0 ? `${num(neto / h)} aUEC/h` : '—'}</b></div></div>
      <p class="nota">Con lo que llevas arriba. Cambia los minutos según tus vueltas reales.</p></div>`;
  }
  const filtroSis = () => `<div class="in-sis" role="group" aria-label="Sistema donde vendes">${[['', 'Todos los sistemas'], ['Stanton', 'Stanton'], ['Pyro', 'Pyro'], ['Nyx', 'Nyx']].map(([k, t]) => `<button type="button" data-sis="${k}" aria-pressed="${est.sis === k}" class="${est.sis === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;

  function pintar() {
    Ignis.dibujar($('in-app'), `${filtroSis()}<div class="ch-grid">${nave()}${valor()}${hora()}</div>
      <p class="nota ord-centro">Precios de <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a> (los reporta la comunidad y cambian). Bodegas de las naves: datos del juego en el <a href="astillero.html">Astillero</a>.</p>`);
  }

  // Las cuentas cambian mientras escribes (sin esperar a salir del campo)
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.scu) { est.c[t.dataset.scu] = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
    if (t.id === 'ch-min' && t.value !== '') { est.min = Math.max(1, Number(t.value) || 1); guardar(); pintar(); }
    if (t.id === 'ch-gasto' && t.value !== '') { est.gasto = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.scu) { est.c[t.dataset.scu] = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
    if (t.id === 'ch-nave') { est.nave = t.value; guardar(); pintar(); }
  });

  document.addEventListener('click', (e) => { const b = e.target.closest('[data-sis]'); if (b) { est.sis = b.dataset.sis; guardar(); pintar(); } });

  const precios = (id) => Ignis.uex(`commodities_prices?id_commodity=${id}`, 15, (d) => d.map((f) => [Number(f.id_terminal), f.terminal_name, Number(f.price_sell) || 0, Number(f.scu_sell_stock) || 0, Number(f.date_modified) || 0])).catch(() => []);
  Promise.all([Ignis.datos('astillero'), Ignis.terminales().catch(() => new Map()), ...MAT.map(([id]) => precios(id))]).then(([a, ter, ...p]) => {
    NAVES = Ignis.prepararNaves(a.naves).filter((n) => /salvage/i.test(n.rol || '')).sort((x, y) => bodega(x) - bodega(y));
    TER = ter;
    MAT.forEach(([id], i) => { PRECIOS[id] = p[i]; });
    pintar();
  }).catch((e) => Ignis.error($('in-app'), e));
})();
