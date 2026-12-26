// 🔥 Easter egg (idea del dueño, 26 de diciembre de 2026): de vez en cuando el fénix azul (la mascota holográfica del Estudio)
// cruza volando la pantalla, da una vuelta en el aire y se va. Lo carga comun.js solo cuando le toca salir (pesa ~3 MB).
// No tapa nada (se puede tocar: «¡Encontraste a Ignis!»), sale una vez por visita y nunca con «reducir movimiento».
(() => {
  'use strict';
  if (window.__ignisVuela) return; window.__ignisVuela = true;
  const MODELO = 'img/estudio/fenix.glb?v=2', DURA = 9000; // milisegundos que dura la pasada
  const cargar = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s); });

  function aviso(texto) {
    const a = document.createElement('div');
    a.textContent = texto;
    a.setAttribute('role', 'status');
    Object.assign(a.style, { position: 'fixed', left: '50%', bottom: '1.4rem', transform: 'translateX(-50%)', zIndex: 10000, padding: '.7rem 1.1rem', borderRadius: '14px',
      background: 'rgba(8,20,32,.92)', color: '#bff3ff', border: '1px solid #38c6ff', boxShadow: '0 0 24px rgba(56,198,255,.45)', font: '600 1rem system-ui, sans-serif', textAlign: 'center', maxWidth: '90vw' });
    document.body.append(a); setTimeout(() => a.remove(), 4500);
  }

  async function volar() {
    if (!window.EstudioGLB) await cargar('estudio-glb.js?v=' + (document.querySelector('script[src*="comun.js"]')?.src.split('v=')[1] || '1'));
    const lado = Math.round(Math.min(260, Math.max(170, innerWidth * .2)));
    const caja = document.createElement('div');
    caja.className = 'ignis-vuela'; caja.title = '¿Lo atrapas?';
    Object.assign(caja.style, { position: 'fixed', left: '0', top: '0', width: lado + 'px', height: lado + 'px', zIndex: 9999, cursor: 'pointer', willChange: 'transform', transform: `translate(${-lado * 2}px, 0)` });
    document.body.append(caja);
    let S;
    try { S = await EstudioGLB.montar(caja, { url: MODELO, mascota: 'holo' }); } catch { caja.remove(); return; }
    Object.assign(S.cv.style, { width: '100%', height: '100%', display: 'block', touchAction: 'auto' });
    S.sinSombra = true; S.sinAnillo = true; S.ani = [1, 1, 0, 1]; S.vuelo = { ritmo: 1.5, fuerza: 1.55 }; S.modo = 0; S.tinte = [.22, .78, 1];
    let atrapado = false; // cuenta una vez por vuelo
    caja.addEventListener('click', () => {
      if (atrapado) return; atrapado = true;
      const n = (Number(localStorage.getItem('ignis-visto')) || 0) + 1; localStorage.setItem('ignis-visto', n);
      aviso(n === 1 ? '🔥 ¡Encontraste a Ignis, el fénix de la Orden!' : `🔥 ¡Encontraste a Ignis! Ya van ${n} veces.`);
    });
    const de = Math.random() < .5 ? 1 : -1; // de izquierda a derecha o al revés
    const t0 = performance.now(), W = innerWidth, H = innerHeight, y0 = H * (.18 + Math.random() * .3), R = Math.min(140, H * .18);
    const fin = () => { S.mascota = null; caja.remove(); S.gl.getExtension('WEBGL_lose_context')?.loseContext(); };
    let antes = null;
    const paso = (t) => {
      const u = (t - t0) / DURA; if (u >= 1) { fin(); return; }
      // cruza la pantalla; entre el 40 % y el 65 % da una vuelta completa (un rizo) y gira sobre sí mismo
      let x = -lado + (W + lado * 2) * u, y = y0 + Math.sin(u * Math.PI * 3) * 26, gir = de * 38;
      if (u > .4 && u < .65) { const a = (u - .4) / .25 * Math.PI * 2; y -= R * (1 - Math.cos(a)) / 1.4; x -= Math.sin(a) * R * .5; gir = de * 38 - de * a * 180 / Math.PI; }
      if (de < 0) x = W - x - lado;
      // vida en todo el cuerpo: se inclina hacia la curva, sube la nariz al subir, mira hacia donde va, cola y patitas con el viento
      const vy = antes ? (y - antes[1]) : 0, vx = antes ? (x - antes[0]) : de, s = t / 1000; antes = [x, y];
      const sube = Math.max(-1, Math.min(1, -vy / 4)), giro = Math.max(-1, Math.min(1, vx / 6)) * de;
      S.extra = {
        'tripo::Root': [-sube * 18 + Math.sin(s * 2.1) * 4, 0, -de * giro * 14 + Math.sin(s * 1.7) * 5], // cabeceo e inclinación
        'tripo::Head_0': [Math.sin(s * 2.3) * 6 + sube * 8, de * 16 + Math.sin(s * 1.4) * 8, Math.sin(s * 1.9) * 5], // mira hacia donde va
        'tripo::Tail_0': [sube * 10, Math.sin(s * 4.2) * 10, 0], 'tripo::Tail_1': [0, Math.sin(s * 4.2 - .8) * 14, 0], 'tripo::Tail_2': [0, Math.sin(s * 4.2 - 1.6) * 16, 0],
        bone_2: [20 + Math.sin(s * 6) * 10, 0, 0], bone_5: [20 + Math.sin(s * 6 + 1.2) * 10, 0, 0], // patitas recogidas que se balancean
      };
      caja.style.transform = `translate(${x}px, ${y}px)`;
      S.cam.gir = S.cam.meta.gir = gir; S.cam.alt = S.cam.meta.alt = 8;
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  // 🛡️ la otra sorpresa: el escudo holográfico se materializa en una esquina, da una vuelta y se desvanece
  async function escudo() {
    if (!window.EstudioGLB) await cargar('estudio-glb.js?v=' + (document.querySelector('script[src*="comun.js"]')?.src.split('v=')[1] || '1'));
    const lado = Math.round(Math.min(230, Math.max(150, innerWidth * .17))), izq = Math.random() < .5;
    const caja = document.createElement('div');
    caja.className = 'ignis-vuela'; caja.title = '¿Lo atrapas?';
    Object.assign(caja.style, { position: 'fixed', bottom: '4vh', [izq ? 'left' : 'right']: '3vw', width: lado + 'px', height: lado + 'px', zIndex: 9999, cursor: 'pointer', opacity: 0, transition: 'opacity .9s' });
    document.body.append(caja);
    let S;
    try { S = await EstudioGLB.montar(caja, { url: 'img/estudio/escudo.glb?v=1' }); } catch { caja.remove(); return; }
    Object.assign(S.cv.style, { width: '100%', height: '100%', display: 'block', touchAction: 'auto' });
    S.sinSombra = true; S.modo = 1; S.tinte = [.22, .78, 1];
    let atrapado = false;
    caja.addEventListener('click', () => {
      if (atrapado) return; atrapado = true;
      const n = (Number(localStorage.getItem('escudo-visto')) || 0) + 1; localStorage.setItem('escudo-visto', n);
      aviso(n === 1 ? '🛡️ ¡Encontraste el escudo de la Orden!' : `🛡️ ¡Encontraste el escudo! Ya van ${n} veces.`);
    });
    const t0 = performance.now(), DUR = 7000;
    requestAnimationFrame(() => { caja.style.opacity = 1; });
    const paso = (t) => {
      const u = (t - t0) / DUR;
      if (u >= 1) { caja.remove(); S.gl.getExtension('WEBGL_lose_context')?.loseContext(); return; }
      if (u > .82) caja.style.opacity = 0;
      S.cam.gir = S.cam.meta.gir = -360 * Math.min(1, u / .8) * (izq ? -1 : 1); S.cam.alt = S.cam.meta.alt = 6 + Math.sin(u * Math.PI) * 6;
      caja.style.transform = `translateY(${Math.sin(t / 700) * 6}px)`; S.pedir();
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  window.IgnisVuela = volar; window.IgnisEscudo = escudo;
  // 2 de cada 3 veces el fénix, 1 de cada 3 el escudo (#ignis = fénix, #escudo = escudo)
  if (location.hash === '#escudo' || (location.hash !== '#ignis' && Math.random() < 1 / 3)) escudo(); else volar();
})();
