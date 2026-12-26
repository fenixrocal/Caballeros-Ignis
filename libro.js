// 📖 Crónicas de Fénix como libro (26 de diciembre de 2026, pedido del dueño). Vista opcional encima de cronica.html:
// usa el mismo texto e ilustraciones de la página (no se reescribe nada), lo reparte en páginas con columnas CSS
// (doble página en PC, una en el celular), pasa hojas con flechas, teclado o deslizando, y guarda el marcador por
// párrafo (no por número de página, así no se pierde al cambiar el tamaño de la ventana o de la letra).
(() => {
  const texto = document.querySelector('.cr-texto');
  if (!texto) return;
  const GUARDA = 'cronica-libro';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch { return {}; } };
  const guardar = (v) => { try { localStorage.setItem(GUARDA, JSON.stringify(v)); } catch {} };
  let dlg, hojas, bloques = [], pag = 0, total = 1, porVista = 2;

  function armar() {
    dlg = document.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', 'Crónicas de Fénix · El último del turno, en modo libro');
    const capitulos = [...texto.querySelectorAll('.cr-cap')];
    dlg.innerHTML = `
      <div class="lb-barra">
        <button type="button" class="lb-b" data-lb="cerrar" aria-label="Cerrar el libro">✕</button>
        <label class="lb-ir">📑 <select data-lb="cap" aria-label="Ir a un capítulo"><option value="">Índice</option>${capitulos.map((c) => `<option value="${c.dataset.cap}">${c.querySelector('h2')?.textContent.replace(/^([IVX]+)/, '$1 · ') || 'Capítulo ' + c.dataset.cap}</option>`).join('')}</select></label>
        <span class="lb-num" aria-live="polite"></span>
        <button type="button" class="lb-b" data-lb="menos" aria-label="Letra más chica">A−</button><button type="button" class="lb-b" data-lb="mas" aria-label="Letra más grande">A+</button>
      </div>
      <div class="lb-libro">
        <button type="button" class="lb-pasar ant" data-lb="ant" aria-label="Página anterior">‹</button>
        <div class="lb-hojas" tabindex="0"></div>
        <button type="button" class="lb-pasar sig" data-lb="sig" aria-label="Página siguiente">›</button>
      </div>
      <div class="lb-avance" aria-hidden="true"><i></i></div>`;
    document.body.append(dlg);
    hojas = dlg.querySelector('.lb-hojas');
    dlg.addEventListener('click', alClic);
    dlg.addEventListener('change', (e) => { if (e.target.dataset.lb === 'cap' && e.target.value) { irA(`[data-libro-cap="${e.target.value}"] h2`); e.target.value = ''; } });
    dlg.addEventListener('keydown', alTecla);
    dlg.addEventListener('close', () => { document.body.classList.remove('menu-abierto'); });
    // Deslizar con el dedo
    let x0 = null;
    hojas.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    hojas.addEventListener('touchend', (e) => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) pasar(d < 0 ? 1 : -1); });
    addEventListener('resize', () => { if (dlg.open) repaginar(); });
  }

  /** Copia el texto de la página (sin ids repetidos) con portada al inicio y cierre al final */
  function llenar() {
    const c = texto.cloneNode(true);
    c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    c.querySelectorAll('figure[hidden]').forEach((f) => { if (!f.querySelector('img')) f.remove(); else f.hidden = false; });
    c.querySelectorAll('.cr-cap').forEach((s) => s.setAttribute('data-libro-cap', s.dataset.cap));
    c.querySelectorAll('button, .cr-escuchar').forEach((b) => b.remove());
    hojas.innerHTML = `<div class="lb-flujo"><section class="lb-portada"><div class="lb-tapa"><img src="img/escudo-orden.webp" alt=""><p class="lb-saga">Crónicas de Fénix</p><h1>El último del turno</h1><p class="lb-orden">Caballeros Ignis</p></div></section>
      <div class="lb-cuerpo">${c.innerHTML}</div>
      <section class="lb-fin"><img src="img/escudo-orden.webp" alt=""><p class="lb-saga">Fin de la Crónica I</p><p>🔥 La llama no se apaga sola; se alimenta con hermandad.</p></section>
      <section class="lb-fin lb-secreta"><div class="lb-carta"><img src="img/cronica/cap-11.webp" alt="Ilustración: la llave de Inés"><b>El Gancho Torcido</b><small>Carta legendaria · Edición Ignis</small></div>
        <p class="lb-saga">Llegaste hasta el final</p>
        <p>Doce ganchos de bronce y uno siempre torcido: el de quien se quedó hasta el último turno. Esta carta es para quienes terminan la Crónica.</p>
        <p class="lb-codigo">Tu código: <b>DOCE-GANCHOS</b></p>
        <p class="lb-como">Si eres de la Orden y tienes el rol de la Arena del Fénix, escribe en el Discord:<br><code>/carta cronica codigo: DOCE-GANCHOS</code><br><small>Una por Caballero. No se vende ni se cambia por dinero ni aUEC.</small></p></section></div>`;
    // Las imágenes «lazy» no cargarían nunca (están fuera de la vista): que carguen ya y, al llegar, se reacomoda
    hojas.querySelectorAll('img').forEach((im) => { im.loading = 'eager'; if (!im.complete) im.addEventListener('load', () => { if (dlg.open) repaginar(); }, { once: true }); });
    bloques = [...hojas.querySelectorAll('.lb-cuerpo > *, .lb-cuerpo .cr-cap > *')].filter((b) => !b.classList.contains('cr-cap'));
  }

  // Las páginas son columnas CSS de .lb-flujo; .lb-hojas es la ventana (overflow oculto) y el flujo se mueve con
  // transform, que siempre cae exacto en el borde de una página (el scroll nativo no).
  const flujo = () => hojas.querySelector('.lb-flujo');
  const paso = () => hojas.clientWidth / porVista;
  let marcaActual = null; // el párrafo que se está viendo (se fija al mostrar una página)
  function repaginar(marca = marcaActual) {
    porVista = innerWidth >= 900 ? 2 : 1;
    hojas.style.setProperty('--lb-columnas', porVista);
    total = Math.max(1, Math.round(flujo().scrollWidth / paso()));
    if (marca != null) irABloque(marca, false); else mostrar(Math.min(pag, total - 1), false);
  }
  /** Página donde cae un elemento (por su posición dentro del flujo, sin contar el desplazamiento) */
  const paginaDe = (el) => Math.floor((el.getBoundingClientRect().left - flujo().getBoundingClientRect().left + 4) / paso());
  /** El primer párrafo de la página que se ve: sirve de marcador aunque cambie el tamaño */
  function bloqueVisible() {
    if (!bloques.length || !hojas.clientWidth) return null;
    const i = bloques.findIndex((b) => paginaDe(b) >= pag);
    return i < 0 ? null : i;
  }
  function irABloque(i, animar = true) { const b = bloques[i]; if (b) mostrar(paginaDe(b), animar); }
  function irA(sel) { const b = hojas.querySelector(sel); if (b) mostrar(paginaDe(b), true); }
  function mostrar(p, animar = true) {
    p = Math.max(0, Math.min(total - 1, p));
    if (porVista === 2) p -= p % 2; // en doble página siempre se ve un par
    pag = p;
    const f = flujo();
    f.style.transition = animar && !quieto.matches ? 'transform .45s cubic-bezier(.3,.7,.2,1)' : 'none';
    f.style.transform = `translateX(${-p * paso()}px)`;
    const a = Math.min(total, p + porVista);
    dlg.querySelector('.lb-num').textContent = porVista === 2 && a > p + 1 ? `Páginas ${p + 1}–${a} de ${total}` : `Página ${p + 1} de ${total}`;
    dlg.querySelector('.lb-avance i').style.width = `${(a / total) * 100}%`;
    dlg.querySelector('[data-lb="ant"]').disabled = p <= 0;
    dlg.querySelector('[data-lb="sig"]').disabled = p + porVista >= total;
    const m = bloqueVisible(); marcaActual = m; if (m != null) guardar({ bloque: m });
  }
  const pasar = (d) => mostrar(pag + d * porVista);
  function alClic(e) {
    const b = e.target.closest('[data-lb]'); if (!b) return;
    const q = b.dataset.lb;
    if (q === 'cerrar') dlg.close();
    else if (q === 'ant') pasar(-1);
    else if (q === 'sig') pasar(1);
    else if (q === 'mas' || q === 'menos') { document.getElementById(q === 'mas' ? 'cr-mas' : 'cr-menos')?.click(); setTimeout(repaginar, 50); }
  }
  function alTecla(e) {
    if (e.target.matches('select')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); pasar(1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); pasar(-1); }
    else if (e.key === 'Home') { e.preventDefault(); mostrar(0); }
    else if (e.key === 'End') { e.preventDefault(); mostrar(total - 1); }
  }

  function abrir() {
    if (!dlg) armar();
    llenar();
    dlg.showModal();
    document.body.classList.add('menu-abierto');
    const m = leer().bloque; // leerlo antes de paginar: paginar guarda el marcador
    pag = 0; marcaActual = null;
    requestAnimationFrame(() => { repaginar(m ?? null); hojas.focus(); });
  }
  // Botón junto a «Empezar a leer»
  const junto = document.getElementById('cr-seguir');
  if (junto) {
    junto.insertAdjacentHTML('afterend', ' <button type="button" class="boton" id="cr-libro">📕 Leer como libro</button>');
    document.getElementById('cr-libro').addEventListener('click', abrir);
  }
  if (location.hash === '#libro') addEventListener('load', abrir);
})();
