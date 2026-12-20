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
    <div class="chips"><span class="chip">📦 Carga <b>${num(r.carga)} SCU</b></span><span class="chip">💸 Inviertes <b>${dinero(r.carga * r.compra.compra)}</b></span><span class="chip">${MOTIVO[r.limite]}</span></div>
  </div>`;
}

async function calcular(e) {
  e?.preventDefault();
  const salida = document.getElementById('r-rutas');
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
  const filas = datos.filas.filter((f) => f.nombre === nombre);
  const vender = filas.filter((f) => f.venta > 0).sort((a, b) => b.venta - a.venta);
  const comprar = filas.filter((f) => f.compra > 0).sort((a, b) => a.compra - b.compra);
  const lista = (l, campo, extra) => l.length
    ? `<ul class="lista-limpia">${l.slice(0, 12).map((f) => `<li><span class="precio">${num(f[campo])}</span> /SCU · <b>${esc(f.terminal)}</b><br><small>${esc(donde(f))} · ${extra(f)} · ${hace(f.fecha)}</small></li>`).join('')}</ul>`
    : '<p class="nota">Nadie lo reporta en UEX.</p>';
  const ilegal = filas.some((f) => f.ilegal);
  salida.innerHTML = `
    <h2>📦 ${esc(nombre)} ${ilegal ? '<span class="chip mal">🚨 contrabando</span>' : ''}</h2>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>📈 Dónde VENDER más caro</h3>${lista(vender, 'venta', (f) => (f.demanda ? `compran hasta ${num(f.demanda)} SCU` : 'demanda desconocida'))}</div>
      <div class="tarjeta"><h3>📉 Dónde COMPRAR más barato</h3>${lista(comprar, 'compra', (f) => (f.stock ? `${num(f.stock)} SCU en venta` : 'stock desconocido'))}</div>
    </div>`;
}

// ================= INICIO =================
Ignis.pestanas();
document.getElementById('f-rutas').addEventListener('submit', calcular);
cargar().then((d) => {
  Ignis.sugerir(document.getElementById('mercancia'), d.nombres, (x) => verPrecio(x.nombre), { extra: (x) => (x.ilegal ? '🚨' : '') });
  Ignis.sugerir(document.getElementById('nave'), d.naves.filter((v) => v.scu > 0 && !v.terrestre), () => {}, { extra: (v) => `${num(v.scu)} SCU` });
}).catch((e) => Ignis.error(document.getElementById('r-precios'), e));
