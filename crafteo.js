// 📐 Crafteo: blueprints, misiones y materiales (la misma lógica que /blueprint y /mision de Ignis)
const { num, esc, normalizar } = Ignis;
const TIPOS = {
  armour: '🛡️ Armadura', weapons: '🔫 Arma', ammo: '🔋 Munición', cooler: '❄️ Enfriador', powerplant: '⚡ Planta de energía', shield: '🛡️ Escudo', radar: '📡 Radar',
  quantumdrive: '🌀 Motor cuántico', mininglaser: '⛏️ Láser de minería', miningmodule: '⛏️ Módulo de minería', orepod: '📦 Contenedor de mineral', salvage: '♻️ Recuperación',
  tractorbeam: '🧲 Rayo tractor', refuelling: '⛽ Reabastecimiento',
};
const GEAR = { fpsgear: 'Equipo FPS', vehiclegear: 'Componente de nave', missionitems: 'Objeto de misión' };
const TIPO_MISION = {
  Mercenary: 'Mercenario', 'Bounty Hunter': 'Cazarrecompensas', 'Ship Mining': 'Minería con nave', 'Hand Mining': 'Minería a mano', Refueling: 'Reabastecimiento', Salvage: 'Recuperación',
  Delivery: 'Reparto', Courier: 'Mensajería', Hauling: 'Transporte de carga', 'Hauling - Interstellar': 'Transporte interestelar', Collection: 'Recolección', Investigation: 'Investigación', Priority: 'Prioritaria',
};
const PROPIEDADES = {
  armor_temperaturemin: 'Temperatura mínima que aguanta', armor_temperaturemax: 'Temperatura máxima que aguanta', armor_damagemitigation: 'Reducción de daño',
  armor_radiationdissipation: 'Disipación de radiación', health_maxhealth: 'Integridad (vida)', itemresource_powergeneration: 'Energía que genera',
  itemresource_coolantgeneration: 'Refrigeración', shield_maxhealth: 'Fuerza máxima del escudo', weapon_damage: 'Daño por impacto',
  weapon_recoil_smoothness: 'Suavidad del retroceso', weapon_recoil_handling: 'Control del retroceso', weapon_recoil_kick: 'Golpe del retroceso',
  weapon_firerate: 'Cadencia de fuego', radar_minaimassistdistance: 'Distancia mín. de asistencia de apuntado', radar_maxaimassistdistance: 'Distancia máx. de asistencia de apuntado',
  quantum_speed: 'Velocidad cuántica', quantum_fuelrequirement: 'Consumo de combustible cuántico', weapon_tractor_fullstrengthdist: 'Distancia a toda potencia',
  weapon_tractor_maxdist: 'Distancia máxima', weapon_tractor_force: 'Fuerza del rayo', weapon_tractor_maxvolume: 'Volumen máximo',
  weapon_hullscraping_radius: 'Radio', weapon_hullscraping_speed: 'Velocidad', weapon_hullscraping_efficiency: 'Eficiencia',
};
const tipoTexto = (b) => TIPOS[b.tipo] ?? (b.gear === 'missionitems' ? '📜 Objeto de misión' : `🧩 ${GEAR[b.gear] ?? 'Objeto'}`);
const duracion = (s) => {
  if (!s) return '—';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), seg = Math.round(s % 60);
  return [h && `${h} h`, m && `${m} min`, seg && `${seg} s`].filter(Boolean).join(' ') || '0 s';
};
const porciento = (p) => `~${num(p * 100, 1)} %`;

let D = null;
function indexar(d) {
  // Blueprints repetidos con el mismo nombre: se deja uno y se le juntan las misiones
  const porNombre = new Map();
  for (const b of d.blueprints) {
    const k = normalizar(b.nombre);
    const ya = porNombre.get(k);
    if (!ya) porNombre.set(k, b);
    else {
      const [queda, sobra] = b.misiones.length > ya.misiones.length ? [b, ya] : [ya, b];
      const vistas = new Set(queda.misiones.map(([id]) => id));
      for (const m of sobra.misiones) if (!vistas.has(m[0])) queda.misiones.push(m);
      porNombre.set(k, queda);
    }
  }
  d.porId = new Map(d.blueprints.map((b) => [b.id, porNombre.get(normalizar(b.nombre))]));
  d.blueprints = [...porNombre.values()];
  const grupos = new Map();
  for (const m of d.misiones) {
    const k = `${m.titulo}|${m.faccion}`;
    if (!grupos.has(k)) grupos.set(k, { nombre: m.titulo, faccion: m.faccion, variantes: [] });
    grupos.get(k).variantes.push(m);
  }
  d.grupos = [...grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  d.listaMateriales = d.materiales.map((nombre) => ({ nombre }));
  return d;
}

// ---------- Calidad ----------
function factor(efectos, clave, q) {
  const tramos = efectos.filter((e) => e.clave === clave).sort((a, b) => a.q0 - b.q0);
  const t = tramos.find((e) => q >= e.q0 && q <= e.q1) ?? (q < tramos[0].q0 ? tramos[0] : tramos.at(-1));
  const x = Math.min(1, Math.max(0, (q - t.q0) / (t.q1 - t.q0 || 1)));
  return t.m0 + (t.m1 - t.m0) * x;
}
function cambio(f, efectos, clave) {
  const p = Math.round((f - 1) * 1000) / 10;
  if (!p) return '<span class="chip">±0 %</span>';
  const a = factor(efectos, clave, 0), z = factor(efectos, clave, 1000);
  const bueno = z < a ? p < 0 : p > 0;
  return `<span class="chip ${bueno ? 'bien' : 'mal'}">${bueno ? '🟢' : '🔴'} ${p > 0 ? '+' : ''}${num(p, 1)} %</span>`;
}
const claves = (efectos) => [...new Set(efectos.map((e) => e.clave))];
const nombreRanura = (i) => i.opciones.map((o) => o.nombre).join(' o ');

// ---------- Vistas ----------
const material = (o) => `${o.recurso ? `<b>${num(o.cantidad, 2)} SCU</b> de ⛏️ <a href="#materiales" data-material="${esc(o.nombre)}">${esc(o.nombre)}</a>` : `<b>${num(o.cantidad)} ×</b> 📦 ${esc(o.nombre)}`}${o.calidad > 1 ? ` <small>(calidad ≥ ${num(o.calidad)})</small>` : ''}`;
function bloqueMision(m, p) {
  const tipo = TIPO_MISION[m.tipo] ?? m.tipo;
  return `<li>
    ${p != null ? `<span class="chip bien">🎲 ${porciento(p)}</span> ` : ''}<a href="#misiones" data-mision="${esc(m.titulo)}|${esc(m.faccion ?? '')}"><b>${esc(m.titulo)}</b></a>${m.faccion ? ` · ${esc(m.faccion)}` : ''}
    <div class="chips">${[tipo && `<span class="chip">${esc(tipo)}</span>`, m.sistemas.length && `<span class="chip">🌌 ${esc(m.sistemas.join(', '))}</span>`, `<span class="chip">🏅 ${esc(m.rango ?? 'sin requisito')}</span>`, m.paga && `<span class="chip">💰 <b>${num(m.paga)}</b> aUEC</span>`, m.rep && `<span class="chip">⭐ +${num(m.rep)} rep</span>`, m.ilegal && '<span class="chip mal">🚨 ilegal</span>'].filter(Boolean).join('')}</div>
  </li>`;
}

function verBlueprint(b) {
  const salida = document.getElementById('r-bp');
  const conEfectos = b.ingredientes.filter((i) => i.efectos?.length);
  const calidades = conEfectos.map(() => 500);
  let mostradas = 6;
  const pintarCalidad = () => conEfectos.map((i, n) => `
    <div class="deslizador">
      <label for="q${n}"><b>${esc(nombreRanura(i))}</b></label><span class="valor" id="v${n}">${num(calidades[n])}</span>
      <input type="range" id="q${n}" min="0" max="1000" step="10" value="${calidades[n]}" data-n="${n}">
      <div class="efecto" id="e${n}">${efectos(i, calidades[n])}</div>
    </div>`).join('');
  const efectos = (i, q) => claves(i.efectos).map((k) => {
    const f = factor(i.efectos, k, q);
    return `${esc(PROPIEDADES[k] ?? i.efectos.find((e) => e.clave === k).nombre)}: <b>×${num(f, 3)}</b> ${cambio(f, i.efectos, k)}`;
  }).join('<br>');
  const misiones = () => b.misiones.length
    ? `<ul class="lista-limpia">${b.misiones.slice(0, mostradas).map(([id, p]) => bloqueMision(D.misiones[id], p)).join('')}</ul>${b.misiones.length > mostradas ? `<button class="mas" id="mas-m">Ver más misiones (${b.misiones.length - mostradas})</button>` : ''}`
    : '<p class="nota">Ninguna misión lo da en este parche: puede ser de inicio, de botín, de Wikelo o de un evento.</p>';
  salida.innerHTML = `
    <h2>📐 ${esc(b.nombre)}</h2>
    <div class="chips"><span class="chip"><b>${tipoTexto(b)}</b></span>${b.fabricante ? `<span class="chip">🏭 ${esc(b.fabricante)}</span>` : ''}<span class="chip">⏱️ Crafteo: <b>${duracion(b.segundos)}</b></span></div>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>🧪 Receta: qué necesitas</h3><ul class="lista-limpia">${b.ingredientes.map((i) => `<li>${i.opciones.map(material).join(' <b>o</b> ')}</li>`).join('') || '<li>—</li>'}</ul></div>
      ${conEfectos.length ? `<div class="tarjeta"><h3>📈 Calidad de tus materiales</h3><p class="nota" style="margin-top:0">Mueve la barra a la calidad que tienes (se ve al escanear). ×1 = normal · 🟢 mejora · 🔴 empeora.</p><div id="calidades">${pintarCalidad()}</div></div>` : ''}
    </div>
    <div class="tarjeta"><h3>🎯 Qué misiones lo dan (${b.misiones.length})</h3><div id="lista-m">${misiones()}</div></div>`;
  salida.querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', () => {
    const n = Number(r.dataset.n);
    calidades[n] = Number(r.value);
    document.getElementById(`v${n}`).textContent = num(calidades[n]);
    document.getElementById(`e${n}`).innerHTML = efectos(conEfectos[n], calidades[n]);
  }));
  const masMisiones = () => document.getElementById('mas-m')?.addEventListener('click', () => { mostradas += 10; document.getElementById('lista-m').innerHTML = misiones(); masMisiones(); });
  masMisiones();
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function verMision(g) {
  const salida = document.getElementById('r-mision');
  const vs = g.variantes.slice().sort((a, b) => a.repMin - b.repMin || a.paga - b.paga);
  const bps = new Map();
  for (const v of vs) for (const [id, p] of v.bps) bps.set(id, Math.max(bps.get(id) ?? 0, p));
  const lista = [...bps].map(([id, p]) => ({ b: D.porId.get(id), p })).filter((x) => x.b).sort((a, b) => b.p - a.p || a.b.nombre.localeCompare(b.b.nombre));
  const tipos = [...new Set(vs.map((v) => TIPO_MISION[v.tipo] ?? v.tipo).filter(Boolean))].join(', ');
  salida.innerHTML = `
    <h2>🎯 ${esc(g.nombre)}</h2>
    <div class="chips">${g.faccion ? `<span class="chip">🏛️ <b>${esc(g.faccion)}</b></span>` : ''}${tipos ? `<span class="chip">${esc(tipos)}</span>` : ''}${vs.some((v) => v.ilegal) ? '<span class="chip mal">🚨 ilegal</span>' : ''}</div>
    <div class="tarjeta"><h3>📋 ${vs.length > 1 ? `${vs.length} variantes` : 'Requisitos y paga'}</h3>
      <div class="tabla-envoltura"><table><thead><tr><th>Sistema</th><th>Rango que pide</th><th class="n">Paga</th><th class="n">Reputación</th></tr></thead><tbody>
      ${vs.map((v) => `<tr><td>${esc(v.sistemas.join(', ') || '—')}</td><td>${esc(v.rango ?? 'ninguno')}</td><td class="n">${v.paga ? `${num(v.paga)} aUEC` : '—'}</td><td class="n">${v.rep ? `+${num(v.rep)}` : '—'}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="tarjeta"><h3>📜 Blueprints que puede dar (${lista.length})</h3><ul class="lista-limpia">${lista.map((x) => `<li><span class="chip bien">🎲 ${porciento(x.p)}</span> <a href="#blueprints" data-bp="${esc(x.b.id)}"><b>${esc(x.b.nombre)}</b></a> · ${tipoTexto(x.b)}</li>`).join('')}</ul></div>`;
}

function verMaterial(nombre) {
  const salida = document.getElementById('r-material');
  const q = normalizar(nombre);
  const usan = D.blueprints.filter((b) => b.ingredientes.some((i) => i.opciones.some((o) => normalizar(o.nombre) === q)));
  salida.innerHTML = `<h2>🧪 Se craftea con ${esc(nombre)} (${usan.length})</h2>
    <div class="tarjeta"><ul class="lista-limpia">${usan.map((b) => `<li><a href="#blueprints" data-bp="${esc(b.id)}"><b>${esc(b.nombre)}</b></a> · ${tipoTexto(b)}${b.misiones.length ? '' : ' · <small>sin misión</small>'}</li>`).join('') || '<li>Nada usa este material.</li>'}</ul></div>`;
}

function listaPorTipo(tipo) {
  const salida = document.getElementById('r-bp');
  const lista = D.blueprints.filter((b) => (b.tipo ?? `gear:${b.gear}`) === tipo);
  salida.innerHTML = `<h2>${esc(tipoTexto(lista[0] ?? {}))} (${lista.length})</h2><div class="tarjeta"><ul class="lista-limpia">${lista.map((b) => `<li><a href="#blueprints" data-bp="${esc(b.id)}"><b>${esc(b.nombre)}</b></a>${b.fabricante ? ` · ${esc(b.fabricante)}` : ''} · ⏱️ ${duracion(b.segundos)} · 🎯 ${b.misiones.length} misiones</li>`).join('')}</ul></div>`;
}

// ---------- Inicio ----------
const ir = Ignis.pestanas();
const portada = document.getElementById('r-bp');
Ignis.cargando(portada, 'Cargando blueprints…');
Ignis.datos('crafteo').then((d) => {
  D = indexar(d);
  document.getElementById('version').textContent = `Parche ${String(d.version).split('-')[0]}`;
  portada.innerHTML = `<div class="vacio"><div class="emoji">📐</div>${num(D.blueprints.length)} blueprints y ${num(D.grupos.length)} misiones. Escribe lo que buscas y elígelo de la lista.</div>`;
  Ignis.sugerir(document.getElementById('q-bp'), D.blueprints, verBlueprint, { extra: (b) => tipoTexto(b) });
  Ignis.sugerir(document.getElementById('q-mision'), D.grupos, verMision, { extra: (g) => esc(g.faccion ?? '') });
  Ignis.sugerir(document.getElementById('q-material'), D.listaMateriales, (m) => verMaterial(m.nombre));
  const tipos = new Map();
  for (const b of D.blueprints) tipos.set(b.tipo ?? `gear:${b.gear}`, tipoTexto(b));
  document.getElementById('tipo-bp').innerHTML += [...tipos].sort((a, b) => a[1].localeCompare(b[1])).map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('');
  document.getElementById('tipo-bp').onchange = (e) => e.target.value && listaPorTipo(e.target.value);
  // Enlaces entre pestañas
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-bp],[data-mision],[data-material]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.bp) { ir('blueprints'); const b = D.porId.get(a.dataset.bp); document.getElementById('q-bp').value = b.nombre; verBlueprint(b); }
    else if (a.dataset.mision) { ir('misiones'); const [t, f] = a.dataset.mision.split('|'); const g = D.grupos.find((x) => x.nombre === t && (x.faccion ?? '') === f); document.getElementById('q-mision').value = g.nombre; verMision(g); }
    else { ir('materiales'); document.getElementById('q-material').value = a.dataset.material; verMaterial(a.dataset.material); }
  });
  // Abrir directo: crafteo.html?bp=Arclight o ?material=Taranite
  const p = new URLSearchParams(location.search);
  if (p.get('material')) { ir('materiales'); document.getElementById('q-material').value = p.get('material'); verMaterial(Ignis.buscar(D.listaMateriales, p.get('material'))[0]?.nombre ?? p.get('material')); }
  if (p.get('bp')) { const b = Ignis.buscar(D.blueprints, p.get('bp'))[0]; if (b) verBlueprint(b); }
}).catch((e) => Ignis.error(portada, e));
