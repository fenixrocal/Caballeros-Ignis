// 🛒 Mercado de la Orden (Caballeros Ignis, 25 de diciembre de 2026, pedido del dueño)
// Muestra las ofertas activas de /vender y /comprar del Discord. Las sube Ignis cada 30 minutos dentro de
// datos/miembros.json (campo «mercado», sin IDs de Discord). La web solo muestra: los tratos se hacen con Ignis.
(() => {
  const $ = (id) => document.getElementById(id);
  const { num, esc } = Ignis;
  const DISCORD = 'https://discord.gg/hcDkEtE42a';
  const est = { tipo: '', q: '', orden: 'nuevas' };
  let L = [], actualizado = null;
  const corto = (n) => (n >= 1e6 ? `${num(n / 1e6, n % 1e6 ? 1 : 0)} M` : n >= 1e3 ? `${num(n / 1e3, n % 1e3 ? 1 : 0)} mil` : num(n));
  const estrellas = (e) => (e == null ? '' : `${'★'.repeat(Math.round(e))}${'☆'.repeat(5 - Math.round(e))}`);

  function tarjeta(o) {
    return `<article class="me-o"><div><span class="me-et ${o.tipo}">${o.tipo === 'venta' ? 'VENDO' : 'COMPRO'}</span> <small>#${num(o.n)} · ${esc(o.fecha)}</small></div>
      <h3>${esc(o.objeto)}</h3>
      <div class="me-precio">${num(o.precio)} aUEC <small>(${corto(o.precio)})</small></div>
      <small>📦 Cantidad: ${esc(o.cantidad)}${o.lugar ? ` · 📍 ${esc(o.lugar)}` : ''}</small>
      ${o.notas ? `<p class="nota" style="margin:0">${esc(o.notas)}</p>` : ''}
      <div class="me-quien"><span>👤 ${esc(o.quien || 'Miembro de la Orden')}${o.mercader ? ` · 🏅 ${esc(o.mercader)}` : ''}</span><span title="${o.resenas ? `${o.resenas} reseña${o.resenas === 1 ? '' : 's'}` : 'Sin reseñas todavía'}">${o.estrellas != null ? `${estrellas(o.estrellas)} ${num(o.estrellas, 1)}` : ''}</span></div>
      <a class="boton secundario" href="${DISCORD}" target="_blank" rel="noopener">💬 Me interesa: oferta #${num(o.n)} en el Discord</a></article>`;
  }

  function pintar() {
    const q = Ignis.normalizar(est.q);
    let l = L.filter((o) => (!est.tipo || o.tipo === est.tipo) && (!q || Ignis.normalizar(`${o.objeto} ${o.lugar} ${o.notas}`).includes(q)));
    if (est.orden === 'barato') l = [...l].sort((a, b) => a.precio - b.precio);
    if (est.orden === 'caro') l = [...l].sort((a, b) => b.precio - a.precio);
    const v = L.filter((o) => o.tipo === 'venta').length;
    $('in-app').innerHTML = `<div class="me-cab"><div class="me-tipos">${[['', `Todo ${L.length}`], ['venta', `🟢 Venden ${v}`], ['compra', `🔵 Buscan ${L.length - v}`]].map(([k, t]) => `<button type="button" data-tipo="${k}" class="${est.tipo === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <input type="search" id="me-q" placeholder="🔎 Busca: Pulse, Quantainium, Area18…" value="${esc(est.q)}">
      <select id="me-orden"><option value="nuevas">Más nuevas primero</option><option value="barato" ${est.orden === 'barato' ? 'selected' : ''}>Más baratas primero</option><option value="caro" ${est.orden === 'caro' ? 'selected' : ''}>Más caras primero</option></select></div>
      ${l.length ? `<div class="me-rejilla">${l.map(tarjeta).join('')}</div>` : `<div class="tarjeta me-vacio"><div class="emoji">🛒</div><p>${L.length ? 'No hay ofertas con esa búsqueda.' : 'Todavía no hay ofertas en el mercado.'}</p><p class="nota">Publica la tuya en el Discord con <code>/vender</code> o <code>/comprar</code>.</p></div>`}
      <div class="tarjeta" style="margin-top:1rem"><h2>📜 Cómo funciona</h2><ol class="ord-lista">
        <li>En el Discord, publica con <code>/vender</code> o <code>/comprar</code>: objeto, cantidad, precio en aUEC y dónde se entrega.</li>
        <li>Quien esté interesado pulsa el botón de la oferta en el canal del mercado: Ignis abre un <b>hilo privado</b> entre los dos.</li>
        <li>Se juntan en el juego, hacen el cambio y los dos confirman. Al terminar, el comprador deja una <b>reseña</b> (estrellas) y el vendedor sube a <b>Mercader de confianza</b>.</li>
        <li><b>Solo aUEC del juego, nunca dinero real</b> (reglas de RSI y de la Orden). Las cartas y las Fichas de la Orden no se venden aquí.</li></ol>
        <p class="nota">Aquí salen las ofertas activas${actualizado ? `, al día del ${esc(new Date(actualizado).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }))}` : ''} (Ignis las sube cada 30 minutos). El nombre solo sale si esa persona eligió aparecer en la web con <code>/perfil mostrar-en-web:Sí</code>.</p></div>`;
  }

  document.addEventListener('click', (e) => { const b = e.target.closest('[data-tipo]'); if (b) { est.tipo = b.dataset.tipo; pintar(); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'me-q') { est.q = e.target.value; const p = e.target.selectionStart; pintar(); const i = $('me-q'); i.focus(); i.setSelectionRange(p, p); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'me-orden') { est.orden = e.target.value; pintar(); } });

  Ignis.datos('miembros').then((d) => {
    L = Array.isArray(d?.mercado) ? d.mercado : [];
    actualizado = d?.actualizado || null;
    pintar();
  }).catch((e) => Ignis.error($('in-app'), e));
})();
