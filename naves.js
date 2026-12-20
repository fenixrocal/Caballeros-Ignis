// 🚀 Naves: ficha y dónde comprarla o rentarla en el juego (como /nave de Ignis)
const { num, esc, dinero, donde } = Ignis;
let N = null;

async function cargar() {
  const [naves, compras, rentas, terminales] = await Promise.all([
    Ignis.naves(),
    Ignis.uex('vehicles_purchases_prices_all', 360, (d) => d.map((f) => [Number(f.id_vehicle), Number(f.id_terminal), f.terminal_name, Number(f.price_buy) || 0])),
    Ignis.uex('vehicles_rentals_prices_all', 360, (d) => d.map((f) => [Number(f.id_vehicle), Number(f.id_terminal), f.terminal_name, Number(f.price_rent) || 0])).catch(() => []),
    Ignis.terminales(),
  ]);
  const agrupar = (lista) => {
    const m = new Map();
    for (const [idv, idt, terminal, precio] of lista) {
      if (!(precio > 0)) continue;
      const t = terminales.get(idt) ?? {};
      if (!m.has(idv)) m.set(idv, []);
      m.get(idv).push({ terminal, precio, ...t });
    }
    for (const l of m.values()) l.sort((a, b) => a.precio - b.precio);
    return m;
  };
  return { naves: naves.filter((v) => !/\bmodule\b/i.test(v.nombre)), compras: agrupar(compras), rentas: agrupar(rentas) };
}

const ROL = (v) => [v.carga && '📦 Carga', v.terrestre && '🚙 Vehículo terrestre', v.concepto && '🧪 Concepto (aún no vuela)'].filter(Boolean);
function verNave(v) {
  const salida = document.getElementById('r-nave');
  const compra = N.compras.get(v.id) ?? [];
  const renta = N.rentas.get(v.id) ?? [];
  const lista = (l, sufijo) => `<ul class="lista-limpia">${l.slice(0, 8).map((f) => `<li><span class="precio">${dinero(f.precio)}</span>${sufijo} · <b>${esc(f.terminal)}</b><br><small>${esc(donde(f))}</small></li>`).join('')}</ul>`;
  const medidas = v.largo ? `${num(v.largo, 1)} × ${num(v.ancho, 1)} × ${num(v.alto, 1)} m` : null;
  salida.innerHTML = `
    <div class="dos-columnas">
      <div>${v.foto || v.fotoUex ? `<img class="foto-grande" id="foto" src="${esc(v.foto || v.fotoUex)}" alt="${esc(v.nombre)}" referrerpolicy="no-referrer">` : ''}</div>
      <div class="tarjeta">
        <h2>🚀 ${esc(v.nombre)}</h2>
        <div class="chips">${v.fabricante ? `<span class="chip">🏭 <b>${esc(v.fabricante)}</b></span>` : ''}${ROL(v).map((r) => `<span class="chip">${r}</span>`).join('')}</div>
        <ul class="lista-limpia">
          <li>👥 Tripulación: <b>${esc(v.crew || '—')}</b></li>
          <li>📦 Bodega: <b>${v.scu ? `${num(v.scu)} SCU` : 'sin bodega'}</b></li>
          ${v.tamano ? `<li>🛬 Plataforma de aterrizaje: <b>${esc(v.tamano)}</b></li>` : ''}
          ${medidas ? `<li>📏 Medidas (largo × ancho × alto): <b>${medidas}</b></li>` : ''}
          ${v.masa ? `<li>⚖️ Masa: <b>${num(v.masa)} kg</b></li>` : ''}
          <li>🌀 Salto cuántico: <b>${v.cuantico ? 'Sí' : 'No'}</b></li>
        </ul>
        <div class="botones" style="justify-content:flex-start;margin-top:1rem">
          <a class="boton" href="dps.html">🛠️ Armas y componentes</a>
          ${v.rsi ? `<a class="boton secundario" href="${esc(v.rsi)}" target="_blank" rel="noopener">🌐 Tienda de RSI</a>` : ''}
        </div>
      </div>
    </div>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>🛒 Dónde comprarla en el juego</h3>${compra.length ? lista(compra, '') : '<p class="nota">No se vende en el juego según UEX.</p>'}</div>
      <div class="tarjeta"><h3>🔑 Dónde rentarla</h3>${renta.length ? lista(renta, ' /día') : '<p class="nota">No se renta en el juego según UEX.</p>'}</div>
    </div>`;
  const img = document.getElementById('foto');
  if (img && v.fotoUex && v.foto !== v.fotoUex) img.onerror = () => { img.onerror = () => img.remove(); img.src = v.fotoUex; };
  else if (img) img.onerror = () => img.remove();
  history.replaceState(null, '', `?nave=${encodeURIComponent(v.corto || v.nombre)}`);
}

const salida = document.getElementById('r-nave');
Ignis.cargando(salida, 'Cargando naves…');
cargar().then((d) => {
  N = d;
  salida.innerHTML = `<div class="vacio"><div class="emoji">🚀</div>${num(N.naves.length)} naves y vehículos. Escribe el nombre y elígela de la lista.</div>`;
  Ignis.sugerir(document.getElementById('q-nave'), N.naves, verNave, { extra: (v) => (N.compras.has(v.id) ? '🛒 en el juego' : '') });
  const q = new URLSearchParams(location.search).get('nave');
  if (q) { const v = Ignis.buscar(N.naves, q)[0] ?? Ignis.buscar(N.naves, q, (x) => x.corto)[0]; if (v) { document.getElementById('q-nave').value = v.nombre; verNave(v); } }
}).catch((e) => Ignis.error(salida, e));
