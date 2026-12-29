// 🪐 Atlas 3D (27 de diciembre de 2026, pedido del dueño): Stanton, Pyro y Nyx dibujados en 3D con WebGL2 propio (sin librerías ni
// imágenes del juego). Datos: datos/atlas.json (tools/exportar-atlas.js del bot, desde UEX). Es un ESQUEMA: el orden de planetas y
// lunas es el real, distancias y tamaños no. Los puntos Lagrange van en su lugar relativo (L1 hacia la estrella, L2 afuera, L3 enfrente,
// L4 adelante y L5 atrás a 60°). Enlaces: atlas.html#Pyro o atlas.html#Pyro/Bloom.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SERV = { R: ['🏭', 'refinería'], F: ['⛽', 'combustible'], M: ['🔧', 'reparación'], T: ['💱', 'terminal de comercio'], C: ['🏥', 'clínica'], S: ['🛒', 'tiendas'], H: ['🛏️', 'habitaciones'], K: ['📦', 'centro de carga'], A: ['🕊️', 'zona de armisticio'], P: ['🛬', 'se puede aterrizar'] };
  const servHtml = (s) => s ? `<span class="at-serv">${[...s].map((l) => SERV[l] ? `<span title="${SERV[l][1]}" aria-label="${SERV[l][1]}">${SERV[l][0]}</span>` : '').join('')}</span>` : '';
  // colores de cada cuerpo (estilo propio; [c1, c2, tipo]: 0 roca, 1 gaseoso, 3 hielo, 4 ciudad)
  const PINTA = {
    Hurston: ['#8a5a32', '#c9965a', 0], Crusader: ['#d9d2c0', '#8fb3d9', 1], ArcCorp: ['#5d5a57', '#b08a64', 4], MicroTech: ['#e8f2fb', '#9cc3e6', 3],
    'Pyro I': ['#6c6a68', '#a59d93', 0], Monox: ['#7a4a2c', '#c27a45', 0], Bloom: ['#3f6b55', '#9bbf8a', 0], 'Pyro IV': ['#5a2420', '#a0473a', 0], 'Pyro V': ['#c59b6a', '#e8cfa2', 1], Terminus: ['#4a4458', '#8f86a3', 0],
    Delamar: ['#5d5f63', '#8e8f91', 0],
  };
  const ESTRELLA = { Stanton: [1, .92, .72], Pyro: [1, .55, .25], Nyx: [.72, .85, 1] };
  const GRANDES = new Set(['Crusader', 'Pyro V']);
  const tono = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  // ---------- matrices ----------
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; o[c * 4 + f] = s; } return o; };
  const mirar = (o, a) => { const z = norm([0, 1, 2].map((i) => o[i] - a[i])), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, o), -punto(y, o), -punto(z, o), 1]; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const modelo = (p, s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, p[0], p[1], p[2], 1];

  // ---------- WebGL ----------
  const cv = $('at-lienzo'), gl = cv.getContext('webgl2', { antialias: true, alpha: true });
  const VS = `#version 300 es
  layout(location=0) in vec3 p; uniform mat4 uVP, uM; out vec3 vW, vL;
  void main(){ vL = p; vec4 w = uM * vec4(p, 1.); vW = w.xyz; gl_Position = uVP * w; }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vW, vL; uniform vec3 uC1, uC2, uLuz, uOjo; uniform float uTipo, uSem, uT, uBrillo, uHolo; out vec4 o;
  float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++){ s += a * ruido(p); p *= 2.03; a *= .5; } return s; }
  void main(){
    vec3 N = normalize(vL), q = N * 2.6 + uSem * 9.;
    if (uTipo > 1.5 && uTipo < 2.5) { float g = fbm(N * 4. + uT * .05); o = vec4(mix(uC1, vec3(1.), .25 + g * .5) * 1.4, 1.); return; } // estrella
    if (uTipo > 4.5) { o = vec4(uC1 * uBrillo, 1.); return; } // marcador plano (estaciones, Lagrange, saltos)
    if (uHolo > .5) { // 🔷 holograma: rejilla de 15°, borde brillante, relieve del ruido y líneas de barrido
      vec3 Vh = normalize(uOjo - vW), hc = vec3(.28, .86, 1.);
      float f = pow(1. - max(dot(N, Vh), 0.), 2.2), r = smoothstep(.3, .75, fbm(q));
      float la = abs(fract(asin(clamp(N.y, -1., 1.)) * 3.8197) - .5), lo = abs(fract(atan(N.z, N.x) * 3.8197) - .5);
      float rej = smoothstep(.46, .5, max(la, lo)), sc = .72 + .28 * sin(gl_FragCoord.y * 1.7 - uT * 5.);
      float bandas = uTipo > .5 && uTipo < 1.5 ? .5 + .5 * sin(N.y * 16. + fbm(q * .7) * 4.) : r;
      vec3 c = mix(hc, uC1 * 1.6 + .1, .22) * (.10 + .55 * bandas) + hc * (rej * .55 + f * 1.25);
      o = vec4(c * uBrillo * sc, clamp(.28 + f * .9 + rej * .45 + bandas * .15, 0., 1.) * sc); return;
    }
    float n = fbm(q), m = 0.;
    vec3 base;
    if (uTipo > .5 && uTipo < 1.5) { m = sin(N.y * 16. + fbm(q * .7) * 4.); base = mix(uC1, uC2, .5 + .5 * m); } // gaseoso: bandas
    else if (uTipo > 2.5 && uTipo < 3.5) { base = mix(uC2, uC1, smoothstep(.35, .7, n + abs(N.y) * .5)); } // hielo
    else base = mix(uC1, uC2, smoothstep(.3, .75, n));
    vec3 L = normalize(uLuz - vW), V = normalize(uOjo - vW), Nw = N;
    float d = max(dot(Nw, L), 0.), borde = pow(1. - max(dot(Nw, V), 0.), 3.);
    vec3 col = base * (.07 + d * 1.05) + mix(uC2, vec3(.6, .8, 1.), .5) * borde * .35 * (.3 + d);
    if (uTipo > 3.5) col += vec3(1., .75, .4) * smoothstep(.62, .7, fbm(q * 3.)) * (1. - smoothstep(0., .25, d)) * .9; // luces de ciudad en la noche
    o = vec4(col * uBrillo, 1.);
  }`;
  const VSL = `#version 300 es
  layout(location=0) in vec3 p; uniform mat4 uVP, uM; void main(){ gl_Position = uVP * uM * vec4(p, 1.); }`;
  const FSL = `#version 300 es
  precision highp float; uniform vec4 uC; out vec4 o; void main(){ o = uC; }`;
  const VSG = `#version 300 es
  layout(location=0) in vec2 p; uniform mat4 uVP; uniform vec3 uCen, uDer, uArr; uniform float uTam; out vec2 vP;
  void main(){ vP = p; gl_Position = uVP * vec4(uCen + (uDer * p.x + uArr * p.y) * uTam, 1.); }`;
  const FSG = `#version 300 es
  precision highp float; in vec2 vP; uniform vec3 uC; uniform float uA; out vec4 o; void main(){ float r = length(vP); o = vec4(uC, pow(max(0., 1. - r), 2.2) * uA); }`;
  const programa = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; return { p, u: (n) => u[n] ?? (u[n] = gl.getUniformLocation(p, n)) }; };
  let PS, PL, PG, esfera, circulo, cuadro;
  function preparar() {
    PS = programa(VS, FS); PL = programa(VSL, FSL); PG = programa(VSG, FSG);
    // esfera unitaria
    const v = [], idx = [], A = 40, B = 22;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const t = j / B * Math.PI, f = i / A * Math.PI * 2; v.push(Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    esfera = { vao: gl.createVertexArray(), n: idx.length }; gl.bindVertexArray(esfera.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    // círculo en el plano XZ
    const c = []; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2; c.push(Math.cos(a), 0, Math.sin(a)); }
    circulo = { vao: gl.createVertexArray(), n: 160 }; gl.bindVertexArray(circulo.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    cuadro = gl.createVertexArray(); gl.bindVertexArray(cuadro); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  // ---------- escena ----------
  let D = null, vista = 'Stanton', N = [], L = [], sel = null; // N = cuerpos, L = líneas (órbitas, saltos)
  // ⛏️ Minería dentro del 3D (28 de diciembre de 2026, pedido del dueño: «dejar el 3D para todo»): datos/mineria.json
  // (SCMDB) dado vuelta: cada lugar con lo que se saca ahí. Los planetas y lunas lo muestran en su ficha; cinturones,
  // puntos Lagrange genéricos, cuevas y eventos van en la ficha del sistema. «¿Dónde mino…?» busca un mineral en todo.
  let MIN = null, MINS = [], minSel = '';
  const METODO = { nave: ['🚀', 'Con nave'], roc: ['🚙', 'Con ROC'], mano: ['⛏️', 'A mano'] };
  const RAREZA = { common: 'Común', uncommon: 'Poco común', rare: 'Raro', epic: 'Épico', legendary: 'Legendario' };
  const ORDEN_R = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  const TIPO_MIN = { moon: 'Luna', planet: 'Planeta', belt: 'Cinturón', lagrange: 'Punto Lagrange', cluster: 'Asteroides', cave: 'Cueva', event: 'Evento', special: 'Especial' };
  const PADRE_MIN = { 'Yela Asteroid Belt': 'Crusader' }; // cinturones que van con su planeta
  const nmin = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const claveLugar = (l) => nmin((String(l).match(/\(([^)]+)\)$/) || [])[1] || l); // «Pyro V-a (Ignis)» → ignis
  const pctTxt = (x) => (x * 100 >= 10 ? Math.round(x * 100) : (x * 100).toFixed(1).replace('.0', '')) + ' %';
  function armarMin(m) {
    MIN = new Map(); MINS = (m.minerales || []).map((x) => ({ clave: x.clave, nombre: x.nombre, rareza: x.rareza })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    for (const x of m.minerales || []) for (const [met, l] of Object.entries(x.lugares || {})) for (const y of l) {
      const k = y.sistema + '|' + claveLugar(y.lugar);
      if (!MIN.has(k)) MIN.set(k, { sistema: y.sistema, lugar: y.lugar, tipo: y.tipo, rec: [] });
      MIN.get(k).rec.push({ clave: x.clave, nombre: x.nombre, rareza: x.rareza, met, rocas: y.rocas, pct: y.pct });
    }
    for (const l of MIN.values()) l.rec.sort((a, b) => b.rocas - a.rocas || ORDEN_R.indexOf(a.rareza) - ORDEN_R.indexOf(b.rareza));
  }
  const minDe = (sis, nombre) => MIN?.get(sis + '|' + claveLugar(nombre)) || null;
  // 🌍 la superficie del planeta o la luna en 3D (planeta3d.html: dibujo propio, lugares con su latitud y longitud del juego)
  const ver3D = (nombre) => `<p><a class="boton secundario chico" href="planeta3d.html?n=${encodeURIComponent(nombre)}">🌍 Ver la superficie en 3D</a></p>`;
  function tablaMin(l, titulo) {
    if (!l || !l.rec.length) return '';
    const marcar = (x) => x.clave === minSel ? ' class="at-min-sel"' : '';
    return `<h3>${titulo}</h3><table class="at-min"><tbody>${l.rec.map((x) => `<tr${marcar(x)}><td title="${METODO[x.met]?.[1] || ''}">${METODO[x.met]?.[0] || ''}</td><td><span class="at-rz ${esc(x.rareza)}" title="${esc(RAREZA[x.rareza] || '')}"></span><a href="mineria.html?mineral=${encodeURIComponent(x.clave)}">${esc(x.nombre)}</a></td><td class="n" title="De las rocas de aquí, cuántas lo traen">${pctTxt(x.rocas)}</td><td class="n" title="Cuánto de la roca es este mineral">${x.pct ? '~' + Math.round(x.pct) + ' %' : '—'}</td></tr>`).join('')}</tbody></table>`;
  }
  const leyendaMin = '<p class="at-leyenda">🚀 nave · 🚙 ROC · ⛏️ a mano. 1.ª cifra: de las rocas de aquí, cuántas lo traen. 2.ª: más o menos cuánto de la roca es ese mineral.</p>';
  // lugares de minería del sistema que no son un planeta ni una luna del 3D (cinturones, Lagrange, cuevas, eventos)
  function sueltosMin(sis) {
    if (!MIN) return [];
    const cuerpos = new Set(N.filter((n) => n.tipo === 'planeta' || n.tipo === 'luna').map((n) => claveLugar(n.nombre)));
    return [...MIN.values()].filter((l) => l.sistema === sis && !cuerpos.has(claveLugar(l.lugar)) && !PADRE_MIN[l.lugar]);
  }
  function dondeMino(clave) {
    const m = MINS.find((x) => x.clave === clave); if (!m || !MIN) return '';
    const l = [...MIN.values()].map((x) => ({ x, r: x.rec.filter((y) => y.clave === clave).sort((a, b) => b.rocas - a.rocas)[0] })).filter((y) => y.r).sort((a, b) => b.r.rocas - a.r.rocas);
    return `<h2>⛏️ ¿Dónde mino ${esc(m.nombre)}?</h2><p class="at-tipo">${esc(RAREZA[m.rareza] || '')} · ${l.length} ${l.length === 1 ? 'lugar' : 'lugares'}, de donde más sale a donde menos. Toca uno para ir.</p>
      <ol class="at-donde">${l.map(({ x, r: y }) => `<li><button type="button" class="at-ir" data-min-ir="${esc(x.sistema)}|${esc(x.lugar)}">${esc(x.lugar)}</button> <small>${esc(x.sistema)} · ${esc(TIPO_MIN[x.tipo] || x.tipo)}</small><span class="at-num">${METODO[y.met]?.[0] || ''} ${pctTxt(y.rocas)}</span></li>`).join('')}</ol>
      <div class="at-enlaces"><a href="mineria.html?mineral=${encodeURIComponent(clave)}">📊 Precios y refinerías de ${esc(m.nombre)}</a><button type="button" id="at-min-x">✕ Quitar el mineral</button></div>`;
  }
  const cam = { t: [0, 0, 0], d: 80, gir: .6, alt: .55, meta: null };
  function armar(nombre) {
    N = []; L = []; sel = null;
    if (nombre === 'galaxia') {
      const P = { Stanton: [0, 0, 0], Pyro: [46, 0, -18], Nyx: [22, 0, 34] };
      for (const s of D.sistemas) N.push({ tipo: 'estrella', nombre: s.nombre, pos: P[s.nombre] || [0, 0, 0], r: 3.2, col: ESTRELLA[s.nombre] || [1, 1, 1], sis: s, galaxia: true });
      const hecho = new Set();
      for (const s of D.sistemas) for (const j of s.saltos) { const k = [s.nombre, j.a].sort().join('|'); if (hecho.has(k) || !P[j.a]) continue; hecho.add(k); L.push({ tipo: 'recta', a: P[s.nombre], b: P[j.a], col: [1, .82, .45, .55] }); }
      Object.assign(cam, { t: [22, 0, 6], d: 95, gir: .5, alt: .75 }); return;
    }
    const s = D.sistemas.find((x) => x.nombre === nombre); if (!s) return;
    N.push({ tipo: 'estrella', nombre: s.nombre, pos: [0, 0, 0], r: 4, col: ESTRELLA[s.nombre] || [1, 1, 1], sis: s });
    const pl = s.planetas.slice().sort((a, b) => (a.orden || 9) - (b.orden || 9));
    let Rmax = 14;
    pl.forEach((p, k) => {
      const R = 16 + k * 10, th = (k * 2.35 + tono(s.nombre) * 6.28) % (Math.PI * 2), pos = [R * Math.cos(th), 0, R * Math.sin(th)];
      if (s.nombre === 'Nyx' && !p.orden) { /* Delamar está en el cinturón Glaciem: va sobre el anillo */ }
      Rmax = Math.max(Rmax, R);
      const pin = PINTA[p.nombre] || ['#6d6f73', '#a3a5a8', 0], r = GRANDES.has(p.nombre) ? 2.4 : p.lunas.length ? 1.5 : 1.15;
      const P = { tipo: 'planeta', nombre: p.nombre, pos, r, c1: hex(pin[0]), c2: hex(pin[1]), forma: pin[2], d: p, sis: s, R, th };
      N.push(P); L.push({ tipo: 'orbita', c: [0, 0, 0], r: R, col: [.55, .7, .9, .28] });
      p.lunas.forEach((m, i) => {
        const rr = r + 1.6 + i * .85, a = i * 2.2 + .6, mp = [pos[0] + rr * Math.cos(a), Math.sin(a * 1.7) * .4, pos[2] + rr * Math.sin(a)], t = tono(m.nombre);
        const M = { tipo: 'luna', nombre: m.nombre, pos: mp, r: .38, c1: [.38 + t * .2, .36 + t * .15, .34 + t * .1], c2: [.62 + t * .2, .6 + t * .2, .58 + t * .15], forma: m.nombre === 'Euterpe' || m.nombre === 'Calliope' || m.nombre === 'Clio' ? 3 : 0, d: m, padre: P, sis: s };
        N.push(M); L.push({ tipo: 'orbita', c: pos, r: rr, col: [.55, .7, .9, .14], de: P });
        m.estaciones.forEach((e, j) => N.push({ tipo: 'estacion', nombre: e.nombre, pos: [mp[0] + .7, mp[1] + .5 + j * .4, mp[2]], r: .16, col: [.45, .9, 1], d: e, padre: M, sis: s }));
      });
      // puntos Lagrange (L1 adentro, L2 afuera, L3 enfrente, L4 +60°, L5 −60°)
      const LP = { 1: [R - 4.2, th], 2: [R + 4.2, th], 3: [R, th + Math.PI], 4: [R, th + Math.PI / 3], 5: [R, th - Math.PI / 3] };
      const enL = {}; for (const e of p.estaciones) if (e.L) (enL[e.L] ||= []).push(e);
      for (const n of new Set([...p.lagrange, ...Object.keys(enL).map(Number)])) {
        const [rr, a] = LP[n], lp = [rr * Math.cos(a), 0, rr * Math.sin(a)], est = enL[n] || [];
        const Lx = { tipo: 'lagrange', nombre: `${p.nombre} L${n}`, pos: lp, r: .3, col: est.length ? [.4, .85, 1] : [.42, .48, .56], d: { n, est }, padre: P, sis: s };
        N.push(Lx);
        est.forEach((e, j) => N.push({ tipo: 'estacion', nombre: e.nombre, pos: [lp[0], .55 + j * .5, lp[2]], r: .18, col: [.45, .9, 1], d: e, padre: Lx, planeta: P, sis: s }));
      }
      p.estaciones.filter((e) => !e.L).forEach((e, j) => N.push({ tipo: 'estacion', nombre: e.nombre, pos: [pos[0] + (r + .9) * Math.cos(th + 1.9 + j * .9), r * .7, pos[2] + (r + .9) * Math.sin(th + 1.9 + j * .9)], r: .2, col: [.45, .9, 1], d: e, padre: P, sis: s }));
      p.ciudades.forEach((c) => { P.ciudad = (P.ciudad ? P.ciudad + ', ' : '') + c.nombre; });
    });
    // cinturón (Nyx: Glaciem) y lugares sin órbita conocida
    const cint = s.otros.filter((o) => o.cinturon), sueltos = s.otros.filter((o) => !o.cinturon);
    if (cint.length) {
      const R = Rmax + 8; L.push({ tipo: 'orbita', c: [0, 0, 0], r: R, col: [.7, .75, .8, .35], punteado: true });
      cint.forEach((e, i) => N.push({ tipo: 'estacion', nombre: e.nombre, pos: [R * Math.cos(i * 1.4 + .3), .3, R * Math.sin(i * 1.4 + .3)], r: .24, col: [.45, .9, 1], d: e, cinturon: true, sis: s }));
      Rmax = R;
    }
    sueltos.forEach((e, i) => N.push({ tipo: 'estacion', nombre: e.nombre, pos: [(Rmax + 6) * Math.cos(-2.2 - i * .7), 2.5 + i * 1.2, (Rmax + 6) * Math.sin(-2.2 - i * .7)], r: .24, col: [.95, .7, 1], d: e, suelto: true, sis: s }));
    // saltos a otros sistemas, en el borde
    const DIR = { Stanton: { Pyro: -.35, Nyx: .7 }, Pyro: { Stanton: 2.8, Nyx: 1.7 }, Nyx: { Stanton: -2.1, Pyro: -1.2 } };
    s.saltos.forEach((j, i) => { const a = DIR[s.nombre]?.[j.a] ?? i * 2.4, R = Rmax + 12; N.push({ tipo: 'salto', nombre: `Salto a ${j.a}`, pos: [R * Math.cos(a), 0, R * Math.sin(a)], r: .55, col: [1, .78, .35], d: j, sis: s }); });
    Object.assign(cam, { t: [0, 0, 0], d: (Rmax + 14) * 2.45, gir: .6, alt: .62 });
  }

  // ---------- dibujo ----------
  let VP = null, OJO = [0, 0, 0], pedido = 0, t0 = performance.now();
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(dibujar); };
  // 🔷 modo holograma (de fábrica): se recuerda en el navegador
  let holo = (() => { try { return localStorage.getItem('atlas-holo') !== '0'; } catch { return true; } })();
  const cian = (c) => holo ? [c[0] * .25 + .2, c[1] * .25 + .66, c[2] * .25 + .78, Math.min(1, c[3] * 1.25)] : c;
  function ponerHolo(si) {
    holo = si; try { localStorage.setItem('atlas-holo', si ? '1' : '0'); } catch { /* sin guardar */ }
    $('at-escena').classList.toggle('holo', si);
    const b = $('at-holo'); if (b) { b.setAttribute('aria-pressed', String(si)); b.textContent = si ? '🔷 Holograma' : '🪐 Realista'; }
    pedir();
  }
  function dibujar(ts) {
    pedido = 0; if (!gl || !PS) return;
    const e = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.round(w * e) || cv.height !== Math.round(h * e)) { cv.width = Math.round(w * e); cv.height = Math.round(h * e); }
    let sigue = false;
    if (cam.meta) { const k = .14; for (const x of ['d', 'gir', 'alt']) cam[x] += (cam.meta[x] - cam[x]) * k; cam.t = cam.t.map((v, i) => v + (cam.meta.t[i] - v) * k); if (Math.abs(cam.meta.d - cam.d) > .05 || Math.hypot(...cam.t.map((v, i) => v - cam.meta.t[i])) > .02) sigue = true; else cam.meta = null; }
    const ojo = [cam.t[0] + Math.cos(cam.alt) * Math.cos(cam.gir) * cam.d, cam.t[1] + Math.sin(cam.alt) * cam.d, cam.t[2] + Math.cos(cam.alt) * Math.sin(cam.gir) * cam.d]; OJO = ojo;
    const V = mirar(ojo, cam.t); VP = por(persp(45 * Math.PI / 180, cv.width / cv.height, .1, 2000), V);
    const der = [V[0], V[4], V[8]], arr = [V[1], V[5], V[9]], T = (ts - t0) / 1000;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); if (holo) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); } else gl.disable(gl.BLEND);
    // cuerpos
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u('uVP'), false, VP); gl.uniform3fv(PS.u('uOjo'), ojo); gl.uniform1f(PS.u('uHolo'), holo ? 1 : 0); gl.uniform1f(PS.u('uT'), quieto ? 0 : T); gl.bindVertexArray(esfera.vao);
    const foco = sel && (sel.tipo === 'planeta' ? sel : sel.padre?.tipo === 'planeta' ? sel.padre : sel.planeta || sel.padre?.padre);
    for (const n of N) {
      const atenuado = foco && n.tipo !== 'estrella' && n.tipo !== 'planeta' && n.tipo !== 'salto' && n.padre !== foco && n.planeta !== foco && n.padre?.padre !== foco && n !== sel;
      gl.uniformMatrix4fv(PS.u('uM'), false, modelo(n.pos, n.r * (n === sel ? 1.25 : 1)));
      gl.uniform3fv(PS.u('uLuz'), n.galaxia ? n.pos : [0, 0, 0]); gl.uniform1f(PS.u('uSem'), tono(n.nombre)); gl.uniform1f(PS.u('uBrillo'), atenuado ? .45 : 1);
      if (n.tipo === 'estrella') { gl.uniform1f(PS.u('uTipo'), 2); gl.uniform3fv(PS.u('uC1'), n.col); }
      else if (n.tipo === 'planeta' || n.tipo === 'luna') { gl.uniform1f(PS.u('uTipo'), n.forma); gl.uniform3fv(PS.u('uC1'), n.c1); gl.uniform3fv(PS.u('uC2'), n.c2); }
      else { gl.uniform1f(PS.u('uTipo'), 5); gl.uniform3fv(PS.u('uC1'), n === sel ? [1, .6, .2] : n.col); }
      gl.drawElements(gl.TRIANGLES, esfera.n, gl.UNSIGNED_SHORT, 0);
    }
    // líneas
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(PL.p); gl.uniformMatrix4fv(PL.u('uVP'), false, VP);
    for (const l of L) {
      if (l.tipo === 'orbita') { gl.bindVertexArray(circulo.vao); gl.uniformMatrix4fv(PL.u('uM'), false, modelo(l.c, l.r)); gl.uniform4fv(PL.u('uC'), cian(l.de && foco && l.de !== foco ? [l.col[0], l.col[1], l.col[2], l.col[3] * .4] : l.col)); gl.drawArrays(l.punteado ? gl.POINTS : gl.LINE_LOOP, 0, circulo.n); }
      else { const b = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...l.a, ...l.b]), gl.STREAM_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(PL.u('uM'), false, modelo([0, 0, 0], 1)); gl.uniform4fv(PL.u('uC'), cian(l.col)); gl.drawArrays(gl.LINES, 0, 2); gl.deleteBuffer(b); gl.deleteVertexArray(va); }
    }
    // brillo de las estrellas y los saltos
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.useProgram(PG.p); gl.uniformMatrix4fv(PG.u('uVP'), false, VP); gl.uniform3fv(PG.u('uDer'), der); gl.uniform3fv(PG.u('uArr'), arr); gl.bindVertexArray(cuadro);
    for (const n of N) if (n.tipo === 'estrella' || n.tipo === 'salto') { gl.uniform3fv(PG.u('uCen'), n.pos); gl.uniform1f(PG.u('uTam'), n.r * (n.tipo === 'salto' ? 4 : 3.4) * (quieto ? 1 : 1 + Math.sin(T * 1.3) * .04)); gl.uniform3fv(PG.u('uC'), n.col); gl.uniform1f(PG.u('uA'), n.tipo === 'salto' ? .7 : .85); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.depthMask(true);
    etiquetas(foco);
    if (sigue || !quieto) pedir();
  }
  // posición en pantalla (px) de un punto
  const enPantalla = (p) => { const m = VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0) return null; return [(x / w * .5 + .5) * cv.clientWidth, (1 - (y / w * .5 + .5)) * cv.clientHeight, w]; };
  const capa = $('at-etiquetas'); let etiq = new Map();
  function etiquetas(foco) {
    const usadas = new Set();
    for (const n of N) {
      const mostrar = n.tipo === 'estrella' || n.tipo === 'planeta' || n.tipo === 'salto' || n === sel || (foco && (n.padre === foco || n.planeta === foco || n.padre?.padre === foco)) || n.suelto || n.cinturon;
      if (!mostrar) continue;
      const s = enPantalla(n.pos); if (!s) continue;
      let el = etiq.get(n); if (!el) { el = document.createElement('span'); capa.append(el); etiq.set(n, el); }
      const texto = n.tipo === 'lagrange' ? `L${n.d.n}` : n.tipo === 'estacion' ? n.nombre.replace(/ Station$/, '').replace(/^(HUR|CRU|ARC|MIC)-L\d /, '') : n.nombre;
      if (el.textContent !== texto) el.textContent = texto;
      el.className = 'at-et ' + ({ planeta: 'p', estacion: 'e', salto: 'j', estrella: 's' }[n.tipo] || '') + (n === sel ? ' sel' : '');
      const rad = n.r / s[2] * cv.clientHeight * 1.2;
      el.style.left = s[0] + 'px'; el.style.top = (s[1] + Math.max(6, rad)) + 'px'; usadas.add(n);
    }
    for (const [n, el] of etiq) if (!usadas.has(n)) { el.remove(); etiq.delete(n); }
  }

  // ---------- ficha ----------
  const PELIGRO = { 'Checkmate Station': 'hangar.html#rutas-compboards', Orbituary: 'hangar.html#rutas-compboards', 'Ruin Station': 'hangar.html#rutas-compboards', 'PYAM-SUPVISR-3-4': 'hangar.html#rutas-compboards', 'PYAM-SUPVISR-3-5': 'hangar.html#rutas-compboards' };
  const nombreMin = (n) => n === 'MicroTech' ? 'microTech' : n;
  const lista = (titulo, items) => items.length ? `<h3>${titulo}</h3><ul>${items.join('')}</ul>` : '';
  const boton = (n) => `<button type="button" class="at-ir" data-ir="${esc(n.nombre)}">${esc(n.nombre)}</button>`;
  const hijos = (de) => N.filter((x) => x.padre === de);
  function ficha() {
    const f = $('at-ficha'), n = sel;
    if (!n) {
      if (vista === 'galaxia') { f.innerHTML = `<h2>🌌 Los tres sistemas</h2><p class="at-tipo">Stanton, Pyro y Nyx, unidos por puertas de salto.</p><ul>${D.sistemas.map((s) => `<li><button type="button" class="at-ir" data-sis-ir="${esc(s.nombre)}">${esc(s.nombre)}</button> · ${s.planetas.length} ${s.planetas.length === 1 ? 'planeta' : 'planetas'}, saltos a ${s.saltos.map((j) => esc(j.a)).join(' y ')}</li>`).join('')}</ul><p class="at-leyenda">Toca una estrella para entrar a su sistema.</p>`; return; }
      const s = D.sistemas.find((x) => x.nombre === vista);
      const est = s.planetas.reduce((a, p) => a + p.estaciones.length + p.lunas.reduce((b, m) => b + m.estaciones.length, 0), 0) + s.otros.length;
      f.innerHTML = `<h2>${vista === 'Pyro' ? '🔥' : vista === 'Nyx' ? '❄️' : '☀️'} ${esc(vista)}</h2><p class="at-tipo">${esc([s.faccion || s.planetas.find((p) => p.faccion)?.faccion, s.jurisdiccion].filter(Boolean).join(' · ') || 'Facción: sin dato en UEX')}</p>
        <ul><li>${s.planetas.length} ${s.planetas.length === 1 ? 'planeta' : 'planetas'} y ${s.planetas.reduce((a, p) => a + p.lunas.length, 0)} lunas</li><li>${est} estaciones</li><li>Saltos a ${s.saltos.map((j) => esc(j.a)).join(' y ')}</li></ul>
        <p class="at-leyenda">Toca un planeta, una luna o un punto para ver qué hay. Servicios: ${Object.values(SERV).map(([i, t]) => `${i} ${t}`).join(' · ')}.</p>
        ${(() => { const l = sueltosMin(vista); return l.length ? `<h3>⛏️ Minería fuera de los planetas</h3>${l.map((x) => `<details class="at-sueltos"><summary>${esc(x.lugar)} <small>${esc(TIPO_MIN[x.tipo] || x.tipo)} · ${x.rec.length}</small></summary>${tablaMin(x, '')}</details>`).join('')}${leyendaMin}` : ''; })()}
        <div class="at-enlaces"><a href="abastecimiento.html">⛽ Abastecimiento</a><a href="mineria.html">⛏️ Minería y refinerías</a></div>`;
      if (minSel) f.innerHTML = dondeMino(minSel) + '<hr class="at-sep">' + f.innerHTML;
      return;
    }
    let h = '';
    if (n.tipo === 'estrella') { sel = null; return ficha(); }
    if (n.tipo === 'planeta') {
      const p = n.d, est = hijos(n).filter((x) => x.tipo === 'estacion'), lag = hijos(n).filter((x) => x.tipo === 'lagrange');
      h = `<h2>🪐 ${esc(p.nombre)}</h2><p class="at-tipo">${esc(p.origen || '')}${p.faccion ? ' · ' + esc(p.faccion) : ''}</p>${ver3D(p.nombre)}
        ${p.ciudades.length ? lista('🏙️ Ciudad', p.ciudades.map((c) => `<li>${esc(c.nombre)}${servHtml(c.serv)}</li>`)) : ''}
        ${lista(`🌑 Lunas (${p.lunas.length})`, hijos(n).filter((x) => x.tipo === 'luna').map((m) => `<li>${boton(m)}${m.d.puestos ? ` · ${m.d.puestos} puestos` : ''}</li>`))}
        ${lista('🛰️ En órbita', est.map((e) => `<li>${boton(e)}${servHtml(e.d.serv)}</li>`))}
        ${lista('📍 Puntos Lagrange', lag.map((x) => `<li>${boton(x)}${x.d.est.length ? ' · ' + x.d.est.map((e) => esc(e.nombre)).join(', ') : ' · sin estación'}</li>`))}
        <p class="at-leyenda">${p.puestos} puestos y ${p.poi} lugares de interés en el planeta (según UEX).</p>
        ${tablaMin(minDe(vista, p.nombre), '⛏️ Qué se mina aquí')}
        ${Object.entries(PADRE_MIN).filter(([, pl]) => nmin(pl) === nmin(p.nombre)).map(([c]) => tablaMin(minDe(vista, c), '☄️ ' + esc(c))).join('')}
        ${minDe(vista, p.nombre) ? leyendaMin : MIN ? '<p class="at-leyenda">⛏️ Sin registros de minería en el planeta.</p>' : ''}`;
    } else if (n.tipo === 'luna') {
      const m = n.d;
      h = `<h2>🌑 ${esc(m.nombre)}</h2><p class="at-tipo">Luna de ${boton(n.padre)}</p>${ver3D(m.nombre)}
        ${lista('🛰️ En órbita', hijos(n).map((e) => `<li>${boton(e)}${servHtml(e.d.serv)}</li>`))}
        <p class="at-leyenda">${m.puestos} puestos y ${m.poi} lugares de interés (según UEX).</p>
        ${tablaMin(minDe(vista, m.nombre), '⛏️ Qué se mina aquí')}${minDe(vista, m.nombre) ? leyendaMin : MIN ? '<p class="at-leyenda">⛏️ Sin registros de minería en esta luna.</p>' : ''}`;
    } else if (n.tipo === 'lagrange') {
      h = `<h2>📍 ${esc(n.nombre)}</h2><p class="at-tipo">Punto Lagrange ${n.d.n} de ${boton(n.padre)}: ${['', 'entre el planeta y la estrella', 'por fuera del planeta', 'al otro lado de la estrella', '60° por delante en la órbita', '60° por detrás en la órbita'][n.d.n]}.</p>
        ${n.d.est.length ? lista('🛰️ Estaciones', hijos(n).map((e) => `<li>${boton(e)}${servHtml(e.d.serv)}</li>`)) : '<p>Sin estación (puede haber asteroides o eventos).</p>'}`;
    } else if (n.tipo === 'estacion') {
      const e = n.d, donde = n.padre ? (n.padre.tipo === 'lagrange' ? `en ${boton(n.padre)}` : `en órbita de ${boton(n.padre)}`) : n.cinturon ? 'en el cinturón de asteroides' : 'lugar sin órbita conocida en los datos';
      h = `<h2>🛰️ ${esc(e.nombre)}</h2><p class="at-tipo">${donde}</p><p><a class="boton secundario chico" href="planeta3d.html?n=${encodeURIComponent(e.nombre)}">🏗️ Ver la estación en 3D</a></p>
        ${e.serv ? lista('Servicios', [...e.serv].filter((l) => SERV[l]).map((l) => `<li>${SERV[l][0]} ${SERV[l][1]}</li>`)) : '<p>UEX no registra servicios aquí.</p>'}
        <div class="at-enlaces">${PELIGRO[e.nombre] ? `<a href="${PELIGRO[e.nombre]}">⚔️ Zona disputada: rutas y mapas</a>` : ''}${/Wikelo/.test(e.nombre) ? '<a href="wikelo.html">🦎 Tratos de Wikelo</a>' : ''}${/R/.test(e.serv) ? '<a href="mineria.html">🏭 Refinar</a>' : ''}</div>`;
    } else if (n.tipo === 'salto') {
      h = `<h2>🌀 ${esc(n.d.nombre)}</h2><p class="at-tipo">Puerta de salto hacia <b>${esc(n.d.a)}</b>.</p>${n.d.serv ? lista('Servicios en la estación de la puerta', [...n.d.serv].filter((l) => SERV[l]).map((l) => `<li>${SERV[l][0]} ${SERV[l][1]}</li>`)) : ''}
        <div class="at-enlaces"><button type="button" class="at-ir at-saltar" data-saltar="${esc(n.d.a)}">🌀 Atravesar el salto a ${esc(n.d.a)}</button></div><p class="nota">También puedes tocar otra vez la puerta en el mapa.</p>`;
    }
    f.innerHTML = (minSel ? `<p class="at-minchip">⛏️ Buscando <b>${esc(MINS.find((x) => x.clave === minSel)?.nombre || '')}</b> · <button type="button" class="at-ir" data-min-lista="1">ver la lista</button></p>` : '') + h;
  }
  function elegir(n, mover = true) {
    sel = n; ficha();
    if (mover && n) {
      const lejos = { planeta: n.r * 9 + 10, luna: 9, lagrange: 12, estacion: 7, salto: 18, estrella: cam.d }[n.tipo] || 20;
      cam.meta = { t: n.pos.slice(), d: lejos, gir: cam.gir, alt: Math.max(.35, cam.alt) };
      if (quieto) { Object.assign(cam, cam.meta); cam.meta = null; }
    }
    const h = vista + (n && n.tipo !== 'estrella' ? '/' + n.nombre : ''); if (location.hash.slice(1) !== encodeURIComponent(h).replace(/%2F/g, '/')) history.replaceState(null, '', '#' + encodeURIComponent(h).replace(/%2F/g, '/'));
    pedir();
  }
  function abrirSistema(nombre, lugar) {
    vista = nombre; try { localStorage.setItem('atlas-sis', nombre); } catch { /* sin guardar */ }
    document.querySelectorAll('[data-sis]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sis === nombre)));
    armar(nombre); cam.meta = null; arbol();
    const n = lugar && N.find((x) => x.nombre === lugar);
    if (n) elegir(n); else { sel = null; ficha(); history.replaceState(null, '', '#' + encodeURIComponent(nombre)); }
    pedir();
  }
  // 🌀 Atravesar una puerta de salto: el agujero te traga, cruzas el túnel y sales por la puerta del otro lado.
  // Dibujo propio en un canvas encima de la escena (anillos que giran, estrellas que se estiran y un destello). Con
  // «reducir movimiento» solo se funde a negro y vuelve.
  let saltando = false;
  function saltar(destino) {
    if (saltando || !D.sistemas.some((x) => x.nombre === destino)) return;
    const origen = vista, esc2 = $('at-escena'), c = document.createElement('canvas'); saltando = true;
    c.className = 'at-tunel'; c.setAttribute('aria-hidden', 'true'); esc2.appendChild(c);
    const aviso = document.createElement('p'); aviso.className = 'at-tunel-txt'; aviso.textContent = `🌀 Cruzando a ${destino}…`; esc2.appendChild(aviso);
    const R = esc2.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = R.width * dpr; c.height = R.height * dpr;
    const g = c.getContext('2d'), W = c.width, H = c.height, cx = W / 2, cy = H / 2, M = Math.hypot(W, H) / 2;
    const ET = quieto ? .7 : 2.8, CAMBIO = quieto ? .35 : 1.35, est = Array.from({ length: 220 }, () => ({ a: Math.random() * 6.283, z: Math.random(), v: .4 + Math.random() * .8 }));
    const col = (a) => `rgba(255,${150 + Math.round(60 * Math.sin(a))},${60 + Math.round(120 * (1 - Math.cos(a)) / 2)},`;
    let t0 = 0, cambiado = false;
    const paso = (ms) => {
      if (!t0) t0 = ms; const t = (ms - t0) / 1000;
      if (!cambiado && t >= CAMBIO) { cambiado = true; abrirSistema(destino, `Salto a ${origen}`); }
      g.clearRect(0, 0, W, H);
      if (quieto) { g.fillStyle = `rgba(0,0,0,${Math.sin(Math.min(1, t / ET) * Math.PI)})`; g.fillRect(0, 0, W, H); }
      else {
        const entra = Math.min(1, t / 1.1), sale = Math.max(0, (t - 1.9) / .9);
        // oscuridad que te rodea (te traga) y se abre al salir
        g.fillStyle = `rgba(2,3,8,${Math.min(.97, entra * 1.2) * (1 - sale)})`; g.fillRect(0, 0, W, H);
        // anillos del agujero en espiral
        const gir = t * (2 + 6 * entra);
        for (let i = 0; i < 26; i++) {
          const k = ((i / 26 + t * (.35 + entra * .9)) % 1), r = M * Math.pow(k, 1.8) * (1.2 - .2 * entra);
          g.beginPath(); g.ellipse(cx, cy, r, r * (.82 + .18 * entra), gir + i * .5, 0, Math.PI * 1.6);
          g.strokeStyle = col(i * .7 + t * 2) + (.15 + .55 * k) * (1 - sale) + ')'; g.lineWidth = (1 + 6 * k) * dpr; g.stroke();
        }
        // estrellas que se estiran hacia ti en el túnel
        if (t > .5) for (const s of est) {
          s.z += s.v * .018 * (1 + 4 * entra); if (s.z > 1) s.z -= 1;
          const r1 = M * Math.pow(s.z, 2.2), r2 = M * Math.pow(Math.min(1, s.z + .05 + .1 * entra), 2.2), a = s.a + gir * .15;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
          g.strokeStyle = `rgba(200,235,255,${.75 * (1 - sale)})`; g.lineWidth = 1.4 * dpr; g.stroke();
        }
        // el corazón brillante y el destello al salir por la otra puerta
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, M * (.18 + .25 * entra));
        gr.addColorStop(0, `rgba(255,240,210,${.9 * (1 - sale)})`); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const fl = Math.max(0, 1 - Math.abs(t - 1.95) / .28); if (fl) { g.fillStyle = `rgba(255,250,240,${fl})`; g.fillRect(0, 0, W, H); }
      }
      if (t < ET) requestAnimationFrame(paso); else { c.remove(); aviso.remove(); saltando = false; }
    };
    requestAnimationFrame(paso);
  }
  function arbol() {
    const a = $('at-arbol');
    if (vista === 'galaxia') { a.innerHTML = D.sistemas.map((s) => `<section><h4><button type="button" data-sis-ir="${esc(s.nombre)}">${esc(s.nombre)}</button></h4><ul>${s.planetas.map((p) => `<li>${esc(p.nombre)}</li>`).join('')}</ul></section>`).join(''); return; }
    a.innerHTML = N.filter((n) => n.tipo === 'planeta').map((p) => `<section><h4>${boton(p)}</h4><ul>
      ${hijos(p).filter((x) => x.tipo === 'luna').map((m) => `<li>🌑 ${boton(m)}</li>`).join('')}
      ${N.filter((x) => x.tipo === 'estacion' && (x.padre === p || x.planeta === p || x.padre?.padre === p)).map((e) => `<li>🛰️ ${boton(e)}</li>`).join('')}</ul></section>`).join('')
      + (N.some((n) => n.suelto || n.cinturon) ? `<section><h4>Otros lugares</h4><ul>${N.filter((n) => n.suelto || n.cinturon).map((e) => `<li>🛰️ ${boton(e)}</li>`).join('')}</ul></section>` : '')
      + `<section><h4>Saltos</h4><ul>${N.filter((n) => n.tipo === 'salto').map((j) => `<li>🌀 ${boton(j)}</li>`).join('')}</ul></section>`;
  }

  // ---------- minería: buscador e ir a un lugar ----------
  const buscarNodo = (lugar) => { const k = claveLugar(lugar); return N.find((x) => (x.tipo === 'planeta' || x.tipo === 'luna') && claveLugar(x.nombre) === k) || N.find((x) => x.tipo === 'planeta' && nmin(PADRE_MIN[lugar]) === nmin(x.nombre)); };
  function irMin(sis, lugar) {
    if (sis !== vista) abrirSistema(sis);
    const n = buscarNodo(lugar);
    if (n) { elegir(n); return; }
    sel = null; ficha(); // cinturón, Lagrange, cueva o evento: se abre su detalle en la ficha del sistema
    const d = [...document.querySelectorAll('#at-ficha .at-sueltos')].find((x) => x.querySelector('summary')?.textContent.startsWith(lugar));
    if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); }
  }
  function listaMin() {
    const dl = $('at-mins'); if (dl) dl.innerHTML = MINS.map((m) => `<option value="${esc(m.nombre)}">`).join('');
    const i = $('at-buscar'); if (!i) return;
    const ver = () => { const m = MINS.find((x) => nmin(x.nombre) === nmin(i.value)); if (!m || m.clave === minSel) return; minSel = m.clave; sel = null; ficha(); $('at-ficha').scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' }); };
    i.addEventListener('change', ver); i.addEventListener('input', () => { if (MINS.some((x) => nmin(x.nombre) === nmin(i.value))) ver(); });
  }

  // ---------- controles ----------
  const toques = new Map(); let pell = 0, movido = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); toques.set(e.pointerId, [e.clientX, e.clientY]); movido = 0; });
  cv.addEventListener('pointermove', (e) => {
    const a = toques.get(e.pointerId); if (!a) return; toques.set(e.pointerId, [e.clientX, e.clientY]);
    if (toques.size === 2) { const [p1, p2] = [...toques.values()], d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); if (pell) zoom(pell / d); pell = d; movido = 99; return; }
    const dx = e.clientX - a[0], dy = e.clientY - a[1]; movido += Math.abs(dx) + Math.abs(dy);
    cam.meta = null; cam.gir += dx * .006; cam.alt = Math.max(.08, Math.min(1.5, cam.alt + dy * .005)); pedir();
  });
  const soltar = (e) => {
    const era = toques.has(e.pointerId) && toques.size === 1; toques.delete(e.pointerId); pell = 0;
    if (era && movido < 6 && e.type === 'pointerup') { // tocar = elegir lo más cercano en pantalla
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let mej = null, md = 1e9;
      for (const n of N) { const s = enPantalla(n.pos); if (!s) continue; const rad = Math.max(14, n.r / s[2] * cv.clientHeight * 1.25), d = Math.hypot(s[0] - x, s[1] - y); if (d < rad && d + s[2] * .02 < md) { md = d + s[2] * .02; mej = n; } }
      if (mej) { if (mej.tipo === 'estrella' && mej.galaxia) abrirSistema(mej.nombre); else if (mej.tipo === 'salto' && sel === mej) saltar(mej.d.a); else elegir(mej); }
    }
  };
  cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
  const zoom = (k) => { const m = cam.meta || cam; const d = Math.max(4, Math.min(400, (cam.meta ? cam.meta.d : cam.d) * k)); if (cam.meta) cam.meta.d = d; else cam.d = d; pedir(); };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  cv.addEventListener('dblclick', () => abrirSistema(vista));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !b.isConnected) return;
    if (b.dataset.minIr) { const [si, lu] = b.dataset.minIr.split('|'); irMin(si, lu); return; }
    if (b.dataset.minLista) { sel = null; ficha(); return; }
    if (b.id === 'at-min-x') { minSel = ''; const i = $('at-buscar'); if (i) i.value = ''; ficha(); return; }
    if (b.dataset.sis) abrirSistema(b.dataset.sis);
    else if (b.dataset.saltar) saltar(b.dataset.saltar);
    else if (b.dataset.sisIr) abrirSistema(b.dataset.sisIr);
    else if (b.dataset.ir) { const n = N.find((x) => x.nombre === b.dataset.ir); if (n) { elegir(n); $('at-escena').scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' }); } }
    else if (b.dataset.zoom) zoom(Number(b.dataset.zoom));
    else if (b.id === 'at-volver') abrirSistema(vista);
    else if (b.id === 'at-holo') ponerHolo(!holo);
  });
  new ResizeObserver(pedir).observe(cv);
  addEventListener('hashchange', () => { if (!D) return; const [s, lugar] = decodeURIComponent(location.hash.slice(1)).split('/'); if (s && s !== vista) abrirSistema(s, lugar); else if (lugar && lugar !== sel?.nombre) { const n = N.find((x) => x.nombre === lugar); if (n) elegir(n); } });

  // ---------- inicio ----------
  (async () => {
    if (!gl) { $('at-ficha').innerHTML = '<p>⚠️ Tu navegador no tiene WebGL2: abajo está la lista de todo.</p>'; }
    const minP = (window.Ignis?.datos ? Ignis.datos('mineria') : fetch('datos/mineria.json').then((r) => r.json())).then(armarMin).catch(() => { MIN = null; });
    try { D = await (window.Ignis?.datos ? Ignis.datos('atlas') : fetch('datos/atlas.json').then((r) => r.json())); }
    catch (e) { $('at-ficha').innerHTML = `<p>❌ No pude cargar el atlas (${esc(e.message)}).</p>`; return; }
    $('at-fecha').textContent = 'actualizado ' + D.fecha;
    if (gl) preparar();
    ponerHolo(holo);
    await minP; listaMin();
    let [s, lugar] = decodeURIComponent(location.hash.slice(1)).split('/');
    const q = new URLSearchParams(location.search); // enlaces viejos del explorador: ?sistema=&lugar=&mineral=
    if (q.get('mineral') && MINS.some((x) => x.clave === q.get('mineral'))) minSel = q.get('mineral');
    if (!s && q.get('sistema')) { s = q.get('sistema'); const n = q.get('lugar'); if (n) lugar = n; }
    const guardado = (() => { try { return localStorage.getItem('atlas-sis'); } catch { return null; } })();
    const sis0 = ['galaxia', ...D.sistemas.map((x) => x.nombre)].includes(s) ? s : guardado || 'Stanton';
    if (lugar && !N.length) armar(sis0);
    abrirSistema(sis0, lugar && (N.find((x) => x.nombre === lugar) ? lugar : buscarNodo(lugar)?.nombre));
    if (minSel) { const i = $('at-buscar'); if (i) i.value = MINS.find((x) => x.clave === minSel)?.nombre || ''; }
  })();
})();
