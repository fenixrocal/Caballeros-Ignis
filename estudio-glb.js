// ✨ Estudio Ignis · modelo detallado (26 de diciembre de 2026): lee img/estudio/caballero.glb (el Caballero que hizo el dueño
// con Tripo, convertido a un glTF simple: una malla, color, relieve y metal/aspereza) y lo dibuja con WebGL2 propio, sin
// librerías ni internet. También la mascota Ignis (img/estudio/fenix.glb, sin esqueleto: se anima en el shader, `mascota()`). Desde el 26 de diciembre trae el esqueleto de Tripo (65 huesos con nombres de Mixamo): las poses
// se hacen aquí girando huesos (POSES_MX), con la piel calculada en la tarjeta de video (matrices de los huesos en una textura).
(() => {
  'use strict';
  const URL_GLB = 'img/estudio/caballero.glb?v=3';
  const rad = Math.PI / 180;
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; o[c * 4 + f] = s; } return o; };
  const mirar = (o, a) => { const z = norm([0, 1, 2].map((i) => o[i] - a[i])), x = norm(cruz([0, 1, 0], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, o), -punto(y, o), -punto(z, o), 1]; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };

  // ---------- leer el .glb ----------
  async function leerGLB(url) {
    const r = await fetch(url); if (!r.ok) throw new Error('No pude bajar el modelo (' + r.status + ')');
    const b = await r.arrayBuffer(), dv = new DataView(b);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('No es un archivo .glb');
    const jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, jl)));
    if ((j.extensionsRequired || []).length) throw new Error('El modelo pide extensiones que este lector no tiene: ' + j.extensionsRequired.join(', '));
    const bin = 20 + jl + 8, vista = (i) => { const v = j.bufferViews[i]; return new Uint8Array(b, bin + (v.byteOffset || 0), v.byteLength); };
    const TIPO = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const acc = (i) => { const a = j.accessors[i], v = vista(a.bufferView), T = TIPO[a.componentType]; return new T(v.buffer, v.byteOffset + (a.byteOffset || 0), a.count * N[a.type]); };
    const p = j.meshes[0].primitives[0], m = j.materials[p.material || 0], pbr = m.pbrMetallicRoughness || {};
    const img = async (t) => { if (!t) return null; const im = j.images[j.textures[t.index].source]; return createImageBitmap(new Blob([vista(im.bufferView)], { type: im.mimeType })); };
    const [color, relieve, metal] = await Promise.all([img(pbr.baseColorTexture), img(m.normalTexture), img(pbr.metallicRoughnessTexture)]);
    const pos = acc(p.attributes.POSITION), a = j.accessors[p.attributes.POSITION], nor = acc(p.attributes.NORMAL), uv = acc(p.attributes.TEXCOORD_0), idx = acc(p.indices);
    const tA = p.attributes.TANGENT !== undefined ? j.accessors[p.attributes.TANGENT] : null; let tan = tA && tA.type === 'VEC4' ? acc(p.attributes.TANGENT) : null;
    if (tan && !tan.some((x, i) => i % 4 < 3 && Math.abs(x) > 1e-3)) tan = null; // tangentes vacías (pasa con algunos .glb de Tripo): se calculan
    if (!tan) tan = tangentes(pos, nor, uv, idx);
    // 🦴 esqueleto (si lo trae): huesos con su padre y su pose de reposo, y la piel de cada vértice
    let piel = null;
    if (j.skins?.length && p.attributes.JOINTS_0 !== undefined) {
      const sk = j.skins[0], padre = new Map();
      j.nodes.forEach((n, i) => (n.children || []).forEach((c) => padre.set(c, i)));
      const orden = []; const visitar = (i) => { orden.push(i); (j.nodes[i].children || []).forEach(visitar); }; (j.scenes[j.scene || 0].nodes).forEach(visitar);
      piel = { huesos: sk.joints, ibm: acc(sk.inverseBindMatrices), padre, orden, nodos: j.nodes.map((n) => ({ nombre: (n.name || '').replace(/^mixamorig:/, ''), t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] })),
        jo: Float32Array.from(acc(p.attributes.JOINTS_0)), pe: Float32Array.from(acc(p.attributes.WEIGHTS_0)) };
    }
    const fm = [pbr.metallicFactor ?? 1, pbr.roughnessFactor ?? 1]; // sin textura de metal/aspereza: los números del material
    return { fm, pos, nor, uv, tan, idx, min: a.min, max: a.max, color, relieve, metal, dobles: !!m.doubleSided, piel };
  }
  // tangentes para el relieve cuando el archivo no las trae
  function tangentes(P, N, U, I) {
    const t = new Float32Array(P.length / 3 * 4), acu = new Float32Array(P.length);
    for (let k = 0; k < I.length; k += 3) {
      const [a, b, c] = [I[k], I[k + 1], I[k + 2]], e1 = [0, 1, 2].map((i) => P[b * 3 + i] - P[a * 3 + i]), e2 = [0, 1, 2].map((i) => P[c * 3 + i] - P[a * 3 + i]);
      const du1 = U[b * 2] - U[a * 2], dv1 = U[b * 2 + 1] - U[a * 2 + 1], du2 = U[c * 2] - U[a * 2], dv2 = U[c * 2 + 1] - U[a * 2 + 1], f = 1 / ((du1 * dv2 - du2 * dv1) || 1e-9);
      const T = [0, 1, 2].map((i) => f * (dv2 * e1[i] - dv1 * e2[i])); for (const v of [a, b, c]) for (let i = 0; i < 3; i++) acu[v * 3 + i] += T[i];
    }
    for (let v = 0; v < P.length / 3; v++) { const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], x = [acu[v * 3], acu[v * 3 + 1], acu[v * 3 + 2]], d = punto(n, x), o = norm(x.map((q, i) => q - n[i] * d)); t.set([...o, 1], v * 4); }
    return t;
  }

  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec4 g; layout(location=4) in vec4 jo; layout(location=5) in vec4 pe;
  uniform mat4 uV, uM; uniform float uPiel, uMasc, uTm; uniform vec4 uAni; uniform vec4 uCaja; uniform sampler2D uCv; uniform highp sampler2D uJ; out vec3 vP, vN; out vec2 vT; out vec4 vG;
  // 🐣 mascota sin esqueleto (uAni = aletear, flotar, saltito, cola/copete); uCaja = ancho medio, piso, alto, hombro x
  mat3 rotZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
  mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  void mascota(inout vec3 q, inout vec3 nn, inout vec3 gg, vec2 uvv){
    vec3 q0 = q, n0 = nn; float h = (q.y - uCaja.y) / uCaja.z, ax = abs(q.x), lado = sign(q.x), t = uTm;
    float suelo = 1. - step(.085, h); // el anillo holográfico del piso no se mueve
    // alas: desde el hombro, más giro cuanto más lejos (se doblan como plumas)
    float ala = smoothstep(uCaja.w * .8, uCaja.w * 1.9, ax) * smoothstep(.26, .36, h) * (1. - smoothstep(.66, .72, h) * (1. - smoothstep(uCaja.w * 1.45, uCaja.w * 1.75, ax)));
    vec3 col = textureLod(uCv, uvv, 0.).rgb; ala *= 1. - smoothstep(.0, .18, col.r - col.b); // alas = lo azul; el copete dorado se queda
    float aleteo = uAni.x * (sin(t * 9.) * .38 + .06) + uAni.z * .35 * max(0., sin(t * 5.03));
    vec3 hombro = vec3(lado * uCaja.w, uCaja.y + uCaja.z * .5, 0.);
    mat3 R = rotZ(lado * aleteo * ala * (.6 + .6 * smoothstep(uCaja.w, uCaja.x, ax))) * rotY(-lado * uAni.x * .18 * ala * cos(t * 9.));
    q = mix(q, hombro + R * (q - hombro), step(.001, ala)); nn = mix(nn, R * nn, step(.001, ala)); gg = mix(gg, R * gg, step(.001, ala));
    // cola (abajo) y copete (arriba) ondean
    float cola = 1. - smoothstep(.0, .3, h), cope = smoothstep(.78, 1., h);
    q.x += uAni.w * (cola * cola * .05 * sin(t * 3.1 - h * 9.) + cope * .03 * sin(t * 2.6 + h * 7.));
    q.z += uAni.w * cola * cola * .03 * cos(t * 2.3 - h * 7.);
    // respirar: el pecho se infla un poco
    float pecho = (1. - smoothstep(uCaja.w * .6, uCaja.w * 1.2, ax)) * smoothstep(.2, .4, h) * (1. - smoothstep(.55, .75, h));
    q.xz *= 1. + pecho * .025 * sin(t * 2.4) * uAni.y;
    // flotar + saltito (con aplastarse al caer)
    float p = fract(t * .62), salto = uAni.z * max(0., sin(p * 6.2832)) * .16 * uCaja.z, aplasta = uAni.z * smoothstep(.45, .5, p) * (1. - smoothstep(.5, .62, p)) * .12;
    q.y = uCaja.y + (q.y - uCaja.y) * (1. - aplasta) + uAni.y * sin(t * 1.9) * .025 * uCaja.z + uAni.y * .03 * uCaja.z + salto;
    q.xz *= 1. + aplasta * .6;
    q = mix(q, q0, suelo); nn = mix(nn, n0, suelo);
  }
  mat4 hueso(float i){ int k = int(i); return mat4(texelFetch(uJ, ivec2(0, k), 0), texelFetch(uJ, ivec2(1, k), 0), texelFetch(uJ, ivec2(2, k), 0), texelFetch(uJ, ivec2(3, k), 0)); }
  void main(){ mat4 S = mat4(1.); if (uPiel > .5) S = hueso(jo.x) * pe.x + hueso(jo.y) * pe.y + hueso(jo.z) * pe.z + hueso(jo.w) * pe.w;
    vec3 q = p, nn = n, gg = g.xyz; if (uMasc > .5) mascota(q, nn, gg, t);
    mat4 W = uM * S; vec4 w = W * vec4(q, 1.); vP = w.xyz; vN = mat3(W) * nn; vG = vec4(mat3(W) * gg, g.w); vT = t; gl_Position = uV * w; }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vP, vN; in vec2 vT; in vec4 vG; uniform sampler2D uC, uR, uMR; uniform vec3 uOjo, uL; uniform float uTan, uSuelo, uModo, uT; uniform vec3 uTinte; out vec4 o;
  vec3 cielo(vec3 d, float r){ vec3 c = mix(vec3(.05,.05,.06), vec3(.42,.40,.38), smoothstep(-.3, 1., d.y));
    c += vec3(1.5,1.4,1.3) * smoothstep(.82 - r * .5, .9, dot(d, normalize(vec3(-.3,.9,.4)))); c += uTinte * smoothstep(.6 - r * .4, .85, dot(d, normalize(vec3(.8,.2,-.6)))); return c; }
  void main(){
    if (uSuelo > .5) { float d = length(vP.xz); o = vec4(0., 0., 0., .55 * (1. - smoothstep(.0, .34, d))); return; }
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
    if (uTan > .5) { vec3 T = normalize(vG.xyz - N * dot(N, vG.xyz)), B = cross(N, T) * vG.w; vec3 m = texture(uR, vT).xyz * 2. - 1.; N = normalize(T * m.x + B * m.y + N * m.z); }
    vec3 base = pow(texture(uC, vT).rgb, vec3(2.2)); vec3 mr = texture(uMR, vT).rgb; float r = clamp(mr.g, .05, 1.), me = mr.b;
    vec3 V = normalize(uOjo - vP), H = normalize(uL + V); float nl = max(dot(N, uL), 0.), nh = max(dot(N, H), 0.), nv = max(dot(N, V), .02), a2 = pow(r, 4.);
    vec3 F0 = mix(vec3(.04), base, me), F = F0 + (1. - F0) * pow(1. - nv, 5.);
    float D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.)), k = (r + 1.) * (r + 1.) / 8., G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.);
    vec3 amb = mix(vec3(.16,.15,.15), vec3(.52,.50,.48), N.y * .5 + .5);
    vec3 col = base * (1. - me) * (amb + vec3(1.7,1.62,1.52) * nl) + cielo(reflect(-V, N), r) * F * mix(.9, .35, r) + D * G * F0 * nl * 2.2;
    col += uTinte * pow(1. - nv, 3.) * .35; // borde con la luz del fondo
    col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14); o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
    if (uModo > 1.5) { o = vec4(texture(uC, vT).rgb, 1.); return; } // ☀️ sin luces: el color tal cual
    if (uModo > .5) { // 🔷 holograma: cian, bordes que brillan, líneas que suben y un parpadeo suave
      float l = dot(texture(uC, vT).rgb, vec3(.3, .59, .11)), fr = pow(1. - nv, 2.2), lin = .55 + .45 * sin(vP.y * 900. - uT * 4.), bar = smoothstep(.0, .02, fract(vP.y * 6. - uT * .35)) * .25 + .75;
      vec3 c = vec3(.25, .9, 1.) * (.35 + l * .9) * lin * bar + vec3(.6, 1., 1.) * fr * 1.4;
      o = vec4(c * (.92 + .08 * sin(uT * 23.)), clamp(.28 + fr * .7 + l * .25, 0., 1.)); }
  }`;

  const GIRO = (() => { const c = Math.cos(-Math.PI / 2), n = Math.sin(-Math.PI / 2); return [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0, 0, 0, 0, 1]; })(); // −90° en Y
  // ---------- 🦴 poses con el esqueleto (giros en ejes del mundo: x a la izquierda del Caballero, y arriba, z hacia el frente) ----------
  const TRS = (t, q, e) => { const [x, y, z, w] = q, xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
    return [(1 - 2 * (yy + zz)) * e[0], 2 * (xy + wz) * e[0], 2 * (xz - wy) * e[0], 0, 2 * (xy - wz) * e[1], (1 - 2 * (xx + zz)) * e[1], 2 * (yz + wx) * e[1], 0, 2 * (xz + wy) * e[2], 2 * (yz - wx) * e[2], (1 - 2 * (xx + yy)) * e[2], 0, t[0], t[1], t[2], 1]; };
  const RXm = (a) => { const c = Math.cos(a), n = Math.sin(a); return [1, 0, 0, 0, 0, c, n, 0, 0, -n, c, 0, 0, 0, 0, 1]; }, RYm = (a) => { const c = Math.cos(a), n = Math.sin(a); return [c, 0, -n, 0, 0, 1, 0, 0, n, 0, c, 0, 0, 0, 0, 1]; }, RZm = (a) => { const c = Math.cos(a), n = Math.sin(a); return [c, n, 0, 0, -n, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const Tm = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  // [x, y, z] en grados por hueso; se aplican X, luego Y, luego Z, en ejes del mundo y sobre su articulación
  const POSES_MX = {
    firme: {},
    descanso: { Spine: [0, 6, 0], Head: [-4, 10, 0], LeftArm: [-4, 0, 8], RightArm: [6, 0, -6], LeftUpLeg: [-3, 0, 4], RightUpLeg: [3, 0, -2] },
    saludo: { RightShoulder: [0, 0, -16], RightArm: [-16, 0, -60], RightForeArm: [0, -6, -92], RightHand: [0, 0, -8], Head: [-4, 0, 0] }, // el hombro sube un poco: la hombrera acompaña al brazo
    cruzados: { LeftArm: [-18, 0, -6], LeftForeArm: [-96, -78, 0], RightArm: [-24, 0, 6], RightForeArm: [-92, 80, 0], Head: [-5, 0, 0] },
    senalar: { Spine: [0, -12, 0], RightArm: [-86, 0, -4], RightForeArm: [-4, 0, 0], Head: [3, -14, 0] },
    victoria: { RightShoulder: [0, 0, -30], RightArm: [0, 0, -124], RightForeArm: [0, 0, -10], LeftArm: [0, 0, 10], Head: [-14, 0, 0] },
    guardia: { Spine: [10, -16, 0], LeftArm: [-52, 0, -8], LeftForeArm: [-108, -20, 0], RightArm: [-44, 0, 8], RightForeArm: [-112, 24, 0], LeftUpLeg: [-18, 0, 10], LeftLeg: [24, 0, 0], RightUpLeg: [12, 0, -10], RightLeg: [10, 0, 0], Head: [-6, 14, 0] },
    reverencia: { Spine: [26, 0, 0], Spine1: [10, 0, 0], Head: [18, 0, 0], RightArm: [-30, 0, 8], RightForeArm: [-104, 64, 0], LeftArm: [16, 0, 4] },
  };
  const ANGULOS = new Set(Object.values(POSES_MX).flatMap((x) => Object.keys(x)).concat(['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine']));
  // 🐣 movimientos de la mascota con el esqueleto «Otro» de Tripo (nombres genéricos; se reconocieron por su lugar):
  // ala derecha bone_18→21, izquierda bone_14→16 y bone_41→43, cabeza tripo::Head_0, copete Head_1→4, cola Tail_0→4, patitas bone_2/3/5
  // mapa de huesos de cada mascota (`mascota` en montar): alas derecha/izquierda (cadenas del hombro a la punta), cola, copete, cabeza, patitas
  const MAPAS = { // cada hueso de ala con cuánto del aleteo le toca: el que nace en el pecho casi nada (si no, arrastra el cuerpo)
    holo: { alaD: [[['bone_18', .15], ['bone_19', 1], ['bone_20', .4]]], alaI: [[['bone_14', .15], ['bone_15', 1], ['bone_16', .4]], [['bone_41', .15], ['bone_42', 1], ['bone_43', .4]]], cola: ['tripo::Tail_0', 'tripo::Tail_1', 'tripo::Tail_2', 'tripo::Tail_3'],
      copete: ['tripo::Head_1', 'tripo::Head_2', 'tripo::Head_3'], cabeza: 'tripo::Head_0', patas: ['bone_2', 'bone_5'] },
    bebe: { alaD: [[['bone_6', 1], ['bone_7', .4]]], alaI: [[['bone_8', 1], ['bone_9', .4]]], cola: ['bone_10', 'tripo::Tail_0'], copete: ['bone_3', 'tripo::Head_2'], cabeza: 'tripo::Head_1', patas: ['tripo::Spine_0'] },
    ancestral: { alaD: [[['bone_14', .25], ['bone_15', 1], ['bone_16', .45]]], alaI: [[['bone_18', .25], ['bone_19', 1], ['bone_20', .45]]], cola: ['bone_22', 'tripo::Tail_0'], copete: ['bone_5', 'bone_6', 'tripo::Head_2', 'tripo::Head_3'], cabeza: 'tripo::Head_1', patas: ['tripo::0_Left_Limb_3', 'bone_28'] },
  };
  // v = { ritmo, fuerza }: en vuelo (easter egg) aletea más rápido y más amplio
  function fenix(t, [ale, flo, sal, col], M, v = { ritmo: 1, fuerza: 1 }) {
    const p = (t * .62) % 1, salto = sal ? Math.max(0, Math.sin(p * Math.PI * 2)) : 0;
    // aleteo: ~0,9 por segundo, bajar más rápido que subir (la fase se acelera en la bajada)
    const fa = t * 5.6 * v.ritmo, aleteo = Math.sin(fa + .45 * Math.sin(fa));
    const a = ale ? (aleteo * 20 + 6) * v.fuerza : 0, b = sal ? salto * 16 : 0, w = a + b, f = ale ? Math.cos(fa) * 4 : 0;
    const o = {};
    for (const c of M.alaD) c.forEach(([h, k]) => { o[h] = [0, -f * k, w * k]; });
    for (const c of M.alaI) c.forEach(([h, k]) => { o[h] = [0, f * k, -w * k]; });
    if (col) {
      M.cola.forEach((h, k) => { const c = Math.sin(t * 2.6 - k * .8); o[h] = [0, c * (6 + k * 2), k === 1 ? c * 3 : 0]; });
      M.copete.forEach((h, k) => { o[h] = [0, 0, Math.sin(t * 2.2 - k * .7) * (4 + k * 2)]; });
    }
    if (flo) { o[M.cabeza] = [Math.sin(t * 1.3) * 4, Math.sin(t * .9) * 9, Math.sin(t * 1.1) * 6]; M.patas.forEach((h, k) => { o[h] = [Math.sin(t * 2 + k) * 8, 0, 0]; }); }
    const sube = (flo ? .03 + Math.sin(t * 1.9) * .025 : 0) + salto * .16;
    return { ang: o, sube };
  }
  let ACT = null; const INST = {};
  // url = el .glb; mascota = animarla con código (sin esqueleto)
  async function montar(caja, { tinte = [1, .45, .1], url = URL_GLB, mascota = false } = {}) {
    if (INST[url]) { ACT = await INST[url]; ACT.cv.hidden = false; return ACT; }
    let listo; INST[url] = new Promise((r) => { listo = r; });
    try { const S = await crear(caja, tinte, url, mascota); ACT = S; listo(S); return S; } catch (e) { delete INST[url]; listo(null); throw e; }
  }
  async function crear(caja, tinte, url, mascota) {
    const cv = document.createElement('canvas'); cv.className = 'es-glb'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'El Caballero Ignis, modelo detallado');
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!gl) throw new Error('Tu navegador no tiene WebGL2');
    caja.prepend(cv);
    const m = await leerGLB(url);
    const prog = (() => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; })();
    const u = (n) => gl.getUniformLocation(prog, n);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
    buf(m.pos, 0, 3); buf(m.nor, 1, 3); buf(m.uv, 2, 2); if (m.tan) buf(m.tan, 3, 4); else gl.vertexAttrib4f(3, 1, 0, 0, 1);
    if (m.piel) { buf(m.piel.jo, 4, 4); buf(m.piel.pe, 5, 4); } else { gl.vertexAttrib4f(4, 0, 0, 0, 0); gl.vertexAttrib4f(5, 1, 0, 0, 0); }
    // matrices de los huesos en una textura de 4 × N (una fila por hueso)
    const texJ = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texJ);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const nH = m.piel ? m.piel.huesos.length : 1, datosJ = new Float32Array(nH * 16);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, nH, 0, gl.RGBA, gl.FLOAT, datosJ);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    const tipoI = m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    const tex = (im, i, srgb, vacio) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(vacio || (srgb ? [200, 200, 200, 255] : [128, 128, 255, 255])));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    tex(m.color, 0, true); tex(m.relieve, 1, false); tex(m.metal, 2, false, [0, Math.round(m.fm[1] * 255), Math.round(m.fm[0] * 255), 255]);
    // sombra de contacto en el piso (un cuadro bajo los pies)
    const piso = gl.createVertexArray(); gl.bindVertexArray(piso); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const y0 = m.min[1];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, y0, -.5, .5, y0, -.5, .5, y0, .5, -.5, y0, -.5, .5, y0, .5, -.5, y0, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttrib3f(1, 0, 1, 0); gl.vertexAttrib2f(2, 0, 0); gl.vertexAttrib4f(3, 1, 0, 0, 1);
    const alto = m.max[1] - m.min[1], centro = [(m.min[0] + m.max[0]) / 2, m.min[1] + alto * (mascota ? .47 : .49), (m.min[2] + m.max[2]) / 2];
    const S = { cv, gl, url, mascota, ani: [1, 1, 0, 1], cam: { gir: 0, alt: 6, zoom: 1, meta: { gir: 0, alt: 6, zoom: 1 } }, girar: false, grabando: false, tinte, modo: 0, antes: 0, pedido: 0,
      dibujar() {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const e = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(w * e) || cv.height !== Math.round(h * e)) { cv.width = Math.round(w * e); cv.height = Math.round(h * e); }
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        const c = S.cam, D = Math.max(alto, (m.max[0] - m.min[0]) * 1.05) * (S.mascota ? 2.85 : 2.3) * c.zoom, g = c.gir * rad, t = c.alt * rad, ojo = [centro[0] + Math.sin(g) * Math.cos(t) * D, centro[1] + Math.sin(t) * D, centro[2] + Math.cos(g) * Math.cos(t) * D];
        const V = por(persp(30 * rad, cv.width / cv.height, alto * .1, alto * 12), mirar(ojo, centro)), M = (m.max[0] - m.min[0]) < (m.max[2] - m.min[2]) ? GIRO : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; // si viene mirando a +x, se gira para que mire a la cámara
        gl.useProgram(prog); gl.uniformMatrix4fv(u('uV'), false, V); gl.uniformMatrix4fv(u('uM'), false, M); gl.uniform3fv(u('uOjo'), ojo); gl.uniform3fv(u('uL'), norm([-.45, .8, .55])); gl.uniform3fv(u('uTinte'), S.tinte);
        if (m.piel) S.huesos();
        gl.useProgram(prog); gl.uniform1f(u('uMasc'), S.mascota && !m.piel ? 1 : 0); gl.uniform1f(u('uTm'), performance.now() / 1000); gl.uniform4fv(u('uAni'), S.ani); gl.uniform1i(u('uCv'), 0); gl.uniform4f(u('uCaja'), m.max[0], m.min[1], alto, m.max[0] * .4);
        gl.uniform1i(u('uC'), 0); gl.uniform1i(u('uR'), 1); gl.uniform1i(u('uMR'), 2); gl.uniform1i(u('uJ'), 3); gl.uniform1f(u('uPiel'), m.piel ? 1 : 0); gl.uniform1f(u('uTan'), m.tan && m.relieve ? 1 : 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        if (!S.sinSombra) { gl.uniform1f(u('uSuelo'), 1); gl.bindVertexArray(piso); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true); }
        gl.uniform1f(u('uModo'), S.modo); gl.uniform1f(u('uT'), performance.now() / 1000);
        if (S.modo === 1) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); }
        gl.uniform1f(u('uSuelo'), 0); gl.bindVertexArray(vao); if (m.dobles) gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, m.idx.length, tipoI, 0); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      },
      pedir() { if (!S.pedido) S.pedido = requestAnimationFrame(S.paso); },
      piel: !!m.piel, ang: {}, meta: {}, caminar: false, tiempo: 0,
      pose(n) { if (!POSES_MX[n]) return; S.meta = JSON.parse(JSON.stringify(POSES_MX[n])); S.pedir(); },
      // calcula la matriz de cada hueso: reposo × giros (con los del padre) × matriz inversa de unión
      huesos() {
        const P = m.piel, G = new Map(), cam = S.caminar ? Math.sin(S.tiempo * 5.2) : 0, ida = S.caminar ? Math.max(0, Math.sin(S.tiempo * 5.2)) : 0, vuelta = S.caminar ? Math.max(0, -Math.sin(S.tiempo * 5.2)) : 0;
        const fx = S.mascota && MAPAS[S.mascota] ? fenix(performance.now() / 1000, S.ani, MAPAS[S.mascota], S.vuelo || undefined) : null;
        if (fx && S.extra) for (const [h, e] of Object.entries(S.extra)) { const a = fx.ang[h] || [0, 0, 0]; fx.ang[h] = a.map((x, i) => x + e[i]); } // giros extra (el vuelo: inclinarse, mirar, cola)
        const extra = fx ? fx.ang : S.caminar ? { LeftUpLeg: [-26 * cam, 0, 0], RightUpLeg: [26 * cam, 0, 0], LeftLeg: [40 * vuelta, 0, 0], RightLeg: [40 * ida, 0, 0], LeftArm: [20 * cam, 0, 0], RightArm: [-20 * cam, 0, 0] } : {};
        for (const i of P.orden) {
          const n = P.nodos[i], L = TRS(n.t, n.r, n.s), pa = P.padre.has(i) ? G.get(P.padre.get(i)) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
          let g = por(pa, L);
          const a = S.ang[n.nombre], e = extra[n.nombre];
          if (a || e) { const x = (a?.[0] || 0) + (e?.[0] || 0), y = (a?.[1] || 0) + (e?.[1] || 0), z = (a?.[2] || 0) + (e?.[2] || 0), q = [g[12], g[13], g[14]];
            g = por(Tm(q[0], q[1], q[2]), por(RZm(z * rad), por(RYm(y * rad), por(RXm(x * rad), por(Tm(-q[0], -q[1], -q[2]), g))))); }
          if (fx && n.nombre === 'tripo::Root' && fx.sube) g = por(Tm(0, fx.sube * alto, 0), g); // flotar y saltar (el anillo va en un hueso fijo)
          G.set(i, g);
        }
        P.huesos.forEach((h, k) => datosJ.set(S.sinAnillo && P.nodos[h].nombre === 'Armature' ? new Array(16).fill(0) : por(G.get(h), Array.from(P.ibm.subarray(k * 16, k * 16 + 16))), k * 16));
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texJ); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, nH, gl.RGBA, gl.FLOAT, datosJ);
      },
      paso(t) {
        S.pedido = 0; const dt = Math.min(60, t - (S.antes || t)); S.antes = t; const c = S.cam, k = 1 - Math.exp(-dt / 120); let sigue = false;
        if (S.girar) { c.meta.gir -= dt * .02; sigue = true; }
        if (S.grabando) sigue = true; // grabando video: dibujar cada cuadro
        if (S.mascota && !matchMedia('(prefers-reduced-motion: reduce)').matches) sigue = true; // la mascota siempre se mueve
        if (S.modo === 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) sigue = true; // el holograma se mueve
        if (m.piel) { // los huesos van suaves hacia la pose elegida
          for (const h of ANGULOS) { const a = S.ang[h] || [0, 0, 0], b = S.meta[h] || [0, 0, 0], n = a.map((v, i) => v + (b[i] - v) * k); if (n.some((v, i) => Math.abs(b[i] - v) > .05)) sigue = true; S.ang[h] = n; }
          if (S.caminar) { S.tiempo += dt / 1000; sigue = true; }
        }
        for (const x of ['gir', 'alt', 'zoom']) { const d = c.meta[x] - c[x]; if (Math.abs(d) > 1e-3) { c[x] += d * k; sigue = true; } else c[x] = c.meta[x]; }
        S.dibujar(); if (sigue) S.pedir(); else S.antes = 0;
      },
      mover(dx, dy) { const c = S.cam.meta; c.gir -= dx * .5; c.alt = Math.max(-10, Math.min(70, c.alt + dy * .35)); S.pedir(); },
      acercar(f) { const c = S.cam.meta; c.zoom = Math.max(.35, Math.min(1.6, c.zoom * f)); S.pedir(); },
      vista(n) { const c = S.cam.meta, g = { frente: 0, lado: 75, atras: 180 }[n] ?? 0; c.gir = S.cam.gir + ((g - S.cam.gir) % 360 + 540) % 360 - 180; c.alt = 6; S.pedir(); },
      reiniciar() { Object.assign(S.cam.meta, { gir: 0, alt: 6, zoom: 1 }); S.pedir(); },
    };
    // arrastrar = girar; rueda o pellizco = acercar
    const toques = new Map(); let pell = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); toques.set(e.pointerId, [e.clientX, e.clientY]); });
    cv.addEventListener('pointermove', (e) => { const a = toques.get(e.pointerId); if (!a) return; toques.set(e.pointerId, [e.clientX, e.clientY]);
      if (toques.size === 2) { const [p1, p2] = [...toques.values()], d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]); if (pell) S.acercar(pell / d); pell = d; return; } S.mover(e.clientX - a[0], e.clientY - a[1]); });
    const fin = (e) => { toques.delete(e.pointerId); pell = 0; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); S.acercar(e.deltaY > 0 ? 1.08 : 1 / 1.08); }, { passive: false });
    cv.addEventListener('dblclick', () => S.reiniciar());
    new ResizeObserver(() => S.dibujar()).observe(cv);
    S.dibujar();
    return S;
  }
  window.EstudioGLB = { montar, get S() { return ACT; } };
})();
