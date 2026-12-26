// 🏠 Pantalla de inicio: estrellas, buscador de todo, franja en vivo y animaciones al bajar
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Cielo de estrellas ----------
  const lienzo = document.getElementById('estrellas');
  if (lienzo) {
    const ctx = lienzo.getContext('2d');
    let ancho = 0, alto = 0, estrellas = [], fugaz = null;
    const medir = () => {
      const r = devicePixelRatio || 1;
      ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
      lienzo.width = ancho * r; lienzo.height = alto * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
      const n = Math.min(260, Math.round((ancho * alto) / 5200));
      estrellas = Array.from({ length: n }, () => ({ x: Math.random() * ancho, y: Math.random() * alto, z: Math.random() * 0.9 + 0.1, f: Math.random() * Math.PI * 2 }));
    };
    const dibujar = (t) => {
      ctx.clearRect(0, 0, ancho, alto);
      for (const e of estrellas) {
        if (!quieto) { e.x -= e.z * 0.12; if (e.x < 0) { e.x = ancho; e.y = Math.random() * alto; } }
        const brillo = 0.35 + 0.65 * e.z * (0.75 + 0.25 * Math.sin(t / 700 + e.f));
        ctx.fillStyle = `rgba(220,235,255,${brillo})`;
        ctx.fillRect(e.x, e.y, e.z * 1.8, e.z * 1.8);
      }
      // De vez en cuando, una estrella fugaz
      if (!quieto) {
        if (!fugaz && Math.random() < 0.004) fugaz = { x: Math.random() * ancho * 0.8 + ancho * 0.2, y: Math.random() * alto * 0.4, v: 7 + Math.random() * 5, vida: 1 };
        if (fugaz) {
          const g = ctx.createLinearGradient(fugaz.x, fugaz.y, fugaz.x + 90, fugaz.y - 35);
          g.addColorStop(0, `rgba(255,255,255,${fugaz.vida})`); g.addColorStop(1, 'transparent');
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath();
          ctx.moveTo(fugaz.x, fugaz.y); ctx.lineTo(fugaz.x + 90, fugaz.y - 35); ctx.stroke();
          fugaz.x -= fugaz.v; fugaz.y += fugaz.v * 0.39; fugaz.vida -= 0.018;
          if (fugaz.vida <= 0) fugaz = null;
        }
      }
      if (!quieto) requestAnimationFrame(dibujar);
    };
    medir();
    addEventListener('resize', medir);
    requestAnimationFrame(dibujar);
  }

  // ---------- Executive Hangar en vivo (mismo cálculo que hangar.html) ----------
  const H = { abiertoMin: 65, cerradoMin: 120, desfaseMs: 295, referencia: '2026-12-24T09:04:18.000Z', ...((window.AJUSTES || {}).hangar || {}) };
  const inicio = Date.parse(H.referencia);
  const ciclo = (H.abiertoMin + H.cerradoMin) * 60e3 + (Number(H.desfaseMs) || 0);
  const abierto = Math.round((ciclo * H.abiertoMin) / (H.abiertoMin + H.cerradoMin));
  const dos = (n) => String(n).padStart(2, '0');
  const reloj = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${dos(Math.floor((s % 3600) / 60))}:${dos(s % 60)}`; };
  const hora = (t) => new Date(t).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
  const tarjeta = document.getElementById('vivo-hangar');
  const tic = () => {
    if (!tarjeta) return;
    const ahora = Date.now(), pos = (((ahora - inicio) % ciclo) + ciclo) % ciclo, esta = pos < abierto;
    const falta = esta ? abierto - pos : ciclo - pos;
    tarjeta.classList.toggle('abierto', esta);
    tarjeta.classList.toggle('pronto', !esta && falta < 10 * 60e3);
    tarjeta.querySelector('b').textContent = `${esta ? 'ABIERTO' : 'CERRADO'} · ${reloj(falta)}`;
    tarjeta.querySelector('em').textContent = esta ? `Cierra a las ${hora(ahora + falta)}` : `Abre a las ${hora(ahora + falta)}`;
  };
  tic();
  setInterval(tic, 1000);

  // ---------- Versión de los datos del juego ----------
  Ignis.datos('mineria').then((d) => {
    const v = String(d.version || '').match(/^\d+\.\d+(\.\d+)?/);
    if (v) document.querySelector('#vivo-version b').textContent = v[0];
  }).catch(() => {});

  // ---------- Gente en el Discord (si Discord lo permite desde el navegador) ----------
  const codigo = ((window.AJUSTES || {}).discord || '').split('/').pop();
  if (codigo) {
    fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(codigo)}?with_counts=true`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (!d.approximate_member_count) return;
        const t = document.getElementById('vivo-discord');
        t.querySelector('b').textContent = `${Ignis.num(d.approximate_member_count)} caballeros`;
        t.querySelector('em').textContent = `${Ignis.num(d.approximate_presence_count || 0)} conectados ahora`;
      }).catch(() => {});
  }

  // ---------- Buscador de todo ----------
  const PAGINAS = [
    ['Rutas de comercio', '🧮', 'comercio.html#rutas'], ['Precios de mercancías', '📈', 'comercio.html#precios'], ['Equipo y armas', '🛒', 'equipo.html'],
    ['Crafteo y blueprints', '📐', 'crafteo.html'], ['Minería', '⛏️', 'mineria.html'], ['Firmas del escáner', '📡', 'mineria.html#firmas'],
    ['Executive Hangar', '🏛️', 'hangar.html'], ['Naves', '🚀', 'naves.html'], ['Comprador de naves: qué vende cada ciudad', '🛒', 'comprador.html'], ['Naves del Executive Hangar', '🏛️', 'hangar.html#naves'], ['Astillero Ignis: armar mi nave', '⚓', 'astillero.html'], ['Taller ProteoDPS', '🛠️', 'dps.html'], ['Wikelo: tratos', '🦎', 'wikelo.html'], ['Misiones: paga, reputación y blueprints', '🎯', 'crafteo.html#misiones'], ['Reputación de facciones', '⭐', 'crafteo.html?orden=rep#misiones'], ['Fondos de pantalla', '🖼️', 'fondos.html'],
    ['Tablón: misiones de la Orden', '📋', 'tablon.html'], ['Miembros de la Orden', '👥', 'miembros.html'], ['Bitácora de la Orden', '📖', 'tablon.html#bitacora'], ['Notas de parche', '🛠️', 'tablon.html#parches'],
  ].map(([nombre, emoji, url]) => ({ nombre, emoji, url, tipo: 'Página' }));
  let TODO = PAGINAS, cargado = false;
  const input = document.getElementById('q-todo');
  const cargar = () => {
    if (cargado) return;
    cargado = true;
    Promise.allSettled([Ignis.naves(), Ignis.datos('objetos'), Ignis.datos('mineria')]).then(([n, o, m]) => {
      const lista = [...PAGINAS];
      if (m.status === 'fulfilled') lista.push(...m.value.minerales.map((f) => ({ nombre: f.nombre, emoji: '⛏️', tipo: 'Mineral', url: `mineria.html?mineral=${encodeURIComponent(f.clave)}` })));
      if (n.status === 'fulfilled') lista.push(...n.value.filter((v) => !/\bmodule\b/i.test(v.nombre)).map((v) => ({ nombre: v.corto || v.nombre, emoji: '🚀', tipo: `Nave${v.fabricante ? ` · ${v.fabricante}` : ''}`, url: `naves.html?nave=${encodeURIComponent(v.corto || v.nombre)}` })));
      if (o.status === 'fulfilled') {
        const cat = o.value.categorias;
        const vistos = new Set();
        for (const [, nombre, idCat] of o.value.items) {
          if (vistos.has(nombre)) continue;
          vistos.add(nombre);
          lista.push({ nombre, emoji: '🛒', tipo: (cat[idCat] || [])[1] || 'Objeto', url: `equipo.html?q=${encodeURIComponent(nombre)}` });
        }
      }
      TODO = lista;
      if (input.value.trim()) input.dispatchEvent(new Event('input'));
    });
  };
  if (input) {
    input.addEventListener('focus', cargar, { once: true });
    Ignis.sugerir(input, () => TODO, (x) => { location.href = x.url; }, { max: 10, abrir: false, extra: (x) => `${x.emoji} ${Ignis.esc(x.tipo)}` });
  }

  // ---------- Aparecer al bajar ----------
  const secciones = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window && !quieto) {
    const ob = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); ob.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    secciones.forEach((s) => ob.observe(s));
  } else secciones.forEach((s) => s.classList.add('visto'));

  // ---------- Instalar como app ----------
  let aviso = null;
  const boton = document.getElementById('instalar');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); aviso = e; boton?.classList.remove('oculto'); });
  boton?.addEventListener('click', async () => { if (!aviso) return; aviso.prompt(); await aviso.userChoice; aviso = null; boton.classList.add('oculto'); });
})();

// Brillo que sigue al ratón en las tarjetas de tareas
document.querySelectorAll('a.tarea').forEach((t) => t.addEventListener('pointermove', (e) => {
  const r = t.getBoundingClientRect();
  t.style.setProperty('--mx', `${e.clientX - r.left}px`);
  t.style.setProperty('--my', `${e.clientY - r.top}px`);
}));

// Copiar el código de referido
document.getElementById('copiar-referido')?.addEventListener('click', async (e) => {
  const b = e.currentTarget, codigo = b.querySelector('[data-referido]').textContent.trim(), aviso = b.querySelector('small');
  try { await navigator.clipboard.writeText(codigo); aviso.textContent = '✅ ¡Copiado!'; } catch { aviso.textContent = 'Mantén presionado para copiar'; }
  setTimeout(() => { aviso.textContent = '📋 Copiar'; }, 2000);
});
