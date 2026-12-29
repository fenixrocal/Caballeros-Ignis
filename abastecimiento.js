// ⛽ Abastecimiento (Caballeros Ignis, 25 de diciembre de 2026, pedido del dueño)
// 1) Llenar mi nave: cuánto falta de hidrógeno y cuántico, cuánto cuesta en la estación más barata y cuánto dura el tanque.
// 2) Vender combustible (abastecedor): dónde comprarlo más barato y cuánto ganas cobrando a otros jugadores.
// Datos: datos/astillero.json (tanques y gasto, leídos del juego), datos/medidas-orden.json (lo que midió la Orden)
// y precios de UEX en vivo (fuel_prices_all = repostar en la estación; commodities_prices = comprar y vender la mercancía).
(() => {
  const $ = (id) => document.getElementById(id);
  const { num, esc } = Ignis;
  const HID = 104, QT = 87; // Hydrogen Fuel y Quantum Fuel en UEX
  const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const est = Object.assign({ nave: 'aegs-gladius', h: 25, q: 25, ab: 'misc-starfarer', scu: 100, cobro: null, tipo: HID }, leer('abastecimiento', {}));
  const guardar = () => { try { localStorage.setItem('abastecimiento', JSON.stringify(est)); } catch {} };
  let NAVES = [], MED = {}, REPOSTAR = [], MERC = {}, TER = new Map(), MIS = null, PIEZAS = {};
  /** Alcance cuántico con el motor de fábrica, igual que en el Astillero: a = combustible ÷ quantumFuelRequirement (comb,
   *  el dato del motor en el juego 5.0); b = lo que mostrábamos antes (combGm, sale de un valor por segundo que el juego
   *  reemplaza al volar). Sigue «por confirmar» hasta medirlo con un salto. */
  function alcance(n) {
    const q = n.comb?.q; if (!q) return null;
    const buscar = (x) => { if (!x || typeof x !== 'object') return null; if (x.t === 'quantum' && x.s) return x; for (const v of Array.isArray(x) ? x : Object.values(x)) { const r = buscar(v); if (r) return r; } return null; };
    const p = PIEZAS[buscar(n.r)?.s];
    // 🌀 medido el 29 de diciembre de 2026 (Sabre Peregrine, 91,3 Gm = 40,4 % del tanque): manda el gasto por Gm (combGm)
    const med = MED[n.id]?.qt, a = med ? med.tanqueGm : p?.combGm ? q / p.combGm : p?.comb ? q / p.comb : n.comb.rango || null;
    return a ? { a, motor: p?.n, medido: !!med, dudoso: !med && !p?.combGm } : null;
  }
  const dias = (t) => (t ? (Date.now() / 1000 - t) / 86400 : Infinity);

  const nave = (id) => NAVES.find((n) => n.id === id);
  const lugar = (id) => { const t = TER.get(id); return t ? Ignis.donde(t) : ''; };
  const hace = (t) => { if (!t) return ''; const d = Math.round((Date.now() / 1000 - t) / 86400); return d <= 0 ? 'hoy' : d === 1 ? 'hace 1 día' : `hace ${d} días`; };
  /** Estaciones donde se reposta ese combustible, de la más barata a la más cara */
  // Primero los reportes de los últimos 60 días: los viejos solo si no hay otros (UEX guarda precios de hace meses)
  const reciente = (t) => t && Date.now() / 1000 - t < 60 * 86400;
  const frescos = (l, i) => (l.some((f) => reciente(f[i])) ? l.filter((f) => reciente(f[i])) : l);
  const estaciones = (c) => frescos(REPOSTAR.filter((f) => f[0] === c && f[3] > 0), 4).sort((a, b) => a[3] - b[3]);
  const promedio = (l) => (l.length ? l.reduce((a, f) => a + f[3], 0) / l.length : 0);

  /** Cuánto dura el tanque: solo acelerando (principal) y volando en atmósfera (medido por la Orden si hay) */
  function duracion(n) {
    const h = n.comb?.h, g = n.hidGasto;
    if (!h || !g?.principal) return null;
    const med = MED[n.id]?.hid;
    return {
      fondo: h / g.principal / 60,
      atm: med ? h / med.scuMin : g.maniobra ? h / ((g.principal + g.maniobra) / 2) / 60 : null,
      medido: Boolean(med),
    };
  }

  function tablaEst(c, max = 5) {
    const l = estaciones(c).slice(0, max);
    if (!l.length) return '<p class="nota">UEX no tiene precios de repostaje de este combustible ahora.</p>';
    return `<div class="ord-tabla"><table><thead><tr><th>Estación</th><th>Dónde</th><th>Por SCU</th></tr></thead><tbody>${l.map((f, i) => `<tr><td>${i === 0 ? '⭐ ' : ''}${esc(f[2])}</td><td>${esc(lugar(f[1]))}</td><td><b>${num(f[3])} aUEC</b> <span class="viejo">${hace(f[4])}</span></td></tr>`).join('')}</tbody></table></div>`;
  }

  function llenar() {
    const n = nave(est.nave);
    if (!n) return '<div class="tarjeta"><h2>⛽ Llenar mi nave</h2><p class="nota">Elige una nave.</p></div>';
    const H = n.comb?.h || 0, Q = n.comb?.q || 0;
    const fh = H * (1 - est.h / 100), fq = Q * (1 - est.q / 100);
    const ph = estaciones(HID)[0], pq = estaciones(QT)[0];
    const ch = ph ? fh * ph[3] : null, cq = pq ? fq * pq[3] : null;
    // Llenar los dos en UNA sola estación (la que venda ambos y salga más barata en total)
    const qPor = new Map(estaciones(QT).map((f) => [f[1], f]));
    const una = estaciones(HID).filter((f) => qPor.has(f[1])).map((f) => ({ f, total: fh * f[3] + fq * qPor.get(f[1])[3] })).sort((x, y) => x.total - y.total)[0];
    const dosSitios = ph && pq && ph[1] !== pq[1];
    const viejo = [ph, pq].filter(Boolean).map((f) => dias(f[4])).reduce((a, x) => Math.max(a, x), 0);
    const d = duracion(n), al = alcance(n);
    return `<div class="tarjeta"><h2>⛽ Llenar mi nave</h2>
      <label class="in-campo">Tu nave <input list="in-naves" id="in-nave" value="${esc(n.n)}" autocomplete="off"></label>
      <label class="in-campo">Hidrógeno que te queda: <b>${num(est.h)} %</b> <small>de ${num(H, 1)} SCU</small><input type="range" id="in-h" min="0" max="100" value="${est.h}"></label>
      <label class="in-campo">Combustible cuántico que te queda: <b>${num(est.q)} %</b> <small>de ${num(Q, 1)} SCU</small><input type="range" id="in-q" min="0" max="100" value="${est.q}"></label>
      <div class="in-cifras">
        <div class="in-cifra"><small>Te falta de hidrógeno</small><b>${num(fh, 2)} SCU</b></div>
        <div class="in-cifra"><small>Te falta de cuántico</small><b>${num(fq, 2)} SCU</b></div>
        <div class="in-cifra bien"><small>${dosSitios ? 'Lo mínimo, comprando en dos estaciones' : 'Llenar todo, donde es más barato'}</small><b>${ch != null || cq != null ? `${num((ch || 0) + (cq || 0))} aUEC` : '—'}</b></div>
        ${dosSitios && una ? `<div class="in-cifra"><small>Todo en una sola parada: ${esc(una.f[2])}</small><b>${num(una.total)} aUEC</b></div>` : ''}
      </div>
      ${viejo > 30 && viejo < Infinity ? `<p class="nota">⚠️ El precio más barato es de un reporte de hace ${num(Math.round(viejo))} días: puede haber cambiado. Son precios que reporta la comunidad, no los de ahora mismo.</p>` : ''}
      ${dosSitios ? '<p class="nota">El hidrógeno y el cuántico más baratos están en estaciones distintas: cuenta el viaje entre las dos.</p>' : ''}
      ${d ? `<h3>⏱️ Cuánto te dura el tanque lleno</h3><div class="in-cifras">
        <div class="in-cifra"><small>Solo acelerando hacia delante</small><b>${num(d.fondo)} min</b></div>
        ${d.atm ? `<div class="in-cifra"><small>Volando en atmósfera ${d.medido ? '✔ medido' : '(calculado)'}</small><b>${num(d.atm)} min</b></div>` : ''}
        ${al ? `<div class="in-cifra"><small>Alcance cuántico, tanque lleno${al.motor ? ` (${esc(al.motor)})` : ''} · ${al.medido ? '✔ medido' : al.dudoso ? 'por confirmar' : 'calculado'}</small><b>≈ ${num(al.a, 1)} Gm</b></div>
        <div class="in-cifra"><small>Con lo que te queda (${num(est.q)} %)</small><b>≈ ${num((al.a * est.q) / 100, 1)} Gm</b></div>` : ''}
      </div>${al ? `<p class="nota">📏 ${al.medido ? 'La Orden lo midió con saltos de verdad.' : 'Sale del gasto por Gm del motor (datos del juego 5.0), comprobado por la Orden con la Sabre Peregrine (91 Gm, 40 % del tanque).'} Un salto de 20 Gm con el tanque lleno gasta ≈ ${num(2000 / al.a, 1)} %.</p>` : ''}<p class="nota">${d.medido ? 'La Orden lo midió en el juego con el Laboratorio del Overlay.' : 'Calculado con lo que gastan los motores según el juego; frenar y maniobrar también gasta.'}</p>` : ''}
      <h3>💧 Hidrógeno más barato</h3>${tablaEst(HID)}
      <h3>🌀 Cuántico más barato</h3>${tablaEst(QT)}
    </div>`;
  }

  /** Dónde comprar la mercancía (Hydrogen Fuel o Quantum Fuel) para revenderla */
  function compras(c) { return frescos((MERC[c] || []).filter((f) => f[2] > 0), 5).sort((a, b) => a[2] - b[2]); }
  function ventas(c) { return frescos((MERC[c] || []).filter((f) => f[3] > 0), 5).sort((a, b) => b[3] - a[3]); }

  function negocio() {
    const abs = NAVES.filter((n) => /refuel/i.test(n.rol || ''));
    const c = est.tipo;
    const compra = compras(c)[0];
    const venta = ventas(c)[0];
    const ref = promedio(estaciones(c));
    const cobro = est.cobro ?? Math.round(ref * 1.25); // de fábrica, un 25 % más que la estación: llevas el combustible hasta donde está el otro
    const costo = compra ? compra[2] : null;
    const gana = costo != null ? (cobro - costo) * est.scu : null;
    const neto = gana != null ? gana - (est.gastoAb || 0) : null, horas = (est.minAb || 60) / 60;
    return `<div class="tarjeta"><h2>🚚 Vender combustible <small>· abastecedor</small></h2>
      <p>Si te dedicas a abastecer a otros jugadores (la profesión <b>⛽ Abastecedor</b> de la Orden), aquí ves dónde comprar el combustible y cuánto ganas.</p>
      <label class="in-campo">Tu nave <select id="in-ab">${abs.map((n) => `<option value="${esc(n.id)}" ${n.id === est.ab ? 'selected' : ''}>${esc(n.n)}</option>`).join('')}</select></label>
      <label class="in-campo">Combustible <select id="in-tipo"><option value="${HID}" ${c === HID ? 'selected' : ''}>💧 Hidrógeno</option><option value="${QT}" ${c === QT ? 'selected' : ''}>🌀 Cuántico</option></select></label>
      <label class="in-campo">SCU de combustible que llevas <small>pon lo que caben en los tanques de carga de tu nave en el juego</small><input type="number" id="in-scu" min="1" max="5000" value="${est.scu}"></label>
      <label class="in-campo">Cuánto cobras por SCU a otros jugadores <small>las estaciones cobran en promedio ${num(ref)} aUEC; tú puedes cobrar más porque llevas el combustible hasta donde está el otro jugador (de fábrica, un 25 % más)</small><input type="number" id="in-cobro" min="0" max="100000" value="${cobro}"></label>
      <div class="in-cifras">
        <div class="in-cifra"><small>Comprar todo cuesta</small><b>${costo != null ? `${num(costo * est.scu)} aUEC` : '—'}</b></div>
        <div class="in-cifra"><small>Cobrando ${num(cobro)} por SCU</small><b>${num(cobro * est.scu)} aUEC</b></div>
        <div class="in-cifra"><small>Ganancia bruta</small><b>${gana != null ? `${num(gana)} aUEC` : '—'}</b></div>
      </div>
      <label class="in-campo">Gastos del viaje (aUEC) <small>tu propio combustible, reparaciones, alquiler…</small><input type="number" id="in-gasto-ab" min="0" step="100" value="${est.gastoAb || 0}"></label>
      <label class="in-campo">Minutos por vuelta <small>comprar, volar hasta el cliente y repostarlo</small><input type="number" id="in-min-ab" min="1" max="1440" value="${est.minAb || 60}"></label>
      <div class="in-cifras">
        <div class="in-cifra ${neto != null && neto < 0 ? 'mal' : 'bien'}"><small>Ganancia neta por vuelta</small><b>${neto != null ? `${num(neto)} aUEC` : '—'}</b></div>
        <div class="in-cifra"><small>Por hora</small><b>${neto != null ? `${num(neto / horas)} aUEC/h` : '—'}</b></div>
      </div>
      <h3>🛒 Dónde comprarlo más barato</h3>
      ${compras(c).length ? `<div class="ord-tabla"><table><thead><tr><th>Terminal</th><th>Dónde</th><th>Compra</th></tr></thead><tbody>${compras(c).slice(0, 5).map((f, i) => `<tr><td>${i === 0 ? '⭐ ' : ''}${esc(f[1])}</td><td>${esc(lugar(f[0]))}</td><td><b>${num(f[2])} aUEC</b> <span class="viejo">${hace(f[5])}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="nota">UEX no tiene dónde comprarlo ahora.</p>'}
      ${venta ? `<p class="nota">También se puede vender a una terminal: lo mejor es <b>${esc(venta[1])}</b> (${esc(lugar(venta[0]))}) a ${num(venta[3])} aUEC por SCU.</p>` : ''}
      <p class="nota">Los precios son los que reporta la comunidad en UEX y cambian. Con <a href="misiones-orden.html">las misiones de la Orden</a> también ganas experiencia y fichas.</p>
    </div>`;
  }

  /** 📋 Misiones de abastecimiento (datos/misiones.json, tipo «Refueling»), juntas por nombre */
  function misiones() {
    if (!MIS) return '';
    const l = MIS.misiones.filter((m) => m.tipo === 'Refueling');
    if (!l.length) return '';
    const g = new Map();
    for (const m of l) {
      const t = m.t.replace(/^RSI Disc\. Month: /i, '').replace(/\s*\(\(?nave\)?\)\)?/i, '').replace(/[:\s]+$/, '').trim();
      const k = t.toUpperCase();
      if (!g.has(k)) g.set(k, { t, n: 0, sis: new Set(), pagas: [], rep: 0, f: new Set(), comp: false });
      const x = g.get(k); x.n++; (m.sis || []).forEach((s) => x.sis.add(s)); if (m.paga) x.pagas.push(m.paga); x.rep = Math.max(x.rep, ...(m.rep || []).map((r) => r[2] || 0)); if (MIS.facciones[m.f]) x.f.add(MIS.facciones[m.f].n); if (m.comp) x.comp = true;
    }
    const filas = [...g.values()].sort((a, b) => Math.max(0, ...b.pagas) - Math.max(0, ...a.pagas));
    const rango = (p) => (p.length ? (Math.min(...p) === Math.max(...p) ? `${num(p[0])}` : `${num(Math.min(...p))}–${num(Math.max(...p))}`) + ' aUEC' : '—');
    return `<div class="tarjeta"><h2>📋 Misiones de abastecimiento <small>· ${num(l.length)} en el juego</small></h2>
      <p>Llamadas de auxilio: aceptas una, vuelas hasta la nave varada y le pasas combustible de nave a nave. Necesitas una nave de abastecimiento como la Starfarer.</p>
      <p class="nota">Son las misiones que trae esta versión del juego, no contratos disponibles ahora mismo: aparecen en el juego cuando toca.</p>
      <div class="ord-tabla"><table><thead><tr><th>Misión</th><th>Quién la da</th><th>Sistemas</th><th>Paga</th><th>Reputación</th></tr></thead><tbody>
      ${filas.map((x) => `<tr><td><b>${esc(x.t)}</b> <span class="viejo">${x.n > 1 ? `${x.n} versiones` : ''}${x.comp ? ' · se comparte' : ''}</span></td><td>${esc([...x.f].join(', ') || '—')}</td><td>${esc([...x.sis].join(', '))}</td><td><b>${rango(x.pagas)}</b></td><td>${x.rep ? `+${num(x.rep)}` : '—'}</td></tr>`).join('')}
      </tbody></table></div>
      <p><a class="boton secundario" href="crafteo.html?tipo=Refueling#misiones">🎯 Verlas todas en Misiones (rango, enemigos y planos) →</a></p></div>`;
  }

  function pintar() {
    Ignis.dibujar($('in-app'), `<datalist id="in-naves">${NAVES.filter((n) => n.comb?.h).map((n) => `<option value="${esc(n.n)}">`).join('')}</datalist>
      <div class="in-rejilla">${llenar()}${negocio()}</div>${misiones()}
      <p class="nota ord-centro">Precios de <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a> (los reporta la comunidad). Tanques y gasto de la nave: datos del juego en el <a href="astillero.html">Astillero</a>.</p>`);
  }

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'in-h' || t.id === 'in-q') { est[t.id.slice(3)] = Number(t.value); guardar(); pintar(); $(t.id)?.focus(); }
    if (t.id === 'in-gasto-ab' && t.value !== '') { est.gastoAb = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
    if (t.id === 'in-min-ab' && t.value !== '') { est.minAb = Math.max(1, Number(t.value) || 1); guardar(); pintar(); }
    if (t.id === 'in-scu' && t.value !== '') { est.scu = Math.max(1, Number(t.value) || 1); guardar(); pintar(); }
    if (t.id === 'in-cobro' && t.value !== '') { est.cobro = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'in-nave') { const n = NAVES.find((x) => x.n.toLowerCase() === t.value.trim().toLowerCase()); if (n) { est.nave = n.id; guardar(); pintar(); } }
    if (t.id === 'in-ab') { est.ab = t.value; guardar(); pintar(); }
    if (t.id === 'in-tipo') { est.tipo = Number(t.value); est.cobro = null; guardar(); pintar(); }
    if (t.id === 'in-scu') { est.scu = Math.max(1, Number(t.value) || 1); guardar(); pintar(); }
    if (t.id === 'in-cobro') { est.cobro = Math.max(0, Number(t.value) || 0); guardar(); pintar(); }
  });

  const merc = (id) => Ignis.uex(`commodities_prices?id_commodity=${id}`, 15, (d) => d.map((f) => [Number(f.id_terminal), f.terminal_name, Number(f.price_buy) || 0, Number(f.price_sell) || 0, Number(f.scu_sell_stock) || 0, Number(f.date_modified) || 0])).catch(() => []);
  Promise.all([
    Ignis.datos('astillero'),
    Ignis.datos('medidas-orden').catch(() => ({})),
    Ignis.uex('fuel_prices_all', 15, (d) => d.map((f) => [Number(f.id_commodity), Number(f.id_terminal), f.terminal_name, Number(f.price_buy) || 0, Number(f.date_modified) || 0])).catch(() => []),
    Ignis.terminales().catch(() => new Map()),
    merc(HID),
    merc(QT),
    Ignis.datos('misiones').catch(() => null),
  ]).then(([a, m, rep, ter, h, q, mis]) => {
    MIS = mis;
    PIEZAS = a.piezas || {};
    NAVES = Ignis.prepararNaves(a.naves).filter((n) => n.comb).sort((x, y) => x.n.localeCompare(y.n));
    MED = m?.naves || {};
    REPOSTAR = rep;
    TER = ter;
    MERC = { [HID]: h, [QT]: q };
    if (!nave(est.nave)) est.nave = 'aegs-gladius';
    pintar();
  }).catch((e) => Ignis.error($('in-app'), e));
})();
