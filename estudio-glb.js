// ✨ Estudio Ignis · modelo detallado (26 de diciembre de 2026): lee img/estudio/caballero.glb (el Caballero que hizo el dueño
// con Tripo, convertido a un glTF simple: una malla, color, relieve y metal/aspereza) y lo dibuja con WebGL2 propio, sin
// librerías ni internet. No trae esqueleto: gira, acerca y saca fotos; las poses son del Caballero hecho con código.
(() => {
  'use strict';
  const URL_GLB = 'img/estudio/caballero.glb?v=1';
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
    const TIPO = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const acc = (i) => { const a = j.accessors[i], v = vista(a.bufferView), T = TIPO[a.componentType]; return new T(v.buffer, v.byteOffset + (a.byteOffset || 0), a.count * N[a.type]); };
    const p = j.meshes[0].primitives[0], m = j.materials[p.material || 0], pbr = m.pbrMetallicRoughness || {};
    const img = async (t) => { if (!t) return null; const im = j.images[j.textures[t.index].source]; return createImageBitmap(new Blob([vista(im.bufferView)], { type: im.mimeType })); };
    const [color, relieve, metal] = await Promise.all([img(pbr.baseColorTexture), img(m.normalTexture), img(pbr.metallicRoughnessTexture)]);
    const pos = acc(p.attributes.POSITION), a = j.accessors[p.attributes.POSITION];
    return { pos, nor: acc(p.attributes.NORMAL), uv: acc(p.attributes.TEXCOORD_0), tan: p.attributes.TANGENT !== undefined ? acc(p.attributes.TANGENT) : null, idx: acc(p.indices), min: a.min, max: a.max, color, relieve, metal, dobles: !!m.doubleSided };
  }

  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec4 g;
  uniform mat4 uV, uM; out vec3 vP, vN; out vec2 vT; out vec4 vG;
  void main(){ vec4 w = uM * vec4(p, 1.); vP = w.xyz; vN = mat3(uM) * n; vG = vec4(mat3(uM) * g.xyz, g.w); vT = t; gl_Position = uV * w; }`;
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
  let S = null;
  async function montar(caja, { tinte = [1, .45, .1] } = {}) {
    if (S) { S.cv.hidden = false; return S; }
    const cv = document.createElement('canvas'); cv.className = 'es-glb'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'El Caballero Ignis, modelo detallado');
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!gl) throw new Error('Tu navegador no tiene WebGL2');
    caja.prepend(cv);
    const m = await leerGLB(URL_GLB);
    const prog = (() => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; })();
    const u = (n) => gl.getUniformLocation(prog, n);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, loc, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
    buf(m.pos, 0, 3); buf(m.nor, 1, 3); buf(m.uv, 2, 2); if (m.tan) buf(m.tan, 3, 4); else gl.vertexAttrib4f(3, 1, 0, 0, 1);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    const tipoI = m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    const tex = (im, i, srgb) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(srgb ? [200, 200, 200, 255] : [128, 128, 255, 255]));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    tex(m.color, 0, true); tex(m.relieve, 1, false); tex(m.metal, 2, false);
    // sombra de contacto en el piso (un cuadro bajo los pies)
    const piso = gl.createVertexArray(); gl.bindVertexArray(piso); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const y0 = m.min[1];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, y0, -.5, .5, y0, -.5, .5, y0, .5, -.5, y0, -.5, .5, y0, .5, -.5, y0, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttrib3f(1, 0, 1, 0); gl.vertexAttrib2f(2, 0, 0); gl.vertexAttrib4f(3, 1, 0, 0, 1);
    const alto = m.max[1] - m.min[1], centro = [(m.min[0] + m.max[0]) / 2, m.min[1] + alto * .49, (m.min[2] + m.max[2]) / 2];
    S = { cv, gl, cam: { gir: 0, alt: 6, zoom: 1, meta: { gir: 0, alt: 6, zoom: 1 } }, girar: false, tinte, modo: 0, antes: 0, pedido: 0,
      dibujar() {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const e = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(w * e) || cv.height !== Math.round(h * e)) { cv.width = Math.round(w * e); cv.height = Math.round(h * e); }
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
        const c = S.cam, D = alto * 2.3 * c.zoom, g = c.gir * rad, t = c.alt * rad, ojo = [centro[0] + Math.sin(g) * Math.cos(t) * D, centro[1] + Math.sin(t) * D, centro[2] + Math.cos(g) * Math.cos(t) * D];
        const V = por(persp(30 * rad, cv.width / cv.height, alto * .1, alto * 12), mirar(ojo, centro)), M = GIRO; // el modelo viene mirando a +x: se gira para que mire a la cámara
        gl.useProgram(prog); gl.uniformMatrix4fv(u('uV'), false, V); gl.uniformMatrix4fv(u('uM'), false, M); gl.uniform3fv(u('uOjo'), ojo); gl.uniform3fv(u('uL'), norm([-.45, .8, .55])); gl.uniform3fv(u('uTinte'), S.tinte);
        gl.uniform1i(u('uC'), 0); gl.uniform1i(u('uR'), 1); gl.uniform1i(u('uMR'), 2); gl.uniform1f(u('uTan'), m.tan && m.relieve ? 1 : 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(u('uSuelo'), 1); gl.bindVertexArray(piso); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true);
        gl.uniform1f(u('uModo'), S.modo); gl.uniform1f(u('uT'), performance.now() / 1000);
        if (S.modo === 1) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); }
        gl.uniform1f(u('uSuelo'), 0); gl.bindVertexArray(vao); if (m.dobles) gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, m.idx.length, tipoI, 0); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      },
      pedir() { if (!S.pedido) S.pedido = requestAnimationFrame(S.paso); },
      paso(t) {
        S.pedido = 0; const dt = Math.min(60, t - (S.antes || t)); S.antes = t; const c = S.cam, k = 1 - Math.exp(-dt / 120); let sigue = false;
        if (S.girar) { c.meta.gir -= dt * .02; sigue = true; }
        if (S.modo === 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) sigue = true; // el holograma se mueve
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
  window.EstudioGLB = { montar, get S() { return S; } };
})();
