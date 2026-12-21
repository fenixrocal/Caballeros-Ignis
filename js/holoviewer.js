// 🛰️ Visor de hologramas 3D de Caballeros Ignis (Three.js).
// - No carga nada al abrir la página: Three.js y el .glb se bajan solo al pulsar "Ver holograma 3D".
// - Material de holograma propio (Fresnel cian con borde naranja de la Orden, líneas de escaneo y aristas).
// - Sin sombras, pixelRatio máximo 2, se pausa si la pestaña no se ve, y al cerrar libera toda la memoria.
// - Sin botón ni enlace de descarga, y el crédito del modelo siempre a la vista.
// Uso: IgnisHolo.abrir({ titulo: 'Nombre', glb: 'models/naves/x.glb', credito: '© …', rsi: 'https://…' })
//      IgnisHolo.para('Nombre de la nave') → datos de datos/hologramas.json o null
(function () {
  const VERSION = '0.188.0';
  const CDN = `https://cdn.jsdelivr.net/npm/three@${VERSION}`;
  const H = (window.IgnisHolo = window.IgnisHolo || {});
  // Se pueden cambiar (por ejemplo, para probar sin internet)
  H.modulos = H.modulos || {
    three: `${CDN}/+esm`,
    controles: `${CDN}/examples/jsm/controls/OrbitControls.js/+esm`,
    gltf: `${CDN}/examples/jsm/loaders/GLTFLoader.js/+esm`,
    meshopt: `${CDN}/examples/jsm/libs/meshopt_decoder.module.js/+esm`,
    draco: `${CDN}/examples/jsm/loaders/DRACOLoader.js/+esm`,
    dracoDecoder: `${CDN}/examples/jsm/libs/draco/gltf/`,
  };
  const CREDITO_RSI = 'Modelo 3D © Roberts Space Industries / Cloud Imperium Games. Visor de fans, no oficial.';
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Lista de hologramas (datos/hologramas.json) ----------
  let lista = null;
  H.cargarLista = async () => {
    if (lista) return lista;
    try { const r = await fetch('datos/hologramas.json'); lista = r.ok ? (await r.json()).naves || {} : {}; } catch { lista = {}; }
    return lista;
  };
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  H.para = async (nombre) => { const l = await H.cargarLista(); const k = Object.keys(l).find((x) => norm(x) === norm(nombre)); return k ? { titulo: k, ...l[k] } : null; };

  // ---------- Estilos (solo se agregan una vez) ----------
  function estilos() {
    if (document.getElementById('holo-estilos')) return;
    const s = document.createElement('style');
    s.id = 'holo-estilos';
    s.textContent = `
      .holo-fondo { position: fixed; inset: 0; z-index: 50; background: rgba(5, 8, 12, .82); backdrop-filter: blur(4px); display: grid; place-items: center; padding: 1rem; }
      .holo-caja { position: relative; width: min(1000px, 100%); height: min(680px, calc(100vh - 2rem)); border-radius: 18px; overflow: hidden; border: 1px solid color-mix(in srgb, #41e0ff 40%, transparent);
        background: radial-gradient(ellipse at 50% 60%, rgba(65, 224, 255, .12), transparent 60%), radial-gradient(ellipse at 50% 100%, rgba(230, 126, 34, .14), transparent 55%), #070b10; box-shadow: 0 0 40px rgba(65, 224, 255, .15); }
      .holo-caja canvas { display: block; width: 100% !important; height: 100% !important; touch-action: none; }
      .holo-cab { position: absolute; top: 0; left: 0; right: 0; display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .8rem 1rem; pointer-events: none; }
      .holo-cab h3 { margin: 0; color: #bff4ff; font-size: 1.1rem; letter-spacing: .06em; text-shadow: 0 0 12px rgba(65, 224, 255, .6); }
      .holo-cerrar { pointer-events: auto; background: rgba(0, 0, 0, .45); color: #fff; border: 1px solid rgba(255, 255, 255, .25); border-radius: 10px; width: 40px; height: 40px; font-size: 1.2rem; cursor: pointer; }
      .holo-cerrar:hover { border-color: #41e0ff; }
      .holo-credito { position: absolute; left: 0; right: 0; bottom: 0; padding: .55rem 1rem; font-size: .78rem; color: #9fd9e6; background: linear-gradient(0deg, rgba(0, 0, 0, .65), transparent); pointer-events: none; }
      .holo-ayuda { position: absolute; right: 1rem; bottom: 2.2rem; font-size: .75rem; color: rgba(191, 244, 255, .6); pointer-events: none; }
      .holo-estado { position: absolute; inset: 0; display: grid; place-items: center; color: #bff4ff; text-align: center; padding: 2rem; }
      .holo-estado a { color: #41e0ff; }
      .holo-barra { width: 220px; height: 4px; background: rgba(65, 224, 255, .15); border-radius: 4px; overflow: hidden; margin: .8rem auto 0; }
      .holo-barra span { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #41e0ff, #e67e22); transition: width .2s; }
      @media (max-width: 640px) { .holo-fondo { padding: 0; } .holo-caja { height: 100vh; border-radius: 0; } .holo-ayuda { display: none; } }`;
    document.head.appendChild(s);
  }

  // ---------- Material de holograma ----------
  function materialHolo(THREE) {
    return new THREE.ShaderMaterial({
      uniforms: { tiempo: { value: 0 }, colorA: { value: new THREE.Color('#41e0ff') }, colorB: { value: new THREE.Color('#e67e22') } },
      vertexShader: `
        varying vec3 vNormal; varying vec3 vVista; varying float vAltura;
        void main() {
          vec4 mundo = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = viewMatrix * mundo;
          vVista = normalize(-mv.xyz);
          vAltura = mundo.y;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float tiempo; uniform vec3 colorA; uniform vec3 colorB;
        varying vec3 vNormal; varying vec3 vVista; varying float vAltura;
        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vVista))), 2.2);
          float lineas = 0.55 + 0.45 * sin(vAltura * 60.0 - tiempo * 3.0);
          float barrido = smoothstep(0.0, 0.08, abs(fract(vAltura * 0.25 - tiempo * 0.15) - 0.5));
          vec3 color = mix(colorA, colorB, smoothstep(0.55, 1.0, fresnel));
          float alfa = clamp(0.10 + fresnel * 0.85, 0.0, 1.0) * (0.75 + 0.25 * lineas) * (0.6 + 0.4 * barrido);
          gl_FragColor = vec4(color * (0.6 + fresnel), alfa);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
  }

  // ---------- El visor ----------
  let actual = null;
  H.abrir = async ({ titulo = 'Holograma', glb, credito = CREDITO_RSI, rsi = '' } = {}) => {
    H.cerrar();
    estilos();
    const fondo = document.createElement('div');
    fondo.className = 'holo-fondo';
    fondo.setAttribute('role', 'dialog');
    fondo.setAttribute('aria-label', `Holograma 3D: ${titulo}`);
    fondo.innerHTML = `<div class="holo-caja">
        <div class="holo-estado"><div>🛰️ Cargando holograma…<div class="holo-barra"><span></span></div></div></div>
        <div class="holo-cab"><h3>${esc(titulo)}</h3><button type="button" class="holo-cerrar" aria-label="Cerrar">✕</button></div>
        <div class="holo-ayuda">Arrastra para girar · rueda o pellizco para acercar</div>
        <div class="holo-credito">${esc(credito)}</div>
      </div>`;
    document.body.appendChild(fondo);
    const caja = fondo.querySelector('.holo-caja');
    const estado = fondo.querySelector('.holo-estado');
    const barra = fondo.querySelector('.holo-barra span');
    const yo = { fondo, vivo: true, limpiar: [] };
    actual = yo;
    fondo.querySelector('.holo-cerrar').onclick = () => H.cerrar();
    fondo.addEventListener('click', (e) => { if (e.target === fondo) H.cerrar(); });
    const teclas = (e) => { if (e.key === 'Escape') H.cerrar(); };
    document.addEventListener('keydown', teclas);
    yo.limpiar.push(() => document.removeEventListener('keydown', teclas));
    caja.addEventListener('contextmenu', (e) => e.preventDefault());

    const fallar = (texto) => {
      if (!yo.vivo) return;
      estado.innerHTML = `<div>😕 ${esc(texto)}${rsi ? `<br><br><a href="${esc(rsi)}" target="_blank" rel="noopener">Ver la nave en el sitio oficial de RSI</a>` : ''}</div>`;
    };
    const prueba = document.createElement('canvas');
    if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) return fallar('Tu navegador no puede mostrar gráficos 3D (WebGL).');
    if (!glb) return fallar('Esta nave todavía no tiene holograma.');

    let THREE, OrbitControls, GLTFLoader, MeshoptDecoder, DRACOLoader;
    try {
      [THREE, { OrbitControls }, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import(H.modulos.three), import(H.modulos.controles), import(H.modulos.gltf), import(H.modulos.meshopt),
      ]);
    } catch (e) { return fallar('No se pudo cargar el visor 3D. Revisa tu conexión.'); }
    if (!yo.vivo) return;

    // Escena
    const movil = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: !movil, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);
    caja.prepend(renderer.domElement);
    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(40, 1, 0.01, 5000);
    const controles = new OrbitControls(camara, renderer.domElement);
    Object.assign(controles, { enableDamping: true, dampingFactor: 0.08, autoRotate: true, autoRotateSpeed: 0.8, enablePan: false });
    controles.addEventListener('start', () => { controles.autoRotate = false; });
    controles.addEventListener('end', () => { clearTimeout(yo.reanudar); yo.reanudar = setTimeout(() => { controles.autoRotate = true; }, 4000); });
    Object.assign(yo, { THREE, renderer, escena, controles });

    const ajustar = () => {
      const w = caja.clientWidth, h = caja.clientHeight;
      renderer.setSize(w, h, false);
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(caja);
    yo.limpiar.push(() => ro.disconnect());

    // Modelo
    const material = materialHolo(THREE);
    const lineasMat = new THREE.LineBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    yo.materiales = [material, lineasMat];
    let modelo;
    try {
      const cargador = new GLTFLoader();
      cargador.setMeshoptDecoder(MeshoptDecoder);
      try {
        ({ DRACOLoader } = await import(H.modulos.draco));
        const draco = new DRACOLoader();
        draco.setDecoderPath(H.modulos.dracoDecoder);
        cargador.setDRACOLoader(draco);
        yo.limpiar.push(() => draco.dispose());
      } catch { /* sin Draco: los .glb con Meshopt siguen funcionando */ }
      const gltf = await cargador.loadAsync(glb, (p) => { if (p.total) barra.style.width = `${Math.round((p.loaded / p.total) * 100)}%`; });
      modelo = gltf.scene;
    } catch (e) { return fallar('No se pudo cargar este modelo.'); }
    if (!yo.vivo) { liberarObjeto(modelo); return; }

    modelo.traverse((o) => {
      if (!o.isMesh) return;
      liberarMaterial(o.material);
      o.material = material;
      o.castShadow = o.receiveShadow = false;
      const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), lineasMat);
      o.add(aristas);
    });
    // Centrar y encuadrar
    const cajaModelo = new THREE.Box3().setFromObject(modelo);
    const centro = cajaModelo.getCenter(new THREE.Vector3());
    const radio = cajaModelo.getBoundingSphere(new THREE.Sphere()).radius || 1;
    modelo.position.sub(centro);
    escena.add(modelo);
    // Plataforma del holograma
    const anillo = new THREE.Mesh(new THREE.RingGeometry(radio * 0.62, radio * 0.645, 96), new THREE.MeshBasicMaterial({ color: 0xe67e22, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.y = -(cajaModelo.max.y - cajaModelo.min.y) / 2 - radio * 0.05;
    escena.add(anillo);
    yo.materiales.push(anillo.material);
    yo.modelo = modelo;
    yo.anillo = anillo;
    const distancia = radio / Math.sin((camara.fov * Math.PI) / 360);
    camara.near = radio / 100; camara.far = distancia * 20;
    camara.position.set(distancia * 0.7, distancia * 0.35, distancia * 0.75);
    camara.updateProjectionMatrix();
    controles.minDistance = radio * 0.8;
    controles.maxDistance = distancia * 3;
    controles.target.set(0, 0, 0);
    estado.remove();

    // Animación (se pausa si la pestaña no se ve)
    const reloj = new THREE.Clock();
    const cuadro = () => {
      if (!yo.vivo) return;
      yo.raf = requestAnimationFrame(cuadro);
      if (document.hidden) return;
      material.uniforms.tiempo.value = reloj.getElapsedTime();
      controles.update();
      renderer.render(escena, camara);
    };
    cuadro();
  };

  function liberarMaterial(m) {
    for (const x of [].concat(m || [])) {
      for (const v of Object.values(x)) if (v && v.isTexture) v.dispose();
      x.dispose?.();
    }
  }
  function liberarObjeto(o) {
    o?.traverse?.((x) => { x.geometry?.dispose?.(); if (x.material) liberarMaterial(x.material); });
  }

  /** Cierra el visor y libera la memoria (geometrías, materiales, texturas y el contexto WebGL). */
  H.cerrar = () => {
    const yo = actual;
    if (!yo) return;
    actual = null;
    yo.vivo = false;
    cancelAnimationFrame(yo.raf);
    clearTimeout(yo.reanudar);
    yo.limpiar.forEach((f) => { try { f(); } catch {} });
    if (yo.modelo) liberarObjeto(yo.modelo);
    if (yo.anillo) yo.anillo.geometry.dispose();
    (yo.materiales || []).forEach((m) => m.dispose());
    yo.controles?.dispose();
    if (yo.renderer) { yo.renderer.dispose(); yo.renderer.forceContextLoss(); yo.renderer.domElement.remove(); }
    yo.fondo.remove();
  };

  /** Pone un botón "Ver holograma 3D" en el elemento, si esa nave tiene holograma. */
  H.boton = async (contenedor, nombre) => {
    const h = await H.para(nombre);
    if (!h || !contenedor) return null;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton secundario holo-abrir';
    b.textContent = '🛰️ Ver holograma 3D';
    b.onclick = () => H.abrir(h);
    contenedor.appendChild(b);
    return b;
  };
})();
