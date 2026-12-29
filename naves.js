// 🚀 Naves: ficha y dónde comprarla o rentarla en el juego (como /nave de Ignis)
const { num, esc, dinero, donde } = Ignis;
let N = null;

async function cargar() {
  const [naves, compras, rentas, terminales] = await Promise.all([
    Ignis.naves(),
    Ignis.comprasNaves(),
    Ignis.rentasNaves().catch(() => []),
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

// 🛸 Datos de combate de ProteoDPS (de Braisro28): escudo, casco, blindaje y armas de serie
const PROTEO = 'https://raw.githubusercontent.com/braisswc-stack/ProteoDPS-/main/docs/';
let PD = null;
async function proteo() {
  const clave = 'proteo1';
  try {
    const c = JSON.parse(localStorage.getItem(clave));
    if (c && Date.now() - c.t < 12 * 3600e3) return c.d;
  } catch { /* sin caché */ }
  const [d, fotos] = await Promise.all([
    fetch(`${PROTEO}data.json`).then((r) => r.json()),
    fetch(`${PROTEO}fotos.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ]);
  const armas = new Map(d.w.map((w) => [w.id, w]));
  const cabe = (w, h) => w && w.s >= (h.mn ?? h.s) && w.s <= h.s && ((h.rq || []).length ? !!w.lk && h.rq.includes(w.lk) : !w.lk);
  const naves = d.s.map((s) => {
    let piloto = 0, torretas = 0;
    for (const h of s.hp || []) {
      const w = armas.get(h.w);
      if (!cabe(w, h)) continue;
      if (h.k === 'T') torretas += w.dps; else piloto += w.dps;
    }
    return { id: s.id, n: s.n, sh: s.sh, hu: s.hu, ar: s.ar, rg: s.rg, abP: s.abP, rP: s.rP, rD: s.rD, rE: s.rE, mE: s.mE, mP: s.mP, piloto, torretas, foto: fotos[s.id] || null };
  });
  const datos = { ver: d.ver, naves };
  try { localStorage.setItem(clave, JSON.stringify({ t: Date.now(), d: datos })); } catch { /* lleno */ }
  return datos;
}
function combate(v) {
  if (!PD) return null;
  const n = (x) => Ignis.normalizar(x).replace(/[^a-z0-9]+/g, ' ').trim();
  const a = n(v.nombre), b = n(v.corto);
  const sin = (x) => n(x.n.split(' ').slice(1).join(' '));
  return PD.naves.find((x) => n(x.n) === a) ?? PD.naves.find((x) => sin(x) === b)
    ?? PD.naves.filter((x) => n(x.n).startsWith(a)).sort((x, y) => x.n.length - y.n.length)[0] ?? null;
}
const pct = (x) => `${Math.round(x * 100)} %`;
// 📸 Capturas del dueño (datos/naves-capturas.json): sus vistas debajo del holograma; tocar una la pone en el holograma
let CAP = null, VISTA = null;
function vistas(v, cartaId) {
  const k = CAP && Object.keys(CAP.carta || {}).find((x) => CAP.carta[x] === cartaId); if (!k) return;
  const l = [...(CAP.naves[k] || []).map((f, i) => [f, `Vista ${i + 1}`]), ...(CAP.arriba?.[k] ? [[CAP.arriba[k], 'Desde arriba']] : [])];
  if (!l.length || !document.getElementById('holo-nave')) return;
  let el = document.getElementById('nv-vistas'); if (!el) { el = document.createElement('div'); el.id = 'nv-vistas'; el.className = 'nv-vistas'; }
  el.innerHTML = `<small>📸 Vistas en el juego (${l.length})</small><div>${l.map(([f, t]) => `<button type="button" data-vista="${esc(f)}" class="${f === VISTA ? 'on' : ''}" title="${t}" aria-label="${t}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join('')}${VISTA ? '<button type="button" data-vista="" class="txt">Oficial</button>' : ''}</div><p class="credito">Captura: FenixRocal · Caballeros Ignis · Star Citizen® · Made By The Community</p>`;
  el.onclick = (e) => { const b = e.target.closest('[data-vista]'); if (!b) return; VISTA = b.dataset.vista || null; holograma(v); };
  document.getElementById('holo-nave').append(el);
}
function holograma(v) {
  const caja = document.getElementById('holo-nave');
  if (!caja || !window.HoloNave) return;
  const c = combate(v);
  // 🎴 Su carta de la colección Flota (cartas.html), buscada por nombre
  Promise.all([Ignis.datos('cartas'), CAP ? CAP : Ignis.datos('naves-capturas').catch(() => ({ naves: {} }))]).then(([d, cp]) => { CAP = cp;
    const n = Ignis.normalizar(v.nombre);
    const c = (d.cartas || []).filter((x) => x.cat === 'nave').sort((a, b) => b.n.length - a.n.length).find((x) => x.cat === 'nave' && (n === Ignis.normalizar(x.n) || n.endsWith(' ' + Ignis.normalizar(x.n))));
    const b = document.getElementById('nv-carta');
    if (c && b) { b.href = `cartas.html?carta=${encodeURIComponent(c.id)}&variante=holo`; b.hidden = false; }
    if (c) vistas(v, c.id);
  }).catch(() => {});
  const h = HoloNave.crear({ nombre: v.nombre, foto: VISTA || c?.foto, fotos: [v.foto, v.fotoUex] });
  caja.replaceChildren(h.el);
  if (!c) {
    h.estado({ escudo: 1, casco: 1 });
    caja.insertAdjacentHTML('beforeend', `<p class="nota" style="text-align:center">${PD ? 'ProteoDPS aún no tiene datos de combate de esta nave.' : 'Cargando datos de combate…'}</p>`);
    return;
  }
  h.estado({ escudo: 1, casco: 1, escudoHp: c.sh, cascoHp: c.hu });
  const dato = (t, x) => `<div><small>${t}</small><b>${x}</b></div>`;
  caja.insertAdjacentHTML('beforeend', `
    <div class="holo-datos">
      ${dato('⚙️ Blindaje', `${num(c.ar)} HP`)}
      ${dato('🔫 DPS piloto', num(c.piloto))}${c.torretas ? dato('🎯 DPS torretas', num(c.torretas)) : ''}${c.rg ? dato('♻️ Recarga escudo', `${num(c.rg)}/s`) : ''}
    </div>
    <ul class="lista-limpia holo-dano">
      <li><b style="color:#5cc8f2">⚡ Energía</b>: baja el escudo al 100 %${c.rE ? ` (resiste ${pct(c.rE)})` : ''}; en el casco hace el <b>${pct(c.mE)}</b>.</li>
      <li><b style="color:#d9a066">💥 Balística</b>: el <b>${pct(1 - c.abP)}</b> atraviesa el escudo directo al casco; en el casco hace el <b>${pct(c.mP)}</b>.</li>
      <li><b style="color:#b892ff">🌀 Distorsión</b>: no daña el casco${c.rD ? `, y el escudo resiste el ${pct(c.rD)}` : ''}.</li>
    </ul>
    <div class="botones"><a class="boton" href="dps.html">⚔️ Comparar y equipar en ProteoDPS</a></div>
    <p class="nota" style="text-align:center">Datos de combate de <a href="https://braisswc-stack.github.io/ProteoDPS-/" target="_blank" rel="noopener">ProteoDPS de Braisro28</a> (${esc(PD.ver)}). DPS en ráfaga con las armas de serie.</p>`);
}

const ROL = (v) => [v.carga && '📦 Carga', v.terrestre && '🚙 Vehículo terrestre', v.concepto && '🧪 Concepto (aún no vuela)'].filter(Boolean);
function verNave(v) {
  if (actual !== v) VISTA = null;
  actual = v;
  const salida = document.getElementById('r-nave');
  const compra = N.compras.get(v.id) ?? [];
  const renta = N.rentas.get(v.id) ?? [];
  const lista = (l, sufijo) => `<ul class="lista-limpia">${l.slice(0, 8).map((f) => `<li><span class="precio">${dinero(f.precio)}</span>${sufijo} · <b>${esc(f.terminal)}</b><br><small>${esc(donde(f))}</small></li>`).join('')}</ul>`;
  const medidas = v.largo ? `${num(v.largo, 1)} × ${num(v.ancho, 1)} × ${num(v.alto, 1)} m` : null;
  salida.innerHTML = `
    <div class="dos-columnas">
      <div class="tarjeta holo-tarjeta" id="holo-nave"></div>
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
          <a class="boton secundario" id="nv-carta" hidden>🎴 Su carta holo</a>
          ${v.rsi ? `<a class="boton secundario" href="${esc(v.rsi)}" target="_blank" rel="noopener">🌐 Tienda de RSI</a>` : ''}
        </div>
      </div>
    </div>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>🛒 Dónde comprarla en el juego</h3>${compra.length ? lista(compra, '') : '<p class="nota">No se vende en el juego según UEX.</p>'}</div>
      <div class="tarjeta"><h3>🔑 Dónde rentarla</h3>${renta.length ? lista(renta, ' /día') : '<p class="nota">No se renta en el juego según UEX.</p>'}</div>
    </div>`;
  holograma(v);
  history.replaceState(null, '', `?nave=${encodeURIComponent(v.corto || v.nombre)}`);
}

const salida = document.getElementById('r-nave');
Ignis.cargando(salida, 'Cargando naves…');
let actual = null;
proteo().then((d) => { PD = d; if (actual) holograma(actual); }).catch(() => { /* sin datos de combate: solo la ficha */ });
cargar().then((d) => {
  N = d;
  salida.innerHTML = `<div class="vacio"><div class="emoji">🚀</div>${num(N.naves.length)} naves y vehículos. Toca el buscador y elígela de la lista.<p class="nota">Aquí están las naves de la Ship Matrix de RSI (las que se venden como nave). El <a href="astillero.html">⚓ Astillero</a> tiene más (308) porque suma variantes del juego: ediciones de evento, de exhibición y versiones especiales.</p></div>`;
  Ignis.sugerir(document.getElementById('q-nave'), N.naves, verNave, { extra: (v) => (N.compras.has(v.id) ? '🛒 en el juego' : '') });
  const q = new URLSearchParams(location.search).get('nave');
  if (q) { const v = Ignis.buscar(N.naves, q)[0] ?? Ignis.buscar(N.naves, q, (x) => x.corto)[0]; if (v) { document.getElementById('q-nave').value = v.nombre; verNave(v); } }
}).catch((e) => Ignis.error(salida, e));
