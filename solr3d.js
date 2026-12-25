// Palanca en 3D (muestra). Modelo propio de la Orden, armado aquí con código: sin librerías, sin internet y sin modelos de ningún fabricante.
// Los demás mandos en 3D están en mandos3d.js (se anotan en Ignis3D.modelos). Ignis3D.crear(espejo, cual) → { canvas, mover(ejes), apretar(lista), camara(vista), girar(dx, dy), proyectar(id), alDibujar }
(() => {
  'use strict';
  // ---------- matrices (columna por columna, como WebGL) ----------
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; o[c * 4 + f] = s; } return o; };
  const M = (...l) => l.reduce(por);
  const T = (x, y, z) => { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; };
  const E = (x, y, z) => { const m = I(); m[0] = x; m[5] = y; m[10] = z; return m; };
  const RX = (a) => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
  const RY = (a) => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
  const RZ = (a) => { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
  const pto = (m, [x, y, z], w = 1) => [0, 1, 2, 3].map((f) => m[f] * x + m[4 + f] * y + m[8 + f] * z + m[12 + f] * w);
  const rad = Math.PI / 180, ARRIBA = RX(-90 * rad); // las piezas se modelan con Z hacia afuera

  // ---------- formas ----------
  const suave = (p, n = 6) => { // curva cerrada que pasa por los puntos
    const o = []; for (let i = 0; i < p.length; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => p[(i + k + p.length) % p.length]);
      for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } }
    return ccw(o); };
  const ccw = (p) => { let s = 0; p.forEach(([x, y], i) => { const q = p[(i + 1) % p.length]; s += x * q[1] - q[0] * y; }); return s < 0 ? p.slice().reverse() : p; };
  const circ = (r, n = 40, ry = r) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * ry]);
  const caja = (w, h, r = .4, n = 4) => { const o = []; for (const [sx, sy, a] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= n; i++) { const g = (a + i / n * 90) * rad; o.push([sx * (w / 2 - r) + Math.cos(g) * r, sy * (h / 2 - r) + Math.sin(g) * r]); } return o; };
  const redondear = (p, r, n = 4) => { // esquinas redondeadas de un polígono
    p = ccw(p); const o = []; p.forEach((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], va = [a[0] - b[0], a[1] - b[1]], vc = [c[0] - b[0], c[1] - b[1]], la = Math.hypot(...va), lc = Math.hypot(...vc), k = Math.min(r, la / 2.1, lc / 2.1);
      const s = [b[0] + va[0] / la * k, b[1] + va[1] / la * k], f = [b[0] + vc[0] / lc * k, b[1] + vc[1] / lc * k];
      for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; o.push([0, 1].map((q) => u * u * s[q] + 2 * u * t * b[q] + t * t * f[q])); } }); return o; };
  const meter = (p, d) => p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], n = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
    const e = n(a, b), f = n(b, c), x = e[0] + f[0], y = e[1] + f[1], l = Math.hypot(x, y) || 1, k = Math.min(1.8, 2 / l); return [b[0] + x / l * d * k, b[1] + y / l * d * k]; });
  const aZ = (p, z) => p.map(([x, y]) => [x, y, z]);
  // pila de anillos → triángulos [a, b, c, material]; mat puede ser función (i, capa, centro)
  function pila(an, mat, tapaA = true, tapaB = true) {
    const o = [], n = an[0].length, m = (...x) => typeof mat === 'function' ? mat(...x) : mat;
    for (let k = 0; k + 1 < an.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = an[k][i], b = an[k][j], c = an[k + 1][j], d = an[k + 1][i], q = m(i, k); o.push([a, b, c, q], [a, c, d, q]); }
    const tapa = (p, al) => { const c = [0, 1, 2].map((e) => p.reduce((s, x) => s + x[e], 0) / n); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; o.push(al ? [c, a, b, m(i, an.length)] : [c, b, a, m(i, -1)]); } };
    if (tapaA) tapa(an[0], false); if (tapaB) tapa(an[an.length - 1], true);
    return o;
  }
  const bloque = (p, z0, z1, b, mat, pasos = 4) => { p = ccw(p); const l = [aZ(p, z0)]; for (let i = 0; i <= pasos; i++) { const g = i / pasos * 90 * rad; l.push(aZ(meter(p, b * (1 - Math.cos(g))), z1 - b + b * Math.sin(g))); } return pila(l, mat); };
  const torno = (perfil, mat, n = 56, forma = (r) => r) => pila(perfil.map(([r, z]) => Array.from({ length: n }, (_, i) => { const g = i / n * 2 * Math.PI, q = forma(r, g, z); return [Math.cos(g) * q, Math.sin(g) * q, z]; })), mat);
  const aro = (R, r, z, mat, n = 72, m = 10, ry = R) => { const o = [], p = (i, j) => { const a = i / n * 2 * Math.PI, b = j / m * 2 * Math.PI; return [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(a) * (ry + Math.cos(b) * r), z + Math.sin(b) * r]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); o.push([a, b, c, mat], [a, c, d, mat]); } return o; };

  // ---------- materiales: r, g, b, aspereza, metal, luz ----------
  const BLANCO = [.70, .71, .73, .36, 0, 0], GRIS = [.40, .42, .45, .4, 0, 0], NEGRO = [.030, .033, .038, .46, 0, 0], GOMA = [.022, .024, .028, .78, 0, 0], PANEL = [.030, .034, .040, .5, 0, 0], HONDO = [.006, .007, .009, .6, 0, 0],
    NARANJA = [.82, .135, .006, .33, 0, 0], METAL = [.42, .44, .47, .34, .45, 0], CIAN = [.10, .80, 1, .4, 0, 1.6], BRILLO = [.010, .013, .018, .08, 0, 0], BLANCA = [.85, .87, .9, .5, 0, .25];

  // ---------- el modelo (palanca izquierda; la derecha es su espejo) ----------
  function modelo() {
    const piezas = [], pieza = (id, grupo, marco = I(), ancla = null) => { const p = { id, grupo, marco, tris: [], ancla }; p.mas = (t, m = I()) => { for (const [a, b, c, q] of t) p.tris.push([pto(m, a).slice(0, 3), pto(m, b).slice(0, 3), pto(m, c).slice(0, 3), q]); return p; }; piezas.push(p); return p; };
    const plano = (l) => l.map(([x, z]) => [x, -z]); // x, z del suelo → x, y de la pieza
    // Base
    const b = pieza('', 'base', ARRIBA), octo = redondear(plano([[-20.5, -15], [20.5, -15], [24.3, -11], [25, 17.5], [15.8, 24], [-15.8, 24], [-25, 17.5], [-24.3, -11]]), 1.1);
    b.mas(bloque(meter(octo, 1.3), -8, -5.8, .2, NEGRO)); b.mas(pila([aZ(meter(octo, .5), -6.4), aZ(octo, -5.9), aZ(octo, -.55), aZ(meter(octo, .16), -.16), aZ(meter(octo, .55), 0)], BLANCO));
    b.mas(bloque(redondear(plano([[-8.6, -14.2], [8.6, -14.2], [10.2, -8.5], [10.9, 23], [-10.9, 23], [-10.2, -8.5]]), .8), -.5, .28, .14, PANEL));
    for (const s of [-1, 1]) {
      b.mas(bloque(redondear(plano([[s * 24.3, 11.6], [s * 24.4, 17], [s * 15.6, 23.2], [s * 12.6, 23.2]]), .5), -.4, .2, .12, PANEL));
      b.mas(bloque(redondear(plano([[s * 23.6, -10], [s * 23.7, -7.2], [s * 17.6, -14.2], [s * 20.2, -14.2]]), .4), -.4, .2, .12, PANEL));
      b.mas(aro(2.75, .07, .06, GRIS, 48, 6), T(s * 17, -10.4, 0));
    }
    b.mas(aro(9.5, .26, .42, CIAN)); b.mas(torno([[9.2, .2], [9.2, .42], [8.8, .5], [7.2, .3], [6.2, -.1]], NEGRO, 72));
    for (let i = 0; i < 4; i++) b.mas(torno([[.34, .3], [.34, .46], [.26, .52]], METAL, 14), T(Math.cos((45 + i * 90) * rad) * 8.05, Math.sin((45 + i * 90) * rad) * 8.05, 0));
    b.mas(bloque(caja(18.4, 11.6, .7), 0, .62, .2, PANEL), T(0, -16.6, 0)); b.mas(bloque(caja(16.6, 9.8, .5), .3, .66, .04, BRILLO), T(0, -16.6, 0)); // pantalla
    b.mas(bloque(caja(2, 10.4, .4), .3, .72, .04, HONDO), T(0, -16.2, 0));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.mas(bloque(caja(1.1, .14, .05), .3, .74, .02, CIAN), T(s * 2.1, -12.4 - i * 1.5, 0));
    // Palanca del centro de la base (eje Z)
    pieza('z', 'base', M(ARRIBA, T(0, -13.6, .7)), [0, -5.2, 1]).mas(bloque(caja(1.5, 1.5, .3), 0, 2.4, .1, NEGRO)).mas(pila([aZ(caja(7.2, 3.6, .7), 1.7), aZ(caja(7.8, 4, .8), 2.1), aZ(caja(7.8, 4, .8), 3.1), aZ(caja(7.4, 3.6, .75), 3.6), aZ(caja(6.2, 2.4, .6), 3.72)], NEGRO)).mas(bloque(caja(5.6, .3, .1), 3.6, 3.82, .05, CIAN));
    // Botones y perillas de la base
    const suelo = (x, z) => M(ARRIBA, T(x, -z, 0));
    const boton = (id, x, z) => { b.mas(bloque(caja(4.6, 3.5, .5), -.2, .14, .08, GRIS), T(x, -z, 0)); pieza(id, 'base', suelo(x, z), [0, 0, 1]).mas(pila([aZ(caja(4.1, 3, .45), 0), aZ(caja(4.1, 3, .45), .5), aZ(caja(3.9, 2.8, .42), .78), aZ(caja(3.4, 2.3, .4), .84), aZ(caja(2.9, 1.9, .4), .74)], NEGRO)); };
    const palanquita = (id, x, z) => { b.mas(bloque(caja(4.5, 3, .5), -.2, .34, .1, NEGRO), T(x, -z, 0)); pieza(id, 'base', M(suelo(x, z), RX(-16 * rad)), [0, 0, 2.7]).mas(pila([aZ(caja(3, 1.7, .4), 0), aZ(caja(2.9, 1.4, .4), 1.6), aZ(caja(3, 1.2, .4), 2.5), aZ(caja(2.6, .8, .3), 2.8)], PANEL)); };
    [[-19.6, -14, 1], [14, 19.6, 7]].forEach(([x1, x2, n]) => { palanquita('b' + n, x1, -6); palanquita('b' + (n + 1), x2, -6); boton('b' + (n + 2), x1, -.9); boton('b' + (n + 3), x2, -.9); boton('b' + (n + 4), x1, 3.6); boton('b' + (n + 5), x2, 3.6); });
    const estria = (n, d) => (r, g) => r - d * (.5 + .5 * Math.cos(g * n)) ** 3;
    pieza('ru', 'base', suelo(-17, 10.4), [0, 0, 3.6]).mas(torno([[2.5, 0], [2.5, .5], [2.1, .7], [2, 3.1], [1.8, 3.45], [1.5, 3.55]], NEGRO, 96, (r, g, z) => z > .6 && z < 3.4 ? estria(16, .22)(r, g) : r)).mas(bloque(caja(.24, 1.3, .1), 3.4, 3.62, .04, BLANCA), T(0, .8, 0));
    pieza('pa', 'base', suelo(17, 10.4), [0, 0, 3.4]).mas(torno([[2.5, 0], [2.5, .9], [2.3, 1.1]], NEGRO, 48)).mas(bloque(caja(2, 5, .7), .9, 3.4, .3, NEGRO), RZ(28 * rad)).mas(bloque(caja(.26, 2, .1), 3.2, 3.46, .03, BLANCA), M(RZ(28 * rad), T(0, 1.2, 0)));

    // Mango: se inclina entero alrededor del centro del aro
    const g = pieza('', 'mango', ARRIBA);
    g.mas(torno([[5.6, -1.2], [5.7, 0], [5.2, 1.5], [4.3, 2.6]], GOMA)); // fuelle
    g.mas(torno([[5.4, 2], [6.3, 2.2], [6.55, 2.6], [6.55, 5.4], [6.3, 5.8], [5, 6]], METAL, 192, (r, a, z) => z > 2.3 && z < 5.7 ? r - .2 * (Math.cos(a * 32) > -.2 ? 0 : 1) : r));
    g.mas(torno([[4.6, 5.8], [4.6, 7.4], [5.4, 7.8]], GRIS));
    const ov = (rx, ry, cy = 0, n = 64, e = 2.5) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / e) * rx, Math.sign(s) * Math.abs(s) ** (2 / e) * ry + cy]; });
    g.mas(pila([[6.4, 6, 7.6], [8, 7.4, 8.1], [8.5, 7.9, 8.8], [8.5, 7.9, 11.2], [8.1, 7.5, 11.9], [6.6, 6.8, 12.5], [5.2, 6.3, 13.2]].map(([x, y, z]) => aZ(ov(x, y), z)), BLANCO));
    // apoyo de la mano
    const ap = suave([[-3, -5.8], [-9, -6], [-12.2, -2.5], [-12.7, 3], [-10.6, 8], [-5, 10], [.6, 9.7], [2.6, 7.6], [1, 5], [-1, 0]].map(([x, z]) => [x, -z]), 6);
    g.mas(pila([[1.4, 9.6], [.5, 9.8], [0, 10.4], [0, 12.4], [.25, 13.1], [.8, 13.6], [1.8, 13.7]].map(([d, z]) => aZ(meter(ap, d), z)), NEGRO)); g.mas(pila([[.9, 9], [.3, 9.2], [.25, 9.75], [1, 9.9]].map(([d, z]) => aZ(meter(ap, d), z)), BLANCO));
    // cuerpo del mango, con goma a los lados
    const cuerpo = [[12, 5.3, 6.4, 0], [13.6, 4.75, 5.9, 0], [14.6, 4.6, 5.75, 0], [15, 4.6, 5.7, 0], [19, 4.55, 5.75, .1], [23, 4.45, 5.6, .35], [27, 4.4, 5.35, .7], [31, 4.4, 5.1, 1.1], [32.6, 4.4, 5, 1.3], [33, 4.4, 5, 1.35], [36, 4.5, 4.8, 1.8]];
    g.mas(pila(cuerpo.map(([z, x, y, c]) => aZ(ov(x, y, c), z)), (i, k) => { const a = Math.abs(((i + .5) / 64 * 360 + 90) % 180 - 90); return a < 26 && k >= 3 && k < 9 ? GOMA : BLANCO; }));
    // aleta del pulgar, del lado de adentro
    g.mas(bloque(redondear([[3.6, 23.4], [7.4, 22.6], [8.8, 26.6], [8.4, 28.9], [6.4, 29.6], [3.6, 28.6]], 1), -2.1, 2.1, .8, NEGRO), M(RX(90 * rad), T(0, 0, -.6)));

    // Cabeza
    const CAB = M(T(0, 41.5, -1.2), RX(-20 * rad)), h = pieza('', 'mango', CAB);
    const med = [[3.4, 7.35], [7.3, 6.3], [9.6, 3.4], [10, 0], [9, -3.2], [6.7, -6], [5.1, -8.4], [4.5, -10.8]], per = suave([[0, 7.5], ...med, [0, -11.3], ...med.slice().reverse().map(([x, y]) => [-x, y])], 6);
    const esc = (k, dy = 0) => per.map(([x, y]) => [x * k, (y - .5) * k + .5 + dy]);
    h.mas(pila([aZ(esc(.36, 1.2), -9), aZ(esc(.56, 1), -8.6), aZ(esc(.76, .7), -7.2), aZ(esc(.91, .3), -4.8), aZ(esc(.98, .05), -2), aZ(per, 0), aZ(per, 2.7), aZ(meter(per, .14), 3.2), aZ(meter(per, .42), 3.4), aZ(meter(per, .72), 3.3), aZ(meter(per, .78), 2.9)], BLANCO, true, false));
    h.mas(pila([aZ(meter(per, .76), 2.85), aZ(meter(per, .78), 3), aZ(meter(per, .95), 3.08)], PANEL, false, true));
    const cara = (x, y, z = 3.05) => M(CAB, T(x, y, z));
    const seta = (id, x, y) => { h.mas(torno([[2.75, 2.9], [2.75, 3.3], [2.5, 3.45], [2.2, 3.2]], NEGRO, 48), T(x, y, 0)); h.mas(aro(2.78, .05, 3.3, CIAN, 48, 6), T(x, y, 0));
      const p = pieza(id, 'mango', cara(x, y, 3.2), [0, 0, 1.4]).mas(torno([[2.05, 0], [2.15, .5], [1.95, .95], [1.2, .8], [.6, .7]], GOMA, 48)); for (let i = 0; i < 4; i++) p.mas(bloque(redondear([[-.75, .75], [.75, .75], [1.05, 1.85], [-1.05, 1.85]], .2), .6, 1.25, .16, NEGRO), RZ(i * 90 * rad)); };
    seta('hi', -6.1, 1.7); seta('hd', 6.1, 1.8);
    h.mas(aro(2.95, .13, 3.14, CIAN, 64, 8), T(0, 3, 0)); h.mas(bloque(caja(.26, 3.4, .1), 2.9, 3.26, .06, CIAN), T(0, -1.6, 0)); h.mas(torno([[2.7, 2.9], [2.7, 3.2], [2.3, 3.3], [1.8, 2.9]], NEGRO, 48), T(0, 3, 0));
    pieza('hc', 'mango', cara(0, 3), [0, 0, 2.6]).mas(torno([[1, 0], [.95, 1.2], [1.75, 1.5], [1.95, 1.9], [1.85, 2.3], [1.5, 2.45], [.9, 2.2]], NEGRO, 48));
    for (const [id, x] of [['bi', -4.3], ['bd', 4.3]]) { h.mas(torno([[1.75, 2.9], [1.75, 3.3], [1.55, 3.42], [1.35, 3.2]], NEGRO, 40), T(x, -3, 0)); pieza(id, 'mango', cara(x, -3), [0, 0, .9]).mas(torno([[1.3, 0], [1.3, .6], [1.15, .84], [.8, .92]], NARANJA, 40)); }
    h.mas(bloque(caja(2.7, 4.2, .4), 2.9, 3.24, .12, NEGRO), T(0, -6.6, 0)); h.mas(bloque(caja(1.9, 3.4, .3), 2.9, 3.28, .03, HONDO), T(0, -6.6, 0));
    pieza('bc', 'mango', cara(0, -6.6, 2.6), [0, 0, 1.9]).mas(torno([[1.35, -.7], [1.55, -.55], [1.55, .55], [1.35, .7]], NEGRO, 80, (r, a) => r - .13 * (Math.cos(a * 16) > 0 ? 0 : 1)), RY(90 * rad));
    // Atrás: gatillo naranja, gatillo negro y botón de la cabeza
    const perfil = (l, w, r, b, mat) => { const t = bloque(redondear(l, r), -w / 2, w / 2, b, mat), m = RY(-90 * rad); return t.map(([a, c, d, q]) => [...[a, c, d].map((p) => pto(m, p).slice(0, 3)), q]); }; // [z, y] del costado
    pieza('ga1', 'mango', T(0, 32, -4.6), [-.9, -4, -3.4]).mas(perfil([[1.5, .8], [-3.2, .8], [-3.4, -2], [-2.7, -4.6], [-3.7, -7.2], [-2.2, -7.4], [-.6, -5], [1.5, -4]], 3.3, .9, .45, NARANJA));
    pieza('pnu', 'mango', T(0, 32.2, -7.6), [0, -.6, -2.7]).mas(perfil([[1.2, .8], [-1.6, .9], [-2.4, -.8], [-1.7, -2.7], [-2.6, -4.3], [-1.1, -4.2], [.2, -2.6]], 2, .6, .35, NEGRO));
    pieza('ab', 'mango', M(CAB, T(-5.2, 2.8, -7.9), RY(-155 * rad), RX(-8 * rad)), [0, 0, 1]).mas(torno([[1.3, -1], [1.3, .3], [1.1, .5], [.9, .4]], GRIS, 36)).mas(torno([[.8, 0], [.8, .7], [.6, .85]], NEGRO, 30));
    piezas.find((p) => p.id === 'ab').marcoDer = M(CAB, T(5.2, 2.8, -7.9), RY(155 * rad), RX(-8 * rad)); // en las dos palancas va del mismo lado
    return piezas;
  }
  const ALIAS = { ga2: 'ga1', pnd: 'pnu', rs: 'bc', rb: 'bc' }, ANCLA2 = { rs: [0, 2.4, 1.2], rb: [0, -2.4, 1.2], ga2: [.9, -5.6, -3.2], pnd: [0, -3.4, -2.8] }; // dos puntos en la misma pieza

  // Normales: suaves en las curvas, marcadas en las esquinas
  function vertices(tris) {
    const n = tris.map(([a, b, c]) => { const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; });
    const l = n.map((x) => Math.hypot(...x)), mapa = new Map(), llave = (p) => p.map((x) => Math.round(x * 400)).join();
    tris.forEach((t, i) => { if (l[i] > 1e-7) for (let k = 0; k < 3; k++) { const c = llave(t[k]); mapa.has(c) ? mapa.get(c).push(i) : mapa.set(c, [i]); } });
    const o = []; tris.forEach((t, i) => { if (l[i] <= 1e-7) return; for (let k = 0; k < 3; k++) { let s = [0, 0, 0]; for (const j of mapa.get(llave(t[k]))) if ((n[i][0] * n[j][0] + n[i][1] * n[j][1] + n[i][2] * n[j][2]) / (l[i] * l[j]) > .74) s = s.map((x, e) => x + n[j][e]); const q = Math.hypot(...s) || 1; o.push(...t[k], ...s.map((x) => x / q), ...t[3]); } });
    return o;
  }

  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec3 m;
  uniform mat4 uM, uV, uS; out vec3 vP, vN, vC, vM; out vec4 vS;
  void main(){ vec4 w = uM * vec4(p,1.); vP = w.xyz; vN = mat3(uM) * n; vC = c; vM = m; vS = uS * vec4(w.xyz + normalize(vN) * .22, 1.); gl_Position = uV * w; }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vP, vN, vC, vM; in vec4 vS; uniform vec3 uOjo, uL; uniform float uLuz, uPiso; uniform sampler2DShadow uT; out vec4 o;
  float foco(vec3 d, vec3 a, float t, float r){ float w = .04 + r * .55; return smoothstep(t - w, t + w, dot(d, normalize(a))); }
  vec3 estudio(vec3 d, float r){
    vec3 c = mix(vec3(.035,.037,.042), vec3(.20,.21,.23), smoothstep(-.4, 1., d.y));
    c += vec3(1.75,1.72,1.68) * foco(d, vec3(-.25,.95,.35), .84, r); c += vec3(.85,.9,1.) * foco(d, vec3(.95,.25,.35), .87, r);
    c += vec3(.55,.52,.5) * foco(d, vec3(-.9,.2,.55), .90, r); c += vec3(.12,.55,.62) * foco(d, vec3(.7,.1,-.9), .8, r); c += vec3(.75,.32,.10) * foco(d, vec3(-.8,.15,-.8), .8, r);
    return c; }
  float sombra(){ vec3 q = vS.xyz / vS.w * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 1.; float s = 0., g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) * 6.283;
    for (int i = 0; i < 14; i++) { float a = float(i) * 2.4 + g, r = sqrt((float(i) + .5) / 14.) * .0052; s += texture(uT, vec3(q.xy + vec2(cos(a), sin(a)) * r, q.z - .0012)); } return s / 14.; }
  void main(){
    vec3 N = normalize(vN), V = normalize(uOjo - vP), H = normalize(uL + V); if (dot(N, V) < 0. && dot(N, V) > -.15) N = normalize(N - V * dot(N, V) * 1.02);
    float r = vM.x, me = vM.y, nv = max(dot(N, V), .02), nl = max(dot(N, uL), 0.), nh = max(dot(N, H), 0.), a = r * r, a2 = a * a;
    vec3 F0 = mix(vec3(.04), vC, me); float so = sombra();
    float D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.)), k = (r + 1.) * (r + 1.) / 8., G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.);
    vec3 F = F0 + (1. - F0) * pow(1. - max(dot(H, V), 0.), 5.);
    float ao = 1.; if (uPiso > .5) { float d = length(vP.xz); ao = mix(.42, 1., smoothstep(4.5, 15., d)); } else ao = mix(.45, 1., smoothstep(-1., 9., vP.y));
    vec3 cielo = mix(vec3(.13,.135,.15), vec3(.47,.48,.51), N.y * .5 + .5) + vec3(.10,.11,.13) * max(N.z, 0.);
    vec3 dif = vC * (1. - me) * (cielo * ao + vec3(1.5,1.45,1.38) * nl * so * .52);
    vec3 R = reflect(-V, N), Fr = F0 + (max(vec3(1. - r), F0) - F0) * pow(1. - nv, 5.);
    vec3 col = dif + estudio(R, r) * Fr * mix(.85, .5, r) * mix(ao, 1., .3) + D * G * F * nl * so * vec3(1.6);
    col += vC * vM.z; col = mix(col, vec3(1.15,.20,.008) * (.5 + .6 * nv), uLuz * .9);
    col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14); o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
  }`;
  const VSS = '#version 300 es\nlayout(location=0) in vec3 p; uniform mat4 uM, uS; void main(){ gl_Position = uS * uM * vec4(p,1.); }', FSS = '#version 300 es\nprecision lowp float; void main(){}';
  const datos = {}, modelos = {}; // las dos palancas comparten el modelo
  function armar(cual) {
    if (cual === 'solr') return modelo();
    const piezas = [];
    modelos[cual].armar((id, grupo, marco = I(), ancla = null) => { const p = { id, grupo, marco, tris: [], ancla }; p.mas = (t, m = I()) => { for (const [a, b, c, q] of t) p.tris.push([pto(m, a).slice(0, 3), pto(m, b).slice(0, 3), pto(m, c).slice(0, 3), q]); return p; }; piezas.push(p); return p; });
    return piezas;
  }
  function malla(cual) {
    if (datos[cual]) return datos[cual];
    const v = [], piezas = armar(cual).map((p) => { const x = vertices(p.tris), i = v.length / 12; for (const n of x) v.push(n); return { ...p, tris: null, ini: i, n: x.length / 12 }; });
    return (datos[cual] = { v: new Float32Array(v), piezas });
  }

  function crear(espejo, cual = 'solr') {
    const mod = modelos[cual] || {}; if (cual !== 'solr' && !modelos[cual]) return null; if (cual !== 'solr' && !mod.espejo) espejo = false;
    const alias = mod.alias || ALIAS, ancla2 = mod.ancla2 || ANCLA2, fichas = mod.fichas || { rotz: ['mango', [0, 9.6, 8.2]] };
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    canvas.className = 'mn-lienzo';
    const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return new Proxy({}, { get: (o, k) => k === 'p' ? p : (o[k] ??= gl.getUniformLocation(p, k)) }); };
    const { v, piezas } = malla(cual), P = prog(VS, FS), S = prog(VSS, FSS), LADO = 1536;
    gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); }
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, LADO, LADO, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST);
    const mirar = (o, a) => { const z = norm([0, 1, 2].map((i) => o[i] - a[i])), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, o), -punto(y, o), -punto(z, o), 1]; };
    const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const luz = norm([-.42, .84, .5]), centro = mod.centro || [0, 16.8, 2], orto = (r, c, l) => { const m = I(); m[0] = 1 / r; m[5] = 1 / r; m[10] = -2 / (l - c); m[14] = -(l + c) / (l - c); return m; };
    const uS = por(orto(mod.sombra || 40, 10, 150), mirar(luz.map((x, i) => x * 80 + [0, 18, 2][i]), [0, 18, 2]));

    const VISTAS = mod.vistas ? { ...mod.vistas, lado: [(espejo ? -1 : 1) * mod.vistas.lado[0], mod.vistas.lado[1]] } : { frente: [0, 27], atras: [180, 12], lado: [espejo ? -62 : 62, 16] };
    const obj = { x: 0, y: 0, rotz: 0, z: 0, rotx: 0, roty: 0, motor: 0, rueda: 0, gir: VISTAS.frente[0], alt: VISTAS.frente[1] }, ya = { ...obj }, luces = {}, metas = {};
    let camV = null, ojo = null, pedido = 0, antes = 0;
    const espejar = E(espejo ? -1 : 1, 1, 1);
    const matriz = (p, quieta) => { // quieta: la ruedita sin su giro, para que sus números no den vueltas con ella
      let a = I(); const l = luces[p.id] || 0, d = metas[p.id]?.dir;
      if (p.mueve) a = p.mueve(l, metas[p.id] || {});
      else if (p.mini && !d) a = M(T(0, 0, -.35 * l), RX(ya.roty * 16 * rad), RY(ya.rotx * (espejo ? -1 : 1) * 16 * rad));
      else if (p.id === 'z') a = T(0, -ya.z * 4, 0); // hacia ti = más cerca
      else if (p.id === 'hc') a = M(T(0, 0, -.35 * (d ? 0 : l)), RX(ya.roty * 20 * rad), RY(ya.rotx * (espejo ? -1 : 1) * 20 * rad));
      else if (p.id === 'ga1') a = RX(-(metas.ga1?.hondo ? 20 : 11) * l * rad); else if (p.id === 'pnu') a = RX((metas.pnu?.hondo ? -14 : 14) * l * rad);
      else if (/^b(1|2|7|8)$/.test(p.id)) a = RX(32 * l * rad); else if (p.id === 'ru' || p.id === 'pa') a = RZ(-35 * l * rad); else if (p.id === 'bc') a = M(T(0, 0, metas.bc?.hondo ? 0 : -.35 * l), RX(quieta ? 0 : -ya.rueda * 24 * rad)); else if (p.id && !d) a = T(0, 0, -.55 * l);
      if (d) a = M(RX((d === 'up' ? -14 : d === 'down' ? 14 : 0) * l * rad), RY((d === 'left' ? -14 : d === 'right' ? 14 : 0) * (espejo ? -1 : 1) * l * rad), T(0, 0, -.12 * l));
      const inc = p.grupo === 'mango' ? M(RZ(-ya.x * 17 * rad), RX(ya.y * 17 * rad), RY(-ya.rotz * 22 * rad)) : p.grupo === 'acel' ? RX((ya.motor * 24 - 2) * rad) : I();
      return M(inc, espejar, espejo && p.marcoDer || p.marco, a);
    };
    function dibujar() {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      const e = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * e), H = Math.round(h * e); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const g = ya.gir * rad, t = ya.alt * rad, D = mod.lejos || 141; ojo = [centro[0] + Math.sin(g) * Math.cos(t) * D, centro[1] + Math.sin(t) * D, centro[2] + Math.cos(g) * Math.cos(t) * D];
      const f = 1 / Math.tan(15.2 * rad), pr = [f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, -(260 + 40) / 220, -1, 0, 0, -2 * 260 * 40 / 220, 0]; camV = por(pr, mirar(ojo, centro));
      const ms = piezas.map(matriz);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, LADO, LADO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(S.p); gl.uniformMatrix4fv(S.uS, false, uS); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      piezas.forEach((p, i) => { gl.uniformMatrix4fv(S.uM, false, ms[i]); gl.drawArrays(gl.TRIANGLES, p.ini, p.n); }); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.uV, false, camV); gl.uniformMatrix4fv(P.uS, false, uS); gl.uniform3fv(P.uOjo, ojo); gl.uniform3fv(P.uL, luz); gl.uniform1i(P.uT, 0);
      piezas.forEach((p, i) => { gl.uniformMatrix4fv(P.uM, false, ms[i]); gl.uniform1f(P.uLuz, luces[p.id] || 0); gl.uniform1f(P.uPiso, p.grupo === 'base' ? 1 : 0); gl.drawArrays(gl.TRIANGLES, p.ini, p.n); });
      yo.alDibujar?.();
    }
    function paso(t) { // suaviza y se detiene solo cuando ya no hay nada que mover
      pedido = 0; const dt = Math.min(250, t - (antes || t - 16)); antes = t; let sigue = false;
      const va = (o, k, m, v) => { const d = m - (o[k] || 0); if (Math.abs(d) < .002) o[k] = m; else { o[k] = (o[k] || 0) + d * (1 - Math.exp(-dt / v)); sigue = true; } };
      for (const k in obj) va(ya, k, obj[k], k === 'gir' || k === 'alt' ? 110 : 35);
      for (const k in metas) va(luces, k, metas[k].on ? 1 : 0, 28);
      dibujar(); if (sigue) pedir(); else antes = 0;
    }
    const pedir = () => { if (!pedido) pedido = requestAnimationFrame(paso); };
    const yo = {
      canvas, cual, alDibujar: null, pedir,
      soltar() { yo.alPerder = yo.alDibujar = null; canvas.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
      mover(e) { let c = false; for (const k of ['x', 'y', 'rotz', 'z', 'rotx', 'roty', 'motor']) if (Math.abs(obj[k] - (e[k] || 0)) > .003) { obj[k] = e[k] || 0; c = true; } if (c) pedir(); },
      apretar(l) { // [{ id, dir }]
        for (const k in metas) metas[k].on = false;
        for (const { id, dir } of l) { const q = alias[id] || id, m = (metas[q] ??= {}); if (!m.on) m.hondo = false; m.on = true; m.dir = dir; m.de = id; if (alias[id]) m.hondo = true; } pedir(); },
      rueda(n) { obj.rueda += n; pedir(); }, // +1 = un paso hacia arriba (adelante)
      camara(n) { const [g, a] = VISTAS[n] || VISTAS.frente; obj.gir = ya.gir + ((g - ya.gir) % 360 + 540) % 360 - 180; obj.alt = a; pedir(); },
      girar(dx, dy) { obj.gir -= dx * .5; obj.alt = Math.max(-5, Math.min(80, obj.alt + dy * .4)); pedir(); },
      proyectar(id) { // → [x, y] de 0 a 1 y si se ve de frente
        const f = fichas[id], p = f ? { grupo: f[0], marco: I(), ancla: f[1] } : piezas.find((q) => q.id === (alias[id] || id)); if (!p || !camV) return null;
        const q = ancla2[id] || p.ancla || [0, 0, 3.8]; const m = matriz(p, true), w = pto(m, q), atras = /^(ga|pn)/.test(id), n = pto(m, p.mira || (atras && cual === 'solr') ? [0, 0, -1] : [0, 0, 1], 0), c = pto(camV, w);
        return { x: c[0] / c[3] * .5 + .5, y: .5 - c[1] / c[3] * .5, ve: !!f || (id === 'z' ? ojo[2] > 0 : punto(n, norm([0, 1, 2].map((i) => ojo[i] - w[i]))) > (p.grupo === 'base' ? .24 : .12)) }; },
    };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); yo.perdido = true; yo.alPerder?.(); });
    return yo;
  }
  const plano = (l) => l.map(([x, z]) => [x, -z]);
  window.Ignis3D = { crear, modelos, puntos: {}, kit: { I, M, T, RX, RY, RZ, pto, ARRIBA, rad, circ, caja, redondear, suave, meter, aZ, pila, bloque, torno, aro, plano, mat: { BLANCO, GRIS, NEGRO, GOMA, PANEL, HONDO, NARANJA, METAL, CIAN, BRILLO, BLANCA } } };
})();
