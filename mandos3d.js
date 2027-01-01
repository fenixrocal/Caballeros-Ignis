// Más mandos en 3D para el configurador. Modelos propios de la Orden, armados aquí con código y sin marcas: no salen de
// fotos, planos ni modelos de ningún fabricante. El motor es solr3d.js (se carga antes). Medidas: x derecha, y arriba, z hacia ti.
(() => {
  'use strict';
  if (!window.Ignis3D) return;
  const { I, M, T, RX, RY, RZ, ARRIBA, rad, circ, caja, redondear, suave, meter, aZ, pila, bloque, torno, aro, plano, mat } = Ignis3D.kit;
  const { NEGRO, GOMA, PANEL, HONDO, METAL, CIAN, BLANCA } = mat;
  const CUERPO = [.050, .054, .060, .5, 0, 0], GRIS = [.11, .118, .13, .5, 0, 0], ROJO = [.62, .030, .022, .35, 0, 0], CLARO = [.48, .50, .52, .45, 0, 0], ACANALADO = [.062, .068, .077, .8, 0, 0];
  const arriba = (x = 0, y = 0, z = 0) => M(T(x, y, z), ARRIBA); // pieza dibujada en el suelo, con su altura hacia arriba
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mirando = (p, d) => { const z = norm(d), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x); return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; }; // pieza en p que apunta hacia d
  const perfil = (l, w, r, b, m) => { const t = RY(-90 * rad); return bloque(redondear(l, r), -w / 2, w / 2, b, m).map(([a, c, d, q]) => [...[a, c, d].map((p) => Ignis3D.kit.pto(t, p).slice(0, 3)), q]); }; // [z, y] del costado, de ancho w
  const estriada = (r, a, n, m) => torno([[r - .5, -a / 2], [r, -a / 2 + .3], [r, a / 2 - .3], [r - .5, a / 2]], m, n * 6, (q, g) => q - .22 * (Math.cos(g * n) > 0 ? 0 : 1)); // rueda con dientes
  const boton = (r, h, m) => torno([[r, -.6], [r, h * .7], [r * .88, h * .95], [r * .6, h]], m, 36);
  const cuadro = (w, h, a, m) => pila([aZ(caja(w, h, .4), -.4), aZ(caja(w, h, .4), a * .65), aZ(caja(w - .3, h - .3, .4), a), aZ(caja(w - .9, h - .9, .3), a - .1)], m);
  const cruceta = (r, m) => { let t = torno([[r * .55, -.4], [r * .5, .9], [r * .95, 1.1], [r, 1.6], [r * .8, 2], [r * .35, 1.8]], m, 40); for (let i = 0; i < 4; i++) t = t.concat(bloque(redondear([[-r * .28, r * .35], [r * .28, r * .35], [r * .4, r * .86], [-r * .4, r * .86]], .12), 1.6, 2.15, .12, m).map(([a, b, c, q]) => [...[a, b, c].map((p) => Ignis3D.kit.pto(RZ(i * 90 * rad), p).slice(0, 3)), q])); return t; };
  const giraRueda = (l, m) => RX((/a$/.test(m.de || '') ? -26 : 26) * l * rad); // «…a» = hacia arriba, «…b» = hacia abajo
  const hunde = (h) => (l) => T(0, 0, -h * l);

  // ---------- 🕹️ Gladiator (mano izquierda; la derecha es su espejo) ----------
  function gladiator(pieza0, agarre = '', angulo = false) {
    // 🎚️ «en ángulo como acelerador» (pedido del dueño, 2 ene 2027): el mango entero se inclina hacia afuera y un poco hacia adelante
    const INCL = angulo ? M(RZ(30 * rad), RX(-14 * rad)) : null;
    const pieza = (id, g, m, ...r) => pieza0(id, g, INCL && g === 'mango' ? (m ? M(INCL, m) : INCL) : m, ...r);
    const b = pieza('', 'base'), fijas = [];
    // placa del piso con orejas y cuerpo de la base
    const placa = redondear(plano([[-16.8, 18.4], [16.8, 18.4], [18.8, 15], [17.4, 9], [17.4, -6], [23, -11.5], [23, -19], [9.4, -19], [7.4, -16.2], [-7.4, -16.2], [-9.4, -19], [-23, -19], [-23, -11.5], [-17.4, -6], [-17.4, 9], [-18.8, 15]]), 1.2);
    b.mas(bloque(placa, -14.2, -13.3, .2, CUERPO), arriba());
    for (const [x, z] of [[-20.8, -16.6], [20.8, -16.6], [-16.4, 16], [16.4, 16]]) { b.mas(torno([[.8, -13.4], [.8, -13.24], [.5, -13.22]], HONDO, 20), arriba(x, 0, z)); b.mas(torno([[1.9, -15], [1.9, -14.2]], GOMA, 24), arriba(x, 0, z)); }
    const capa = (y, w, f, a) => { const l = caja(w * 2, f + a, 3.2, 6).map(([x, q]) => [x, q - (f - a) / 2]); return aZ(l, y); };
    b.mas(pila([capa(-13.4, 16, 15, 15.6), capa(-9, 15.9, 15, 15.5), capa(-6, 15.3, 14.4, 14.8), capa(-3.6, 14.1, 13, 13.4), capa(-1.8, 12.5, 11, 11.8), capa(-.6, 10.8, 9.2, 10.2), capa(-.1, 9.6, 8, 9)], CUERPO), arriba());
    // costados con rejilla
    for (const s of [-1, 1]) {
      b.mas(perfil([[-10.5, -13.4], [12.8, -13.4], [12.8, -10.6], [6.4, -4.4], [-7.6, -4.4], [-10.5, -7]], 1.8, 1, .3, NEGRO), T(s * 16.2, 0, 0));
      for (let i = 0; i < 11; i++) b.mas(bloque(caja(.55, 3.6, .25), -.1, .06, .03, HONDO), M(T(s * 17.1, -10.6, -7 + i * 1.35), RY(s * 90 * rad)));
      b.mas(bloque(caja(11, 1.5, .3), -.1, .08, .04, ACANALADO), M(T(s * 17.1, -6.6, -.6), RY(s * 90 * rad)));
    }
    // consola de adelante: tres teclas y tres ruedas
    b.mas(perfil([[4, -.1], [8.4, -.1], [13.4, -2.4], [17.2, -7.2], [17.6, -13.4], [4, -13.4]], 23, .9, .4, NEGRO));
    for (const s of [-1, 1]) b.mas(perfil([[5, .15], [8.5, .15], [13.6, -2.2], [17.5, -7.1], [17.9, -13.2], [5, -13.2]], 1, .9, .2, CUERPO), T(s * 11.6, 0, 0));
    for (const s of [-1, 1]) b.mas(perfil([[12.8, -1.9], [13.5, -2.3], [17.36, -7.1], [17.76, -13], [15, -13]], .35, .4, .1, CUERPO), T(s * 3.7, 0, 0));
    for (const [id, x] of [['k2', -6.8], ['k1', 0], ['k3', 6.8]]) { const f = [x, -1.1, 10.9], n = [0, 5, 2.3]; b.mas(bloque(caja(4.8, 2.9, .5), -.3, .16, .08, HONDO), mirando(f, n)); const p = pieza(id, 'base', mirando(f, n), [0, 0, .9]).mas(cuadro(4.2, 2.3, .8, GRIS)); p.mueve = hunde(.45); fijas.push([p, mirando([-x, -1.1, 10.9], n)]); }
    for (const [id, x] of [['w1', -7.4], ['w2', 0], ['w3', 7.4]]) { const f = [x, -5, 15.1], n = [0, 3.8, 4.8]; b.mas(bloque(caja(4.2, 5.4, .5), -.6, .26, .08, HONDO), mirando(f, n)); const p = pieza(id, 'base', M(mirando(f, n), T(0, 0, -.9)), [0, 0, 3.2]).mas(estriada(2.6, 2.5, 18, id === 'w2' ? ACANALADO : GRIS), RY(90 * rad)); p.mueve = giraRueda; fijas.push([p, M(mirando([-x, -5, 15.1], n), T(0, 0, -.9))]); }
    // en la palanca derecha la base no se voltea: cada tecla y cada rueda queda de su lado
    fijas.forEach(([p, m]) => { p.marcoDer = m; });
    // collar del centro
    b.mas(pila([aZ(caja(18, 16.4, 3, 6), -.4), aZ(caja(18, 16.4, 3, 6), .3), aZ(caja(16.6, 15, 2.8, 6), 1.2), aZ(caja(13, 11.6, 2.4, 6), 1.6), aZ(caja(11.4, 10, 2.2, 6), 1.2)], NEGRO), arriba());
    b.mas(aro(5.1, .13, 1.3, CIAN, 64, 8, 4.5), arriba());

    // mango, inclinado hacia adelante y con huecos para los dedos
    const g = pieza('', 'mango'), ov = (rx, ry, cy, h, surco = 0, e = 2.4, n = 64) => aZ(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / e) * rx, Math.sign(s) * Math.abs(s) ** (2 / e) * ry + cy + (s > 0 ? surco * s * s : 0)]; }), h);
    g.mas(torno([[2.5, -1], [2.5, 3.6], [3.3, 3.8], [3.3, 5], [4.6, 5.2]], METAL, 48), arriba());
    g.mas(pila([ov(4.2, 5.2, 0, 4.6), ov(4.9, 6, 0, 5.1), ov(5, 6.1, 0, 7.6), ov(4.5, 5.7, .1, 8.6)], NEGRO), arriba());
    const alto = Array.from({ length: 27 }, (_, i) => { const h = 8.4 + i, t = i / 26; return ov(4.1 - .5 * Math.sin(t * Math.PI), 5.5 - .5 * t, .1 + 4.7 * t, h, h > 10 && h < 32 ? .42 * Math.cos((h - 10) / 5.4 * 2 * Math.PI) : 0); });
    g.mas(pila(alto, (i, k) => { const a = (i + .5) / 64 * 360; return a > 20 && a < 160 && k > 1 && k < 24 ? GOMA : CUERPO; }), arriba());
    g.mas(perfil([[2.6, 26], [3.6, 30.5], [2.2, 35.4], [-3, 35.4], [-3, 26]], 5.6, 1.4, .8, CUERPO)); // lomo donde va la mano
    // apoyo de la mano
    const ap = suave(plano([[-2, -5], [-8.6, -5.4], [-11.6, -2.4], [-11.8, 2.6], [-9.2, 6], [-2, 6.2]]), 6);
    g.mas(pila([[.9, 3.4], [.1, 3.7], [0, 4.4], [.1, 5.3], [.7, 5.7]].map(([d, y]) => aZ(meter(ap, d), y)), NEGRO), arriba()); g.mas(bloque(redondear(plano([[-4.6, -3.7], [-9, -3.8], [-10.4, -1.8], [-10.4, 2.4], [-8.6, 4.6], [-4.6, 4.7]]), .8), 5.5, 5.95, .1, ACANALADO), arriba());
    for (let i = 0; i < 7; i++) g.mas(bloque(caja(4.9, .3, .1), 5.9, 6.12, .05, GRIS), arriba(-7.4, 0, -2.6 + i * 1.05));
    // bulto del pulgar con su botón claro
    const pd = [.78, .42, .46], pp = [3.4, 18.6, -.6];
    g.mas(torno([[3.1, -2.6], [2.7, .6], [2.1, 1.7], [1.5, 1.9]], CUERPO, 40), mirando(pp, pd));
    pieza('c4', 'mango', M(mirando(pp, pd), T(0, 0, 1.8)), [0, 0, 1.6]).mas(torno([[1, -.6], [1, .7], [1.45, .9], [1.45, 1.5], [1.1, 1.75]], CLARO, 72, (r, a, z) => z > .8 && z < 1.6 ? r - .14 * (Math.cos(a * 14) > 0 ? 0 : 1) : r));

    // cabeza
    const CAB = M(T(0, 40.6, -4.4), RX(-17 * rad)), h = pieza('', 'mango', CAB);
    const per = suave([[0, 6.3], [4.6, 6], [7, 3.9], [7.6, .4], [7, -3.2], [4.9, -6], [0, -6.6], [-3.9, -5.9], [-6.2, -3], [-7.4, .4], [-7, 3.9], [-4.6, 6]], 6), esc = (k, dy = 0, kx = k) => per.map(([x, y]) => [x * kx, y * k + dy]);
    h.mas(pila([aZ(esc(.2, -3.4, .26), -13.6), aZ(esc(.4, -3, .44), -13.1), aZ(esc(.6, -2.2, .62), -11.2), aZ(esc(.79, -1.2, .78), -8), aZ(esc(.92, -.5, .9), -4.4), aZ(esc(.97, -.1, .96), -1), aZ(esc(1), -.6), aZ(esc(1.05), 0), aZ(esc(1.05), 2.8), aZ(esc(1.02), 3.2), aZ(esc(.95), 3.2), aZ(esc(.92), 2.4)], CUERPO, true, false));
    h.mas(pila([aZ(esc(.93), 1.9), aZ(esc(.9), 2)], PANEL, false, true)); h.mas(perfil([[-.6, 6.2], [-9, 4.4], [-12, 1.6], [-12, .8], [-.6, 4.6]], 1.3, .5, .3, NEGRO));
    h.mas(bloque(caja(2.2, .5, .2), 1.9, 2.3, .06, CIAN), T(0, 4.7, 0));
    const cara = (x, y, z = 2) => M(CAB, T(x, y, z));
    if (agarre !== 'scg') { // setas y botón rojo de la Kosmosima / EVO
    for (const [id, x, y, r] of [['sa', -3.7, 2, 1.75], ['sd', 3.7, 2, 1.75], ['s2', -.5, -2.3, 1.95]]) { h.mas(torno([[r + .7, 1.8], [r + .7, 2.3], [r + .4, 2.5], [r + .1, 2.1]], NEGRO, 44), T(x, y, 0)); const p = pieza(id, 'mango', cara(x, y, 2.1), [0, 0, 2.1]).mas(cruceta(r, id === 's2' ? ACANALADO : GOMA)); if (id === 's2') p.mini = true; }
    h.mas(torno([[1.75, 1.8], [1.75, 2.4], [1.5, 2.6], [1.35, 2.2]], NEGRO, 36), T(4.6, -2.6, 0)); pieza('cr', 'mango', cara(4.6, -2.6, 2.2), [0, 0, 1.2]).mas(boton(1.3, 1.2, ROJO));
    }
    if (agarre === 'scg') { // 🎯 Space Combat Grip (fotos de la palanca de un amigo del dueño, 2 ene 2027; modelo propio, no de VKB)
      // (se modela para la mano izquierda como el resto: en la derecha se ve en espejo, A1 queda del lado de adentro)
      for (const [id, x, y, r] of [['a1', 3.6, 2.1, 1.7], ['a4', -3.6, 2.1, 1.7]]) { h.mas(cuadro(r * 2 + 1.2, r * 2 + 1.2, .5, NEGRO), T(x, y, 1.6)); const p = pieza(id, 'mango', cara(x, y, 2.2), [0, 0, 2]); p.mas(cuadro(r * 2, r * 2, 1, GOMA)); for (let i = 0; i < 4; i++) p.mas(bloque(caja(r * 1.6, .18, .05), .95, 1.08, .03, HONDO), T(0, -r * .6 + i * r * .4, 0)); }
      h.mas(torno([[2.6, 1.8], [2.6, 2.3], [2.3, 2.5], [2.1, 2.1]], NEGRO, 48), T(-.5, -2.8, 0));
      pieza('a3', 'mango', cara(-.5, -2.8, 2.2), [0, 0, 2.2]).mas(cruceta(2, CLARO));
      h.mas(torno([[1.6, 1.8], [1.6, 2.4], [1.4, 2.6], [1.25, 2.2]], NEGRO, 36), T(4.4, -3.6, 0)); pieza('r2', 'mango', cara(4.4, -3.6, 2.2), [0, 0, 1.2]).mas(boton(1.2, 1.2, ROJO));
      const gat = pieza('gt', 'mango', T(0, 33.2, -9.4), [0, -3.2, -3.4]).mas(perfil([[1.6, 1.6], [-2.6, 1.6], [-3.2, -1.2], [-2.4, -3.8], [-3.3, -6.2], [-1.9, -6.5], [-.2, -4.2], [1.4, -3.2]], 3, .9, .45, ROJO)); gat.mira = [0, 0, -1]; gat.mueve = (l) => RX(-14 * l * rad);
      const dd = pieza('d1', 'mango', mirando([-1.2, 11, -5.7], [-.35, 0, -1]), [0, 0, 1.2]).mas(perfil([[1.4, 1], [-1.4, 1], [-1.4, -1.2], [1.4, -1.2]], 1.8, .6, .3, GRIS)); dd.mira = [0, 0, -1]; dd.mueve = (l) => RX(-12 * l * rad); // palanca del meñique
      return;
    }
    // botón claro del costado de la cabeza, gatillos y botón del meñique
    pieza('cl', 'mango', M(CAB, mirando([-5.2, -2.6, -7.6], [-1, -.25, -.35])), [0, 0, 1.2]).mas(boton(1.25, 1.1, CLARO));
    const gat = pieza('gt', 'mango', T(0, 33.2, -9.4), [0, -3.2, -3.4]).mas(perfil([[1.6, 1.6], [-2.6, 1.6], [-3.2, -1.2], [-2.4, -3.8], [-3.3, -6.2], [-1.9, -6.5], [-.2, -4.2], [1.4, -3.2]], 3, .9, .45, ROJO)); gat.mira = [0, 0, -1]; gat.mueve = (l, m) => RX(-(m.hondo ? 20 : 11) * l * rad);
    const neg = pieza('gn', 'mango', T(0, 33.4, -13.6), [0, -2.6, -2]).mas(perfil([[1.2, 1.8], [-1.2, 1.8], [-1.6, -1], [-2.6, -3.6], [-1.2, -4], [.4, -1.8]], 2.4, .6, .35, NEGRO)); neg.mira = [0, 0, -1]; neg.mueve = (l) => RX(-13 * l * rad);
    const mMe = mirando([-1.2, 11, -5.7], [-.35, 0, -1]); pieza('me', 'mango', mMe, [0, 0, 1.2]).mas(boton(1.15, 1.1, CLARO)); g.mas(torno([[1.9, -1.4], [1.7, .3], [1.4, .4]], NEGRO, 32), mMe); // (sin el marco de la pieza: en ángulo se inclinaría dos veces)
  }

  // ---------- 🎚️ STECS: acelerador doble, solo o con el módulo de adelante ----------
  function stecs(pieza, modulo) {
    const b = pieza('', 'base');
    b.mas(bloque(caja(37, 34, 1.6), -15, -14, .2, CUERPO), arriba()); b.mas(bloque(caja(33.4, 30.6, .8), -14.2, 0, .35, NEGRO), arriba());
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) b.mas(bloque(caja(.7, 5.6, .3), -.1, .06, .03, HONDO), M(T(s * 16.72, -8.6, -10.5 + i * 1.5), RY(s * 90 * rad)));
    if (!modulo) for (const x of [-12, -8.6, 8.6, 12]) b.mas(boton(1.1, .3, CUERPO), T(x, -11.6, 15.3));
    // lomo por donde corren las palancas
    const arco = (r, y) => [...Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * Math.PI) * r, Math.sin(i / 24 * Math.PI) * r * .62 + y]), [-r, -1], [r, -1]];
    for (const [x, w, r] of [[-3.2, 21.4, 11.6]]) b.mas(perfil(arco(r, 0), w, .1, .5, CUERPO), T(x, 0, 0));
    for (const s of [-1, 1]) { b.mas(perfil(arco(11.9, 0), 1.7, .1, .15, HONDO), T(-3.2 + s * 5, 0, 0));
      for (let i = 0; i < 7; i++) { const a = (28 + i * 9) * rad; b.mas(bloque(caja(i % 3 ? 1.1 : 1.8, .28, .1), 0, .14, .03, BLANCA), mirando([-3.2 + s * 7.4, Math.sin(a) * 7.25, Math.cos(a) * 11.65], [0, Math.sin(a) * 1.5, Math.cos(a)])); } }
    // controles de la derecha de la base
    b.mas(bloque(caja(7, 27, .8), -.2, .5, .15, CUERPO), arriba(12.4, 0, 0));
    for (const [id, z] of [['p1', 11.4], ['p2', 8.6]]) for (const [n, x] of [['', 10.8], ['d', 14]]) pieza(id + n, 'base', arriba(x, .5, z), [0, 0, .8]).mas(cuadro(2.6, 1.9, .6, GRIS)).mueve = hunde(.35);
    pieza('p3', 'base', arriba(12.4, .5, 4.6), [0, 0, .9]).mas(boton(1.6, .8, ACANALADO)).mueve = hunde(.45);
    b.mas(torno([[2.9, .4], [2.9, .9], [2.6, 1.1]], NEGRO, 40), arriba(12.4, 0, -1.2)); pieza('p4', 'base', arriba(12.4, .9, -1.2), [0, 0, 3.4]).mas(torno([[2.3, 0], [2.2, .8], [1.8, 1]], CLARO, 40)).mas(bloque(caja(1.8, 4.6, .7), .6, 3.2, .4, CLARO), RZ(25 * rad)).mueve = (l) => RZ(-35 * l * rad);
    b.mas(torno([[2.2, .4], [2.2, 1], [1.9, 1.2]], NEGRO, 40), arriba(12.4, 0, -7)); pieza('p5', 'base', arriba(12.4, .9, -7), [0, 0, 1.3]).mas(boton(1.7, 1.2, ROJO)); pieza('p6', 'base', arriba(12.4, .5, -11.4), [0, 0, .8]).mas(boton(.95, .7, GRIS)).mueve = hunde(.35);
    for (const x of [-9, -3.2, 2.6]) { b.mas(torno([[1.5, .2], [1.5, 2.2], [1.3, 2.4], [.8, 2.3]], METAL, 90, (r, a, z) => z > .3 && z < 2.2 ? r - .1 * (Math.cos(a * 18) > 0 ? 0 : 1) : r), arriba(x, 0, -13.2)); } // ajuste de dureza

    // palancas: todo esto gira junto
    const g = pieza('', 'acel'), X0 = -3.2, CEN = M(T(X0, 25.6, 0), RZ(5 * rad)), pz = (id, m, ancla) => pieza(id, 'acel', M(CEN, m), ancla);
    for (const s of [-1, 1]) { g.mas(perfil([[-3.4, 4], [3.4, 4], [3, 21], [-3, 21]], 1.2, .4, .2, CUERPO), T(X0 + s * 5, 0, 0)); g.mas(perfil([[-2.6, 8], [2.6, 8], [2.6, 21], [-2.6, 21]], 2.6, .4, .3, NEGRO), T(X0 + s * 7.4, 0, 0)); g.mas(boton(.8, .5, METAL), T(X0 + s * 1.7, 12, 3)); g.mas(perfil([[-1.6, 10.6], [2.8, 10.6], [2.8, 13.4], [-1.6, 13.4]], 1.7, .3, .2, NEGRO), T(X0 + s * 1.7, 0, 0)); }
    const tubo = RY(90 * rad), R = 6.2; // el eje del cilindro queda de lado
    for (const s of [-1, 1]) {
      const x = s * 6.7;
      g.mas(torno([[R - .4, -6.2], [R, -5.9], [R, -5], [R, 5], [R, 5.9], [R - .4, 6.2]], CUERPO, 120), M(CEN, T(x, 0, 0), tubo));
      // goma acanalada arriba y hacia ti
      const reja = (r) => Array.from({ length: 53 }, (_, i) => { const a = (-28 + i * 2.6) * rad, q = r + (i % 4 < 2 ? .22 : 0); return [Math.cos(a) * q, Math.sin(a) * q]; }), banda = [...reja(R + .12), ...reja(R - 1.4).reverse()];
      const cinta = bandaExtruida(banda, 10.6, ACANALADO); g.mas(cinta, M(CEN, T(x, 0, 0)));
      g.mas(perfil([[-5.2, -1], [5.4, -1], [4.8, -7.6], [3.2, -9.4], [-3.6, -9.4], [-5.6, -6]], 11.8, 1, .5, NEGRO), M(CEN, T(x, 0, 0)));
    }
    g.mas(torno([[7.7, -.5], [8.3, -.2], [8.3, .4], [7.9, .8], [6, 1], [5.4, .7], [3.4, .3]], CUERPO, 80), M(CEN, T(-13, 0, 0), RY(-90 * rad))); // tope izquierdo
    pz('r2', M(T(-13.9, 0, 0), RY(-90 * rad)), [0, 0, 2]).mas(torno([[3.1, -.4], [3.1, 1.3], [2.7, 1.7], [1.6, 1.6]], ACANALADO, 120, (r, a, z) => z < 1.4 ? r - .2 * (Math.cos(a * 20) > 0 ? 0 : 1) : r)).mueve = (l, m) => RZ((/a$/.test(m.de || '') ? -30 : 30) * l * rad);
    // cara derecha, la del pulgar
    const D = M(T(13, 0, 0), RY(90 * rad)), dcara = suave([[-6.6, 1.5], [-4.8, 5.4], [0, 7.2], [4.8, 5.4], [6.6, 1], [5.4, -4], [3.2, -8.2], [0, -9.8], [-3.6, -8.2], [-5.8, -3.6]], 6);
    g.mas(pila([aZ(meter(dcara, .5), -.6), aZ(dcara, -.2), aZ(dcara, .5), aZ(meter(dcara, .3), .9)], CUERPO), M(CEN, D)); g.mas(aro(6.9, .5, 1, NEGRO, 60, 8, 6.9), M(CEN, D, T(0, .4, 0)));
    for (const [id, x, y, r] of [['s2', 1, 2.7, 2.2], ['s3', .6, -4, 1.9]]) { g.mas(torno([[r + .8, .6], [r + .8, 1.2], [r + .5, 1.4], [r + .1, 1]], NEGRO, 44), M(CEN, D, T(x, y, 0))); pz(id, M(D, T(x, y, 1.1)), [0, 0, 2.1]).mas(cruceta(r, GOMA)); }
    for (const [id, x, y] of [['e1', -4.1, 1.4], ['e2', -3.2, -5.6]]) pz(id, M(D, T(x, y, .8)), [0, 0, 1.3]).mas(boton(1.15, 1.2, ACANALADO));
    // lado que mira hacia ti
    pz('r1', mirando([10.4, -5.6, 5], [.5, .1, 1]), [0, 0, 3.6]).mas(torno([[1.7, -1.4], [1.9, .8], [1.4, 1.2]], CUERPO, 36)).mas(torno([[2.1, 1.2], [2.1, 3.1], [1.7, 3.5]], ACANALADO, 96, (r, a, z) => z > 1.3 && z < 3 ? r - .2 * (Math.cos(a * 16) > 0 ? 0 : 1) : r)).mueve = (l, m) => RZ((/a$/.test(m.de || '') ? -30 : 30) * l * rad);
    for (const [id, s] of [['tl', -1], ['tr', 1]]) pz(id, T(s * 3.3, -3.6, 5.6), [0, -1, 3]).mas(perfil([[-1, 1.4], [1.2, 1.2], [3.4, -1.4], [2.6, -2.2], [.2, -.8], [-1, -.8]], 4.8, .4, .3, NEGRO)).mueve = (l) => RX(16 * l * rad);
    pz('gl', T(-11.4, -7, 4.4), [0, 0, 1.6]).mas(cuadro(2.4, 2.8, 1.4, GRIS)).mueve = hunde(.5);
    // lado de los dedos (atrás)
    const at = (x, y) => mirando([x, y, -5.3], [0, .12, -1]);
    for (const [id, x] of [['en', 3.6], ['rt', -4.4]]) { g.mas(torno([[1.8, -.8], [1.8, .9], [1.5, 1.1]], NEGRO, 36), M(CEN, mirando([x, 1.6, -5.4], [0, .3, -1]))); pz(id, mirando([x, 1.6, -5.9], [0, .3, -1]), [0, 0, 1.7]).mas(boton(1.3, 1.5, ACANALADO)); }
    g.mas(torno([[2.7, -1], [2.7, .5], [2.4, .7]], NEGRO, 40), M(CEN, at(8.4, -3.4))); pz('m1', M(at(8.4, -3.4), T(0, 0, .4)), [0, 0, 2.1]).mas(cruceta(2, GOMA));
    for (const [id, x] of [['q1', 2.9], ['q2', -3]]) pz(id, at(x, -3.2), [0, -1.4, 2.4]).mas(bloque(redondear([[-1.5, 1.8], [1.5, 1.8], [1.2, -4.8], [-1.2, -4.8]], .9), -.4, 1.5, .4, NEGRO)).mas(bloque(caja(2.2, 2.6, .5), 1.4, 1.8, .1, GRIS), T(0, .2, 0)).mueve = (l) => RX(10 * l * rad);
    g.mas(perfil([[-4, -1], [-7.6, -1.4], [-7.4, -8], [-4, -8.4]], 3.4, .8, .4, NEGRO), M(CEN, T(-9.6, 0, 0))); pz('ro', mirando([-9.6, -1.1, -5.9], [0, 1, -.25]), [0, 0, 1.6]).mas(boton(1.45, 1.5, ROJO));

    if (!modulo) return;
    // módulo de adelante: interruptores, perillas y teclas
    const Z = 27.6, m0 = (x, z) => arriba(x, -4.6, z);
    b.mas(bloque(caja(37, 26, 1.4), -15, -14, .2, CUERPO), arriba(0, 0, Z + 1.4)); b.mas(perfil([[15.2, -14.2], [15.2, -4], [17.5, -4.6], [40, -4.6], [40.4, -5.2], [40.4, -14.2]], 33.4, .5, .35, NEGRO));
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.mas(bloque(caja(.7, 4.4, .3), -.1, .06, .03, HONDO), M(T(s * 16.72, -9.8, 19 + i * 1.5), RY(s * 90 * rad)));
    b.mas(bloque(caja(12, 19, .5), 0, .22, .06, PANEL), m0(-5.4, 28.6)); b.mas(bloque(caja(9.8, 19, .5), 0, .22, .06, PANEL), m0(6, 28.6)); for (const [x, w] of [[-5.4, 12], [6, 9.8]]) for (const z of [19.3, 37.9]) b.mas(bloque(caja(w - .8, .16, .05), .2, .27, .02, BLANCA), m0(x, z));
    const palanquita = (id, x, z, m) => { b.mas(torno([[1.2, 0], [1.2, .5], [.9, .7]], METAL, 30), m0(x, z)); pieza(id, 'base', m0(x, z), [0, 0, 4]).mas(torno([[.45, 0], [.6, 3], [.75, 3.8], [.4, 4.1]], m, 24), RX(-14 * rad)).mueve = (l) => RX(28 * l * rad); };
    palanquita('t1', -13.8, 21.6, METAL); pieza('t2', 'base', m0(-13.8, 32), [0, 0, 3]).mas(perfil([[-1.6, 0], [1.6, 0], [.9, 2.9], [-.9, 2.9]], 2.6, .5, .3, CLARO), RX(90 * rad)).mueve = (l) => RX(20 * l * rad);
    for (const [id, z] of [['v1', 23.6], ['v2', 32.6]]) pieza(id, 'base', m0(-5.4, z), [0, 0, 4.2]).mas(torno([[2.9, .1], [2.7, .9], [1.9, 1.2], [1.8, 3.8], [1.4, 4.1]], CLARO, 96, (r, a, y) => y > 1.4 && y < 3.7 ? r - .16 * (Math.cos(a * 14) > 0 ? 0 : 1) : r)).mueve = (l, m) => RZ((/a$/.test(m.de || '') ? -30 : 30) * l * rad);
    [['i1', 3.7, 22], ['i2', 8.3, 22], ['i3', 3.7, 26.4], ['i4', 8.3, 26.4]].forEach(([id, x, z], i) => { b.mas(bloque(caja(3.7, 3.6, .4), 0, .5, .1, HONDO), m0(x, z)); pieza(id, 'base', m0(x, z), [0, 0, 1.7]).mas(cuadro(3, 2.9, 1.5, i < 2 ? CLARO : GRIS)).mueve = (l) => RX(12 * l * rad); });
    pieza('i5', 'base', m0(6, 32.6), [0, 0, 1.3]).mas(boton(1.5, 1.2, ROJO));
    for (let i = 0; i < 5; i++) pieza('j' + (i + 1), 'base', m0(13.7, 20.6 + i * 3.9), [0, 0, 1]).mas(cuadro(4, 2.9, .9, GRIS)).mueve = hunde(.4);
  }
  // ---------- 🕹️ Palanca de 16 botones para las dos manos (como la T.16000M: misma distribución, forma propia) ----------
  // Gatillo, seta y tres botones en la cabeza, seis botones en cada ala de la base y el acelerador deslizable al frente.
  function t16(pieza) {
    const b = pieza('', 'base');
    // base hexagonal en capas, con patas de goma
    const hexa = (r, k = 1) => Array.from({ length: 6 }, (_, i) => { const a = (i * 60 + 30) * rad; return [Math.cos(a) * r * 1.18 * k, Math.sin(a) * r * k]; });
    b.mas(pila([aZ(suave(hexa(15.6), 3), -14.2), aZ(suave(hexa(15.6), 3), -12.6), aZ(suave(hexa(14.6), 3), -10.4), aZ(suave(hexa(12.2), 3), -7.6), aZ(suave(hexa(9.6), 3), -5.4), aZ(suave(hexa(8.4), 3), -4.6)], CUERPO), arriba());
    b.mas(aro(14.9 * 1.18, .16, -12.5, CIAN, 6 * 12, 8, 14.9), arriba()); // filo cian alrededor
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * rad; b.mas(torno([[1.7, -15], [1.7, -14.2]], GOMA, 24), arriba(Math.cos(a) * 15.5, 0, Math.sin(a) * 13)); }
    // alas con seis botones cada una, en 3 columnas × 2 filas del lado de adelante (k1-k6 a la izquierda, k7-k12 a la derecha)
    for (const sl of [-1, 1]) {
      const ala = suave(plano([[sl * 7.4, -1.6], [sl * 17.4, -.4], [sl * 18, 9.8], [sl * 7.8, 11]]), 4);
      b.mas(bloque(ala, -12.6, -8.6, .8, NEGRO), arriba());
      b.mas(bloque(meter(ala, .6), -8.7, -8.4, .1, PANEL), arriba());
      for (let f = 0; f < 2; f++) for (let c = 0; c < 3; c++) {
        const n = (sl < 0 ? 1 : 7) + f * 3 + c, x = sl * (9.9 + c * 3.4), z = 2.2 + f * 4.6;
        b.mas(torno([[1.35, -8.5], [1.35, -8.2], [1.15, -8.05]], HONDO, 28), arriba(x, 0, z));
        pieza('k' + n, 'base', arriba(x, -8.1, z), [0, 0, .9]).mas(boton(1.05, .75, (f + c) % 2 ? GRIS : CLARO)).mueve = hunde(.3);
      }
    }
    // acelerador deslizable al frente de la base (hacia ti), en su riel: la pieza «z» corre adelante y atrás
    b.mas(bloque(suave(plano([[-3.8, 6.4], [3.8, 6.4], [4.4, 15.4], [0, 17.6], [-4.4, 15.4]]), 3), -12.6, -10.2, .5, NEGRO), arriba());
    b.mas(bloque(caja(1, 8.6, .4), -10.3, -10.05, .05, HONDO), arriba(0, 0, 10.6));
    for (let i = 0; i < 5; i++) b.mas(bloque(caja(.9, .16, .05), -10.25, -10.08, .02, CIAN), arriba(-2.8, 0, 7 + i * 1.7));
    pieza('z', 'base', M(ARRIBA, T(0, -10.4, -10.2)), [0, -1.4, 3.2]).mas(bloque(caja(1.2, 1.2, .3), 0, 1.6, .1, NEGRO))
      .mas(pila([aZ(caja(5.6, 3, .7), 1.2), aZ(caja(6, 3.4, .8), 1.6), aZ(caja(6, 3.4, .8), 2.5), aZ(caja(5.6, 3, .75), 2.9), aZ(caja(4.6, 2, .6), 3)], GOMA))
      .mas(bloque(caja(4.4, .3, .1), 2.9, 3.08, .05, CIAN));
    // collar del centro con el aro de la Orden
    b.mas(pila([aZ(suave(hexa(7.4), 2), -4.7), aZ(suave(hexa(7.4), 2), -1.4), aZ(suave(hexa(6.4), 2), -.2), aZ(suave(hexa(5.2), 2), .2)], NEGRO), arriba());
    b.mas(aro(5.6, .14, -1, CIAN, 64, 8), arriba());
    // mango simétrico, un poco inclinado hacia ti, con huecos para los dedos al frente
    const g = pieza('', 'mango');
    g.mas(torno([[2.4, -1], [2.4, 3], [3.2, 3.4], [3.4, 4.6]], METAL, 48), arriba());
    const ov = (rx, ry, cy, h, surco = 0, n = 64) => aZ(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), si = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .78 * rx, Math.sign(si) * Math.abs(si) ** .78 * ry + cy + (si > 0 ? surco * si * si : 0)]; }), h);
    const capas = Array.from({ length: 26 }, (_, i) => { const h = 4.4 + i * 1.15, t = i / 25; return ov(3.7 + .5 * Math.sin(t * Math.PI), 4.6 + .4 * Math.sin(t * Math.PI), 1.1 * t, h, h > 9 && h < 27 ? .38 * Math.cos((h - 9) / 6 * 2 * Math.PI) : 0); });
    g.mas(pila(capas, (i, k) => { const a = (i + .5) / 64 * 360; return a > 200 && a < 340 && k > 2 && k < 22 ? GOMA : CUERPO; }), arriba());
    // apoyo de la palma: un plato ancho abajo del mango (se mueve con él)
    const palma = suave(Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 2 * Math.PI; return [Math.cos(t) * 9.6, Math.sin(t) * 8.2 - 2]; }), 6);
    g.mas(pila([aZ(meter(palma, 1.2), 4.2), aZ(palma, 4.9), aZ(palma, 5.5), aZ(meter(palma, .6), 5.9), aZ(meter(palma, 2.6), 6.2)], NEGRO), arriba());
    g.mas(aro(8.9, .1, 5.2, CIAN, 64, 6, 7.5), M(arriba(), T(0, -2, 0)));
    // cabeza: plana arriba, con la seta al centro y un botón a cada lado
    const CAB = M(T(0, 36.6, 2.2), RX(-12 * rad)), h = pieza('', 'mango', CAB);
    const per = suave([[0, 4.8], [4.4, 4.4], [5.8, 1.6], [5.6, -2.2], [3.6, -5.2], [0, -6], [-3.6, -5.2], [-5.6, -2.2], [-5.8, 1.6], [-4.4, 4.4]], 6), esc = (k, dy = 0) => per.map(([x, y]) => [x * k * 1.12, (y * k + dy) * 1.12]);
    h.mas(pila([aZ(esc(.62, -1), -6.4), aZ(esc(.86, -.4), -4), aZ(esc(1), -1.6), aZ(esc(1.03), .8), aZ(esc(.98), 1.6), aZ(esc(.9), 1.9)], CUERPO, true, false));
    h.mas(pila([aZ(esc(.86), 1.8), aZ(esc(.82), 1.9)], PANEL, false, true));
    h.mas(bloque(caja(3.4, .45, .2), 1.8, 2.1, .05, CIAN), T(0, 3.7, 0));
    const cara = (x, y, z = 2) => M(CAB, T(x, y, z));
    h.mas(torno([[2.5, 1.6], [2.5, 2.1], [2.2, 2.3], [1.9, 2]], NEGRO, 44), T(0, .4, 0));
    pieza('s2', 'mango', cara(0, .4, 1.9), [0, 0, 2.1]).mas(cruceta(1.85, GOMA));
    for (const [id, x] of [['c1', -4], ['c2', 4]]) { h.mas(torno([[1.45, 1.4], [1.45, 1.95], [1.25, 2.1], [1.05, 1.8]], NEGRO, 36), T(x, -.6, 0)); pieza(id, 'mango', cara(x, -.6, 1.95), [0, 0, 1.1]).mas(boton(1.05, .9, CLARO)); }
    // botón grande del pulgar, en la pendiente de adelante
    const bp = M(CAB, T(0, -4.3, 1.7), RX(-8 * rad));
    h.mas(bloque(caja(4.6, 2.4, 1.1, 6), -.4, .3, .1, NEGRO), M(T(0, -4.3, 1.7), RX(-8 * rad)));
    pieza('c4', 'mango', M(bp, T(0, 0, .3)), [0, 0, 1]).mas(bloque(caja(3.8, 1.7, .8, 6), -.3, .75, .3, ROJO)).mueve = hunde(.35);
    // gatillo
    const gat = pieza('gt', 'mango', T(0, 30.2, -5.4), [0, -2.4, -2.8]).mas(perfil([[1.4, 1.4], [-2.2, 1.4], [-2.8, -1], [-2, -3.4], [-2.9, -5.6], [-1.6, -5.8], [-.1, -3.8], [1.2, -2.8]], 2.8, .8, .4, ROJO));
    gat.mira = [0, 0, -1]; gat.mueve = (l) => RX(-14 * l * rad);
  }

  // cinta curva de lado a lado (el contorno es hueco, así que las tapas van por tramos)
  function bandaExtruida(p, w, m) {
    const n = p.length / 2, o = [], q = (i, s) => [s * w / 2, p[i][1], p[i][0]]; // contorno [z, y]
    for (let i = 0; i + 1 < n; i++) { const a = i, b = i + 1, c = p.length - 1 - b, d = p.length - 1 - a;
      o.push([q(a, -1), q(b, -1), q(b, 1), m], [q(a, -1), q(b, 1), q(a, 1), m]); for (const s of [-1, 1]) o.push(...(s < 0 ? [[q(a, s), q(c, s), q(b, s), m], [q(a, s), q(d, s), q(c, s), m]] : [[q(a, s), q(b, s), q(c, s), m], [q(a, s), q(c, s), q(d, s), m]])); }
    for (const [a, d] of [[0, p.length - 1], [n - 1, n]]) o.push([q(a, -1), q(a, 1), q(d, 1), m], [q(a, -1), q(d, 1), q(d, -1), m]);
    return o;
  }

  const dos = (...l) => Object.fromEntries(l.flatMap((r) => [[r + 'a', r], [r + 'b', r]])); // ruedas: dos puntos (arriba y abajo) en la misma pieza
  const anclas2 = (y, z, ...l) => Object.fromEntries(l.flatMap((r) => [[r + 'a', [0, y, z]], [r + 'b', [0, -y, z]]]));
  Object.assign(Ignis3D.modelos, {
    t16: { armar: (p) => t16(p), centro: [0, 12, 0], lejos: 150, vistas: { frente: [0, 24], atras: [180, 12], lado: [62, 14] },
      fichas: { rotz: ['mango', [0, 8, 6.4]] } },
    gladiator: { armar: (p) => gladiator(p), centro: [0, 13, -1], lejos: 146, espejo: true, vistas: { frente: [0, 22], atras: [180, 10], lado: [62, 14] },
      alias: { gt2: 'gt', ...dos('w1', 'w2', 'w3') }, ancla2: { gt2: [.9, -5.4, -3], ...anclas2(1.7, 2.6, 'w1', 'w2', 'w3') }, fichas: { rotz: ['mango', [0, 6.4, 7.4]] } },
    gladiator_ac: { armar: (p) => gladiator(p, '', true), centro: [-4, 13, -1], lejos: 150, espejo: true, vistas: { frente: [0, 22], atras: [180, 10], lado: [62, 14] },
      alias: { gt2: 'gt', ...dos('w1', 'w2', 'w3') }, ancla2: { gt2: [.9, -5.4, -3], ...anclas2(1.7, 2.6, 'w1', 'w2', 'w3') }, fichas: { rotz: ['mango', [0, 6.4, 7.4]] } },
    scg: { armar: (p) => gladiator(p, 'scg'), centro: [0, 13, -1], lejos: 146, espejo: true, vistas: { frente: [0, 22], atras: [180, 10], lado: [62, 14] },
      alias: { gt2: 'gt', ...dos('w1', 'w2', 'w3') }, ancla2: { gt2: [.9, -5.4, -3], ...anclas2(1.7, 2.6, 'w1', 'w2', 'w3') }, fichas: { rotz: ['mango', [0, 6.4, 7.4]] } },
    stecs: { armar: (p) => stecs(p, false), centro: [0, 7, 0], lejos: 128, vistas: { frente: [24, 24], atras: [180, 16], lado: [84, 14] },
      alias: dos('r1', 'r2'), ancla2: { r1a: [0, 1.6, 3.6], r1b: [0, -1.6, 3.6], r2a: [0, 1.9, 1.8], r2b: [0, -1.9, 1.8] }, fichas: { motor: ['acel', [-3.2, 15, 4]] } },
    stem: { armar: (p) => stecs(p, true), centro: [0, 5, 9], lejos: 170, sombra: 52, vistas: { frente: [28, 30], atras: [180, 16], lado: [84, 18] },
      alias: dos('r1', 'r2', 'v1', 'v2'), ancla2: { r1a: [0, 1.6, 3.6], r1b: [0, -1.6, 3.6], r2a: [0, 1.9, 1.8], r2b: [0, -1.9, 1.8], v1a: [-1.7, 0, 4], v1b: [1.7, 0, 4], v2a: [-1.7, 0, 4], v2b: [1.7, 0, 4] }, fichas: { motor: ['acel', [-3.2, 15, 4]] } },
  });

  // Puntos para el configurador: id, forma, nombre y 1 si está atrás. Los que se llaman igual que en el dibujo plano comparten su número.
  const ruedas = (id, n) => [[id + 'a', 'p', `${n}: hacia arriba`], [id + 'b', 'p', `${n}: hacia abajo`]];
  Ignis3D.puntos = {
    t16: [['s2', 'h', 'Seta de arriba'], ['c1', 'b', 'Botón izquierdo de la cabeza'], ['c2', 'b', 'Botón derecho de la cabeza'], ['c4', 'b', 'Botón grande del pulgar'],
      ...Array.from({ length: 12 }, (_, i) => ['k' + (i + 1), 'b', `Base: botón ${i + 1} (${i < 6 ? 'ala izquierda' : 'ala derecha'})`]), ['gt', 'p', 'Gatillo', 1]],
    gladiator: [['sa', 'h', 'Seta de arriba, lado de afuera'], ['s2', 'h', 'Seta del centro'], ['sd', 'h', 'Seta de arriba, lado de adentro'], ['cr', 'b', 'Botón rojo'], ['c4', 'b', 'Botón claro del pulgar'],
      ['k2', 'b', 'Base: tecla izquierda'], ['k1', 'b', 'Base: tecla del centro'], ['k3', 'b', 'Base: tecla derecha'], ...ruedas('w1', 'Base, rueda izquierda'), ...ruedas('w2', 'Base, rueda del centro'), ...ruedas('w3', 'Base, rueda derecha'),
      ['gt', 'p', 'Gatillo rojo: primera etapa', 1], ['gt2', 'p', 'Gatillo rojo: hasta el fondo', 1], ['gn', 'p', 'Gatillo negro', 1], ['cl', 'b', 'Botón claro de la cabeza', 1], ['me', 'b', 'Botón del meñique', 1]],
    stecs: [['s2', 'h', 'Seta de arriba'], ['s3', 'h', 'Seta de abajo'], ['e1', 'b', 'Botón gris de arriba'], ['e2', 'b', 'Botón gris de abajo'], ...ruedas('r1', 'Perilla de la derecha'), ['tl', 'p', 'Gatillo izquierdo'], ['tr', 'p', 'Gatillo derecho'], ['gl', 'b', 'Seguro del mango izquierdo'],
      ['p1', 'b', 'Base: tecla 1'], ['p1d', 'b', 'Base: tecla 2'], ['p2', 'b', 'Base: tecla 3'], ['p2d', 'b', 'Base: tecla 4'], ['p3', 'b', 'Base: botón redondo'], ['p4', 'b', 'Base: perilla clara'], ['p5', 'b', 'Base: botón rojo'], ['p6', 'b', 'Base: botón chico del fondo'],
      ['en', 'b', 'Botón de los dedos, mango derecho', 1], ['rt', 'b', 'Botón de los dedos, mango izquierdo', 1], ['m1', 'h', 'Seta de los dedos', 1], ['q1', 'p', 'Pestaña derecha de los dedos', 1], ['q2', 'p', 'Pestaña izquierda de los dedos', 1], ['ro', 'b', 'Botón rojo del mango izquierdo', 1], ...ruedas('r2', 'Rueda del extremo izquierdo').map((x) => [...x, 1])],
  };
  Ignis3D.puntos.gladiator_ac = Ignis3D.puntos.gladiator;
  Ignis3D.puntos.scg = [['a1', 'h', 'Seta A1 (arriba, lado de adentro)'], ['a4', 'h', 'Seta A4 (arriba, lado de afuera)'], ['a3', 'h', 'Minipalanca A3 (centro)'], ['r2', 'b', 'Botón rojo'],
    ...Ignis3D.puntos.gladiator.filter(([id]) => /^(k\d|w\d)/.test(id)), ['gt', 'p', 'Gatillo rojo: primera etapa', 1], ['gt2', 'p', 'Gatillo rojo: hasta el fondo', 1], ['c4', 'b', 'Botón blanco del pulgar'], ['d1', 'p', 'Palanca del meñique', 1]];
  Ignis3D.puntos.stem = [...Ignis3D.puntos.stecs.slice(0, 18), ['t1', 'b', 'Módulo: palanquita'], ['t2', 'b', 'Módulo: selector claro'], ...ruedas('v1', 'Módulo, perilla de arriba'), ...ruedas('v2', 'Módulo, perilla de abajo'), ['i1', 'b', 'Módulo: interruptor 1'], ['i2', 'b', 'Módulo: interruptor 2'], ['i3', 'b', 'Módulo: interruptor 3'], ['i4', 'b', 'Módulo: interruptor 4'], ['i5', 'b', 'Módulo: botón rojo'], ...[1, 2, 3, 4, 5].map((n) => ['j' + n, 'b', `Módulo: tecla ${n}`]), ...Ignis3D.puntos.stecs.slice(18)];
})();
