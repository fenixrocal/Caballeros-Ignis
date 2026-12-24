// ⚔️ VS Ignis en 3D · motor propio de Caballeros Ignis (WebGL2, sin librerías, sin internet, sin modelos de terceros).
// Las naves son diseños genéricos armados aquí con código. El motor solo dibuja: los números los pone la web.
// Uso: IgnisVS3D.disponible() · montar(div, opciones) · actualizar(estado) · destruir()   (ver LEEME.md)
(() => {
  'use strict';
  // ===== Cuentas cortas =====
  const { sin, cos, min, max, abs, sqrt, exp, PI, floor, hypot } = Math;
  const lim = (x, a = 0, b = 1) => (x > a ? (x < b ? x : b) : a); // NaN y undefined dan «a»
  const mez = (a, b, k) => a + (b - a) * k;
  const suave = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const azar = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const uni = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mezV = (a, b, k) => [mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k)];
  const color = (h, d) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''), n = parseInt(m ? m[1] : d, 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  function porMat(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  const lente = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  function mirar(ojo, a) { const z = uni(resta(ojo, a)), x = uni(cruz([0, 1, 0], z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]); }
  // Pose de una nave: escala, alabeo (x), cabeceo (z), rumbo (y) y lugar
  function pose(p, s, rx, rz, ry) {
    const a = cos(rx), b = sin(rx), c = cos(rz), d = sin(rz), e = cos(ry), f = sin(ry);
    const X = [c, d, 0], Y = [-d * a, c * a, b], Z = [d * b, -c * b, a], g = (v) => [(v[0] * e + v[2] * f) * s, v[1] * s, (-v[0] * f + v[2] * e) * s];
    return new Float32Array([...g(X), 0, ...g(Y), 0, ...g(Z), 0, ...p, 1]);
  }
  const llevar = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];

  const TIPOS = { fis: [1, 0.55, 0.16], ene: [0.2, 0.85, 1], dis: [0.68, 0.36, 1] };
  const ORO = [1, 0.8, 0.42];

  // ===== Naves propias =====  (+x = proa, y = arriba, z = costado). Material: 0 casco, 1 oscuro, 2 color del equipo, 3 cabina, 4 motor, 5 luz
  function taller() {
    const T = []; let parte = 0;
    const tri = (a, b, c, m) => { const n = cruz(resta(b, a), resta(c, a)); if (hypot(...n) > 1e-7) T.push({ v: [a, b, c], n: uni(n), m, parte }); };
    const cara = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
    const unir = (R, mat, tapaA, tapaB) => {
      const N = R[0].length;
      for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; cara(R[i][j], R[i][k], R[i + 1][k], R[i + 1][j], typeof mat === 'function' ? mat(i, j, N) : mat); }
      const m0 = typeof mat === 'function' ? 0 : mat;
      for (const [r, m] of [[R[0], tapaA ?? m0], [R[R.length - 1], tapaB ?? m0]]) { const c = r.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N, s[2] + p[2] / N], [0, 0, 0]); for (let j = 0; j < N; j++) tri(c, r[j], r[(j + 1) % N], m); }
    };
    // Cuerpo por cortes [x, ancho, alto, y]; q = forma del corte (2 redondo, 4 o más cuadrado)
    const cuerpo = (cortes, mat, o = {}) => { parte++; const n = o.n || 12, q = 2 / (o.q || 2.6); unir(cortes.map(([x, w, h, y = 0]) => Array.from({ length: n }, (_, j) => { const a = (j + 0.5) / n * 2 * PI, c = cos(a), s = sin(a); return [x, y + Math.sign(s) * abs(s) ** q * h, (o.z || 0) + Math.sign(c) * abs(c) ** q * w]; })), mat, o.a, o.b); };
    // Ala entre dos perfiles [xAdelante, xAtrás, y, z, grueso]
    const ala = (r, t, m, punta = m) => { parte++; const per = ([f, b, y, z, h]) => [[f, 0], [0.28, h], [0.72, h * 0.8], [b, 0], [0.72, -h * 0.8], [0.28, -h]].map(([x, d], i) => [i === 0 || i === 3 ? x : mez(f, b, x), y + d, z]); const M = r.map((v, i) => mez(v, t[i], 0.78)); unir([per(r), per(M)], m); unir([per(M), per(t)], punta); };
    const aleta = (x0, x1, y0, y1, corre, z, lado, m) => { parte++; const g = 0.035, P = [[x0, y0, 0], [x1, y0, 0], [x1 - corre * 0.7, y1, lado], [mez(x0, x1, 0.55) - corre, y1, lado]]; const A = P.map(([x, y, d]) => [x, y, z + d - g]), B = P.map(([x, y, d]) => [x, y, z + d + g]); unir([A, B], m); };
    const motor = (x, y, z, r, l) => { cuerpo([[x + l, r * 0.8, r * 0.8, y], [x + l * 0.6, r * 1.08, r * 1.08, y], [x + l * 0.1, r, r, y], [x, r * 0.84, r * 0.84, y]], 1, { n: 14, q: 2, z }); cuerpo([[x + 0.01, r * 0.7, r * 0.7, y], [x - 0.02, r * 0.66, r * 0.66, y]], 4, { n: 14, q: 2, z }); };
    const canon = (x, y, z, l, r) => { cuerpo([[x, r * 1.9, r * 1.9, y], [x + l * 0.42, r * 1.7, r * 1.7, y]], 1, { n: 8, q: 3, z }); cuerpo([[x + l * 0.4, r, r, y], [x + l, r * 0.85, r * 0.85, y]], 1, { n: 8, q: 2, z }); };
    const torreta = (x, y, z, r) => { cuerpo([[x + r, r * 0.6, r * 0.45, y], [x, r, r * 0.7, y], [x - r, r * 0.6, r * 0.45, y]], 1, { n: 10, z }); for (const d of [-0.35, 0.35]) cuerpo([[x + r * 0.6, r * 0.12, r * 0.12, y + r * 0.2], [x + r * 2.4, r * 0.1, r * 0.1, y + r * 0.2]], 1, { n: 6, z: z + d * r }); };
    const caja = (x, y, z, l, h, w, m) => cuerpo([[x + l / 2, w * 0.42, h * 0.4, y], [x + l * 0.32, w / 2, h / 2, y], [x - l * 0.38, w / 2, h / 2, y], [x - l / 2, w * 0.42, h * 0.4, y]], m, { n: 8, q: 7, z });
    return { T, cuerpo, ala, aleta, motor, canon, torreta, caja };
  }
  const DOS = [-1, 1];

  /** Equipo A: cuña con alas en flecha */
  function naveA(tam) {
    const t = taller(), bocas = [], toberas = [], franja = (i, j, N) => (i > 0 && (j === N / 4 - 1 || j === N / 4) ? 2 : i === 2 && (j === 0 || j === N / 2 - 1) ? 1 : 0);
    t.cuerpo([[2.05, 0.03, 0.02, -0.04], [1.55, 0.16, 0.085, -0.03], [0.85, 0.31, 0.17, 0], [0.05, 0.46, 0.25, 0.02], [-0.75, 0.52, 0.27, 0.02], [-1.35, 0.38, 0.2, 0.02]], franja, { n: 16, q: 2.7 });
    t.cuerpo([[1.12, 0.03, 0.02, 0.12], [0.86, 0.13, 0.09, 0.15], [0.45, 0.17, 0.15, 0.2], [-0.05, 0.12, 0.1, 0.23], [-0.4, 0.03, 0.02, 0.24]], 3, { n: 12, q: 2.2 });
    t.cuerpo([[0.55, 0.14, 0.05, -0.2], [-0.2, 0.24, 0.12, -0.24], [-1.1, 0.18, 0.08, -0.2]], 1, { n: 10, q: 4 });
    t.caja(-0.75, 0.29, 0, 0.8, 0.12, 0.2, 1);
    for (const s of DOS) {
      t.ala([0.62, -1.15, -0.02, s * 0.36, 0.075], [-0.95, -1.5, -0.16, s * 1.75, 0.018], 0, 2);
      t.ala([1.35, 0.95, 0, s * 0.16, 0.03], [0.82, 0.68, 0.05, s * 0.62, 0.01], 1, 2);
      t.aleta(-0.7, -1.45, 0.16, 0.78, 0.42, s * 0.36, s * 0.24, 0);
      t.cuerpo([[0.55, 0.05, 0.07, 0.02], [0.35, 0.13, 0.13, 0.02], [-0.6, 0.18, 0.17, 0.02], [-1.15, 0.17, 0.17, 0.02]], (i, j, N) => (i === 0 ? 1 : 0), { n: 12, q: 3.2, z: s * 0.47 });
      t.motor(-1.62, 0.02, s * 0.47, 0.17, 0.5); toberas.push([-1.64, 0.02, s * 0.47, 0.17]);
      t.canon(-0.55, -0.16, s * 0.98, 1.05, 0.036); bocas.push([0.52, -0.16, s * 0.98]);
      t.canon(0.35, -0.16, s * 0.24, 0.85, 0.028); bocas.push([1.22, -0.16, s * 0.24]);
      t.caja(-0.35, 0.22, s * 0.3, 0.5, 0.06, 0.12, 1); t.caja(-1.22, -0.15, s * 1.74, 0.36, 0.05, 0.05, 1); t.caja(-1.05, -0.15, s * 1.75, 0.07, 0.06, 0.06, 5);
    }
    if (tam >= 3) { t.torreta(-0.35, 0.42, 0, 0.13); for (const s of DOS) { t.caja(-0.9, -0.12, s * 0.78, 0.7, 0.13, 0.16, 1); t.caja(0.2, 0.17, s * 0.4, 0.35, 0.05, 0.06, 5); } }
    if (tam >= 4) { t.caja(-0.85, 0.44, 0, 0.62, 0.24, 0.3, 0); t.caja(-0.62, 0.53, 0, 0.12, 0.05, 0.27, 5); t.torreta(0.35, -0.36, 0, 0.12); t.motor(-1.72, -0.08, 0, 0.2, 0.5); toberas.push([-1.74, -0.08, 0, 0.2]); for (const s of DOS) t.caja(-0.45, -0.02, s * 0.72, 1.1, 0.2, 0.2, 0); }
    if (tam >= 5) for (const s of DOS) { t.motor(-1.5, -0.1, s * 0.95, 0.13, 0.65); toberas.push([-1.52, -0.1, s * 0.95, 0.13]); t.torreta(-0.95, 0.12, s * 0.8, 0.1); for (let i = 0; i < 6; i++) t.caja(0.4 - i * 0.24, -0.02, s * 0.83, 0.08, 0.03, 0.03, 5); }
    return { T: t.T, bocas, toberas };
  }
  /** Equipo B: martillo de dos brazos con alas hacia adelante */
  function naveB(tam) {
    const t = taller(), bocas = [], toberas = [];
    t.cuerpo([[1.28, 0.12, 0.07, 0.02], [1.02, 0.26, 0.16, 0.03], [0.35, 0.36, 0.25, 0.04], [-0.55, 0.4, 0.29, 0.04], [-1.2, 0.27, 0.2, 0.03]], (i, j, N) => (i === 2 && j >= N / 4 - 1 && j <= N / 4 ? 2 : i === 0 ? 1 : 0), { n: 16, q: 4.5 });
    t.cuerpo([[1.12, 0.09, 0.04, 0.14], [0.82, 0.19, 0.12, 0.2], [0.42, 0.21, 0.15, 0.25], [0.12, 0.14, 0.08, 0.28]], 3, { n: 10, q: 4 });
    t.ala([0.1, -0.95, 0.02, -0.95, 0.09], [0.1, -0.95, 0.02, 0.95, 0.09], 1);
    t.aleta(-0.35, -1.15, 0.26, 0.86, 0.36, 0, 0, 2); t.caja(-0.3, 0.33, 0, 0.6, 0.12, 0.24, 1);
    t.motor(-1.5, 0.03, 0, 0.21, 0.45); toberas.push([-1.52, 0.03, 0, 0.21]);
    for (const s of DOS) {
      const z = s * 0.92;
      t.cuerpo([[1.72, 0.04, 0.05, -0.02], [1.45, 0.11, 0.12, -0.02], [0.75, 0.15, 0.17, 0], [-0.5, 0.18, 0.21, 0], [-1.3, 0.15, 0.17, 0]], (i, j, N) => (i === 1 ? 2 : i === 3 && j >= N / 4 - 1 && j <= N / 4 ? 2 : 0), { n: 12, q: 4, z });
      t.motor(-1.72, 0, z, 0.16, 0.5); toberas.push([-1.74, 0, z, 0.16]);
      t.ala([0.15, -0.95, 0, s * 1.06, 0.06], [0.72, 0.28, -0.3, s * 1.85, 0.016], 0, 2);
      t.ala([-0.6, -1.25, 0.1, s * 0.98, 0.045], [-1.35, -1.68, 0.5, s * 1.32, 0.014], 1, 2);
      t.canon(0.9, -0.2, z, 0.95, 0.045); bocas.push([1.88, -0.2, z]);
      t.canon(0.45, -0.2, s * 0.2, 0.85, 0.032); bocas.push([1.32, -0.2, s * 0.2]);
      t.caja(0.1, 0.22, z, 0.55, 0.07, 0.15, 1); t.caja(-0.75, 0.21, z, 0.3, 0.06, 0.12, 1); t.caja(0.45, -0.3, s * 1.84, 0.09, 0.06, 0.06, 5);
      t.caja(-0.4, 0.12, s * 0.62, 0.42, 0.07, 0.28, 0);
    }
    if (tam >= 3) { t.torreta(-0.5, 0.47, 0, 0.12); for (const s of DOS) t.caja(-0.2, -0.12, s * 0.62, 0.75, 0.15, 0.28, 0); }
    if (tam >= 4) { t.caja(-0.62, -0.33, 0, 1.1, 0.24, 0.44, 0); t.caja(-0.12, -0.32, 0, 0.06, 0.06, 0.36, 5); for (const s of DOS) { t.torreta(0.35, 0.28, s * 0.92, 0.1); t.motor(-1.5, -0.25, s * 0.42, 0.14, 0.55); toberas.push([-1.52, -0.25, s * 0.42, 0.14]); } }
    if (tam >= 5) { t.caja(-0.75, 0.48, 0, 0.5, 0.26, 0.34, 0); t.caja(-0.52, 0.54, 0, 0.06, 0.05, 0.28, 5); for (const s of DOS) for (let i = 0; i < 6; i++) t.caja(0.35 - i * 0.22, 0.02, s * 1.11, 0.08, 0.03, 0.03, 5); }
    return { T: t.T, bocas, toberas };
  }

  /** Pasa los triángulos a memoria de la tarjeta y los agrupa en pedazos para la explosión */
  function empacar(N) {
    const g = new Map();
    for (const q of N.T) { const c = [0, 1, 2].map((i) => (q.v[0][i] + q.v[1][i] + q.v[2][i]) / 3), k = `${q.parte}|${c.map((x) => floor(x / 0.42)).join()}`; if (!g.has(k)) g.set(k, { s: [0, 0, 0], n: 0, r: azar(g.size + 3) }); const e = g.get(k); e.n++; for (let i = 0; i < 3; i++) e.s[i] += c[i]; q.g = e; }
    const d = new Float32Array(N.T.length * 3 * 11); let i = 0; const lejos = [0, 0, 0];
    for (const q of N.T) for (const p of q.v) { d.set([...p, ...q.n, q.m, q.g.s[0] / q.g.n, q.g.s[1] / q.g.n, q.g.s[2] / q.g.n, q.g.r], i); i += 11; for (let k = 0; k < 3; k++) lejos[k] = max(lejos[k], abs(p[k])); }
    // El escudo es el óvalo más chico, con esas proporciones, que deja toda la nave adentro
    const ra = [lejos[0], max(0.72, lejos[1]), lejos[2]]; let k = 0; for (const q of N.T) for (const p of q.v) k = max(k, hypot(p[0] / ra[0], p[1] / ra[1], p[2] / ra[2]));
    return { d, n: N.T.length * 3, radios: ra.map((x) => x * k * 1.04) };
  }
  /** Primer punto del casco que toca un disparo que llega de frente a la altura y, z */
  function tocar(T, y, z) {
    let x = -9;
    for (const { v: [a, b, c] } of T) {
      const d = (b[2] - a[2]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[2] - a[2]); if (abs(d) < 1e-9) continue;
      const u = ((z - a[2]) * (c[1] - a[1]) - (y - a[1]) * (c[2] - a[2])) / d, w = ((b[2] - a[2]) * (y - a[1]) - (b[1] - a[1]) * (z - a[2])) / d;
      if (u >= 0 && w >= 0 && u + w <= 1) x = max(x, a[0] + u * (b[0] - a[0]) + w * (c[0] - a[0]));
    }
    return x > -9 ? [x, y, z] : null;
  }

  /** Esfera de hexágonos (más los 12 pentágonos que siempre hacen falta): centro de celda, borde y número al azar */
  function panal(n) {
    const f = (1 + sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(uni);
    const C = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const P = new Map(), pon = (p, c) => { const k = p.map((x) => Math.round(x * 1e4)).join(); if (!P.has(k)) P.set(k, { p, c: [] }); P.get(k).c.push(c); };
    for (const [a, b, c] of C) {
      const en = (i, j) => uni([0, 1, 2].map((k) => V[a][k] * (n - i - j) + V[b][k] * i + V[c][k] * j));
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const t of j < n - i - 1 ? [[en(i, j), en(i + 1, j), en(i, j + 1)], [en(i + 1, j), en(i + 1, j + 1), en(i, j + 1)]] : [[en(i, j), en(i + 1, j), en(i, j + 1)]]) { const m = uni([0, 1, 2].map((k) => t[0][k] + t[1][k] + t[2][k])); for (const p of t) pon(p, m); }
    }
    const d = []; let num = 0;
    for (const { p, c } of P.values()) {
      const u = uni(cruz(abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], p)), w = cruz(p, u), r = azar(++num);
      c.sort((a, b) => Math.atan2(punto(a, w), punto(a, u)) - Math.atan2(punto(b, w), punto(b, u)));
      for (let i = 0; i < c.length; i++) { const k = c[(i + 1) % c.length]; d.push(...p, 0, ...p, r, ...c[i], 1, ...p, r, ...k, 1, ...p, r); }
    }
    return new Float32Array(d);
  }

  // ===== Programas de la tarjeta gráfica =====
  const CAB = '#version 300 es\nprecision highp float;\n';
  const RUIDO = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const PLANO = `${CAB}out vec2 q;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);q=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;
  const DIR = 'vec2 mapa(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);}';
  const FUENTES = {
    // El cielo se dibuja una sola vez en una textura
    nebulosa: [PLANO, `${CAB}in vec2 q;out vec4 o;${RUIDO}
      float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*ru(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){float l=(q.x-.5)*6.2831853,b=(q.y-.5)*3.1415927;vec3 d=vec3(cos(l)*cos(b),sin(b),sin(l)*cos(b));
        vec3 w=d*2.1+vec3(fb(d*2.+3.),fb(d*2.+9.),fb(d*2.+17.))*1.5;float n=fb(w),m=fb(w*1.7+20.),banda=exp(-pow(d.y*1.5+.35*sin(l*1.3)+.1,2.)*2.2);
        float hu=smoothstep(.42,.82,n)*banda,az=smoothstep(.45,.85,m)*(.35+.65*banda),po=smoothstep(.45,.75,fb(w*2.6+40.));
        vec3 c=vec3(.0065,.0048,.0045);c+=vec3(.52,.17,.035)*hu*.5;c+=vec3(.02,.24,.32)*az*.36;c+=vec3(.95,.62,.28)*pow(hu,3.)*.5;c+=vec3(.16,.07,.24)*smoothstep(.5,.8,fb(w+60.))*.16;c*=1.-.62*po*banda;
        o=vec4(sqrt(c),1.);}`],
    cielo: [`${CAB}uniform mat4 inv;out vec3 d;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 a=inv*vec4(p,1.,1.),b=inv*vec4(p,-1.,1.);d=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,1.,1.);}`,
      `${CAB}in vec3 d;out vec4 o;uniform sampler2D neb;${DIR}void main(){vec3 c=textureLod(neb,mapa(normalize(d)),0.).rgb;o=vec4(c*c,1.);}`],
    estrellas: [`${CAB}layout(location=0)in vec4 a;layout(location=1)in vec3 b;uniform mat4 vp;uniform vec3 ojo;uniform float px,t;out vec3 c;void main(){gl_Position=vp*vec4(ojo+a.xyz*80.,1.);gl_PointSize=max(1.2,a.w*px);c=b*(.82+.18*sin(t*.7+a.x*90.));}`,
      `${CAB}in vec3 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(c*exp(-r*r*3.5)*smoothstep(1.,.7,r),0.);}`],
    nave: [`${CAB}layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float m;layout(location=3)in vec4 g;
      uniform mat4 vp,mo;uniform float ex,tg;out vec3 P,N,L;flat out float M;out float calor;
      mat3 gira(vec3 e,float a){float s=sin(a),c=cos(a),k=1.-c;return mat3(k*e.x*e.x+c,k*e.x*e.y+e.z*s,k*e.x*e.z-e.y*s,k*e.x*e.y-e.z*s,k*e.y*e.y+c,k*e.y*e.z+e.x*s,k*e.x*e.z+e.y*s,k*e.y*e.z-e.x*s,k*e.z*e.z+c);}
      void main(){vec3 q=p,nn=n;calor=0.;if(ex>0.){vec3 r=fract(vec3(g.w*91.7,g.w*47.3,g.w*13.1))*2.-1.;mat3 R=gira(normalize(r+.01),(g.w*5.+1.5)*(1.-exp(-ex*.5))*2.);float v=(1.1+3.4*fract(g.w*7.7))*(1.-exp(-ex*.85));vec3 h=normalize(g.xyz*vec3(.55,1.5,1.)+r*.55);q=R*((p-g.xyz)*mix(1.,.8,min(ex,1.)))+g.xyz+h*v/tg;nn=R*n;calor=exp(-ex*(1.1+g.w));}
      vec4 w=mo*vec4(q,1.);P=w.xyz;N=mat3(mo)*nn;L=p;M=m;gl_Position=vp*w;}`,
      `${CAB}in vec3 P,N,L;flat in float M;in float calor;out vec4 o;uniform vec3 ojo,eq,tono;uniform float vida,oro,ex,t,emp;uniform vec4 luz[4];uniform vec3 lc[4];uniform sampler2D neb;${DIR}${RUIDO}
      void main(){vec3 v=normalize(ojo-P),n=normalize(N);if(dot(n,v)<0.)n=-n;int m=int(M+.5);
        vec3 a=abs(normalize(cross(dFdx(L),dFdy(L))));vec2 u=a.y>max(a.x,a.z)?L.xz:a.x>a.z?L.zy:L.xy;
        vec2 c=u*vec2(1.25,3.1)+17.;c.x=c.x*(.7+.8*h2(vec2(floor(c.y),2.3)))+h2(vec2(floor(c.y),8.1))*5.;vec2 f=fract(c),fw=fwidth(c)+1e-4;float ln=min(smoothstep(0.,.02,f.x-fw.x)*smoothstep(0.,.02,1.-f.x-fw.x*0.),smoothstep(0.,.035,f.y-fw.y));ln=mix(1.,ln,clamp(.5/max(fw.x,fw.y)-.6,0.,1.)*.75);float pl=h2(floor(c)+3.7);
        float man=ru(L*7.)*.6+ru(L*19.)*.4;vec3 b=tono*(.86+.2*pl)*(.78+.34*man);float bri=.22+.2*pl,met=.45;
        if(m==1){b=vec3(.075,.08,.09)*(.7+.7*pl);bri=.3;}
        if(m==2){b=eq*eq*(.36+.1*pl)*(.75+.35*man);bri=.38;met=.2;}
        if(m==3){b=vec3(.012,.018,.022);bri=.95;ln=1.;}
        b*=mix(.72,1.,ln);
        float dn=1.-vida,qm=ru(L*3.1+11.)*.65+ru(L*8.3)*.35,co=.86-dn*.52,te=smoothstep(co-.05,co+.05,qm)*step(.001,dn);
        if(m!=3){b=mix(b,vec3(.022,.017,.015),te*.86);bri*=1.-te*.7;b=mix(b,b*vec3(1.05,.3,.22)+vec3(.02,0.,0.),dn*.75);}
        vec3 s=normalize(vec3(-.25,.78,.58)),s2=normalize(vec3(.35,-.35,-.85));
        float df=max(dot(n,s),0.),fr=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);
        vec3 en=textureLod(neb,mapa(r),mix(5.,1.,bri)).rgb;en=en*en*7.;
        vec3 x=b*(vec3(2.3,2.1,1.85)*df+vec3(.3,.42,.5)*max(dot(n,s2),0.)+mix(vec3(.13,.095,.075),vec3(.24,.28,.31),n.y*.5+.5));
        x+=en*mix(.12+b*met*2.,vec3(.75),fr)*bri*2.;x+=vec3(1.,.94,.85)*pow(max(dot(normalize(s+v),n),0.),mix(18.,150.,bri))*bri*1.9*step(.001,df);
        x+=mix(eq,vec3(1.,.72,.3),oro)*pow(1.-max(dot(n,v),0.),3.)*(.34+oro*.95)*(1.-min(ex,1.));
        for(int i=0;i<4;i++){vec3 e=luz[i].xyz-P;float d2=dot(e,e);x+=(b*1.4+.03)*lc[i]*luz[i].w*max(dot(n,normalize(e))*.75+.25,0.)/(.25+d2);}
        if(m!=3&&vida<.999){float ve=(1.-smoothstep(0.,.028,abs(qm-co)))*dn+te*smoothstep(.6,.8,ru(L*13.))*.25*dn;x+=vec3(1.,.2,.035)*ve*(1.5+.4*sin(t*2.6+L.x*5.))*smoothstep(0.,.25,dn);}
        if(m==4)x=mix(mix(eq,vec3(1.),.45)*(2.1+.3*sin(t*9.))*emp,vec3(.03),min(1.,ex*2.));if(m==5)x=mix(eq*2.4,vec3(.02),min(1.,ex*2.));
        if(ex>0.){x*=mix(1.,.45,min(ex*2.,1.));x+=mix(vec3(1.,.16,.02),vec3(1.,.6,.2),calor)*pow(calor,3.)*1.5*smoothstep(.3,.75,man);}
        o=vec4(x,1.);}`],
    escudo: [`${CAB}layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform mat4 vp,mo;uniform vec3 ra,ojo,eq;uniform float fr,t,qu;uniform vec4 go[8];uniform vec3 gc[8];out float e;out vec3 co;out float bo;
      void main(){vec4 w=mo*vec4(p.xyz*ra,1.);vec3 n=normalize(mat3(mo)*(p.xyz/ra)),v=normalize(ojo-w.xyz);bo=pow(1.-abs(dot(n,v)),2.2);e=p.w;
        float viva=smoothstep(c.w-.16,c.w+.02,fr*1.18),pu=1.+.22*sin(t*1.7+c.w*40.)*(1.-qu)-.35*(1.-qu)*step(fr,.3)*step(.5,sin(t*4.+c.w*50.)*.5+.5);
        co=eq*(.07+.27*fr)*viva*pu;
        for(int i=0;i<8;i++){if(go[i].w<0.)continue;float d=acos(clamp(dot(c.xyz,go[i].xyz),-1.,1.)),a=go[i].w;float on=exp(-pow((d-a*1.9)/.13,2.))*exp(-a*4.2),ce=exp(-d*d*26.)*exp(-a*5.);co+=mix(eq,gc[i],.75)*(on*1.1+ce*2.3)*(.35+.65*viva)*(1.-.6*qu);}
        co*=smoothstep(0.,.05,fr);gl_Position=vp*w;}`,
      `${CAB}in float e,bo;in vec3 co;out vec4 o;void main(){float w=fwidth(e),l=smoothstep(.86-w,1.-w*.4,e);o=vec4(co*(l*(.38+1.7*bo)+.018+.6*bo+.05*e*e),0.);}`],
    // Todo lo que brilla o humea: balas, rayos, chispas, humo, anillos (una sola llamada)
    brillo: [`${CAB}layout(location=0)in vec3 p;layout(location=1)in vec3 d;layout(location=2)in vec2 s;layout(location=3)in vec4 c;layout(location=4)in vec2 k;uniform mat4 vp;uniform vec3 ojo,der,arr;out vec2 q;out vec4 C;flat out vec2 K;
      void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=e;C=c;K=k;vec3 w;if(dot(d,d)>0.){vec3 l=normalize(cross(d,ojo-p));w=p+d*e.x*s.x+l*e.y*s.y;}else w=p+(der*e.x+arr*e.y)*s.x;gl_Position=vp*vec4(w,1.);}`,
      `${CAB}in vec2 q;in vec4 C;flat in vec2 K;out vec4 o;${RUIDO}void main(){float r=length(q);if(K.x<.5){float g=max(0.,1.-r);o=vec4(C.rgb*C.a*(g*g*.75+pow(g,7.)*1.6),0.);}
        else if(K.x<1.5){float a=1.-abs(q.y),l=smoothstep(-1.,.75,q.x)*smoothstep(1.,.86,q.x);o=vec4((C.rgb*a*a+vec3(1.,.97,.9)*pow(a,9.)*.9)*l*C.a,0.);}
        else if(K.x<2.5){float n=ru(vec3(q*1.7+K.y*9.,K.y*5.))*.6+ru(vec3(q*4.1,K.y*17.))*.4,a=smoothstep(1.,.15,r+n*.55-.12)*C.a;o=vec4(C.rgb*(.6+.8*n)*a,a);}
        else if(K.x<3.5){float a=(1.-smoothstep(0.,.022,abs(r-.94)));a+=.08*smoothstep(.45,.94,r)*step(r,.94);o=vec4(C.rgb*C.a*a,0.);}
        else{float n=ru(vec3(q*2.2,K.y*7.))*.65+ru(vec3(q*5.3,K.y*3.))*.35,a=smoothstep(1.,.05,r+n*.7-.2);vec3 f=mix(C.rgb*.55,vec3(1.,.86,.58),a*a*(.35+n*.65));o=vec4(f*a*C.a*1.5,a*C.a*.5);}}`],
    claro: [PLANO, `${CAB}in vec2 q;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 x=texture(a,q+px*(vec2(i&1,i>>1)*2.-1.)).rgb;c+=max(x-.55,0.)*1.3;}o=vec4(c*.25,1.);}`],
    difumina: [PLANO, `${CAB}in vec2 q;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){o=texture(a,q)*.227+(texture(a,q+px*1.385)+texture(a,q-px*1.385))*.316+(texture(a,q+px*3.231)+texture(a,q-px*3.231))*.0703;}`],
    final: [PLANO, `${CAB}in vec2 q;out vec4 o;uniform sampler2D a,b,c;uniform float gris;${RUIDO}void main(){vec3 x=texture(a,q).rgb+texture(b,q).rgb*.7+texture(c,q).rgb*.85;x=(x*(1.+x*.18))/(1.+x*.62);x=pow(max(x,0.),vec3(1./2.05));vec2 v=q-.5;x*=1.-dot(v,v)*.75;x+=(h2(gl_FragCoord.xy)-.5)/200.;o=vec4(x,1.);}`],
  };

  // ===== Motor =====
  let M = null; // lo que está montado ahora (uno a la vez)

  function crear(caja, op) {
    const ligero = !!op.ligero, quieto = !!op.quieto, lenta = op.camaraLenta !== false;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline-offset:-3px;border-radius:inherit';
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Pelea en 3D: ${op.a?.nombre || 'nave A'} contra ${op.b?.nombre || 'nave B'}. Arrastra para girar la cámara.`);
    if (caja.clientHeight < 60) caja.style.height = 'clamp(260px, 56vw, 520px)';
    caja.appendChild(cv);
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: ligero ? 'default' : 'high-performance' });
    if (!gl) { cv.remove(); return null; }

    const ESC = [0.8, 0.8, 1, 1.25, 1.55, 1.9, 2.3], bandos = {};
    for (const k of ['a', 'b']) {
      const o = op[k] || {}, tam = Math.round(lim(Number(o.tam) || 2, 1, 6)), N = (k === 'a' ? naveA : naveB)(tam), E = empacar(N);
      bandos[k] = { k, ...N, ...E, esc: ESC[tam], eq: color(o.color, k === 'a' ? '8fe3f0' : 'ffb36b'), tono: k === 'a' ? [0.2, 0.235, 0.265] : [0.27, 0.22, 0.18], golpes: new Map(), heridas: [] };
      for (let i = 0; bandos[k].heridas.length < 5 && i < 60; i++) { const p = tocar(N.T, (azar(i + 5) - 0.5) * 0.4, (azar(i + 50) - 0.5) * 1.6); if (p) bandos[k].heridas.push([p[0] - 0.25 - azar(i) * 0.9, p[1] + 0.1, p[2]]); }
    }
    const { a: A, b: B } = bandos, rA = A.radios[0] * A.esc, rB = B.radios[0] * B.esc, hueco = 0.4 + 0.95 * (rA + rB);
    // El centro de la pelea queda en 0 y cada nave a su lado
    const mitad = (rA + rB + hueco) / 2; A.x = -mitad + rA; B.x = mitad - rB; A.signo = 1; B.signo = -1; A.rival = B; B.rival = A;

    let est = { t: 0, a: { escudo: 1, casco: 1 }, b: { escudo: 1, casco: 1 }, disparos: [], impactos: [], gana: null, fin: null };
    let reloj = 0, ult = 0, raf = 0, visible = true, vivo = true, sucio = true, caida = 0, enFinal = false, ultPoner = 0, G = null, escala = 1, lentos = 0, cuadros = 0;
    const INICIO_ZOOM = 1.18; // vista inicial un poco más lejos: ninguna nave se corta al girar
    const cam = { giro: 0, alto: 0, zg: 0, za: 0, zoom: INICIO_ZOOM, zz: INICIO_ZOOM }, info = { ms: 0, triangulos: (A.n + B.n) / 3, brillos: 0, escala: 1 };

    // --- Recursos de la tarjeta (se vuelven a crear si el navegador pierde el contexto) ---
    function preparar() {
      const armar = (v, f) => {
        const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, x]) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(p, h); return h; });
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`VS 3D: ${s.map((h) => gl.getShaderInfoLog(h)).join(' ')} ${gl.getProgramInfoLog(p)}`);
        s.forEach((h) => gl.deleteShader(h));
        const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
        return { p, u };
      };
      const g = { pr: {}, tex: {}, fb: {} };
      for (const [k, [v, f]] of Object.entries(FUENTES)) g.pr[k] = armar(v, f);
      const malla = (datos, partes, uso = gl.STATIC_DRAW, cada = 0) => {
        const vao = gl.createVertexArray(), buf = gl.createBuffer(), paso = partes.reduce((s, n) => s + n, 0) * 4; let d = 0;
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, datos, uso);
        partes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, paso, d); d += n * 4; if (cada) gl.vertexAttribDivisor(i, cada); });
        gl.bindVertexArray(null); return { vao, buf };
      };
      g.a = malla(A.d, [3, 3, 1, 4]); g.b = malla(B.d, [3, 3, 1, 4]);
      const h = panal(ligero ? 6 : 8); g.hex = malla(h, [4, 4]); g.nHex = h.length / 8;
      const nE = ligero ? 700 : 1700, e = new Float32Array(nE * 7);
      for (let i = 0; i < nE; i++) { const z = azar(i * 3.1) * 2 - 1, w = azar(i * 5.7 + 1) * 2 * PI, r = sqrt(1 - z * z), f = azar(i * 7.3) ** 9, tn = azar(i * 11.9), c = 0.18 + 1.5 * f; e.set([r * cos(w), z, r * sin(w), 1.5 + 3.6 * f, c * mez(0.75, 1, tn), c * 0.86, c * mez(1, 0.68, tn)], i * 7); }
      g.est = malla(e, [4, 3]); g.nE = nE; g.nada = gl.createVertexArray();
      g.max = ligero ? 420 : 1100; g.pd = new Float32Array(g.max * 14); g.par = malla(g.pd.byteLength, [3, 3, 2, 4, 2], gl.DYNAMIC_DRAW, 1);
      // Cielo: una vez
      const an = ligero ? 1024 : 2048; g.neb = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, g.neb); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, an, an / 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.neb, 0);
      gl.viewport(0, 0, an, an / 2); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(g.nada); gl.useProgram(g.pr.nebulosa.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      g.flot = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
      G = g; medir();
    }
    function soltarLienzos() { if (!G) return; for (const t of G.lien || []) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } if (G.ms) { gl.deleteFramebuffer(G.ms.fb); G.ms.r.forEach((r) => gl.deleteRenderbuffer(r)); } G.lien = []; G.ms = null; }
    function medir() {
      if (!G || gl.isContextLost()) return;
      const r = caja.getBoundingClientRect(), d = min(devicePixelRatio || 1, ligero ? 1.5 : 2) * escala, w = max(2, Math.round((r.width || 300) * d)), h = max(2, Math.round((r.height || 200) * d));
      if (G.w === w && G.h === h && G.lien?.length) return;
      soltarLienzos(); cv.width = G.w = w; cv.height = G.h = h; sucio = true;
      const fmt = G.flot ? gl.RGBA16F : gl.RGBA8, tipo = G.flot ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      const lienzo = (w, h) => { const tex = gl.createTexture(), fb = gl.createFramebuffer(); w = max(1, w | 0); h = max(1, h | 0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, tipo, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; };
      G.lien = [lienzo(w, h), lienzo(w / 4, h / 4), lienzo(w / 4, h / 4), lienzo(w / 10, h / 10), lienzo(w / 10, h / 10)];
      const n = min(ligero ? 2 : 4, gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES)[0] || 0), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const rb = [[fmt, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([f, donde]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, donde, gl.RENDERBUFFER, r); return r; });
      G.ms = { fb, r: rb };
    }

    // --- Dónde pega cada disparo --- (la misma altura «y» da siempre el mismo lugar)
    const costado = (y) => azar(y * 91.7 + 2.3) - 0.5;
    const enEscudo = (N, y) => { const u = uni([1, y * 1.15, costado(y) * 0.95]); return { dir: u, p: [u[0] * N.radios[0], u[1] * N.radios[1], u[2] * N.radios[2]] }; };
    function enCasco(N, y) { const k = Math.round(y * 200); if (!N.golpes.has(k)) { let p = null; for (let i = 0; i < 9 && !p; i++) p = tocar(N.T, y * 0.62 * (1 - i / 9), costado(y) * 2.3 * (1 - i / 9)); N.golpes.set(k, p || [0.5, 0, 0]); } return N.golpes.get(k); }

    // --- Un cuadro ---
    function dibujar() {
      if (!G || !G.ms || gl.isContextLost()) return;
      const T = quieto ? 0 : reloj, gana = est.gana === 'a' || est.gana === 'b' ? est.gana : null, fin = Number.isFinite(est.fin) && est.fin !== null ? est.fin : null;
      // La explosión corre sola cuando la web se detiene justo en «fin»; si la web sigue contando, manda su reloj
      const cayo = !!gana && fin !== null && est.t >= fin - 1e-3; let ex = 0;
      if (cayo) { if (est.t - fin > 0.02) ex = est.t - fin; else { const w = caida; ex = quieto ? 2.6 : lenta ? (w < 1.5 ? w * 0.42 : 0.63 + (w - 1.5)) : w; } ex = max(ex, 0.001); }
      const pierde = cayo ? bandos[gana].rival : null, oroK = cayo ? (quieto ? 0.8 : suave(0.3, 1.3, ex)) : 0;

      for (const N of [A, B]) {
        N.vida = lim(est[N.k]?.casco); N.escudo = lim(est[N.k]?.escudo); if (N === pierde) N.vida = 0;
        const f = N.k === 'a' ? 0 : 2.4, mv = quieto ? 0 : 1, y = sin(T * 0.8 + f) * 0.11 * mv, z = sin(T * 0.53 + f * 2) * 0.16 * mv;
        N.m = pose([N.x, y + (N.k === 'a' ? -0.06 : 0.1), z], N.esc, (sin(T * 0.53 + f * 2 + 1.2) * 0.13) * mv + (N.k === 'a' ? 0.1 : -0.08), sin(T * 0.8 + f + 1) * 0.03 * mv, N.k === 'a' ? 0 : PI);
        N.ex = N === pierde ? ex : 0; N.oro = cayo && N !== pierde ? oroK : 0;
      }

      // Cámara: en pantallas angostas mira más de costado para que las naves no queden chiquitas
      const asp = G.w / G.h, fov = 0.62, fx = Math.tan(fov / 2) * asp, base = mez(0.95, 0.24, suave(0.7, 2.1, asp));
      const gir = base + (quieto ? 0 : sin(T * 0.16) * 0.16) + cam.giro, alt = lim(0.2 + (quieto ? 0 : sin(T * 0.11 + 1) * 0.05) + cam.alto, -1.2, 1.35);
      const semi = mitad + 0.3, alto = max(rA * 0.62, rB * 0.62, 1.4);
      const lejos = max((semi * cos(base) + 0.4) / fx + semi * sin(base) * 0.72, alto / Math.tan(fov / 2) + semi * sin(base) * 0.72);
      const foco = pierde ? mez(0, pierde.x * 0.07, quieto ? 0 : suave(0, 0.5, ex) * (1 - suave(1.4, 2.8, ex))) + bandos[gana].x * 0.4 * (quieto ? 0 : suave(1.4, 3, ex)) : 0;
      const zm = 1 - (pierde && !quieto ? 0.1 * suave(1.4, 3, ex) : 0), temb = pierde && !quieto && !ligero ? exp(-ex * 4.5) * 0.09 : 0, at = [foco + sin(T * 31) * temb, sin(T * 27) * temb, 0];
      const zc = zm * cam.zoom, ojo = [at[0] - lejos * zc * sin(gir) * cos(alt), at[1] + lejos * zc * sin(alt), lejos * zc * cos(gir) * cos(alt)];
      const vi = mirar(ojo, at), vp = porMat(lente(fov, asp, 0.3, 300), vi), der = [vi[0], vi[4], vi[8]], arr = [vi[1], vi[5], vi[9]];
      const inv = invertir(vp);

      // --- Lo que brilla ---
      let n = 0; const P = G.pd, luces = [];
      const br = (p, tam, c, a, tipo = 0, sem = 0, d = null, ancho = 0) => { if (n >= G.max || !(a > 0.004)) return; P.set([p[0], p[1], p[2], d ? d[0] : 0, d ? d[1] : 0, d ? d[2] : 0, tam, ancho || tam, c[0], c[1], c[2], a, tipo, sem], n++ * 14); };
      const luz = (p, c, f) => { if (luces.length < 4 && f > 0.01) luces.push([p, c, f]); };
      // Humo y fuego de los daños (van primero: lo que brilla queda encima)
      for (const N of [A, B]) {
        const dn = 1 - N.vida; if (N.ex || dn < 0.25) continue;
        const cuantas = min(N.heridas.length, Math.ceil((dn - 0.2) * 6)), nh = ligero ? 3 : 9;
        for (let i = 0; i < cuantas; i++) for (let j = 0; j < nh; j++) {
          const f = (j / nh + T * 0.42 + azar(i * 9 + j) * 0.05) % 1, h = N.heridas[i], w = llevar(N.m, [h[0] - f * 1.9, h[1] + f * 0.35 + sin(f * 5 + i + j) * 0.06, h[2] + sin(f * 4 + j * 2) * 0.1]), s = N.esc, fz = lim((dn - 0.2) * 1.7);
          br(w, (0.1 + f * 0.42) * s, [0.06, 0.052, 0.05], (1 - f) * 0.55 * fz * lim(f * 6), 2, i + j * 1.7);
          if (f < 0.4) br(w, (0.09 + f * 0.22) * s, [1, 0.38, 0.08], (1 - f / 0.4) * 0.5 * fz * lim(f * 12), 4, j + i * 3 + 0.5);
        }
      }
      // Explosión del que cae
      if (pierde) {
        const c = llevar(pierde.m, [0, 0, 0]), s = pierde.esc, nf = ligero ? 10 : 30, ns = ligero ? 32 : 120;
        for (let i = 0; i < nf; i++) { // humo
          const u = uni([azar(i) - 0.5, azar(i + 40) - 0.5, azar(i + 80) - 0.5]), r0 = azar(i + 9), v = (0.6 + 1.7 * r0) * (1 - exp(-ex * 1.6)), p = [c[0] + u[0] * v * s * 1.35, c[1] + u[1] * v * s, c[2] + u[2] * v * s];
          br(p, (0.4 + 1.1 * (1 - exp(-ex * 1.4))) * s * (0.7 + r0 * 0.6), [0.075, 0.055, 0.048], 0.42 * suave(0.12, 0.7, ex) * exp(-ex * 0.42) * (quieto ? 0.6 : 1), 2, i * 1.3);
        }
        if (!quieto) {
          for (let i = 0; i < nf; i++) { // bolas de fuego, cada una con su retraso
            const re = azar(i + 23) * 0.32, e = ex - re; if (e <= 0) continue;
            const u = uni([azar(i + 3) - 0.5, azar(i + 43) - 0.5, azar(i + 83) - 0.5]), v = (0.25 + 1.25 * azar(i + 13)) * (1 - exp(-e * 2.6)), p = [c[0] + u[0] * v * s * 1.5, c[1] + u[1] * v * s * 0.9, c[2] + u[2] * v * s];
            br(p, (0.22 + 0.95 * (1 - exp(-e * 3))) * s * (0.6 + azar(i) * 0.7), [1, 0.36, 0.07], 0.85 * lim(e * 14) * exp(-e * 2.1), 4, i * 2.1);
          }
          for (let i = 0; i < ns; i++) { // chispas largas
            const u = uni([azar(i * 3 + 1) - 0.5, azar(i * 3 + 2) - 0.5, azar(i * 3 + 3) - 0.5]), v0 = 2.5 + 6.5 * azar(i + 7), k = (1 - exp(-ex * 1.25)) / 1.25 * v0 * s * 0.75, p = [c[0] + u[0] * k, c[1] + u[1] * k, c[2] + u[2] * k];
            br(p, (0.05 + 0.24 * exp(-ex * 1.6)) * s, mezV([1, 0.32, 0.06], [1, 0.8, 0.42], exp(-ex * 1.8)), 1.5 * exp(-ex * (0.9 + azar(i) * 1.1)), 1, 0, u, 0.028 * s);
          }
          br(c, s * (1.2 + 4.2 * (1 - exp(-ex * 5))), [1, 0.72, 0.4], 1.5 * lim(ex * 16) * exp(-ex * 3.4)); // un solo destello
          br(c, s * (0.4 + 7 * (1 - exp(-ex * 1.5))), [1, 0.58, 0.24], 0.75 * lim(ex * 10) * exp(-ex * 1.9), 3);
          luz(c, [1, 0.55, 0.25], 26 * s * lim(ex * 10) * exp(-ex * 2.4));
        }
        for (let i = 0; i < (ligero ? 6 : 14); i++) { const u = uni([azar(i + 61) - 0.5, azar(i + 62) - 0.5, azar(i + 63) - 0.5]), v = (0.6 + 2.2 * azar(i + 5)) * (1 - exp(-ex)) * s; br([c[0] + u[0] * v, c[1] + u[1] * v, c[2] + u[2] * v], 0.07 * s, [1, 0.4, 0.1], 0.7 * lim(ex) * (0.7 + 0.3 * sin(T * 2 + i)) * exp(-ex * 0.1)); }
        const g = bandos[gana], w = llevar(g.m, [0, 0, 0]); br(w, g.radios[0] * g.esc * 1.55, ORO, 0.17 * oroK); luz([w[0], w[1] + 1.8 * g.esc, w[2] + 1.4 * g.esc], ORO, 3.2 * oroK * g.esc * g.esc);
      }
      // Motores
      for (const N of [A, B]) if (!N.ex) for (const [x, y, z, r] of N.toberas) {
        const p = llevar(N.m, [x - 0.06, y, z]), q = llevar(N.m, [x - 0.42, y, z]), d = uni(resta(p, q)), f = (1 + (quieto ? 0 : 0.09 * sin(T * 13 + z * 5))) * mez(0.6, 1, N.vida);
        br(p, r * 2.5 * N.esc, N.eq, 0.6 * f); br(q, 0.62 * N.esc * f, mezV(N.eq, [1, 1, 1], 0.25), 0.8 * f, 1, 0, d, r * 0.85 * N.esc);
      }
      // Golpes: en el escudo encienden sus celdas; en el casco sueltan chispas y humo
      for (const N of [A, B]) N.hits = [];
      const golpes = (est.impactos || []).filter((g) => bandos[g.en] && g.hace >= 0 && g.hace < 1.1).sort((x, y) => x.hace - y.hace);
      if (!cayo) for (const g of golpes.slice(0, ligero ? 8 : 30)) {
        const N = bandos[g.en], c = TIPOS[g.tipo] || TIPOS.fis, h = g.hace, y = lim(Number(g.y) || 0, -0.5, 0.5); if (N.ex) continue;
        if (N.escudo > 0.004) {
          const q = enEscudo(N, y), w = llevar(N.m, q.p); N.hits.push([q.dir, h, c]);
          br(w, 0.62 * N.esc ** 0.5 * (0.6 + h * 2), c, (quieto ? 0.35 : 0.95) * exp(-h * 9)); luz(w, c, 1.6 * exp(-h * 9) * (quieto ? 0.4 : 1));
        } else {
          const q = enCasco(N, y), w = llevar(N.m, q), s = N.esc ** 0.5, ns = ligero ? 4 : quieto ? 5 : 16;
          br(w, (0.2 + h * 1.1) * s, [0.08, 0.07, 0.066], 0.45 * lim(h * 9) * exp(-h * 3), 2, y * 30);
          br(w, 0.55 * s, mezV(c, [1, 0.7, 0.35], 0.4), (quieto ? 0.35 : 1.25) * exp(-h * 10)); br(w, 0.3 * s, [1, 0.42, 0.1], 0.9 * exp(-h * 4.5), 4, y * 50);
          luz(w, mezV(c, [1, 0.6, 0.3], 0.5), 2.4 * exp(-h * 7) * (quieto ? 0.4 : 1));
          for (let i = 0; i < ns; i++) { const r = y * 97 + i * 3.3, u = uni([N.signo * (0.25 + azar(r)), (azar(r + 1) - 0.42) * 1.7, (azar(r + 2) - 0.5) * 1.9]), k = (1 - exp(-h * 3.2)) * (0.5 + 1.5 * azar(r + 4)) * s; br([w[0] + u[0] * k, w[1] + u[1] * k - h * h * 0.12, w[2] + u[2] * k], (0.03 + 0.11 * exp(-h * 4)) * s, mezV(c, [1, 0.78, 0.4], 0.45), 1.7 * exp(-h * (3 + 3 * azar(r + 5))), 1, 0, u, 0.017 * s); }
        }
      }
      // Disparos en el aire
      if (!cayo) for (const z of (est.disparos || []).slice(0, ligero ? 24 : 60)) {
        const N = bandos[z.de]; if (!N || N.ex) continue;
        const R = N.rival, c = TIPOS[z.tipo] || TIPOS.fis, y = lim(Number(z.y) || 0, -0.5, 0.5), k = lim(z.avance), de = llevar(N.m, N.bocas[floor(azar(y * 53.3 + 7) * N.bocas.length) % N.bocas.length]); let a;
        if (z.acierta !== false && !R.ex) a = llevar(R.m, R.escudo > 0.004 ? enEscudo(R, y).p : enCasco(R, y));
        else { const l = azar(y * 31 + 4) * 2 * PI, f = (R.radios[1] * 1.25 + 0.4) * R.esc, q = [R.x, R.m[13] + (sin(l) + Math.sign(sin(l)) * 0.35) * f, R.m[14] + cos(l) * f * 1.5]; a = mezV(de, q, 1.9); } // pasa de largo
        const v = resta(a, de), L = hypot(...v), d = [v[0] / L, v[1] / L, v[2] / L], s = N.esc ** 0.4, p = mezV(de, a, k), gas = z.acierta === false ? 1 - suave(0.6, 1, k) : 1;
        if (k < 0.3) br(de, 0.5 * s, c, (quieto ? 0.3 : 0.9) * (1 - k / 0.3));
        const raya = (l, w, f) => { l = min(l * s, L * k) / 2; br([p[0] - d[0] * l, p[1] - d[1] * l, p[2] - d[2] * l], l, c, f * gas, 1, 0, d, w * s); };
        if (z.tipo === 'ene') { raya(2.3, 0.085, 1.7); raya(2.5, 0.24, 0.35); br(p, 0.24 * s, c, 0.55 * gas); }
        else if (z.tipo === 'dis') { br(p, 0.46 * s, c, 1.15 * gas); const u = uni(cruz(d, [0, 1, 0.01])), w = cruz(u, d); for (let i = 0; i < (ligero ? 3 : 9); i++) { const g = max(0, k - (i * 0.13 * s) / L), an = g * L * 3.6, r = 0.13 * s, q = mezV(de, a, g); for (const m of DOS) br([0, 1, 2].map((e) => q[e] + (u[e] * cos(an) + w[e] * sin(an)) * r * m), 0.13 * s * (1 - i / 11), c, 0.75 * gas * (1 - i / 9)); } }
        else { raya(0.85, 0.06, 1.8); raya(1.5, 0.15, 0.3); br(p, 0.17 * s, [1, 0.75, 0.4], 0.8 * gas); }
      }
      info.brillos = n;

      // --- A la pantalla ---
      const usa = (k) => { const q = G.pr[k]; gl.useProgram(q.p); return q.u; }, ima = (u, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
      let u; gl.bindFramebuffer(gl.FRAMEBUFFER, G.ms.fb); gl.viewport(0, 0, G.w, G.h); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearColor(0.004, 0.003, 0.003, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); u = usa('cielo'); gl.uniformMatrix4fv(u.inv, false, inv); ima(u.neb, 0, G.neb); gl.bindVertexArray(G.nada); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = usa('estrellas'); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.ojo, ojo); gl.uniform1f(u.px, max(0.8, G.h / 620)); gl.uniform1f(u.t, T); gl.bindVertexArray(G.est.vao); gl.drawArrays(gl.POINTS, 0, G.nE);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      const lp = new Float32Array(16), lc = new Float32Array(12); luces.forEach(([p, c, f], i) => { lp.set([...p, f], i * 4); lc.set(c, i * 3); });
      u = usa('nave'); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.ojo, ojo); gl.uniform1f(u.t, T); gl.uniform4fv(u.luz, lp); gl.uniform3fv(u.lc, lc); ima(u.neb, 0, G.neb);
      for (const N of [A, B]) { gl.uniformMatrix4fv(u.mo, false, N.m); gl.uniform3fv(u.eq, N.eq); gl.uniform3fv(u.tono, N.tono); gl.uniform1f(u.vida, N.vida); gl.uniform1f(u.oro, N.oro); gl.uniform1f(u.ex, N.ex); gl.uniform1f(u.tg, 1); gl.uniform1f(u.emp, mez(0.5, 1, N.vida)); gl.bindVertexArray(G[N.k].vao); gl.drawArrays(gl.TRIANGLES, 0, N.n); }
      gl.depthMask(false); gl.enable(gl.BLEND);
      u = usa('escudo'); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.ojo, ojo); gl.uniform1f(u.t, T); gl.uniform1f(u.qu, quieto ? 1 : 0); gl.bindVertexArray(G.hex.vao);
      for (const N of [A, B]) { if (N.escudo <= 0.001 || N.ex) continue; const g = new Float32Array(32).fill(-1), c = new Float32Array(24); N.hits.slice(0, 8).forEach(([d, h, k], i) => { g.set([...d, h], i * 4); c.set(k, i * 3); }); gl.uniformMatrix4fv(u.mo, false, N.m); gl.uniform3fv(u.ra, N.radios); gl.uniform3fv(u.eq, N.eq); gl.uniform1f(u.fr, N.escudo); gl.uniform4fv(u.go, g); gl.uniform3fv(u.gc, c); gl.drawArrays(gl.TRIANGLES, 0, G.nHex); }
      if (n) { u = usa('brillo'); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.ojo, ojo); gl.uniform3fv(u.der, der); gl.uniform3fv(u.arr, arr); gl.bindBuffer(gl.ARRAY_BUFFER, G.par.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P, 0, n * 14); gl.bindVertexArray(G.par.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      // Resplandor y color final
      const [L0, L1, L2, L3, L4] = G.lien; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, G.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, L0.fb); gl.blitFramebuffer(0, 0, G.w, G.h, 0, 0, G.w, G.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindVertexArray(G.nada);
      const pasa = (k, de, a, x, y) => { u = usa(k); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.viewport(0, 0, a.w, a.h); ima(u.a, 0, de.tex); gl.uniform2f(u.px, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      pasa('claro', L0, L1, 1 / G.w, 1 / G.h); pasa('difumina', L1, L2, 1 / L1.w, 0); pasa('difumina', L2, L1, 0, 1 / L1.h); pasa('difumina', L1, L4, 1 / L3.w, 0); pasa('difumina', L4, L3, 0, 1 / L3.h); pasa('difumina', L3, L4, 2 / L3.w, 0); pasa('difumina', L4, L3, 0, 2 / L3.h);
      u = usa('final'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, G.w, G.h); ima(u.a, 0, L0.tex); ima(u.b, 1, L1.tex); ima(u.c, 2, L3.tex); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
    }
    function invertir(m) { // inversa general de 4 × 4
      const a = Array.from({ length: 4 }, (_, r) => [0, 1, 2, 3].map((c) => m[c * 4 + r]).concat([0, 1, 2, 3].map((c) => +(c === r))));
      for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (abs(a[r][i]) > abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i] || 1e-9; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } }
      const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][c + 4]; return o;
    }

    // --- Reloj propio: cámara, motores y explosión siguen vivos aunque la pelea esté en pausa ---
    function paso(ahora) {
      raf = 0; if (!vivo) return;
      // En celular: hasta 60 cuadros por segundo peleando y 30 en pausa, para que no se caliente
      const calma = ahora - ultPoner > 400 && !(enFinal && caida < 5) && !dedo; if (ligero && ult && ahora - ult < (calma ? 31 : 13)) { raf = requestAnimationFrame(paso); return; }
      const real = ult ? (ahora - ult) / 1000 : 0.016, dt = min(0.05, real); ult = ahora; reloj += dt; if (enFinal) caida += dt;
      const f = 1 - exp(-dt * 10); cam.giro += (cam.zg - cam.giro) * f; cam.alto += (cam.za - cam.alto) * f; cam.zoom += (cam.zz - cam.zoom) * f;
      const t0 = performance.now(); dibujar(); sucio = false; info.ms = mez(info.ms, performance.now() - t0, 0.1);
      // Si la PC o el celular no llega, baja la resolución poco a poco (nunca la pelea)
      if (real < 0.2 && !(ligero && calma)) { cuadros++; if (real > 0.024) lentos++; if (cuadros >= 60) { if (lentos > 36 && escala > 0.55) { escala *= 0.82; info.escala = escala; medir(); } cuadros = lentos = 0; } }
      seguir();
    }
    const moviendo = () => abs(cam.zg - cam.giro) + abs(cam.za - cam.alto) + abs(cam.zz - cam.zoom) > 0.002;
    function seguir() { if (vivo && !raf && visible && !document.hidden && (!quieto || sucio || moviendo())) raf = requestAnimationFrame(paso); }
    const pedir = () => { sucio = true; if (!raf) ult = 0; seguir(); };

    // --- Eventos ---
    let dedo = null; const oye = [], on = (q, e, f, o) => { q.addEventListener(e, f, o); oye.push(() => q.removeEventListener(e, f, o)); };
    // Acercar y alejar: rueda del ratón, pellizco con dos dedos y zoom(±) desde la web
    const acercar = (k) => { cam.zz = lim(cam.zz * k, 0.4, 2.2); pedir(); };
    const dedos = new Map(); let pellizco = 0;
    const distDedos = () => { const [a, b] = [...dedos.values()]; return hypot(a[0] - b[0], a[1] - b[1]); };
    on(cv, 'wheel', (e) => { e.preventDefault(); acercar(exp(lim(e.deltaY, -120, 120) * 0.0015)); }, { passive: false });
    on(cv, 'pointerdown', (e) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { pellizco = distDedos(); dedo = null; } });
    on(cv, 'pointermove', (e) => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2 && pellizco) { const d = distDedos(); if (d > 0) acercar(pellizco / d); pellizco = d; } });
    const sueltaDedo = (e) => { dedos.delete(e.pointerId); if (dedos.size < 2) pellizco = 0; };
    on(cv, 'pointerup', sueltaDedo); on(cv, 'pointercancel', sueltaDedo);
    cv.style.touchAction = 'none';
    on(cv, 'pointerdown', (e) => { if (e.button || dedos.size > 1) return; dedo = [e.pointerId, e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch {} cv.style.cursor = 'grabbing'; });
    on(cv, 'pointermove', (e) => { if (!dedo || dedo[0] !== e.pointerId || dedos.size > 1) return; cam.zg += (e.clientX - dedo[1]) * 0.0075; cam.za = lim(cam.za + (e.clientY - dedo[2]) * 0.005, -1.3, 1.1); dedo = [e.pointerId, e.clientX, e.clientY]; pedir(); });
    const suelta = () => { dedo = null; cv.style.cursor = 'grab'; }; on(cv, 'pointerup', suelta); on(cv, 'pointercancel', suelta);
    on(cv, 'dblclick', () => { cam.zg = Math.round(cam.giro / (2 * PI)) * 2 * PI; cam.za = 0; cam.zz = INICIO_ZOOM; pedir(); });
    on(cv, 'webglcontextlost', (e) => { e.preventDefault(); G = null; });
    on(cv, 'webglcontextrestored', () => { try { preparar(); pedir(); } catch (e) { console.warn(e); } });
    on(document, 'visibilitychange', pedir);
    const ro = new ResizeObserver(() => { medir(); pedir(); }), io = new IntersectionObserver((l) => { visible = l[l.length - 1].isIntersecting; if (visible) pedir(); }); ro.observe(caja); io.observe(cv);

    const soltar = () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); oye.forEach((f) => f()); soltarLienzos(); if (G) { Object.values(G.pr).forEach((p) => gl.deleteProgram(p.p)); for (const m of [G.a, G.b, G.hex, G.est, G.par]) { gl.deleteBuffer(m.buf); gl.deleteVertexArray(m.vao); } gl.deleteVertexArray(G.nada); gl.deleteTexture(G.neb); } G = null; gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); };
    try { preparar(); } catch (e) { console.warn(e); soltar(); return null; }
    pedir();
    return {
      soltar, info,
      poner(e) { if (!e) return; const f = Number.isFinite(e.fin) && e.fin !== null && (e.gana === 'a' || e.gana === 'b') && e.t >= e.fin - 1e-3; if (f && !enFinal) caida = 0; enFinal = f; est = e; ultPoner = performance.now(); pedir(); },
      foto() { dibujar(); return cv.toDataURL('image/png'); },
      zoom(k) { if (k === 0) { cam.zz = INICIO_ZOOM; pedir(); } else acercar(k); },
    };
  }

  let puede = null;
  window.IgnisVS3D = {
    version: '1.0.0',
    /** ¿Este navegador puede? (WebGL2 de verdad). Si no, la web sigue con el 2D. */
    disponible() {
      if (puede === null) { try { const g = document.createElement('canvas').getContext('webgl2'); puede = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { puede = false; } }
      return puede;
    },
    /** Devuelve true si quedó montado; false = usar el 2D. */
    montar(contenedor, opciones = {}) { this.destruir(); if (!contenedor) return false; M = crear(contenedor, opciones); if (!M) puede = false; return !!M; },
    actualizar(estado) { M?.poner(estado); },
    destruir() { M?.soltar(); M = null; },
    /** Imagen PNG de lo que se ve (para la tarjeta) y datos para medir. */
    foto() { return M ? M.foto() : null; },
    datos() { return M ? { ...M.info } : null; },
    /** Acercar (k < 1) o alejar (k > 1) la cámara; 0 = como al empezar. */
    zoom(k) { M?.zoom(k); },
  };
})();
