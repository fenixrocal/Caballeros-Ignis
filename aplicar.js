// Aplica ajustes.js a la página: colores, logo, nombre, textos y enlace del Discord.
(function () {
  const colores = () => {
    for (const [k, v] of Object.entries((window.AJUSTES || {}).colores || {})) document.documentElement.style.setProperty(`--${k}`, v);
  };
  colores();

  function pintar() {
    const A = window.AJUSTES || {};
    colores();
    const poner = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
    if (A.logo) {
      poner('img[data-logo]', (el) => { el.src = A.logo; });
      poner('link[rel="icon"]', (el) => { el.href = A.logo === 'img/escudo-orden.webp' ? 'img/favicon-orden.png' : A.logo; });
    }
    if (A.nombre) poner('[data-nombre]', (el) => {
      const [a, ...b] = A.nombre.split(' ');
      el.innerHTML = el.dataset.nombre === 'dos' && b.length ? `${a} <span>${b.join(' ')}</span>` : A.nombre;
    });
    if (A.discord) poner('[data-discord]', (el) => { el.href = A.discord; });
    // Portada: fondo y personaje (se suben desde el panel)
    // Si hay varias portadas y está activado, se elige una distinta en cada visita
    let fondo = A.fondo;
    const portadas = Array.isArray(A.fondos) ? A.fondos.filter(Boolean) : [];
    if (A.rotar && portadas.length > 1 && document.querySelector('[data-portada]')) {
      if (!pintar.fondo) {
        let ultima = ''; try { ultima = localStorage.getItem('portada-ultima') || ''; } catch (e) { /* sin memoria */ }
        const otras = portadas.filter((f) => f !== ultima);
        pintar.fondo = otras[Math.floor(Math.random() * otras.length)];
        try { localStorage.setItem('portada-ultima', pintar.fondo); } catch (e) { /* sin memoria */ }
      }
      fondo = pintar.fondo;
    }
    poner('[data-portada]', (el) => {
      el.style.setProperty('--portada-fondo', fondo ? `url("${fondo}")` : 'none');
      el.classList.toggle('con-fondo', !!fondo);
      el.classList.toggle('con-arte', !!A.arte);
      el.classList.toggle('fondo-centro', !!fondo && A.fondoLado === 'centro');
      // Si la portada tiene contenido de CIG (naves o marcas del juego), lleva el aviso de marca y "Made By The Community"
      const conCig = /portada-outland/.test(fondo || '') || (Array.isArray(A.fondosCig) && A.fondosCig.includes(fondo));
      let aviso = el.querySelector(':scope > .aviso-cig');
      if (conCig && !aviso) {
        aviso = document.createElement('div');
        aviso.className = 'aviso-cig';
        aviso.innerHTML = '<span>Star Citizen®, Roberts Space Industries® and Cloud Imperium® are registered trademarks of Cloud Imperium Rights LLC</span><b>Made By The Community</b>';
        el.appendChild(aviso);
      } else if (!conCig && aviso) aviso.remove();
    });
    poner('[data-arte]', (el) => { el.hidden = !A.arte; if (A.arte) el.src = A.arte; });
    // Código de referido de RSI: si no hay, la tarjeta se esconde
    const ref = String(A.referido || '').trim();
    poner('[data-referido-caja]', (el) => { el.hidden = !ref; });
    poner('[data-referido]', (el) => { el.textContent = ref; });
    poner('[data-referido-enlace]', (el) => { el.href = `https://robertsspaceindustries.com/enlist?referral=${encodeURIComponent(ref)}`; });
    poner('[data-texto]', (el) => {
      const v = el.dataset.texto.split('.').reduce((o, k) => (o ? o[k] : undefined), A);
      if (typeof v === 'string') el.innerHTML = v;
    });
    const lista = document.getElementById('lista-rangos');
    if (lista && Array.isArray(A.rangos)) {
      lista.innerHTML = '';
      A.rangos.forEach(([n, r], i) => {
        const d = document.createElement('div');
        d.className = 'rango';
        d.innerHTML = (i < 10 ? `<img class="insignia" src="img/rangos/rango-${i + 1}.webp?v=3" alt="" loading="lazy">` : '') + '<div class="nivel"></div><div><b></b><small></small></div>';
        d.querySelector('.nivel').textContent = n;
        d.querySelector('b').textContent = r;
        d.querySelector('small').textContent = `nivel ${n}`;
        lista.appendChild(d);
      });
    }
  }
  window.pintarAjustes = pintar;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintar);
  else pintar();
})();
