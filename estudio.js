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
  // sección redondeada (superelipse): e = 2 es un óvalo, e más alto se acerca a un rectángulo de esquinas suaves
  const seccion = (w, d, e, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a); return [w / 2 * Math.sign(c) * Math.abs(c) ** (2 / e), d / 2 * Math.sign(sn) * Math.abs(sn) ** (2 / e)]; });
  // tubo a lo alto: anillos clave [ancho, fondo, (sin uso), altura, adelante] y entre cada par 3 anillos más, con curva suave
  const tubo = (l, m, e = 2.8, sub = 3) => {
    const an = [];
    for (let k = 0; k < l.length; k++) {
      const a = l[k], b = l[k + 1]; an.push(a);
      if (b) for (let j = 1; j <= sub; j++) { const t = j / (sub + 1), u = (1 - Math.cos(t * Math.PI)) / 2; an.push(a.map((v, i) => (i === 3 ? v + (b[i] - v) * t : v + ((b[i] ?? 0) - v) * u))); }
    }
    return pila(an.map(([w, d, r, h, dz = 0]) => aZ(seccion(w, d, e).map(([x, y]) => [x, y - dz]), h)), m).map(([a, b, c, q]) => [...[a, b, c].map((p) => Ignis3D.kit.pto(ARRIBA, p).slice(0, 3)), q]);
  };
  // cúpula (media o entera): rx a lo ancho, ry a lo alto, rz a lo hondo
  const domo = (rx, ry, rz, m, entera = false, e = 2.2) => tubo(Array.from({ length: 9 }, (_, i) => { const t = entera ? -1 + i / 4 : i / 8, k = Math.sqrt(Math.max(.02, 1 - t * t)); return [rx * 2 * k, rz * 2 * k, 0, t * ry]; }), m, e, 1);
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
    ca.mas(tubo([[8.6, 5.2, 0, -2.8], [9.6, 5.8, 0, -1.4], [9.8, 5.9, 0, .4]], TRAJE, 2.4));
    ca.mas(tubo([[10.3, 6.3, 0, -.3], [10.5, 6.4, 0, .4], [10.3, 6.3, 0, 1]], NEGRO, 2.6));
    ca.mas(placa(caja(2.6, 1.7, .5), .6, LATON), T(0, .35, 3.25));
    const fal = [[-2.6, 0], [2.6, 0], [2.5, -8.8], [0, -10.4], [-2.5, -8.8]];
    ca.mas(placa(fal, .35, BURDEOS, .12), M(T(0, -.7, 3.25), RX(-7 * rad)));
    ca.mas(placa(fal.map(([x, y]) => [x * 1.07, y * 1.02]), .2, LATON2, .06), M(T(0, -.7, 3.12), RX(-7 * rad)));
    ca.mas(fenix(.62, ORO), M(T(0, -.7, 3.25), RX(-7 * rad), T(0, -3.5, .3)));
    ca.mas(placa(fal, .35, BURDEOS, .12), M(T(0, -.7, -3.25), RX(7 * rad)));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ca.mas(pluma(5.4 - i * .5, 1.6, i % 2 ? LATON2 : LATON), M(T(s * (4.6 + i * .2), -.3, 1.6 - i * 1.25), RY(s * 72 * rad), RZ(s * (10 + i * 6) * rad)));
    // torso: traje, peto curvo, placas del abdomen, espaldar y mochila
    const to = p('torso', 'torso');
    to.mas(tubo([[8.4, 5, 0, 19.6], [8.8, 5.2, 0, 21], [10.6, 6, 0, 23.4], [12, 6.6, 0, 25.8], [12.5, 6.8, 0, 28], [11, 6.1, 0, 29.7], [6.2, 4.6, 0, 30.9]], TRAJE, 2.3));
    to.mas(tubo([[9.6, 2.4, 0, 22.4, 2.4], [11.8, 3, 0, 24.6, 2.8], [12.7, 3.2, 0, 26.9, 2.9], [11.6, 2.8, 0, 29.1, 2.7], [8.2, 2.1, 0, 30.2, 2.2]], OLIVA, 2.5));
    for (const [y, w] of [[20.4, 8.4], [21.5, 8.9]]) to.mas(tubo([[w, 2, 0, y - .45, 2.35], [w + .3, 2.2, 0, y, 2.5], [w, 2, 0, y + .45, 2.35]], OLIVA2, 2.6, 1));
    to.mas(tubo([[3.4, .9, 0, 29.5, 4.05], [6.6, 1, 0, 28.9, 4.15], [6, .9, 0, 27.8, 4.05], [.6, .6, 0, 26.6, 3.9]], LATON2, 3, 1));
    to.mas(fenix(.8, ORO, .4), T(0, 25.6, 4.5));
    for (const s of [-1, 1]) to.mas(tubo([[.42, .3, 0, 22.8, 3.9], [.42, .3, 0, 26.4, 4.15]], AMBAR, 2.4, 1), T(s * 4.7, 0, 0));
    to.mas(tubo([[9, 2.6, 0, 20.8, -2.9], [11.2, 3, 0, 24, -3.2], [11.8, 3.1, 0, 27.4, -3.2], [9.6, 2.6, 0, 29.6, -2.9]], OLIVA2, 2.6));
    to.mas(tubo([[5.4, 3, 0, 22.2, -5.6], [6, 3.4, 0, 23, -5.8], [6.2, 3.4, 0, 27.6, -5.8], [5.6, 3, 0, 28.6, -5.6]], CARBON, 4));
    for (const s of [-1, 1]) to.mas(tubo([[1.6, 1.6, 0, 22.4, -7.4], [1.8, 1.8, 0, 23, -7.5], [1.8, 1.8, 0, 26.4, -7.5], [1.5, 1.5, 0, 27, -7.4]], OLIVA, 2.4, 1), T(s * 2, 0, 0));
    to.mas(tubo([[6.6, 5, 0, 30.1], [6.2, 4.8, 0, 31], [5.6, 4.4, 0, 31.6]], CARBON, 2.3)); // gorjal
    // casco: yelmo cerrado y redondo, cresta de latón y visor de tres líneas ámbar (diseño propio)
    const cb = p('cabeza', 'cabeza');
    cb.mas(tubo([[4.4, 5, 0, .2], [5.6, 6.2, 0, 1.6], [6.1, 6.7, 0, 3.3], [5.9, 6.5, 0, 4.8], [4.9, 5.5, 0, 6], [2.8, 3.4, 0, 6.8], [.6, .8, 0, 7.05]], OLIVA, 2.25));
    cb.mas(tubo([[4.6, 2.2, 0, .8, 2.2], [5.4, 2.6, 0, 2.2, 2.45], [5.2, 2.5, 0, 3.8, 2.5], [4, 2, 0, 4.9, 2.3]], NEGRO, 2.6));
    for (const x of [-1.25, 0, 1.25]) cb.mas(tubo([[.38, .3, 0, 1.9, 3.72], [.4, .3, 0, 4.1, 3.72]], AMBAR, 2.2, 1), T(x, 0, 0));
    cb.mas(placa([[3.2, 5.2], [2.2, 6.6], [0, 7.6], [-2.6, 7.4], [-4.4, 5.6], [-3.6, 5.4], [-1.6, 6.4], [0, 6.6], [2, 5.8]], .5, LATON, .14), RY(-90 * rad));
    for (let i = 0; i < 5; i++) cb.mas(pluma(3.2 - i * .3, .9, i % 2 ? LATON2 : LATON), M(T(0, 6.3 - i * .3, -1.6 - i * .8), RX((-62 - i * 12) * rad)));
    for (const s of [-1, 1]) cb.mas(domo(.9, 1.6, .9, CARBON, true), T(s * 3, 2.7, .3));
    // brazos: hombrera en cúpula con fénix y plumas, brazo, codo y guantelete
    for (const lado of [0, 1]) {
      const s = lado ? -1 : 1;
      const br = p('brazo' + lado, 'brazo', lado);
      br.mas(tubo([[3.1, 3.1, 0, .8], [3.5, 3.5, 0, -1.4], [3.1, 3.1, 0, -4.6], [2.5, 2.5, 0, -6.6]], TRAJE, 2.2));
      br.mas(domo(3, 2.4, 3, OLIVA), M(T(s * .5, -.6, 0), RZ(s * -14 * rad)));
      br.mas(tubo([[5.9, 5.9, 0, -.15], [6.05, 6.05, 0, .1], [5.8, 5.8, 0, .3]], LATON2, 2.2, 1), M(T(s * .5, -.6, 0), RZ(s * -14 * rad))); // borde de la hombrera
      br.mas(fenix(.4, ORO, .3), M(T(s * 3.15, -.4, 0), RY(s * 90 * rad), RZ(-s * 14 * rad)));
      for (let i = 0; i < 3; i++) br.mas(pluma(3.4 - i * .4, 1.1, i % 2 ? LATON2 : LATON), M(T(s * (2 + i * .45), 1.4 - i * .35, -1.3 + i * 1.3), RZ(s * (112 + i * 9) * rad), RX(-10 * rad)));
      br.mas(tubo([[3.4, 3.4, 0, -2.4], [3.6, 3.6, 0, -3.6], [3.3, 3.3, 0, -5.2]], OLIVA2, 2.4));
      const an = p('antebrazo' + lado, 'antebrazo', lado);
      an.mas(domo(1.45, 1.45, 1.45, CARBON, true));
      an.mas(tubo([[2.7, 2.7, 0, -.3], [3.3, 3.3, 0, -1.8], [3.1, 3.1, 0, -4.6], [2.5, 2.5, 0, -6.2]], OLIVA, 2.5));
      an.mas(tubo([[.3, .3, 0, -2.4], [.3, .3, 0, -4.8]], AMBAR, 2.2, 1), T(s * 1.62, 0, .2));
      const ma = p('mano' + lado, 'mano', lado);
      ma.mas(tubo([[2.2, 2.6, 0, .1], [2.5, 2.9, 0, -1.1], [2.3, 2.3, 0, -2.7], [1.5, 1.7, 0, -3.6]], CARBON, 2.3));
      ma.mas(tubo([[.9, .9, 0, -.6], [.8, .8, 0, -2]], CARBON, 2.2, 1), T(s * -.6, 0, 1.2));
    }
    // piernas: muslo, rodillera, greba y bota
    for (const lado of [0, 1]) {
      const mu = p('muslo' + lado, 'muslo', lado);
      mu.mas(tubo([[4.4, 4.8, 0, .8], [4.9, 5.1, 0, -2], [4.3, 4.5, 0, -7], [3.4, 3.6, 0, -8.8]], TRAJE, 2.2));
      mu.mas(tubo([[4.6, 2.4, 0, -1.2, 1.5], [4.9, 2.6, 0, -4, 1.6], [4.1, 2.1, 0, -7.2, 1.4]], OLIVA, 2.6));
      mu.mas(placa([[-.6, 0], [.6, 0], [0, -1]], .4, AMBAR, .05), T(0, -5.6, 2.9));
      const pi = p('pierna' + lado, 'pierna', lado);
      pi.mas(domo(1.9, 1.9, 1.9, CARBON, true));
      pi.mas(domo(1.7, 1.6, 1.1, OLIVA2, true), T(0, -.5, 1.8));
      pi.mas(tubo([[3.7, 3.9, 0, -.5], [4.2, 4.5, 0, -2.6], [3.6, 3.9, 0, -7], [3.1, 3.4, 0, -8.6]], OLIVA, 2.6));
      for (let i = 0; i < 3; i++) pi.mas(tubo([[3.35, 3.6, 0, -6.2 - i * .7], [3.4, 3.65, 0, -5.9 - i * .7]], CARBON, 2.6, 1));
      const pie = p('pie' + lado, 'pie', lado);
      pie.mas(tubo([[3.4, 6.2, 0, -2.1, 1.2], [3.7, 6.8, 0, -1.3, 1.25], [3.5, 5.2, 0, -.3, .7], [3.2, 3.8, 0, .6, .2]], NEGRO, 3));
      pie.mas(tubo([[3.6, 6.6, 0, -2.15, 1.2], [3.6, 6.6, 0, -1.75, 1.2]], CARBON, 3, 1));
      pie.mas(domo(1.4, .9, 1.3, OLIVA2), T(0, -1.2, 3.6));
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
  let est = { fondo: 'fuego', pose: 'firme', girar: false, caminar: false, zoom: .78, modelo: 'detallado' };
  try { Object.assign(est, JSON.parse(localStorage.getItem('estudio-ignis')) || {}); } catch {}
  const guardar = () => { try { localStorage.setItem('estudio-ignis', JSON.stringify(est)); } catch {} };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  // ✨ El modelo detallado (estudio-glb.js: el Caballero que hizo el dueño) o el hecho con código (con poses)
  let G = null;
  const detallado = () => est.modelo !== 'codigo' && G; // un modelo .glb (el Caballero detallado o la mascota)
  const MODELOS = { detallado: { url: 'img/estudio/caballero.glb?v=3', nombre: 'el Caballero detallado' }, mascota: { url: 'img/estudio/fenix.glb?v=2', nombre: 'Ignis holográfico', mascota: 'holo' }, bebe: { url: 'img/estudio/fenix-bebe.glb?v=1', nombre: 'Ignis bebé', mascota: 'bebe' }, ancestral: { url: 'img/estudio/fenix-ancestral.glb?v=1', nombre: 'Ignis ancestral', mascota: 'ancestral' }, escudo: { url: 'img/estudio/escudo.glb?v=1', nombre: 'el escudo de la Orden', objeto: true } };
  async function usarModelo(m) {
    est.modelo = m; guardar();
    document.querySelectorAll('[data-modelo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modelo === m)));
    document.querySelectorAll('canvas.es-glb').forEach((c) => { c.hidden = true; });
    if (MODELOS[m] && window.EstudioGLB) {
      $('es-cargando').hidden = false; $('es-cargando').textContent = `⏳ Cargando ${MODELOS[m].nombre}…`;
      try { G = await EstudioGLB.montar(caja3, { tinte: rgb((FONDOS[est.fondo] || FONDOS.estudio)[2]), url: MODELOS[m].url, mascota: MODELOS[m].mascota || false }); G.girar = est.girar && !quieto; G.modo = est.estilo || 0; if (G.mascota) aniMascota(); G.pedir(); }
      catch (e) { G = null; est.modelo = 'codigo'; $('es-aviso').hidden = false; $('es-aviso').textContent = `⚠️ No pude abrir ${MODELOS[m].nombre} (${e.message}). Te muestro el Caballero hecho con código.`; }
      $('es-cargando').hidden = true;
    } else G = null;
    const det = detallado();
    V.canvas.hidden = !!det; if (G) G.cv.hidden = !det;
    $('es-mascota').hidden = !(det && G.mascota);
    $('es-poses').hidden = !!(det && (G.mascota || MODELOS[est.modelo]?.objeto));
    if (det && MODELOS[est.modelo]?.objeto && !est.girar) { est.girar = true; $('es-girar').setAttribute('aria-pressed', 'true'); G.girar = !quieto; G.pedir(); } // el escudo gira solo // la mascota no tiene poses: se esconde la sección
    const sinHuesos = det && !G.piel;
    document.querySelectorAll('[data-pose], #es-caminar').forEach((b) => { b.disabled = sinHuesos || (b.id === 'es-caminar' && quieto) || (b.dataset.pose === 'reverencia' && !det); });
    $('es-poses-nota').hidden = !sinHuesos;
    if (det && G.piel) { G.pose(est.pose in { firme: 1, descanso: 1, saludo: 1, cruzados: 1, senalar: 1, victoria: 1, guardia: 1, reverencia: 1 } ? est.pose : 'firme'); G.caminar = est.caminar && !quieto; }
    if (!det && est.pose === 'reverencia') elegirPose('firme');
    estilo();
    if (!det) animar();
  }
  // 🐣 animaciones de la mascota (aletear, flotar, saltitos, cola y copete), guardadas en est.ani
  function aniMascota() {
    const a = est.ani || (est.ani = [1, 1, 0, 1]);
    if (G?.mascota) { G.ani = a.slice(); G.pedir(); }
    document.querySelectorAll('[data-ani]').forEach((b) => b.setAttribute('aria-pressed', String(!!a[Number(b.dataset.ani)])));
  }
  // estilo del Caballero detallado: 0 = real, 1 = 🔷 holograma, 2 = ☀️ sin luces
  function estilo() {
    if (G) { G.modo = est.estilo || 0; G.pedir(); }
    document.querySelectorAll('[data-estilo]').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.estilo) === (est.estilo || 0))); b.disabled = !detallado(); });
  }
  function fondo() {
    const f = FONDOS[est.fondo];
    if (G) { G.tinte = rgb((f || FONDOS.estudio)[2]); G.pedir(); }
    caja3.style.background = f ? `radial-gradient(ellipse at 50% 38%, ${f[0]} 0%, ${f[1]} 72%)` : 'repeating-conic-gradient(#2a2622 0% 25%, #1b1815 0% 50%) 50% / 24px 24px';
    document.querySelectorAll('[data-fondo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fondo === est.fondo)));
  }
  function elegirPose(n) {
    if (detallado() && G.piel) { est.pose = n; G.pose(n); guardar(); } // 🦴 el detallado con esqueleto (estudio-glb.js)
    else { if (!POSES[n]) return; est.pose = n; Object.assign(meta, clon(POSES[n])); guardar(); animar(); }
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
  // fondo + Caballero + firma en un lienzo (lo usan la foto y el video); `encaja` = cubrir un formato distinto al de la pantalla
  function componer(x, c, fuente, encaja) {
    const f = FONDOS[est.fondo];
    if (f) { const g = x.createRadialGradient(c.width / 2, c.height * .38, 0, c.width / 2, c.height * .38, Math.max(c.width, c.height) * .75); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    else x.clearRect(0, 0, c.width, c.height);
    if (encaja) { const e = Math.max(c.width / fuente.width, c.height / fuente.height) * (c.height > c.width ? .78 : 1), w = fuente.width * e, h = fuente.height * e; x.drawImage(fuente, (c.width - w) / 2, (c.height - h) / 2 + (c.height > c.width ? c.height * .02 : 0), w, h); }
    else x.drawImage(fuente, 0, 0);
    x.font = `700 ${Math.round(Math.min(c.width, c.height) * .035)}px system-ui, sans-serif`; x.fillStyle = 'rgba(255,210,122,.85)'; x.textAlign = 'right';
    x.fillText('🔥 Caballeros Ignis', c.width - c.height * .03, c.height - c.height * .03);
  }
  // 🎥 Video: graba el Estudio en MP4 (o WebM si el navegador no tiene MP4), horizontal 1280 × 720 o vertical 720 × 1280
  let grab = null;
  function video(formato) {
    if (grab) { grab.parar(); return; }
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { alert('Tu navegador no puede grabar video. Prueba con Chrome, Edge u Opera GX en la PC.'); return; }
    const c = document.createElement('canvas'); [c.width, c.height] = formato === 'vertical' ? [720, 1280] : [1280, 720];
    const x = c.getContext('2d'), tipo = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(c.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 8e6 }), partes = [];
    const show = $('es-show').getAttribute('aria-pressed') === 'true', poses = ['firme', 'saludo', 'cruzados', 'victoria', 'guardia', 'reverencia', 'senalar', 'descanso'].filter((n) => document.querySelector(`[data-pose="${n}"]:not(:disabled)`));
    const seg = Number($('es-duracion').value) || 10, t0 = performance.now(); let paso = -1, cuadro = 0;
    rec.ondataavailable = (e) => e.data.size && partes.push(e.data);
    rec.onstop = () => { const b = new Blob(partes, { type: tipo.split(';')[0] || 'video/webm' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `caballero-ignis-${formato}.${/mp4/.test(tipo) ? 'mp4' : 'webm'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); };
    const boton = $('es-video-' + formato), texto = boton.textContent;
    const fin = () => { cancelAnimationFrame(cuadro); if (G) G.grabando = false; if (rec.state !== 'inactive') rec.stop(); boton.textContent = texto; document.querySelectorAll('[id^="es-video-"]').forEach((b) => { b.disabled = false; }); grab = null; };
    const dibuja = (t) => {
      const pasados = (t - t0) / 1000;
      if (show && poses.length) { const n = Math.floor(pasados / 2.2) % poses.length; if (n !== paso) { paso = n; elegirPose(poses[n]); } }
      const fuente = detallado() ? G.cv : V.canvas; if (!detallado()) V.pedir();
      if (fuente.width) componer(x, c, fuente, true);
      boton.textContent = `⏺️ Grabando… ${Math.max(0, Math.ceil(seg - pasados))} s (toca para parar)`;
      if (pasados >= seg) fin(); else cuadro = requestAnimationFrame(dibuja);
    };
    grab = { parar: fin };
    document.querySelectorAll('[id^="es-video-"]').forEach((b) => { b.disabled = b !== boton; });
    if (G) { G.grabando = true; G.pedir(); }
    rec.start(500); cuadro = requestAnimationFrame(dibuja);
  }
  function foto() {
    const fuente = detallado() ? G.cv : V.canvas;
    const sacar = () => {
      V.alDibujar = null;
      const c = document.createElement('canvas'); c.width = fuente.width; c.height = fuente.height; const x = c.getContext('2d');
      componer(x, c, fuente, false);
      c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `caballero-ignis-${detallado() ? 'detallado' : est.pose}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
    };
    if (detallado()) { G.dibujar(); sacar(); } else { V.alDibujar = sacar; V.pedir(); }
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ani) { const a = est.ani || (est.ani = [1, 1, 0, 1]), i = Number(b.dataset.ani); a[i] = a[i] ? 0 : 1; guardar(); aniMascota(); }
    else if (b.dataset.estilo) { est.estilo = Number(b.dataset.estilo); guardar(); estilo(); }
    else if (b.dataset.modelo) usarModelo(b.dataset.modelo);
    else if (b.dataset.pose) elegirPose(b.dataset.pose);
    else if (b.dataset.fondo) { est.fondo = b.dataset.fondo; guardar(); fondo(); }
    else if (b.dataset.vista) { if (detallado()) G.vista(b.dataset.vista); else { V.camara(b.dataset.vista); animar(); } }
    else if (b.dataset.zoom) { if (detallado()) G.acercar(Number(b.dataset.zoom)); else acercar(Number(b.dataset.zoom)); }
    else if (b.id === 'es-girar') { est.girar = !est.girar; b.setAttribute('aria-pressed', String(est.girar)); guardar(); if (G) { G.girar = est.girar && !quieto; G.pedir(); } animar(); }
    else if (b.id === 'es-caminar') { est.caminar = !est.caminar; b.setAttribute('aria-pressed', String(est.caminar)); guardar(); if (G) { G.caminar = est.caminar && !quieto && detallado(); G.pedir(); } animar(); }
    else if (b.id === 'es-foto') foto();
    else if (b.id === 'es-video-horizontal' || b.id === 'es-video-vertical') video(b.id.slice(9));
    else if (b.id === 'es-show') b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  });
  fondo(); MOD.lejos = 120 * est.zoom;
  $('es-girar').setAttribute('aria-pressed', String(est.girar)); $('es-caminar').setAttribute('aria-pressed', String(est.caminar));
  if (quieto) { $('es-girar').disabled = $('es-caminar').disabled = true; $('es-quieto').hidden = false; }
  Object.assign(pose, clon(POSES[est.pose] || POSES.firme)); elegirPose(est.pose in POSES ? est.pose : 'firme');
  new ResizeObserver(() => V.pedir()).observe(V.canvas);
  usarModelo(est.modelo === 'codigo' ? 'codigo' : 'detallado');
  window.EstudioIgnis = { V, POSES, pose: (n) => elegirPose(n) };
})();
