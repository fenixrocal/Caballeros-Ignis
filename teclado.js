// ⌨️ Teclado y 🖱️ ratón del configurador de mandos (Caballeros Ignis, 25 de diciembre de 2026, pedido del dueño)
// Dibujo propio (sin fotos de fabricantes). Lee el mismo actionmaps.xml que sube el jugador en mandos.js
// (evento «mandos:xml») y muestra: qué hace cada tecla y cada botón del ratón, y los choques (la misma entrada
// en dos acciones del mismo grupo). Solo lo que dice tu archivo: lo que nunca cambiaste usa la tecla de fábrica.
(() => {
  const caja = document.getElementById('mn-teclado');
  if (!caja) return;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let NOMBRE = {}, ASIG = [], elegida = null, vista = 'teclado';
  // Teclado: [código del juego, texto, ancho]
  const FILAS = [
    [['escape', 'Esc'], ['f1', 'F1'], ['f2', 'F2'], ['f3', 'F3'], ['f4', 'F4'], ['f5', 'F5'], ['f6', 'F6'], ['f7', 'F7'], ['f8', 'F8'], ['f9', 'F9'], ['f10', 'F10'], ['f11', 'F11'], ['f12', 'F12']],
    [['grave', '`'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7'], ['8', '8'], ['9', '9'], ['0', '0'], ['minus', '-'], ['equals', '='], ['backspace', '⌫', 2]],
    [['tab', 'Tab', 1.5], ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['lbracket', '['], ['rbracket', ']'], ['backslash', '\\', 1.5]],
    [['capslock', 'Bloq', 1.8], ['a', 'A'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], ['semicolon', ';'], ['apostrophe', "'"], ['enter', 'Enter', 2.2]],
    [['lshift', 'Shift', 2.3], ['z', 'Z'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], ['m', 'M'], ['comma', ','], ['period', '.'], ['slash', '/'], ['rshift', 'Shift', 2.7]],
    [['lctrl', 'Ctrl', 1.5], ['lalt', 'Alt', 1.5], ['space', 'Espacio', 7], ['ralt', 'Alt Gr', 1.5], ['rctrl', 'Ctrl', 1.5]],
  ];
  const NAV = [[['insert', 'Ins'], ['home', 'Inicio'], ['pgup', 'RePág']], [['delete', 'Supr'], ['end', 'Fin'], ['pgdn', 'AvPág']], [], [[null], ['up', '↑'], [null]], [['left', '←'], ['down', '↓'], ['right', '→']]];
  const NUM = [[['numlock', 'Bloq'], ['np_divide', '/'], ['np_multiply', '*'], ['np_subtract', '-']], [['np_7', '7'], ['np_8', '8'], ['np_9', '9'], ['np_add', '+']], [['np_4', '4'], ['np_5', '5'], ['np_6', '6'], [null]], [['np_1', '1'], ['np_2', '2'], ['np_3', '3'], ['np_enter', 'Ent']], [['np_0', '0', 2], ['np_period', '.']]];
  const RATON = [['mouse1', 'Clic izquierdo', 'izq'], ['mouse2', 'Clic derecho', 'der'], ['mouse3', 'Rueda (clic)', 'rueda'], ['mwheel_up', 'Rueda arriba', 'arriba'], ['mwheel_down', 'Rueda abajo', 'abajo'], ['mouse4', 'Lateral atrás (4)', 'l4'], ['mouse5', 'Lateral adelante (5)', 'l5'], ['maxis_x', 'Mover a los lados', 'x'], ['maxis_y', 'Mover arriba y abajo', 'y']];

  /** «kb1_lalt+k» → { disp: 'kb', tecla: 'k', mods: ['lalt'] } */
  function partir(input) {
    const m = /^(kb|mo|js|gp)(\d+)_(.+)$/.exec(input || '');
    if (!m) return null;
    const partes = m[3].split('+');
    return { disp: m[1], inst: m[2], tecla: partes.pop(), mods: partes, input };
  }
  const nombre = (id) => NOMBRE[id] || id.replace(/^v_/, '').replace(/_/g, ' ');
  const GRUPO = (g) => g.replace(/^spaceship_/, 'nave: ').replace(/^vehicle_/, 'vehículo: ').replace(/^player/, 'a pie').replace(/_/g, ' ');
  const de = (disp, tecla) => ASIG.filter((a) => a.p.disp === disp && a.p.tecla === tecla);

  function leer(d) {
    ASIG = [];
    for (const am of d.querySelectorAll('actionmap')) {
      for (const ac of am.querySelectorAll('action')) {
        for (const r of ac.querySelectorAll('rebind')) {
          const p = partir((r.getAttribute('input') || '').trim());
          if (p && p.tecla && p.tecla !== ' ') ASIG.push({ id: ac.getAttribute('name'), grupo: am.getAttribute('name'), p });
        }
      }
    }
    pintar();
  }

  /** Choques: la misma entrada (con sus teclas de apoyo) en dos acciones distintas del mismo grupo */
  function choques() {
    const m = new Map();
    for (const a of ASIG) { const k = `${a.grupo}|${a.p.input}`; if (!m.has(k)) m.set(k, []); m.get(k).push(a); }
    return [...m.values()].filter((l) => new Set(l.map((a) => a.id)).size > 1);
  }
  const texto = (p) => `${p.mods.map((x) => x.replace(/^l|^r/, '').replace('ctrl', 'Ctrl').replace('alt', 'Alt').replace('shift', 'Shift')).join(' + ')}${p.mods.length ? ' + ' : ''}${p.disp === 'mo' ? (RATON.find((r) => r[0] === p.tecla)?.[1] || p.tecla) : p.disp === 'js' ? `Palanca ${p.inst} · ${p.tecla}` : p.tecla.toUpperCase()}`;

  function tecla([k, t, w = 1]) {
    if (!k) return `<span class="tk-h" style="--w:${w}"></span>`;
    const l = de('kb', k), sel = elegida === `kb|${k}`;
    return `<button type="button" class="tk${l.length ? ' usa' : ''}${sel ? ' on' : ''}" style="--w:${w}" data-tk="kb|${k}" title="${esc(l.map((a) => nombre(a.id)).join(' · ') || 'Sin cambios en tu archivo')}"><b>${esc(t)}</b>${l.length ? `<small>${l.length}</small>` : ''}</button>`;
  }
  const bloque = (filas) => filas.map((f) => `<div class="tk-f">${f.map(tecla).join('')}</div>`).join('');

  function raton() {
    const z = (id, t, d) => { const l = de('mo', id); return `<button type="button" class="rt rt-${d}${l.length ? ' usa' : ''}${elegida === `mo|${id}` ? ' on' : ''}" data-tk="mo|${id}" title="${esc(t)}">${l.length || ''}</button>`; };
    return `<div class="rt-cuerpo"><div class="rt-forma"></div>${RATON.filter((r) => !r[0].startsWith('maxis')).map(([id, t, d]) => z(id, t, d)).join('')}</div>
      <ul class="rt-lista">${RATON.map(([id, t]) => { const l = de('mo', id); return `<li class="${l.length ? 'usa' : ''}"><button type="button" data-tk="mo|${id}">${esc(t)}</button><span>${l.length ? esc(l.map((a) => nombre(a.id)).join(' · ')) : '<small>—</small>'}</span></li>`; }).join('')}</ul>`;
  }

  function detalle() {
    if (!elegida) return '<p class="nota">Toca una tecla o un botón para ver qué hace.</p>';
    const [disp, k] = elegida.split('|');
    const l = de(disp, k);
    if (!l.length) return `<p class="nota">Tu archivo no le pone nada a esta ${disp === 'mo' ? 'parte del ratón' : 'tecla'}: queda como la tenga el juego de fábrica.</p>`;
    return `<ul class="tk-acc">${l.map((a) => `<li><b>${esc(nombre(a.id))}</b><small>${esc(GRUPO(a.grupo))} · ${esc(texto(a.p))}</small></li>`).join('')}</ul>`;
  }

  function pintar() {
    if (!ASIG.length) {
      caja.innerHTML = `<h2>⌨️ Teclado y 🖱️ ratón</h2><p class="nota">Sube tu <code>actionmaps.xml</code> arriba (paso 1) y aquí verás qué hace cada tecla y cada botón del ratón, y si dos acciones chocan en la misma entrada.</p>`;
      return;
    }
    const ch = choques();
    const kb = ASIG.filter((a) => a.p.disp === 'kb').length, mo = ASIG.filter((a) => a.p.disp === 'mo').length;
    caja.innerHTML = `<h2>⌨️ Teclado y 🖱️ ratón</h2>
      <p class="nota">De tu archivo: <b>${kb}</b> en el teclado y <b>${mo}</b> en el ratón. Solo sale lo que cambiaste: lo demás usa la tecla de fábrica del juego.</p>
      <div class="tk-tabs"><button type="button" data-vista="teclado" class="${vista === 'teclado' ? 'on' : ''}">⌨️ Teclado</button><button type="button" data-vista="raton" class="${vista === 'raton' ? 'on' : ''}">🖱️ Ratón</button><button type="button" data-vista="choques" class="${vista === 'choques' ? 'on' : ''}">⚠️ Choques ${ch.length}</button></div>
      ${vista === 'teclado' ? `<div class="tk-todo"><div class="tk-p">${bloque(FILAS)}</div><div class="tk-p tk-nav">${bloque(NAV)}</div><div class="tk-p tk-num">${bloque(NUM)}</div></div>` : ''}
      ${vista === 'raton' ? `<div class="rt-todo">${raton()}</div>` : ''}
      ${vista === 'choques' ? (ch.length ? `<p>La misma entrada hace dos cosas en el mismo grupo: en el juego solo una funciona bien. Cambia una de las dos.</p><ul class="tk-acc">${ch.map((l) => `<li><b>${esc(texto(l[0].p))}</b> <small>(${esc(GRUPO(l[0].grupo))})</small><br>${l.map((a) => esc(nombre(a.id))).join(' · ')}</li>`).join('')}</ul>` : '<p>✅ No hay choques en tu archivo.</p>') : ''}
      ${vista !== 'choques' ? `<div class="tk-det">${detalle()}</div>` : ''}`;
  }

  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tk],[data-vista]');
    if (!b) return;
    if (b.dataset.vista) { vista = b.dataset.vista; elegida = null; }
    else elegida = elegida === b.dataset.tk ? null : b.dataset.tk;
    pintar();
  });
  document.addEventListener('mandos:xml', (e) => leer(e.detail));
  const base = window.IGNIS_DECK ? '' : '';
  fetch(`${base}datos/mandos-acciones.json`).then((r) => r.json()).then((d) => { for (const a of d.acciones || []) NOMBRE[a.id] = a.n; pintar(); }).catch(() => pintar());

  const css = document.createElement('style');
  css.textContent = `#mn-teclado{margin:1rem 0}.tk-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0}.tk-tabs button{min-height:42px;padding:.4rem .9rem;border-radius:999px;border:1px solid var(--borde);background:var(--fondo2);color:var(--texto);font-weight:700;cursor:pointer}.tk-tabs button.on{border-color:var(--principal);background:color-mix(in srgb,var(--principal) 22%,transparent)}
.tk-todo{display:flex;gap:1rem;flex-wrap:wrap;overflow-x:auto;padding-bottom:.4rem}.tk-p{display:grid;gap:4px}.tk-f{display:flex;gap:4px}.tk,.tk-h{--u:clamp(26px,3.1vw,44px);width:calc(var(--u)*var(--w) + (var(--w) - 1)*4px);height:var(--u);flex:none}
.tk{position:relative;display:grid;place-items:center;border-radius:7px;border:1px solid var(--borde);background:linear-gradient(#2a211c,#1a1411);color:var(--suave);font-size:.72rem;cursor:pointer;padding:0}.tk b{font-weight:700}.tk small{position:absolute;right:3px;bottom:1px;font-size:.6rem;color:#1a1209;background:var(--principal);border-radius:4px;padding:0 3px}
.tk.usa{color:var(--texto);border-color:color-mix(in srgb,var(--principal) 65%,transparent);background:linear-gradient(color-mix(in srgb,var(--principal) 28%,#2a211c),#1a1411)}.tk.on{outline:2px solid var(--principal)}
.tk-det{margin-top:.8rem}.tk-acc{list-style:none;padding:0;margin:.4rem 0;display:grid;gap:.35rem}.tk-acc li{padding:.5rem .7rem;border:1px solid var(--borde);border-radius:10px;background:var(--fondo2)}.tk-acc small{display:block;color:var(--suave)}
.rt-todo{display:flex;gap:1.5rem;flex-wrap:wrap;align-items:flex-start}.rt-cuerpo{position:relative;width:170px;height:270px;flex:none}.rt-forma{position:absolute;inset:0;border-radius:85px 85px 95px 95px;background:radial-gradient(ellipse at 50% 30%,#3a2d25,#14100d 75%);border:2px solid var(--borde);box-shadow:inset 0 -18px 30px rgba(0,0,0,.6)}
.rt{position:absolute;display:grid;place-items:center;border:1px solid var(--borde);background:#211913;color:#1a1209;font-weight:800;font-size:.75rem;cursor:pointer}.rt.usa{background:var(--principal);border-color:var(--principal)}.rt.on{outline:2px solid #fff}
.rt-izq{left:10px;top:10px;width:68px;height:95px;border-radius:70px 8px 8px 8px}.rt-der{right:10px;top:10px;width:68px;height:95px;border-radius:8px 70px 8px 8px}.rt-rueda{left:73px;top:42px;width:24px;height:34px;border-radius:12px}.rt-arriba{left:76px;top:20px;width:18px;height:18px;border-radius:50%}.rt-abajo{left:76px;top:80px;width:18px;height:18px;border-radius:50%}.rt-l4{left:-8px;top:150px;width:18px;height:34px;border-radius:6px}.rt-l5{left:-8px;top:112px;width:18px;height:34px;border-radius:6px}
.rt-lista{list-style:none;padding:0;margin:0;display:grid;gap:.3rem;flex:1 1 300px}.rt-lista li{display:grid;grid-template-columns:170px 1fr;gap:.6rem;align-items:center;border-bottom:1px solid var(--borde);padding:.25rem 0}.rt-lista li.usa span{color:var(--texto)}.rt-lista button{background:none;border:0;color:var(--principal);text-align:left;cursor:pointer;font-weight:700;padding:0}`;
  document.head.append(css);
})();
