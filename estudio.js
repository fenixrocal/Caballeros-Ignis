// 🛡️ Estudio Ignis (26 de diciembre de 2026, idea del dueño + paquete de Codex → A6): el Caballero Ignis en 3D, armado aquí
// con código, pieza por pieza. Diseño propio de la Orden: verde oliva y negro, latón, faldón burdeos con el fénix y el visor de
// tres líneas ámbar. No sale de imágenes de IA, capturas ni modelos de ningún juego. Usa el motor de solr3d.js (se carga antes).
// Medidas: 1 unidad ≈ 4,5 cm (el Caballero mide ~41 unidades = 1,85 m). x derecha, y arriba, z hacia ti.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  if (!window.Ignis3D) { $('es-escena').innerHTML = '<p class="nota">Tu navegador no pudo abrir el 3D.</p>'; return; }
  const { I, M, T, RX, RY, RZ, ARRIBA, rad, caja, redondear, aZ, pila, bloque, torno, mat } = Ignis3D.kit;
  const { NEGRO, HONDO, METAL } = mat;
  // materiales: r, g, b, aspereza, metal, luz
  const TRAJE = [.032, .034, .036, .85, 0, 0], OLIVA = [.105, .118, .058, .55, 0, 0], OLIVA2 = [.072, .082, .040, .6, 0, 0], CARBON = [.020, .022, .024, .5, 0, 0];
  const LATON = [.62, .42, .14, .28, .85, 0], LATON2 = [.40, .26, .08, .34, .8, 0], BURDEOS = [.15, .012, .022, .85, 0, 0];
  const AMBAR = [1, .55, .06, .3, 0, 2.2], ORO = [.85, .58, .14, .25, .9, .15];

  // ---------- formas ----------
  // tubo vertical de anillos redondeados: [ancho, fondo, radio, altura]; hacia abajo con alturas negativas
  const tubo = (l, m) => pila(l.map(([w, d, r, h, dz = 0]) => aZ(caja(w, d, r).map(([x, y]) => [x, y - dz]), h)), m).map(([a, b, c, q]) => [...[a, b, c].map((p) => Ignis3D.kit.pto(ARRIBA, p).slice(0, 3)), q]);
  const placa = (pol, grueso, m, bisel = .25) => bloque(pol.length > 8 ? pol : redondear(pol, .3), -grueso / 2, grueso / 2, bisel, m);
  const esfera = (r, m, ry = r) => torno(Array.from({ length: 13 }, (_, i) => { const a = -90 + i * 15; return [Math.max(.01, Math.cos(a * rad) * r), Math.sin(a * rad) * ry]; }), m, 28);
  // 🔥 el fénix de la Orden (silueta propia: alas en V, cabeza y cola)
  const MEDIO = [[0, 2.7], [.5, 2.05], [1.25, 2.45], [2.75, 3.55], [2.3, 2.05], [3.15, 2.3], [2.15, .95], [2.7, .72], [1.45, .1], [.78, -.55], [1.25, -2.5], [.42, -1.65], [0, -2.9]];
  const FENIX = [...MEDIO, ...MEDIO.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const fenix = (e, m, g = .35) => bloque(FENIX.map(([x, y]) => [x * e, y * e]), -g / 2, g / 2, .08, m);
  const pluma = (l, w, m) => placa([[0, 0], [w * .55, -l * .25], [w * .5, -l * .8], [0, -l], [-w * .5, -l * .8], [-w * .55, -l * .25]], .25, m, .08);

  // ---------- el esqueleto: dónde está cada articulación ----------
  const J = { cadera: [0, 19.4, 0], cuello: [0, 30.6, 0], hombro: [7.5, 28.6, 0], codo: -6.6, muneca: -6.2, pierna: [2.55, 18.6, 0], rodilla: -8.8, tobillo: -8.6 };
  const POSES = {
    // t = torso [inclinar, girar, ladear] · c = cabeza [mirar abajo, girar] · b = brazos [adelante (−), afuera (+), codo, girar hacia adentro]
    // (el segundo es el brazo derecho del Caballero) · p = piernas [adelante, rodilla]
    firme: { t: [0, 0, 0], c: [0, 0], b: [[2, 6, 6], [2, 6, 6]], p: [[0, 0], [0, 0]] },
    descanso: { t: [0, -6, 0], c: [-3, -8], b: [[-6, 14, 22], [4, 9, 12]], p: [[-4, 6], [4, 2]] },
    saludo: { t: [0, 0, 0], c: [-3, 0], b: [[2, 6, 6], [-58, 58, 140]], p: [[0, 0], [0, 0]] },
    cruzados: { t: [0, 0, 0], c: [-5, 0], b: [[-18, -4, 100, 72], [-22, -2, 96, 78]], p: [[-3, 0], [3, 0]] },
    senalar: { t: [0, -12, 0], c: [2, -14], b: [[4, 8, 10], [-86, 6, 4]], p: [[-6, 4], [4, 0]] },
    victoria: { t: [0, 0, 0], c: [-14, 0], b: [[2, 10, 10], [-170, 12, 16]], p: [[0, 0], [0, 0]] },
    guardia: { t: [8, -18, 0], c: [-6, 14], b: [[-50, 12, 100], [-42, 10, 104]], p: [[-18, 22], [12, 4]] },
  };
  function clon(p) { const o = JSON.parse(JSON.stringify(p)); o.b = o.b.map((x) => [x[0], x[1], x[2], x[3] || 0]); return o; }
  const pose = clon(POSES.firme), meta = clon(POSES.firme);
  const arr = (o) => [...o.t, ...o.c, ...o.b.map((x) => [x[0], x[1], x[2], x[3] || 0]).flat(), ...o.p.flat()];
  const poner = (o, v) => { let i = 0; o.t = v.slice(i, i += 3); o.c = v.slice(i, i += 2); o.b = [v.slice(i, i += 4), v.slice(i, i += 4)]; o.p = [v.slice(i, i += 2), v.slice(i, i += 2)]; };
  let resp = 0, caminar = 0, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // matriz de mundo de cada parte (la jerarquía la hago aquí: torso → hombro → codo → mano, cadera → rodilla → pie)
  function mundo(parte, lado = 0) {
    const s = lado ? -1 : 1, P = pose, cam = Math.sin(caminar) * (caminar ? 1 : 0);
    const base = M(T(0, Math.abs(Math.sin(caminar)) * .25, 0), T(...J.cadera), RY(P.t[1] * rad * .4));
    if (parte === 'cadera') return base;
    const torso = M(base, RX((P.t[0] - resp * 1.2) * rad), RY(P.t[1] * rad * .6), RZ(P.t[2] * rad), T(0, -J.cadera[1], 0));
    if (parte === 'torso') return torso;
    if (parte === 'cabeza') return M(torso, T(...J.cuello), RY(P.c[1] * rad), RX(P.c[0] * rad));
    if (parte === 'brazo' || parte === 'antebrazo' || parte === 'mano') {
      const [ad, ab, co, tw = 0] = P.b[lado], vai = caminar ? -cam * s * 22 : 0;
      const h = M(torso, T(J.hombro[0] * s, J.hombro[1], 0), RX((ad + vai) * rad), RZ(ab * rad * s), RY(-tw * s * rad));
      if (parte === 'brazo') return h;
      const c = M(h, T(0, J.codo, 0), RX(-co * rad));
      if (parte === 'antebrazo') return c;
      return M(c, T(0, J.muneca, 0));
    }
    const [mus, rod] = P.p[lado], va = caminar ? cam * s * 26 : 0;
    const m = M(base, T(-J.cadera[0], -J.cadera[1], 0), T(J.pierna[0] * s, J.pierna[1], 0), RX((-mus - va) * rad));
    if (parte === 'muslo') return m;
    const r = M(m, T(0, J.rodilla, 0), RX((rod + (caminar ? Math.max(0, -cam * s) * 40 : 0)) * rad));
    if (parte === 'pierna') return r;
    return M(r, T(0, J.tobillo, 0));
  }

  // ---------- el Caballero ----------
  function armar(pieza) {
    const p = (id, parte, lado) => { const x = pieza(id, 'cuerpo'); x.mueve = () => mundo(parte, lado); return x; };
    // pedestal de la Orden
    const piso = pieza('piso', 'base');
    piso.mas(torno([[13, -.9], [13, 0], [12.4, .25], [0, .25]], CARBON, 64), ARRIBA);
    piso.mas(torno([[12.6, .26], [12.6, .3], [11.6, .3]], LATON2, 64), ARRIBA);
    // cadera, cinturón y faldón
    const ca = p('cadera', 'cadera');
    ca.mas(tubo([[9.2, 5.4, 1.6, -2.4], [9.8, 5.8, 1.8, -1], [9.6, 5.6, 1.8, .6]], CARBON), T(0, 0, 0));
    ca.mas(tubo([[10.2, 6.1, 1.9, -.2], [10.2, 6.1, 1.9, .8]], NEGRO));
    ca.mas(placa(caja(2.6, 1.6, .4), .5, LATON), T(0, .3, 3.1));
    const fal = [[-2.6, 0], [2.6, 0], [2.4, -9.2], [0, -10.6], [-2.4, -9.2]];
    ca.mas(placa(fal, .35, BURDEOS, .1), M(T(0, -.6, 3.15), RX(-6 * rad)));
    ca.mas(placa(fal.map(([x, y]) => [x * 1.08, y * 1.02]), .2, LATON2, .05), M(T(0, -.6, 3.05), RX(-6 * rad)));
    ca.mas(fenix(.62, ORO), M(T(0, -4.2, 3.55), RX(-6 * rad)));
    ca.mas(placa(fal, .35, BURDEOS, .1), M(T(0, -.6, -3.15), RX(6 * rad)));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ca.mas(pluma(5.2 - i * .5, 1.5, i % 2 ? LATON2 : LATON), M(T(s * (4.4 + i * .25), -.4, 1.4 - i * 1.2), RY(s * 70 * rad), RZ(s * (8 + i * 6) * rad)));
    // torso: peto, abdomen y espalda con mochila
    const to = p('torso', 'torso');
    to.mas(tubo([[8.6, 5.2, 1.6, 19.6], [9.2, 5.4, 1.8, 22], [11.6, 6.6, 2.2, 25.4], [12.8, 7, 2.4, 28.2], [11.6, 6.4, 2.2, 30], [6, 4.4, 1.6, 30.6]], TRAJE));
    to.mas(tubo([[10.4, 2.2, 1, 22.6, 2.6], [12.2, 2.4, 1.1, 25.6, 3], [12.6, 2.3, 1.1, 28.2, 3], [10, 2, 1, 29.8, 2.6]], OLIVA));
    for (const [y, w] of [[20.3, 7.6], [21.5, 8]]) to.mas(placa(caja(w, 1, .4), 1.6, OLIVA2), T(0, y, 2.3));
    to.mas(placa([[-3.4, 0], [3.4, 0], [2.4, -2.2], [0, -3], [-2.4, -2.2]], .5, LATON2, .1), T(0, 28.4, 4.15));
    to.mas(fenix(.78, ORO, .4), T(0, 25.6, 4.45));
    for (const s of [-1, 1]) to.mas(placa(caja(.4, 4.6, .2), .3, AMBAR), T(s * 4.6, 24.6, 3.95)); // líneas de luz del peto
    to.mas(tubo([[8.4, 3.2, 1.2, 20.6, -4.3], [9.4, 3.6, 1.4, 21.6, -4.5], [9.6, 3.6, 1.4, 28.4, -4.5], [8, 3, 1.2, 29.4, -4.3]], OLIVA2));
    to.mas(placa(caja(5.2, 4.2, .6), 1, CARBON), T(0, 25.4, -6.5));
    for (const s of [-1, 1]) to.mas(placa(caja(1.6, 3, .4), .8, OLIVA), T(s * 3.6, 23.2, -6.4));
    to.mas(tubo([[6.4, 4.8, 1.8, 30.2], [6, 4.6, 1.7, 31.4]], CARBON)); // gorjal
    // casco: yelmo cerrado con cresta y visor de tres líneas ámbar (diseño propio)
    const cb = p('cabeza', 'cabeza');
    cb.mas(tubo([[4.8, 5.4, 2.2, .4], [5.6, 6.2, 2.6, 2.2], [5.8, 6.4, 2.7, 4.2], [5.2, 6, 2.5, 5.6], [3.6, 4.6, 1.8, 6.4]], OLIVA, .2));
    cb.mas(tubo([[5, 2.2, 1, 1, 2.6], [5.4, 2.4, 1.1, 3.2, 2.6], [4.4, 2, .9, 4.4, 2.4]], NEGRO));
    for (const x of [-1.25, 0, 1.25]) cb.mas(placa(caja(.42, 2.4, .2), .3, AMBAR), T(x, 3, 3.9));
    // cresta: aleta de latón de adelante hacia atrás (perfil [z, y] girado para quedar de canto)
    cb.mas(placa([[3.2, 5.2], [2.2, 6.6], [0, 7.4], [-2.6, 7.2], [-4.4, 5.6], [-3.6, 5.4], [-1.6, 6.3], [0, 6.4], [2, 5.7]], .55, LATON, .12), RY(-90 * rad));
    for (let i = 0; i < 5; i++) cb.mas(pluma(3.4 - i * .3, .9, i % 2 ? LATON2 : LATON), M(T(0, 6.4 - i * .25, -1 - i * .9), RX((-60 - i * 12) * rad)));
    for (const s of [-1, 1]) cb.mas(placa(caja(1.4, 3, .5), .5, CARBON), T(s * 3, 2.6, .2), RY(s * 90 * rad));
    // brazos: hombrera con fénix y plumas, brazo, guantelete
    for (const lado of [0, 1]) {
      const s = lado ? -1 : 1;
      const br = p('brazo' + lado, 'brazo', lado);
      br.mas(tubo([[3, 3.2, 1.3, .4], [3.4, 3.4, 1.5, -2], [2.8, 3, 1.3, -5.6], [2.4, 2.6, 1.1, -6.6]], TRAJE));
      br.mas(tubo([[4.6, 4.8, 2, 1.6], [5.2, 5.4, 2.4, .2], [4.8, 5, 2.2, -2.2]], OLIVA), M(T(s * .6, 0, 0), RZ(s * -10 * rad)));
      br.mas(placa(caja(3.4, 3, .7), .3, LATON2, .08), M(T(s * 3.1, -.6, 0), RY(s * 90 * rad), RZ(-s * 10 * rad)));
      br.mas(fenix(.42, ORO, .3), M(T(s * 3.35, -.6, 0), RY(s * 90 * rad), RZ(-s * 10 * rad)));
      for (let i = 0; i < 3; i++) br.mas(pluma(3.4 - i * .4, 1.1, i % 2 ? LATON2 : LATON), M(T(s * (2.2 + i * .4), 1.6 - i * .3, -1.4 + i * 1.4), RZ(s * (110 + i * 8) * rad), RX(-10 * rad)));
      br.mas(tubo([[3, 3, 1.3, -3], [3.2, 3.2, 1.4, -5.4]], OLIVA2));
      const an = p('antebrazo' + lado, 'antebrazo', lado);
      an.mas(esfera(1.5, CARBON));
      an.mas(tubo([[2.5, 2.6, 1.1, -.4], [3.1, 3.2, 1.4, -2.2], [2.8, 2.9, 1.3, -5.6], [2.4, 2.4, 1.1, -6.2]], OLIVA));
      an.mas(placa(caja(.32, 2.6, .15), .25, AMBAR), T(s * 1.6, -3.6, .2), RY(s * 90 * rad));
      const ma = p('mano' + lado, 'mano', lado);
      ma.mas(tubo([[2.2, 2.4, 1, 0], [2.4, 2.6, 1.1, -1.2], [2.2, 2.2, 1, -2.8], [1.6, 1.8, .8, -3.4]], CARBON));
    }
    // piernas: muslo, rodillera, greba y bota
    for (const lado of [0, 1]) {
      const mu = p('muslo' + lado, 'muslo', lado);
      mu.mas(tubo([[4.2, 4.6, 1.9, .8], [4.6, 4.8, 2, -2], [4, 4.2, 1.8, -7.4], [3.4, 3.6, 1.5, -8.8]], TRAJE));
      mu.mas(tubo([[4.4, 2, 1, -1.4, 1.6], [4.6, 2.2, 1.1, -4, 1.6], [3.8, 1.8, .9, -7, 1.4]], OLIVA));
      mu.mas(placa([[-.6, 0], [.6, 0], [0, -1]], .4, AMBAR, .05), T(0, -5.6, 2.9));
      const pi = p('pierna' + lado, 'pierna', lado);
      pi.mas(esfera(1.9, CARBON));
      pi.mas(placa(caja(3.2, 3, .9), 1.2, OLIVA2), T(0, -.4, 2));
      pi.mas(tubo([[3.6, 3.8, 1.6, -.6], [4, 4.2, 1.8, -3], [3.4, 3.6, 1.5, -7.6], [3, 3.2, 1.3, -8.6]], OLIVA));
      for (let i = 0; i < 3; i++) pi.mas(tubo([[3.2, 3.4, 1.4, -6 - i * .7], [3.25, 3.45, 1.4, -5.6 - i * .7]], CARBON));
      const pie = p('pie' + lado, 'pie', lado);
      pie.mas(tubo([[3.4, 6.4, 1.4, -2, 1.2], [3.6, 6.8, 1.5, -1, 1.2], [3.2, 4, 1.4, 0, .3]], NEGRO));
      pie.mas(tubo([[3.5, 6.6, 1.4, -2.05, 1.2], [3.5, 6.6, 1.4, -1.6, 1.2]], CARBON));
      pie.mas(placa(caja(2.6, 1.4, .4), .5, OLIVA2), T(0, -.6, 4.2));
    }
  }
  Ignis3D.modelos.caballero = { armar, centro: [0, 20.5, 0], lejos: 120, sombra: 30, vistas: { frente: [0, 8], atras: [180, 8], lado: [70, 8] }, alias: {}, fichas: {} };

  // ---------- la escena ----------
  const caja3 = $('es-escena');
  const V = Ignis3D.crear(false, 'caballero');
  if (!V) { caja3.innerHTML = '<p class="nota">Tu navegador no pudo abrir el 3D (WebGL2).</p>'; return; }
  caja3.prepend(V.canvas); V.canvas.setAttribute('role', 'img'); V.canvas.setAttribute('aria-label', 'El Caballero Ignis en 3D');
  const MOD = Ignis3D.modelos.caballero, FONDOS = {
    fuego: ['#2a1208', '#0b0705', '#ff7a1a'], noche: ['#06121c', '#020508', '#38c6ff'], estudio: ['#5a5650', '#2a2825', '#ffffff'], salon: ['#1d140c', '#080605', '#d8a24a'], vacio: null,
  };
  let est = { fondo: 'fuego', pose: 'firme', girar: false, caminar: false, zoom: .78 };
  try { Object.assign(est, JSON.parse(localStorage.getItem('estudio-ignis')) || {}); } catch {}
  const guardar = () => { try { localStorage.setItem('estudio-ignis', JSON.stringify(est)); } catch {} };
  function fondo() {
    const f = FONDOS[est.fondo];
    caja3.style.background = f ? `radial-gradient(ellipse at 50% 38%, ${f[0]} 0%, ${f[1]} 72%)` : 'repeating-conic-gradient(#2a2622 0% 25%, #1b1815 0% 50%) 50% / 24px 24px';
    document.querySelectorAll('[data-fondo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fondo === est.fondo)));
  }
  function elegirPose(n) {
    if (!POSES[n]) return; est.pose = n; Object.assign(meta, clon(POSES[n])); guardar(); animar();
    document.querySelectorAll('[data-pose]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === n)));
  }
  // animación: va hacia la pose elegida, respira, camina o gira
  let antes = 0, corre = 0;
  function animar() { if (!corre) corre = requestAnimationFrame(cuadro); }
  function cuadro(t) {
    corre = 0; const dt = Math.min(60, t - (antes || t)); antes = t;
    const a = arr(pose), b = arr(meta); let falta = false;
    const k = 1 - Math.exp(-dt / 140);
    poner(pose, a.map((v, i) => { const d = b[i] - v; if (Math.abs(d) > .05) falta = true; return Math.abs(d) < .05 ? b[i] : v + d * k; }));
    if (!quieto) resp = Math.sin(t / 900) * .6;
    if (est.caminar && !quieto) caminar = t / 330; else caminar = 0;
    if (est.girar && !quieto) V.girar(-dt * .04, 0);
    V.pedir();
    if (falta || !quieto) animar(); else antes = 0;
  }
  // arrastrar = girar; rueda o pellizco = acercar
  let ar = null, pell = 0; const toques = new Map();
  V.canvas.addEventListener('pointerdown', (e) => { V.canvas.setPointerCapture(e.pointerId); toques.set(e.pointerId, [e.clientX, e.clientY]); ar = [e.clientX, e.clientY]; });
  V.canvas.addEventListener('pointermove', (e) => {
    if (!toques.has(e.pointerId)) return; const prev = toques.get(e.pointerId); toques.set(e.pointerId, [e.clientX, e.clientY]);
    if (toques.size === 2) { const [p1, p2] = [...toques.values()], d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); if (pell) acercar(pell / d); pell = d; return; }
    V.girar(e.clientX - ar[0], e.clientY - ar[1]); ar = [e.clientX, e.clientY]; animar();
  });
  const fuera = (e) => { toques.delete(e.pointerId); pell = 0; ar = toques.size ? [...toques.values()][0] : null; };
  V.canvas.addEventListener('pointerup', fuera); V.canvas.addEventListener('pointercancel', fuera);
  V.canvas.addEventListener('wheel', (e) => { e.preventDefault(); acercar(e.deltaY > 0 ? 1.08 : 1 / 1.08); }, { passive: false });
  V.canvas.addEventListener('dblclick', () => { est.zoom = .78; MOD.lejos = 120 * .78; V.camara('frente'); animar(); });
  function acercar(f) { est.zoom = Math.max(.45, Math.min(1.5, est.zoom * f)); MOD.lejos = 120 * est.zoom; guardar(); animar(); }
  V.canvas.style.touchAction = 'none';

  // 🖼️ Guardar foto (PNG del tamaño de la vista ×2, con el fondo elegido o transparente)
  function foto() {
    V.alDibujar = () => {
      V.alDibujar = null;
      const c = document.createElement('canvas'); c.width = V.canvas.width; c.height = V.canvas.height; const x = c.getContext('2d'), f = FONDOS[est.fondo];
      if (f) { const g = x.createRadialGradient(c.width / 2, c.height * .38, 0, c.width / 2, c.height * .38, Math.max(c.width, c.height) * .75); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(V.canvas, 0, 0);
      x.font = `700 ${Math.round(c.height * .03)}px system-ui, sans-serif`; x.fillStyle = 'rgba(255,210,122,.85)'; x.textAlign = 'right';
      x.fillText('🔥 Caballeros Ignis', c.width - c.height * .03, c.height - c.height * .03);
      c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `caballero-ignis-${est.pose}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
    };
    V.pedir();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pose) elegirPose(b.dataset.pose);
    else if (b.dataset.fondo) { est.fondo = b.dataset.fondo; guardar(); fondo(); }
    else if (b.dataset.vista) { V.camara(b.dataset.vista); animar(); }
    else if (b.dataset.zoom) { acercar(Number(b.dataset.zoom)); }
    else if (b.id === 'es-girar') { est.girar = !est.girar; b.setAttribute('aria-pressed', String(est.girar)); guardar(); animar(); }
    else if (b.id === 'es-caminar') { est.caminar = !est.caminar; b.setAttribute('aria-pressed', String(est.caminar)); guardar(); animar(); }
    else if (b.id === 'es-foto') foto();
  });
  fondo(); MOD.lejos = 120 * est.zoom;
  $('es-girar').setAttribute('aria-pressed', String(est.girar)); $('es-caminar').setAttribute('aria-pressed', String(est.caminar));
  if (quieto) { $('es-girar').disabled = $('es-caminar').disabled = true; $('es-quieto').hidden = false; }
  Object.assign(pose, clon(POSES[est.pose] || POSES.firme)); elegirPose(est.pose in POSES ? est.pose : 'firme');
  new ResizeObserver(() => V.pedir()).observe(V.canvas);
  window.EstudioIgnis = { V, POSES, pose: (n) => elegirPose(n) };
})();
