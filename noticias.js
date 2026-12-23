// 📰 Noticias de RSI: datos/noticias.json lo sube Ignis cada 30 minutos (src/modulos/noticias-web.js en el bot)
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const TIPO = { commlink: '📰 Comm-Link', cig: '💬 CIG en Spectrum', estado: '🛠️ Servidores', video: '🎬 Video' };
  let D = null, filtro = '';
  // Traducción en el navegador (Translator API de Chrome/Edge: local, sin llave ni servicios de fuera)
  const TRAD = new Map();
  let traducido = false;
  const tr = (t) => (traducido && t && TRAD.get(t)) || t;
  async function traducirTodo(boton) {
    if (!('Translator' in self)) {
      $('nt-trad-ayuda').hidden = false;
      return;
    }
    boton.disabled = true;
    boton.textContent = '⏳ Traduciendo…';
    try {
      const idiomas = { sourceLanguage: 'en', targetLanguage: 'es' };
      if ((await Translator.availability?.(idiomas)) === 'unavailable') throw new Error('sin español');
      // La primera vez el navegador baja el idioma: se muestra el avance, y si tarda demasiado se ofrece otra opción
      const t = await Promise.race([
        Translator.create({ ...idiomas, monitor(m) { m.addEventListener('downloadprogress', (e) => { boton.textContent = `⏳ Bajando el traductor ${Math.round((e.loaded || 0) * 100)} %`; }); } }),
        new Promise((_, no) => setTimeout(() => no(new Error('tardó demasiado')), 90_000)),
      ]);
      const textos = [...new Set(D.noticias.flatMap((n) => (n.es ? [] : [n.titulo, n.resumen]).filter(Boolean)))].filter((x) => !TRAD.has(x));
      for (const x of textos) TRAD.set(x, await t.translate(x));
      traducido = true;
      boton.textContent = '🇬🇧 Ver en inglés';
    } catch (e) {
      $('nt-trad-ayuda').hidden = false;
      boton.textContent = '🌎 Traducir al español';
    }
    boton.disabled = false;
    pintar();
  }
  const hace = (t) => {
    if (!t) return '';
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return `hace ${Math.max(1, m)} min`;
    if (m < 1440) return `hace ${Math.round(m / 60)} h`;
    return new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  };
  function pintar() {
    const q = Ignis.normalizar($('nt-q').value || '');
    const lista = D.noticias.filter((n) => (!filtro || n.fuente === filtro) && (!q || Ignis.normalizar(`${n.titulo} ${n.resumen || ''} ${n.es?.titulo || ''} ${n.es?.resumen || ''}`).includes(q)));
    $('nt-lista').innerHTML = lista.map((n) => {
      const titulo = n.es?.titulo || tr(n.titulo), resumen = n.es?.resumen ?? tr(n.resumen);
      const seguro = /^https:\/\/(robertsspaceindustries\.com|status\.robertsspaceindustries\.com|www\.youtube\.com)\//.test(n.url) ? n.url : 'https://robertsspaceindustries.com/';
      const img = n.img && /^https:\/\//.test(n.img) ? n.img : null;
      return `<a class="nt-item ${esc(n.fuente)}" href="${esc(seguro)}" target="_blank" rel="noopener noreferrer">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}
        <div class="nt-cuerpo">
          <div class="nt-meta"><span class="nt-tipo">${n.fuente === 'commlink' && n.tipo === 'video' ? '🎬 Comm-Link (video)' : TIPO[n.fuente] || n.fuente}</span>${n.autor ? `<span>✍️ ${esc(n.autor)}</span>` : ''}${n.categoria ? `<span>${esc(n.categoria)}</span>` : ''}<span>${hace(n.fecha || n.visto)}</span></div>
          <h3>${esc(titulo)}</h3>
          ${n.es || (traducido && TRAD.has(n.titulo)) ? `<span class="nt-original">Original: ${esc(n.titulo)}</span>` : ''}
          ${resumen ? `<p>${esc(resumen)}</p>` : ''}
          <span class="nt-leer">Leer en RSI →${n.fuente !== 'video' ? ` <span class="nt-trad" role="link" tabindex="0" data-traducir="${esc(seguro)}">🌎 Leer traducido →</span>` : ''}</span>
        </div></a>`;
    }).join('') || '<div class="vacio">No hay noticias con ese filtro.</div>';
  }
  document.addEventListener('click', (e) => {
    const lt = e.target.closest('[data-traducir]');
    if (lt) {
      // Abre la noticia completa de RSI pasada por Google Translate (no se copia nada a esta web)
      e.preventDefault();
      window.open(`https://translate.google.com/translate?sl=en&tl=es&u=${encodeURIComponent(lt.dataset.traducir)}`, '_blank', 'noopener');
      return;
    }
    if (e.target.id === 'nt-traducir') {
      if (traducido) { traducido = false; e.target.textContent = '🌎 Traducir al español'; pintar(); } else traducirTodo(e.target);
      return;
    }
    const b = e.target.closest('[data-f]');
    if (!b) return;
    filtro = b.dataset.f;
    document.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('activa', x === b));
    pintar();
  });
  $('nt-q').addEventListener('input', () => D && pintar());
  Ignis.datos('noticias').then((d) => {
    D = d;
    $('nt-aviso').textContent = `${d.traducido ? '🌎 Títulos y resúmenes traducidos al español (traducción automática, no oficial).' : '🇬🇧 Por ahora las noticias salen en inglés, como las publica RSI.'} Actualizado ${hace(Date.parse(d.generado))}.`;
    if (d.traducido) $('nt-traducir').hidden = true;
    pintar();
  }).catch((e) => Ignis.error($('nt-lista'), e));
})();
