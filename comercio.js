// 💰 Comercio: precios y rutas (la misma lógica que /precio y /calcular de Ignis)
const { num, dinero, esc, hace, donde } = Ignis;

let datos = null;
async function cargar() {
  if (datos) return datos;
  const [precios, terminales, mercancias, naves] = await Promise.all([
    Ignis.uex('commodities_prices_all', 15, (d) => d.map((f) => [Number(f.id_commodity), f.commodity_name, Number(f.id_terminal), f.terminal_name, Number(f.price_buy) || 0, Number(f.price_sell) || 0, Number(f.scu_buy) || 0, Number(f.scu_sell_stock) || 0, Number(f.date_modified) || 0])),
    Ignis.terminales(),
    Ignis.uex('commodities', 1440, (d) => d.map((c) => [Number(c.id), c.name, Number(c.is_illegal) === 1 ? 1 : 0])),
    Ignis.naves(),
  ]);
  const ilegales = new Set(mercancias.filter((c) => c[2]).map((c) => c[0]));
  const filas = precios.map(([idc, nombre, idt, terminal, compra, venta, stock, demanda, fecha]) => {
    const t = terminales.get(idt) ?? {};
    return { nombre, idTerminal: idt, terminal, sistema: t.sistema ?? '', lugar: t.lugar ?? '', estacion: Boolean(t.estacion), compra, venta, stock, demanda, fecha, ilegal: ilegales.has(idc) };
  });
  const nombres = [...new Set(filas.map((f) => f.nombre))].sort().map((nombre) => ({ nombre, ilegal: filas.some((f) => f.nombre === nombre && f.ilegal) }));
  datos = { filas, nombres, naves };
  return datos;
}

// ================= RUTAS =================
function calcularRutas(filas, { presupuesto, scu, sistema = null, maxDias = 7, soloEstaciones = false }) {
  const limite = maxDias ? Date.now() / 1000 - maxDias * 86400 : 0;
  const valida = (f) => (!sistema || f.sistema === sistema) && (!limite || f.fecha >= limite) && (!soloEstaciones || f.estacion);
  const porMercancia = new Map();
  for (const f of filas) {
    if (!valida(f)) continue;
    if (!porMercancia.has(f.nombre)) porMercancia.set(f.nombre, { compras: [], ventas: [] });
    const m = porMercancia.get(f.nombre);
    if (f.compra > 0) m.compras.push(f);
    if (f.venta > 0) m.ventas.push(f);
  }
  const rutas = [];
  for (const [nombre, { compras, ventas }] of porMercancia) {
    let mejor = null;
    for (const c of compras) for (const v of ventas) {
      if (v.venta <= c.compra || c.idTerminal === v.idTerminal || c.terminal === v.terminal) continue;
      const topes = [['bodega', scu], ['presupuesto', Math.floor(presupuesto / c.compra)], ['stock', c.stock > 0 ? Math.floor(c.stock) : Infinity], ['demanda', v.demanda > 0 ? Math.floor(v.demanda) : Infinity]];
      const [limite, carga] = topes.reduce((a, b) => (b[1] < a[1] ? b : a));
      if (carga < 1) continue;
      const ganancia = carga * (v.venta - c.compra);
      if (!mejor || ganancia > mejor.ganancia) mejor = { nombre, compra: c, venta: v, carga, limite, ganancia, ilegal: c.ilegal || v.ilegal };
    }
    if (mejor) rutas.push(mejor);
  }
  return rutas.sort((a, b) => b.ganancia - a.ganancia);
}
const soloEstacion = (v) => Boolean(v) && /\bhull [c-e]\b/i.test(v.nombre);

/** Sin nave: la más pequeña que saca casi todo (95 %) el provecho posible a tu dinero. */
function recomendarNave(filas, lista, opciones) {
  const volables = lista.filter((v) => v.scu > 0 && !v.concepto && !v.terrestre && !/\bmodule\b|módulo/i.test(v.nombre));
  const marcadas = volables.filter((v) => v.carga);
  const deCarga = volables.filter((v) => marcadas.some((m) => m.nombre.startsWith(v.nombre)));
  const candidatas = deCarga.length ? deCarga : volables;
  const puntos = (v) => (/edition|best in show/i.test(v.nombre) ? 2 : 0) + (/cargo/i.test(v.nombre) ? 0 : 1);
  const naveCon = (scu, est) => candidatas.filter((v) => v.scu === scu && soloEstacion(v) === est).sort((a, b) => puntos(a) - puntos(b) || (a.masa || Infinity) - (b.masa || Infinity) || a.nombre.length - b.nombre.length)[0];
  const tipos = new Map();
  for (const v of candidatas) tipos.set(`${v.scu}|${soloEstacion(v)}`, { scu: v.scu, est: soloEstacion(v) });
  const pruebas = [];
  for (const t of [...tipos.values()].sort((a, b) => a.scu - b.scu)) {
    const r = calcularRutas(filas, { ...opciones, scu: t.scu, soloEstaciones: t.est })[0];
    if (r) pruebas.push({ ...t, ruta: r });
  }
  if (!pruebas.length) return null;
  const elegir = (tope) => {
    const dentro = pruebas.filter((p) => p.scu <= tope);
    if (!dentro.length) return null;
    const maxima = Math.max(...dentro.map((p) => p.ruta.ganancia));
    const p = dentro.find((x) => x.ruta.ganancia >= maxima * 0.95);
    return { nave: naveCon(p.scu, p.est), scu: p.scu, ruta: p.ruta };
  };
  const mejor = elegir(Infinity);
  const opcionesMenores = [];
  for (const [tope, etiqueta] of [[200, 'mediana'], [70, 'pequeña']]) {
    if (mejor.scu <= tope) continue;
    const o = elegir(tope);
    if (o && !opcionesMenores.some((x) => x.scu === o.scu)) opcionesMenores.push({ ...o, etiqueta });
  }
  return { ...mejor, opciones: opcionesMenores };
}

const MOTIVO = { bodega: '🚚 la bodega va llena', presupuesto: '💰 no te alcanza para más', stock: '📦 la tienda no tiene más', demanda: '🏪 el destino no compra más' };
const lugarHtml = (f) => `<b>${esc(f.terminal)}</b><small>${esc(donde(f) || 'lugar desconocido')} · ${hace(f.fecha)}</small>`;
function tarjetaRuta(r, i) {
  return `<div class="tarjeta ruta">
    <div style="display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;align-items:baseline">
      <h3 style="margin:0">${i + 1}. ${esc(r.nombre)} ${r.ilegal ? '<span class="chip mal">🚨 contrabando</span>' : ''}</h3>
      <span class="ganancia">+${dinero(r.ganancia)}</span>
    </div>
    <div class="flecha">
      <div>📥 Compra a <span class="precio">${num(r.compra.compra)}</span>/SCU<br>${lugarHtml(r.compra)}</div>
      <span>➡️</span>
      <div>📤 Vende a <span class="precio">${num(r.venta.venta)}</span>/SCU<br>${lugarHtml(r.venta)}</div>
    </div>
    <div class="chips"><button type="button" class="chip" style="cursor:pointer" data-guardar-ruta="${esc(r.nombre)}|${r.compra.idTerminal}|${r.venta.idTerminal}">${guardadas().some((g) => g.join('|') === `${r.nombre}|${r.compra.idTerminal}|${r.venta.idTerminal}`) ? '⭐ Guardada' : '☆ Guardar'}</button><span class="chip">📦 Carga <b>${num(r.carga)} SCU</b></span><span class="chip">💸 Inviertes <b>${dinero(r.carga * r.compra.compra)}</b></span><span class="chip">${MOTIVO[r.limite]}</span></div>
  </div>`;
}

// ⭐ Rutas guardadas en este dispositivo: [mercancía, terminal de compra, terminal de venta]; se ven con los precios de hoy
const guardadas = () => { try { return JSON.parse(localStorage.getItem('rutas-guardadas')) || []; } catch { return []; } };
function pintarGuardadas() {
  const caja = document.getElementById('mis-rutas'), l = guardadas(); if (!caja) return;
  if (!l.length || !datos) { caja.innerHTML = ''; return; }
  caja.innerHTML = `<div class="tarjeta"><h3 style="margin-top:0">⭐ Mis rutas guardadas</h3><ul class="lista-limpia">${l.map(([m, c, v]) => {
    const fc = datos.filas.find((f) => f.nombre === m && f.idTerminal === +c && f.compra > 0), fv = datos.filas.find((f) => f.nombre === m && f.idTerminal === +v && f.venta > 0);
    const margen = fc && fv ? fv.venta - fc.compra : null;
    return `<li><b>${esc(m)}</b> · ${esc(fc?.terminal || 'ya no se vende ahí')} ➡️ ${esc(fv?.terminal || 'ya no se compra ahí')}<br><small>${fc && fv ? `Compra ${num(fc.compra)} · vende ${num(fv.venta)} · <b style="color:${margen > 0 ? 'var(--bien, #6fe0a3)' : '#ff7d6b'}">${margen > 0 ? '+' : ''}${num(margen)} por SCU</b> · precios de ${hace(Math.min(fc.fecha, fv.fecha))}` : 'Sin precio de hoy en UEX'}</small> <button type="button" class="chip" style="cursor:pointer" data-quitar-ruta="${esc([m, c, v].join('|'))}" aria-label="Quitar ruta">✕</button></li>`;
  }).join('')}</ul></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-guardar-ruta],[data-quitar-ruta]'); if (!b) return;
  const k = b.dataset.guardarRuta || b.dataset.quitarRuta, l = guardadas().filter((g) => g.join('|') !== k);
  if (b.dataset.guardarRuta && l.length === guardadas().length) { l.unshift(k.split('|')); b.textContent = '⭐ Guardada'; } else if (b.dataset.guardarRuta) b.textContent = '☆ Guardar';
  localStorage.setItem('rutas-guardadas', JSON.stringify(l.slice(0, 20))); pintarGuardadas();
});

async function calcular(e) {
  e?.preventDefault();
  const salida = document.getElementById('r-rutas');
  document.getElementById('rutas-portada').innerHTML = '';
  const presupuesto = Ignis.leerDinero(document.getElementById('presupuesto').value);
  if (!presupuesto) return (salida.innerHTML = '<div class="tarjeta aviso-mal">❌ No entiendo tu dinero. Escribe por ejemplo <b>500k</b>, <b>1.5M</b> o <b>250000</b>.</div>');
  Ignis.cargando(salida, 'Leyendo precios de UEX…');
  let d;
  try { d = await cargar(); } catch (err) { return Ignis.error(salida, err); }
  const opciones = { presupuesto, sistema: document.getElementById('sistema').value || null, maxDias: Number(document.getElementById('dias').value) };
  const filas = document.getElementById('ilegal').checked ? d.filas : d.filas.filter((f) => !f.ilegal);
  const textoNave = document.getElementById('nave').value.trim();
  const scuManual = Number(document.getElementById('scu').value) || 0;
  let nave = textoNave ? Ignis.buscar(d.naves.filter((v) => v.scu > 0), textoNave, (v) => v.nombre)[0] : null;
  if (textoNave && !nave) return (salida.innerHTML = `<div class="tarjeta aviso-mal">❌ No encuentro la nave "${esc(textoNave)}" o no tiene bodega. Escríbela y elígela de la lista.</div>`);
  let cabecera = '';
  let rutas;
  if (nave || scuManual) {
    const scu = nave ? nave.scu : scuManual;
    rutas = calcularRutas(filas, { ...opciones, scu, soloEstaciones: soloEstacion(nave) });
    cabecera = `<div class="tarjeta"><h3>${nave ? `🚀 ${esc(nave.nombre)}` : '📦 Tu bodega'} · ${num(scu)} SCU · 💰 ${dinero(presupuesto)}</h3>${soloEstacion(nave) ? '<p class="nota">Esta nave no aterriza en planetas: solo se cuentan estaciones espaciales.</p>' : ''}</div>`;
  } else {
    const rec = recomendarNave(filas, d.naves, opciones);
    if (!rec) return (salida.innerHTML = '<div class="tarjeta">😕 No encontré rutas con esos filtros. Prueba con más días de datos o con otro sistema.</div>');
    rutas = calcularRutas(filas, { ...opciones, scu: rec.scu, soloEstaciones: soloEstacion(rec.nave) });
    cabecera = `<div class="tarjeta">
      <h3>💡 Nave recomendada: ${esc(rec.nave?.nombre ?? `${rec.scu} SCU`)} (${num(rec.scu)} SCU)</h3>
      <p class="paso" style="color:var(--suave)">Es la más pequeña que le saca casi todo el provecho a ${dinero(presupuesto)}. Más bodega no sirve si no te alcanza para llenarla.</p>
      ${rec.opciones.length ? `<div class="chips">${rec.opciones.map((o) => `<button class="chip" data-nave="${esc(o.nave?.nombre ?? '')}" style="cursor:pointer">Opción ${o.etiqueta}: <b>${esc(o.nave?.nombre ?? '')}</b> · +${dinero(o.ruta.ganancia)}</button>`).join('')}</div>` : ''}
    </div>`;
  }
  if (!rutas.length) return (salida.innerHTML = cabecera + '<div class="tarjeta">😕 No encontré rutas con esos filtros. Prueba con más días de datos, otro sistema o más dinero.</div>');
  let mostradas = 5;
  const pintar = () => {
    salida.innerHTML = cabecera + rutas.slice(0, mostradas).map(tarjetaRuta).join('') + (rutas.length > mostradas ? `<button class="mas" id="mas-rutas">Ver más rutas (${rutas.length - mostradas})</button>` : '');
    document.getElementById('mas-rutas')?.addEventListener('click', () => { mostradas += 5; pintar(); });
    salida.querySelectorAll('[data-nave]').forEach((b) => (b.onclick = () => { document.getElementById('nave').value = b.dataset.nave; calcular(); }));
  };
  pintar();
  if (innerWidth < 960) salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ================= PRECIOS =================
function verPrecio(nombre) {
  const salida = document.getElementById('r-precios');
  document.getElementById('precios-portada').classList.add('oculto');
  document.getElementById('mercancia').value = nombre;
  const filas = datos.filas.filter((f) => f.nombre === nombre);
  const vender = filas.filter((f) => f.venta > 0).sort((a, b) => b.venta - a.venta);
  const comprar = filas.filter((f) => f.compra > 0).sort((a, b) => a.compra - b.compra);
  const lista = (l, campo, extra) => l.length
    ? `<ul class="lista-limpia">${l.slice(0, 12).map((f) => `<li><span class="precio">${num(f[campo])}</span> /SCU · <b>${esc(f.terminal)}</b><br><small>${esc(donde(f))} · ${extra(f)} · ${hace(f.fecha)}</small></li>`).join('')}</ul>`
    : '<p class="nota">Nadie lo reporta en UEX.</p>';
  const ilegal = filas.some((f) => f.ilegal);
  salida.innerHTML = `
    <button type="button" class="boton secundario" id="volver-precios" style="margin-bottom:1rem">⬅️ Volver a las más vendidas</button>
    <h2>📦 ${esc(nombre)} ${ilegal ? '<span class="chip mal">🚨 contrabando</span>' : ''}</h2>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>📈 Dónde VENDER más caro</h3>${lista(vender, 'venta', (f) => (f.demanda ? `compran hasta ${num(f.demanda)} SCU` : 'demanda desconocida'))}</div>
      <div class="tarjeta"><h3>📉 Dónde COMPRAR más barato</h3>${lista(comprar, 'compra', (f) => (f.stock ? `${num(f.stock)} SCU en venta` : 'stock desconocido'))}</div>
    </div>`;
  document.getElementById('volver-precios').onclick = () => { salida.innerHTML = ''; document.getElementById('mercancia').value = ''; document.getElementById('precios-portada').classList.remove('oculto'); };
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ================= LO QUE SE VE AL ENTRAR =================
// Rutas: las mejores con un ejemplo fijo (1 millón y 96 SCU), con datos de hoy, de 3 días o de la semana
const EJEMPLO = { presupuesto: 1_000_000, scu: 96 };
let periodo = 1;
// 🕰️ Copia guardada de más de 2 días: no se recomiendan rutas (Tanda 0 punto 6)
const copiaVieja = () => { const t = Ignis.uexCopia?.(); return t != null && Date.now() - t > 2 * 86400e3; };
function portadaRutas() {
  const caja = document.getElementById('rutas-portada');
  const filas = datos.filas.filter((f) => !f.ilegal);
  const rutas = calcularRutas(filas, { ...EJEMPLO, maxDias: periodo }).slice(0, 5);
  const boton = (d, t) => `<button type="button" class="chip${periodo === d ? ' bien' : ''}" data-periodo="${d}" style="cursor:pointer">${t}</button>`;
  caja.innerHTML = `<h2 style="margin-bottom:.3rem">🔥 Las mejores rutas ahora</h2>
    <p class="nota" style="margin-top:0">Ejemplo con <b>${dinero(EJEMPLO.presupuesto)}</b> y una bodega de <b>${num(EJEMPLO.scu)} SCU</b>, sin contrabando. Pon arriba tu dinero y tu nave para calcular la tuya.</p>
    <div class="cm-periodos">${boton(1, '📅 Precios de hoy')}${boton(3, '🗓️ Últimos 3 días')}${boton(7, '📆 Esta semana')}</div>
    ${copiaVieja() ? `<div class="tarjeta aviso-mal">🕰️ UEX no responde y los precios guardados en este dispositivo son de ${hace(Ignis.uexCopia() / 1000)}. Con precios tan viejos <b>no te recomendamos una ruta</b>: podrías perder dinero. Prueba de nuevo en unos minutos.</div>` : rutas.length ? rutas.map(tarjetaRuta).join('') : '<div class="tarjeta">😕 Nadie reportó precios suficientes en este tiempo. Prueba con más días.</div>'}`;
  caja.querySelectorAll('[data-periodo]').forEach((b) => (b.onclick = () => { periodo = Number(b.dataset.periodo); portadaRutas(); }));
}
// Precios: las que mejor se venden, las que más margen dejan y todas las mercancías
function portadaPrecios() {
  const caja = document.getElementById('precios-portada');
  const semana = Date.now() / 1000 - 7 * 86400;
  const porNombre = new Map();
  for (const f of datos.filas) {
    if (f.ilegal || f.fecha < semana) continue;
    const m = porNombre.get(f.nombre) ?? { nombre: f.nombre, venta: null, compra: null };
    if (f.venta > 0 && (!m.venta || f.venta > m.venta.venta)) m.venta = f;
    if (f.compra > 0 && (!m.compra || f.compra < m.compra.compra)) m.compra = f;
    porNombre.set(f.nombre, m);
  }
  const todas = [...porNombre.values()];
  // Solo mercancías de comercio (que también se compran en algún lado): así no salen menas sin refinar, regalos ni objetos raros
  const comerciables = new Set(datos.filas.filter((f) => f.compra > 0).map((f) => f.nombre));
  const caras = todas.filter((m) => m.venta && comerciables.has(m.nombre)).sort((a, b) => b.venta.venta - a.venta.venta).slice(0, 10);
  const margen = todas.filter((m) => m.venta && m.compra && m.venta.terminal !== m.compra.terminal && m.venta.venta > m.compra.compra)
    .sort((a, b) => (b.venta.venta - b.compra.compra) - (a.venta.venta - a.compra.compra)).slice(0, 10);
  const fila = (m, valor, detalle) => `<li><span><button type="button" data-mercancia="${esc(m.nombre)}">${esc(m.nombre)}</button><small>${detalle}</small></span><span class="precio">${valor}</span></li>`;
  caja.innerHTML = `<div class="cm-top">
      <div class="tarjeta"><h3>💎 Las 10 que mejor se venden</h3><ol>${caras.map((m) => fila(m, `${num(m.venta.venta)}/SCU`, `en ${esc(m.venta.terminal)} · ${hace(m.venta.fecha)}`)).join('')}</ol></div>
      <div class="tarjeta"><h3>📊 Las 10 que más dejan por SCU</h3><ol>${margen.map((m) => fila(m, `+${num(m.venta.venta - m.compra.compra)}/SCU`, `compra en ${esc(m.compra.terminal)} · vende en ${esc(m.venta.terminal)}`)).join('')}</ol></div>
    </div>
    <h3>📦 Todas las mercancías (${datos.nombres.length})</h3>
    <div class="cm-todas">${datos.nombres.map((x) => `<button type="button" class="chip" data-mercancia="${esc(x.nombre)}">${x.ilegal ? '🚨 ' : ''}${esc(x.nombre)}</button>`).join('')}</div>
    <p class="nota">Con precios de la última semana que reporta la comunidad en UEX, sin contrabando. Toca una para ver dónde comprarla y venderla.</p>`;
  caja.querySelectorAll('[data-mercancia]').forEach((b) => (b.onclick = () => verPrecio(b.dataset.mercancia)));
}

// ================= INICIO =================
Ignis.pestanas();
document.getElementById('f-rutas').addEventListener('submit', calcular);
Ignis.cargando(document.getElementById('rutas-portada'), 'Leyendo precios de UEX…');
cargar().then((d) => {
  pintarGuardadas();
  portadaRutas();
  portadaPrecios();
  Ignis.sugerir(document.getElementById('mercancia'), d.nombres, (x) => verPrecio(x.nombre), { extra: (x) => (x.ilegal ? '🚨' : '') });
  Ignis.sugerir(document.getElementById('nave'), d.naves.filter((v) => v.scu > 0 && !v.terrestre), () => {}, { extra: (v) => `${num(v.scu)} SCU` });
}).catch((e) => { Ignis.error(document.getElementById('precios-portada'), e); Ignis.error(document.getElementById('rutas-portada'), e); });
