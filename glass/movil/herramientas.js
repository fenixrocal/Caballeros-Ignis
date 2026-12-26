'use strict';
// 🧰 Herramientas de la web de la Orden desde Ignis Glass (26 de diciembre de 2026, A6 del plan): accesos directos que
// abren la web pública en el navegador del celular (necesita internet; Ignis Glass solo da el enlace, no manda nada).
(() => {
  const WEB = 'https://fenixrocal.github.io/Caballeros-Ignis/';
  const L = [
    ['hangar.html', '⏱️', 'Executive Hangar', 'Relojes, placas y mapas'],
    ['explorador.html', '🪐', 'Explorador', 'Qué se mina en cada lugar'],
    ['abastecimiento.html', '⛽', 'Abastecimiento', 'Dónde llenar el tanque'],
    ['chatarreria.html', '♻️', 'Chatarrería', 'Cuánto vale lo que raspaste'],
    ['mineria.html#firmas', '📡', 'Firmas del escáner', 'Qué es ese número'],
    ['comercio.html#rutas', '📦', 'Rutas de comercio', 'Qué comprar y dónde vender'],
    ['astillero.html', '⚓', 'Astillero', 'Tu nave y su equipo'],
    ['misiones-orden.html', '🎯', 'Misiones de la Orden', 'XP y fichas'],
  ];
  const dlg = document.createElement('dialog');
  dlg.id = 'herr-glass';
  dlg.innerHTML = `<form method="dialog"><h2>🧰 Herramientas de la Orden</h2><p class="n">Se abren en el navegador (necesitas internet).</p>
    <p><a class="boton-pz" href="movil/panoramica.html" style="display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:12px;border:1px solid #e67e22;background:#2a1a0e;color:#ffd27a;font-weight:700;text-decoration:none">↔️ Modo panorámico: dos paneles lado a lado</a></p>
    <div class="hg">${L.map(([u, e, t, d]) => `<a href="${WEB}${u}" target="_blank" rel="noopener"><b>${e} ${t}</b><small>${d}</small></a>`).join('')}</div>
    <p class="acc"><button value="ok">Cerrar</button></p></form>`;
  document.body.append(dlg);
  const b = document.createElement('button');
  b.id = 'herr-btn'; b.type = 'button'; b.textContent = '🧰'; b.setAttribute('aria-label', 'Herramientas de la Orden');
  b.onclick = () => dlg.showModal();
  const ancla = document.getElementById('alertas-btn') || document.getElementById('full');
  ancla?.before(b);
})();
