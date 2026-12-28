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
// ✅ Mis blueprints: se guardan en este navegador (localStorage) por nombre, para que sirvan entre parches
const CLAVE_TENGO = 'ignis-bp-tengo';
const TENGO = new Set((() => { try { return JSON.parse(localStorage.getItem(CLAVE_TENGO) || '[]'); } catch { return []; } })());
const guardarTengo = () => { try { localStorage.setItem(CLAVE_TENGO, JSON.stringify([...TENGO])); } catch {} };
const lo = (b) => TENGO.has(b.nombre);
// 👥 Quién de la Orden lo tiene (lo anotan con /misbp en Discord; solo salen quienes eligieron aparecer en la web)
let ORDEN = new Map(); // nombre del blueprint → [nombres de miembros]
const deOrden = (b) => ORDEN.get(b.nombre) ?? [];
// Tipos para la pestaña "BP de la Orden": separa arma de mano y arma de nave, y junta componentes y minería
const CAT_ORDEN = [
  ['arma', '🔫 Armas', (b) => b.tipo === 'weapons' && b.gear !== 'vehiclegear'],
  ['arma-nave', '💥 Armas de nave', (b) => b.tipo === 'weapons' && b.gear === 'vehiclegear'],
  ['armadura', '🛡️ Armaduras', (b) => b.tipo === 'armour'],
  ['componente', '⚙️ Componentes de nave', (b) => ['powerplant', 'cooler', 'shield', 'radar', 'quantumdrive'].includes(b.tipo)],
  ['mineria', '⛏️ Minería y utilidades de nave', (b) => ['mininglaser', 'miningmodule', 'orepod', 'salvage', 'tractorbeam', 'refuelling'].includes(b.tipo)],
  ['accesorio', '🔋 Munición y accesorios', (b) => ['ammo', 'attachments', 'utility'].includes(b.tipo)],
  ['mision', '📜 Objetos de misión', (b) => b.gear === 'missionitems'],
];
const catOrden = (b) => (b && CAT_ORDEN.find(([, , f]) => f(b))) || ['otro', '🧩 Otros'];
let INTEGRANTES = []; // [{ nombre, bps: [] }] de datos/miembros.json
function pintarOrden() {
  const caja = document.getElementById('lista-orden');
  if (!caja || !D) return;
  // Lo que marcaste en este navegador y la Orden todavía no ve
  const aviso = document.getElementById('aviso-orden');
  const enDiscord = new Set(INTEGRANTES.flatMap((m) => m.bps ?? []));
  const sinSubir = [...TENGO].filter((n) => !enDiscord.has(n));
  aviso.classList.toggle('oculto', !sinSubir.length);
  if (sinSubir.length) {
    aviso.innerHTML = `<h3 style="margin-top:0">📤 Tienes ${num(sinSubir.length)} blueprint${sinSubir.length === 1 ? '' : 's'} marcados en este navegador que la Orden todavía no ve</h3>
      <ol style="margin:.3rem 0 .6rem 1.2rem;padding:0"><li>Pulsa <b>📋 Copiar para Discord</b>.</li><li>En Discord escribe <b>/misbp importar</b>, pega con Ctrl + V y pulsa Enviar.</li><li>En unos 2 minutos sales aquí (con <b>/perfil mostrar-en-web:Sí</b>).</li></ol>
      <button type="button" class="boton" id="copiar-discord">📋 Copiar para Discord</button> <span id="copiado-discord" class="nota"></span>`;
    document.getElementById('copiar-discord').onclick = async () => {
      const texto = sinSubir.sort().join('\n');
      const nota = document.getElementById('copiado-discord');
      try { await navigator.clipboard.writeText(texto); nota.textContent = `✅ Copiados ${sinSubir.length}. Ahora pégalos en /misbp importar.`; }
      catch { prompt('Copia esta lista y pégala en /misbp importar:', texto); }
    };
  }
  const q = normalizar(document.getElementById('q-orden').value);
  const vista = document.getElementById('vista-orden').value;
  const porNombre = new Map(D.blueprints.map((b) => [b.nombre, b]));
  const foto = (m, clase = 'or-av') => `<img class="${clase}" src="${esc(m?.avatar || 'img/favicon-orden.png')}" alt="" title="${esc(m?.nombre ?? '')}" loading="lazy" onerror="this.src='img/favicon-orden.png'">`;
  const porMiembro = new Map(INTEGRANTES.map((m) => [m.nombre, m]));
  const categoria = (n) => catOrden(porNombre.get(n))[1];
  const tipoSel = document.getElementById('tipo-orden').value;
  const deTipo = (n) => !tipoSel || catOrden(porNombre.get(n))[0] === tipoSel;
  /** Agrupa nombres por categoría (Armadura, Arma…), de la más grande a la más chica */
  const agrupar = (nombres) => {
    const g = new Map();
    for (const n of nombres) { const c = categoria(n); g.set(c, [...(g.get(c) ?? []), n]); }
    return [...g].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  };
  const ficha = (n, extra = '') => {
    const b = porNombre.get(n);
    const sub = b ? [tipoTexto(b).replace(/^\S+\s/, ''), b.fabricante].filter(Boolean).join(' · ') : '';
    return `<a class="or-bp" data-n="${esc(normalizar(n))}" ${b ? `href="?bp=${encodeURIComponent(n)}#blueprints" data-bp="${esc(b.id)}"` : ''}><span class="or-ico">${b ? emoji(b) : '📐'}</span><span class="or-txt"><b>${esc(n)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${extra}</span></a>`;
  };
  if (!INTEGRANTES.some((m) => m.bps?.length)) {
    caja.innerHTML = '<div class="vacio"><div class="emoji">👥</div>Todavía nadie de la Orden ha anotado blueprints.<br>Sé el primero: en Discord usa <b>/misbp tengo</b> o <b>/misbp importar</b>.</div>';
    document.getElementById('cuenta-orden').textContent = '';
    return;
  }
  if (vista === 'miembro') {
    const lista = INTEGRANTES.filter((m) => m.bps?.length)
      .map((m) => ({ ...m, bps: (!q || normalizar(m.nombre).includes(q) ? m.bps : m.bps.filter((n) => normalizar(n).includes(q))).filter(deTipo) }))
      .filter((m) => m.bps.length)
      .sort((a, b) => b.bps.length - a.bps.length || a.nombre.localeCompare(b.nombre));
    document.getElementById('cuenta-orden').textContent = `${num(lista.length)} integrante${lista.length === 1 ? '' : 's'} con blueprints`;
    caja.innerHTML = lista.map((m, k) => {
      const grupos = agrupar(m.bps);
      return `<details class="or-miembro" ${lista.length === 1 || (q && k < 3) ? 'open' : ''}>
        <summary>${foto(m, 'or-av grande')}<span class="or-quien"><b>${esc(m.nombre)}</b><small>${[m.rango, m.nivel ? `Nivel ${m.nivel}` : ''].filter(Boolean).map(esc).join(' · ')}</small>
          <span class="or-resumen">${grupos.map(([c, l]) => `<span class="chip" title="${esc(c.replace(/^\S+\s/, ''))}">${esc(c.split(' ')[0])} ${l.length}</span>`).join('')}</span></span>
          <span class="or-total"><b>${num(m.bps.length)}</b><small>blueprint${m.bps.length === 1 ? '' : 's'}</small></span></summary>
        <div class="or-buscar"><input type="search" class="or-q" placeholder="🔎 ¿${esc(m.nombre)} tiene…? Escribe un blueprint" aria-label="Buscar en los blueprints de ${esc(m.nombre)}" autocomplete="off"><span class="or-q-cuenta"></span></div>
        ${grupos.map(([c, l]) => `<div class="or-bloque"><h4 class="or-cat">${esc(c)} <small>(${l.length})</small></h4><div class="or-rejilla">${l.slice().sort().map((n) => ficha(n)).join('')}</div></div>`).join('')}
        <p class="or-nada nota oculto">❌ ${esc(m.nombre)} no tiene ese blueprint anotado.</p>
      </details>`;
    }).join('') || '<div class="vacio">Nada con esa búsqueda.</div>';
    return;
  }
  const lista = [...ORDEN.entries()].filter(([n, gente]) => deTipo(n) && (!q || normalizar(n).includes(q) || gente.some((g) => normalizar(g).includes(q))));
  const delTipo = D.blueprints.filter((b) => !tipoSel || catOrden(b)[0] === tipoSel).length;
  const enOrden = [...ORDEN.keys()].filter(deTipo).length;
  document.getElementById('cuenta-orden').textContent = `${num(lista.length)} blueprints en la Orden de ${num(delTipo)}${tipoSel ? ` ${catOrden(D.blueprints.find((b) => catOrden(b)[0] === tipoSel))[1].replace(/^\S+\s/, '').toLowerCase()}` : ''} · faltan ${num(delTipo - enOrden)}`;
  const grupos = agrupar(lista.map(([n]) => n));
  const gente = new Map(lista);
  caja.innerHTML = grupos.map(([c, l], k) => `<details class="or-grupo" ${k === 0 || q ? 'open' : ''}><summary><span>${esc(c)}</span><span class="chip">${l.length}</span></summary>
      <div class="or-rejilla">${l.sort((a, b) => gente.get(b).length - gente.get(a).length || a.localeCompare(b)).map((n) => ficha(n, `<span class="or-dueños">${gente.get(n).map((x) => `<span class="or-dueño">${foto(porMiembro.get(x))}${esc(x)}</span>`).join('')}</span>`)).join('')}</div></details>`).join('') || '<div class="vacio">Nada con esa búsqueda.</div>';
}
function cambiarTengo(b) { if (lo(b)) TENGO.delete(b.nombre); else TENGO.add(b.nombre); guardarTengo(); }
function resumenTengo() {
  const total = D.blueprints.length, tengo = D.blueprints.filter(lo).length;
  const el = document.getElementById('tengo-bp');
  if (el) el.innerHTML = `✅ Tienes <b>${num(tengo)}</b> de ${num(total)} · te faltan <b>${num(total - tengo)}</b>`;
}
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
const material = (o) => `${o.recurso ? `<b>${num(o.cantidad, 2)} SCU</b> de ⛏️ <a href="#materiales" data-material="${esc(o.nombre)}">${esc(o.nombre)}</a> <a class="cf-donde" data-donde="${esc(o.nombre)}" hidden title="Dónde se mina ${esc(o.nombre)} (Atlas 3D)">📍 dónde minarlo</a>` : `<b>${num(o.cantidad)} ×</b> 📦 ${esc(o.nombre)}`}${o.calidad > 1 ? ` <small>(calidad ≥ ${num(o.calidad)})</small>` : ''}`;
function bloqueMision(m, p) {
  const tipo = TIPO_MISION[m.tipo] ?? m.tipo;
  return `<li>
    ${p != null ? `<span class="chip bien">🎲 ${porciento(p)}</span> ` : ''}<a href="#misiones" data-mision="${esc(m.titulo)}"><b>${esc(m.titulo)}</b></a>${m.faccion ? ` · ${esc(m.faccion)}` : ''}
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
  document.getElementById('cf-lista-bp').classList.add('oculto');
  salida.innerHTML = `
    <button type="button" class="boton secundario cf-volver" data-volver="bp">⬅️ Volver a todos los blueprints</button>
    <h2>📐 ${esc(b.nombre)}</h2>
    <p><button type="button" class="boton${lo(b) ? ' secundario' : ''}" id="tengo-este">${lo(b) ? '✅ Ya lo tengo (pulsa para quitar)' : '➕ Marcar como que ya lo tengo'}</button></p>
    <div class="chips"><span class="chip"><b>${tipoTexto(b)}</b></span>${b.fabricante ? `<span class="chip">🏭 ${esc(b.fabricante)}</span>` : ''}<span class="chip">⏱️ Crafteo: <b>${duracion(b.segundos)}</b></span></div>
    <div class="dos-columnas">
      <div class="tarjeta"><h3>🧪 Receta: qué necesitas</h3><ul class="lista-limpia">${b.ingredientes.map((i) => `<li>${i.opciones.map(material).join(' <b>o</b> ')}</li>`).join('') || '<li>—</li>'}</ul></div>
      ${conEfectos.length ? `<div class="tarjeta"><h3>📈 Calidad de tus materiales</h3><p class="nota" style="margin-top:0">Mueve la barra a la calidad que tienes (se ve al escanear). ×1 = normal · 🟢 mejora · 🔴 empeora.</p><div id="calidades">${pintarCalidad()}</div></div>` : ''}
    </div>
    <div class="tarjeta"><h3>👥 Quién de la Orden lo tiene (${deOrden(b).length})</h3>${deOrden(b).length ? `<p>${deOrden(b).map(esc).join(' · ')}</p><p class="nota">Pídele en el Discord que te lo fabrique.</p>` : '<p class="nota">Nadie lo ha anotado todavía. Si lo tienes, anótalo en Discord con <b>/misbp tengo</b>.</p>'}</div>
    <div class="tarjeta"><h3>🎯 Qué misiones lo dan (${b.misiones.length})</h3><p class="nota">🎲 El % es la probabilidad de que la misión te dé este plano, según los datos de SCMDB: es posible, no garantizado.</p><div id="lista-m">${misiones()}</div></div>`;
  salida.querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', () => {
    const n = Number(r.dataset.n);
    calidades[n] = Number(r.value);
    document.getElementById(`v${n}`).textContent = num(calidades[n]);
    document.getElementById(`e${n}`).innerHTML = efectos(conEfectos[n], calidades[n]);
  }));
  document.getElementById('tengo-este').addEventListener('click', (e) => {
    cambiarTengo(b);
    e.currentTarget.textContent = lo(b) ? '✅ Ya lo tengo (pulsa para quitar)' : '➕ Marcar como que ya lo tengo';
    e.currentTarget.classList.toggle('secundario', lo(b));
    pintarBps();
  });
  const masMisiones = () => document.getElementById('mas-m')?.addEventListener('click', () => { mostradas += 10; document.getElementById('lista-m').innerHTML = misiones(); masMisiones(); });
  masMisiones();
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
  history.replaceState(null, '', `?bp=${encodeURIComponent(b.nombre)}#blueprints`);
}

function verMaterial(nombre) {
  const salida = document.getElementById('r-material');
  const q = normalizar(nombre);
  const usan = D.blueprints.filter((b) => b.ingredientes.some((i) => i.opciones.some((o) => normalizar(o.nombre) === q)));
  document.getElementById('cf-lista-mat').classList.add('oculto');
  history.replaceState(null, '', `?material=${encodeURIComponent(nombre)}#materiales`);
  salida.innerHTML = `<button type="button" class="boton secundario cf-volver" data-volver="mat">⬅️ Volver a todos los materiales</button>
    <a href="atlas.html${clavesMat.has(q)?'?mineral='+encodeURIComponent(clavesMat.get(q)):''}">Atlas 3D${clavesMat.has(q)?' · Ver ubicaciones':''} ↗</a><h2>🧪 Se craftea con ${esc(nombre)} (${usan.length})</h2>
    <div class="cf-rejilla">${usan.map(tarjetaBp).join('') || '<p class="nota">Nada usa este material.</p>'}</div>`;
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- Listas que se ven al entrar ----------
const emoji = (b) => tipoTexto(b).split(' ')[0];
const recursos = (b) => [...new Set(b.ingredientes.flatMap((i) => i.opciones.filter((o) => o.recurso).map((o) => o.nombre)))];
function tarjetaBp(b) {
  const mats = recursos(b);
  return `<button type="button" class="cf-bp${lo(b) ? ' tengo' : ''}" data-bp="${esc(b.id)}">
    <span class="cf-icono" aria-hidden="true">${emoji(b)}</span>
    <span><h3>${esc(b.nombre)}</h3><p>${esc(tipoTexto(b).replace(/^\S+\s/, ''))}${b.fabricante ? ` · ${esc(b.fabricante)}` : ''}</p>
      <span class="chips">${lo(b) ? '<span class="chip bien">✅ Lo tengo</span>' : ''}${deOrden(b).length ? `<span class="chip">👥 ${deOrden(b).length}</span>` : ''}<span class="chip">⏱️ ${duracion(b.segundos)}</span>${b.misiones.length ? `<span class="chip bien">🎯 ${b.misiones.length}</span>` : ''}${mats.slice(0, 2).map((m) => `<span class="chip">⛏️ ${esc(m)}</span>`).join('')}</span></span>
  </button>`;
}
const POR_PAGINA = 48;
let mostrarBp = POR_PAGINA;
function pintarBps() {
  const q = normalizar(document.getElementById('q-bp').value);
  const tipo = document.getElementById('tipo-bp').value;
  const fab = document.getElementById('fab-bp').value;
  const conMision = document.getElementById('mis-bp').checked;
  const orden = document.getElementById('orden-bp').value;
  const estado = document.getElementById('estado-bp').value;
  let lista = D.blueprints.filter((b) => (!tipo || (b.tipo ?? `gear:${b.gear}`) === tipo) && (!fab || b.fabricante === fab) && (!conMision || b.misiones.length) && (!q || b._q.includes(q)) && (estado !== 'faltan' || !lo(b)) && (estado !== 'tengo' || lo(b)) && (estado !== 'nadie' || !deOrden(b).length) && (estado !== 'orden' || deOrden(b).length));
  if (orden === 'misiones') lista = lista.slice().sort((a, b) => b.misiones.length - a.misiones.length || a.nombre.localeCompare(b.nombre));
  else if (orden === 'rapido') lista = lista.slice().sort((a, b) => (a.segundos || 1e9) - (b.segundos || 1e9) || a.nombre.localeCompare(b.nombre));
  document.getElementById('cuenta-bp').textContent = `${num(lista.length)} de ${num(D.blueprints.length)} blueprints`;
  resumenTengo();
  document.getElementById('rejilla-bp').innerHTML = lista.slice(0, mostrarBp).map(tarjetaBp).join('') || '<div class="vacio" style="grid-column:1/-1"><div class="emoji">📐</div>No hay blueprints con esos filtros.</div>';
  const mas = document.getElementById('mas-bp');
  mas.classList.toggle('oculto', lista.length <= mostrarBp);
  mas.textContent = `Ver más (${num(lista.length - mostrarBp)} más)`;
}
const clavesMat = new Map(), tiposMat = new Map(), rarezasMat = new Map();
// Recursos que no salen en la minería (26 de diciembre de 2026): el RMC es de chatarrería; los demás, especiales.
// Aluminum es el Aluminium de la minería escrito de otra forma. No se les inventa rareza.
const ALIAS_MAT = { aluminum: 'aluminium' };
const TIPO_FIJO = { 'recycled material composite': 'Chatarrería (salvamento)', 'pressurized ice': 'Especiales', widow: 'Especiales', elespo: 'Especiales' };
function pintarMateriales() {
  const q = normalizar(document.getElementById('q-material').value);
  const cuenta = new Map(), esRecurso = new Set();
  for (const b of D.blueprints) {
    const usados = new Set();
    for (const i of b.ingredientes) for (const o of i.opciones) { usados.add(o.nombre); if (o.recurso) esRecurso.add(o.nombre); }
    for (const n of usados) cuenta.set(n, (cuenta.get(n) || 0) + 1);
  }
  const k2 = (n) => ALIAS_MAT[normalizar(n)] || normalizar(n);
  const tipo = n=>tiposMat.get(k2(n)) || TIPO_FIJO[normalizar(n)] || (esRecurso.has(n)?'Otros recursos':'Objetos y piezas');
  const rar = n=>rarezasMat.get(k2(n)) || 'Sin rareza verificada';
  const [grupo,rareza,orden]=['tipo-mat','rar-mat','orden-mat'].map(id=>document.getElementById(id).value);
  const lista=[...cuenta].filter(([n])=>(!q||normalizar(n).includes(q))&&(!grupo||tipo(n)===grupo)&&(!rareza||rar(n)===rareza));
  const ranking=[...new Set(rarezasMat.values()),'Sin rareza verificada'];
  lista.sort(([a,x],[b,y])=>(orden==='rareza'?ranking.indexOf(rar(a))-ranking.indexOf(rar(b)):orden==='cantidad'?y-x:0)||a.localeCompare(b));
  document.getElementById('rejilla-mat').innerHTML=lista.length?`<div class="cf-materiales">${lista.map(([n,c])=>`<button class="cf-mat" type="button" data-material="${esc(n)}"><small>${tipo(n)} · ${rar(n)}</small><b>◇ ${esc(n)}</b><strong>${c} ${c===1?'plano':'planos'}</strong></button>`).join('')}</div>`:'Sin coincidencias';

}

// ---------- Inicio ----------
let misionesListas = false;
const ir = Ignis.pestanas((id) => {
  if (id === 'misiones' && !misionesListas && window.IgnisMisiones) { misionesListas = true; window.IgnisMisiones.iniciar(); }
});
const portada = document.getElementById('rejilla-bp');
Ignis.cargando(portada, 'Cargando blueprints…');
Ignis.datos('crafteo').then(async (d) => {
  D = indexar(d);
  if (typeof instalarImportadorBP === 'function') instalarImportadorBP();
  try {
    const m = await Ignis.datos('miembros');
    INTEGRANTES = m?.miembros ?? [];
    for (const x of INTEGRANTES) for (const n of x.bps ?? []) ORDEN.set(n, [...(ORDEN.get(n) ?? []), x.nombre]);
  } catch {}
  document.getElementById('q-orden').addEventListener('input', pintarOrden);
  document.getElementById('vista-orden').addEventListener('change', pintarOrden);
  document.getElementById('tipo-orden').addEventListener('change', pintarOrden);
  document.getElementById('lista-orden').addEventListener('input', (e) => {
    const input = e.target.closest('.or-q');
    if (!input) return;
    const caja = input.closest('.or-miembro');
    const t = normalizar(input.value);
    let vistos = 0;
    caja.querySelectorAll('.or-bloque').forEach((bl) => {
      let aqui = 0;
      bl.querySelectorAll('.or-bp').forEach((x) => { const si = !t || x.dataset.n.includes(t); x.classList.toggle('oculto', !si); if (si) aqui++; });
      bl.classList.toggle('oculto', !aqui);
      vistos += aqui;
    });
    caja.querySelector('.or-nada').classList.toggle('oculto', vistos > 0);
    caja.querySelector('.or-q-cuenta').textContent = t ? (vistos ? `✅ ${vistos} encontrado${vistos === 1 ? '' : 's'}` : '') : '';
  });
  pintarOrden();
  for (const b of D.blueprints) b._q = normalizar([b.nombre, b.fabricante, tipoTexto(b), ...recursos(b)].join(' '));
  document.getElementById('version').textContent = `Parche ${String(d.version).split('-')[0]}`;
  const tipos = new Map();
  for (const b of D.blueprints) tipos.set(b.tipo ?? `gear:${b.gear}`, tipoTexto(b));
  document.getElementById('tipo-bp').innerHTML += [...tipos].sort((a, b) => a[1].localeCompare(b[1])).map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('');
  const fabs = [...new Set(D.blueprints.map((b) => b.fabricante).filter(Boolean))].sort();
  document.getElementById('fab-bp').innerHTML += fabs.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join('');
  const cambio = () => { mostrarBp = POR_PAGINA; pintarBps(); };
  document.getElementById('q-bp').addEventListener('input', cambio);
  for (const id of ['tipo-bp', 'fab-bp', 'orden-bp', 'mis-bp', 'estado-bp']) document.getElementById(id).addEventListener('change', cambio);
  // Copiar y pegar la lista (para pasarla a otro navegador o al celular)
  document.getElementById('copiar-bp').addEventListener('click', async () => {
    const texto = [...TENGO].sort().join('\n');
    try { await navigator.clipboard.writeText(texto); alert(`📋 Copié tu lista (${TENGO.size} blueprints). Pégala en el otro navegador con "📥 Pegar mi lista".`); }
    catch { prompt('Copia tu lista:', texto); }
  });
  document.getElementById('pegar-bp').addEventListener('click', () => {
    const texto = prompt('Pega tu lista de blueprints (uno por línea). Se suma a la que ya tienes:');
    if (!texto) return;
    const nombres = new Set(D.blueprints.map((b) => b.nombre));
    let n = 0;
    for (const l of texto.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) if (nombres.has(l) && !TENGO.has(l)) { TENGO.add(l); n++; }
    guardarTengo(); pintarBps();
    alert(`📥 Agregué ${n} blueprint${n === 1 ? '' : 's'} a tu lista.`);
  });
  document.getElementById('mas-bp').addEventListener('click', () => { mostrarBp += POR_PAGINA; pintarBps(); });
  document.getElementById('q-material').addEventListener('input', pintarMateriales);
  pintarBps();
  pintarMateriales();
  for(const id of ['orden-mat','tipo-mat','rar-mat'])document.getElementById(id).onchange=pintarMateriales;
  Promise.all([Ignis.datos('mineria').catch(()=>null),Ignis.datos('firmas').catch(()=>null)]).then(([m,f])=>{
    for(const x of m?.minerales||[]){
      const l=x.lugares;
      for(const nombre of [x.nombre,x.material].filter(Boolean)){
        const k=normalizar(nombre);
        clavesMat.set(k,x.clave);
        if(l.nave?.length||l.mano?.length||l.roc?.length)tiposMat.set(k,l.nave?.length?'Minería de nave':'Gemas · mano o ROC');
        const cat=f?.minerales.find(r=>normalizar(r.nombre)===normalizar(x.nombre))?.categoria;
        if(cat)rarezasMat.set(k,cat);
      }
    }
    for(const x of f?.minerales||[])rarezasMat.set(normalizar(x.nombre),x.categoria);
    for(const r of new Set(rarezasMat.values()))document.getElementById('rar-mat').add(new Option(r,r));
    pintarMateriales(); marcarDonde();
  });
  // Enlaces entre pestañas
  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-volver]');
    if (v) {
      const bp = v.dataset.volver === 'bp';
      document.getElementById(bp ? 'r-bp' : 'r-material').innerHTML = '';
      document.getElementById(bp ? 'cf-lista-bp' : 'cf-lista-mat').classList.remove('oculto');
      history.replaceState(null, '', `${location.pathname}#${bp ? 'blueprints' : 'materiales'}`);
      return;
    }
    const a = e.target.closest('[data-bp],[data-mision],[data-material]');
    if (!a || a.closest('#ms-lista')) return;
    e.preventDefault();
    if (a.dataset.bp) { ir('blueprints'); const b = D.porId.get(a.dataset.bp); if (b) verBlueprint(b); }
    else if (a.dataset.mision) { ir('misiones'); window.IgnisMisiones?.buscar(a.dataset.mision); }
    else { ir('materiales'); verMaterial(a.dataset.material); }
  });
  // 📐 Desde Ignis Overlay ("Marcarlos en la web"): crafteo.html#importar=<lista en base64> → quedan como "Lo tengo" en este navegador
  if (location.hash.startsWith('#importar=')) {
    try {
      const b = location.hash.slice(10).replace(/-/g, '+').replace(/_/g, '/');
      const lista = JSON.parse(decodeURIComponent(escape(atob(b + '='.repeat((4 - (b.length % 4)) % 4)))));
      const validos = new Set(D.blueprints.map((x) => x.nombre));
      const alias = typeof aliasIgnis === 'object' ? aliasIgnis : {};
      let nuevos = 0, raros = 0;
      for (const n of Array.isArray(lista) ? lista.slice(0, 2000) : []) {
        const nombre = validos.has(n) ? n : alias[n];
        if (!validos.has(nombre)) { raros++; continue; }
        if (!TENGO.has(nombre)) { TENGO.add(nombre); nuevos++; }
      }
      guardarTengo();
      history.replaceState(null, '', location.pathname + '#blueprints');
      ir('blueprints');
      const aviso = document.createElement('div');
      aviso.className = 'tarjeta';
      aviso.style.cssText = 'border:1px solid #5fd68a;margin-bottom:1rem';
      aviso.innerHTML = `✅ <b>Ignis Overlay:</b> marqué <b>${nuevos}</b> blueprint${nuevos === 1 ? '' : 's'} nuevo${nuevos === 1 ? '' : 's'} como «Lo tengo»${raros ? ` (${raros} no los reconocí en este parche)` : ''}. Para que la Orden los vea, en Discord usa <code>/misbp importar</code> y pega la lista que copió el programa.`;
      document.getElementById('cf-lista-bp')?.prepend(aviso);
      pintarBps();
    } catch { /* enlace dañado: no pasa nada */ }
  }
  // Abrir directo: crafteo.html?bp=Arclight o ?material=Taranite
  const p = new URLSearchParams(location.search);
  if (p.get('material')) { ir('materiales'); verMaterial(Ignis.buscar(D.listaMateriales, p.get('material'))[0]?.nombre ?? p.get('material')); }
  if (p.get('bp')) { const b = Ignis.buscar(D.blueprints, p.get('bp'))[0]; if (b) { ir('blueprints'); verBlueprint(b); } }
}).catch((e) => Ignis.error(portada, e));

// 📍 «dónde minarlo» en cada material de las recetas (Tanda 0 punto 8): se completa cuando llegan los datos de minería
function marcarDonde() {
  for (const a of document.querySelectorAll('a.cf-donde[hidden]')) {
    const k = clavesMat.get(normalizar(a.dataset.donde));
    if (k) { a.href = 'atlas.html?mineral=' + encodeURIComponent(k); a.hidden = false; }
  }
}
new MutationObserver(() => { if (clavesMat.size) marcarDonde(); }).observe(document.body, { childList: true, subtree: true });
