'use strict';
/* 📦 Carga 3D · Caballeros Ignis. Motor propio en WebGL, sin librerías ni archivos de otros sitios.
 * Muestra las bodegas de una o dos naves y deja acomodar cajas de 1 a 32 SCU con las medidas del juego. */
(function () {
  const C = 1.25, TAM = { 1: [1, 1, 1], 2: [2, 1, 1], 4: [2, 1, 2], 8: [2, 2, 2], 16: [4, 2, 2], 24: [6, 2, 2], 32: [8, 2, 2] }; // [largo, alto, ancho] en cuadros de 1,25 m
  const TAMS = [32, 24, 16, 8, 4, 2, 1];
  const COL = { 1: [0.93, 0.87, 0.78], 2: [0.95, 0.77, 0.06], 4: [0.90, 0.49, 0.13], 8: [0.75, 0.22, 0.17], 16: [0.50, 0.82, 0.78], 24: [0.36, 0.55, 0.85], 32: [0.58, 0.40, 0.78] };
  const hex = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
  const num = (x) => Number(x).toLocaleString('es-MX'), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ===== Bodegas y cajas =====
  // Lugar real de cada bodega (datos/bodegas.json: posiciones de sc-cargo.space, licencia MIT, revisadas con los números del juego)
  let LUGAR = null;
  const lugarDe = (n) => LUGAR?.bodegas?.[LUGAR.naves?.[n.id]];
  function bodegas(n) {
    const f = lugarDe(n);
    if (f) return f.map(([x, y, z, w, h, l, max, min = 1], i) => ({ i, w, h, l, max, min, fijo: true, oc: new Uint8Array(w * h * l), cajas: [], x, y, z }));
    return (n.carga || []).map((g, i) => {
      const w = Math.max(1, Math.round(g.x / C)), h = Math.max(1, Math.round(g.y / C)), l = Math.max(1, Math.round(g.z / C));
      return { i, w, h, l, max: g.max || 32, min: 1, p: g.p || [0, 0, 0], oc: new Uint8Array(w * h * l), cajas: [], x: 0, y: 0, z: 0 };
    });
  }
  /** Coloca las bodegas según de qué lado van en la nave (izquierda, derecha, adelante, atrás, arriba) */
  function acomodarBodegas(gs) {
    if (gs.every((g) => g.fijo)) return; // ya traen su lugar
    const G = 1.2, filas = [...new Set(gs.map((g) => g.p[1]))].sort((a, b) => b - a); let z = 0;
    for (const f of filas) {
      const F = gs.filter((g) => g.p[1] === f), niveles = [...new Set(F.map((g) => g.p[2]))].sort((a, b) => a - b); let y = 0, largo = 0;
      for (const nv of niveles) {
        const N = F.filter((g) => g.p[2] === nv); let alto = 0;
        const centro = N.filter((g) => !g.p[0]), cols = centro.length > 6 ? Math.ceil(Math.sqrt(centro.length)) : centro.length > 3 ? 2 : 1;
        const ancho = Math.max(0, ...centro.map((g) => g.w)), tot = centro.length ? Math.min(cols, centro.length) * (ancho + G) - G : 0; let zf = 0, prof = 0;
        centro.forEach((g, k) => { const c = k % cols; if (!c && k) { zf += prof + G; prof = 0; } g.x = -tot / 2 + c * (ancho + G) + (ancho - g.w) / 2; g.y = y; g.z = z + zf; prof = Math.max(prof, g.l); alto = Math.max(alto, g.h); });
        largo = Math.max(largo, zf + prof);
        for (const s of [-1, 1]) { // a los lados: hasta 2 por fila y luego hacia atrás
          const L = N.filter((g) => g.p[0] === s), porFila = L.length > 4 ? 2 : 1; let zz = 0, pr = 0, x = tot / 2 + (centro.length ? G : G / 2);
          L.forEach((g, k) => { if (k && k % porFila === 0) { zz += pr + G; pr = 0; x = tot / 2 + (centro.length ? G : G / 2); } g.x = s > 0 ? x : -x - g.w; g.y = y; g.z = z + zz; x += g.w + G; pr = Math.max(pr, g.l); alto = Math.max(alto, g.h); });
          largo = Math.max(largo, zz + pr);
        }
        y += alto + 1.6;
      }
      z += largo + G;
    }
  }
  const at = (g, x, y, z) => (y * g.l + z) * g.w + x;
  const libre = (g, x, y, z, d) => {
    if (x < 0 || y < 0 || z < 0 || x + d[0] > g.w || y + d[1] > g.h || z + d[2] > g.l) return false;
    for (let j = 0; j < d[1]; j++) for (let k = 0; k < d[2]; k++) for (let i = 0; i < d[0]; i++) if (g.oc[at(g, x + i, y + j, z + k)]) return false;
    return true;
  };
  const apoyada = (g, x, y, z, d) => { if (!y) return true; for (let k = 0; k < d[2]; k++) for (let i = 0; i < d[0]; i++) if (!g.oc[at(g, x + i, y - 1, z + k)]) return false; return true; };
  const marcar = (g, b, v) => { for (let j = 0; j < b.d[1]; j++) for (let k = 0; k < b.d[2]; k++) for (let i = 0; i < b.d[0]; i++) g.oc[at(g, b.x + i, b.y + j, b.z + k)] = v; };
  const entra = (g, s) => s <= g.max && s >= (g.min || 1); // cajas que el juego deja anclar en esa bodega
  const giros = (s) => { const [l, a, w] = TAM[s]; return l === w ? [[w, a, l]] : [[w, a, l], [l, a, w]]; }; // a lo largo de la nave, o cruzada
  const vaciar = (g) => { g.cajas = []; g.oc.fill(0); g.pt = {}; };
  const poner = (g, s, x, y, z, d) => { const b = { s, x, y, z, d }; marcar(g, b, 1); g.cajas.push(b); };
  /** Mete hasta «cuantas» cajas de un tamaño, de abajo hacia arriba y siempre apoyadas. Devuelve cuántas entraron. */
  function meter(g, s, cuantas, pref) {
    if (!entra(g, s)) return 0; let n = 0; g.pt ||= {};
    const o = giros(s); if (pref) o.reverse();
    for (let q = 0; q < o.length; q++) {
      const d = o[q], cl = `${s}|${d}`; let i = g.pt[cl] || 0; const tot = g.w * g.h * g.l;
      for (; i < tot && n < cuantas; i++) { const x = i % g.w, z = Math.floor(i / g.w) % g.l, y = Math.floor(i / (g.w * g.l)); if (libre(g, x, y, z, d) && apoyada(g, x, y, z, d)) { poner(g, s, x, y, z, d); n++; } }
      g.pt[cl] = i;
    }
    return n;
  }
  const usado = (gs) => gs.reduce((a, g) => a + g.cajas.reduce((b, c) => b + c.s, 0), 0), total = (gs) => gs.reduce((a, g) => a + g.w * g.h * g.l, 0);
  function llenar(gs, solo) {
    for (const g of gs) {
      let mejor = null;
      for (const pref of [0, 1]) { vaciar(g); for (const s of solo ? [solo] : TAMS) meter(g, s, Infinity, pref); const p = [usado([g]), -g.cajas.length]; if (!mejor || p[0] > mejor.p[0] || (p[0] === mejor.p[0] && p[1] > mejor.p[1])) mejor = { p, cajas: g.cajas }; }
      vaciar(g); for (const b of mejor.cajas) poner(g, b.s, b.x, b.y, b.z, b.d);
    }
  }
  /** Acomoda un pedido { 32: 4, 8: 2… } y devuelve lo que no cupo */
  function pedido(gs, ped) {
    let mejor = null; const orden = gs.slice().sort((a, b) => a.max - b.max || a.w * a.h * a.l - b.w * b.h * b.l);
    for (const pref of [0, 1]) {
      gs.forEach(vaciar); const falta = {}; let f = 0;
      for (const s of TAMS) { let q = ped[s] || 0; for (const g of orden) { if (!q) break; q -= meter(g, s, q, pref); } if (q) { falta[s] = q; f += q * s; } }
      if (!mejor || f < mejor.f) mejor = { f, falta, c: gs.map((g) => g.cajas) }; if (!f) break;
    }
    gs.forEach((g, i) => { vaciar(g); for (const b of mejor.c[i]) poner(g, b.s, b.x, b.y, b.z, b.d); }); return mejor.falta;
  }
  function asentar(g) { const l = g.cajas.slice().sort((a, b) => a.y - b.y); vaciar(g); for (const b of l) { let y = b.y; while (y > 0 && libre(g, b.x, y - 1, b.z, b.d)) y--; poner(g, b.s, b.x, y, b.z, b.d); } }
  /** Dónde caería una caja si la sueltas sobre el cuadro (x, z) */
  function caer(g, s, x, z, giro) {
    if (!entra(g, s)) return null; const o = giros(s);
    for (const d of [o[giro % o.length], ...o]) {
      if (d[0] > g.w || d[2] > g.l || d[1] > g.h) continue;
      const X = Math.max(0, Math.min(g.w - d[0], x - Math.floor((d[0] - 1) / 2))), Z = Math.max(0, Math.min(g.l - d[2], z - Math.floor((d[2] - 1) / 2)));
      for (let y = 0; y + d[1] <= g.h; y++) { let bien = true; for (let j = y; j < g.h && bien; j++) for (let k = 0; k < d[2] && bien; k++) for (let i = 0; i < d[0]; i++) if (g.oc[at(g, X + i, j, Z + k)]) { bien = false; break; } if (bien) return { s, x: X, y, z: Z, d }; }
    }
    return null;
  }

  // ===== Matrices =====
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uni = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

  // ===== Dibujo =====
  const VS = 'attribute vec3 p,n,c;attribute vec4 u;uniform mat4 m;varying vec3 vn,vc;varying vec4 vu;void main(){vn=n;vc=c;vu=u;gl_Position=m*vec4(p,1.);}';
  const FS = 'precision mediump float;varying vec3 vn,vc;varying vec4 vu;uniform float al;void main(){vec3 k=vc;float l=.45+.55*max(0.,dot(normalize(vn),normalize(vec3(.45,.8,.35))));if(vu.z>0.){vec2 e=min(vu.xy,vu.zw-vu.xy);float b=min(e.x,e.y);if(b<.035)k*=.35;else if(b<.12)k*=1.12;else{k*=.86+.10*step(.5,fract(vu.x*3.));}}gl_FragColor=vec4(min(k*l,vec3(1.)),al);}';
  const LV = 'attribute vec3 p;attribute vec4 c;uniform mat4 m;varying vec4 vc;void main(){vc=c;gl_Position=m*vec4(p,1.);}', LF = 'precision mediump float;varying vec4 vc;void main(){gl_FragColor=vc;}';
  const CARAS = [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], 2, 1], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], 2, 1], [[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], 0, 2], [[0, -1, 0], [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], 0, 2], [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], 0, 1], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], 0, 1]];
  function cubo(v, a, d, col, marco) { for (const [n, q, iu, iv] of CARAS) for (const t of [0, 1, 2, 0, 2, 3]) { const c = q[t]; v.push(a[0] + c[0] * d[0], a[1] + c[1] * d[1], a[2] + c[2] * d[2], ...n, ...col, c[iu] * d[iu], c[iv] * d[iv], marco ? d[iu] : 0, marco ? d[iv] : 0); } }

  let S = null; // estado del visor abierto
  function montar(caja, op) {
    destruir(); LUGAR = op.bodegas || null;
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) return false;
    S = { caja, op, cv, gl, lados: [], tam: 8, giro: 0, modo: 'poner', yaw: -0.7, pit: 0.55, zoom: 1, pan: [0, 0], ped: {}, msj: '', toques: new Map(), fin: new AbortController() };
    caja.innerHTML = `<section class="c3">
      <div class="c3-naves"><label>🟠 Nave <input list="c3-lista" data-c3-nave="0"></label><label>🔵 Comparar con <input list="c3-lista" data-c3-nave="1" placeholder="Otra nave (opcional)"></label>
        <datalist id="c3-lista">${op.naves.filter((n) => n.carga?.length).map((n) => `<option value="${esc(n.n)}">`).join('')}</datalist></div>
      <div class="c3-escena"><div class="c3-vista"><button type="button" data-c3="mas" aria-label="Acercar">＋</button><button type="button" data-c3="menos" aria-label="Alejar">−</button><button type="button" data-c3="centro" aria-label="Centrar">⟲</button><button type="button" data-c3="arriba">Arriba</button><button type="button" data-c3="lado">Lado</button></div><p class="c3-msj" role="status"></p></div>
      <div class="c3-barra" role="group" aria-label="Qué hace el toque"><button type="button" data-c3-modo="poner">➕ Poner</button><button type="button" data-c3-modo="quitar">➖ Quitar</button><button type="button" data-c3="girar">🔄 Girar caja</button></div>
      <div class="c3-barra" role="group" aria-label="Tamaño de la caja">${TAMS.slice().reverse().map((s) => `<button type="button" data-c3-tam="${s}"><i style="background:${hex(COL[s])}"></i>${s} SCU</button>`).join('')}</div>
      <div class="c3-barra"><button type="button" class="boton chico" data-c3="llenar">✨ Llenar solo</button><button type="button" class="boton secundario chico" data-c3="esta">Llenar solo con esta caja</button><button type="button" class="boton secundario chico" data-c3="vaciar">🗑️ Vaciar</button><button type="button" class="boton secundario chico" data-c3="deshacer">↩️ Deshacer</button></div>
      <p class="nota">Rejillas del juego ${esc(op.bodegas?.version || op.version || 'sin versión')}${op.bodegas ? ' · Lugar de cada bodega: <a href="https://sc-cargo.space" target="_blank" rel="noopener">sc-cargo.space</a> (<a href="datos/bodegas-LICENCIA.txt" target="_blank" rel="noopener">licencia MIT</a>)' : ' · Distribución esquemática'}. Solo se contabiliza carga anclada. La carga suelta puede desplazarse. No hay medidas verificadas del espacio adicional, puertas ni obstáculos.</p><div class="c3-datos"></div>
      <details class="c3-pedido"><summary>📋 ¿Me cabe este pedido?</summary><p class="nota">Escribe cuántas cajas hay de cada tamaño, como sale en el contrato.</p><div class="c3-ped">${TAMS.slice().reverse().map((s) => `<label>${s} SCU<input type="number" min="0" max="999" inputmode="numeric" data-c3-ped="${s}"></label>`).join('')}</div><button type="button" class="boton chico" data-c3="pedido">Acomodar mi pedido</button> <button type="button" class="boton secundario chico" data-c3="donde">🔎 ¿En qué naves cabe?</button><div class="c3-donde"></div><p class="nota">¿Qué llevar? Mira las <a href="comercio.html">rutas de Comercio</a>.</p></details>
      <p class="nota">Arrastra para girar, dos dedos o ＋ − para acercar. La vista superior por niveles muestra la ocupación de cada rejilla. Cada bodega aparece en su lugar y girada como en la nave; la separación entre ellas es aproximada.</p></section>`;
    const esc3 = caja.querySelector('.c3-escena'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); esc3.prepend(cv);
    iniciarGL(); eventos(); S.ro = new ResizeObserver(() => dibujar()); S.ro.observe(cv);
    ponerNave(0, op.a, true); ponerNave(1, op.b, true); llenarTodo(); return true;
  }
  function destruir() { if (!S) return; S.fin.abort(); S.ro?.disconnect(); cancelAnimationFrame(S.raf); try { S.gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} S = null; }
  function ponerNave(k, id, callado) {
    const n = id && S.op.naves.find((x) => x.id === id && x.carga?.length);
    S.lados[k] = n ? { n, gs: bodegas(n), falta: null } : null; if (n) acomodarBodegas(S.lados[k].gs);
    const i = S.caja.querySelector(`[data-c3-nave="${k}"]`); if (i) i.value = n ? n.n : '';
    ubicar(); if (!callado) { if (n) llenar(S.lados[k].gs); cambio(); S.op.alCambiar?.(S.lados[0]?.n.id, S.lados[1]?.n.id); }
  }
  function ubicar() { // cada nave centrada; la segunda, a la derecha
    let x = 0; S.min = [Infinity, 0, Infinity]; S.max = [-Infinity, 0, -Infinity];
    for (const L of S.lados.filter(Boolean)) {
      const a = Math.min(...L.gs.map((g) => g.x)), b = Math.max(...L.gs.map((g) => g.x + g.w)), z0 = Math.min(...L.gs.map((g) => g.z)), z1 = Math.max(...L.gs.map((g) => g.z + g.l)), h = Math.max(...L.gs.map((g) => g.y + g.h));
      L.dx = x - a; L.dz = -(z0 + z1) / 2; x += b - a + 5;
      S.min = [Math.min(S.min[0], L.dx + a), 0, Math.min(S.min[2], z0 + L.dz)]; S.max = [Math.max(S.max[0], L.dx + b), Math.max(S.max[1], h), Math.max(S.max[2], z1 + L.dz)];
    }
    if (!Number.isFinite(S.min[0])) { S.min = [0, 0, 0]; S.max = [1, 1, 1]; }
    S.cen = S.min.map((v, i) => (v + S.max[i]) / 2); S.rad = Math.max(1.5, Math.hypot(...resta(S.max, S.min)) / 2); S.pan = [0, 0]; S.zoom = 1;
  }
  const lados = () => S.lados.filter(Boolean);
  function llenarTodo(solo) { for (const L of lados()) { llenar(L.gs, solo); L.falta = null; } cambio(); }
  function iniciarGL() {
    const gl = S.gl, prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
    S.pc = prog(VS, FS); S.pl = prog(LV, LF); S.bc = gl.createBuffer(); S.bl = gl.createBuffer(); S.bf = gl.createBuffer();
  }
  const mundo = (L, g, x, y, z) => [L.dx + g.x + x, g.y + y, L.dz + g.z + z];
  function cambio() {
    if (!S) return; const v = [], l = [], ln = (a, b, c) => l.push(...a, ...c, ...b, ...c);
    S.lados.forEach((L, k) => { if (!L) return; const c = k ? [0.35, 0.7, 0.95, 0.95] : [0.95, 0.55, 0.15, 0.95], s = [c[0], c[1], c[2], 0.28];
      for (const g of L.gs) {
        const P = (x, y, z) => mundo(L, g, x, y, z), { w, h, l: q } = g; cubo(v, P(0, -0.12, 0), [w, 0.1, q], k ? [0.10, 0.16, 0.2] : [0.2, 0.14, 0.09], false);
        for (const [a, b] of [[[0, 0, 0], [w, 0, 0]], [[w, 0, 0], [w, 0, q]], [[w, 0, q], [0, 0, q]], [[0, 0, q], [0, 0, 0]], [[0, h, 0], [w, h, 0]], [[w, h, 0], [w, h, q]], [[w, h, q], [0, h, q]], [[0, h, q], [0, h, 0]], [[0, 0, 0], [0, h, 0]], [[w, 0, 0], [w, h, 0]], [[w, 0, q], [w, h, q]], [[0, 0, q], [0, h, q]]]) ln(P(...a), P(...b), c);
        for (let i = 1; i < w; i++) ln(P(i, 0.01, 0), P(i, 0.01, q), s); for (let i = 1; i < q; i++) ln(P(0, 0.01, i), P(w, 0.01, i), s);
        for (const b of g.cajas) cubo(v, P(b.x + 0.03, b.y + 0.02, b.z + 0.03), [b.d[0] - 0.06, b.d[1] - 0.04, b.d[2] - 0.06], COL[b.s], true);
      } });
    const gl = S.gl; gl.bindBuffer(gl.ARRAY_BUFFER, S.bc); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); S.nc = v.length / 13;
    gl.bindBuffer(gl.ARRAY_BUFFER, S.bl); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), gl.STATIC_DRAW); S.nl = l.length / 7; S.fan = null; datos(); dibujar();
  }
  function camara() {
    const w = S.cv.clientWidth || 1, h = S.cv.clientHeight || 1, as = w / h, fov = 0.7, dist = (S.rad / Math.sin(fov / 2) / Math.min(1, as)) * 0.98 * S.zoom, cp = Math.cos(S.pit), dir = [Math.sin(S.yaw) * cp, Math.sin(S.pit), Math.cos(S.yaw) * cp];
    const f = dir.map((v) => -v), r = uni(cruz(f, [0, 1, 0])), u = cruz(r, f), c = S.cen.map((v, i) => v + r[i] * S.pan[0] + u[i] * S.pan[1]), o = c.map((v, i) => v + dir[i] * dist);
    const n = Math.max(0.05, dist - S.rad * 3), lej = dist + S.rad * 4, t = 1 / Math.tan(fov / 2);
    const P = new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (lej + n) / (n - lej), -1, 0, 0, (2 * lej * n) / (n - lej), 0]), V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -pto(r, o), -pto(u, o), pto(f, o), 1]);
    return { m: mul(P, V), o, f, r, u, t, as, dist };
  }
  function dibujar() { if (!S) return; cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(cuadro); }
  function cuadro() {
    if (!S || S.gl.isContextLost()) return; const { gl, cv } = S, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { m } = camara(), attr = (p, l, paso) => { let q = 0; for (const [n, k] of l) { const a = gl.getAttribLocation(p, n); if (a >= 0) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, paso * 4, q * 4); } q += k; } };
    const solidos = (b, n, al) => { if (!n) return; gl.useProgram(S.pc); gl.uniformMatrix4fv(gl.getUniformLocation(S.pc, 'm'), false, m); gl.uniform1f(gl.getUniformLocation(S.pc, 'al'), al); gl.bindBuffer(gl.ARRAY_BUFFER, b); attr(S.pc, [['p', 3], ['n', 3], ['c', 3], ['u', 4]], 13); gl.drawArrays(gl.TRIANGLES, 0, n); };
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    solidos(S.bc, S.nc, 1);
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.useProgram(S.pl); gl.uniformMatrix4fv(gl.getUniformLocation(S.pl, 'm'), false, m); gl.bindBuffer(gl.ARRAY_BUFFER, S.bl); attr(S.pl, [['p', 3], ['c', 4]], 7); gl.drawArrays(gl.LINES, 0, S.nl);
    if (S.fan) { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); const v = [], { L, g, b } = S.fan; cubo(v, mundo(L, g, b.x - 0.02, b.y, b.z - 0.02), [b.d[0] + 0.04, b.d[1] + 0.04, b.d[2] + 0.04], S.modo === 'quitar' ? [1, 0.2, 0.15] : COL[b.s], true); gl.bindBuffer(gl.ARRAY_BUFFER, S.bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); solidos(S.bf, v.length / 13, 0.55); }
  }
  /** Qué hay bajo el dedo: la caja o el piso de una bodega */
  function tocar(e) {
    const q = S.cv.getBoundingClientRect(), x = ((e.clientX - q.left) / q.width) * 2 - 1, y = 1 - ((e.clientY - q.top) / q.height) * 2, k = camara(), d = uni(k.f.map((v, i) => v + (k.r[i] * x * k.as + k.u[i] * y) / k.t)); let mejor = null;
    const caja = (a, t) => { let t0 = 0, t1 = Infinity; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (k.o[i] < a[i] || k.o[i] > a[i] + t[i]) return null; continue; } let u = (a[i] - k.o[i]) / d[i], w = (a[i] + t[i] - k.o[i]) / d[i]; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } return t0 <= t1 ? t0 : null; };
    const prueba = (L, g, b, a, t) => { const h = caja(a, t); if (h != null && (!mejor || h < mejor.t)) { const p = k.o.map((v, i) => v + d[i] * (h + 0.001)); mejor = { t: h, L, g, b, x: Math.max(0, Math.min(g.w - 1, Math.floor(p[0] - L.dx - g.x))), z: Math.max(0, Math.min(g.l - 1, Math.floor(p[2] - L.dz - g.z))) }; } };
    for (const L of lados()) for (const g of L.gs) { prueba(L, g, null, mundo(L, g, 0, -0.12, 0), [g.w, 0.12, g.l]); for (const b of g.cajas) prueba(L, g, b, mundo(L, g, b.x, b.y, b.z), b.d); }
    return mejor;
  }
  const fantasma = (h) => { if (!h) return null; if (S.modo === 'quitar') return h.b ? { L: h.L, g: h.g, b: h.b } : null; const b = caer(h.g, S.tam, h.x, h.z, S.giro); return b ? { L: h.L, g: h.g, b } : null; };
  // ↩️ Deshacer: se guarda cómo estaban las cajas antes de cada cambio (hasta 40)
  const foto = () => lados().map((L) => L.gs.map((g) => g.cajas.map((b) => ({ ...b, d: [...b.d] }))));
  function guardar() { (S.hist ||= []).push(foto()); if (S.hist.length > 40) S.hist.shift(); }
  function deshacer() { const f = S.hist?.pop(); if (!f) { S.msj = 'No hay nada que deshacer.'; return datos(); } lados().forEach((L, i) => L.gs.forEach((g, j) => { vaciar(g); for (const b of f[i]?.[j] || []) poner(g, b.s, b.x, b.y, b.z, b.d); L.falta = null; })); cambio(); }
  // 🔎 En qué naves cabe un pedido: prueba todas las naves con bodega, de la más chica a la más grande
  function dondeCabe(ped) {
    const tot = Object.entries(ped).reduce((a, [s, q]) => a + s * q, 0), si = [];
    for (const n of S.op.naves) { if (!n.carga?.length || (n.scu || 0) < tot) continue; const gs = bodegas(n); if (!Object.keys(pedido(gs, ped)).length) si.push(n); }
    return si.sort((a, b) => (a.scu || 0) - (b.scu || 0));
  }
  function accion(h) {
    if (!h) return; S.msj = ''; guardar();
    if (S.modo === 'quitar') { if (!h.b) return; h.g.cajas = h.g.cajas.filter((b) => b !== h.b); asentar(h.g); } else {
      const b = caer(h.g, S.tam, h.x, h.z, S.giro);
      if (!b) { S.msj = S.tam < h.g.min ? `En esta bodega solo se anclan cajas de ${h.g.min}${h.g.max > h.g.min ? ` a ${h.g.max}` : ''} SCU.` : S.tam > h.g.max ? `En esta bodega caben cajas de hasta ${h.g.max} SCU.` : `Ahí ya no cabe una de ${S.tam} SCU.`; return datos(); }
      poner(h.g, b.s, b.x, b.y, b.z, b.d);
    }
    h.L.falta = null; cambio();
  }
  // Corte horizontal de las celdas de anclaje. El origen es local a la rejilla.
  function plano(L,k){
    const id = 'bodega-'+k;
    const g=L.gs[L.zona] || L.gs[0];
    if(!g)return '';
    const nivel=Math.min(g.h-1,L.nivel||0);
    const cajas=g.cajas.filter(b=>b.y<=nivel && b.y+b.d[1]>nivel);
    const vista=`<svg role="img" aria-label="Planta de la rejilla, nivel ${nivel+1}" viewBox="0 0 ${g.w*32} ${g.l*32}" style="display:block;width:100%;height:clamp(150px,32vh,350px);margin:.7rem auto">
      <defs><pattern id="${id}" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#101b21" stroke="#407581"/></pattern></defs>
      <rect width="100%" height="100%" fill="url(#${id})"/>
      ${cajas.map(b=>`<g><rect x="${32*b.x+1}" y="${32*b.z+1}" width="${b.d[0]*32-2}" height="${b.d[2]*32-2}" rx="3" fill="${hex(COL[b.s])}"/><text x="${32*b.x+16*b.d[0]}" y="${32*b.z+16*b.d[2]+5}" fill="#090809" font-size="14" font-weight="bold" text-anchor="middle">${b.s}</text></g>`).join('')}
      <circle cx="3" cy="3" r="3" fill="#fff"/></svg>`;
    return `<div class="ig-bodega"><label>Bodega <select data-bodega="${k}">${L.gs.map(x=>`<option value="${x.i}" ${x===g?'selected':''}>${x.i+1} · ${usado([x])} / ${total([x])} SCU</option>`).join('')}</select></label>
      <label>Altura <select data-nivel="${k}">${Array.from({length:g.h},(_,i)=>`<option value="${i}" ${nivel===i?'selected':''}>${i+1} de ${g.h}${i?'':' · Piso'}</option>`).join('')}</select></label>
      <p>Rejilla · ${g.w} × ${g.l} × ${g.h} celdas · ${g.min > 1 && g.min === g.max ? `Solo cajas de ${g.max} SCU` : `Máximo por caja ${g.max} SCU`}</p>
      <p><b>${usado([g])} SCU en rejilla</b> · ${total([g])-usado([g])} SCU disponibles</p>
      ${vista}<p class="nota">Origen blanco · ancho → · largo ↓ · Cada celda mide ${C} m por lado. Las cifras indican SCU por caja. Una misma caja alta aparece en varios cortes.</p></div>`;
  }
  function datos() {
    const c = S.caja, cuenta = (L) => { const q = {}; for (const g of L.gs) for (const b of g.cajas) q[b.s] = (q[b.s] || 0) + 1; return q; };
    const sirve = (s) => lados().some((L) => L.gs.some((g) => entra(g, s) && giros(s).some((d) => d[0] <= g.w && d[1] <= g.h && d[2] <= g.l)));
    if (!sirve(S.tam)) S.tam = TAMS.find(sirve) || 1;
    c.querySelectorAll('[data-c3-tam]').forEach((b) => { const s = +b.dataset.c3Tam; b.classList.toggle('activa', s === S.tam); b.setAttribute('aria-pressed', s === S.tam); b.disabled = !sirve(s); });
    c.querySelectorAll('[data-c3-modo]').forEach((b) => { b.classList.toggle('activa', b.dataset.c3Modo === S.modo); b.setAttribute('aria-pressed', b.dataset.c3Modo === S.modo); });
    c.querySelector('.c3-msj').textContent = S.msj;
    S.cv.setAttribute('aria-label', `Bodegas en 3D de ${lados().map((L) => `${L.n.n}: ${usado(L.gs)} de ${total(L.gs)} SCU`).join(' y ')}`);
    c.querySelector('.c3-datos').innerHTML = lados().map((L) => { const u = usado(L.gs), t = total(L.gs), q = cuenta(L), nc = Object.values(q).reduce((a, b) => a + b, 0);
      const f = L.falta && Object.entries(L.falta).map(([s, k]) => `${k} de ${s} SCU`).join(', ');
      return `<article class="c3-nave ${L === S.lados[1] ? 'b' : 'a'}"><h4>${esc(L.n.n)}</h4><p><b>${num(u)}</b> de ${num(t)} SCU · ${Math.round((u / t) * 100)} % · ${num(nc)} caja${nc === 1 ? '' : 's'}</p><div class="c3-llena"><i style="width:${(u / t) * 100}%"></i></div>
        ${plano(L,S.lados.indexOf(L))}<p class="c3-chips">${TAMS.filter((s) => q[s]).map((s) => `<span><i style="background:${hex(COL[s])}"></i>${num(q[s])} × ${s}</span>`).join('') || '<span>Vacía</span>'}</p>
        <p class="nota">${L.gs.length} bodega${L.gs.length > 1 ? 's' : ''} · caja más grande: ${Math.max(...TAMS.filter((s) => L.gs.some((g) => entra(g, s) && giros(s).some((d) => d[0] <= g.w && d[1] <= g.h && d[2] <= g.l))))} SCU</p>${L.falta ? `<p class="${f ? 'mal' : 'bien'}">${f ? `❌ No cabe: ${f}` : '✅ Cabe todo el pedido'}</p>` : ''}</article>`; }).join('');
  }
  function eventos() {
    S.caja.addEventListener('change',e=>{
      const {bodega,nivel}=e.target.dataset;
      if(bodega==null && nivel==null)return;
      const k=bodega??nivel,L=S.lados[k];
      if(bodega!=null){L.zona=Number(e.target.value);L.nivel=0}
      else L.nivel=Number(e.target.value);
      e.target.closest('.ig-bodega').outerHTML=plano(L,k);
      S.caja.querySelector(bodega!=null?'[data-bodega="'+k+'"]':'[data-nivel="'+k+'"]').focus({preventScroll:true});
    },{signal:S.fin.signal});
    const o = { signal: S.fin.signal }, cv = S.cv, T = S.toques; let mov = 0, ini = null;
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 1) { mov = 0; ini = [e.clientX, e.clientY]; } else mov = 99; }, o);
    cv.addEventListener('pointermove', (e) => {
      const a = T.get(e.pointerId); if (!a) { if (e.pointerType === 'mouse') { S.fan = fantasma(tocar(e)); dibujar(); } return; }
      const dx = e.clientX - a[0], dy = e.clientY - a[1], k = S.rad / cv.clientHeight * 2.4 * S.zoom;
      if (T.size === 2) { const b = [...T].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), d1 = Math.hypot(e.clientX - b[0], e.clientY - b[1]); if (d0 && d1) S.zoom = Math.max(0.15, Math.min(3, (S.zoom * d0) / d1)); S.pan[0] -= (dx / 2) * k; S.pan[1] += (dy / 2) * k; } else if (e.shiftKey || e.buttons === 2 || e.buttons === 4) { S.pan[0] -= dx * k; S.pan[1] += dy * k; } else {
        mov = Math.max(mov, Math.hypot(e.clientX - ini[0], e.clientY - ini[1])); if (mov > 6) { S.yaw -= dx * 0.008; S.pit = Math.max(0.02, Math.min(1.55, S.pit + dy * 0.008)); S.fan = null; } }
      T.set(e.pointerId, [e.clientX, e.clientY]); dibujar();
    }, o);
    const fin = (e) => { const ya = T.delete(e.pointerId); if (ya && e.type === 'pointerup' && !T.size && mov <= 6 && e.button === 0) accion(tocar(e)); };
    cv.addEventListener('pointerup', fin, o); cv.addEventListener('pointercancel', fin, o); cv.addEventListener('pointerleave', () => { S.fan = null; dibujar(); }, o); cv.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    cv.addEventListener('wheel', (e) => { if (document.activeElement !== cv && !e.ctrlKey) return; e.preventDefault(); S.zoom = Math.max(0.15, Math.min(3, S.zoom * (e.deltaY > 0 ? 1.1 : 0.9))); dibujar(); }, { ...o, passive: false });
    cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!k) return; e.preventDefault(); S.yaw += k[0]; S.pit = Math.max(0.02, Math.min(1.55, S.pit + k[1])); dibujar(); }, o);
    cv.addEventListener('webglcontextlost', (e) => e.preventDefault(), o); cv.addEventListener('webglcontextrestored', () => { iniciarGL(); cambio(); }, o);
    S.caja.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.c3Ver) { ponerNave(0, d.c3Ver); const p = {}; S.caja.querySelectorAll('[data-c3-ped]').forEach((i) => { const v = Math.floor(+i.value || 0); if (v > 0) p[i.dataset.c3Ped] = v; }); if (Object.keys(p).length) { const L = S.lados[0]; L.falta = pedido(L.gs, p); cambio(); } return; }
      if (d.c3Tam) { S.tam = +d.c3Tam; S.modo = 'poner'; S.msj = ''; return datos(); }
      if (d.c3Modo) { S.modo = d.c3Modo; S.fan = null; datos(); return dibujar(); }
      S.msj = '';
      switch (d.c3) {
        case 'mas': S.zoom = Math.max(0.15, S.zoom * 0.82); return dibujar(); case 'menos': S.zoom = Math.min(3, S.zoom * 1.22); return dibujar();
        case 'centro': S.zoom = 1; S.pan = [0, 0]; S.yaw = -0.7; S.pit = 0.55; return dibujar(); case 'arriba': S.yaw = 0; S.pit = 1.55; return dibujar(); case 'lado': S.yaw = Math.PI / 2; S.pit = 0.08; return dibujar();
        case 'girar': S.giro ^= 1; S.msj = S.giro ? 'La caja irá cruzada.' : 'La caja irá a lo largo.'; return datos();
        case 'llenar': guardar(); return llenarTodo(); case 'esta': guardar(); return llenarTodo(S.tam); case 'vaciar': guardar(); for (const L of lados()) { L.gs.forEach(vaciar); L.falta = null; } return cambio();
        case 'deshacer': return deshacer();
        case 'pedido': { const p = {}; let hay = 0; S.caja.querySelectorAll('[data-c3-ped]').forEach((i) => { const v = Math.max(0, Math.min(999, Math.floor(+i.value || 0))); if (v) { p[i.dataset.c3Ped] = v; hay = 1; } }); if (!hay) { S.msj = 'Escribe al menos una caja en el pedido.'; return datos(); } if (d.c3 === 'pedido') { guardar(); for (const L of lados()) L.falta = pedido(L.gs, p); return cambio(); }
          const l = dondeCabe(p), out = S.caja.querySelector('.c3-donde'); if (out) out.innerHTML = l.length ? `<p>Cabe en <b>${l.length}</b> naves. Las más chicas primero:</p><div class="c3-donde-l">${l.slice(0, 12).map((n) => `<button type="button" data-c3-ver="${n.id}">${n.n}<small>${n.scu} SCU</small></button>`).join('')}</div>` : '<p class="mal">No cabe en ninguna nave de una sola vez.</p>'; return; }
        case 'donde': { const p = {}; let hay = 0; S.caja.querySelectorAll('[data-c3-ped]').forEach((i) => { const v = Math.max(0, Math.min(999, Math.floor(+i.value || 0))); if (v) { p[i.dataset.c3Ped] = v; hay = 1; } }); if (!hay) { S.msj = 'Escribe al menos una caja en el pedido.'; return datos(); }
          const l = dondeCabe(p), out = S.caja.querySelector('.c3-donde'); if (out) out.innerHTML = l.length ? `<p>Cabe en <b>${l.length}</b> naves. Las más chicas primero:</p><div class="c3-donde-l">${l.slice(0, 12).map((n) => `<button type="button" data-c3-ver="${n.id}">${n.n}<small>${n.scu} SCU</small></button>`).join('')}</div>` : '<p class="mal">No cabe en ninguna nave de una sola vez.</p>'; return; }
      }
    }, o);
    S.caja.addEventListener('change', (e) => { const k = e.target.dataset?.c3Nave; if (k == null) return; const v = e.target.value.trim().toLowerCase(), n = S.op.naves.find((x) => x.carga?.length && x.n.toLowerCase() === v); if (!n && (v || k === '0')) { S.msj = 'No encontré esa nave con bodega. Elígela de la lista.'; if (k === '0') e.target.value = S.lados[0]?.n.n || ''; return datos(); } S.msj = ''; ponerNave(+k, n?.id); }, o);
  }
  window.IgnisCarga = { montar, destruir, _prueba: { lugares: (j) => { LUGAR = j; }, bodegas, llenar, pedido, usado, total, acomodarBodegas, meter, caer, asentar, poner, vaciar } };
})();
