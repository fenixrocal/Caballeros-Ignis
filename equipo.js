// 🛒 Equipo: dónde comprar armas, armaduras y componentes, y qué misiones dan su blueprint
const { num, esc, dinero, donde, normalizar, hace } = Ignis;
const SECCION = {
  'Personal Weapons': '🔫 Armas personales', Armor: '🛡️ Armaduras', Undersuits: '🧥 Trajes interiores', Clothing: '👕 Ropa', Utility: '🧰 Utilidad',
  'Vehicle Weapons': '💥 Armas de nave', Systems: '⚙️ Componentes de nave', Avionics: '📡 Aviónica', Propulsion: '🌀 Propulsión', Miscellaneous: '🎒 Varios',
  Consumable: '💊 Consumibles', Liveries: '🎨 Pinturas', Decorations: '🪴 Decoración', Technology: '📱 Tecnología', Module: '🧩 Módulos', Flair: '✨ Adornos',
  Vehicles: '🚙 Vehículos', Commodities: '📦 Mercancías', Data: '💾 Datos', Other: '❔ Otros',
};
const NOMBRE = {
  Arms: 'Brazos', Backpacks: 'Mochilas', Helmets: 'Cascos', Legs: 'Piernas', Torso: 'Torso', 'Full Set': 'Conjunto completo', Footwear: 'Calzado', Gloves: 'Guantes', Hats: 'Gorros',
  Jackets: 'Chaquetas', Jumpsuits: 'Monos', Legwear: 'Pantalones', Shirts: 'Camisas', Consumables: 'Consumibles', Attachments: 'Accesorios de arma', 'Personal Weapons': 'Armas',
  Coolers: 'Enfriadores', 'Power Plants': 'Plantas de energía', 'Quantum Drives': 'Motores cuánticos', 'Shield Generators': 'Escudos', Undersuits: 'Trajes interiores',
  'Docking Collars': 'Collares de acople', 'External Fuel Tanks': 'Tanques externos', 'Fuel Nozzle': 'Boquillas de combustible', Gadgets: 'Gadgets', 'Mining Laser Heads': 'Láseres de minería',
  'Mining Modules': 'Módulos de minería', 'Scraper Beams': 'Rayos de recuperación', Guns: 'Cañones', 'Missile Racks': 'Lanzamisiles', Missiles: 'Misiles', Turrets: 'Torretas',
  'Tractor Beams': 'Rayos tractores', Eyeware: 'Gafas', Bombs: 'Bombas', Dresses: 'Vestidos', Mobiglas: 'MobiGlas', Batteries: 'Baterías', 'Flight Blade': 'Flight Blades',
  Radar: 'Radares', 'Gravity Generator': 'Generadores de gravedad', 'Jump Modules': 'Módulos de salto', 'Point Defense Cannon': 'Defensa de punto', 'Torpedo Tubes': 'Tubos de torpedo',
  Drinks: 'Bebidas', Foods: 'Comida', Container: 'Contenedores', 'Bomb Racks': 'Portabombas', 'Salvage Beams': 'Rayos de salvamento', Fabricator: 'Fabricadores',
  Liveries: 'Pinturas', Decorations: 'Decoraciones', Miscellaneous: 'Varios', Utility: 'Utilidad', Medical: 'Médico',
};
const TIPO_MISION = { Mercenary: 'Mercenario', 'Bounty Hunter': 'Cazarrecompensas', 'Ship Mining': 'Minería con nave', 'Hand Mining': 'Minería a mano', Salvage: 'Recuperación', Delivery: 'Reparto', Courier: 'Mensajería', Hauling: 'Transporte de carga', Collection: 'Recolección', Investigation: 'Investigación', Priority: 'Prioritaria' };
const catTexto = (c) => (c ? `${SECCION[c[0]] ?? c[0]} · ${NOMBRE[c[1]] ?? c[1]}` : '📐 Solo se craftea');
const duracion = (s) => { if (!s) return '—'; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.round(s % 60); return [h && `${h} h`, m && `${m} min`, x && `${x} s`].filter(Boolean).join(' ') || '0 s'; };

let O = null, C = null, T = null;
const lista = [];

async function verObjeto(x) {
  const salida = document.getElementById('r-obj');
  const bp = x.bp ?? C?.porNombre.get(normalizar(x.nombre));
  salida.innerHTML = `<button type="button" class="boton secundario" data-portada style="margin-bottom:1rem">⬅️ Ver todas las categorías</button><h2>${esc(x.nombre)}</h2><div class="chips"><span class="chip"><b>${esc(catTexto(x.cat))}</b></span>${bp ? '<span class="chip bien">📐 Se craftea</span>' : ''}</div><div id="precios"></div><div id="bp"></div>`;
  // Crafteo
  if (bp) {
    const ms = bp.misiones.slice(0, 6).map(([id, p]) => C.misiones[id]).filter(Boolean);
    document.getElementById('bp').innerHTML = `<div class="tarjeta"><h3>📐 Crafteo · ⏱️ ${duracion(bp.segundos)}</h3>
      <ul class="lista-limpia">${bp.ingredientes.map((i) => `<li>${i.opciones.map((o) => (o.recurso ? `<b>${num(o.cantidad, 2)} SCU</b> de ⛏️ ${esc(o.nombre)}` : `<b>${num(o.cantidad)} ×</b> 📦 ${esc(o.nombre)}`)).join(' <b>o</b> ')}</li>`).join('')}</ul>
      <h3 style="margin-top:1rem">🎯 Qué misiones dan el blueprint (${bp.misiones.length})</h3>
      ${ms.length ? `<ul class="lista-limpia">${bp.misiones.slice(0, 6).map(([id, p]) => { const m = C.misiones[id]; return `<li><span class="chip bien">🎲 ~${num(p * 100, 1)} %</span> <b>${esc(m.titulo)}</b>${m.faccion ? ` · ${esc(m.faccion)}` : ''}<div class="chips">${[TIPO_MISION[m.tipo] && `<span class="chip">${TIPO_MISION[m.tipo]}</span>`, m.sistemas.length && `<span class="chip">🌌 ${esc(m.sistemas.join(', '))}</span>`, `<span class="chip">🏅 ${esc(m.rango ?? 'sin requisito')}</span>`, m.paga && `<span class="chip">💰 ${num(m.paga)} aUEC</span>`].filter(Boolean).join('')}</div></li>`; }).join('')}</ul>` : '<p class="nota">Ninguna misión lo da en este parche: puede ser de inicio, de botín, de Wikelo o de un evento.</p>'}
      <a class="boton secundario" href="crafteo.html?bp=${encodeURIComponent(bp.nombre)}">📐 Ver todo en Crafteo (calidad, todas las misiones)</a></div>`;
  }
  // Precios en vivo
  const caja = document.getElementById('precios');
  if (!x.id) { caja.innerHTML = '<div class="tarjeta"><h3>🛒 Dónde comprarlo</h3><p class="nota">No se vende en tiendas según UEX: se consigue crafteándolo, como botín o en misiones.</p></div>'; return; }
  Ignis.cargando(caja, 'Buscando precios en UEX…');
  try {
    const [filas, terminales] = await Promise.all([Ignis.uex(`items_prices?id_item=${x.id}`, 15, (d) => d.map((f) => [Number(f.id_terminal), f.terminal_name, Number(f.price_buy) || 0, Number(f.price_sell) || 0, Number(f.date_modified) || 0])), T ?? (T = Ignis.terminales())]);
    const f = filas.map(([idt, terminal, compra, venta, fecha]) => ({ terminal, compra, venta, fecha, ...(terminales.get(idt) ?? {}) }));
    const comprar = f.filter((r) => r.compra > 0).sort((a, b) => a.compra - b.compra);
    const vender = f.filter((r) => r.venta > 0).sort((a, b) => b.venta - a.venta);
    const li = (r, campo) => `<li><span class="precio">${dinero(r[campo])}</span> · <b>${esc(r.terminal)}</b><br><small>${esc(donde(r) || 'lugar desconocido')} · ${hace(r.fecha)}</small></li>`;
    caja.innerHTML = `<div class="dos-columnas">
      <div class="tarjeta"><h3>🛒 Dónde comprarlo más barato</h3>${comprar.length ? `<ul class="lista-limpia">${comprar.slice(0, 10).map((r) => li(r, 'compra')).join('')}</ul>` : '<p class="nota">No se vende en tiendas según UEX.</p>'}</div>
      ${vender.length ? `<div class="tarjeta"><h3>💰 Dónde venderlo</h3><ul class="lista-limpia">${vender.slice(0, 8).map((r) => li(r, 'venta')).join('')}</ul></div>` : ''}
    </div>`;
  } catch (e) { Ignis.error(caja, e); }
  history.replaceState(null, '', `?q=${encodeURIComponent(x.nombre)}`);
}

function porCategoria(id) {
  const salida = document.getElementById('r-obj');
  const de = lista.filter((x) => (x.idCat ? String(x.idCat) === id : id === 'bp'));
  salida.innerHTML = `<button type="button" class="boton secundario" data-portada style="margin-bottom:1rem">⬅️ Ver todas las categorías</button>
    <h2>${esc(id === 'bp' ? '📐 Solo se craftea' : catTexto(O.categorias[id]))} (${de.length})</h2>
    <div class="tarjeta"><ul class="lista-limpia">${de.map((x, i) => `<li><a href="#" data-i="${lista.indexOf(x)}"><b>${esc(x.nombre)}</b></a>${x.bp || C?.porNombre.has(normalizar(x.nombre)) ? ' · 📐' : ''}</li>`).join('')}</ul></div>`;
}

// Lo que se ve al entrar: todas las categorías con cuántos objetos tiene cada una
function portada() {
  const salida = document.getElementById('r-obj');
  const cuenta = new Map();
  for (const x of lista) cuenta.set(x.idCat || 'bp', (cuenta.get(x.idCat || 'bp') || 0) + 1);
  const grupos = new Map();
  for (const [id, c] of Object.entries(O.categorias)) {
    if (!cuenta.get(Number(id)) || ['Commodities', 'Data'].includes(c[0])) continue;
    if (!grupos.has(c[0])) grupos.set(c[0], []);
    grupos.get(c[0]).push([id, NOMBRE[c[1]] ?? c[1], cuenta.get(Number(id))]);
  }
  const orden = Object.keys(SECCION);
  const bloques = [...grupos].sort((a, b) => (orden.indexOf(a[0]) + 99 * (orden.indexOf(a[0]) < 0)) - (orden.indexOf(b[0]) + 99 * (orden.indexOf(b[0]) < 0)))
    .map(([sec, cats]) => `<div class="tarjeta eq-grupo"><h3>${esc(SECCION[sec] ?? sec)}</h3><div class="chips">${cats.sort((a, b) => b[2] - a[2]).map(([id, n, c]) => `<button type="button" class="chip" data-cat="${id}">${esc(n)} <b>${num(c)}</b></button>`).join('')}</div></div>`);
  if (cuenta.get('bp')) bloques.push(`<div class="tarjeta eq-grupo"><h3>📐 Solo se craftea</h3><div class="chips"><button type="button" class="chip" data-cat="bp">No se vende en tiendas <b>${num(cuenta.get('bp'))}</b></button></div></div>`);
  salida.innerHTML = `<p class="nota" style="margin-top:0">${num(lista.length)} objetos. Busca uno arriba o elige una categoría:</p><div class="eq-grupos">${bloques.join('')}</div>`;
  document.getElementById('cat').value = '';
  history.replaceState(null, '', location.pathname);
}

const salida = document.getElementById('r-obj');
Ignis.cargando(salida, 'Cargando objetos…');
// El enlace directo (?q=) se lee antes de pintar la portada, que limpia la dirección
const pedido = new URLSearchParams(location.search).get('q');
Promise.all([Ignis.datos('objetos'), Ignis.datos('crafteo').catch(() => null)]).then(([o, c]) => {
  O = o;
  if (c) {
    const porNombre = new Map();
    for (const b of c.blueprints) { const k = normalizar(b.nombre); const ya = porNombre.get(k); if (!ya || b.misiones.length > ya.misiones.length) porNombre.set(k, b); }
    C = { porNombre, misiones: c.misiones };
  }
  const vistos = new Set();
  for (const [id, nombre, idCat] of o.items) { lista.push({ id, nombre, idCat, cat: o.categorias[idCat] }); vistos.add(normalizar(nombre)); }
  if (C) for (const [k, b] of C.porNombre) if (!vistos.has(k)) lista.push({ id: 0, nombre: b.nombre, idCat: 0, cat: null, bp: b });
  lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
  portada();
  Ignis.sugerir(document.getElementById('q-obj'), lista, verObjeto, { extra: (x) => esc(catTexto(x.cat).split(' · ').pop()) + (x.bp || C?.porNombre.has(normalizar(x.nombre)) ? ' · 📐' : '') });
  const usadas = new Set(lista.map((x) => x.idCat));
  const opciones = Object.entries(o.categorias).filter(([id, c]) => usadas.has(Number(id)) && !['Commodities', 'Data'].includes(c[0])).sort((a, b) => catTexto(a[1]).localeCompare(catTexto(b[1])));
  document.getElementById('cat').innerHTML += opciones.map(([id, c]) => `<option value="${id}">${esc(catTexto(c))}</option>`).join('') + '<option value="bp">📐 Solo se craftea (no se vende)</option>';
  document.getElementById('cat').onchange = (e) => e.target.value && porCategoria(e.target.value);
  salida.addEventListener('click', (e) => {
    if (e.target.closest('[data-portada]')) { document.getElementById('q-obj').value = ''; portada(); return; }
    const c = e.target.closest('[data-cat]');
    if (c) { document.getElementById('cat').value = c.dataset.cat; porCategoria(c.dataset.cat); return; }
  });
  salida.addEventListener('click', (e) => { const a = e.target.closest('[data-i]'); if (a) { e.preventDefault(); const x = lista[Number(a.dataset.i)]; document.getElementById('q-obj').value = x.nombre; verObjeto(x); scrollTo({ top: 0, behavior: 'smooth' }); } });
  const q = pedido;
  if (q) { const x = Ignis.buscar(lista, q)[0]; if (x) { document.getElementById('q-obj').value = x.nombre; verObjeto(x); } }
}).catch((e) => Ignis.error(salida, e));
