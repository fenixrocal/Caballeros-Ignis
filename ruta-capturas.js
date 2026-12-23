// 🗺️ Ruta de capturas: lee datos/ruta-capturas.json (tools/exportar-ruta-capturas.js en el bot) y deja marcar lo capturado.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const num = (n) => Ignis.num(n);
  const ICONO = { nave: '🚀', arma: '🔫', armadura: '🛡️' };
  const NOMBRE = { nave: 'Naves', arma: 'Armas', armadura: 'Armaduras' };
  const GUARDA = 'ruta-capturas-hecho';
  let hecho = new Set();
  try { hecho = new Set(JSON.parse(localStorage.getItem(GUARDA) || '[]')); } catch {}
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify([...hecho])); } catch {} };
  const slug = (n) => norm(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let D = null, conFoto = new Set(), abiertas = new Set();
  const clave = (c) => `${c.k}|${c.n}`;
  // Armaduras: la familia ("Antium") cuenta como lista si alguna de sus piezas ya tiene foto (antium-helmet, antium-core…)
  const familiaConFoto = (n) => [...conFoto].some((k) => k.startsWith(slug(n) + '-'));
  const conFotoYa = (c) => (c.k === 'arma' && conFoto.has(slug(c.n))) || (c.k === 'armadura' && familiaConFoto(c.n));
  const listo = (c) => c.k === 'nave' || hecho.has(clave(c)) || conFotoYa(c);

  function pintar() {
    const q = norm($('rc-q').value), k = $('rc-k').value, s = $('rc-s').value, ocultar = $('rc-ocultar').checked;
    const todas = D.paradas.flatMap((p) => p.cosas);
    const total = todas.filter((c) => !k || c.k === k), hechas = total.filter(listo).length;
    $('rc-resumen').innerHTML = '<div title="Usan la imagen oficial de RSI"><small>🚀 Naves</small><b>✅ Listas</b></div>' + ['arma', 'armadura'].map((x) => { const l = todas.filter((c) => c.k === x); return `<div><small>${ICONO[x]} ${NOMBRE[x]}</small><b>${num(l.filter(listo).length)}</b> / ${num(l.length)}</div>`; }).join('') +
      `<div><small>🏪 Paradas</small><b>${D.paradas.length}</b></div>`;
    $('rc-progreso').style.width = `${total.length ? (hechas / total.length) * 100 : 0}%`;
    let n = 0, sistema = '';
    const html = [];
    D.paradas.forEach((p, i) => {
      if (s && p.sistema !== s) return;
      const enTienda = !q || norm(`${p.t} ${p.lugar} ${p.cuerpo} ${p.sistema}`).includes(q);
      const cosas = p.cosas.filter((c) => (!k || c.k === k) && (enTienda || norm(`${c.n} ${(c.v || []).join(' ')}`).includes(q)) && !(ocultar && listo(c)));
      if (!cosas.length) return;
      n++;
      if (p.sistema !== sistema) { sistema = p.sistema; html.push(`<h2 class="rc-sistema">🌌 ${esc(sistema || 'Otro')}</h2>`); }
      const todasAqui = p.cosas.filter((c) => !k || c.k === k);
      const faltan = todasAqui.filter((c) => !listo(c)).length;
      const grupos = ['nave', 'arma', 'armadura'].map((x) => [x, cosas.filter((c) => c.k === x)]).filter(([, l]) => l.length);
      html.push(`<details class="rc-parada${faltan ? '' : ' lista'}" data-parada="${i}" ${abiertas.has(i) || q ? 'open' : ''}>
        <summary><span class="rc-num">${faltan ? String(n).padStart(2, '0') : '✅'}</span><span><h3>${esc(p.t)}</h3><small>${esc([p.lugar, p.cuerpo !== p.lugar ? p.cuerpo : '', p.sistema].filter(Boolean).join(' · '))}</small></span>
          <span class="rc-cuenta"><b>${faltan}</b>por capturar</span></summary>
        <div class="rc-cuerpo">${grupos.map(([x, l]) => `<div class="rc-grupo"><h4>${ICONO[x]} ${NOMBRE[x]} (${l.length})</h4>${l.map((c) => `<label class="rc-cosa${listo(c) ? ' hecha' : ''}"><input type="checkbox" data-cosa="${esc(clave(c))}" ${listo(c) ? 'checked' : ''} ${conFotoYa(c) ? 'disabled' : ''}>
            <span><b>${esc(c.n)}</b>${conFotoYa(c) ? '<small>✅ Ya tiene foto (de la Wiki o de la Orden)</small>' : ''}${c.v?.length ? `<small>${c.k === 'armadura' ? 'Conjuntos aquí' : 'Variantes aquí'}: ${esc(c.v.join(' · '))}</small>` : ''}${c.otras ? `<small>También se vende en ${c.otras} tienda${c.otras === 1 ? '' : 's'} más</small>` : ''}</span></label>`).join('')}</div>`).join('')}
          <div class="rc-acciones"><button type="button" class="boton secundario chico" data-copiar="${i}">📋 Copiar esta parada</button><span class="nota" data-copiado="${i}"></span></div></div></details>`);
    });
    $('rc-lista').innerHTML = html.join('') || '<div class="vacio"><div class="emoji">🎉</div>Nada pendiente con esos filtros.</div>';
  }

  document.addEventListener('change', (e) => {
    const c = e.target.dataset?.cosa;
    if (c) { if (e.target.checked) hecho.add(c); else hecho.delete(c); guardar(); pintar(); return; }
    if (['rc-k', 'rc-s', 'rc-ocultar'].includes(e.target.id)) pintar();
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'rc-q') pintar(); });
  document.addEventListener('toggle', (e) => { const i = e.target.dataset?.parada; if (i !== undefined) { if (e.target.open) abiertas.add(Number(i)); else abiertas.delete(Number(i)); } }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copiar]'); if (!b) return;
    const p = D.paradas[Number(b.dataset.copiar)];
    const t = [`📸 ${p.t} (${[p.lugar, p.sistema].filter(Boolean).join(', ')})`, ...p.cosas.filter((c) => !listo(c)).map((c) => `☐ ${ICONO[c.k]} ${c.n}${c.v?.length ? ` — ${c.v.join(', ')}` : ''}`)].join('\n');
    const nota = document.querySelector(`[data-copiado="${b.dataset.copiar}"]`);
    navigator.clipboard?.writeText(t).then(() => { nota.textContent = '✅ Copiada'; }, () => prompt('Copia la lista:', t));
  });

  Promise.all([Ignis.datos('ruta-capturas'), Ignis.datos('armeria-fotos').catch(() => ({}))]).then(([d, fotos]) => {
    D = d;
    conFoto = new Set(Object.keys(fotos || {}).filter((k) => fotos[k]?.vistas?.length));
    $('rc-s').innerHTML += [...new Set(d.paradas.map((p) => p.sistema).filter(Boolean))].map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    pintar();
  }).catch((e) => Ignis.error($('rc-lista'), e));
})();
