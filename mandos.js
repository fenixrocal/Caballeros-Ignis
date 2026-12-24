// 🕹️ Configurador de mandos: dos palancas (HOSAS) como las Thrustmaster SOL-R 2, o cualquier joystick.
// Asignas cada botón, seta y eje a una acción del juego (en español) y descargas un perfil de controles que
// Star Citizen carga en Opciones → Asignación de teclas → Perfiles de control (carpeta Controls\Mappings).
// Si subes tu actionmaps.xml, respeta lo que ya tienes, aprende los grupos (actionmap) y el nombre de tus palancas.
// Un botón = una acción (nada de macros). Todo pasa en tu navegador: el archivo no se sube a ningún lado.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const GUARDA = 'mandos-ignis';
  const CAT = { ejes: '🎚️ Ejes', vuelo: '✈️ Vuelo', energia: '⚡ Energía', combate: '🎯 Combate', mineria: '⛏️ Minería', salvamento: '♻️ Salvamento', nave: '🚪 Nave', comms: '📡 Comunicaciones', peligro: '⚠️ Peligro', pie: '🚶 A pie' };
  const EJES = [['x', 'Eje X (izq./der.)'], ['y', 'Eje Y (adelante/atrás)'], ['rotz', 'Giro de la palanca (Z)'], ['z', 'Eje Z (palanca de la base)'], ['rotx', 'Mini palanca ↔ (Rot X)'], ['roty', 'Mini palanca ↕ (Rot Y)'], ['slider1', 'Rueda / deslizador']];
  const HAT = [['up', '⬆️'], ['down', '⬇️'], ['left', '⬅️'], ['right', '➡️']];
  let A = [], porId = new Map(); let aprendido = {}; // aprendido: acción → actionmap del archivo del jugador
  let original = null, textoOriginal = '', extra = [];
  let doc = null, productos = {}; // XML del jugador y nombres de sus palancas por instancia
  const nuevo = !leer();
  let est = leer() || { palancas: { izq: { js: 1, botones: 44, setas: 2 }, der: { js: 2, botones: 44, setas: 2 } }, asig: {}, nombre: 'Ignis SOL-R 2' };
  // ⭐ Perfil de la Orden para dos SOL-R 2 (como juega FenixRocal): derecha = combate, energía y quantum;
  // izquierda = vuelo, cuántico, minería, puertas, tren y VTOL. Las teclas son por número: se ajustan al subir el actionmaps.xml.
  const ORDEN = {
    der: { x: 'v_roll', y: 'v_pitch', rotz: 'v_yaw',
      button1: 'v_attack1_group1', button2: 'v_attack1_group2', button3: 'v_weapon_launch_missile', button4: 'v_weapon_countermeasure_decoy_launch',
      button5: 'v_weapon_countermeasure_noise_launch', button6: 'v_target_cycle_in_view_fwd', button7: 'v_target_cycle_attacker_fwd', button8: 'v_target_cycle_hostile_fwd',
      button9: 'v_target_unlock', button10: 'v_weapon_preset_next', button11: 'v_weapon_gimbals_state_toggle', button12: 'v_weapon_cycle_missile_fwd',
      button13: 'v_toggle_qdrive_engagement', button14: 'v_power_toggle_shields', button15: 'v_power_toggle_weapons', button16: 'v_engineering_assignment_reset',
      hat1_up: 'v_engineering_assignment_engine_increase', hat1_down: 'v_engineering_assignment_shields_increase', hat1_left: 'v_engineering_assignment_weapons_increase', hat1_right: 'v_engineering_assignment_reset',
      hat2_up: 'v_power_throttle_up', hat2_down: 'v_power_throttle_down', hat2_left: 'v_engineering_assignment_weapons_decrease', hat2_right: 'v_engineering_assignment_shields_decrease' },
    izq: { x: 'v_strafe_lateral', y: 'v_strafe_longitudinal', rotz: 'v_strafe_vertical', slider1: 'v_mining_throttle',
      button1: 'v_afterburner', button2: 'v_space_brake', button3: 'v_master_mode_cycle_long', button4: 'v_toggle_landing_system',
      button5: 'v_vtol_toggle', button6: 'v_toggle_all_doors', button7: 'v_toggle_all_doorlocks', button8: 'v_lights',
      button9: 'v_cycle_industrial_mode', button10: 'v_toggle_mining_laser_fire', button11: 'v_toggle_mining_laser_type', button12: 'v_mining_use_permanent_modifier',
      button13: 'v_mining_use_consumable1', button14: 'v_mining_use_consumable2', button15: 'v_mining_use_consumable3', button16: 'v_flightready',
      button17: 'v_atc_request', button18: 'v_ifcs_throttle_swap_mode', button19: 'v_ifcs_vector_decoupling_toggle', button20: 'v_power_toggle_thrusters',
      hat1_up: 'v_toggle_scan_mode', hat1_down: 'v_invoke_ping', hat1_left: 'v_dec_scan_focus_level', hat1_right: 'v_inc_scan_focus_level',
      hat2_up: 'v_ifcs_speed_limiter_increment', hat2_down: 'v_ifcs_speed_limiter_decrement', hat2_left: 'v_view_cycle_fwd', hat2_right: 'v_view_look_behind' },
  };
  const IGUALES = { // acciones que hacen lo mismo: si tienes una, «Rellenar» no agrega la otra
    v_master_mode_cycle_long: ['v_master_mode_cycle'], v_toggle_landing_system: ['v_deploy_landing_system', 'v_retract_landing_system'],
    v_toggle_all_doors: ['v_open_all_doors', 'v_close_all_doors'], v_cycle_industrial_mode: ['v_toggle_mining_mode', 'v_toggle_salvage_mode'],
    v_mining_throttle: ['v_increase_mining_throttle'],
  };
  function perfilOrden(solo) {
    for (const lado of ['izq', 'der']) for (const [e, id] of Object.entries(ORDEN[lado])) {
      const k = `js${est.palancas[lado].js}_${e}`;
      if (solo && (est.asig[id] || (IGUALES[id] || []).some((x) => est.asig[x]))) continue; // ya la tienes (o una que hace lo mismo)
      if (solo && accionDe(k)) { // "rellenar": no pisa lo tuyo; busca un botón libre de esa palanca
        const js = `js${est.palancas[lado].js}`, usados = new Set([...Object.values(est.asig), ...extra.map((x) => x[2])]);
        let libre = null;
        for (let b = 1; b <= est.palancas[lado].botones && !libre; b++) if (!usados.has(`${js}_button${b}`)) libre = `${js}_button${b}`;
        if (libre && !/^(x|y|z|rot[xyz]|slider\d)$/.test(e)) est.asig[id] = libre;
        continue;
      }
      for (const [a, v] of Object.entries(est.asig)) if (v === k) delete est.asig[a];
      est.asig[id] = k;
    }
    pintar();
  }
  const TIPOS = { hosas: { izq: '🕹️ Palanca izquierda', der: '🕹️ Palanca derecha', dib: true },
    hotas: { izq: '🎚️ Acelerador', der: '🕹️ Palanca', dib: false }, otro: { izq: '🎮 Mando 1', der: '🎮 Mando 2', dib: false } };
  const tipo = () => TIPOS[est.tipo] ? est.tipo : 'hosas';
  let sel = null; // entrada elegida: "js1_button3"
  function leer() { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch { return null; } }
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(est)); } catch {} };

  // ---------- Entradas de cada palanca ----------
  function entradas(lado) {
    const p = est.palancas[lado], js = `js${p.js}`, l = [];
    for (const [e, n] of EJES) l.push({ k: `${js}_${e}`, n, tipo: 'eje' });
    for (let s = 1; s <= p.setas; s++) for (const [d, ico] of HAT) l.push({ k: `${js}_hat${s}_${d}`, n: `Seta ${s} ${ico}`, tipo: 'boton' });
    for (let b = 1; b <= p.botones; b++) l.push({ k: `${js}_button${b}`, n: `Botón ${b}`, tipo: 'boton' });
    return l;
  }
  function nombreEntrada(k) {
    const lado = ['izq', 'der'].find((l) => k.startsWith(`js${est.palancas[l].js}_`));
    const e = lado && entradas(lado).find((x) => x.k === k);
    return `${lado === 'izq' ? '🕹️ Izquierda' : lado === 'der' ? '🕹️ Derecha' : k.split('_')[0]} · ${e ? e.n : k}`;
  }
  const accionDe = (k) => Object.entries(est.asig).find(([, v]) => v === k)?.[0];
  const accionesDe = (k) => Object.entries(est.asig).filter(([, v]) => v === k).map(([id]) => id);
  const grupoDe = (id) => aprendido[id] || porId.get(id)?.map || '';
  const nombresDe = (k) => accionesDe(k).map((id) => porId.get(id)?.n || id).join(' · ');
  function pintarPalanca(lado) {
    const p = est.palancas[lado];
    const prod = productos[p.js];
    $(`mn-${lado}-info`).textContent = prod ? `Instancia js${p.js} · ${prod}` : `Instancia js${p.js}`;
    const T = TIPOS[tipo()];
    $(`mn-${lado}-t`).textContent = T[lado];
    $(`mn-${lado}-dib`).innerHTML = T.dib ? `<div class="mn-vistas" role="group" aria-label="Vista"><button type="button" data-vista="frente" data-lado="${lado}" aria-pressed="${vista(lado) === 'frente'}">Frente</button><button type="button" data-vista="atras" data-lado="${lado}" aria-pressed="${vista(lado) === 'atras'}">Atrás · gatillos</button></div>` + dibujo(lado) : '';
    const mapa = mapaDe(lado), hechos = TODOS.filter((x) => mapa[x[0]]).length;
    const lst = entradas(lado), puestos = lst.filter((x) => accionDe(x.k)).length;
    $(`mn-${lado}-av`).innerHTML = (T.dib ? `📍 Botones reconocidos en el dibujo: <b>${hechos} de ${TODOS.length}</b> · ` : '') + `Con acción: <b>${puestos}</b><i><b style="width:${T.dib ? Math.round(hechos / TODOS.length * 100) : Math.round(puestos / lst.length * 100)}%"></b></i>`;
    $(`mn-${lado}`).innerHTML = entradas(lado).map((x) => {
      const n = nombresDe(x.k);
      return `<button type="button" class="mn-in${n ? ' puesto' : ''}${sel === x.k ? ' elegido' : ''}${x.tipo === 'eje' ? ' eje' : ''}" data-in="${x.k}" title="${esc(n)}"><small>${esc(x.n)}</small><b>${n ? esc(n) : '—'}</b></button>`;
    }).join('');
    $(`mn-${lado}-dib`).querySelector('.mn-dibujo')?.addEventListener('keydown', (ev) => { const g = ev.target.closest('[data-punto]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); enPunto(g.dataset.lado, g.dataset.punto); } });
  }
  // ---------- 🖼️ Dibujo propio con la forma de la SOL-R 2 (no es la foto del fabricante) ----------
  // Cada punto se "enseña": tocas el punto y aprietas ese botón en la palanca → queda guardado (est.palancas[lado].mapa).
  const PUNTOS = [ // id, x, y sobre img/mandos/palanca-izq.webp (576 × 864); palanca-der.webp es su espejo (x = 576 − x)
    ['hi', 241, 142, 'h', 'Seta de arriba, lado de afuera'], ['hd', 363, 140, 'h', 'Seta de arriba, lado de adentro'],
    ['hc', 302, 127, 'h', 'Mini palanca del centro'], ['bi', 259, 187, 'b', 'Botón naranja de afuera'], ['bd', 345, 187, 'b', 'Botón naranja de adentro'],
    ['bc', 303, 222, 'b', 'Ruedita del pulgar'],
    ['b1', 112, 567, 'b', 'Base de afuera: interruptor 1'], ['b2', 167, 567, 'b', 'Base de afuera: interruptor 2'],
    ['b3', 110, 601, 'b', 'Base de afuera: botón 3'], ['b4', 166, 601, 'b', 'Base de afuera: botón 4'], ['b5', 108, 629, 'b', 'Base de afuera: botón 5'], ['b6', 166, 629, 'b', 'Base de afuera: botón 6'],
    ['b7', 440, 567, 'b', 'Base de adentro: interruptor 1'], ['b8', 495, 567, 'b', 'Base de adentro: interruptor 2'],
    ['b9', 441, 601, 'b', 'Base de adentro: botón 3'], ['b10', 498, 601, 'b', 'Base de adentro: botón 4'], ['b11', 442, 629, 'b', 'Base de adentro: botón 5'], ['b12', 500, 629, 'b', 'Base de adentro: botón 6'],
    ['ru', 132, 651, 'r', 'Perilla de afuera'], ['pa', 474, 651, 'r', 'Perilla de adentro'],
  ];
  // Vista de atrás (palanca-*-atras.webp, misma medida; las dos palancas van igual, sin espejo)
  const ATRAS = [
    ['pnu', 303, 258, 'p', 'Parte negra del gatillo hacia arriba'], ['pnd', 303, 277, 'p', 'Parte negra del gatillo hacia abajo'],
    ['ga1', 292, 305, 'p', 'Gatillo naranja: primera etapa'], ['ga2', 314, 305, 'p', 'Gatillo naranja: hasta el fondo'],
    ['ab', 360, 160, 'b', 'Botón de atrás de la cabeza'],
  ];
  const TODOS = [...PUNTOS, ...ATRAS];
  const vista = (lado) => (est.vista ??= {})[lado] === 'atras' ? 'atras' : 'frente';
  let ensenar = null; // { lado, id } esperando que aprietes el botón
  const mapaDe = (lado) => (est.palancas[lado].mapa ??= {});
  function dibujo(lado) {
    const js = `js${est.palancas[lado].js}`, mapa = mapaDe(lado), espejo = lado === 'izq', atras = vista(lado) === 'atras';
    const X = (x) => atras ? (espejo ? x : x - 34) : espejo ? x : 576 - x; // en la foto de atrás, la derecha está 34 px más a la izquierda
    const punto = ([id, x0, y, f, pista]) => {
      const x = X(x0);
      const e = mapa[id]; // 'button35' | 'hat1'
      const k = e ? `${js}_${e.startsWith('hat') ? e + '_up' : e}` : '';
      const a = k && porId.get(accionDe(k));
      const esp = ensenar && ensenar.lado === lado && ensenar.id === id;
      const cls = `z${esp ? ' esperando' : ''}${k && sel && sel.startsWith(`${js}_${e}`) ? ' elegido' : ''}${a ? ' puesto' : ''}`;
      const r = f === 'h' ? 22 : f === 'r' || f === 'l' ? 20 : f === 'p' ? 9 : 13;
      const num = e ? e.replace('button', '').replace('hat', 'S') : '?';
      return `<g class="${cls}" data-punto="${id}" data-lado="${lado}" tabindex="0" role="button" aria-label="${esc(pista)}${a ? ': ' + esc(a.n) : ''}"><title>${esc(pista)}${a ? ' → ' + esc(a.n) : e ? '' : ' (sin enseñar)'}</title><circle cx="${x}" cy="${y}" r="${r}"/>${e ? `<text x="${x}" y="${y + 6}" text-anchor="middle">${esc(num)}</text>` : ''}</g>`;
    };
    return `<svg class="mn-dibujo" viewBox="0 0 576 864"><title>Palanca (ilustración de la Orden)</title>
      <image href="img/mandos/palanca-${espejo ? 'izq' : 'der'}${atras ? '-atras' : ''}.webp" width="576" height="864"/>
      ${atras ? '' : `
      ${z(js, 'x', '<path d="M20 400 H110 M20 400 l16 -12 M20 400 l16 12 M556 400 H466 M556 400 l-16 -12 M556 400 l-16 12" class="flecha"/>', 'X', 50, 380)}
      ${z(js, 'y', '<path d="M288 14 V60 M288 14 l-12 16 M288 14 l12 16" class="flecha"/>', 'Y', 314, 40)}
      ${z(js, 'rotz', `<ellipse cx="${X(302)}" cy="548" rx="78" ry="22" class="flecha" stroke-dasharray="10 8"/>`, 'Giro Z', X(302), 520)}
      ${z(js, 'z', `<rect x="${X(302) - 34}" y="640" width="68" height="50" rx="8" class="flecha"/>`, 'Palanca', X(302), 712)}
`}
      ${(atras ? ATRAS : PUNTOS).map(punto).join('')}
    </svg>`;
  }
  const z = (js, k, forma, txt, tx, ty) => `<g class="z eje${sel === `${js}_${k}` ? ' elegido' : ''}" data-in="${js}_${k}" role="button" aria-label="${esc(txt || k)}">${forma}${txt ? `<text x="${tx}" y="${ty}" text-anchor="middle">${esc(txt)}</text>` : ''}</g>`;
  function enPunto(lado, id) {
    const e = mapaDe(lado)[id];
    if (modoEnsenar || !e) {
      ensenar = { lado, id };
      $('mn-ultimo').textContent = `📍 Ahora aprieta en tu palanca ${lado === 'izq' ? 'izquierda' : 'derecha'}: «${TODOS.find((p) => p[0] === id)[4]}».`;
      pintar(); return;
    }
    sel = `js${est.palancas[lado].js}_${e.startsWith('hat') ? e + '_up' : e}`; $('mn-panel').dataset.sel = ''; pintar();
  }
  let modoEnsenar = false;
  function pintarLista() {
    if (!sel) { $('mn-panel').innerHTML = '<p class="nota" style="text-align:center;margin:2rem 0">👈 Toca un botón, una seta o un eje de tus palancas para elegir qué hace.</p>'; return; }
    const eje = /_(x|y|z|rot[xyz]|slider\d)$/.test(sel);
    const q = Ignis.normalizar($('mn-q')?.value || '');
    const actual = accionDe(sel);
    const lista = A.filter((a) => (eje ? a.tipo === 'eje' : a.tipo !== 'eje') && (!q || Ignis.normalizar(`${a.n} ${a.id}`).includes(q)));
    const grupos = {};
    for (const a of lista) (grupos[a.cat] ??= []).push(a);
    const cab = $('mn-panel').dataset.sel === sel && $('mn-q');
    if (!cab) {
      $('mn-panel').innerHTML = `<div class="mn-pcab"><h3>${esc(nombreEntrada(sel))}</h3>${actual ? '<button type="button" class="boton secundario chico" data-quitar>Quitar</button>' : ''}</div>
        <input type="search" id="mn-q" placeholder="Busca: tren, quantum, minería, misil…" aria-label="Buscar acción"><div id="mn-acc"></div>`;
      $('mn-panel').dataset.sel = sel;
    }
    $('mn-acc').innerHTML = Object.entries(grupos).map(([c, l]) => `<h4>${CAT[c] || c}</h4>${l.map((a) => {
      const en = est.asig[a.id];
      return `<button type="button" class="mn-acc${est.asig[a.id] === sel ? ' elegida' : ''}" data-acc="${esc(a.id)}"><b>${esc(a.n)}</b>${en && en !== sel ? `<small>ya en ${esc(nombreEntrada(en))}</small>` : ''}</button>`;
    }).join('')}`).join('') || '<p class="nota">No encontré esa acción.</p>';
  }
  function pintar() { pintarPalanca('izq'); pintarPalanca('der'); pintarLista(); pintarHoja(); guardar(); }

  // ---------- Hoja "Mi mando" (para imprimir) ----------
  function pintarHoja() {
    const fila = (lado, t) => `<div class="mn-hoja-col"><h3>🕹️ ${t}</h3><ul>${entradas(lado).filter((x) => accionDe(x.k)).map((x) => `<li><span>${esc(x.n)}</span><b>${esc(nombresDe(x.k))}</b></li>`).join('') || '<li><em>Nada asignado todavía</em></li>'}</ul></div>`;
    $('mn-hoja').innerHTML = `<h2>📄 Mi mando · ${esc(est.nombre)}</h2><div class="mn-hoja-dos">${fila('izq', 'Palanca izquierda')}${fila('der', 'Palanca derecha')}</div>`;
  }

  // ---------- Leer el actionmaps.xml del jugador ----------
  function cargarXML(texto) {
    const d = new DOMParser().parseFromString(texto, 'application/xml');
    if (d.querySelector('parsererror') || !d.querySelector('ActionMaps, ActionProfiles, actionmap')) throw new Error('Ese archivo no parece un actionmaps.xml de Star Citizen.');
    doc = d; productos = {}; original = null;
    for (const o of d.querySelectorAll('options[type="joystick"]')) productos[o.getAttribute('instance')] = (o.getAttribute('Product') || '').replace(/\s*\{[^}]*\}\s*$/, '').trim();
    let n = 0, maxB = {}, maxH = {};
    est.asig = {}; extra = []; aprendido = {}; // manda lo que ya tienes en el juego; «Rellenar lo que falta» completa el resto
    for (const am of d.querySelectorAll('actionmap')) for (const ac of am.querySelectorAll('action')) {
      const id = ac.getAttribute('name'), grupo = am.getAttribute('name');
      if (aprendido[id] && aprendido[id] !== grupo) { // la misma acción en otro grupo (p. ej. la cámara en nave y en vehículo): se guarda tal cual
        for (const r of ac.querySelectorAll('rebind')) if (/^js\d+_/.test(r.getAttribute('input') || '')) extra.push([grupo, id, r.getAttribute('input')]);
        continue;
      }
      aprendido[id] = grupo;
      for (const r of ac.querySelectorAll('rebind')) {
        const k = (r.getAttribute('input') || '').trim();
        const m = /^js(\d+)_(?:button(\d+)|hat(\d+)_\w+|\w+)$/.exec(k);
        if (!m) continue;
        est.asig[id] = k; n++;
        if (m[2]) maxB[m[1]] = Math.max(maxB[m[1]] || 0, Number(m[2]));
        if (m[3]) maxH[m[1]] = Math.max(maxH[m[1]] || 0, Number(m[3]));
        if (!porId.has(id)) { const a = { id, n: id, cat: 'otras', map: am.getAttribute('name'), tipo: /_(x|y|z|rot[xyz]|slider\d)$/.test(k) ? 'eje' : 'boton' }; A.push(a); porId.set(id, a); }
      }
    }
    original = { ...est.asig }; textoOriginal = texto;
    CAT.otras = '📁 De tu archivo';
    // Si el archivo dice cuál es cuál (Left/Right en el nombre), se acomodan solas
    const inst = Object.keys(productos).filter((i) => productos[i]).map(Number);
    const izq = inst.find((i) => /left|izq|\[l\]/i.test(productos[i])), der = inst.find((i) => /right|der|\[r\]/i.test(productos[i]));
    if (izq) est.palancas.izq.js = izq;
    if (der) est.palancas.der.js = der;
    for (const lado of ['izq', 'der']) {
      const j = est.palancas[lado].js;
      est.palancas[lado].botones = Math.max(est.palancas[lado].botones, maxB[j] || 0);
      est.palancas[lado].setas = Math.max(est.palancas[lado].setas, maxH[j] || 0);
    }
    $('mn-cargado').innerHTML = `✅ Leí tu archivo: <b>${n}</b> asignaciones de joystick${inst.length ? ` en ${inst.map((i) => `js${i}${productos[i] ? ` (${esc(productos[i])})` : ''}`).join(' y ')}` : ''}. Al descargar se conserva todo lo demás (teclado, ratón, opciones). Pulsa <b>🧩 Rellenar lo que falta</b> para completar los botones vacíos con el perfil de la Orden.`;
    pintarOpciones();
    pintar();
  }

  // ---------- 🔎 Revisión antes de descargar ----------
  const IMPORTANTES = ['v_attack1_group1', 'v_toggle_landing_system', 'v_master_mode_cycle_long', 'v_toggle_qdrive_engagement', 'v_weapon_countermeasure_decoy_launch', 'v_flightready', 'v_pitch', 'v_yaw', 'v_roll', 'v_strafe_longitudinal'];
  function revisarAntes() {
    const nom = (id) => porId.get(id)?.n || id;
    const li = (l) => l.length ? `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="nota">Nada.</p>';
    let h = '';
    if (original) {
      const cambios = [], nuevas = [], quitadas = [];
      for (const [id, k] of Object.entries(est.asig)) { if (!original[id]) nuevas.push(`${esc(nom(id))} → ${esc(nombreEntrada(k))}`); else if (original[id] !== k) cambios.push(`${esc(nom(id))}: ${esc(nombreEntrada(original[id]))} → <b>${esc(nombreEntrada(k))}</b>`); }
      for (const [id, k] of Object.entries(original)) if (!est.asig[id]) quitadas.push(`${esc(nom(id))} (estaba en ${esc(nombreEntrada(k))})`);
      h += `<h3>✏️ Cambiaste ${cambios.length}</h3>${li(cambios)}<h3>➕ Agregaste ${nuevas.length}</h3>${li(nuevas)}<h3>➖ Quitaste ${quitadas.length}</h3>${li(quitadas)}`;
    } else h += '<p>No subiste tu <code>actionmaps.xml</code>: el perfil solo lleva lo de las palancas (teclado y ratón quedan como los tenga el juego).</p>';
    const faltan = IMPORTANTES.filter((id) => !est.asig[id]).map((id) => esc(nom(id)));
    h += `<h3>⚠️ Sin botón en las palancas</h3>${faltan.length ? li(faltan) + '<p class="nota">Puede que las tengas en el teclado; si no, asígnalas.</p>' : '<p class="nota">✅ Lo básico está asignado.</p>'}`;
    if (TIPOS[tipo()].dib) { const sin = ['izq', 'der'].reduce((n, l) => n + TODOS.filter((x) => !mapaDe(l)[x[0]]).length, 0); if (sin) h += `<p class="nota">📍 Quedan ${sin} puntos del dibujo sin reconocer (no afecta al perfil; solo al dibujo).</p>`; }
    h += '<p class="nota">💾 Tu archivo del juego no se toca: el perfil se baja como archivo nuevo. Si algo sale mal, en el juego vuelves a elegir tu perfil de antes.</p>';
    $('mn-rev-c').innerHTML = h;
    $('mn-rev-copia').hidden = !textoOriginal;
    if ($('mn-rev-juego')) $('mn-rev-juego').hidden = !DECK;
    $('mn-rev').showModal();
  }
  function bajar(texto, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/xml' }));
    a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  // ---------- Descargar el perfil ----------
  function armarXML() {
    const nombre = (est.nombre || 'Ignis').replace(/[<>&"]/g, '').slice(0, 40);
    const inst = [est.palancas.izq.js, est.palancas.der.js];
    // Formato de perfil exportado (Controls\Mappings): <ActionMaps profileName> + CustomisationUIHeader + opciones + actionmaps
    const d = document.implementation.createDocument(null, 'ActionMaps');
    const raiz = d.documentElement;
    for (const [k, v] of [['version', '1'], ['optionsVersion', '2'], ['rebindVersion', '2'], ['profileName', nombre]]) raiz.setAttribute(k, v);
    const cab = d.createElement('CustomisationUIHeader');
    cab.setAttribute('label', nombre); cab.setAttribute('description', 'Perfil de Caballeros Ignis'); cab.setAttribute('image', '');
    const dev = d.createElement('devices');
    const kb = d.createElement('keyboard'); kb.setAttribute('instance', '1'); dev.append(kb);
    const ms = d.createElement('mouse'); ms.setAttribute('instance', '1'); dev.append(ms);
    const jss = new Set([...inst, ...Object.keys(productos).map(Number)]);
    for (const i of [...jss].sort()) { const j = d.createElement('joystick'); j.setAttribute('instance', i); dev.append(j); }
    cab.append(dev); raiz.append(cab);
    if (doc) {
      const fuente = doc.querySelector('ActionProfiles[profileName="default"]') || doc.querySelector('ActionProfiles') || doc.documentElement;
      for (const n of fuente.children) if (['options', 'deviceoptions', 'modifiers', 'actionmap'].includes(n.nodeName)) raiz.append(d.importNode(n, true));
    }
    // Quita los joystick de estas dos palancas y vuelve a poner lo elegido (un botón = una acción)
    for (const r of [...d.querySelectorAll('rebind')]) {
      const m = /^js(\d+)_(\S*)/.exec(r.getAttribute('input') || '');
      const ac = r.parentNode;
      if (!m || !inst.includes(Number(m[1]))) continue;
      if (!m[2] && !(est.asig[ac.getAttribute('name')] && grupoDe(ac.getAttribute('name')) === ac.parentNode.getAttribute('name'))) continue; // «js2_ » = lo quitaste del mando: se respeta
      r.remove(); if (!ac.querySelector('rebind')) ac.remove();
    }
    for (const am of [...d.querySelectorAll('actionmap')]) if (!am.querySelector('action')) am.remove();
    const mapa = (n) => { let am = [...d.querySelectorAll('actionmap')].find((x) => x.getAttribute('name') === n); if (!am) { am = d.createElement('actionmap'); am.setAttribute('name', n); raiz.append(am); } return am; };
    for (const [id, k] of Object.entries(est.asig)) {
      const m = /^js(\d+)_/.exec(k);
      if (!m || !inst.includes(Number(m[1]))) continue;
      const am = mapa(aprendido[id] || porId.get(id)?.map || 'spaceship_general');
      let ac = [...am.querySelectorAll('action')].find((x) => x.getAttribute('name') === id);
      if (!ac) { ac = d.createElement('action'); ac.setAttribute('name', id); am.append(ac); }
      const r = d.createElement('rebind'); r.setAttribute('input', k); ac.append(r);
    }
    for (const [g, id, k] of extra) { // las de otros grupos, sin tocar
      const am = mapa(g);
      let ac = [...am.querySelectorAll('action')].find((x) => x.getAttribute('name') === id);
      if (!ac) { ac = d.createElement('action'); ac.setAttribute('name', id); am.append(ac); }
      if (![...ac.querySelectorAll('rebind')].some((r) => r.getAttribute('input') === k)) { const r = d.createElement('rebind'); r.setAttribute('input', k); ac.append(r); }
    }
    let xml = new XMLSerializer().serializeToString(d);
    if (!xml.startsWith('<?xml')) xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml;
    return { xml, archivo: `layout_${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_exported.xml` };
  }
  function exportar() { const { xml, archivo } = armarXML(); bajar(xml, archivo); }
  // 🎛️ Dentro de Ignis Deck: lee tu actionmaps.xml solo y guarda el perfil en la carpeta del juego (Controls\Mappings)
  const DECK = !!window.IGNIS_DECK;
  async function deckApi(url, cuerpo) {
    const r = await fetch(url, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Deck': '1' }, body: JSON.stringify(cuerpo) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `error ${r.status}`);
    return j;
  }
  async function deckLeer() {
    try {
      const j = await deckApi('/api/mandos/actionmaps');
      cargarXML(j.xml);
      $('mn-cargado').insertAdjacentHTML('afterbegin', `📂 Leído del juego: <code>${esc(j.ruta)}</code><br>`);
    } catch (err) { $('mn-cargado').textContent = '⚠️ ' + err.message + ' (puedes elegir el archivo a mano).'; }
  }
  async function deckGuardar() {
    const { xml, archivo } = armarXML();
    try {
      const j = await deckApi('/api/mandos/guardar', { archivo, xml });
      $('mn-ultimo').innerHTML = `✅ Guardado en el juego: <code>${esc(j.ruta)}</code>${j.copia ? ` (el anterior quedó como <code>${esc(j.copia)}</code>)` : ''}. En Star Citizen: Opciones → Asignación de teclas → Perfiles de control → «${esc(est.nombre)}».`;
      $('mn-ultimo').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (err) { $('mn-ultimo').textContent = '❌ No pude guardarlo: ' + err.message; }
  }

  // ---------- Opciones de las palancas ----------
  function pintarOpciones() {
    for (const lado of ['izq', 'der']) {
      const p = est.palancas[lado];
      $(`mn-${lado}-js`).value = p.js; $(`mn-${lado}-b`).value = p.botones; $(`mn-${lado}-s`).value = p.setas;
    }
    $('mn-nombre').value = est.nombre;
    for (const r of document.querySelectorAll('[name=mn-hw]')) r.checked = r.value === tipo();
  }

  document.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-vista]');
    if (vb) { (est.vista ??= {})[vb.dataset.lado] = vb.dataset.vista; pintar(); return; }
    const pt = e.target.closest('[data-punto]');
    if (pt) { enPunto(pt.dataset.lado, pt.dataset.punto); return; }
    if (e.target.id === 'mn-ensenar') { modoEnsenar = !modoEnsenar; e.target.textContent = modoEnsenar ? '✅ Terminar de enseñar' : '📍 Enseñar los botones'; ensenar = modoEnsenar ? { lado: 'izq', id: PUNTOS[0][0] } : null; if (modoEnsenar) (est.vista ??= {}).izq = 'frente'; $('mn-ultimo').textContent = modoEnsenar ? `📍 Aprieta en tu palanca izquierda: «${PUNTOS[0][4]}». Si un punto no existe en tu palanca, toca otro. Para la derecha, toca un punto de su dibujo.` : ''; pintar(); return; }
    if (e.target.id === 'mn-copiar-mapa') { navigator.clipboard?.writeText('IGNIS-MAPA|' + JSON.stringify({ izq: mapaDe('izq'), der: mapaDe('der') })).then(() => { $('mn-ultimo').textContent = '📋 Copiado: mándaselo a Nyme para que sea el mapa de todos los SOL-R 2 de la Orden.'; }); return; }
    const i = e.target.closest('[data-in]');
    if (i) { sel = i.dataset.in; $('mn-panel').dataset.sel = ''; pintar(); if (innerWidth < 1000) $('mn-panel').scrollIntoView({ behavior: 'smooth' }); return; }
    const a = e.target.closest('[data-acc]');
    if (a && sel) {
      const id = a.dataset.acc;
      if (est.asig[id] === sel) { delete est.asig[id]; pintar(); return; } // tocarla otra vez la quita de este botón
      const g = grupoDe(id); // en el mismo grupo, una acción por botón; en otro modo (minería, salvamento…) se pueden sumar
      for (const [k, v] of Object.entries(est.asig)) if (v === sel && grupoDe(k) === g) delete est.asig[k];
      est.asig[id] = sel; pintar(); return;
    }
    if (e.target.closest('[data-quitar]') && sel) { for (const [k, v] of Object.entries(est.asig)) if (v === sel) delete est.asig[k]; $('mn-panel').dataset.sel = ''; pintar(); return; }
    if (e.target.id === 'mn-orden') { if (!Object.keys(est.asig).length || confirm('¿Cargar el perfil de la Orden? Cambia lo que tengas en esos botones. (Si quieres conservar lo tuyo, usa «Rellenar lo que falta».)')) perfilOrden(false); }
    if (e.target.id === 'mn-rellenar') perfilOrden(true);
    if (e.target.id === 'mn-bajar') revisarAntes();
    if (e.target.id === 'mn-rev-ok') { $('mn-rev').close(); exportar(); }
    if (e.target.id === 'mn-rev-juego') { $('mn-rev').close(); deckGuardar(); }
    if (e.target.id === 'mn-deck-leer') deckLeer();
    if (e.target.id === 'mn-rev-no') $('mn-rev').close();
    if (e.target.id === 'mn-rev-copia') bajar(textoOriginal, 'actionmaps-copia-original.xml');
    if (e.target.id === 'mn-imprimir') window.print();
    if (e.target.id === 'mn-vaciar' && confirm('¿Quitar todo lo asignado a las dos palancas?')) { est.asig = {}; pintar(); }
    if (e.target.id === 'mn-cambiar') { const p = est.palancas; [p.izq.js, p.der.js] = [p.der.js, p.izq.js]; pintarOpciones(); pintar(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'mn-q') pintarLista(); if (e.target.id === 'mn-nombre') { est.nombre = e.target.value; pintarHoja(); guardar(); } });
  document.addEventListener('change', (e) => {
    const m = /^mn-(izq|der)-(js|b|s)$/.exec(e.target.id);
    if (e.target.name === 'mn-hw') { est.tipo = e.target.value; pintar(); return; }
    if (m) { const v = Math.max(1, Math.min(m[2] === 'js' ? 8 : m[2] === 'b' ? 128 : 4, Number(e.target.value) || 1)); est.palancas[m[1]][{ js: 'js', b: 'botones', s: 'setas' }[m[2]]] = v; pintar(); }
    if (e.target.id === 'mn-archivo') { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then(cargarXML).catch((err) => { $('mn-cargado').textContent = '❌ ' + err.message; }); }
  });

  // ---------- 🎮 Apriétalo en tu palanca (Gamepad API del navegador; solo lee botones, no manda nada) ----------
  const PADS = {}; // índice del mando → 'izq' | 'der' | ''
  const antes = {};
  function hatDe(v) { // Chrome da la seta como un eje: −1 arriba … 1 arriba-izquierda; >1 suelto
    if (v == null || v > 1.05) return null;
    const i = Math.round((v + 1) * 3.5);
    return ['up', 'right', 'right', 'down', 'down', 'left', 'left', 'up'][Math.max(0, Math.min(7, i))];
  }
  function pintarPads() {
    const l = [...(navigator.getGamepads?.() || [])].filter(Boolean);
    if (!l.length) return;
    $('mn-pads').innerHTML = l.map((g) => {
      if (!(g.index in PADS)) PADS[g.index] = /left|izq|\[l\]/i.test(g.id) ? 'izq' : /right|der|\[r\]/i.test(g.id) ? 'der' : (Object.values(PADS).includes('izq') ? 'der' : 'izq');
      return `<label class="mn-pad"><span>🎮 ${esc(g.id.replace(/\s*\(.*\)\s*$/, '').slice(0, 40) || 'Mando ' + (g.index + 1))}</span><select data-pad="${g.index}"><option value="izq"${PADS[g.index] === 'izq' ? ' selected' : ''}>Es la palanca izquierda</option><option value="der"${PADS[g.index] === 'der' ? ' selected' : ''}>Es la palanca derecha</option><option value=""${PADS[g.index] === '' ? ' selected' : ''}>No usar</option></select></label>`;
    }).join('');
  }
  function marcar(lado, e) {
    const mb = /^button(\d+)$/.exec(e), mh = /^hat(\d+)_/.exec(e);
    if (mb && Number(mb[1]) > est.palancas[lado].botones) { est.palancas[lado].botones = Number(mb[1]); pintarOpciones(); }
    if (mh && Number(mh[1]) > est.palancas[lado].setas) { est.palancas[lado].setas = Number(mh[1]); pintarOpciones(); }
    if (ensenar && ensenar.lado === lado) {
      const base = e.startsWith('hat') ? e.replace(/_(up|down|left|right)$/, '') : e;
      const mapa = mapaDe(lado);
      for (const [k, v] of Object.entries(mapa)) if (v === base) delete mapa[k]; // un botón, un punto
      mapa[ensenar.id] = base;
      const sig = modoEnsenar && TODOS[TODOS.findIndex((p) => p[0] === ensenar.id) + 1];
      if (sig) est.vista[lado] = ATRAS.includes(sig) ? 'atras' : 'frente';
      $('mn-ultimo').textContent = `✅ Guardado: «${TODOS.find((p) => p[0] === ensenar.id)[4]}» es ${base.replace('button', 'el botón ').replace('hat', 'la seta ')}.` + (sig ? ` Sigue: «${sig[4]}».` : '');
      ensenar = sig ? { lado, id: sig[0] } : null;
      pintar(); return;
    }
    const k = `js${est.palancas[lado].js}_${e}`;
    const m = /^button(\d+)$/.exec(e);
    if (m && Number(m[1]) > est.palancas[lado].botones) { est.palancas[lado].botones = Number(m[1]); pintarOpciones(); }
    sel = k; $('mn-panel').dataset.sel = ''; pintar();
    const b = document.querySelector(`.mn-in[data-in="${k}"]`);
    const base = e.startsWith('hat') ? e.replace(/_(up|down|left|right)$/, '') : e;
    const pid = Object.entries(mapaDe(lado)).find(([, v]) => v === base)?.[0];
    if (pid && !ensenar) { const v = ATRAS.some((x) => x[0] === pid) ? 'atras' : 'frente'; if (vista(lado) !== v) { est.vista[lado] = v; pintar(); } }
    const g = pid && document.querySelector(`[data-punto="${pid}"][data-lado="${lado}"]`);
    if (g) { g.classList.add('brilla'); setTimeout(() => g.classList.remove('brilla'), 1600); }
    if (b) { b.classList.add('brilla'); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setTimeout(() => b.classList.remove('brilla'), 1600); }
    const a = porId.get(accionDe(k));
    $('mn-ultimo').textContent = `👉 Apretaste: ${nombreEntrada(k)} ${a ? `(ahora hace «${a.n}»)` : '(libre)'}. Elige su acción a la derecha.`;
  }
  function leerPads() {
    for (const g of navigator.getGamepads?.() || []) {
      if (!g) continue;
      const lado = PADS[g.index];
      const prev = antes[g.index] || { b: [], h: null };
      const ahora = { b: g.buttons.map((x) => x.pressed), h: hatDe(g.axes[9]) };
      if (lado) {
        ahora.b.forEach((p, i) => { if (p && !prev.b[i]) marcar(lado, `button${i + 1}`); });
        if (ahora.h && ahora.h !== prev.h) marcar(lado, `hat1_${ahora.h}`);
      }
      antes[g.index] = ahora;
    }
    requestAnimationFrame(leerPads);
  }
  if ('getGamepads' in navigator) {
    addEventListener('gamepadconnected', pintarPads);
    addEventListener('gamepaddisconnected', pintarPads);
    requestAnimationFrame(leerPads);
  } else $('mn-pads').innerHTML = '<span class="nota">Este navegador no lee mandos. Abre la página en Chrome o Edge en tu PC.</span>';
  document.addEventListener('change', (e) => { const s = e.target.closest('[data-pad]'); if (s) PADS[s.dataset.pad] = s.value; });

  Ignis.datos('mandos-acciones').then((d) => {
    A = d.acciones || []; porId = new Map(A.map((a) => [a.id, a]));
    pintarOpciones(); if (nuevo) perfilOrden(false); else pintar();
    if (DECK) { document.querySelectorAll('.solo-deck').forEach((x) => { x.hidden = false; }); deckLeer(); }
  }).catch((e) => Ignis.error($('mn-panel'), e));
})();
