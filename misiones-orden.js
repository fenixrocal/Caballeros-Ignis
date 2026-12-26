// 🎯 Tablero de misiones de la Orden (26 de diciembre de 2026): filtros por oficio, misiones para seguir y
// «Preparar entrega» (copia un resumen para pegarlo en el ticket). Los valores son los de las tablas de esta
// página (no se cambian aquí). Lo que sigues se guarda solo en este navegador: no da XP ni fichas; solo el staff
// confirma y paga, una vez por entrega, con el ticket.
(() => {
  const CAT = [['', '🧭 Todas'], ['generales', '🎯 Generales'], ['mineria', '⛏️ Minería de naves'], ['fps', '💎 Minería FPS'], ['chatarra', '♻️ Chatarrería'], ['escolta', '🛡️ Escolta']];
  const CLAVE = 'misiones-orden-sigo';
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
  const guardar = (l) => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch {} };
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cont = document.querySelector('main .contenido'); if (!cont) return;
  const secs = CAT.slice(1).map(([id]) => document.getElementById(id)).filter(Boolean);
  // Cada fila de las tablas con XP es una misión que se puede seguir
  secs.forEach((sec) => sec.querySelectorAll('table').forEach((t) => {
    const cab = [...t.querySelectorAll('thead th')].map((th) => { const c = th.cloneNode(true); c.querySelectorAll('br').forEach((br) => br.replaceWith(' ')); return c.textContent.replace(/\s+/g, ' ').trim(); });
    if (!cab.some((c) => /XP/.test(c))) return;
    t.querySelector('thead tr').insertAdjacentHTML('beforeend', '<th><span class="ord-oculto">Seguir</span></th>');
    t.querySelectorAll('tbody tr').forEach((tr, i) => {
      const celdas = [...tr.children].map((td) => td.textContent.replace(/\s+/g, ' ').trim());
      const id = `${sec.id}:${i}`;
      tr.dataset.mision = id;
      tr.dataset.resumen = JSON.stringify({ sec: sec.querySelector('h2').childNodes[0].textContent.trim(), datos: cab.map((c, j) => [c.replace(/\s+/g, ' '), celdas[j]]).filter(([, v]) => v) });
      tr.insertAdjacentHTML('beforeend', `<td><button type="button" class="mo-seguir" data-seguir="${id}" aria-pressed="false" aria-label="Seguir: ${esc(celdas[0])}">⭐</button></td>`);
    });
  }));
  // Barra de filtros y panel de lo que sigo, debajo de «Cómo participar»
  document.querySelector('.ord-saltos')?.setAttribute('hidden', ''); // los filtros la reemplazan
  const como = document.getElementById('como');
  como.insertAdjacentHTML('afterend', `<div class="mo-filtros" role="group" aria-label="Filtrar por oficio">${CAT.map(([id, t]) => `<button type="button" data-cat="${id}" aria-pressed="${!id}">${t}</button>`).join('')}<a class="mo-cond" href="#condiciones">📜 Condiciones</a></div><section class="tarjeta mo-mias" id="mo-mias" aria-live="polite"></section>`);
  const texto = (r) => r.datos.map(([c, v]) => `${c}: ${v}`).join(' · ');
  function pintarMias() {
    const l = leer(), caja = document.getElementById('mo-mias');
    document.querySelectorAll('[data-seguir]').forEach((b) => { const on = l.some((x) => x.id === b.dataset.seguir); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); });
    caja.hidden = !l.length;
    if (!l.length) { caja.innerHTML = ''; return; }
    caja.innerHTML = `<h2>⭐ Mis misiones <small>${l.length}</small></h2>
      <ol>${l.map((x) => `<li><div><b>${esc(x.r.sec)}</b> · ${esc(texto(x.r))}</div><button type="button" class="boton secundario chico" data-quitar="${esc(x.id)}">Quitar</button></li>`).join('')}</ol>
      <p class="mo-acc"><button type="button" class="boton chico" id="mo-entrega">📋 Preparar entrega</button> <a class="boton secundario chico" data-discord href="https://discord.gg/hcDkEtE42a" target="_blank" rel="noopener">💬 Ir a #abrir-ticket</a></p>
      <p class="nota">Se guardan solo en este navegador. «Preparar entrega» copia un resumen para pegarlo en tu ticket: el staff revisa y paga una sola vez por entrega.</p>`;
  }
  let filtro = '';
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat],[data-seguir],[data-quitar],#mo-entrega'); if (!b) return;
    if (b.dataset.cat != null && b.hasAttribute('data-cat')) {
      filtro = b.dataset.cat;
      document.querySelectorAll('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.cat === filtro)));
      secs.forEach((s) => { s.hidden = !!filtro && s.id !== filtro; });
      return;
    }
    let l = leer();
    if (b.dataset.seguir) {
      const id = b.dataset.seguir, tr = document.querySelector(`tr[data-mision="${id}"]`);
      l = l.some((x) => x.id === id) ? l.filter((x) => x.id !== id) : [...l, { id, r: JSON.parse(tr.dataset.resumen) }];
    }
    if (b.dataset.quitar) l = l.filter((x) => x.id !== b.dataset.quitar);
    if (b.id === 'mo-entrega') {
      const t = `🎯 Entrega de misiones de la Orden\n${l.map((x, i) => `${i + 1}. ${x.r.sec} — ${texto(x.r)}`).join('\n')}\n(Escribe aquí cantidades, fecha y evidencia)`;
      navigator.clipboard?.writeText(t).then(() => { b.textContent = '✅ Copiado: pégalo en tu ticket'; }, () => { prompt('Copia este texto para tu ticket:', t); });
      return;
    }
    guardar(l); pintarMias();
  });
  pintarMias();
})();
