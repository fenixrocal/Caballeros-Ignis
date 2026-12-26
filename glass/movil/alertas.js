'use strict';
// 🔔 Alertas de Ignis Glass (26 de diciembre de 2026, A7 del plan): vigilan los datos de vuelo que ya llegan al
// celular (escudos, casco, combustible, salud, oxígeno y las luces de aviso del juego) y avisan con sonido, vibración
// y un cartel grande. Solo leen: nunca mandan nada al juego. Cada aparato guarda las suyas (localStorage).
(() => {
  const CLAVE = 'glass-alertas';
  const pct = (x) => (x == null ? null : x * 100);
  // id, nombre, cómo leer el dato, tipo: 'bajo' (avisa por debajo del límite) o 'luz' (avisa mientras está encendida), límite de fábrica, encendida de fábrica
  const LISTA = [
    ['misil', '🚀 Misil fijado', (f) => f.avisos?.[9] ?? f.lamps?.[9], 'luz', null, true],
    ['escudos', '🛡️ Escudos bajos', (f) => pct(f.shield), 'bajo', 25, true],
    ['casco', '🔧 Casco dañado', (f) => pct(f.hull), 'bajo', 50, true],
    ['hidrogeno', '⛽ Poco hidrógeno', (f) => pct(f.hyd), 'bajo', 20, true],
    ['cuantico', '🌀 Poco combustible cuántico', (f) => pct(f.qnt), 'bajo', 20, true],
    ['salud', '❤️ Salud baja', (f) => pct(f.vital?.salud), 'bajo', 40, true],
    ['oxigeno', '🫁 Poco oxígeno', (f) => pct(f.vital?.oxigeno), 'bajo', 25, true],
    ['colision', '💥 Riesgo de choque', (f) => f.avisos?.[7] ?? f.lamps?.[7], 'luz', null, false],
  ];
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch {}
  cfg.sonido ??= true; cfg.vibrar ??= true; cfg.a ??= {};
  for (const [id, , , , lim, on] of LISTA) cfg.a[id] ??= { on, lim };
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(cfg)); } catch {} };

  // 🔊 Sonido hecho en el teléfono (sin archivos). iPhone pide un toque antes de poder sonar: se desbloquea al primero.
  let ctx = null;
  const desbloquear = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {} };
  addEventListener('pointerdown', desbloquear, { passive: true });
  function pitido(urgente) {
    if (!cfg.sonido || !ctx) return;
    const t0 = ctx.currentTime;
    (urgente ? [0, 0.18, 0.36] : [0, 0.22]).forEach((d, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = urgente ? (i % 2 ? 660 : 990) : 740;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.18, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.15);
      o.connect(g).connect(ctx.destination); o.start(t0 + d); o.stop(t0 + d + 0.16);
    });
  }

  // Cartel grande arriba
  const cartel = document.createElement('div');
  cartel.id = 'alerta'; cartel.setAttribute('role', 'alert'); cartel.hidden = true;
  document.body.append(cartel);
  let quitar;
  function mostrar(textos, urgente) {
    cartel.textContent = textos.join(' · ');
    cartel.className = urgente ? 'urgente' : '';
    cartel.hidden = false;
    clearTimeout(quitar); quitar = setTimeout(() => { cartel.hidden = true; }, 6000);
    if (cfg.vibrar) navigator.vibrate?.(urgente ? [250, 120, 250, 120, 250] : [180, 100, 180]);
    pitido(urgente);
  }
  cartel.onclick = () => { cartel.hidden = true; };

  // Cada alerta avisa al entrar en peligro; vuelve a avisar si sigue así (luces cada 5 s, el resto cada 30 s) y se
  // rearma al salir (con 5 puntos de margen, para que no suene a cada rato cerca del límite).
  const estado = {};
  window.ALERTAS = (f) => {
    if (!f || f.demo && !cfg.demo) return;
    const ahora = Date.now(), nuevas = [];
    let urgente = false;
    for (const [id, nombre, leer, tipo] of LISTA) {
      const a = cfg.a[id]; if (!a?.on) continue;
      const v = leer(f); if (v == null) continue;
      const peligro = tipo === 'luz' ? !!v : v < a.lim, ya = estado[id];
      if (peligro && (!ya || ahora - ya >= (tipo === 'luz' ? 5000 : 30000))) {
        estado[id] = ahora;
        nuevas.push(tipo === 'luz' ? nombre : `${nombre}: ${Math.round(v)} %`);
        if (id === 'misil' || id === 'colision' || (id === 'casco' && v < 25)) urgente = true;
      } else if (!peligro && ya && (tipo === 'luz' || v >= a.lim + 5)) delete estado[id];
    }
    if (nuevas.length) mostrar(nuevas, urgente);
  };

  // ⚙️ Ventana de ajustes (botón 🔔 de la cabecera)
  const dlg = document.createElement('dialog');
  dlg.id = 'alertas-ajustes';
  function pintar() {
    dlg.innerHTML = `<form method="dialog"><h2>🔔 Alertas</h2><p class="n">Suenan en este aparato cuando un dato cruza el límite. Solo con los paneles o cabinas abiertos (son los que reciben datos).</p>
      ${LISTA.map(([id, nombre, , tipo]) => { const a = cfg.a[id]; return `<label class="fila"><input type="checkbox" data-on="${id}" ${a.on ? 'checked' : ''}><span>${nombre}</span>${tipo === 'bajo' ? `<span class="lim">debajo de <input type="number" min="1" max="99" data-lim="${id}" value="${a.lim}"> %</span>` : '<span class="lim">mientras esté encendida</span>'}</label>`; }).join('')}
      <label class="fila"><input type="checkbox" data-op="sonido" ${cfg.sonido ? 'checked' : ''}><span>🔊 Con sonido</span></label>
      <label class="fila"><input type="checkbox" data-op="vibrar" ${cfg.vibrar ? 'checked' : ''}><span>📳 Vibrar (Android)</span></label>
      <label class="fila"><input type="checkbox" data-op="demo" ${cfg.demo ? 'checked' : ''}><span>🧪 También con la demostración</span></label>
      <p class="acc"><button type="button" data-probar>▶️ Probar el sonido</button><button value="ok">Listo</button></p></form>`;
  }
  dlg.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.on) cfg.a[t.dataset.on].on = t.checked;
    if (t.dataset.lim) cfg.a[t.dataset.lim].lim = Math.max(1, Math.min(99, Number(t.value) || 1));
    if (t.dataset.op) cfg[t.dataset.op] = t.checked;
    guardar();
  });
  dlg.addEventListener('click', (e) => { if (e.target.closest('[data-probar]')) { desbloquear(); mostrar(['🔔 Así suena una alerta'], false); } });
  document.body.append(dlg);
  const boton = document.createElement('button');
  boton.id = 'alertas-btn'; boton.type = 'button'; boton.textContent = '🔔'; boton.setAttribute('aria-label', 'Alertas');
  boton.onclick = () => { desbloquear(); pintar(); dlg.showModal(); };
  document.getElementById('full')?.before(boton);
})();
