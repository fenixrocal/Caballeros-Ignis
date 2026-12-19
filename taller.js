// 🛠️ Taller de naves de Caballeros Ignis (la misma lógica que /taller del bot Ignis)
// Datos: datos/naves.json, que sale de scunpacked-data con tools/generar-componentes.js del bot.

const num = (n, dec = 0) => Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: dec });
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const normal = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const TIPOS = {
  Shield: { emoji: '🛡️', nombre: 'Escudo', dato: (c) => `${num(c.hp)} HP · regenera ${num(c.rg)}/s`, orden: (c) => [c.hp ?? 0, c.rg ?? 0] },
  PowerPlant: { emoji: '⚡', nombre: 'Planta de energía', dato: (c) => `genera ${num(c.gen)}`, orden: (c) => [c.gen ?? 0, -(c.em ?? 0)] },
  Cooler: { emoji: '❄️', nombre: 'Enfriador', dato: (c) => `enfría ${num(c.gen)}`, orden: (c) => [c.gen ?? 0, -(c.em ?? 0)] },
  QuantumDrive: { emoji: '🌀', nombre: 'Motor cuántico', dato: (c) => `${num((c.spd ?? 0) / 1000)} km/s · espera ${num(c.cd, 1)} s`, orden: (c) => [c.spd ?? 0, -(c.cd ?? 0)] },
  Radar: { emoji: '📡', nombre: 'Radar', dato: (c) => `EM ${num(c.em)}`, orden: (c) => [{ A: 4, B: 3, C: 2, D: 1 }[c.g] ?? 0, -(c.em ?? 0)] },
};
const ORDEN = Object.keys(TIPOS);
const CLASES = { Military: 'Militar', Civilian: 'Civil', Industrial: 'Industrial', Stealth: 'Sigilo', Competition: 'Competición' };

// ---------- Tamaño de la nave y tipo de arma (igual que el bot) ----------
function tamanoNave(nave) {
  const hu = nave?.hu ?? 0;
  const sh = nave?.sh ?? 0;
  if (hu >= 100000 || sh >= 100000) return 'grande';
  if (hu >= 6000 || sh >= 20000) return 'mediana';
  return 'pequeña';
}
// 0 = lo mejor. Desde la 5.0 el escudo frena ~80 % del daño balístico: primero energía.
function prioridadArma(tam, w) {
  const c = w?.c ?? '';
  if (!c) return 0;
  const balistica = /ballistic|mass driver/i.test(c);
  if (/distortion/i.test(c)) return 6;
  if (tam === 'pequeña') return balistica ? 1 : 0;
  if (/scatter/i.test(c)) return 5;
  if (tam === 'grande') return (balistica ? 2 : 0) + (/repeater|gatling/i.test(c) ? 0 : 1);
  return balistica ? 2 : 0;
}
const CONSEJO = {
  grande: '💡 <b>Nave grande:</b> primero van los <b>repetidores de energía</b> (láser, neutrón…) y luego las gatlings balísticas. Tienen menos alfa, pero disparan mucho más rápido y así es más fácil darle a los cazas. Desde la <b>5.0</b> el escudo frena cerca del <b>80 %</b> del daño balístico, así que la energía es la que baja escudos. Las <b>escopetas</b> van al final: solo pegan de muy cerca.',
  mediana: '💡 <b>Nave mediana:</b> primero van las <b>armas de energía</b>. Desde la <b>5.0</b> el escudo frena cerca del <b>80 %</b> del daño balístico y recarga más lento. Las balísticas sirven para rematar el casco cuando el escudo ya cayó. Las <b>escopetas</b> van al final: solo sirven de muy cerca.',
  pequeña: '💡 <b>Caza:</b> primero van las <b>armas de energía</b>. Desde la <b>5.0</b> el escudo frena cerca del <b>80 %</b> del daño balístico. Las escopetas sí valen aquí si te gusta pelear de cerca.',
};

// ---------- Datos ----------
let D = null;
let nave = null;
let grupos = [];
let cambios = {};

async function cargar() {
  const res = await fetch('datos/naves.json');
  const d = await res.json();
  const conId = (obj) => new Map(Object.entries(obj ?? {}).map(([id, x]) => [id, { ...x, id }]));
  D = { version: String(d.version ?? ''), naves: d.naves ?? [], armas: conId(d.armas), comps: conId(d.componentes) };
  $('version').textContent = D.version.split('-')[0];
  // Sin naves repetidas por nombre
  const vistos = new Set();
  D.lista = D.naves.filter((n) => (n.armas?.length || n.comps?.length) && !vistos.has(n.n) && vistos.add(n.n)).sort((a, b) => a.n.localeCompare(b.n));
  $('lista-naves').innerHTML = D.lista.map((n) => `<option value="${esc(n.n)}">`).join('');
  $('estado').textContent = `${D.lista.length} naves y vehículos · datos del juego ${D.version.split('-')[0]}`;
  const ultima = localStorage.getItem('taller:ultima');
  const inicial = new URLSearchParams(location.search).get('nave') || ultima;
  if (inicial) abrir(inicial);
}

function buscar(nombre) {
  const q = normal(nombre);
  if (!q) return null;
  return D.lista.find((n) => normal(n.n) === q) ?? D.lista.find((n) => normal(n.n).endsWith(q)) ?? D.lista.find((n) => normal(n.n).includes(q)) ?? null;
}

// Agrupa las ranuras iguales (mismo tipo, tamaño y pieza de serie): se cambian juntas
function armarGrupos(n) {
  const mapa = new Map();
  const tam = tamanoNave(n);
  const meter = (k, g) => {
    if (!mapa.has(k)) mapa.set(k, { ...g, k, n: 0 });
    mapa.get(k).n++;
  };
  for (const h of n.armas ?? []) meter(`a|${h.t ?? 0}|${h.s}|${h.w}`, { clase: 'arma', tam, torreta: Boolean(h.t), puerta: h.t === 2, s: h.s, serie: h.w, editable: !(h.ed === 0 || h.ed === false) });
  for (const c of n.comps ?? []) if (TIPOS[c.t]) meter(`c|${c.t}|${c.s}|${c.w}`, { clase: 'comp', t: c.t, s: c.s, serie: c.w, editable: !(c.ed === 0 || c.ed === false) });
  const peso = (g) => (g.clase === 'arma' ? (g.puerta ? 2 : g.torreta ? 1 : 0) : 3 + ORDEN.indexOf(g.t));
  return [...mapa.values()].sort((a, b) => peso(a) - peso(b) || b.s - a.s);
}

const pieza = (g, id) => (id ? (g.clase === 'arma' ? D.armas.get(id) : D.comps.get(id)) : null) ?? null;
const datoArma = (w) => `DPS ${num(w.dps)} · sostenido ${num(w.sus)}${w.c ? ` · ${w.c}` : ''}`;
const dato = (g, x) => {
  const base = g.clase === 'arma' ? datoArma(x) : TIPOS[g.t].dato(x);
  const extra = [x.pw && `⚡${num(x.pw, 1)}`, g.t !== 'Radar' && x.em && `EM ${num(x.em)}`].filter(Boolean).join(' · ');
  const clase = g.clase === 'comp' ? [x.g, CLASES[x.cl] ?? x.cl].filter(Boolean).join(' ') : '';
  return [base, extra, clase].filter(Boolean).join(' · ');
};
const etiqueta = (g) =>
  `${g.clase === 'arma' ? `${g.puerta ? '🚪 Arma de puerta' : g.torreta ? '🎯 Torreta' : '🔫 Arma'} S${g.s}` : `${TIPOS[g.t].emoji} ${TIPOS[g.t].nombre} S${g.s}`}${g.n > 1 ? ` ×${g.n}` : ''}`;

// Lo que cabe en esa ranura, primero lo mejor
function opciones(g) {
  let todas;
  if (g.clase === 'arma') {
    todas = [...D.armas.values()]
      .filter((w) => w.s === g.s && ((w.dps > 0 && !/rocket pod/i.test(w.c ?? '') && !w.x) || w.id === g.serie))
      .sort((a, b) => prioridadArma(g.tam, a) - prioridadArma(g.tam, b) || (b.sus ?? 0) - (a.sus ?? 0) || (b.dps ?? 0) - (a.dps ?? 0));
  } else {
    const orden = TIPOS[g.t].orden;
    todas = [...D.comps.values()]
      .filter((c) => c.t === g.t && c.s === g.s && (!c.x || c.id === g.serie) && !/fake|placeholder|template/i.test(`${c.id} ${c.n}`))
      .sort((a, b) => {
        const [x, y] = [orden(a), orden(b)];
        for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
        return 0;
      });
  }
  const vistos = new Set();
  return todas.filter((x) => {
    const k = `${x.n}|${dato(g, x)}`;
    if (x.id !== g.serie && vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

function totales(cs = {}) {
  const t = { escudo: 0, regen: 0, dpsP: 0, susP: 0, dpsT: 0, susT: 0, energia: 0, frio: 0, pide: 0, em: 0, ir: 0, qd: null };
  for (const g of grupos) {
    const x = pieza(g, cs[g.k] ?? g.serie);
    if (!x) continue;
    t.pide += (x.pw ?? 0) * g.n;
    t.em += (x.em ?? 0) * g.n;
    t.ir += (x.ir ?? 0) * g.n;
    if (g.clase === 'arma') {
      t[g.torreta ? 'dpsT' : 'dpsP'] += (x.dps ?? 0) * g.n;
      t[g.torreta ? 'susT' : 'susP'] += (x.sus ?? 0) * g.n;
    } else if (g.t === 'Shield') {
      t.escudo += (x.hp ?? 0) * g.n;
      t.regen += (x.rg ?? 0) * g.n;
    } else if (g.t === 'PowerPlant') t.energia += (x.gen ?? 0) * g.n;
    else if (g.t === 'Cooler') t.frio += (x.gen ?? 0) * g.n;
    else if (g.t === 'QuantumDrive' && (!t.qd || (x.spd ?? 0) > t.qd.spd)) t.qd = { spd: x.spd ?? 0, cd: x.cd ?? 0 };
  }
  return t;
}

function comparado(antes, ahora, { menosEsMejor = false, dec = 0 } = {}) {
  if (Math.abs(ahora - antes) < 1e-9) return `<b>${num(ahora, dec)}</b>`;
  const pct = antes ? ((ahora - antes) / antes) * 100 : 100;
  const bueno = menosEsMejor ? ahora < antes : ahora > antes;
  return `${num(antes, dec)} → <b class="${bueno ? 'mejor' : 'peor'}">${num(ahora, dec)}</b> <span class="${bueno ? 'mejor' : 'peor'}">(${bueno ? '🟢' : '🔴'} ${pct > 0 ? '+' : ''}${num(pct, Math.abs(pct) < 10 ? 1 : 0)} %)</span>`;
}

// ---------- Vista ----------
function abrir(nombre) {
  const n = buscar(nombre);
  if (!n) {
    $('estado').textContent = `No encontré "${nombre}". Prueba con otro nombre.`;
    return;
  }
  nave = n;
  grupos = armarGrupos(n);
  cambios = JSON.parse(localStorage.getItem(`taller:${n.id}`) || '{}');
  localStorage.setItem('taller:ultima', n.n);
  $('buscar').value = n.n;
  $('nombre-nave').textContent = n.n;
  $('taller').classList.remove('oculto');
  history.replaceState(null, '', `?nave=${encodeURIComponent(n.n)}`);
  foto(n.n);
  pintarRanuras();
  pintarNumeros();
}

function pintarRanuras() {
  const partes = [];
  let titulo = '';
  for (const g of grupos) {
    const t = g.clase === 'arma' ? (g.puerta ? '🚪 Armas de puerta' : g.torreta ? '🎯 Torretas' : '🔫 Armas del piloto') : '⚙️ Componentes';
    if (t !== titulo) partes.push(`<h4 class="titulo-grupo">${t}</h4>`);
    titulo = t;
    const actual = cambios[g.k] ?? g.serie;
    const x = pieza(g, actual);
    const ops = g.editable ? opciones(g) : [x].filter(Boolean);
    const cambiada = cambios[g.k] && cambios[g.k] !== g.serie;
    partes.push(`<div class="ranura${cambiada ? ' cambiada' : ''}">
      <label for="r-${esc(g.k)}">${etiqueta(g)}${g.editable ? '' : ' 🔒'}</label>
      <select id="r-${esc(g.k)}" data-k="${esc(g.k)}" ${g.editable ? '' : 'disabled'}>
        ${ops.map((o) => `<option value="${esc(o.id)}" ${o.id === actual ? 'selected' : ''}>${esc(o.n)}${o.id === g.serie ? ' (de serie)' : ''}</option>`).join('')}
        ${!x ? '<option selected>— vacío —</option>' : ''}
      </select>
      <span class="dato">${x ? esc(dato(g, x)) : ''}</span>
    </div>`);
  }
  $('ranuras').innerHTML = partes.join('');
  for (const s of $('ranuras').querySelectorAll('select')) {
    s.addEventListener('change', () => {
      const g = grupos.find((x) => x.k === s.dataset.k);
      if (s.value === g.serie) delete cambios[g.k];
      else cambios[g.k] = s.value;
      guardar();
      pintarRanuras();
      pintarNumeros();
    });
  }
}

function pintarNumeros() {
  const b = totales();
  const t = totales(cambios);
  const filas = [];
  const fila = (a, v) => filas.push(`<div class="fila"><span>${a}</span><span>${v}</span></div>`);
  if (b.escudo || t.escudo) {
    fila('🛡️ Escudo (HP)', comparado(b.escudo, t.escudo));
    fila('　regenera (/s)', comparado(b.regen, t.regen));
  }
  if (b.susP || t.susP) {
    fila('🔫 DPS del piloto', comparado(b.dpsP, t.dpsP));
    fila('　sostenido', comparado(b.susP, t.susP));
  }
  if (b.susT || t.susT) {
    fila('🎯 DPS de torretas', comparado(b.dpsT, t.dpsT));
    fila('　sostenido', comparado(b.susT, t.susT));
  }
  if (t.energia || t.pide) {
    fila('⚡ La planta da', comparado(b.energia, t.energia));
    fila('⚡ Las piezas piden hasta', comparado(b.pide, t.pide, { menosEsMejor: true, dec: 1 }));
    const sobra = t.energia - t.pide;
    if (t.energia) {
      fila(
        '　¿alcanza?',
        sobra >= 0
          ? `<span class="mejor">🟢 Te sobran ${num(sobra, 1)}: todo puede ir al máximo</span>`
          : t.pide <= b.pide + 1e-9
            ? '🟡 No va todo al máximo a la vez (igual que de serie)'
            : `<span class="peor">🔴 Faltan ${num(-sobra, 1)}: tendrás que repartir los pips</span>`,
      );
    }
  }
  if (b.frio || t.frio) fila('❄️ Enfriamiento', comparado(b.frio, t.frio));
  if (b.em || t.em) fila('📡 Firma EM (todo encendido)', comparado(b.em, t.em, { menosEsMejor: true }));
  if (b.ir || t.ir) fila('🔥 Firma IR', comparado(b.ir, t.ir, { menosEsMejor: true }));
  if (t.qd) {
    fila('🌀 Cuántico (km/s)', comparado((b.qd?.spd ?? 0) / 1000, t.qd.spd / 1000));
    fila('　espera (s)', comparado(b.qd?.cd ?? 0, t.qd.cd, { menosEsMejor: true, dec: 1 }));
  }
  const nCambios = grupos.filter((g) => cambios[g.k] && cambios[g.k] !== g.serie).length;
  $('numeros').innerHTML = `<p class="nota">${nCambios ? `De serie → con tus ${nCambios} cambio${nCambios > 1 ? 's' : ''}` : 'De serie'}</p>${filas.join('')}
    <p class="nota">⚡📡 Solo cuenta las piezas de esta lista (no motores ni soporte vital). Menos firma = te detectan desde más cerca.</p>`;
  const hayArmas = grupos.some((g) => g.clase === 'arma' && g.editable);
  $('consejo').innerHTML = CONSEJO[tamanoNave(nave)] ?? '';
  $('consejo').classList.toggle('oculto', !hayArmas);
}

function guardar() {
  localStorage.setItem(`taller:${nave.id}`, JSON.stringify(cambios));
}

// Foto de la nave desde la API de la Star Citizen Wiki (si no hay, no se muestra)
async function foto(nombre) {
  const img = $('foto');
  img.classList.add('oculto');
  try {
    const cache = JSON.parse(localStorage.getItem('taller:fotos') || '{}');
    let url = cache[nombre];
    if (url === undefined) {
      const res = await fetch(`https://api.star-citizen.wiki/api/v2/vehicles/${encodeURIComponent(nombre)}`);
      const im = res.ok ? (await res.json())?.data?.images?.[0] : null;
      url = im ? im.thumbnail_url || im.original_url : null;
      cache[nombre] = url;
      localStorage.setItem('taller:fotos', JSON.stringify(cache));
    }
    img.onerror = () => img.classList.add('oculto');
    if (url && nave?.n === nombre) {
      img.src = url;
      img.alt = nombre;
      img.classList.remove('oculto');
    }
  } catch {
    // sin foto
  }
}

// ---------- Botones ----------
$('buscar').addEventListener('change', (e) => abrir(e.target.value));
$('buscar').addEventListener('keydown', (e) => e.key === 'Enter' && abrir(e.target.value));
$('lo-mejor').addEventListener('click', () => {
  for (const g of grupos) {
    if (!g.editable) continue;
    const mejor = opciones(g)[0];
    if (mejor && mejor.id !== g.serie) cambios[g.k] = mejor.id;
    else delete cambios[g.k];
  }
  guardar();
  pintarRanuras();
  pintarNumeros();
});
$('de-serie').addEventListener('click', () => {
  cambios = {};
  guardar();
  pintarRanuras();
  pintarNumeros();
});

cargar().catch(() => {
  $('estado').textContent = 'No se pudieron cargar los datos de las naves. Recarga la página.';
});
