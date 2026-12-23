// 📰 Las 6 noticias de RSI más nuevas en el inicio (datos/noticias.json, que sube Ignis)
(function () {
  const caja = document.getElementById('ni-lista');
  if (!caja) return;
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const TIPO = { commlink: '📰 Comm-Link', cig: '💬 CIG en Spectrum', estado: '🛠️ Servidores', video: '🎬 Video' };
  const ICONO = { commlink: '📰', cig: '💬', estado: '🛠️', video: '🎬' };
  Ignis.datos('noticias').then((d) => {
    // Primero los Comm-Link (traen imagen), luego lo demás; siempre lo más nuevo
    const lista = [...d.noticias.filter((n) => n.fuente === 'commlink').slice(0, 4), ...d.noticias.filter((n) => n.fuente !== 'commlink').slice(0, 2)];
    caja.innerHTML = lista.map((n) => {
      const url = /^https:\/\/(robertsspaceindustries\.com|status\.robertsspaceindustries\.com|www\.youtube\.com)\//.test(n.url) ? n.url : 'https://robertsspaceindustries.com/';
      const img = n.img && /^https:\/\//.test(n.img) ? `<img src="${esc(n.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ni-sin" aria-hidden="true">${ICONO[n.fuente] || '📰'}</span>`;
      return `<a class="ni-item" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${img}<div class="ni-cuerpo"><small>${TIPO[n.fuente] || ''}</small><b>${esc(n.es?.titulo || n.titulo)}</b></div></a>`;
    }).join('') || '<p class="nota">Todavía no hay noticias.</p>';
  }).catch(() => { caja.innerHTML = '<p class="nota">No pude cargar las noticias. <a href="noticias.html">Ver el tablero</a>.</p>'; });
})();
