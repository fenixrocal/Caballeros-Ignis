// ⏱️ Temporizadores de zonas disputadas de Pyro y compboards del Executive Hangar.
// Datos del juego según la Star Citizen Wiki (Guide:Executive_Hangars, CC BY-SA 4.0).
// Cada temporizador se guarda en este navegador (localStorage) y sigue contando aunque cierres la web.
// El staff puede cambiar los minutos desde ajustes.js → "zonas" sin tocar este archivo.
(() => {
  const AJ = (window.AJUSTES || {}).zonas || {};
  const IMPRESORA_MIN = Number(AJ.impresoraMin) || 30;
  // Espera de cada impresora según el color (26 de diciembre de 2026, lo midió en el juego un miembro de la Orden):
  // azules y doradas de Ruin 15 min, rojas 30. Se pueden cambiar en ajustes.js → zonas.
  const MIN_TIPO = { azul: Number(AJ.azulMin) || 15, roja: Number(AJ.rojaMin) || IMPRESORA_MIN, oro: Number(AJ.oroMin) || 15 };
  const minDe = (el) => MIN_TIPO[el?.closest?.('[data-tipo]')?.dataset.tipo] || IMPRESORA_MIN;
  const PUERTA = { cerradaSeg: (Number(AJ.puertaCerradaMin) || 20) * 60, abiertaSeg: (Number(AJ.puertaAbiertaMin) || 1) * 60, avisoSeg: 30 };

  // tipo: azul | roja | oro · min: minutos de espera de la impresora
  const ZONAS = [
    { id: 'checkmate', nombre: 'Checkmate', nota: 'Compboards 1, 2 y 3.', grupos: [
      { titulo: 'Tarjetas azules', tipo: 'azul', items: ['Impresora 1', 'Impresora 2', 'Impresora 3', 'Impresora 4'] },
    ] },
    { id: 'orbituary', nombre: 'Orbituary', nota: 'Compboards 4 y 7. Las dos impresoras azules están detrás de una puerta roja.', grupos: [
      { titulo: 'Tarjetas azules', tipo: 'azul', items: ['Impresora 1', 'Impresora 2'] },
    ] },
    { id: 'ruin', nombre: 'Ruin Station', nota: 'Compboards 5 y 6, dentro de The Vault. La tarjeta Crypt abre la compboard 5.', puerta: true, grupos: [
      { titulo: 'Tarjetas doradas', tipo: 'oro', items: ['Crypt', 'Last Resort', 'Wasteland'] },
    ] },
    { id: 'supvisr', nombre: 'PYAM-SUPVISR', nota: 'Las dos bases están en la órbita de Bloom. No salen en el buscador del mapa: hay que buscarlas moviendo el mapa.', grupos: [
      { titulo: 'Tarjetas rojas', tipo: 'roja', items: ['PYAM-SUPVISR-3-4', 'PYAM-SUPVISR-3-5'] },
    ] },
  ];
  // 🚪 Puertas en orden hasta cada compboard (Star Citizen Wiki, Guide:Executive_Hangars, CC BY-SA 4.0; escrito con
  // nuestras palabras y dibujado por la Orden, sin copiar sus mapas). f = fusible, r = roja, a = azul, t = temporizador,
  // c = tarjeta Crypt. Si hay dos caminos, van los dos.
  const COMPBOARDS = [
    { n: 1, donde: 'Checkmate', rutas: [['f', 'r']] },
    { n: 2, donde: 'Checkmate', rutas: [['f', 'r', 'a'], ['f', 'f', 'a', 'a']], nota: 'En el hangar de la zona disputada.' },
    { n: 3, donde: 'Checkmate', rutas: [['f', 'r', 'a'], ['f', 'f', 'a', 'a']], nota: 'También en el hangar, junto a la 2.' },
    { n: 4, donde: 'Orbituary', rutas: [['f', 'r', 'f']] },
    { n: 5, donde: 'Ruin Station', rutas: [['t', 'c']], nota: 'En The Vault, detrás de otra puerta de la segunda sala. La tarjeta Crypt se imprime en The Crypt (detrás de un fusible).' },
    { n: 6, donde: 'Ruin Station', rutas: [['t']], nota: 'En The Vault, en la segunda sala, arriba del piso de entrada.' },
    { n: 7, donde: 'Orbituary', rutas: [['f', 'r', 'f', 'a', 'a']], nota: 'En el hangar de la zona disputada.' },
  ];
  const PUERTAS = { f: ['🔌', 'Fusible', 'fus'], r: ['🟥', 'Roja', 'roj'], a: ['🟦', 'Azul', 'azu'], t: ['⏱️', 'Temporizador', 'tem'], c: ['🟩', 'Crypt', 'cry'] };

  const CLAVE = 'zonas-v1';
  let guardado = {};
  try { guardado = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch {}
  guardado.fin = guardado.fin || {}; // id → hora (ms) en que la impresora vuelve a estar lista
  guardado.cb = guardado.cb || []; // compboards que ya tienes
  const guardar = () => localStorage.setItem(CLAVE, JSON.stringify(guardado));

  const dos = (n) => String(n).padStart(2, '0');
  const mmss = (s) => `${dos(Math.floor(s / 60))}:${dos(Math.floor(s % 60))}`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const R = 42, VUELTA = 2 * Math.PI * R;
  const anillo = (id, tipo, nombre) => `
    <div class="zt" data-id="${id}" data-tipo="${tipo}">
      <button class="zt-anillo" data-accion="iniciar" aria-label="Iniciar ${esc(nombre)}">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="${R}" class="zt-fondo"/>
          <circle cx="50" cy="50" r="${R}" class="zt-arco" stroke-dasharray="${VUELTA}" stroke-dashoffset="0" transform="rotate(-90 50 50)"/>
        </svg>
        <span class="zt-centro"><b class="zt-tiempo">--:--</b><small class="zt-texto">Pulsa al recoger</small></span>
      </button>
      <div class="zt-nombre">${esc(nombre)}</div>
      <div class="zt-botones">
        <button data-accion="menos" aria-label="Quitar 1 minuto">−1</button>
        <button data-accion="reiniciar" aria-label="Borrar temporizador">↺</button>
        <button data-accion="mas" aria-label="Sumar 1 minuto">+1</button>
      </div>
    </div>`;

  const caja = document.getElementById('zonas');
  if (!caja) return;
  caja.innerHTML = ZONAS.map((z) => `
    <section class="tarjeta zona" id="zona-${z.id}" style="scroll-margin-top:100px">
      <h3>${esc(z.nombre)}</h3>
      <p class="zona-nota">${esc(z.nota)}</p>
      ${z.puerta ? `
        <div class="zona-grupo" data-tipo="puerta"><h4>Puerta de The Vault · cerrada ${PUERTA.cerradaSeg / 60} min, abierta ${PUERTA.abiertaSeg / 60} min</h4>
          <div class="zona-fila">
            <div class="zt" data-id="ruin-puerta" data-tipo="puerta">
              <button class="zt-anillo" data-accion="puerta" aria-label="Marcar que la puerta acaba de cerrarse">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="${R}" class="zt-fondo"/>
                  <circle cx="50" cy="50" r="${R}" class="zt-arco" stroke-dasharray="${VUELTA}" stroke-dashoffset="0" transform="rotate(-90 50 50)"/>
                </svg>
                <span class="zt-centro"><b class="zt-tiempo">--:--</b><small class="zt-texto">Pulsa al verla cerrarse</small></span>
              </button>
              <div class="zt-nombre">Puerta</div>
              <div class="zt-botones">
                <button data-accion="menos10" aria-label="Quitar 10 segundos">−10s</button>
                <button data-accion="reiniciar" aria-label="Borrar">↺</button>
                <button data-accion="mas10" aria-label="Sumar 10 segundos">+10s</button>
              </div>
            </div>
            <p class="zona-ayuda">Cada servidor lleva su propio reloj. Pulsa el círculo justo cuando la puerta termine de cerrarse y ajusta con −10s / +10s. Las luces azules del Ghost Arena se encienden 30 s antes de que abra.</p>
          </div>
        </div>` : ''}
      ${z.grupos.map((g, gi) => `
        <div class="zona-grupo" data-tipo="${g.tipo}"><h4>${esc(g.titulo)} · ${MIN_TIPO[g.tipo] || IMPRESORA_MIN} min</h4>
          <div class="zona-fila">${g.items.map((it, ii) => anillo(`${z.id}-${gi}-${ii}`, g.tipo, it)).join('')}</div>
        </div>`).join('')}
    </section>`).join('');

  const indice=document.createElement('nav');
  indice.className='tarjeta';
  indice.style.marginBlock='1rem';
  indice.innerHTML=`<h3>Pyro · Panel de zonas</h3>
    <p class="nota">Esquema de objetivos, sin distancias ni rutas físicas. Los planos por nivel y la versión de los recorridos están pendientes de verificación. Elige un punto para ir a su reloj. Inícialo al usar la impresora o al cerrar la puerta.</p>
    ${ZONAS.map(z=>{
      const puntos=[...document.querySelectorAll('#zona-'+z.id+' .zt')];
      const nombres=[...(z.puerta?['Puerta de The Vault']:[]),...z.grupos.flatMap(g=>g.items)];
      const placas=COMPBOARDS.filter(c=>c.donde===z.nombre).map(c=>c.n);
      return `<div style="border-top:1px solid #644327;padding:.7rem 0"><a href="#zona-${z.id}"><b>${esc(z.nombre)}</b></a> · ${esc(z.grupos[0].titulo)}
        ${placas.length?` · <a href="#compboards">Compboards ${placas.join(', ')}</a>`:''}
        <div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.5rem">${puntos.map((p,i)=>{
          p.id='timer-'+p.dataset.id;p.style.scrollMarginTop='120px';
          return `<a class="boton secundario chico" href="#${p.id}">${esc(nombres[i])}</a>`;
        }).join('')}</div></div>`;
    }).join('')}<a href="atlas.html?sistema=Pyro#Pyro">← Atlas y explorador de Pyro</a>`;
  caja.before(indice);
  if(/^#(zona|timer)-/.test(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
  const cbCaja = document.getElementById('compboards');
  // Cómo llegar: debajo de la tarjeta de compboards
  const rutasCaja = document.createElement('section');
  rutasCaja.className = 'tarjeta cz-rutas'; rutasCaja.id = 'rutas-compboards';
  cbCaja.closest('.cb-tarjeta')?.after(rutasCaja);
  function pintarRutas() {
    const falta = COMPBOARDS.filter((c) => !guardado.cb.includes(c.n));
    const ruta = (r) => `<ol class="cz-ruta" aria-label="Puertas en orden">${r.map((k) => `<li class="cz-p ${PUERTAS[k][2]}" title="Puerta ${PUERTAS[k][1].toLowerCase()}">${PUERTAS[k][0]}<small>${PUERTAS[k][1]}</small></li>`).join('<li class="cz-flecha" aria-hidden="true">→</li>')}<li class="cz-flecha" aria-hidden="true">→</li><li class="cz-p meta">🧩<small>Placa</small></li></ol>`;
    rutasCaja.innerHTML = `<h3>🚪 Cómo llegar a cada Compboard <small>${falta.length ? `te faltan ${falta.map((c) => c.n).join(', ')}` : '¡las tienes todas!'}</small></h3>
      <div class="cz-placas">${COMPBOARDS.map((c) => `<article class="cz-placa${guardado.cb.includes(c.n) ? ' tengo' : ''}"><header><b>${c.n}</b><span>${c.donde}</span>${guardado.cb.includes(c.n) ? '<em>✔ la tienes</em>' : ''}</header>
        ${c.rutas.map((r, i) => `${c.rutas.length > 1 ? `<p class="cz-camino">Camino ${i + 1}</p>` : ''}${ruta(r)}`).join('')}${c.nota ? `<p class="nota">${c.nota}</p>` : ''}</article>`).join('')}</div>
      <details class="cz-llevar"><summary>🎒 Qué llevar y cómo funcionan las puertas</summary><ul>
        <li>🔌 <b>Fusible:</b> en las cajas rojas que echan chispas en la pared, cerca de la puerta (vuelven a salir en unos minutos). Se mete abajo a la izquierda de la puerta; queda abierta unos 30–60 s. Si lo sacas, la puerta se cierra y te lo llevas para otra. También se fabrican en naves de salvamento (Vulture, Fortune, Reclaimer).</li>
        <li>🟥 <b>Tarjeta roja (Supervisor):</b> solo en PYAM-SUPVISR-3-4 y 3-5, en la órbita de Bloom (no salen en el buscador del mapa). La impresora está en un cuarto cerrado al que se entra por el techo, subiendo por unas cajas.</li>
        <li>🟦 <b>Tarjeta azul (Security):</b> 4 impresoras en Checkmate (detrás de dos fusibles: la forma más fácil de juntar) y 2 en Orbituary (detrás de una puerta roja).</li>
        <li>🟩 <b>Crypt, Wasteland y Last Resort:</b> en la Ghost Arena de Ruin Station, cada una detrás de un fusible.</li>
        <li>⏱️ <b>Puerta del Vault (Ruin):</b> abre 1 minuto cada 20; 30 s antes se encienden luces azules en la Ghost Arena. No se abre a mano.</li>
        <li>🖨️ Las impresoras esperan entre tarjeta y tarjeta: <b>azules y doradas de Ruin 15 minutos</b>, <b>rojas 30</b> (lo midió en el juego un miembro de la Orden; la Wiki decía 30 para todas). Usa los relojes de arriba, que ya traen esos tiempos (con ＋/− ajustas un minuto).</li>
        <li>🏛️ <b>Executive Hangar (PYAM-EXHANG-0-1):</b> solo una de las tres bases está activa. En la sala sin gravedad hay 5 luces: con al menos una verde y ninguna roja, se meten las 7 placas y la puerta queda abierta 30 minutos. <b>Al cerrarse, lo que esté dentro se destruye.</b> Lleva una nave de carga: salen componentes y armas.</li></ul>
        <li>🧰 <b>Herramientas:</b> lleva <b>multiherramienta con rayo tractor</b>: si un fusible no entra, con el rayo se gira hasta que el contorno se ponga verde. Lleva 2 a 4 fusibles de repuesto.</li></ul></details>
      <details class="cz-llevar"><summary>👥 Si van en grupo</summary><ul>
        <li>🏃 <b>Corredor:</b> entra, junta fusibles y placas. Armadura ligera, arma compacta y medpens.</li>
        <li>🔧 <b>Técnico:</b> pone fusibles y tarjetas, y arregla lo que se trabe (multiherramienta y rayo tractor).</li>
        <li>🛡️ <b>Apoyo:</b> cubre las salidas y mantiene libre el camino de escape. Armadura media, granadas y munición de sobra.</li>
        <li>🚀 <b>Piloto:</b> espera en un punto seguro con la nave lista para salir en menos de 30 s (contramedidas y escudos).</li>
        <li>🧩 Las 7 placas salen entre las 3 zonas: repártanse y digan en el chat quién lleva cuál («llevo la 4»).</li></ul></details>
      <details class="cz-llevar"><summary>⚠️ Errores que arruinan la salida</summary><ul>
        <li>Entrar a Checkmate u Orbituary <b>sin tarjeta roja</b>: no llegas a las placas y te expones de más.</li>
        <li>Dejar las <b>tarjetas azules para el final</b>: imprímanlas antes, la impresora tarda.</li>
        <li>Ir <b>sin rayo tractor</b>: un fusible trabado te deja afuera.</li>
        <li>Meter las placas <b>sin nadie cubriendo</b>: al hacerlo quedas expuesto.</li>
        <li>Abrir el hangar <b>sin el piloto listo</b>, o quedarse peleando adentro: la puerta se cierra a los 30 minutos y lo de dentro se destruye.</li>
        <li>Si algo no abre, anota la hora: puede ser que la zona o la impresora estén esperando su tiempo.</li></ul>
        <p class="nota">Información de la <a href="https://starcitizen.tools/Guide:Executive_Hangars" target="_blank" rel="noopener">Star Citizen Wiki</a> (CC BY-SA 4.0) y consejos de jugadores de la comunidad, contados con nuestras palabras; esquemas de la Orden. Revisada para la 4.x: compruébalo en el juego, porque cada parche puede cambiarlo.</p></details>`;
  }
  // 🗺️ Mapas de las zonas: de la Star Citizen Wiki, con licencia CC BY-SA 4.0 (autor, licencia y enlace en cada uno;
  // los reducimos y pasamos a WebP, así que nuestra copia lleva la misma licencia). Revisados: sin logos ni marcas de otros.
  const MAPAS = [
    ['checkmate', 'Checkmate', 'Compboards 1, 2 y 3', 'Terada', 'Contested-zones-maps-checkmate-v0-tc3na435mbde1.png'],
    ['orbituary', 'Orbituary', 'Compboards 4 y 7', 'Terada', 'Contested-zones-maps-orbituary-v0-sb4oko35mbde1.png'],
    ['ruin', 'Ruin Station', 'Compboards 5 y 6 (The Vault)', 'Terada', 'Contested-zones-maps-ruin-station-v0-zlozw135mbde1.png'],
    ['supvisr', 'PYAM-SUPVISR-3-4 y 3-5', 'Tarjetas rojas', 'Kerast', 'PYAM-SUPVISR_Maps.png'],
    ['exhang', 'PYAM-EXHANG-0-1', 'El Executive Hangar', 'Kerast', 'PYAM-EXHANG-0-1_Map.png'],
  ];
  const mapasCaja = document.createElement('section');
  mapasCaja.className = 'tarjeta cz-mapas'; mapasCaja.id = 'mapas-zonas';
  rutasCaja.after(mapasCaja);
  mapasCaja.innerHTML = `<h3>🗺️ Mapas de las zonas</h3>
    <div class="cz-mapas-l">${MAPAS.map(([id, nom, que, autor, archivo]) => `<figure><a href="img/zonas/${id}.webp" target="_blank" rel="noopener"><img src="img/zonas/${id}-movil.webp" srcset="img/zonas/${id}-movil.webp 900w, img/zonas/${id}.webp 1800w" sizes="(min-width: 900px) 45vw, 100vw" alt="Mapa de ${nom}" loading="lazy" width="900" height="${id === 'supvisr' || id === 'exhang' ? 862 : 628}"></a>
      <figcaption><b>${nom}</b> · ${que}<br><small>Mapa de ${autor} · <a href="https://starcitizen.tools/File:${archivo}" target="_blank" rel="noopener">Star Citizen Wiki</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a> (reducido)</small></figcaption></figure>`).join('')}</div>
    <p class="nota">Toca un mapa para verlo en grande. Son de la comunidad y pueden estar atrasados respecto al parche actual.</p>`;
  function pintarCompboards() {
    pintarRutas();
    cbCaja.innerHTML = COMPBOARDS.map((c) => `
      <button class="cb${guardado.cb.includes(c.n) ? ' tengo' : ''}" data-cb="${c.n}" aria-pressed="${guardado.cb.includes(c.n)}">
        <b>${c.n}</b><small>${c.donde}</small>
      </button>`).join('');
    document.getElementById('cb-cuenta').textContent = `${guardado.cb.length} / 7`;
    document.getElementById('cb-barra').style.width = `${(guardado.cb.length / 7) * 100}%`;
  }
  cbCaja.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-cb]');
    if (!b) return;
    const n = Number(b.dataset.cb);
    guardado.cb = guardado.cb.includes(n) ? guardado.cb.filter((x) => x !== n) : [...guardado.cb, n].sort((a, b2) => a - b2);
    guardar();
    pintarCompboards();
  });
  document.getElementById('cb-borrar').onclick = () => { guardado.cb = []; guardar(); pintarCompboards(); };

  // Avisos: sonido corto + notificación si el usuario la activó en la página
  let sonido = localStorage.getItem('zonas-sonido') !== '0';
  const btnSonido = document.getElementById('zonas-sonido');
  const pintarSonido = () => { btnSonido.textContent = sonido ? '🔊 Sonido: sí' : '🔇 Sonido: no'; };
  btnSonido.onclick = () => { sonido = !sonido; localStorage.setItem('zonas-sonido', sonido ? '1' : '0'); pintarSonido(); if (sonido) pitido(); };
  pintarSonido();
  let audio;
  function pitido() {
    if (!sonido) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18].forEach((t) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = 880; g.gain.value = 0.08;
        o.connect(g).connect(audio.destination);
        o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.12);
      });
    } catch {}
  }
  function avisar(texto) {
    pitido();
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('⏱️ Zonas disputadas', { body: texto, icon: document.querySelector('link[rel=icon]')?.href }); } catch {}
    }
  }
  document.getElementById('zonas-avisos').onclick = async () => {
    if (!('Notification' in window)) return;
    await Notification.requestPermission();
    pintarAvisos();
  };
  function pintarAvisos() {
    const b = document.getElementById('zonas-avisos');
    if (!('Notification' in window)) { b.hidden = true; return; }
    b.textContent = Notification.permission === 'granted' ? '🔔 Avisos: activados' : '🔔 Activar avisos';
    b.disabled = Notification.permission === 'granted';
  }
  pintarAvisos();

  document.getElementById('zonas-borrar').onclick = () => {
    if (!confirm('¿Borrar todos los temporizadores?')) return;
    guardado.fin = {}; delete guardado.puerta; guardar(); pintar();
  };

  caja.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-accion]');
    if (!b) return;
    const zt = b.closest('.zt');
    const id = zt.dataset.id;
    const accion = b.dataset.accion;
    const ahora = Date.now();
    if (accion === 'iniciar') guardado.fin[id] = ahora + minDe(zt) * 60e3;
    else if (accion === 'mas' && guardado.fin[id]) guardado.fin[id] += 60e3;
    else if (accion === 'menos' && guardado.fin[id]) guardado.fin[id] -= 60e3;
    else if (accion === 'puerta') guardado.puerta = ahora;
    else if (accion === 'mas10' && guardado.puerta) guardado.puerta += 10e3;
    else if (accion === 'menos10' && guardado.puerta) guardado.puerta -= 10e3;
    else if (accion === 'reiniciar') { if (id === 'ruin-puerta') delete guardado.puerta; else delete guardado.fin[id]; }
    guardar();
    pintar();
  });

  const avisados = new Set();
  function ponerAnillo(zt, parte, tiempo, texto, estado) {
    zt.querySelector('.zt-arco').setAttribute('stroke-dashoffset', String(VUELTA * (1 - parte)));
    zt.querySelector('.zt-tiempo').textContent = tiempo;
    zt.querySelector('.zt-texto').textContent = texto;
    zt.dataset.estado = estado;
  }
  function pintar() {
    const ahora = Date.now();
    let activos = 0;
    caja.querySelectorAll('.zt').forEach((zt) => {
      const id = zt.dataset.id;
      if (id === 'ruin-puerta') {
        if (!guardado.puerta) return ponerAnillo(zt, 1, '--:--', 'Pulsa al verla cerrarse', 'parado');
        activos++;
        const ciclo = PUERTA.cerradaSeg + PUERTA.abiertaSeg;
        const pos = ((((ahora - guardado.puerta) / 1000) % ciclo) + ciclo) % ciclo;
        if (pos < PUERTA.cerradaSeg) {
          const falta = PUERTA.cerradaSeg - pos;
          const clave = `puerta-${Math.floor((ahora - guardado.puerta) / 1000 / ciclo)}`;
          if (falta <= PUERTA.avisoSeg && !avisados.has(clave)) { avisados.add(clave); avisar('La puerta de The Vault abre en 30 segundos.'); }
          return ponerAnillo(zt, falta / PUERTA.cerradaSeg, mmss(falta), falta <= PUERTA.avisoSeg ? '¡Abre ya!' : 'para que abra', falta <= PUERTA.avisoSeg ? 'pronto' : 'contando');
        }
        const falta = ciclo - pos;
        return ponerAnillo(zt, falta / PUERTA.abiertaSeg, mmss(falta), 'ABIERTA', 'listo');
      }
      const fin = guardado.fin[id];
      if (!fin) return ponerAnillo(zt, 1, mmss(minDe(zt) * 60), 'Pulsa al recoger', 'parado');
      const falta = (fin - ahora) / 1000;
      if (falta <= 0) {
        if (!avisados.has(id + fin)) { avisados.add(id + fin); if (ahora - fin < 5000) avisar(`Ya puedes imprimir otra vez: ${zt.querySelector('.zt-nombre').textContent}.`); }
        return ponerAnillo(zt, 0, 'LISTA', 'Puedes imprimir', 'listo');
      }
      activos++;
      ponerAnillo(zt, Math.min(1, falta / (minDe(zt) * 60)), mmss(Math.ceil(falta)), 'para imprimir', falta <= 60 ? 'pronto' : 'contando');
    });
    document.getElementById('zonas-estado').textContent = activos
      ? `${activos} temporizador${activos === 1 ? '' : 'es'} en marcha. Siguen contando aunque cierres la web.`
      : 'Ningún temporizador en marcha. Pulsa un círculo cuando recojas la tarjeta.';
  }

  pintarCompboards();
  pintar();
  setInterval(pintar, 1000);
})();
